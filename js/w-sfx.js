/* Tiny UI sounds for the 3D logo, made live with Web Audio (no files).
   wrSfx('out') = pops out of the menu slot, wrSfx('in') = clicks back in,
   wrSfx('tap') / wrSfx('hop') = the logo cursor pressed / jumping on release.
   Browsers only allow sound after the first click or key press. */
(function(){
  var ctx=null,ok=false;
  function unlock(){ok=true;try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch(e){}}
  addEventListener('pointerdown',unlock,{capture:true,passive:true});
  addEventListener('keydown',unlock,{capture:true});
  addEventListener('touchend',unlock,{capture:true,passive:true});   // iPhone only allows sound from a finished touch
  function tone(t0,f0,f1,dur,vol,type){
    var o=ctx.createOscillator(),g=ctx.createGain();o.type=type||'sine';
    o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f1,t0+dur);
    g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
    o.connect(g).connect(ctx.destination);o.start(t0);o.stop(t0+dur+0.02);
  }
  window.wrSfx=function(kind){
    if(!ok||!ctx||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    var t=ctx.currentTime+0.01;
    if(kind==='out'){tone(t,320,900,0.16,0.16);tone(t+0.05,900,1400,0.12,0.05,'triangle')}   // rising "bloop"
    else if(kind==='tap'){tone(t,260,140,0.07,0.16);tone(t,1500,900,0.03,0.05,'triangle')}            // soft press "tock"
    else if(kind==='hop'){tone(t,420,1250,0.11,0.09);tone(t+0.03,1250,1700,0.06,0.03,'triangle')}       // little springy jump
    else{tone(t,700,180,0.18,0.18);tone(t+0.16,1800,1600,0.05,0.06,'triangle')}             // falling pop + tiny click as it seats
  };
})();
