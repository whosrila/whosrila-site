/* Homepage hero. Desktop: hover the Made You cover for a muted preview that
   grows to fill the screen; click it for sound. Phone: tap it and the video
   opens centred on a black screen, with sound; tap again to close.
   YouTube is only contacted once someone does one of those things.
   Captions are switched off through the player API. */
(function(){
  var box = document.querySelector('.hero-media');
  if(!box) return;
  var id = box.getAttribute('data-yt'), frame = null, timer = null, muted = true;
  var canHover = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var phone = function(){ return window.matchMedia('(max-width:820px)').matches; };
  var hint = box.querySelector('.hm-hint');
  var touch = window.matchMedia('(pointer:coarse)').matches;
  function cmd(func, args){
    if(!frame || !frame.contentWindow) return;
    try{ frame.contentWindow.postMessage(JSON.stringify({event:'command', func:func, args:args||[]}), '*'); }catch(e){}
  }
  function noCaptions(){
    [300, 800, 1500, 2500, 4000, 6000].forEach(function(t){
      setTimeout(function(){
        if(!frame) return;
        try{ frame.contentWindow.postMessage(JSON.stringify({event:'listening', id:1}), '*'); }catch(e){}
        cmd('unloadModule', ['captions']); cmd('unloadModule', ['cc']);
        if(!muted){ cmd('playVideo'); cmd('unMute'); cmd('setVolume', [100]); }
      }, t);
    });
  }
  function setHint(txt){ if(hint){ var d = hint.querySelector('.hm-d'); if(d) d.textContent = txt; } }
  function start(withSound){
    if(frame) return;
    muted = !withSound;
    frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&mute=' + ((muted || touch) ? 1 : 0) + '&controls=' + (phone() ? 1 : 0) + '&loop=1&playlist=' + id +
      '&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&cc_load_policy=0&disablekb=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    frame.title = 'Made You music video';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.setAttribute('tabindex', '-1');
    box.appendChild(frame);
    box.classList.add('playing'); box.parentElement.classList.add('is-playing');
    if(phone()){ box.classList.add('fs'); document.documentElement.style.overflow = 'hidden'; }
    box.classList.toggle('muted', muted);
    setHint(muted ? 'Click for sound' : 'Playing');
    noCaptions();
    if(window.wrTrack) try{ window.wrTrack('hero_video_preview', {title:'Made You', sound: !muted}); }catch(e){}
  }
  function unmute(){ muted = false; cmd('unMute'); cmd('setVolume', [100]); box.classList.remove('muted'); setHint('Playing'); }
  function stop(){
    clearTimeout(timer);
    if(!frame) return;
    box.classList.remove('playing', 'fs', 'muted'); box.parentElement.classList.remove('is-playing');
    document.documentElement.style.overflow = '';
    setHint('Hover to watch');
    var f = frame; frame = null;
    setTimeout(function(){ f.remove(); }, 300);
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
