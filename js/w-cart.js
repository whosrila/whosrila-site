/* WHOSRILA cart.
   Fans add songs (or the collection), then pay once for all of them. The cart
   lives in localStorage. Checkout posts the Stripe product names to the
   downloads Worker (POST /api/checkout), which builds one Stripe Checkout with
   prices it looks up itself, so nothing in the browser can change what is
   charged. One item alone goes straight to its own Stripe payment link.
   Any element with [data-cart-add] adds an item:
     data-id    exact Stripe product name, e.g. "WHOSRILA - Made You"
     data-name  shown name   data-price  number   data-img  cover URL
     data-link  that item's own payment link   data-label  button text
     data-pwyw  "1" = add and open the cart on the amount, to pay what you want
   Each line in the cart takes an amount: the song's price is the minimum. */
(function(){
  'use strict';
  var WORKER='https://whosrila-downloads.whosrila.workers.dev', KEY='wr_cart';
  function load(){try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(items))}catch(e){}}
  function money(n){return '$'+(n%1?n.toFixed(2):String(n))}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function track(e,d){try{window.wrTrack&&window.wrTrack(e,d||{})}catch(_){}}
  var items=load();

  var dim=document.createElement('div');dim.className='wc-dim';
  var pan=document.createElement('aside');pan.className='wc-pan';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','Cart');pan.setAttribute('aria-hidden','true');
  pan.innerHTML='<div class="wc-hd"><h2>Cart<small class="wc-sub">Pay what you want on any song</small></h2><button class="wc-x" type="button" aria-label="Close cart">\u00d7</button></div>'+
    '<ul class="wc-ls scroll"></ul>'+
    '<div class="wc-ft"><div class="wc-tot"><span>Total</span><span class="wc-t">$0.00</span></div>'+
    '<button class="wc-go pill k" type="button">Checkout</button>'+
    '<p class="wc-err" role="alert"></p><p class="wc-note">One payment. Every song downloads right after.</p></div>';
  var fab=document.createElement('button');fab.type='button';fab.className='wc-fab';fab.setAttribute('data-cart-open','');fab.setAttribute('aria-label','Open cart');
  fab.innerHTML='Cart <b class="wc-n">0</b>';
  document.body.appendChild(dim);document.body.appendChild(pan);document.body.appendChild(fab);
  var L=pan.querySelector('.wc-ls'),T=pan.querySelector('.wc-t'),GO=pan.querySelector('.wc-go'),E=pan.querySelector('.wc-err');

  function has(id){return items.some(function(i){return i.id===id})}
  function amt(i){var a=+i.amount;return a>=+i.price?a:(+i.price||0)}
  function focusAmt(id){setTimeout(function(){var f=pan.querySelector('[data-amt="'+(window.CSS&&CSS.escape?CSS.escape(id):id)+'"]');if(f){f.focus();f.select()}},380)}
  // fly the artwork from the button into the cart
  function fly(from){
    var G=window.gsap,src=from.closest('.item,.song,.bundle,#p-song,.hero');src=src&&src.querySelector('img');
    var to=[].slice.call(document.querySelectorAll('[data-cart-open]')).filter(function(b){return b.offsetParent})[0];
    if(!G||!src||!to||matchMedia('(prefers-reduced-motion:reduce)').matches){bump();return}
    var a=src.getBoundingClientRect(),b=to.getBoundingClientRect(),c=src.cloneNode();c.className='wc-fly';c.removeAttribute('id');
    var s=Math.min(120,a.width);Object.assign(c.style,{left:(a.left+a.width/2-s/2)+'px',top:(a.top+a.height/2-s/2)+'px',width:s+'px',height:s+'px'});document.body.appendChild(c);
    var dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
    // magnet: a small lift, then it is pulled in, speeding up as it nears the cart
    G.timeline({onComplete:function(){c.remove();bump()}})
      .to(c,{y:-14,scale:1.04,duration:.28,ease:'power2.out'},0)
      .to(c,{x:dx,y:dy,duration:1.05,ease:'power3.in'},.28)
      .to(c,{scale:.12,duration:1.05,ease:'power2.in'},.28)
      .to(c,{opacity:0,duration:.15},1.2);
  }
  function render(){
    document.querySelectorAll('.wc-n').forEach(function(n){n.textContent=items.length});
    document.documentElement.classList.toggle('has-cart',items.length>0);
    T.textContent=money(items.reduce(function(s,i){return s+amt(i)},0));
    GO.disabled=!items.length;
    L.innerHTML=items.length?items.map(function(i){
      var a=amt(i),id=esc(i.id),chips=[+i.price,5,10,20].filter(function(v,k){return k===0||v>i.price});
      return '<li><img src="'+esc(i.img)+'" alt=""><span class="wc-nm">'+esc(i.name)+'</span>'+
        '<button class="wc-rm" type="button" data-rm="'+id+'" aria-label="Remove '+esc(i.name)+'">\u00d7</button>'+
        '<div class="wc-set"><span class="wc-lb">Set your price <small>min '+money(+i.price)+'</small></span>'+
        '<span class="wc-ctl"><button type="button" class="wc-st" data-step="-1" data-for="'+id+'" aria-label="Lower price"'+(a<=i.price?' disabled':'')+'>\u2212</button>'+
        '<label class="wc-amt"><span>$</span><input type="number" inputmode="decimal" min="'+i.price+'" max="500" step="0.01" value="'+a.toFixed(2)+'" data-amt="'+id+'" aria-label="Your price for '+esc(i.name)+', minimum '+money(+i.price)+'"></label>'+
        '<button type="button" class="wc-st" data-step="1" data-for="'+id+'" aria-label="Raise price">+</button></span>'+
        '<span class="wc-chips">'+chips.map(function(v){return '<button type="button" class="wc-chip'+(Math.abs(a-v)<.001?' on':'')+'" data-set="'+v+'" data-for="'+id+'">'+money(v)+'</button>'}).join('')+'</span></div></li>'}).join('')
      :'<li class="wc-em">Your cart is empty. Add songs from Music or Shop.</li>';
    document.querySelectorAll('[data-cart-add]').forEach(function(b){
      var inCart=has(b.getAttribute('data-id'));
      if(b.hasAttribute('data-pwyw'))return;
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
      var id=a.getAttribute('data-id'),pw=a.getAttribute('data-pwyw')==='1';
      if(has(id)){open();if(pw)focusAmt(id);return}
      items.push({id:id,name:a.getAttribute('data-name'),price:parseFloat(a.getAttribute('data-price')),img:a.getAttribute('data-img'),link:a.getAttribute('data-link')});
      save();render();track('AddToCart',{song:a.getAttribute('data-name')});
      if(pw){open();focusAmt(id)}else fly(a);
      return;
    }
    if(e.target.closest('[data-cart-open]')){e.preventDefault();open();return}
    var st=e.target.closest('[data-step],[data-set]');
    if(st&&pan.contains(st)){var it=items.filter(function(i){return i.id===st.getAttribute('data-for')})[0];if(it){
      var v=st.hasAttribute('data-set')?+st.getAttribute('data-set'):Math.floor(amt(it)+ +st.getAttribute('data-step')+1e-9);
      if(st.hasAttribute('data-step')&&+st.getAttribute('data-step')<0&&amt(it)%1>0)v=Math.floor(amt(it));
      if(v<it.price)v=it.price;if(v>500)v=500;it.amount=v;save();render();
      var f=pan.querySelector('[data-amt="'+it.id.replace(/"/g,'\\"')+'"]');if(f){var l=f.closest('.wc-amt');l.classList.remove('pop');void l.offsetWidth;l.classList.add('pop')}}return}
    var rm=e.target.closest('[data-rm]');
    if(rm){var rid=rm.getAttribute('data-rm');items=items.filter(function(i){return i.id!==rid});save();render()}
  },true);
  pan.addEventListener('change',function(e){
    var f=e.target.closest('[data-amt]');if(!f)return;
    var it=items.filter(function(i){return i.id===f.getAttribute('data-amt')})[0];if(!it)return;
    var v=Math.round(parseFloat(f.value)*100)/100;
    if(!(v>=it.price))v=it.price;if(v>500)v=500;
    it.amount=v;f.value=v.toFixed(2);save();render();
    T.textContent=money(items.reduce(function(s,i){return s+amt(i)},0));
  });
  pan.addEventListener('input',function(e){
    var f=e.target.closest('[data-amt]');if(!f)return;
    T.textContent=money(items.reduce(function(s,i){var v=i.id===f.getAttribute('data-amt')?parseFloat(f.value):amt(i);return s+(v>=i.price?v:i.price)},0));
  });
  dim.addEventListener('click',close);
  pan.querySelector('.wc-x').addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});

  GO.addEventListener('click',function(){
    if(!items.length)return;
    track('PlatformClick',{platform:'Direct',song:items.map(function(i){return i.name}).join(', ')});
    var f=document.activeElement;if(f&&f.hasAttribute&&f.hasAttribute('data-amt'))f.dispatchEvent(new Event('change',{bubbles:true}));
    if(items.length===1&&items[0].link&&amt(items[0])<=items[0].price){location.href=items[0].link;return}
    GO.disabled=true;GO.textContent='Opening checkout\u2026';E.textContent='';
    fetch(WORKER+'/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:items.map(function(i){return{id:i.id,amount:amt(i)}})})})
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
