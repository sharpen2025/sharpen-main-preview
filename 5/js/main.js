/* 샤픈 메인 시안 5: 움직임. GSAP + ScrollTrigger 만 사용 (WebGL 없음) */
(function () {
  var html = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  html.classList.add('js');

  /* 1. 소품 끼워 넣기 */
  $$('[data-illo]').forEach(function (el) {
    var k = el.getAttribute('data-illo');
    if (window.ILLOS && ILLOS[k]) el.innerHTML = ILLOS[k];
  });

  /* 2. 모바일 메뉴 */
  var menuBtn = $('#menuBtn'), mnav = $('#mnav');
  function setMenu(open) {
    mnav.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn.addEventListener('click', function () { setMenu(mnav.hidden); });
  mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) setMenu(false); });

  /* 3. 포트폴리오 모두 펼치기 */
  var pile = $('#pile'), moreBtn = $('#moreBtn');
  moreBtn.addEventListener('click', function () {
    var before = $$('.pol', pile).filter(function (p) { return p.offsetParent !== null; });
    pile.classList.add('is-open');
    var added = $$('.pol', pile).filter(function (p) { return before.indexOf(p) < 0; });
    if (window.gsap && html.classList.contains('anim')) {
      gsap.from(added.map(function (p) { return p.firstElementChild; }), {
        scale: .4, opacity: 0, y: 60, rotation: function () { return gsap.utils.random(-25, 25); },
        duration: .7, ease: 'back.out(1.8)', stagger: .025, clearProps: 'all'
      });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
    if (added[0]) added[0].focus({ preventScroll: true });
  });
  /* 터치: 한 번 누르면 바로 서며 확대, 한 번 더 누르면 이동 */
  if (matchMedia('(hover: none)').matches) {
    pile.addEventListener('click', function (e) {
      var p = e.target.closest('.pol');
      if (!p) return;
      if (!p.classList.contains('is-on')) {
        e.preventDefault();
        $$('.pol.is-on', pile).forEach(function (o) { o.classList.remove('is-on'); });
        p.classList.add('is-on');
      }
    });
  }

  /* 4. 리본 띠 모양 만들기 (화면 폭에 맞춰 다시 그림) */
  var rib = $('#ribbon'), ribSvg = $('#ribbonSvg');
  var UNIT = ['홈페이지  ✦  블로그  ✦  광고  ✦  온라인 영업 시스템 구축  ✦  ', '고객이 찾아오는 가장 빠른 길  ✦  SHARPEN  ✦  since 2011  ✦  '];
  var ribState = [];
  function buildRibbon() {
    var w = rib.clientWidth, h = rib.clientHeight;
    var fs = parseFloat(getComputedStyle(rib).getPropertyValue('--fs')) || 28;
    fs = parseFloat(getComputedStyle($('text', ribSvg)).fontSize) || fs;
    ribSvg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var d = [
      'M-90 ' + (h * .34) + ' C ' + (w * .2) + ' ' + (h * -.02) + ', ' + (w * .36) + ' ' + (h * .98) + ', ' + (w * .6) + ' ' + (h * .64) + ' S ' + (w * .88) + ' ' + (h * .08) + ', ' + (w + 90) + ' ' + (h * .44),
      'M-90 ' + (h * .76) + ' C ' + (w * .24) + ' ' + (h * 1.0) + ', ' + (w * .4) + ' ' + (h * .1) + ', ' + (w * .66) + ' ' + (h * .34) + ' S ' + (w * .92) + ' ' + (h * .96) + ', ' + (w + 90) + ' ' + (h * .62)
    ];
    ribState = [];
    [0, 1].forEach(function (i) {
      var path = $('#rp' + (i + 1)), tp = $('#rt' + (i + 1));
      path.setAttribute('d', d[i]);
      $$('.band[data-p="' + (i + 1) + '"]').forEach(function (b) {
        b.setAttribute('d', d[i]);
        b.style.strokeWidth = (b.classList.contains('band--edge') ? fs * 2.05 + 6 : fs * 2.05) + 'px';
      });
      tp.textContent = UNIT[i];
      var unit = tp.parentNode.getComputedTextLength() || fs * 30;
      var n = Math.ceil(path.getTotalLength() / unit) + 2;
      tp.textContent = new Array(n + 1).join(UNIT[i]);
      tp.setAttribute('startOffset', i ? -unit * .5 : 0);
      ribState.push({ tp: tp, unit: unit, off: i ? unit * .5 : 0, dir: i ? -1 : 1 });
    });
  }

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static=1/.test(location.search);
  var low = (navigator.hardwareConcurrency || 4) < 4 || (navigator.deviceMemory || 8) < 4;

  function ready(fn) { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn, fn); else fn(); }
  ready(function () { buildRibbon(); });
  var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(buildRibbon, 200); });

  /* 동작 줄이기 설정이거나 GSAP 을 못 불러오면: 완성된 정지 화면 그대로 둔다 */
  if (reduce || !window.gsap || !window.ScrollTrigger) { html.classList.add('static'); return; }

  html.classList.add('anim');
  if (low) html.classList.add('low');
  gsap.registerPlugin(ScrollTrigger);
  var isMobile = function () { return window.innerWidth <= 1100; };

  /* 글자를 한 자씩 쪼갠다 (실제 텍스트는 그대로, 읽기용 이름은 aria-label) */
  function split(el, charLevel) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) if (n.nodeValue.trim()) nodes.push(n);
    nodes.forEach(function (node) {
      var inW = node.parentNode.classList && node.parentNode.classList.contains('w');
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = inW ? frag : document.createElement('span');
        if (!inW) w.className = 'w';
        if (charLevel) {
          Array.from(part).forEach(function (c) {
            var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s);
          });
        } else w.textContent = part;
        if (!inW) frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  var heroH = $('#heroH'), ctaH = $('#ctaH'), introT = $('#introT');
  split(heroH, true);
  ctaH.setAttribute('aria-label', ctaH.textContent.replace(/\s+/g, ' ').trim());
  split(ctaH, true);
  introT.setAttribute('aria-label', introT.textContent.replace(/\s+/g, ' ').trim());
  split(introT, false);

  /* 글자 누르기: 올리면 눌렸다가 튕겨 올라온다 */
  function squish(ch) {
    if (ch._busy || gsap.isTweening(ch)) return; ch._busy = true;
    gsap.to(ch, {
      scaleY: .62, scaleX: 1.16, rotation: gsap.utils.random(-9, 9), duration: .11, ease: 'power2.out', overwrite: 'auto',
      onComplete: function () {
        gsap.to(ch, { scaleY: 1, scaleX: 1, rotation: 0, duration: 1, ease: 'elastic.out(1.1,.32)', onComplete: function () { ch._busy = false; } });
        setTimeout(function () { ch._busy = false; }, 260);
      }
    });
  }
  [heroH, ctaH].forEach(function (h) {
    h.addEventListener('pointerover', function (e) { var c = e.target.closest('.ch'); if (c) squish(c); });
    h.addEventListener('touchmove', function (e) {
      var t = e.touches[0], el = document.elementFromPoint(t.clientX, t.clientY);
      var c = el && el.closest && el.closest('.ch'); if (c) squish(c);
    }, { passive: true });
    h.addEventListener('pointerdown', function (e) { var c = e.target.closest('.ch'); if (c) squish(c); });
  });

  /* 히어로 등장 */
  var stickers = $$('.stk');
  stickers.forEach(function (s) { gsap.set(s, { rotation: parseFloat(getComputedStyle(s).getPropertyValue('--r')) || 0 }); });
  var tl = gsap.timeline({ delay: .15 });
  tl.from($$('.ch', heroH), {
    yPercent: 120, opacity: 0, rotation: function () { return gsap.utils.random(-28, 28); },
    scaleY: 1.5, duration: .9, ease: 'back.out(2.4)', stagger: .045
  }, 0)
    .from($$('.il', heroH), { scale: 0, rotation: -120, duration: 1, ease: 'elastic.out(1,.45)', stagger: .16 }, .35)
    .from('.hero__pencil', { xPercent: 60, yPercent: 40, rotation: 25, opacity: 0, duration: 1, ease: 'back.out(1.5)' }, .5)
    .from(['.hero__mega', '.hero__spark'], { scale: 0, duration: .9, ease: 'elastic.out(1,.5)', stagger: .1 }, .7)
    .from(stickers, { y: -innerHeight * .7, rotation: function () { return gsap.utils.random(-90, 90); }, duration: 1.1, ease: 'bounce.out', stagger: .14 }, .75)
    .from(['.hero__d', '.hero__btns', '.stk__hint'], { y: 30, opacity: 0, duration: .6, ease: 'back.out(2)', stagger: .08 }, .9);

  /* 스티커 끌기 */
  stickers.forEach(function (el) {
    var base = parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;
    var drag = false, sx = 0, sy = 0, ox = 0, oy = 0, lx = 0;
    el.addEventListener('pointerdown', function (e) {
      drag = true; try { el.setPointerCapture(e.pointerId); } catch (_) {}
      sx = e.clientX - ox; sy = e.clientY - oy; lx = e.clientX;
      el.classList.add('is-drag'); gsap.to(el, { scale: 1.14, duration: .25, ease: 'back.out(3)' });
      var hint = $('.stk__hint'); if (hint) gsap.to(hint, { opacity: 0, duration: .3 });
      e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      ox = e.clientX - sx; oy = e.clientY - sy;
      var v = e.clientX - lx; lx = e.clientX;
      gsap.set(el, { x: ox, y: oy });
      gsap.to(el, { rotation: base + gsap.utils.clamp(-30, 30, v * 1.8), duration: .25, overwrite: 'auto' });
    });
    function up() {
      if (!drag) return; drag = false; el.classList.remove('is-drag');
      gsap.to(el, { scale: 1, rotation: base, duration: 1.1, ease: 'elastic.out(1.2,.3)', overwrite: 'auto' });
    }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });

  /* 마우스를 따라 소품이 살짝 움직임 */
  if (!low && matchMedia('(hover: hover)').matches) {
    var px = $$('.px').map(function (el) {
      var d = parseFloat(el.getAttribute('data-d')) || 20;
      return { d: d, x: gsap.quickTo(el, 'x', { duration: .8, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: .8, ease: 'power3.out' }) };
    });
    $('#hero').addEventListener('pointermove', function (e) {
      var nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      px.forEach(function (p) { p.x(nx * p.d); p.y(ny * p.d); });
    });
  }

  /* 리본: 글자가 띠 위로 흐른다. 스크롤 속도만큼 더 빨라짐 */
  var ribOn = false, boost = 0;
  new IntersectionObserver(function (en) { ribOn = en[0].isIntersecting; }, { rootMargin: '100px' }).observe(rib);
  ScrollTrigger.create({ onUpdate: function (self) { boost = Math.min(Math.abs(self.getVelocity()) / 220, 14); } });
  gsap.ticker.add(function (t, dt) {
    if (!ribOn || document.hidden) return;
    boost *= .93;
    var step = (dt / 1000) * (low ? 40 : 70) * (1 + boost);
    ribState.forEach(function (r) {
      r.off = (r.off + step) % r.unit;
      r.tp.setAttribute('startOffset', r.dir > 0 ? -r.off : -(r.unit - r.off));
    });
  });
  gsap.from('.ribbon .rb', { yPercent: function (i) { return i ? 40 : -40; }, opacity: 0, duration: 1, ease: 'back.out(1.6)', stagger: .15, scrollTrigger: { trigger: rib, start: 'top 92%' } });

  /* 장면 전환 1: 빨간 원이 화면을 덮는다 (크림 → 빨강) */
  var w1 = gsap.timeline({ scrollTrigger: { trigger: '#intro', start: 'top 65%', end: 'bottom bottom', scrub: .5 } });
  w1.fromTo('#intro .wipe__shape', { scale: 0 }, { scale: 1, ease: 'power1.in', duration: .42 }, 0)
    .from('#intro .tag', { scale: 0, rotation: -40, ease: 'back.out(3)', duration: .1 }, .2)
    .from($$('.w', introT), { opacity: .12, yPercent: 40, rotation: function () { return gsap.utils.random(-8, 8); }, ease: 'back.out(2)', duration: .12, stagger: .022 }, .26)
    .from('#intro .fact, #intro .intro__go', { scale: 0, opacity: 0, ease: 'back.out(2.5)', duration: .1, stagger: .04 }, .66)
    .from('#intro .intro__star', { scale: 0, ease: 'back.out(2)', duration: .12, stagger: .05 }, .36)
    .to({}, { duration: .1 });

  /* 서비스 카드: 겹쳐 있다가 펼쳐진다 */
  var cards = $$('.card');
  var pileRot = [-12, 5, 14], restRot = [-2, 1.5, -1.2], restY = [0, 44, 14];
  var cardsWrap = $('.svc__cards');
  cards.forEach(function (c, i) {
    gsap.fromTo(c, {
      x: function () { if (isMobile()) return (i % 2 ? 1 : -1) * 40; var r = cardsWrap.getBoundingClientRect(), b = c.getBoundingClientRect(); var cx = gsap.getProperty(c, 'x') || 0; return (r.left + r.width / 2) - (b.left - cx + b.width / 2); },
      y: function () { return isMobile() ? 70 : 90 + i * 16; },
      rotation: function () { return isMobile() ? (i % 2 ? 9 : -9) : pileRot[i]; }
    }, {
      x: 0, y: function () { return isMobile() ? 0 : restY[i]; }, rotation: function () { return isMobile() ? restRot[i] * .8 : restRot[i]; },
      ease: 'power2.out', immediateRender: true,
      scrollTrigger: isMobile()
        ? { trigger: c, start: 'top 96%', end: 'top 55%', scrub: .5, invalidateOnRefresh: true }
        : { trigger: cardsWrap, start: 'top 92%', end: 'top 24%', scrub: .6, invalidateOnRefresh: true }
    });
  });
  gsap.from('.svc .sec-h', { yPercent: 40, opacity: 0, rotation: -3, duration: .8, ease: 'back.out(1.8)', scrollTrigger: { trigger: '.svc__head', start: 'top 80%' } });

  /* 장면 전환 2: 검은 사각형이 돌면서 덮는다 (빨강 → 검정) */
  var w2 = gsap.timeline({ scrollTrigger: { trigger: '#workIntro', start: 'top 65%', end: 'bottom bottom', scrub: .5 } });
  w2.fromTo('#workIntro .wipe__shape', { scale: 0, rotation: -60 }, { scale: 1, rotation: 45, ease: 'power1.in', duration: .5 }, 0)
    .from('#workIntro .tag', { scale: 0, rotation: 40, ease: 'back.out(3)', duration: .1 }, .4)
    .from('#workIntro .work__h', { yPercent: 50, opacity: 0, rotation: 4, ease: 'back.out(1.8)', duration: .2 }, .44)
    .from('#workIntro .work__sub', { y: 30, opacity: 0, duration: .12 }, .6)
    .to({}, { duration: .2 });

  /* 포트폴리오 카드가 톡톡 놓인다 */
  ScrollTrigger.batch($$('.pol', pile).filter(function (p) { return p.offsetParent !== null; }).map(function (p) { return p.firstElementChild; }), {
    start: 'top 94%', once: true,
    onEnter: function (els) {
      gsap.from(els, { scale: .5, opacity: 0, y: 80, rotation: function () { return gsap.utils.random(-22, 22); }, duration: .8, ease: 'back.out(1.7)', stagger: .06, clearProps: 'all' });
    }
  });

  /* 고객사 */
  gsap.from('.cl__h span', { yPercent: 70, opacity: 0, rotation: function (i) { return i ? 5 : -8; }, duration: .9, ease: 'back.out(2)', stagger: .12, scrollTrigger: { trigger: '.cl__head', start: 'top 78%' } });
  if (!low) {
    ScrollTrigger.batch('.names li', {
      start: 'top 96%', once: true,
      onEnter: function (els) { gsap.from(els, { scale: .5, opacity: 0, y: 24, duration: .5, ease: 'back.out(2.2)', stagger: .018, clearProps: 'all' }); }
    });
  }

  /* 문의: 큰 글자가 한 자씩 튀어 오른다 */
  gsap.from($$('.ch', ctaH), {
    yPercent: 110, opacity: 0, rotation: function () { return gsap.utils.random(-22, 22); }, duration: .8, ease: 'back.out(2.2)', stagger: .022,
    scrollTrigger: { trigger: ctaH, start: 'top 82%' }
  });
  gsap.from(['.cta__mega', '.cta__d', '.cta__btns'], { y: 50, opacity: 0, duration: .7, ease: 'back.out(2.2)', stagger: .1, scrollTrigger: { trigger: '.cta__d', start: 'top 96%' } });

  /* 탭이 가려지면 모두 멈춘다 */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) gsap.globalTimeline.pause(); else gsap.globalTimeline.resume();
    html.classList.toggle('paused', document.hidden);
  });
  window.addEventListener('load', function () { buildRibbon(); ScrollTrigger.refresh(); });
})();
