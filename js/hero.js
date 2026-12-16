/* Homepage hero. Desktop: hover the Made You cover for a muted preview that
   grows to fill the screen; click it for sound. Phone: tap it and the video
   opens centred on a black screen, with sound; tap again to close.
   YouTube is only contacted once someone does one of those things.
   Captions are switched off through the player API. */
(function(){
  var box = document.querySelector('.hero-media');
  if(!box) return;
  var id = box.getAttribute('data-yt'), frame = null, timer = null, muted = true;
  if(!window.WRYT) return;
  var canHover = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var phone = function(){ return window.matchMedia('(max-width:820px)').matches; };
  var hint = box.querySelector('.hm-hint');
  function setHint(txt){ if(hint){ var d = hint.querySelector('.hm-d'); if(d) d.textContent = txt; } }
  var ctl = null;
  var prepped = false;
  /* Phones: load the player quietly once the page settles, so the tap can
     start it straight away (iPhones refuse to start a player that the tap
     itself creates). */
  if(WRYT.touch){
    setTimeout(function(){
      if(ctl) return;
      ctl = WRYT.mount(box, id, { poster:'/images/press-color-1-crop.jpg', loop:true, shield:true, defer:true });
      prepped = true;
    }, 900);
  }
  function start(withSound){
    if(frame) return;
    muted = !withSound;
    frame = true;
    box.classList.add('playing'); box.parentElement.classList.add('is-playing');
    if(phone()){ box.classList.add('fs'); document.documentElement.style.overflow = 'hidden'; }
    box.classList.toggle('muted', muted);
    setHint(muted ? 'Click for sound' : 'Playing');
    if(prepped && ctl) ctl.start();
    else ctl = WRYT.mount(box, id, { poster:'/images/press-color-1-crop.jpg', loop:true, shield:true, muted:muted });
    if(window.wrTrack) try{ window.wrTrack('hero_video_preview', {title:'Made You', sound: !muted}); }catch(e){}
  }
  function unmute(){ muted = false; if(ctl) ctl.unmute(); box.classList.remove('muted'); setHint('Playing'); }
  function stop(){
    clearTimeout(timer);
    if(!frame) return;
    box.classList.remove('playing', 'fs', 'muted'); box.parentElement.classList.remove('is-playing');
    document.documentElement.style.overflow = '';
    setHint('Hover to watch');
    frame = null;
    if(prepped){ if(ctl) ctl.idle(); return; }
    var c = ctl; ctl = null;
    setTimeout(function(){ if(c) c.destroy(); }, 300);
  }
  if(canHover){
    box.addEventListener('mouseenter', function(){ timer = setTimeout(function(){ start(false); }, 250); });
    box.addEventListener('mouseleave', function(){ clearTimeout(timer); stop(); });
  }
  box.addEventListener('click', function(){
    clearTimeout(timer);
    if(!frame) return start(true);
    if(muted && !phone()) return unmute();
    stop();
  });
  box.addEventListener('keydown', function(e){
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); if(!frame) start(true); else if(muted) unmute(); else stop(); }
    if(e.key === 'Escape') stop();
  });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') stop(); });
})();
