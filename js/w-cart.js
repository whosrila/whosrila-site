/* WHOSRILA cart.
   Fans add songs (or the collection), then pay once for all of them. The cart
   lives in localStorage. Checkout posts the Stripe product names to the
   downloads Worker (POST /api/checkout), which builds one Stripe Checkout with
   prices it looks up itself, so nothing in the browser can change what is
   charged. One item alone goes straight to its own Stripe payment link.
   Any element with [data-cart-add] adds an item:
     data-id    exact Stripe product name, e.g. "WHOSRILA - Made You"
     data-name  shown name   data-price  number   data-img  cover URL
     data-link  that item's own payment link   data-label  button text */
(function(){
  'use strict';
  var WORKER='https://whosrila-downloads.whosrila.workers.dev', KEY='wr_cart';
  function load(){try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(items))}catch(e){}}
  function money(n){return '$'+n.toFixed(2)}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function track(e,d){try{window.wrTrack&&window.wrTrack(e,d||{})}catch(_){}}
  var items=load();

  var dim=document.createElement('div');dim.className='wc-dim';
  var pan=document.createElement('aside');pan.className='wc-pan';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','Cart');pan.setAttribute('aria-hidden','true');
  pan.innerHTML='<div class="wc-hd"><h2>Cart</h2><button class="wc-x" type="button" aria-label="Close cart">\u00d7</button></div>'+
    '<ul class="wc-ls scroll"></ul>'+
    '<div class="wc-ft"><div class="wc-tot"><span>Total</span><span class="wc-t">$0.00</span></div>'+
    '<button class="wc-go pill k" type="button">Checkout</button>'+
    '<p class="wc-err" role="alert"></p><p class="wc-note">One payment. Every song downloads right after.</p></div>';
  var fab=document.createElement('button');fab.type='button';fab.className='wc-fab';fab.setAttribute('data-cart-open','');fab.setAttribute('aria-label','Open cart');
  fab.innerHTML='Cart <b class="wc-n">0</b>';
  document.body.appendChild(dim);document.body.appendChild(pan);document.body.appendChild(fab);
  var L=pan.querySelector('.wc-ls'),T=pan.querySelector('.wc-t'),GO=pan.querySelector('.wc-go'),E=pan.querySelector('.wc-err');

  function has(id){return items.some(function(i){return i.id===id})}
  function render(){
    document.querySelectorAll('.wc-n').forEach(function(n){n.textContent=items.length});
    document.documentElement.classList.toggle('has-cart',items.length>0);
    T.textContent=money(items.reduce(function(s,i){return s+(+i.price||0)},0));
    GO.disabled=!items.length;
    L.innerHTML=items.length?items.map(function(i){
      return '<li><img src="'+esc(i.img)+'" alt=""><span class="wc-nm">'+esc(i.name)+'</span><span>'+money(+i.price||0)+'</span><button class="wc-rm" type="button" data-rm="'+esc(i.id)+'" aria-label="Remove '+esc(i.name)+'">Remove</button></li>'}).join('')
      :'<li class="wc-em">Your cart is empty. Add songs from Music or Shop.</li>';
    document.querySelectorAll('[data-cart-add]').forEach(function(b){
      var inCart=has(b.getAttribute('data-id'));
      b.classList.toggle('in',inCart);
      b.textContent=inCart?'In cart \u2713':(b.getAttribute('data-label')||'Add to cart');
    });
  }
  function open(){E.textContent='';pan.classList.add('on');dim.classList.add('on');pan.setAttribute('aria-hidden','false');setTimeout(function(){pan.querySelector('.wc-x').focus()},50)}
  function close(){pan.classList.remove('on');dim.classList.remove('on');pan.setAttribute('aria-hidden','true')}
  function bump(){document.querySelectorAll('[data-cart-open]').forEach(function(b){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')})}

  document.addEventListener('click',function(e){
    var a=e.target.closest('[data-cart-add]');
    if(a){
      e.preventDefault();e.stopPropagation();
      var id=a.getAttribute('data-id');
      if(has(id)){open();return}
      items.push({id:id,name:a.getAttribute('data-name'),price:parseFloat(a.getAttribute('data-price')),img:a.getAttribute('data-img'),link:a.getAttribute('data-link')});
      save();render();bump();track('AddToCart',{song:a.getAttribute('data-name')});
      return;
    }
    if(e.target.closest('[data-cart-open]')){e.preventDefault();open();return}
    var rm=e.target.closest('[data-rm]');
    if(rm){var rid=rm.getAttribute('data-rm');items=items.filter(function(i){return i.id!==rid});save();render()}
  },true);
  dim.addEventListener('click',close);
  pan.querySelector('.wc-x').addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});

  GO.addEventListener('click',function(){
    if(!items.length)return;
    track('PlatformClick',{platform:'Direct',song:items.map(function(i){return i.name}).join(', ')});
    if(items.length===1&&items[0].link){location.href=items[0].link;return}
    GO.disabled=true;GO.textContent='Opening checkout\u2026';E.textContent='';
    fetch(WORKER+'/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:items.map(function(i){return i.id})})})
      .then(function(r){return r.json()}).then(function(d){
        if(d&&d.url){location.href=d.url;return}
        throw new Error((d&&d.error)||'Checkout could not start.');
      }).catch(function(err){
        E.textContent=err.message&&err.message!=='Failed to fetch'?err.message:'Checkout could not start. Try again.';
        GO.disabled=false;GO.textContent='Checkout';
      });
  });
  // someone who backs out of Stripe lands on /shop/?cart=open with the cart still there
  addEventListener('pageshow',function(){GO.disabled=!items.length;GO.textContent='Checkout'});
  render();
  if(/[?&]cart=open/.test(location.search)&&items.length)open();
  window.WRCart={open:open,render:render};
})();
