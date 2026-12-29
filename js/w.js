/* WHOSRILA site app.
   Every page of the main site is the same shell (built by tools/build-site.py);
   this file picks the page from the URL, fills it from js/w-data.js, and moves
   between pages without a reload so the mini player and the 3D logo keep going.
   Animation follows the web-animation-skills rules: GSAP timelines, transform and
   opacity only, FLIP for the logo flight, exits faster than entrances, and
   reduced motion keeps only short fades. */
(function(){
'use strict';
const D=window.WR, songs=D.songs, vids=D.vids;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const mob=()=>matchMedia('(max-width:760px)').matches;
const touch=matchMedia('(pointer:coarse)').matches;
const track=(e,d)=>{try{window.wrTrack&&window.wrTrack(e,d||{})}catch(_){}};
const S=k=>songs.find(s=>s.k===k);
const ext='target="_blank" rel="noopener"';
const year=s=>s.rel.slice(-4);
const solo=s=>s.m==='Single'||s.m==='Acoustic';
const who=s=>solo(s)?'WHOSRILA':s.m;
const cell=([a,b])=>`<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`;
const buyOf=s=>s.buy||s.itunes;
const priceOf=s=>s.buy?'$2.99':'iTunes';
const addBtn=(s,label,cls)=>`<button class="${cls}" type="button" data-cart-add data-id="${esc(s.pid)}" data-name="${esc(s.t)}" data-price="2.99" data-img="${s.img}" data-link="${esc(s.buy)}" data-label="${esc(label)}">${esc(label)}</button>`;
const pwBtn=(s,cls)=>`<button class="${cls} pw" type="button" data-cart-add data-pwyw="1" data-id="${esc(s.pid)}" data-name="${esc(s.t)}" data-price="2.99" data-img="${s.img}" data-link="${esc(s.buy)}">Pay what you want<i class="pwm"><span class="dot"> \u00b7 </span>min $2.99</i></button>`;
// the price button; hovering it shows a second one to pay what you want
const buySet=(s,label,cls)=>`<span class="buyset">${addBtn(s,label,cls)}${pwBtn(s,'pill sm')}</span>`;
const cartSync=()=>{window.WRCart&&window.WRCart.render()};

/* ---------- song + press kit pages ---------- */
function fillSong(k){
  const s=S(k);if(!s)return false;
  $('#p-song').dataset.song=s.t;
  $('#sImg').src=$('#sImgM').src=s.img;$('#sImg').alt=$('#sImgM').alt=s.t+' cover art';$('#sT').textContent=s.t;
  $('#sTag').textContent=k==='madeyou'?'Single \u00b7 out now':(solo(s)?'Single':'Feature')+' \u00b7 '+year(s);
  $('#sA').textContent=who(s);
  const f=[['Released',s.rel],['Length',s.d]];
  if(s.bpm)f.push(['Tempo',s.bpm],['Key',s.key]);
  else f.push(['Producer',((s.cred.find(c=>/Produced/.test(c[0]))||['','Not listed'])[1]).split(',')[0]],['Label',s.label||'Self-released']);
  $('#sFacts').innerHTML=f.map(cell).join('');
  const v=vids.find(x=>x.id===s.yt);
  $('#sBuy').innerHTML=`<button class="pill k" type="button" data-play="${k}">\u25b6 Play</button>`+
    (s.buy?`<a class="pill k" href="${esc(s.buy)}" ${ext}>Buy direct \u00b7 $2.99</a>`+(s.pid?addBtn(s,'Add to cart','pill')+pwBtn(s,'pill'):(s.pwyw?`<a class="pill" href="${esc(s.pwyw)}" ${ext}>Pay what you want</a>`:'')):`<a class="pill k" href="${esc(s.itunes)}" ${ext}>Buy on iTunes</a>`)+
    (s.yt?(v?`<a class="pill" href="/watch?v=${s.yt}">Watch video</a>`:`<a class="pill" href="https://www.youtube.com/watch?v=${s.yt}" ${ext}>Watch video</a>`):'')+
    `<a class="pill" href="/epk/${k}/">Press kit</a>`;
  sVidStop();const vh=s.yt?`<div class="vbox" data-svid="${s.yt}" style="aspect-ratio:${(v?v.r:'16:9').replace(':','/')}"><img src="https://i.ytimg.com/vi/${s.yt}/hqdefault.jpg" alt="${esc(s.t)} video"><span class="vplay">\u25b6</span></div><div class="vcap"><span><b>${esc(v?v.s:'Video')}</b>${v?' \u00b7 '+v.d:''}</span><a href="/epk/${k}/">Press kit \u2192</a></div>`:`<div class="vcap"><a href="/epk/${k}/">Press kit \u2192</a></div>`;
  $('#sVid').innerHTML=vh;$('#sVidM').innerHTML=vh;
  $('#plat').innerHTML=s.plats.map(([n,u])=>`<a href="${esc(u)}" ${ext}>${esc(n)}<span>Play \u2192</span></a>`).join('');
  $('#sLyr').innerHTML=s.lyr.length?'<h3>Lyrics</h3>'+s.lyr.map(p=>`<p>${esc(p)}</p>`).join(''):'';
  $('#p-song .scroll').scrollTop=0;cartSync();
  return true;
}
let sv=null;function sVidStop(){if(sv){sv.destroy();sv=null}$$('.vbox.on').forEach(x=>x.classList.remove('on'))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-svid]');if(!b||b.classList.contains('on')||!window.WRYT)return;
  sVidStop();aud.pause();b.classList.add('on');sv=WRYT.mount(b,b.dataset.svid,{poster:b.querySelector('img').src,custom:true})});
