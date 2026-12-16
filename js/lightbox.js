/* Video lightbox — click a .vid-thumb and the player flies from the card
 * to the centre of the screen. Shared by the homepage, /watch and the
 * song pages. Requires the .lb styles in css/site.css. */
// ---- Video lightbox: play front-and-centre instead of inline ----
(function(){
  var lb, panel, lastTrigger, scrollLock = 0;

  /* ratio is width/height. The panel matches the video's own shape so the
     frame is filled edge to edge — a 4:3 video in a 16:9 panel sits between
     black bars. Cards declare it with data-ratio="4:3"; anything without one
     is 16:9, and vertical cards stay 9:16. */
  function parseRatio(str){
    if(!str) return 0;
    var m = String(str).split(':');
    if(m.length !== 2) return 0;
    var w = parseFloat(m[0]), h = parseFloat(m[1]);
    return (w > 0 && h > 0) ? w / h : 0;
  }

  function sizeFor(ratio){
    var vw = window.innerWidth, vh = window.innerHeight;
    var padW = vw < 700 ? 24 : 96, padH = vw < 700 ? 120 : 130;
    var maxW = vw - padW, maxH = vh - padH, w, h;
    if(ratio < 1){                      // portrait, e.g. 9:16
      h = Math.min(maxH, 860); w = h * ratio;
      if(w > maxW){ w = maxW; h = w / ratio; }
    } else {
      w = Math.min(maxW, 1180); h = w / ratio;
      if(h > maxH){ h = maxH; w = h * ratio; }
    }
    return { w: Math.round(w), h: Math.round(h) };
  }

  function close(){
    if(!lb) return;
    var el = lb; lb = null;
    if(el === keepLb){
      el.classList.remove('open');
      if(keepCtl) keepCtl.idle();
      document.documentElement.style.overflow = '';
      document.documentElement.style.paddingRight = '';
      window.removeEventListener('keydown', onKey);
      if(lastTrigger) lastTrigger.focus();
      return;
    }
    if(el._ctl) try{ el._ctl.destroy(); }catch(e){}
    el.classList.remove('open');
    document.documentElement.style.overflow = '';
    document.documentElement.style.paddingRight = '';
    window.removeEventListener('keydown', onKey);
    setTimeout(function(){ el.remove(); }, 300);
    if(lastTrigger) lastTrigger.focus();
  }

  function onKey(e){ if(e.key === 'Escape') close(); }

  /* Phones: iPhones only start a video from a tap if the player already
     exists, so one lightbox with a loaded player is built ahead of time and
     reused for every video on the page. */
  var keepLb = null, keepCtl = null, keepId = null;
  function prep(){
    var first = document.querySelector('.vid-card[data-yt]');
    if(keepLb || !first || !window.WRYT) return;
    var node = document.createElement('div');
    node.className = 'lb lb-keep';
    node.setAttribute('role','dialog'); node.setAttribute('aria-modal','true');
    var pn = document.createElement('div'); pn.className = 'lb-panel';
    var sz = sizeFor(16/9); pn.style.width = sz.w + 'px'; pn.style.height = sz.h + 'px';
    node.appendChild(pn);
    var b = document.createElement('button'); b.className = 'lb-close'; b.setAttribute('aria-label','Close video');
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1 L15 15 M15 1 L1 15" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
    b.addEventListener('click', close);
    node.appendChild(b);
    var cap = document.createElement('div'); cap.className = 'lb-cap'; node.appendChild(cap);
    node.addEventListener('click', function(e){ if(e.target === node) close(); });
    document.body.appendChild(node);
    keepId = first.dataset.yt;
    keepCtl = WRYT.mount(pn, keepId, { custom:true, defer:true });
    keepLb = node;
  }
  if(window.matchMedia('(pointer:coarse)').matches) setTimeout(prep, 1200);

  function open(id, ratio, label, fromRect, poster){
    lastTrigger = document.activeElement;
    if(keepLb && keepCtl){
      lb = keepLb;
      var sz = sizeFor(ratio), pn = keepLb.querySelector('.lb-panel');
      pn.style.width = sz.w + 'px'; pn.style.height = sz.h + 'px';
      keepLb.querySelector('.lb-cap').textContent = label || '';
      keepLb.setAttribute('aria-label', label || 'Video');
      if(id === keepId) keepCtl.start(); else { keepCtl.load(id, poster); keepId = id; }
      document.documentElement.style.overflow = 'hidden';
      keepLb.classList.add('open');
      window.addEventListener('keydown', onKey);
      return;
    }

    var node = document.createElement('div');
    lb = node;
    node.className = 'lb';
    lb.setAttribute('role','dialog');
    lb.setAttribute('aria-modal','true');
    lb.setAttribute('aria-label', label || 'Video');

    var size = sizeFor(ratio);
    panel = document.createElement('div');
    panel.className = 'lb-panel';
    panel.style.width = size.w + 'px';
    panel.style.height = size.h + 'px';

    // shared player: poster until it plays, starts muted on phones, captions off
    var ctl = window.WRYT ? WRYT.mount(panel, id, { poster: poster, custom: true }) : null;
    lb._ctl = ctl;

    var btn = document.createElement('button');
    btn.className = 'lb-close';
    btn.setAttribute('aria-label','Close video');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">'
      + '<path d="M1 1 L15 15 M15 1 L1 15" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
    btn.addEventListener('click', close);

    lb.appendChild(panel);
    lb.appendChild(btn);
    if(label){
      var cap = document.createElement('div');
      cap.className = 'lb-cap';
      cap.textContent = label;
      lb.appendChild(cap);
    }
    lb.addEventListener('click', function(e){ if(e.target === lb) close(); });

    // keep the page from jumping when the scrollbar disappears
    var sbw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.overflow = 'hidden';
    if(sbw > 0) document.documentElement.style.paddingRight = sbw + 'px';

    document.body.appendChild(lb);

    // FLIP — start at the card's exact position/size, then animate to centre
    var to = panel.getBoundingClientRect();
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(fromRect && !reduce){
      var sx = fromRect.width / to.width, sy = fromRect.height / to.height;
      panel.style.transform = 'translate(' + (fromRect.left - to.left) + 'px,'
        + (fromRect.top - to.top) + 'px) scale(' + sx + ',' + sy + ')';
      panel.getBoundingClientRect();  // force the start frame
      panel.style.transition = 'transform .42s cubic-bezier(.22,1,.36,1)';
      panel.style.transform = 'none';
    }
    requestAnimationFrame(function(){ if(node.isConnected) node.classList.add('open'); });
    window.addEventListener('keydown', onKey);
    btn.focus();
  }

  document.querySelectorAll('.vid-thumb').forEach(function(btn){
    btn.addEventListener('click', function(){
      var card = btn.closest('.vid-card');
      var id = card.dataset.yt;
      if(!id) return;
      var vertical = !!card.closest('.video-grid--vertical') || card.classList.contains('vid-card--v');
      var ratio = vertical ? 9/16 : (parseRatio(card.dataset.ratio) || 16/9);
      var titleEl = card.querySelector('.vid-title');
      var im = btn.querySelector('img');
      var poster = 'https://i.ytimg.com/vi/' + id + '/' + (vertical ? 'hqdefault' : 'maxresdefault') + '.jpg';
      if(im && im.currentSrc && im.currentSrc.indexOf('ytimg') === -1) poster = im.currentSrc;
      open(id, ratio, titleEl ? titleEl.textContent.trim() : '', btn.getBoundingClientRect(), poster);
    });
  });
})();
