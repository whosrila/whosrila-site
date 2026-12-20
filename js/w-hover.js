/* Hover reactions, desktop mice only.
   - Buttons and menu links lean toward the pointer (magnetic), then spring back.
   - Cover art and photos tilt in 3D toward the pointer.
   Transform only, via GSAP; nothing runs with reduced motion or on touch screens. */
(function(){
  var G=window.gsap;
  if(!G||!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var MAG='.pill,.bar nav a,.bar .slot,.bar .home,.legal nav a,.mini .own,.mini .pp,.hero form button,.mail button';
  var TILT='.hero>a,#p-music .pic,#p-song .feat .pic,#p-epk .feat .pic,.kits a,.item>a,.tee img,#p-press>.pic,.photos a,.stack';
  var mag=null,tilt=null;
  function release(el,isTilt){
    if(!el)return;
    G.to(el,isTilt?{rotationX:0,rotationY:0,duration:.6,ease:'power3.out'}:{x:0,y:0,duration:.5,ease:'elastic.out(1,.45)'});
  }
  document.addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse')return;
    var t=e.target.closest?e.target:null;if(!t)return;
    var m=t.closest(MAG);
    if(m!==mag){release(mag,false);mag=m}
    if(m){var r=m.getBoundingClientRect();
      G.to(m,{x:(e.clientX-(r.left+r.width/2))*.25,y:(e.clientY-(r.top+r.height/2))*.35,duration:.3,ease:'power3.out',overwrite:'auto'})}
    var k=t.closest(TILT);
    if(k!==tilt){release(tilt,true);tilt=k}
    if(k){var q=k.getBoundingClientRect(),px=(e.clientX-q.left)/q.width-.5,py=(e.clientY-q.top)/q.height-.5;
      G.to(k,{rotationY:px*14,rotationX:-py*14,transformPerspective:900,duration:.4,ease:'power3.out',overwrite:'auto'})}
  },{passive:true});
  document.addEventListener('pointerleave',function(){release(mag,false);release(tilt,true);mag=tilt=null});
})();
