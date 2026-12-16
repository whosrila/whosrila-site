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

   WRYT.mount(container, videoId, {poster, controls, loop, shield, onPlaying})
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
    if(o.shield) wrap.classList.add('wy-shield');
    box.appendChild(wrap);

    var dead = false, player = null, playing = false, wantSound = o.muted !== true;
    function unmute(){
      if(!player) return;
      try{ player.unMute(); player.setVolume(100); }catch(e){}
      setTimeout(function(){ try{ if(!player.isMuted()) pill.hidden = true; }catch(e){} }, 250);
    }
    pill.addEventListener('click', function(e){ e.stopPropagation(); unmute(); });

    var giveUp = setTimeout(function(){
      if(dead || playing) return;
      wrap.classList.add('wy-blocked');           // let the viewer tap YouTube's play
    }, 3500);

    api(function(){
      if(dead) return;
      var vars = {
        autoplay:1, mute:(touch || !wantSound) ? 1 : 0, controls:o.controls ? 1 : 0,
        playsinline:1, rel:0, modestbranding:1, iv_load_policy:3, cc_load_policy:0,
        disablekb:o.controls ? 0 : 1, fs:o.controls ? 1 : 0, origin:location.origin
      };
      if(o.loop){ vars.loop = 1; vars.playlist = id; }
      player = new YT.Player(host, {
        videoId:id, host:'https://www.youtube-nocookie.com', playerVars:vars,
        events:{
          onReady:function(e){
            noCc(e.target);
            try{ e.target.playVideo(); }catch(x){}
            if(wantSound) unmute();
          },
          onStateChange:function(e){
            if(e.data === YT.PlayerState.PLAYING){
              noCc(e.target);
              if(!playing){
                playing = true; clearTimeout(giveUp);
                if(wantSound){ unmute(); setTimeout(function(){ try{ if(!dead && player.isMuted()) pill.hidden = false; }catch(x){} }, 600); }
                setTimeout(function(){ if(!dead) wrap.classList.add('wy-on'); }, 700);
                if(o.onPlaying) o.onPlaying();
              }
            }
          }
        }
      });
    });

    return {
      player:function(){ return player; },
      unmute:unmute,
      destroy:function(){
        dead = true; clearTimeout(giveUp);
        try{ player && player.destroy(); }catch(e){}
        wrap.remove();
      }
    };
  }
  window.WRYT = { mount:mount, touch:touch };
})();
