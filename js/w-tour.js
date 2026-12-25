/* First-visit walkthrough.
   The first time someone opens the site, a small card shows them they can swipe
   (or use the arrow keys / trackpad on a computer) between the five tabs, and
   on each tab it says what is there and nudges the list so they see it scrolls.
   Moving to a tab any way at all (swipe, tab bar, menu, Next) counts as seeing it.
   It runs once per browser (localStorage), Skip or Esc ends it, and ?tour=1
   in the URL shows it again for testing. */
(function(){
'use strict';
const KEY='wr-tour-v1';
const force=/[?&]tour=1\b/.test(location.search);
try{if(!force&&localStorage.getItem(KEY))return}catch(_){}
if(/bot|crawl|spider|lighthouse/i.test(navigator.userAgent))return;

const G=window.gsap;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:760px)').matches;
const TABS=['shop','watch','home','press','playlists'];
const URL_={shop:'/shop',watch:'/watch',home:'/',press:'/press',playlists:'/whofasound'};
const tabOf=h=>({music:'home',song:'home',epk:'press',kits:'press'})[h]||h;
// the order the tour walks: right from Home, then back the other way
const ORDER=['home','press','playlists','watch','shop'];
const COPY={
  home:['Welcome','This is home. The latest single is right here.'],
  press:['Press','Bio, credits and photos for press.'],
  playlists:['Playlists','Follow the Spotify playlists.'],
  watch:['Watch','Every music video. Pick one from the list.'],
  shop:['Shop','Own the music. Songs are $2.99 and download straight away.']
};
const track=(e,d)=>{try{window.wrTrack&&window.wrTrack(e,d||{})}catch(_){}};
const seen=new Set();
let card,on=false,cur=null,nudged=false,scrollT;

function save(){try{localStorage.setItem(KEY,'1')}catch(_){}}
const left=()=>ORDER.filter(t=>!seen.has(t));
// which way the next unseen tab is: 1 = swipe left (it is to the right), -1 = swipe right
function dirTo(t){const a=TABS.indexOf(cur),b=TABS.indexOf(t);return b>a?1:-1}

// a pointing hand: yellow, black outline, same look as the play buttons
const HAND='<svg class="tr-hand" viewBox="0 0 24 24" aria-hidden="true">'+
  '<g fill="#FFD60A"><rect x="6" y="2" width="4" height="13" rx="2"/><rect x="10" y="7" width="4" height="8" rx="2"/><rect x="14" y="8" width="4" height="7" rx="2"/><rect x="18" y="9" width="4" height="6" rx="2"/>'+
  '<path d="M6 12h16v2a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L6 14z"/></g>'+
  '<g fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11v-1a2 2 0 0 0-4 0"/><path d="M14 10V9a2 2 0 0 0-4 0v1"/><path d="M10 9.5V4a2 2 0 0 0-4 0v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></g></svg>';

function build(){
  card=document.createElement('div');
  card.className='tour';card.setAttribute('role','dialog');card.setAttribute('aria-live','polite');card.setAttribute('aria-label','Site walkthrough');
  card.innerHTML='<div class="tr-dots">'+ORDER.map(t=>'<i data-t="'+t+'"></i>').join('')+'</div>'+
    '<b class="tr-t"></b><p class="tr-p"></p>'+
    '<div class="tr-hint tr-swipe"><span class="tr-g"><i class="tr-trail"></i>'+HAND+'</span><span class="tr-sw"></span></div>'+
    '<div class="tr-hint tr-scroll" hidden><span class="tr-g tr-gv"><i class="tr-trail"></i>'+HAND+'</span><span>Scroll down for more</span></div>'+
    '<div class="tr-btns"><button type="button" class="tr-skip">Skip</button><button type="button" class="pill k tr-next">Next</button></div>';
  document.body.appendChild(card);
  card.querySelector('.tr-skip').addEventListener('click',()=>end('skip'));
  card.querySelector('.tr-next').addEventListener('click',next);
  addEventListener('keydown',e=>{if(on&&e.key==='Escape')end('skip')});
}

function next(){
  const l=left();
  if(!l.length){end('done');return}
  const t=l[0],i=TABS.indexOf(cur),j=TABS.indexOf(t);
  // a neighbouring tab slides in like a swipe would; further ones just open
  if(Math.abs(j-i)===1&&window.wrStep)window.wrStep(j>i?1:-1);
  else window.wrGo&&window.wrGo(URL_[t]);
}

function scroller(){
  const pg=document.getElementById('p-'+window.wrPage);if(!pg)return null;
  const c=[...pg.querySelectorAll('.scroll'),pg].filter(e=>e.offsetParent!==null&&e.scrollHeight>e.clientHeight+60&&/auto|scroll/.test(getComputedStyle(e).overflowY));
  if(c.length)return c[0];
  const d=document.scrollingElement;return d&&d.scrollHeight>innerHeight+60?d:null;
}

function show(t){
  cur=t;seen.add(t);
  const done=!left().length;
  const [h,p]=COPY[t];
  card.querySelector('.tr-t').textContent=done?'You\u2019re all set':h;
  card.querySelector('.tr-p').textContent=done?p+' Swipe any time to get around.':p;
  card.querySelectorAll('.tr-dots i').forEach(i=>{i.classList.toggle('on',i.dataset.t===t);i.classList.toggle('seen',seen.has(i.dataset.t))});
  card.querySelector('.tr-next').textContent=done?'Done':'Next';
  // swipe hint points to the next tab still to see
  const sw=card.querySelector('.tr-swipe');
  if(done){sw.hidden=true}
  else{const d=dirTo(left()[0]);sw.hidden=false;sw.dataset.d=d;
    card.querySelector('.tr-sw').textContent=touch?(d>0?'Swipe left for the next page':'Swipe right for the next page'):(d>0?'Press \u2192 or swipe the trackpad':'Press \u2190 or swipe the trackpad');}
  // scroll hint, once the page has drawn
  const sc=card.querySelector('.tr-scroll');sc.hidden=true;clearTimeout(scrollT);
  scrollT=setTimeout(()=>{const el=scroller();if(!el||!on||cur!==t)return;sc.hidden=false;if(G&&!RM)G.fromTo(sc,{autoAlpha:0,y:6},{autoAlpha:1,y:0,duration:.35,ease:'power3.out'});
    // show it scrolls: slide the list down a little and back
    if(!RM&&el.scrollTop<8){const st=el===document.scrollingElement?window:el;st.scrollTo({top:90,behavior:'smooth'});setTimeout(()=>st.scrollTo({top:0,behavior:'smooth'}),850)}},700);
  if(G&&!RM)G.fromTo(card.querySelectorAll('.tr-t,.tr-p,.tr-hint:not([hidden])'),{autoAlpha:0,y:8},{autoAlpha:1,y:0,duration:.4,stagger:.05,ease:'power3.out'});
  // first stop: nudge the page sideways so the next tab peeks in
  if(!nudged&&!done&&G&&!RM){nudged=true;const pg=document.getElementById('p-'+window.wrPage),d=dirTo(left()[0]);
    if(pg)G.timeline({delay:.9}).to(pg,{x:-d*46,duration:.45,ease:'power2.out'}).to(pg,{x:0,duration:.55,ease:'back.out(2)',clearProps:'transform'})}
}

function start(){
  if(on)return;
  if(document.querySelector('.cc')){setTimeout(start,1500);return}   // let the cookie banner go first
  on=true;build();document.documentElement.classList.add('touring');
  show(tabOf(window.wrPage||'home'));
  if(G&&!RM)G.fromTo(card,{autoAlpha:0,y:24,scale:.96},{autoAlpha:1,y:0,scale:1,duration:.5,ease:'back.out(1.6)'});
  track('tour_start');
}
function end(how){
  if(!on)return;on=false;save();clearTimeout(scrollT);track('tour_'+how,{seen:seen.size});
  document.documentElement.classList.remove('touring');
  const c=card;if(G&&!RM)G.to(c,{autoAlpha:0,y:16,duration:.25,ease:'power2.in',onComplete:()=>c.remove()});else c.remove();
}

addEventListener('wr:page',e=>{if(!on)return;const t=tabOf(e.detail);if(t!==cur)show(t)});
// wait until the page has settled (and the logo intro has played) before showing up
const go=()=>setTimeout(start,1400);
if(document.readyState==='complete')go();else addEventListener('load',go);
})();