function fillEpk(k){
  const s=S(k);if(!s)return false;
  $('#p-epk').dataset.song=s.t;
  $('#eImg').src=s.img;$('#eImg').alt=s.t+' cover art';$('#eT').textContent=s.t;$('#eA').textContent=who(s)+' \u00b7 '+year(s);
  $('#eArt').href=s.img;$('#eArt').setAttribute('download','WHOSRILA-'+k+'-artwork.jpg');
  $('#eFacts').innerHTML=[['Released',s.rel],['Length',s.d],['Label',s.label||'Self-released'],['Format',solo(s)?'Single':'Feature']].map(cell).join('');
  $('#eAbout').textContent=s.about;
  $('#eCred').innerHTML=s.cred.map(cell).join('');
  const c=[['ISRC',s.isrc]];if(s.upc)c.push(['UPC',s.upc]);if(s.bpm)c.push(['Tempo',s.bpm],['Key',s.key]);c.push(['\u2117',year(s)+' '+(s.label||'WHOSRILA')]);
  $('#eCodes').innerHTML=c.map(cell).join('');
  $('#ePlat').innerHTML=[[`Song page`,`/${k}`]].concat(s.plats).map(([n,u])=>`<a href="${esc(u)}"${u[0]==='/'?'':' '+ext}>${esc(n)}<span>Open \u2192</span></a>`).join('');
  $('#p-epk .scroll').scrollTop=0;
  return true;
}

/* ---------- music list ---------- */
let selK='madeyou';
function drawRows(){
  $('#mRows').innerHTML=songs.map(s=>`<div class="song${s.k===selK?' sel':''}" data-k="${s.k}" data-song="${esc(s.t)}"><span class="cv" data-prev="${s.k}"><img src="${s.img}" alt="" loading="lazy"><button class="cvp" type="button" data-play="${s.k}" aria-label="Play ${esc(s.t)}">\u25b6</button></span><span><span class="n">${esc(s.t)}</span><span class="m">${esc(s.m)}</span></span><span class="t">${s.d}</span><span class="acts"><button class="pill sm play" type="button" data-play="${s.k}" aria-label="Play ${esc(s.t)}">\u25b6</button>${s.pid?buySet(s,'+ Cart','pill sm'):''}<a class="pill sm k" href="${esc(buyOf(s))}" ${ext}>${priceOf(s)}</a></span></div>`).join('');
}
drawRows();cartSync();
$('#mRows').addEventListener('click',e=>{
  const r=e.target.closest('.song');if(!r||e.target.closest('a,button'))return;
  if(e.target.closest('[data-prev]')){nav('/'+r.dataset.k);return}
  if(r.dataset.k===selK&&!mob()){nav('/'+selK);return}
  selK=r.dataset.k;const s=S(selK);
  $('#mImg').src=s.img;$('#mOpen').href='/'+selK;$('#mT').textContent=s.t;$('#mM').textContent=s.m+' \u00b7 '+s.d;
  drawRows();cartSync();
  if(mob())nav('/'+selK);
});
$('#mPlay').addEventListener('click',()=>play(selK));

/* ---------- shop ---------- */
const forSale=songs.filter(s=>s.buy);
$('#stack').innerHTML=forSale.slice(0,7).map(s=>`<img src="${s.img}" alt="" loading="lazy">`).join('');
$('#items').innerHTML=forSale.map(s=>`<div class="item" data-song="${esc(s.t)}"><a href="/${s.k}" class="cv" data-prev="${s.k}"><img src="${s.img}" alt="${esc(s.t)} cover art" loading="lazy"><button class="cvp" type="button" data-play="${s.k}" aria-label="Play ${esc(s.t)}">\u25b6</button></a><b>${esc(s.t)}</b><div class="row"><span>MP3 \u00b7 ${s.d}</span>${s.pid?buySet(s,'$2.99','pill sm k'):`<a class="pill sm k" href="${esc(s.buy)}" ${ext}>$2.99</a>`}</div></div>`).join('');

/* ---------- press kits ---------- */
$('#kits').innerHTML=songs.map(s=>`<a href="/epk/${s.k}/"><img src="${s.img}" alt="" loading="lazy"><b>${esc(s.t)}</b><span>${esc(who(s))} \u00b7 ${year(s)}</span></a>`).join('');

