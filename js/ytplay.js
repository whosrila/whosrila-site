/* WHOSRILA YouTube player helper, shared by the homepage hero, the video
   lightbox and the Watch page.

   - Uses the YouTube IFrame API, loaded once on first use.
   - A poster image covers the player until the video is actually playing, so
     YouTube's own pre-play screen (title, channel icon, red button,
     "Watch on YouTube") is never seen.
   - Phones refuse to start an embed with sound, so there it starts muted and
     tries to unmute at once; if the phone still keeps it muted a gold
     "Tap for sound" pill appears.
   - If a phone blocks autoplay completely (Low Power Mode, data saver), the
     poster lifts after a few seconds so the viewer can tap YouTube's play.
   - Captions are unloaded on every play.

   - With {custom:true} YouTube's own controls are off and a shield sits over
     the player, so none of YouTube's interface (title, logo, suggestions,
     pause screen) can appear. The site draws only a time readout and a seek
     line; tapping the video plays or pauses it, and the poster returns whenever it is paused or
     ends, which hides YouTube's pause and end screens.

   WRYT.mount(container, videoId, {poster, custom, loop, shield, muted, onPlaying})
   returns {destroy, unmute, player}. */
(function(){
  var ready = false, asked = false, queue = [];
  var touch = window.matchMedia('(pointer:coarse)').matches;
  function api(fn){
    if(ready) return fn();
    queue.push(fn);
    if(asked) return;
    asked = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function(){
      if(typeof prev === 'function'){ try{ prev(); }catch(e){} }
      ready = true; queue.splice(0).forEach(function(f){ f(); });
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  }
  function noCc(p){ ['captions','cc'].forEach(function(m){ try{ p.unloadModule(m); }catch(e){} }); }

  function mount(box, id, o){
    o = o || {};
    var wrap = document.createElement('div');
    wrap.className = 'wy';
    var host = document.createElement('div');
    wrap.appendChild(host);
    var cover = document.createElement('div');
    cover.className = 'wy-cover';
    if(o.poster) cover.style.backgroundImage = 'url("' + o.poster + '")';
    cover.innerHTML = '<span class="wy-spin" aria-hidden="true"></span>';
    wrap.appendChild(cover);
    var pill = document.createElement('button');
    pill.type = 'button'; pill.className = 'wy-sound'; pill.hidden = true;
    pill.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>Tap for sound';
    wrap.appendChild(pill);
    if(o.custom) o.shield = true;
    if(o.shield) wrap.classList.add('wy-shield');
    var bar = null;
    if(o.custom){
      bar = document.createElement('div');
      bar.className = 'wy-bar';
      // only the running time and a seek line; tapping the video plays/pauses
      bar.innerHTML =
        '<span class="wy-t">0:00</span>' +
        '<input class="wy-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Seek">' +
        '<span class="wy-d">0:00</span>';
      wrap.appendChild(bar);
      var big = document.createElement('span');
      big.className = 'wy-big'; big.setAttribute('aria-hidden','true');
      big.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5l12 7-12 7z"/></svg>';
      cover.appendChild(big);
      wrap.classList.add('wy-custom');
    }
    box.appendChild(wrap);

    var dead = false, player = null, playing = false, wantSound = o.muted !== true && !o.autoMuted, tick = null, hideT = null, seeking = false;
    function fmt(t){ t = Math.max(0, Math.floor(t||0)); return Math.floor(t/60) + ':' + ('0' + (t%60)).slice(-2); }
    function showBar(){
      if(!bar) return;
      wrap.classList.add('wy-ui'); clearTimeout(hideT);
      hideT = setTimeout(function(){ if(playing && !seeking) wrap.classList.remove('wy-ui'); }, 2600);
    }
    function sync(){
      if(!player || !bar || !player.getDuration) return;
      try{
        var d = player.getDuration() || 0, t = player.getCurrentTime() || 0;
        if(!seeking && d) bar.querySelector('.wy-seek').value = Math.round(t / d * 1000);
        bar.querySelector('.wy-t').textContent = fmt(t);
        bar.querySelector('.wy-d').textContent = fmt(d);
        wrap.classList.toggle('wy-muted', player.isMuted());
      }catch(e){}
    }
    function toggle(){
      if(!player) return;
      try{
        var st = player.getPlayerState();
        if(st === 1 || st === 3) player.pauseVideo();
        else { if(st === 0) player.seekTo(0, true); player.playVideo(); }
      }catch(e){}
      showBar();
    }
    wrap.addEventListener('click', function(e){
      if(!wrap.classList.contains('wy-blocked')) return;
      e.stopPropagation(); e.stopImmediatePropagation();
      wrap.classList.remove('wy-blocked'); arm();
      try{ player.playVideo(); if(wantSound) unmute(); }catch(x){}
    });
    if(o.custom){
      wrap.addEventListener('click', function(e){
        if(bar.contains(e.target) || e.target === pill) return;
        e.stopPropagation(); toggle();
      });
      wrap.addEventListener('mousemove', showBar);
      var sk = bar.querySelector('.wy-seek');
      sk.addEventListener('input', function(){ seeking = true; showBar(); try{ bar.querySelector('.wy-t').textContent = fmt(sk.value / 1000 * player.getDuration()); }catch(x){} });
      sk.addEventListener('change', function(){ try{ player.seekTo(sk.value / 1000 * player.getDuration(), true); }catch(x){} seeking = false; });
      sk.addEventListener('click', function(e){ e.stopPropagation(); });
      tick = setInterval(sync, 250);
    }
    function unmute(){
      if(!player) return;
      try{ player.unMute(); player.setVolume(100); }catch(e){}
      setTimeout(function(){ try{ if(!player.isMuted()) pill.hidden = true; }catch(e){} }, 250);
    }
    pill.addEventListener('click', function(e){ e.stopPropagation(); wantSound = true; unmute(); });

    var giveUp = null, ready = false, pending = false, lastT = -1;
    function gotPlaying(){
      if(playing || dead) return;
      playing = true; clearTimeout(giveUp);
      wrap.classList.remove('wy-blocked', 'wy-paused');
      if(wantSound){ unmute(); setTimeout(function(){ try{ if(!dead && player.isMuted()) pill.hidden = false; }catch(x){} }, 600); }
      // keep the poster up a moment longer so YouTube's start-up title never shows
      setTimeout(function(){ if(!dead) wrap.classList.add('wy-on'); }, 1200);
      if(o.autoMuted && !wantSound) pill.hidden = false;
      if(o.onPlaying) o.onPlaying();
    }
    /* Some iPhones never send the "playing" event, so also watch the clock:
       if the time moves, the video is playing. */
    var watch = setInterval(function(){
      if(dead || !player || !player.getCurrentTime) return;
      try{ var t = player.getCurrentTime(); if(lastT >= 0 && t > lastT + 0.05) gotPlaying(); lastT = t; }catch(e){}
    }, 300);
    function arm(){
      clearTimeout(giveUp);
      giveUp = setTimeout(function(){
        if(dead || playing) return;
        wrap.classList.add('wy-blocked');         // show the site's own play button; YouTube stays hidden
      }, 4000);
    }
    /* {defer:true} loads and cues the player without playing, so that a later
       tap can call start() while the player is already there. iPhones only
       let a video start from a tap if the player exists at that moment. */
    if(o.defer) wrap.classList.add('wy-idle'); else arm();
    function start(){
      wrap.classList.remove('wy-idle', 'wy-blocked');
      arm();
      if(!ready){ pending = true; return; }
      try{ player.playVideo(); }catch(e){}
      if(wantSound) unmute();
    }
    function load(nid, poster){
      if(poster) cover.style.backgroundImage = 'url("' + poster + '")';
      playing = false; wrap.classList.remove('wy-on', 'wy-paused', 'wy-blocked', 'wy-idle');
      id = nid; arm(); wantSound = true;
      if(!ready){ pending = true; return; }
      try{ player.loadVideoById(nid); }catch(e){}
      if(wantSound) unmute();
    }

    api(function(){
      if(dead) return;
      var vars = {
        autoplay:o.defer ? 0 : 1, mute:(touch || !wantSound) ? 1 : 0, controls:(o.controls && !o.custom) ? 1 : 0,
        playsinline:1, rel:0, modestbranding:1, iv_load_policy:3, cc_load_policy:0,
        disablekb:o.controls ? 0 : 1, fs:o.controls ? 1 : 0, origin:location.origin
      };
      if(o.loop){ vars.loop = 1; vars.playlist = id; }
      player = new YT.Player(host, {
        videoId:id, host:'https://www.youtube-nocookie.com', playerVars:vars,
        events:{
          onReady:function(e){
            noCc(e.target); ready = true;
            if(o.defer && !pending) return;
            var vd = ''; try{ vd = e.target.getVideoData().video_id; }catch(x){}
            if(pending && vd && id !== vd){ try{ e.target.loadVideoById(id); }catch(x){} }
            else { try{ e.target.playVideo(); }catch(x){} }
            if(wantSound) unmute();
          },
          onStateChange:function(e){
            if(o.custom){
              var on = e.data === 1 || e.data === 3;
              wrap.classList.toggle('wy-paused', e.data === 2 || e.data === 0);
              if(!on) wrap.classList.add('wy-ui'); else showBar();
            }
            if(e.data === YT.PlayerState.PLAYING){ noCc(e.target); gotPlaying(); }
          }
        }
      });
    });

    return {
      player:function(){ return player; },
      unmute:unmute, start:start, load:load,
      pause:function(){ try{ player.pauseVideo(); }catch(e){} },
      idle:function(){ try{ player.pauseVideo(); }catch(e){} clearTimeout(giveUp); wrap.classList.add('wy-idle'); },
      destroy:function(){
        dead = true; clearTimeout(giveUp); clearInterval(watch); clearInterval(tick); clearTimeout(hideT);
        try{ player && player.destroy(); }catch(e){}
        wrap.remove();
      }
    };
  }
  window.WRYT = { mount:mount, touch:touch };
})();
