/* 직접 그린 SVG 소품. 모두 같은 규칙: 굵은 외곽선(8) + 면 채움(빨강, 종이색, 먹색) */
(function () {
  var S = function (vb, body, cls) {
    return '<svg class="illo' + (cls ? ' ' + cls : '') + '" viewBox="' + vb + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  };

  function sealPath(n, r1, r2) {
    var d = '', i, a, r;
    for (i = 0; i < n * 2; i++) {
      a = (Math.PI * i) / n - Math.PI / 2;
      r = i % 2 ? r2 : r1;
      d += (i ? 'L' : 'M') + (100 + Math.cos(a) * r).toFixed(1) + ' ' + (100 + Math.sin(a) * r).toFixed(1);
    }
    return d + 'Z';
  }

  var pencilBody =
    '<g class="a-sharpen">' +
    '<path class="ol f-ink" d="M52 22H34a16 16 0 0 0-16 16v54a16 16 0 0 0 16 16h18z"/>' +
    '<rect class="ol f-paper" x="52" y="22" width="34" height="86"/>' +
    '<path class="ol f-none" d="M64 22v86M75 22v86" style="stroke-width:4"/>' +
    '<rect class="ol f-red" x="86" y="22" width="212" height="86"/>' +
    '<path class="ol f-none s-paper" d="M104 50h150" style="stroke-width:6;opacity:.55"/>' +
    '<path class="ol f-paper" d="M298 22l86 43-86 43z"/>' +
    '<path class="ol f-ink" d="M356 51l28 14-28 14z"/>' +
    '</g>';

  /* 연필밥: 둥글게 말린 띠. 바깥 가장자리에만 빨간 칠이 남아 있다 */
  function arc(r, a0, a1) {
    var p = function (a) { return (Math.cos(a * Math.PI / 180) * r).toFixed(1) + ' ' + (Math.sin(a * Math.PI / 180) * r).toFixed(1); };
    return 'M' + p(a0) + 'A' + r + ' ' + r + ' 0 ' + (Math.abs(a1 - a0) > 180 ? 1 : 0) + ' 1 ' + p(a1);
  }
  var curl = function (cls, x, y, rot, r, sweep) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><g class="a-curl ' + cls + '">' +
      '<path class="ol f-none" d="' + arc(r, 0, sweep) + '" style="stroke-width:22;stroke-linecap:round"/>' +
      '<path class="f-none ' + (cls === 'd2' ? 's-red' : 's-paper') + '" d="' + arc(r, 0, sweep) + '" style="stroke-width:9;stroke-linecap:round"/>' +
      '</g></g>';
  };

  window.ILLOS = {
    magnifier: S('0 0 200 200',
      '<g class="a-wob">' +
      '<path class="ol f-none" d="M128 128l46 46" style="stroke-width:34"/>' +
      '<path class="f-none s-red" d="M130 130l44 44" style="stroke-width:18;stroke-linecap:round"/>' +
      '<circle class="ol f-paper" cx="86" cy="86" r="62"/>' +
      '<path class="ol f-none" d="M52 84a36 36 0 0 1 32-34" style="stroke-width:7"/>' +
      '</g>'),

    bubble: S('0 0 200 200',
      '<g class="a-bob">' +
      '<path class="ol f-paper" d="M38 30h124a22 22 0 0 1 22 22v66a22 22 0 0 1-22 22H98l-40 38v-38H38a22 22 0 0 1-22-22V52a22 22 0 0 1 22-22z"/>' +
      '<circle class="f-red a-dot" cx="64" cy="86" r="11"/>' +
      '<circle class="f-red a-dot d2" cx="100" cy="86" r="11"/>' +
      '<circle class="f-red a-dot d3" cx="136" cy="86" r="11"/>' +
      '</g>'),

    cursor: S('0 0 200 200',
      '<g class="a-burst"><path class="ol f-none" d="M42 40L24 22M66 30V6M34 64H10"/></g>' +
      '<path class="ol f-red" d="M62 52v128l34-32 23 48 27-13-23-47h47z"/>'),

    megaphone: S('0 0 200 200',
      '<g class="a-wob">' +
      '<path class="ol f-paper" d="M58 112l10 50h28l-8-44z"/>' +
      '<path class="ol f-red" d="M38 76l92-44v124l-92-44z"/>' +
      '<rect class="ol f-ink" x="16" y="74" width="26" height="40" rx="8"/>' +
      '<ellipse class="ol f-paper" cx="131" cy="94" rx="13" ry="62"/>' +
      '</g>' +
      '<path class="ol f-none a-wave" d="M160 66q16 28 0 56"/>' +
      '<path class="ol f-none a-wave d2" d="M178 46q30 48 0 96"/>'),

    graph: S('0 0 200 200',
      '<g class="a-bob">' +
      '<path class="ol f-none" d="M22 160l52-54 34 30 58-70" style="stroke-width:34"/>' +
      '<path class="ol f-red" d="M132 34h52v52z"/>' +
      '<path class="f-none s-red" d="M22 160l52-54 34 30 60-72" style="stroke-width:18;stroke-linecap:round;stroke-linejoin:round"/>' +
      '</g>'),

    star: S('0 0 200 200',
      '<g class="a-spin"><path class="ol f-red" d="M100 12c8 58 30 80 88 88-58 8-80 30-88 88-8-58-30-80-88-88 58-8 80-30 88-88z"/></g>'),

    starPaper: S('0 0 200 200',
      '<g class="a-spin"><path class="ol f-paper" d="M100 12c8 58 30 80 88 88-58 8-80 30-88 88-8-58-30-80-88-88 58-8 80-30 88-88z"/></g>'),

    seal: S('0 0 200 200', '<path class="ol f-red" style="stroke-width:6" d="' + sealPath(18, 96, 84) + '"/>'),

    pencil: S('0 0 400 130', pencilBody),

    /* 히어로용: 깎이는 연필과 연필밥 */
    pencilScene: S('0 0 520 330',
      '<g transform="translate(18 196) rotate(-22)">' + pencilBody + '</g>' +
      curl('', 446, 92, -60, 24, 285) +
      curl('d2', 474, 186, 60, 17, 270) +
      curl('d3', 412, 214, 150, 13, 280) +
      '<g class="a-burst"><path class="ol f-none" d="M398 62l-8-24M372 80l-22-12"/></g>')
  };
  /* 빨간 바탕 위에서 쓰는 종이색 판 */
  ILLOS.cursorPaper = ILLOS.cursor.replace('ol f-red', 'ol f-paper');
  ILLOS.megaphonePaper = ILLOS.megaphone.replace('<path class="ol f-red" d="M38 76', '<path class="ol f-paper" d="M38 76').replace('<ellipse class="ol f-paper"', '<ellipse class="ol f-red"');
})();