/* ---------- watch ---------- */
const cats=['All','Music videos','Visualisers','Stories','BTS'];
let cat='All',selV=vids[0].id,frame=null,keep=null,keepId=null,live=false,autoT=0;
const wf=$('#wFeat'),wi=$('#wImg');
function drawV(){
  $('#chips').innerHTML=cats.map(c=>`<button class="pill sm${c===cat?' on':''}" type="button" data-c="${c}">${c}</button>`).join('');
  $('#vgrid').innerHTML=vids.filter(v=>cat==='All'||v.c===cat).map(v=>`<a data-v="${v.id}" class="vrow${v.id===selV?' sel':''}" href="/watch?v=${v.id}"><span class="num">${String(vids.indexOf(v)+1).padStart(2,'0')}</span><img src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy"><span><b>${esc(v.t)}</b><small>${esc(v.c==='Music videos'?v.s:v.c+(v.s?' \u00b7 '+v.s:''))}</small></span><span class="dur">${v.d||''}</span></a>`).join('');
}
function shape(r){
  const m=String(r||'16:9').split(':'),q=(+m[0]/+m[1])||16/9;
  wf.style.aspectRatio=m[0]+'/'+m[1];
  // as big as fits: full column width, unless the height would push the caption off screen
  wf.style.width=mob()?`min(100%, calc(${q<1?'50vh':'46vh'} * ${q.toFixed(4)}))`:`min(100%, calc((100vh - var(--hb) - var(--fb) - 170px) * ${q.toFixed(4)}))`;
}
function stopVideo(){
  clearTimeout(autoT);
  if(frame){frame.destroy();frame=null}
  if(keep){keep.destroy();keep=null;keepId=null}
  live=false;wf.classList.remove('on');
}
function selectVideo(id){
  const v=vids.find(x=>x.id===id)||vids[0];
  stopVideo();selV=v.id;shape(v.r);
  wi.onerror=()=>{wi.onerror=null;wi.src='https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'};
  wi.src='https://i.ytimg.com/vi/'+v.id+'/maxresdefault.jpg';
  $('#wT').textContent=v.t;$('#wC').textContent=v.s+(v.d?' \u00b7 '+v.d:'');$('#wK').textContent=v.c;
  $('#wN').innerHTML=String(vids.indexOf(v)+1).padStart(2,'0')+'<span> / '+vids.length+'</span>';wf.classList.remove('peeking');
  drawV();
}
function playVideo(muted){
  if(!window.WRYT||live||frame)return;
  aud.pause();
  if(touch){
    if(!keep){keep=WRYT.mount(wf,selV,{poster:wi.src,custom:true,defer:true,autoMuted:true});keepId=selV}
    if(keepId===selV)keep.start();else{keep.load(selV,wi.src);keepId=selV}
    live=true;
  }else frame=WRYT.mount(wf,selV,{poster:wi.currentSrc||wi.src,custom:true,autoMuted:!!muted});
  wf.classList.add('on');
  track('VideoPlay',{title:$('#wT').textContent,id:selV});
}
drawV();
$('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){cat=b.dataset.c;drawV();$('#vgrid').scrollTop=0}});
$('#vgrid').addEventListener('click',e=>{const a=e.target.closest('[data-v]');if(!a)return;e.preventDefault();e.stopPropagation();
  selectVideo(a.dataset.v);try{history.replaceState(history.state,'','/watch?v='+selV)}catch(_){}
  if(touch){keep=WRYT.mount(wf,selV,{poster:wi.src,custom:true,defer:true,autoMuted:true});keepId=selV}
  playVideo(false)});
wf.addEventListener('click',()=>{if(!live&&!frame)playVideo(false)});
// hovering a row previews its frame on the big screen (only while nothing is playing)
$('#vgrid').addEventListener('pointerover',e=>{const a=e.target.closest('[data-v]');if(!a||live||frame||a.dataset.v===selV){wf.classList.remove('peeking');return}
  const pk=$('#wPeek');pk.onerror=()=>{pk.onerror=null;pk.src='https://i.ytimg.com/vi/'+a.dataset.v+'/hqdefault.jpg'};pk.src='https://i.ytimg.com/vi/'+a.dataset.v+'/maxresdefault.jpg';wf.classList.add('peeking')});
$('#vgrid').addEventListener('pointerleave',()=>wf.classList.remove('peeking'));
function enterWatch(){
  const q=(location.search.match(/[?&]v=([\w-]{11})/)||[])[1];
  selectVideo(q&&vids.some(v=>v.id===q)?q:selV);
  if(touch&&window.WRYT){keep=WRYT.mount(wf,selV,{poster:wi.src,custom:true,defer:true,autoMuted:true});keepId=selV}
  // opens playing the top video, muted (browsers only allow muted autoplay); "Tap for sound" turns it up
  autoT=setTimeout(()=>{if(cur==='watch')playVideo(true)},900);
}

/* ---------- mini player: real previews ---------- */
const aud=$('#aud');let nowK='madeyou';
function setMini(s){$('#miniImg').src=s.img;$('#miniT').textContent=s.t;$('.mini').dataset.song=s.t;
  const o=$('#own');o.href=buyOf(s);o.textContent=s.buy?'Own it':'iTunes'}
function play(k){
  const s=S(k);if(!s)return;
  if(k===nowK&&aud.src&&!aud.paused){aud.pause();return}
  if(k!==nowK||!aud.src){nowK=k;setMini(s);aud.src=s.audio;}
  stopVideo();
  aud.play().catch(()=>{});
  track('PreviewPlay',{song:s.t});
}
const ppSync=()=>{const on=!aud.paused;$('#pp').textContent=on?'\u275a\u275a':'\u25b6';$('#pp').setAttribute('aria-label',on?'Pause':'Play');
  $$('[data-play]').forEach(b=>{if(b.dataset.play===nowK&&b.textContent.includes('Play'))b.textContent=on?'\u275a\u275a Pause':'\u25b6 Play'})};
aud.addEventListener('play',ppSync);aud.addEventListener('pause',ppSync);aud.addEventListener('ended',ppSync);
aud.addEventListener('timeupdate',()=>{if(aud.duration)$('#prog').style.width=(aud.currentTime/aud.duration*100)+'%'});
$('#pp').addEventListener('click',()=>{if(!aud.src)play(nowK);else if(aud.paused){stopVideo();aud.play().catch(()=>{})}else aud.pause()});
document.addEventListener('click',e=>{const p=e.target.closest('[data-play]');if(p){e.preventDefault();play(p.dataset.play);return}
  const v=e.target.closest('[data-prev]');if(v){const k=v.dataset.prev;if(!(k===nowK&&aud.src&&!aud.paused))play(k)}});
// player only shows while a song is playing
let hideT;const playing=on=>{clearTimeout(hideT);if(on)document.documentElement.classList.add('playing');else hideT=setTimeout(()=>document.documentElement.classList.remove('playing'),1200)};
aud.addEventListener('play',()=>playing(true));aud.addEventListener('pause',()=>playing(false));aud.addEventListener('ended',()=>playing(false));
// back to top (shop)
(()=>{const b=$('.totop');if(!b)return;const pg=$('#p-shop');
  const sc=()=>{const els=[pg,...pg.querySelectorAll('.scroll,#items')];return els.find(x=>x.scrollTop>0)||els.find(x=>x.scrollHeight>x.clientHeight+4)||pg};
  pg.addEventListener('scroll',()=>{const x=sc();b.classList.toggle('on',x.scrollTop>240)},true);
  b.addEventListener('click',()=>{pg.querySelectorAll('*').forEach(x=>{if(x.scrollTop>0)x.scrollTo({top:0,behavior:RM.matches?'auto':'smooth'})});pg.scrollTo({top:0,behavior:'smooth'})});})();

/* ---------- sign-up forms ---------- */
function wire(form,url,build,ok){
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const trap=form.querySelector('[name="bot-field"],[name="botcheck"]');
    const inp=form.querySelector('input[type=email]'),btn=form.querySelector('button');
    if(trap&&trap.value)return;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value.trim())){inp.focus();inp.setCustomValidity('Enter a valid email');inp.reportValidity();inp.setCustomValidity('');return}
    btn.disabled=true;const was=btn.textContent;btn.textContent='\u2026';
    fetch(url,{method:'POST',body:build(inp.value.trim()),headers:{Accept:'application/json'}})
      .then(r=>r.json()).then(j=>{if(!ok(j))throw 0;
        const d=document.createElement('p');d.className='done';d.textContent='You\u2019re in. Thank you.';form.replaceWith(d);
        track(form.classList.contains('press')?'press_signup':'Signup',{})})
      .catch(()=>{btn.disabled=false;btn.textContent=was;inp.setCustomValidity('That didn\u2019t go through. Try again in a moment.');inp.reportValidity();inp.setCustomValidity('')});
  });
}
wire($('form.fan'),'https://app.kit.com/forms/9777004/subscriptions',em=>{const d=new FormData();d.append('email_address',em);return d},
  j=>j&&(j.success===true||!!j.subscription||j.status==='success'));
