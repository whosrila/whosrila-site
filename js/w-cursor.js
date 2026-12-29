/* The glowing gold 3D logo as the mouse cursor, for pages outside the main app
   (privacy, licence, download). Desktop mice only; phones keep their normal touch. */
(function(){
  var fine=matchMedia('(hover:hover) and (pointer:fine)'),rm=matchMedia('(prefers-reduced-motion:reduce)');
  var logo=document.getElementById('logo');if(!logo||!window.gsap||!fine.matches||rm.matches)return;
  var G=window.gsap,CS=40;
  document.documentElement.classList.add('nocur');
  var xTo=G.quickTo(logo,'x',{duration:.45,ease:'power3'}),yTo=G.quickTo(logo,'y',{duration:.45,ease:'power3'}),lx=0,on=false;
  addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse')return;
    if(!on){on=true;G.set(logo,{x:e.clientX-CS/2,y:e.clientY-CS/2});document.documentElement.classList.add('cur')}
    var field=e.target.closest&&e.target.closest('input,textarea'),off=field?24:0;
    xTo(e.clientX-CS/2+off);yTo(e.clientY-CS/2+off);
    window.curVel=(window.curVel||0)+(e.clientX-lx)*.6;lx=e.clientX;
    var hot=e.target.closest&&e.target.closest('a,button,input,label');
    window.curScale=field?.6:hot?1.35:1;
    if(!window.curPress)G.to(logo,{scale:window.curScale,duration:.25,ease:'power3.out',overwrite:'auto'});
  });
  document.addEventListener('pointerleave',function(){if(on)G.to(logo,{autoAlpha:0,duration:.2})});
  document.addEventListener('pointerenter',function(){if(on)G.to(logo,{autoAlpha:1,duration:.2})});
  window.cursorMode=true;
})();
