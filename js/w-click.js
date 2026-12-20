/* Click feedback: every click sends a gold ring out from the pointer and flashes
   the 3D logo's glow. Transform and opacity only; reduced motion gets a short fade. */
(function(){
  var rm=matchMedia('(prefers-reduced-motion:reduce)');
  addEventListener('pointerdown',function(e){
    if(e.button!==0)return;
    window.glowBoost=2.4;
    var r=document.createElement('i');r.className='ripple';r.setAttribute('aria-hidden','true');
    r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';document.body.appendChild(r);
    var G=window.gsap;
    if(!G){setTimeout(function(){r.remove()},600);return}
    if(rm.matches)G.fromTo(r,{scale:1,opacity:.6},{opacity:0,duration:.25,onComplete:function(){r.remove()}});
    else{G.fromTo(r,{scale:.15},{scale:1.6,duration:.7,ease:'power2.out'});G.fromTo(r,{opacity:1},{opacity:0,duration:.7,ease:'power2.in',onComplete:function(){r.remove()}})}
  },{passive:true});
})();