wire($('form.press'),'https://api.web3forms.com/submit',em=>{const d=new FormData();d.append('access_key','71705d41-553f-47fe-a068-61822ae89277');d.append('subject','Press list signup \u2014 WHOSRILA');d.append('email',em);return d},
  j=>j&&j.success===true);

/* ---------- router: real URLs, no reloads ---------- */
const SITE='WHOSRILA';
function route(path){
  const p=path.replace(/\/index\.html$/,'').replace(/\/+$/,'').replace(/^\/+/,'').toLowerCase();
  if(p==='')return['home'];
  if(p==='music')return['music'];
  if(p==='watch')return['watch'];
  if(p==='shop')return['shop'];
  if(p==='press')return['press'];
  if(p==='whofasound'||p==='playlists')return['playlists'];
  if(p==='epk')return['kits'];
  let m=p.match(/^epk\/([a-z]+)$/);if(m&&S(m[1]))return['epk',m[1]];
  if(S(p))return['song',p];
  return null;
}
const TITLES={home:'WHOSRILA \u2014 Reggae artist from Kingston, Jamaica',music:'Music \u2014 '+SITE,watch:'Watch \u2014 '+SITE,shop:'Shop \u2014 '+SITE,press:'Press \u2014 '+SITE,playlists:'Playlists \u2014 '+SITE,kits:'Press kits \u2014 '+SITE};
const logo=$('#logo');
const pages=['home','music','song','epk','kits','watch','shop','press','playlists'];
let cur=null,tl=null,curFull=null;
const RM=matchMedia('(prefers-reduced-motion:reduce)');
const slot=()=>$(mob()?'[data-slot="m"]':'[data-slot="d"]');
const G=window.gsap;
function snap(el){
  if(window.cursorMode||window.floatMode)return;
  if(typeof started!=='undefined'&&started){if(el===slot())dock();return}
  const r=el.getBoundingClientRect();
  Object.assign(logo.style,{width:r.width+'px',left:r.left+'px',top:r.top+'px'});
  if(G)G.set(logo,{x:0,y:0,scale:1});
}
function flipTo(el,t,at){
  if(window.cursorMode||window.floatMode)return;
  if(typeof started!=='undefined'&&started)return;
  const f=logo.getBoundingClientRect();snap(el);const l=logo.getBoundingClientRect();
  if(!G||RM.matches||!l.width)return;
  t.fromTo(logo,{x:f.left-l.left,y:f.top-l.top,scale:f.width/l.width,transformOrigin:'0 0'},{x:0,y:0,scale:1,duration:.65,ease:'power3.inOut'},at);
}
const PARTS='.title,.sub,.out,.pic,.meta,.player,.wcap,.chips,.bundle,.tee,.facts,.buy,.lede,.hero .l,.hero .cover,.hero .r>*,.song,.vgrid a,.item,.pl,.ptext>p,.back';
const parts=pg=>[...pg.querySelectorAll(PARTS)].filter(e=>e.offsetParent!==null).slice(0,16);
function showPage(h){
  $$('.page').forEach(p=>p.classList.toggle('on',p.id==='p-'+h));
  const key={song:'/music',epk:'/press',kits:'/press',playlists:'/whofasound'}[h]||'/'+h;
  $$('.bar nav a,.tabs a').forEach(a=>{const on=a.getAttribute('href')===key;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  window.wrPage=h;dispatchEvent(new CustomEvent('wr:page',{detail:h}));
}
let backTo=null;
function go(first){
  const r=route(location.pathname)||['home'];let [h,arg]=r;
  if(h==='song'){fillSong(arg);const fr=cur&&cur!=='song'?cur:null;
    if(fr||!backTo){backTo=fr==='shop'?['/shop','Back to shop']:fr==='watch'?['/watch','Back to watch']:fr==='home'?['/','Back home']:['/music','Back to music']}
    $$('#p-song .back:not(.all)').forEach(a=>{a.href=backTo[0];a.textContent='\u2190 '+backTo[1];let n=a.nextElementSibling;const want=backTo[0]!=='/music';
      if(want&&!(n&&n.classList.contains('all'))){n=document.createElement('a');n.className='back all';n.href='/music';n.textContent='All music';a.after(n)}
      if(!want&&n&&n.classList.contains('all'))n.remove()});}
  if(h==='epk')fillEpk(arg);
  document.title=h==='song'?S(arg).t+' \u2014 '+SITE:h==='epk'?S(arg).t+' press kit \u2014 '+SITE:TITLES[h];
  const key=h+(arg||'')+(h==='watch'?location.search:'');if(key===curFull)return;curFull=key;
  if(cur==='watch'&&h!=='watch')stopVideo();
  if(cur==='song')sVidStop();
  if(h==='watch')enterWatch();
  if(h===cur){const pg=$('#p-'+h);if(G&&!first)G.fromTo(parts(pg),{autoAlpha:0,y:10},{autoAlpha:1,y:0,duration:.4,stagger:.03,ease:'power3.out',clearProps:'transform,opacity,visibility'});return}
  const from=cur,old=from&&$('#p-'+from),pg=$('#p-'+h);
  if(tl)tl.progress(1).kill();
  if(!G||first){cur=h;showPage(h);pg.style.opacity=1;snap(slot());return}
  if(from==='home'||h==='home')window.logoSpin&&window.logoSpin(h==='home'?1:-1);
  const rm=RM.matches;
  // side scroll: the old page slides out one way while the next tab slides in from the other side
  const d=slide.d,dx=slide.dx;slide.d=0;slide.dx=0;
  if(d&&old&&old!==pg&&!rm){
    const W=$('.stage').clientWidth;
    G.killTweensOf($$('.page'));
    cur=h;showPage(h);old.classList.add('on');$$('.page.peek').forEach(p=>{if(p!==pg)p.classList.remove('peek','on')});pg.classList.remove('peek');
    G.set(pg,{opacity:1,x:dx+d*W});
    const done=()=>{old.classList.remove('on');G.set([old,pg],{clearProps:'transform,opacity'});$$('.page:not(.on)').forEach(p=>{p.classList.remove('peek');p.style.transform=''});if(!window.floatMode)snap(slot())};
    // after a finger drag the page is already moving, so it just carries on; from a key or trackpad it eases in and out
    const ease=dx?'power3.out':'power2.inOut',dur=dx?.38:.42;
    tl=G.timeline({onComplete:done,onInterrupt:done});
    tl.to(old,{x:-d*W,duration:dur,ease},0).to(pg,{x:0,duration:dur,ease},0);
    window.logoSpin&&window.logoSpin(d);
    return;
  }
  tl=G.timeline();
  tl.to(parts(old),{autoAlpha:0,y:rm?0:-10,duration:rm?.12:.2,ease:'power2.in',stagger:rm?0:.015});
  tl.add(()=>{cur=h;showPage(h);G.set(pg,{opacity:1});G.set(parts(pg),{autoAlpha:0,y:rm?0:18});G.set(parts(old),{clearProps:'all'})});
  tl.add(()=>snap(slot()));
  tl.add(()=>G.to(parts(pg),{autoAlpha:1,y:0,duration:rm?.15:.55,ease:'power3.out',stagger:rm?0:.045,clearProps:'transform,opacity,visibility'}),h==='home'?'+=0.25':'>');
}
function nav(url){
  const u=new URL(url,location.href);
  if(u.origin!==location.origin||!route(u.pathname)){location.href=u.href;return}
  if(u.pathname+u.search!==location.pathname+location.search)history.pushState(null,'',u.pathname+u.search);
  go();
}
window.wrGo=nav;

/* ---------- side scroll between tabs ----------
   The tabs sit in a row in menu order. Swipe left/right on a phone (the page follows
   your finger and the next tab peeks in), two-finger swipe on a trackpad, or the
   arrow keys on desktop. Inner pages (music, songs, press kits) count as their tab. */
const TABS=['shop','watch','home','press','playlists'];
const TURL={shop:'/shop',watch:'/watch',home:'/',press:'/press',playlists:'/whofasound'};
const tabOf=h=>({music:'home',song:'home',epk:'press',kits:'press'})[h]||h;
const slide={d:0,dx:0};
const nextTab=d=>{const i=TABS.indexOf(tabOf(cur));return i<0?null:TABS[i+d]||null};
function step(d,dx){const n=nextTab(d);if(!n)return false;slide.d=d;slide.dx=dx||0;nav(TURL[n]);return true}
window.wrStep=step;
// leave sideways scrollers, fields and players alone
const NOSWIPE='input,textarea,select,iframe,.chips,.vbox,.mini,.wc-pan,.mbar,.tabs,[data-noswipe]';
const sideScroller=t=>{for(let e=t;e&&e!==document.body;e=e.parentElement){if(e.scrollWidth>e.clientWidth+2&&/auto|scroll/.test(getComputedStyle(e).overflowX))return true}return false};
const stage=$('.stage');
let sw=null;
document.addEventListener('touchstart',e=>{
  sw=null;if(e.touches.length!==1||!G||(tl&&tl.isActive())||!!document.querySelector('.wc-pan.on'))return;
  const t=e.target;if(t.closest(NOSWIPE)||sideScroller(t))return;
  const p=e.touches[0];sw={x:p.clientX,y:p.clientY,t:performance.now(),dx:0,lock:null,peek:null};
},{passive:true});
document.addEventListener('touchmove',e=>{
  if(!sw)return;const p=e.touches[0],dx=p.clientX-sw.x,dy=p.clientY-sw.y;
  if(sw.lock===null){if(Math.abs(dx)<10&&Math.abs(dy)<10)return;sw.lock=Math.abs(dx)>Math.abs(dy)*1.2?'x':'y'}
  if(sw.lock!=='x'){sw=null;return}
  e.preventDefault();
  const d=dx<0?1:-1,n=nextTab(d),W=stage.clientWidth,pg=$('#p-'+cur);
  if(!sw.started){sw.started=1;G.killTweensOf($$('.page'));$$('.page').forEach(p=>{if(!p.classList.contains('on')||p.classList.contains('peek')){p.classList.remove('peek');if(p.id!=='p-'+cur)p.classList.remove('on')}p.style.transform=''})}
  if(sw.peek&&sw.peek.d!==d){G.set(sw.peek.el,{clearProps:'transform'});sw.peek.el.classList.remove('on','peek');sw.peek=null}
  if(n&&!sw.peek){const el=$('#p-'+n);el.classList.add('on','peek');G.set(el,{opacity:1});sw.peek={d,el}}
  sw.dx=n?dx:dx*.25;   // rubber band at the first and last tab
  G.set(pg,{x:sw.dx});if(sw.peek)G.set(sw.peek.el,{x:sw.dx+d*W});
},{passive:false});
function swEnd(){
  if(!sw||sw.lock!=='x'){sw=null;return}
  const s=sw;sw=null;const W=stage.clientWidth,v=s.dx/Math.max(1,performance.now()-s.t),d=s.dx<0?1:-1;
  if(s.peek&&(Math.abs(s.dx)>W*.22||Math.abs(v)>.45)){step(d,s.dx);return}
  const pg=$('#p-'+cur);
  G.to(pg,{x:0,duration:.35,ease:'power3.out',clearProps:'transform'});
  if(s.peek){const el=s.peek.el;G.to(el,{x:d*W,duration:.35,ease:'power3.out',onComplete:()=>{if(el.id!=='p-'+cur){el.classList.remove('on','peek');G.set(el,{clearProps:'transform'})}}})}
}
document.addEventListener('touchend',swEnd);document.addEventListener('touchcancel',swEnd);
// trackpad: one sideways swipe moves one tab (the momentum after it is ignored)
let wx=0,wLock=0,wQuiet;
addEventListener('wheel',e=>{
  clearTimeout(wQuiet);wQuiet=setTimeout(()=>{wx=0;wLock=0},300);
  if(wLock||Math.abs(e.deltaX)<=Math.abs(e.deltaY)*1.2)return;
  if(e.target.closest&&(e.target.closest(NOSWIPE)||sideScroller(e.target)))return;
  wx+=e.deltaX;if(Math.abs(wx)>60){wLock=1;wx=0;step(e.deltaX>0?1:-1)}
},{passive:true});
addEventListener('keydown',e=>{
  if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]'))return;
  if(step(e.key==='ArrowRight'?1:-1))e.preventDefault();
});
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('a[href]');if(!a||a.target||a.hasAttribute('download'))return;
  const u=new URL(a.href,location.href);
  if(u.origin!==location.origin||!route(u.pathname)||u.hash)return;
  e.preventDefault();nav(u.href);
});
addEventListener('popstate',()=>go());
logo.addEventListener('click',()=>{if(window.logoDragged)return;if(cur==='home')window.logoSpin&&window.logoSpin(1);else nav('/')});
addEventListener('resize',()=>{if(cur&&!started)snap(slot())});

