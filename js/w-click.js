/* Click feedback for the 3D logo cursor (desktop mouse):
   press  = the logo squashes down and you hear a soft tap,
   release = it jumps up and lands with a bounce,
   and an echo shaped like the logo, turned exactly the way the logo was at
   that moment, grows out of it and fades.
   Phones: a real tap (not a swipe or scroll) gets the same sound and logo-shaped
   echo at the finger, the floating logo hops and drifts toward the tap.
   No 3D logo = the gold ring.
   Transform and opacity only; reduced motion gets a short fade. */
(function(){
  var rm=matchMedia('(prefers-reduced-motion:reduce)');
  var logo=document.getElementById('logo');
  function ring(x,y,G){
    var r=document.createElement('i');r.className='ripple';r.setAttribute('aria-hidden','true');
    r.style.left=x+'px';r.style.top=y+'px';document.body.appendChild(r);
    if(!G){setTimeout(function(){r.remove()},600);return}
    if(rm.matches)G.fromTo(r,{scale:1,opacity:.6},{opacity:0,duration:.25,onComplete:function(){r.remove()}});
    else{G.fromTo(r,{scale:.15},{scale:1.6,duration:.7,ease:'power2.out'});G.fromTo(r,{opacity:1},{opacity:0,duration:.7,ease:'power2.in',onComplete:function(){r.remove()}})}
  }
  // outline of the logo as it looks right now: silhouette grown by a few px, minus the silhouette itself
  function echo(G,x,y){
    var src=window.logoSnap&&window.logoSnap();if(!src||!src.width)return false;
    var box=src.getBoundingClientRect();if(!box.width)return false;
    var S=3,P=10,w=Math.round(box.width*S)+P*2,h=Math.round(box.height*S)+P*2;
    var sil=document.createElement('canvas');sil.width=w;sil.height=h;var a=sil.getContext('2d');
    a.drawImage(src,P,P,w-P*2,h-P*2);a.globalCompositeOperation='source-in';a.fillStyle='#FFB81E';a.fillRect(0,0,w,h);
    var c=document.createElement('canvas');c.width=w;c.height=h;var b=c.getContext('2d'),T=5;
    for(var i=0;i<16;i++){var an=i/16*Math.PI*2;b.drawImage(sil,Math.cos(an)*T,Math.sin(an)*T)}
    b.globalCompositeOperation='destination-out';b.drawImage(sil,0,0);
    // nothing drawn (logo hidden or not rendered yet): use the ring instead
    var px=b.getImageData(0,0,w,h).data,any=false;for(var j=3;j<px.length;j+=64){if(px[j]>20){any=true;break}}
    if(!any)return false;
    c.className='echo';c.setAttribute('aria-hidden','true');
    var cw=w/S,ch=h/S;c.style.width=cw+'px';c.style.height=ch+'px';
    if(x==null){x=box.left+box.width/2;y=box.top+box.height/2}
    c.style.left=(x-cw/2)+'px';c.style.top=(y-ch/2)+'px';
    document.body.appendChild(c);
    if(!G||rm.matches){(G?G.fromTo(c,{opacity:.8},{opacity:0,duration:.3,onComplete:function(){c.remove()}}):setTimeout(function(){c.remove()},400));return true}
    G.fromTo(c,{scale:.9},{scale:2.4,duration:.85,ease:'power2.out'});
    G.fromTo(c,{opacity:1},{opacity:0,duration:.85,ease:'power2.in',onComplete:function(){c.remove()}});
    return true;
  }
  // phones: only a quick tap that didn't move counts (swipes and scrolls stay quiet and smooth)
  var tap=null;
  addEventListener('pointerdown',function(e){if(e.pointerType==='touch'&&e.isPrimary)tap={x:e.clientX,y:e.clientY,t:performance.now()}},{passive:true});
  addEventListener('pointermove',function(e){if(tap&&e.pointerType==='touch'&&Math.abs(e.clientX-tap.x)+Math.abs(e.clientY-tap.y)>12)tap=null},{passive:true});
  addEventListener('pointercancel',function(){tap=null},{passive:true});
  addEventListener('pointerup',function(e){
    if(e.pointerType!=='touch'||!tap)return;var t=tap;tap=null;
    if(performance.now()-t.t>450||Math.abs(e.clientX-t.x)+Math.abs(e.clientY-t.y)>12)return;
    var G=window.gsap;window.glowBoost=2.4;
    window.wrSfx&&wrSfx('tap');
    var fl=window.floatMode&&logo;
    if(!(fl&&echo(G,t.x,t.y)))ring(t.x,t.y,G);
    if(!fl||!G||rm.matches)return;
    window.floatToward&&window.floatToward(t.x,t.y);
    window.logoSpin&&window.logoSpin(1);
    var cv=logo.querySelector('canvas');
    G.timeline({overwrite:'auto'}).to(logo,{scale:.72,duration:.1,ease:'power3.out'}).to(logo,{scale:1,duration:.6,ease:'elastic.out(1,.45)'});
    if(cv){G.killTweensOf(cv,'y');G.timeline().to(cv,{y:-22,duration:.18,delay:.08,ease:'power2.out'}).to(cv,{y:0,duration:.45,ease:'bounce.out'})}
    setTimeout(function(){window.wrSfx&&wrSfx('hop')},90);
  },{passive:true});
  addEventListener('pointerdown',function(e){
    if(e.button!==0||e.pointerType==='touch')return;
    window.glowBoost=2.4;
    var G=window.gsap,cur=window.cursorMode&&e.pointerType==='mouse'&&logo;
    if(!cur){ring(e.clientX,e.clientY,G);return}
    window.wrSfx&&wrSfx('tap');
    if(!echo(G))ring(e.clientX,e.clientY,G);
    if(!G||rm.matches)return;
    window.curPress=true;
    window.logoSpin&&window.logoSpin(1);
    G.to(logo,{scale:(window.curScale||1)*.72,duration:.12,ease:'power3.out',overwrite:'auto'});
  },{passive:true});
  function release(){
    if(!window.curPress)return;window.curPress=false;
    var G=window.gsap;if(!G||!logo)return;
    var cv=logo.querySelector('canvas'),s=window.curScale||1;
    G.fromTo(logo,{scale:s*1.3},{scale:s,duration:.6,ease:'elastic.out(1,.45)',overwrite:'auto'});
    if(cv){G.killTweensOf(cv,'y');G.timeline().to(cv,{y:-18,duration:.16,ease:'power2.out'}).to(cv,{y:0,duration:.42,ease:'bounce.out'})}
    window.wrSfx&&wrSfx('hop');
  }
  addEventListener('pointerup',release,{passive:true});
  addEventListener('pointercancel',release,{passive:true});
})();
