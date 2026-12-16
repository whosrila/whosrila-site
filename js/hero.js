/* Homepage hero: hover over the Made You cover (or tap it on a phone) and the
   music video plays muted and grows to fill the screen; move away and the cover returns.
   YouTube is only contacted once someone does that, same rule as the rest of the site. */
(function(){
  var box = document.querySelector('.hero-media');
  if(!box) return;
  var id = box.getAttribute('data-yt'), frame = null, timer = null;
  var canHover = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  function start(){
    if(frame) return;
    frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&mute=1&controls=0&loop=1&playlist=' + id + '&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3';
    frame.title = 'Made You music video, muted preview';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.setAttribute('tabindex', '-1');
    box.appendChild(frame);
    box.classList.add('playing'); box.parentElement.classList.add('is-playing');
    if(window.wrTrack) try{ window.wrTrack('hero_video_preview', {title:'Made You'}); }catch(e){}
  }
  function stop(){
    clearTimeout(timer);
    if(!frame) return;
    box.classList.remove('playing'); box.parentElement.classList.remove('is-playing');
    var f = frame; frame = null;
    setTimeout(function(){ f.remove(); }, 300);
  }
  if(canHover){
    box.addEventListener('mouseenter', function(){ timer = setTimeout(start, 250); });
    box.addEventListener('mouseleave', function(){ clearTimeout(timer); stop(); });
  }
  box.addEventListener('click', function(){ frame ? stop() : start(); });
  box.addEventListener('keydown', function(e){
    if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); frame ? stop() : start(); }
  });
})();