/* ---------- 3D cursor ----------
   After the Home intro the gold logo leaves the page and follows the mouse.
   Clicking HOME docks it back into the empty socket in the menu; moving the
   mouse away pulls it out again. Over a text field it steps aside so the
   normal text cursor shows. */
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const tStart=performance.now();let xTo,yTo,lx=0,started=false,dockedAt=0,typing=false;const CS=40;
const sock=()=>$('[data-slot="d"]');
function enterCursor(e){
  if(window.cursorMode||!G||!fine.matches||RM.matches)return;
  const wasDocked=!!dockedAt;
  window.cursorMode=true;window.logoDocked=false;dockedAt=0;document.documentElement.classList.add('cur');document.documentElement.classList.remove('docked');
  const r=logo.getBoundingClientRect();
  G.killTweensOf(logo);
  if(!started){Object.assign(logo.style,{left:'0px',top:'0px'});G.set(logo,{x:r.left,y:r.top,scale:1,transformOrigin:'50% 50%'});started=true;
    G.to('#spot',{width:0,height:0,marginBottom:0,duration:.7,ease:'power3.inOut'})}
  G.to(logo,{width:CS,duration:wasDocked?1:.5,ease:'power3.inOut'});
  xTo=G.quickTo(logo,'x',{duration:.45,ease:'power3'});yTo=G.quickTo(logo,'y',{duration:.45,ease:'power3'});
  xTo(e.clientX-CS/2);yTo(e.clientY-CS/2);
  if(wasDocked){G.fromTo(logo,{scale:1.3},{scale:1,duration:.95,ease:'back.out(2.4)'});window.wrSfx&&wrSfx('out')}   // pops out of the slot
  window.logoSpin&&window.logoSpin(1);
}
function dock(){
  if(!started)return;
  const s=sock();if(!s||!s.offsetParent)return;
  const already=window.logoDocked;
  window.cursorMode=false;window.logoDocked=true;dockedAt=performance.now();
  document.documentElement.classList.remove('cur');document.documentElement.classList.add('docked');
  const r=s.getBoundingClientRect();
  G.killTweensOf(logo);
  // pops into its logo-shaped slot: overshoots a touch, then sits flush
  G.to(logo,{x:r.left,y:r.top,width:r.width,scale:1,duration:RM.matches?0:1.05,ease:'back.out(1.6)'});
  if(!already&&window.wrSfx)wrSfx('in');
  window.glowBoost=1.8;
}
window.wrDock=dock;
document.addEventListener('click',e=>{if(started&&e.target.closest('[data-slot="d"]'))dock()});
addEventListener('resize',()=>{if(started&&!window.cursorMode)dock()});
addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  if(!window.cursorMode){
    if(dockedAt){const r=sock().getBoundingClientRect();
      const dd=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2)),age=performance.now()-dockedAt;
      if((age>1100&&dd>90)||(age>350&&dd>160))enterCursor(e);return}
    if(performance.now()-tStart>(cur==='home'?1400:300))enterCursor(e);return}
  const field=e.target.closest&&e.target.closest('input,textarea');
  const off=field?24:0;
  xTo(e.clientX-CS/2+off);yTo(e.clientY-CS/2+off);
  window.curVel=(window.curVel||0)+(e.clientX-lx)*.6;lx=e.clientX;
  const hot=e.target.closest&&e.target.closest('a,button,label,.song,.vrow,[data-c],.player,.tilt');
  window.curScale=field?.6:hot?1.35:1;
  if(!window.curPress)G.to(logo,{scale:window.curScale,duration:.25,ease:'power3.out',overwrite:'auto'});
  if(!!field!==typing){typing=!!field;window.glowBoost=typing?1.6:1}
});
document.addEventListener('pointerleave',()=>{if(window.cursorMode)G.to(logo,{autoAlpha:0,duration:.2})});
document.addEventListener('pointerenter',()=>{if(window.cursorMode)G.to(logo,{autoAlpha:1,duration:.2})});
// press/release bounce, sound and the logo-shaped echo live in js/w-click.js

