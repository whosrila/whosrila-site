/* Fade content up as it scrolls into view. Content stays visible without JS. */
(function(){
  if(!('IntersectionObserver' in window)) return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var SEL='h1,h2,h3,h4,p,img,iframe,video,figure,article,li,blockquote,table,form,dl,.btn,.card,.pl,.feat,.stamp,.eyebrow,.lede,.tag,[class*="-btns"],[class*="-grid"]>*';
  var SKIP='.reveal,header.top,footer,#player,.player,.tabs,.mini,#mini,.mp,dialog,[hidden],.lightbox,#lightbox,.sr,.hero-media,script,noscript';
  var picked=[],set=new Set(),vh=innerHeight;
  document.querySelectorAll(SEL).forEach(function(el){
    if(el.closest(SKIP)) return;
    for(var a=el.parentElement;a;a=a.parentElement){ if(set.has(a)) return; }
    var cs=getComputedStyle(el);
    if(cs.position==='fixed'||cs.display==='none'||cs.visibility==='hidden') return;
    var r=el.getBoundingClientRect();
    if(r.height===0||r.height>vh*1.4) return;
    set.add(el); picked.push(el);
  });
  var io=new IntersectionObserver(function(es){
    var i=0;
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      var el=e.target; io.unobserve(el);
      el.style.setProperty('--rvd',Math.min(i++,6)*70+'ms');
      el.classList.add('in');
      setTimeout(function(){ el.classList.remove('rv','in'); el.style.removeProperty('--rvd'); },1400);
    });
  },{rootMargin:'0px 0px -8% 0px',threshold:0.01});
  picked.forEach(function(el){ el.classList.add('rv'); io.observe(el); });
})();

/* Logo turns as the page scrolls (header logo and the phone Home tab).
   Uses the separate `rotate` property so the hover spin (transform) still works. */
(function(){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var logos = document.querySelectorAll('header.top .logo img, .tabs .tab-home img');
  if(!logos.length) return;
  var ticking = false;
  function turn(){
    ticking = false;
    var deg = (window.scrollY * 0.35) % 360;
    for(var i = 0; i < logos.length; i++) logos[i].style.rotate = deg.toFixed(1) + 'deg';
  }
  window.addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(turn); } }, {passive:true});
})();
