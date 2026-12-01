/* 서브페이지 전용: 스크롤에 밝아지는 문장, 페이지 안 이동, 서비스 번호 표시 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = root.classList.contains('reduced');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* 페이지 안 이동 (#integrated 등) */
  function go(id, push) {
    var el = document.getElementById(id); if (!el) return false;
    var y = el.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) - 20;
    if (window.__lenis && !reduced) window.__lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo(0, y);
    if (push && history.replaceState) history.replaceState(null, '', '#' + id);
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (id && id !== 'main' && go(id, true)) e.preventDefault();
  });

  /* 문장을 낱말로 나눠 스크롤만큼 밝힘 */
  var lits = [].map.call(document.querySelectorAll('.lit'), function (el) {
    var t = el.textContent.trim();
    el.setAttribute('aria-label', t);
    el.innerHTML = t.split(/\s+/).map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    return { el: el, ws: [].slice.call(el.querySelectorAll('.w')), n: -1 };
  });

  var rail = document.getElementById('rail');
  var railA = rail ? [].slice.call(rail.querySelectorAll('a')) : [];
  var railS = railA.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var railOn = -2;

  function onScroll() {
    var vh = window.innerHeight;
    if (!reduced) lits.forEach(function (L) {
      var r = L.el.getBoundingClientRect();
      var p = clamp((vh * 0.9 - r.top) / (vh * 0.5 + r.height), 0, 1);
      var n = Math.round(p * L.ws.length);
      if (n !== L.n) { L.n = n; L.ws.forEach(function (w, i) { w.classList.toggle('on', i < n); }); }
    });
    if (rail && railS.length) {
      var cur = -1, mid = vh * 0.5;
      for (var i = 0; i < railS.length; i++) { if (railS[i] && railS[i].getBoundingClientRect().top <= mid) cur = i; }
      var last = railS[railS.length - 1];
      if (cur === railS.length - 1 && last && last.getBoundingClientRect().bottom < mid) cur = -1;
      if (cur !== railOn) {
        railOn = cur; rail.classList.toggle('show', cur >= 0);
        railA.forEach(function (a, j) { a.classList.toggle('on', j === cur); });
      }
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', function () {
    onScroll();
    if (location.hash.length > 1) setTimeout(function () { go(location.hash.slice(1), false); }, 200);
  });
  onScroll();
})();
