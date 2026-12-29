/* WHOSRILA 3D logo: the logo.svg outline extruded with a round bevel, polished gold,
   lit by a studio environment. Idle turntable, hover tilt, drag spin, 3-axis tumble on click.
   Loaded as a module after three.js via the import map in each page. */
import * as THREE from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

{
const box=document.getElementById('logo');
try{
  const svg=await (await fetch('/images/logo-3d.svg')).text();
  const data=new SVGLoader().parse(svg);
  const shapes=data.paths.flatMap(p=>SVGLoader.createShapes(p));
  // soft, pillowy extrusion with a deep round bevel. Kept light (~85k triangles for both halves, was 1.1M):
  // the logo is never shown bigger than ~60px, and the dense version made every swipe and scroll stutter on phones
  const geo=new THREE.ExtrudeGeometry(shapes,{depth:22,curveSegments:8,bevelEnabled:true,bevelThickness:24,bevelSize:8,bevelOffset:-1,bevelSegments:6});
  // flip SVG's y-down with a ROTATION (a negative scale turns faces inside out = the "caved in" look)
  geo.center(); geo.rotateX(Math.PI);
  geo.computeBoundingBox(); const half=geo.boundingBox.max.z-geo.boundingBox.min.z;
  geo.translate(0,0,half/2);                       // front half sits in front of z=0
  const geoB=geo.clone().rotateY(Math.PI);           // back half: same logo turned around, so it reads right from behind too
  const ren=new THREE.WebGLRenderer({antialias:true,alpha:true});
  ren.toneMapping=THREE.ACESFilmicToneMapping; ren.toneMappingExposure=1.2;
  ren.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  const pm=new THREE.PMREMGenerator(ren);
  scene.environment=pm.fromScene(new RoomEnvironment(),.03).texture;   // studio reflections instead of many lights
  // polished metals: gold, silver, or gold face with silver rounded edges
  const gold=new THREE.MeshPhysicalMaterial({emissive:0x2a1800,color:0xE0A21E,metalness:1,roughness:.26,clearcoat:.4,clearcoatRoughness:.1,envMapIntensity:1.5});
  const silver=new THREE.MeshPhysicalMaterial({emissive:0x1a2540,color:0xF4F5F7,metalness:1,roughness:.28,clearcoat:.5,clearcoatRoughness:.06,envMapIntensity:2.6});
  const looks={gold:[gold,gold],silver:[silver,silver],both:[gold,silver]};
  const mesh=new THREE.Mesh(geo,looks.gold), meshB=new THREE.Mesh(geoB,looks.gold);
  window.logoLook=n=>{mesh.material=meshB.material=looks[n]||looks.gold;box.classList.toggle('silver',n==='silver')};
  const rig=new THREE.Group(); rig.add(mesh,meshB); scene.add(rig);
  // The glow is a soft light that follows the logo's own outline as it turns (CSS drop-shadows on this canvas, see css/w.css).
  const key=new THREE.DirectionalLight(0xffffff,1.2); key.position.set(-600,800,1000); scene.add(key);
  const cam=new THREE.PerspectiveCamera(26,786/800,10,10000);
  const ext=800*1.5;
  cam.position.z=(ext/2)/Math.tan(THREE.MathUtils.degToRad(13));
ren.setPixelRatio(Math.min(devicePixelRatio,2));
  box.appendChild(ren.domElement); box.classList.add('gl');
  let w=0,px=0,py=0,tx=0,ty=0,turn=0,speed=.45,lean=0,dock=0;const TAU=Math.PI*2;
  const spin=new THREE.Vector3(),spinT=new THREE.Vector3();
  // full 360 tumble on X, Y and Z together
  window.logoSpin=d=>{const f=Math.PI*2*(d||1);spinT.x+=f;spinT.y+=f;spinT.z+=f*(Math.random()<.5?1:-1)};
  // interaction: hover tilts toward the cursor, drag spins with inertia, click spins a full turn
  let hover=0,hov=false,drag=null,dragY=0,dragX=0,vy=0,vx=0,sc=1;
  addEventListener('pointermove',e=>{
    const r=box.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    if(hov||drag){tx=(e.clientX-cx)/(r.width*.7);ty=(e.clientY-cy)/(r.height*.7)}
    else{tx=(e.clientX/innerWidth-.5)*.4;ty=(e.clientY/innerHeight-.5)*.4}
    tx=Math.max(-1,Math.min(1,tx));ty=Math.max(-1,Math.min(1,ty));
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
      vy=dx*.012;vx=dy*.008;dragY+=vy;dragX+=vx;if(drag.moved>6)window.logoDragged=true}
  });
  box.addEventListener('pointerenter',()=>{hov=true;box.style.cursor='grab'});
  box.addEventListener('pointerleave',()=>{hov=false});
  box.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,moved:0};window.logoDragged=false;box.setPointerCapture(e.pointerId);box.style.cursor='grabbing'});
  const up=()=>{if(!drag)return;drag=null;box.style.cursor='grab';setTimeout(()=>{window.logoDragged=false},0)};
  box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
  box.style.touchAction='none';
  const still=matchMedia('(prefers-reduced-motion:reduce)');
  // a frame of the logo exactly as it is turned right now (used by the click echo in js/w-click.js)
  window.logoSnap=()=>{ren.render(scene,cam);return ren.domElement};
  const clock=new THREE.Clock();
  ren.setAnimationLoop(()=>{
    const cw=Math.round(box.clientWidth*1.5);
    if(cw!==w&&cw>0){w=cw;ren.setSize(cw,Math.round(cw*800/786),false)}
    const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime,k=1-Math.exp(-4*dt);
    spin.lerp(spinT,1-Math.exp(-2.6*dt)); px+=(tx-px)*k; py+=(ty-py)*k;
    if(!drag){vy*=Math.exp(-2*dt);vx*=Math.exp(-2*dt);dragY+=vy;dragX+=vx;
      const nx=Math.round(dragX/(Math.PI*2))*Math.PI*2; dragX+=(nx-dragX)*(1-Math.exp(-1.2*dt))}
    if(window.cursorMode){hov=false;drag=null}
    const cv=Math.max(-40,Math.min(40,window.curVel||0));window.curVel=(window.curVel||0)*Math.exp(-6*dt);lean+=(cv-lean)*k;
    hover+=((hov||drag?1:0)-hover)*(1-Math.exp(-8*dt));
    rig.scale.setScalar(1+hover*.08);
    // docked in the menu: stop turning and settle facing front, so it fits its logo-shaped slot
    dock+=((window.logoDocked?1:0)-dock)*(1-Math.exp(-7*dt));
    speed+=((hover>.5||window.logoDocked?0:.45)-speed)*(1-Math.exp(-3*dt)); turn+=speed*dt;   // slow turntable, pauses while you hover
    if(still.matches){rig.rotation.set((-.08+dragX)*(1-dock),(.25+dragY)*(1-dock),0);rig.position.y=0}
    else{
      const fx=spin.x+dragX+py*.5*hover+Math.sin(t*.5)*.07, fy=spin.y+dragY+turn+px*.7*hover, fz=spin.z+Math.sin(t*.4)*.04-lean*.012;
      const front=a=>Math.round(a/TAU)*TAU;
      rig.rotation.x=fx+(front(fx)-fx)*dock;
      rig.rotation.y=fy+(front(fy)-fy)*dock;
      rig.rotation.z=fz+(front(fz)-fz)*dock;
      rig.position.y=Math.sin(t*1.1)*12*(1-hover*.8)*(1-dock);
    }
    if(dock>.5)rig.scale.setScalar(1);
    const gb=window.glowBoost||1;window.glowBoost=1+(gb-1)*Math.exp(-3*dt);box.style.setProperty('--gb',(still.matches?1:(.85+.15*Math.sin(t*2.8)))*Math.min(gb,2.4));
    ren.render(scene,cam);
  });
}catch(e){box.classList.remove('gl')}
box.addEventListener('keydown',e=>{if(e.key==='Enter'&&window.wrGo)window.wrGo('/')});
}
