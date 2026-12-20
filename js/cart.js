/* WHOSRILA cart.
   Fans add songs, then pay once for all of them. The cart lives in
   localStorage; checkout posts the Stripe product names to the downloads
   Worker, which builds one Stripe Checkout with prices it looks up itself,
   so nothing typed in the browser can change what is charged.
   Any element with [data-cart-add] adds an item:
     data-id    exact Stripe product name, e.g. "WHOSRILA - Made You"
     data-name  what to show, data-price  number, data-img  cover URL */
(function(){
  var WORKER = 'https://whosrila-downloads.whosrila.workers.dev';
  var KEY = 'wr_cart';

  function load(){ try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch(e){ return []; } }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(items)); } catch(e){} }
  function money(n){ return '$' + n.toFixed(2); }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  var items = load();

  var css = document.createElement('style');
  css.textContent =
    '.wc-btn{position:fixed;right:20px;bottom:20px;z-index:900;display:none;align-items:center;gap:10px;min-height:52px;padding:0 20px 0 16px;border-radius:999px;border:0;background:#C9A24A;color:#0A0907;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.wc-btn.on{display:inline-flex}.wc-btn b{background:#0A0907;color:#C9A24A;border-radius:999px;min-width:24px;height:24px;display:grid;place-items:center;font-size:13px;padding:0 6px}' +
    '.wc-btn.pop{animation:wcpop .35s cubic-bezier(.3,1.7,.5,1)}@keyframes wcpop{50%{transform:scale(1.12)}}' +
    '.wc-dim{position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .25s}' +
    '.wc-dim.on{opacity:1;pointer-events:auto}' +
    '.wc-pan{position:fixed;top:0;right:0;bottom:0;z-index:1000;width:min(420px,100%);background:#141210;color:#F3EDE1;display:flex;flex-direction:column;transform:translateX(102%);transition:transform .35s cubic-bezier(.3,1.1,.4,1);font-family:Inter,system-ui,sans-serif}' +
    '.wc-pan.on{transform:none}' +
    '.wc-hd{display:flex;justify-content:space-between;align-items:center;padding:20px 20px 12px}.wc-hd h2{margin:0;font-size:24px;letter-spacing:-.02em}' +
    '.wc-x{width:44px;height:44px;border-radius:50%;border:0;background:#2A251C;color:#F3EDE1;font-size:20px;cursor:pointer}' +
    '.wc-ls{flex:1;overflow:auto;padding:0 20px;margin:0;list-style:none}' +
    '.wc-ls li{display:grid;grid-template-columns:56px minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #2A251C}' +
    '.wc-ls img{width:56px;height:56px;border-radius:10px;object-fit:cover}.wc-ls span{font-weight:600}' +
    '.wc-rm{border:0;background:none;color:#A69E8E;font:500 13px Inter,sans-serif;cursor:pointer;min-height:44px;padding:0 4px}.wc-rm:hover{color:#F3EDE1}' +
    '.wc-em{padding:30px 20px;color:#A69E8E}' +
    '.wc-ft{padding:16px 20px calc(20px + env(safe-area-inset-bottom));border-top:1px solid #2A251C}' +
    '.wc-tot{display:flex;justify-content:space-between;font-weight:700;font-size:18px;margin-bottom:14px}' +
    '.wc-go{width:100%;min-height:54px;border-radius:999px;border:0;background:#C9A24A;color:#0A0907;font:700 16px Inter,sans-serif;cursor:pointer}.wc-go:hover{background:#DDB862}.wc-go:disabled{opacity:.6;cursor:wait}' +
    '.wc-err{color:#ff8a7a;font-size:14px;margin:10px 0 0;min-height:1em}' +
    '.wc-note{color:#A69E8E;font-size:12px;margin:10px 0 0;text-align:center}' +
    '[data-cart-add].is-in{opacity:.75}' +
    '@media(max-width:760px){.wc-btn{bottom:calc(84px + env(safe-area-inset-bottom));right:14px}}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'wc-btn'; btn.setAttribute('aria-label', 'Open cart');
  btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7zm3 0a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>Cart <b id="wcN">0</b>';
  var dim = document.createElement('div'); dim.className = 'wc-dim';
  var pan = document.createElement('aside');
  pan.className = 'wc-pan'; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'Cart');
  pan.innerHTML =
    '<div class="wc-hd"><h2>Your cart</h2><button class="wc-x" type="button" aria-label="Close cart">×</button></div>' +
    '<ul class="wc-ls" id="wcL"></ul>' +
    '<div class="wc-ft"><div class="wc-tot"><span>Total</span><span id="wcT">$0.00</span></div>' +
    '<button class="wc-go" id="wcGo" type="button">Checkout</button>' +
    '<p class="wc-err" id="wcE" role="alert"></p>' +
    '<p class="wc-note">One payment. Every song downloads right after.</p></div>';
  document.body.appendChild(btn); document.body.appendChild(dim); document.body.appendChild(pan);

  var L = pan.querySelector('#wcL'), T = pan.querySelector('#wcT'), N = btn.querySelector('#wcN'),
      GO = pan.querySelector('#wcGo'), E = pan.querySelector('#wcE');

  function has(id){ return items.some(function(i){ return i.id === id; }); }

  function render(){
    N.textContent = items.length;
    btn.classList.toggle('on', items.length > 0);
    var total = items.reduce(function(s, i){ return s + (+i.price || 0); }, 0);
    T.textContent = money(total);
    GO.disabled = !items.length;
    L.innerHTML = items.length
      ? items.map(function(i){
          return '<li><img src="' + esc(i.img || '') + '" alt=""><span>' + esc(i.name) + '</span><span>' + money(+i.price || 0) + '</span>' +
                 '<button class="wc-rm" type="button" data-rm="' + esc(i.id) + '">Remove</button></li>';
        }).join('')
      : '<li class="wc-em" style="display:block;border:0">Your cart is empty.</li>';
    document.querySelectorAll('[data-cart-add]').forEach(function(b){
      var inCart = has(b.getAttribute('data-id'));
      b.classList.toggle('is-in', inCart);
      b.textContent = inCart ? 'In cart ✓' : (b.getAttribute('data-label') || 'Add to cart');
    });
  }

  function open(){ E.textContent = ''; pan.classList.add('on'); dim.classList.add('on'); }
  function close(){ pan.classList.remove('on'); dim.classList.remove('on'); }

  document.addEventListener('click', function(e){
    var a = e.target.closest('[data-cart-add]');
    if(a){
      e.preventDefault();
      var id = a.getAttribute('data-id');
      if(has(id)){ open(); return; }
      items.push({ id: id, name: a.getAttribute('data-name'), price: parseFloat(a.getAttribute('data-price')), img: a.getAttribute('data-img') });
      save(); render();
      btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
      return;
    }
    var rm = e.target.closest('[data-rm]');
    if(rm){
      var rid = rm.getAttribute('data-rm');
      items = items.filter(function(i){ return i.id !== rid; });
      save(); render();
    }
  });
  btn.addEventListener('click', open);
  dim.addEventListener('click', close);
  pan.querySelector('.wc-x').addEventListener('click', close);
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') close(); });

  GO.addEventListener('click', function(){
    if(!items.length) return;
    GO.disabled = true; GO.textContent = 'Opening checkout…'; E.textContent = '';
    fetch(WORKER + '/api/checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: items.map(function(i){ return i.id; }) })
    }).then(function(r){ return r.json(); }).then(function(d){
      if(d && d.url){ location.href = d.url; return; }
      throw new Error((d && d.error) || 'Checkout could not start.');
    }).catch(function(err){
      E.textContent = err.message && err.message !== 'Failed to fetch' ? err.message : 'Checkout could not start. Try again.';
      GO.disabled = false; GO.textContent = 'Checkout';
    });
  });

  /* someone who backs out of Stripe lands on /shop/?cart=open with the cart still there */
  addEventListener('pageshow', function(){ GO.disabled = !items.length; GO.textContent = 'Checkout'; });
  render();
  if(/[?&]cart=open/.test(location.search) && items.length) open();
  window.WRCart = { open: open, render: render };
})();
