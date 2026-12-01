/* 스크롤 연출: 소개 문장, 가로 포트폴리오 띠, 고객사 이름, 헤더 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = root.classList.contains('reduced');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* 부드러운 스크롤 (불러오지 못하면 기본 스크롤 그대로) */
  var lenis = null;
  if (!reduced && window.Lenis && !(window.matchMedia && matchMedia('(pointer: coarse)').matches)) {
    try {
      lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
      (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(performance.now());
    } catch (e) { lenis = null; }
  }
  window.__lenis = lenis;

  /* 메뉴 */
  var btn = document.getElementById('menuBtn'), mnav = document.getElementById('mnav');
  if (btn && mnav) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      mnav.hidden = !open; document.body.style.overflow = open ? 'hidden' : '';
      if (lenis) { open ? lenis.stop() : lenis.start(); }
    });
  }

  /* 시안 전환 버튼: 휴대폰에서는 접혀 있다가 누르면 펼쳐짐 */
  var pill = document.querySelector('.pill');
  var narrow = function () { return window.matchMedia && matchMedia('(max-width:720px)').matches; };
  if (pill) {
    pill.addEventListener('click', function (e) {
      if (!narrow() || pill.classList.contains('open')) return;
      e.preventDefault(); pill.classList.add('open');
    });
    document.addEventListener('click', function (e) { if (!pill.contains(e.target)) pill.classList.remove('open'); });
  }

  /* 등장 */
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    rv.forEach(function (el, i) { el.style.transitionDelay = (0.07 * ([].indexOf.call(el.parentNode.children, el))) + 's'; io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* 소개 문장을 낱말로 나눔 */
  var introT = document.getElementById('introT'), intro = document.getElementById('intro'), words = [];
  if (introT) {
    var txt = introT.textContent.trim().split(/\s+/);
    introT.setAttribute('aria-label', introT.textContent.trim());
    introT.innerHTML = txt.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    words = [].slice.call(introT.querySelectorAll('.w'));
  }

  var work = document.getElementById('work'), track = document.getElementById('workTrack'), bar = document.getElementById('workBar');
  var cards = track ? [].slice.call(track.querySelectorAll('.wc')) : [];
  var names = [].slice.call(document.querySelectorAll('#clNames li')), cl = document.getElementById('clients');
  var hd = document.getElementById('hd');
  var SPEED = 2.1, travel = 0, vw = 0, vh = 0, wTop = 0, wLen = 1, cardX = [];

  function layout() {
    vw = document.documentElement.clientWidth; vh = window.innerHeight;
    if (work && track && !reduced) {
      travel = Math.max(0, track.scrollWidth - vw);
      work.style.height = Math.round(travel / SPEED + vh) + 'px';
      var sy = window.scrollY || window.pageYOffset;
      wTop = work.getBoundingClientRect().top + sy; wLen = Math.max(1, work.offsetHeight - vh);
      cardX = cards.map(function (c) { return c.offsetLeft + c.offsetWidth / 2; });
    }
    if (window.__lightMeasure) window.__lightMeasure();
  }

  var lastY = 0, litN = -1, wordN = -1;
  function onScroll() {
    var sy = window.scrollY || window.pageYOffset;
    /* 헤더: 내려갈 때 숨고 올라갈 때 나타남 */
    if (hd) {
      hd.classList.toggle('solid', sy > 40);
      if (sy > vh * 0.6 && sy > lastY + 4) hd.classList.add('hide'); else if (sy < lastY - 4 || sy < vh * 0.6) hd.classList.remove('hide');
    }
    if (pill) { if (sy > vh * 0.5 && sy > lastY + 4) { pill.classList.add('away'); pill.classList.remove('open'); } else if (sy < lastY - 4 || sy < vh * 0.5) pill.classList.remove('away'); }
    lastY = sy;
    if (reduced) return;
    /* 소개: 스크롤만큼 낱말이 밝아짐 */
    if (intro && words.length) {
      var r = intro.getBoundingClientRect();
      var p = clamp((-r.top + vh * 0.25) / Math.max(1, r.height - vh * 1.1), 0, 1);
      var n = Math.round(p * words.length);
      if (n !== wordN) { wordN = n; words.forEach(function (w, i) { w.classList.toggle('on', i < n); }); }
    }
    /* 포트폴리오: 세로 스크롤을 가로 흐름으로 */
    if (work && track) {
      var wp = clamp((sy - wTop) / wLen, 0, 1), x = wp * travel;
      track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.transform = 'scaleX(' + wp.toFixed(4) + ')';
      for (var i = 0; i < cards.length; i++) {            // 카드 위를 지나가는 빛 반사
        var cx = cardX[i] - x;
        if (cx > -vw * 0.6 && cx < vw * 1.6) cards[i].style.setProperty('--sx', (120 - (cx / vw) * 140).toFixed(1));
      }
    }
    /* 고객사: 어둠 속에서 차례로 밝아짐 */
    if (cl && names.length) {
      var list = names[0].parentNode.getBoundingClientRect();
      var cp = clamp((vh * 0.82 - list.top) / Math.max(1, list.height + vh * 0.25), 0, 1);
      var m = Math.round(cp * names.length);
      if (m !== litN) {
        litN = m;
        for (var k = 0; k < names.length; k++) { names[k].classList.toggle('on', k < m); names[k].classList.toggle('set', k < m - 7); }
      }
    }
  }

  var ticking = false;
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }
  window.addEventListener('scroll', req, { passive: true });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { layout(); onScroll(); }, 150); });
  window.addEventListener('load', function () { layout(); onScroll(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); onScroll(); });
  layout(); onScroll();
})();