/* ---------- phone: the logo floats ----------
   On phones the gold logo drifts around the whole screen and keeps drifting
   while you move between pages (it lives outside the pages, so nothing resets it).
   It lets taps pass through; the logo-shaped Home slot in the tab bar calls it:
   it flies into the slot for a moment, then floats off again. */
const FS=56;let fx=0,fy=0,fvx=34,fvy=26,fOn=false,fHome=0,fLast=0;
// a tap sends the floating logo drifting toward it (same speed, new direction)
window.floatToward=(x,y)=>{const dx=x-(fx+FS/2),dy=y-(fy+FS/2),d=Math.hypot(dx,dy);if(d<20)return;const v=Math.hypot(fvx,fvy)||42;fvx=dx/d*v;fvy=dy/d*v};
function floatTick(now){
  const on=mob()&&!window.cursorMode&&!RM.matches&&!!G;
  const dt=Math.min(.05,(now-(fLast||now))/1000);fLast=now;
  if(on!==fOn){fOn=on;window.floatMode=on;document.documentElement.classList.toggle('logo-float',on);
    if(on){const r=$('[data-slot="m"]').getBoundingClientRect();Object.assign(logo.style,{left:'0px',top:'0px',width:FS+'px'});
      fx=r.left+r.width/2-FS/2;fy=r.top+r.height/2-FS/2;fvy=-Math.abs(fvy);G.set(logo,{x:fx,y:fy,scale:1})}
    else{logo.style.width='';G.set(logo,{x:0,y:0});snap(slot())}}
  if(on){
    const hb=$('.mbar').offsetHeight||0,fb=$('.foot').getBoundingClientRect().top,W=document.documentElement.clientWidth;
    if(now<fHome){const r=$('[data-slot="m"]').getBoundingClientRect(),k=1-Math.exp(-9*dt);
      fx+=(r.left+r.width/2-FS/2-fx)*k;fy+=(r.top+r.height/2-FS/2-fy)*k}
    else{
      fx+=fvx*dt;fy+=fvy*dt;
      const x1=W-FS-6,y0=hb+6,y1=fb-FS-6;
      if(fx<6){fx=6;fvx=Math.abs(fvx)}
      if(fx>x1){fx=x1;fvx=-Math.abs(fvx)}
      if(fy<y0)fvy=Math.abs(fvy);
      if(fy>y1)fvy=-Math.abs(fvy);
    }
    G.set(logo,{x:fx,y:fy+Math.sin(now/900)*4});
  }
  requestAnimationFrame(floatTick);
}
document.addEventListener('click',e=>{if(window.floatMode&&e.target.closest('[data-slot="m"]')){fHome=performance.now()+1600;window.logoSpin&&window.logoSpin(1)}});

// decode every page's pictures ahead of time, so a page sliding in doesn't stall on its images
const warm=()=>$$('.page img').forEach(i=>{if(i.decode&&i.complete&&i.naturalWidth)i.decode().catch(()=>{})});
addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(warm,{timeout:2500}));

setMini(S('madeyou'));
go(true);
requestAnimationFrame(floatTick);
// desktop: the logo starts sitting in its slot in the menu and pops out as soon as the mouse moves over the page
if(G&&fine.matches&&!RM.matches){
  document.documentElement.classList.add('nocur');   // only the 3D logo is the pointer, never the black arrow (also while it sits docked)
  const r=logo.getBoundingClientRect();Object.assign(logo.style,{left:'0px',top:'0px'});G.set(logo,{x:r.left,y:r.top,transformOrigin:'50% 50%'});
  started=true;dock();dockedAt=performance.now()-1000;
}
})();
