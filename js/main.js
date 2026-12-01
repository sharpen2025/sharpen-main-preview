/* 샤픈 메인 시안 A: 화면 전환, 스크롤 연출, 흐르는 벽 */
(function () {
  var root = document.documentElement;
  var reduced = root.classList.contains('reduced');

  /* 1. 첫 화면 시안 전환 (문구는 모두 라이브 사이트 문장) */
  var COPY = {
    a1: { h: '고객이 찾아오는 가장 빠른 길.', d: '홈페이지·블로그·광고로 온라인 영업 시스템 구축' },
    a2: { h: '15년, 1,000여 클라이언트와 함께.', d: '2011년부터 다양한 업종의 기업들이 샤픈의 클라이언트로 함께하고 있습니다.' },
    a3: { h: '선택받는 이유를 먼저 찾습니다.', d: '기업의 강점을 찾아 고객이 이해할 수 있는 언어로 바꿉니다.' }
  };
  var heroH = document.getElementById('heroH');
  var heroD = document.getElementById('heroD');
  var hero = document.getElementById('hero');
  var sw = document.getElementById('sw');
  var swapTimer;

  function applyCopy(v) { heroH.textContent = COPY[v].h; heroD.textContent = COPY[v].d; }
  function setVariant(v, instant) {
    if (!COPY[v]) v = 'a1';
    root.setAttribute('data-variant', v);
    Array.prototype.forEach.call(sw.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false');
    });
    clearTimeout(swapTimer);
    if (instant || reduced) { applyCopy(v); }
    else {
      hero.classList.add('is-swapping');
      swapTimer = setTimeout(function () { applyCopy(v); hero.classList.remove('is-swapping'); }, 220);
    }
    window.dispatchEvent(new CustomEvent('variantchange', { detail: v }));
  }
  window.__setVariant = setVariant;
  sw.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var v = b.getAttribute('data-v');
    try { history.replaceState(null, '', '#' + v); } catch (err) {}
    setVariant(v);
  });
  window.addEventListener('hashchange', function () {
    var v = location.hash.replace('#', ''); if (COPY[v]) setVariant(v);
  });
  setVariant(root.getAttribute('data-variant') || 'a1', true);

  /* 2. 모바일 메뉴 */
  var menuBtn = document.getElementById('menuBtn');
  var mnav = document.getElementById('mnav');
  menuBtn.addEventListener('click', function () {
    var open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mnav.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (window.__lenis) { open ? window.__lenis.stop() : window.__lenis.start(); }
  });

  /* 3. 부드러운 스크롤 */
  var lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });
    window.__lenis = lenis;
  }
  var hasGsap = !!(window.gsap && window.ScrollTrigger) && !reduced;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  } else if (lenis) {
    (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(performance.now());
  }

  /* 4. 소개 문장: 스크롤에 따라 낱말이 채워짐 */
  var introT = document.getElementById('introT');
  var intro = document.getElementById('intro');
  var words = [];
  (function split() {
    var parts = introT.textContent.trim().split(/\s+/);
    introT.setAttribute('aria-label', introT.textContent.trim());
    introT.textContent = '';
    parts.forEach(function (p, i) {
      var s = document.createElement('span'); s.className = 'w'; s.textContent = p; s.setAttribute('aria-hidden', 'true');
      introT.appendChild(s); if (i < parts.length - 1) introT.appendChild(document.createTextNode(' '));
      words.push(s);
    });
  })();
  function updateIntro() {
    var r = intro.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = (vh * 0.45 - r.top) / (r.height - vh * 1.0);
    var n = Math.floor(Math.max(0, Math.min(1, p)) * (words.length + 0.999));
    for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n || reduced);
  }

  /* 5. 흐르는 줄 (포트폴리오 벽, 고객사 띠) */
  var rows = [];
  Array.prototype.forEach.call(document.querySelectorAll('[data-marquee]'), function (row) {
    var track = row.firstElementChild;
    var kids = Array.prototype.slice.call(track.children);
    kids.forEach(function (k) {
      var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true');
      if (c.tagName === 'A') c.tabIndex = -1;
      track.appendChild(c);
    });
    var o = { row: row, track: track, dir: parseFloat(row.getAttribute('data-marquee')) || 1, speed: parseFloat(row.getAttribute('data-speed')) || 40, x: 0, half: 0, paused: false, visible: false };
    function measure() { o.half = track.scrollWidth / 2; if (o.dir > 0 && o.x === 0) o.x = -o.half; }
    measure(); window.addEventListener('resize', measure); window.addEventListener('load', measure);
    o.measure = measure;
    row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') o.paused = true; });
    row.addEventListener('pointerleave', function () { o.paused = false; });
    row.addEventListener('focusin', function () { o.paused = true; });
    row.addEventListener('focusout', function () { o.paused = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { o.visible = es[0].isIntersecting; if (o.visible) measure(); }, { rootMargin: '200px' }).observe(row);
    } else o.visible = true;
    rows.push(o);
  });

  /* 6. 프레임 루프 */
  var lastY = window.scrollY, lastT = performance.now(), boost = 0;
  function frame(t) {
    var dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    var y = window.scrollY, dy = y - lastY; lastY = y;
    boost += (Math.min(60, Math.abs(dy)) - boost) * 0.12;
    if (!document.hidden) {
      for (var i = 0; i < rows.length; i++) {
        var o = rows[i];
        if (!o.visible || o.paused || reduced || !o.half) continue;
        o.x += o.dir * (o.speed + boost * 14) * dt;
        if (o.x > 0) o.x -= o.half;
        if (o.x < -o.half) o.x += o.half;
        o.track.style.transform = 'translate3d(' + o.x.toFixed(1) + 'px,0,0)';
      }
      updateIntro();
      sw.classList.toggle('is-off', y > window.innerHeight * 0.6);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* 7. 등장 연출과 서비스 판 겹침 */
  if (hasGsap) {
    var rv = document.querySelectorAll('.sec-head > *, .sec-head--row > *, .cta > *, .cl__more');
    Array.prototype.forEach.call(rv, function (el) {
      gsap.from(el, { y: 44, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    gsap.from('.cl__h span', { yPercent: 60, opacity: 0, duration: 1, stagger: 0.12, ease: 'power4.out', scrollTrigger: { trigger: '.cl__h', start: 'top 85%', once: true } });
    var mm = gsap.matchMedia();
    mm.add('(min-width: 821px)', function () {
      var panels = gsap.utils.toArray('.panel');
      panels.forEach(function (p, i) {
        if (i === panels.length - 1) return;
        gsap.to(p, { scale: 0.94, filter: 'brightness(.72)', ease: 'none', scrollTrigger: { trigger: panels[i + 1], start: 'top 85%', end: 'top 15%', scrub: true } });
      });
    });
    mm.add('(max-width: 820px)', function () {
      gsap.utils.toArray('.panel').forEach(function (p) {
        gsap.from(p, { y: 50, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
      });
    });
    gsap.to('.hero__copy', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '55% top', scrub: true } });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
})();
