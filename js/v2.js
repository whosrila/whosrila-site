/* WHOSRILA v2 — shared behaviour for pages in the new look.
 *
 * 1. Mini player. Any button with class "play-btn" and data-src plays its
 *    preview in one shared player docked at the bottom of the screen, so the
 *    music keeps going while someone scrolls. data-title, data-cover and
 *    data-buy (the "Own it" link) fill the player. js/track.js already counts
 *    .play-btn clicks inside a .track-item, so analytics need nothing new.
 * 2. Tab bar / nav: marks the current section.
 */
(function () {
  'use strict';

  var PLAY = '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path d="M1 0l13 8-13 8z" fill="currentColor"/></svg>';
  var PAUSE = '<svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="1" width="4" height="16" fill="currentColor"/><rect x="9" width="4" height="16" fill="currentColor"/></svg>';

  /* ---------- current page in nav and tabs ---------- */
  var path = location.pathname.replace(/index\.html$/, '');
  [].forEach.call(document.querySelectorAll('.nav a, .tabs a'), function (a) {
    var h = a.getAttribute('href');
    if (!h || h.charAt(0) !== '/') return;
    if (h === '/' ? path === '/' : path.indexOf(h) === 0) a.setAttribute('aria-current', 'page');
  });

  /* ---------- mini player ---------- */
  var player = document.getElementById('player');
  if (!player) return;
  var audio = new Audio();
  audio.preload = 'none';
  var art = player.querySelector('img');
  var title = player.querySelector('.p-title');
  var btn = player.querySelector('.p-btn');
  var bar = player.querySelector('.p-bar i');
  var own = player.querySelector('.p-own');
  var close = player.querySelector('.p-x');
  var current = null;

  function setIcons(playing) {
    btn.innerHTML = playing ? PAUSE : PLAY;
    btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    [].forEach.call(document.querySelectorAll('.play-btn'), function (b) {
      var on = playing && b === current;
      b.classList.toggle('playing', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (b.dataset.icon !== 'keep') b.innerHTML = on ? PAUSE : PLAY;
    });
  }

  function show() {
    player.classList.add('on');
    document.documentElement.style.setProperty('--player', player.offsetHeight + 'px');
  }

  function load(b) {
    current = b;
    audio.src = b.dataset.src;
    art.src = b.dataset.cover || '';
    title.textContent = b.dataset.title || '';
    if (b.dataset.buy) { own.href = b.dataset.buy; own.hidden = false; }
    else { own.hidden = true; }
    bar.style.width = '0';
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.play-btn[data-src]');
    if (!b) return;
    e.preventDefault();
    if (current === b && !audio.paused) { audio.pause(); return; }
    if (current !== b) load(b);
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});
    show();
  });

  btn.addEventListener('click', function () {
    if (!current) return;
    if (audio.paused) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
    else audio.pause();
  });
  close.addEventListener('click', function () {
    audio.pause();
    player.classList.remove('on');
    document.documentElement.style.setProperty('--player', '0px');
  });

  audio.addEventListener('play', function () { setIcons(true); });
  audio.addEventListener('pause', function () { setIcons(false); });
  audio.addEventListener('ended', function () { setIcons(false); bar.style.width = '0'; });
  audio.addEventListener('timeupdate', function () {
    if (audio.duration) bar.style.width = (audio.currentTime / audio.duration * 100) + '%';
  });
})();
