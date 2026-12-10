/*! trailcard | MIT */
(function (root) {
var defs = {
"./kit.js": function (module, exports, require) {
// 名片分享图的画布小工具（namecard-posters.js 的 8 种样式共用）。只用标准 Canvas 2D 接口，
// 小程序 Canvas 2D 和浏览器 canvas 都能跑（tools 里的预览脚本就是在浏览器里画同一份代码对图）。
// 坐标一律按 300×400 的逻辑尺寸写，导出时整体放大 3.6 倍 = 1080×1440。
// 品牌文字一律取 d.brand（见 data.js 的 BRAND 默认值），这里不写死任何品牌。
var W = 300, H = 400;
var CN = '"PingFang SC", "Helvetica Neue", "Microsoft YaHei", sans-serif';
var NUM = '"DIN Alternate", "DIN Condensed", "Helvetica Neue", Arial, ' + CN;
var MONO = 'Menlo, "SF Mono", "Roboto Mono", "Courier New", monospace';
var HAND = '"Kaiti SC", STKaiti, KaiTi, "Kaiti", serif';
var LIME = '#C8F560';
var STAGE_COLOR = ['', '#0FB862', '#0EA8E3', '#5B6CFF', '#A855F7'];

function font(c, size, weight, family) { c.font = (weight || 'normal') + ' ' + size + 'px ' + (family || CN); }
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fillRR(c, x, y, w, h, r, style) { c.fillStyle = style; rr(c, x, y, w, h, r); c.fill(); }
function lin(c, x0, y0, x1, y1, stops) {
  var g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
  return g;
}
function rad(c, x, y, r, stops, x0, y0, r0) {
  var g = c.createRadialGradient(x0 == null ? x : x0, y0 == null ? y : y0, r0 || 0, x, y, r);
  stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
  return g;
}
// CSS 角度渐变（135deg 这种）换成线段：覆盖整个矩形
function angle(c, deg, x, y, w, h, stops) {
  var a = (deg - 90) * Math.PI / 180, cx = x + w / 2, cy = y + h / 2;
  var len = Math.abs(w * Math.cos(a)) / 2 + Math.abs(h * Math.sin(a)) / 2;
  return lin(c, cx - Math.cos(a) * len, cy - Math.sin(a) * len, cx + Math.cos(a) * len, cy + Math.sin(a) * len, stops);
}
// 小程序 Canvas 2D 不一定支持 letterSpacing：逐字画。align = left / right / center
function spaced(c, s, x, y, sp, align) {
  s = String(s == null ? '' : s);
  if (!sp) { c.textAlign = align || 'left'; c.fillText(s, x, y); c.textAlign = 'left'; return c.measureText(s).width; }
  var w = 0, i;
  for (i = 0; i < s.length; i++) w += c.measureText(s[i]).width + (i < s.length - 1 ? sp : 0);
  var cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  c.textAlign = 'left';
  for (i = 0; i < s.length; i++) { c.fillText(s[i], cx, y); cx += c.measureText(s[i]).width + sp; }
  return w;
}
function spacedW(c, s, sp) {
  s = String(s || ''); var w = 0;
  for (var i = 0; i < s.length; i++) w += c.measureText(s[i]).width + (i < s.length - 1 ? sp : 0);
  return w;
}
// 按宽度折行，最多 lines 行，超出的最后一行加省略号
function wrap(c, s, maxW, lines) {
  var out = [], cur = '';
  s = String(s || '');
  for (var i = 0; i < s.length; i++) {
    var t = cur + s[i];
    if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = s[i]; if (out.length === lines) break; }
    else cur = t;
  }
  if (out.length < lines && cur) out.push(cur);
  else if (out.length === lines && out.join('').length < s.length) {
    var last = out[lines - 1];
    while (last && c.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    out[lines - 1] = last + '…';
  }
  return out;
}
function clip1(c, s, maxW) { return wrap(c, s, maxW, 1)[0] || ''; }
// 字号自适应：从 size 往下缩到放得下（最小 min）
function fit(c, s, size, min, weight, family, maxW) {
  var z = size;
  font(c, z, weight, family);
  while (z > min && c.measureText(String(s)).width > maxW) { z -= 0.5; font(c, z, weight, family); }
  return z;
}
function rng(seed) {
  var s = seed | 0;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    var t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function alpha(c, a, fn) { var o = c.globalAlpha; c.globalAlpha = o * a; fn(); c.globalAlpha = o; }

// 图：cover 裁切进矩形（照片、头像）
function cover(c, img, x, y, w, h) {
  var iw = img.width, ih = img.height, s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
  c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}
// 圆头像：没有头像图就写首字。ring = 描边颜色
function avatar(c, d, imgs, cx, cy, r, ring, ringW, initColor) {
  c.save();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.closePath(); c.clip();
  if (imgs.avatar) cover(c, imgs.avatar, cx - r, cy - r, r * 2, r * 2);
  else {
    c.fillStyle = lin(c, cx - r, cy - r, cx + r, cy + r, [[0, '#D8F0FF'], [1, '#8CC4E6']]);
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.fillStyle = initColor || '#17331F'; font(c, r * 0.92, 'bold'); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(d.initial || '山', cx, cy + r * 0.04);
  }
  c.restore();
  if (ring && ringW) {
    c.strokeStyle = ring; c.lineWidth = ringW;
    c.beginPath(); c.arc(cx, cy, r - ringW / 2, 0, Math.PI * 2); c.stroke();
  }
}
// 勋章（medal-flat 压平图）：glow = 下一枚的荧光绿外光；shadow = 落在暗底上的投影
function medal(c, img, x, y, s, opt) {
  if (!img) return;
  opt = opt || {};
  c.save();
  if (opt.glow) { c.shadowColor = opt.glow; c.shadowBlur = s * 0.5; }
  else if (opt.shadow !== false) { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = s * 0.12; c.shadowOffsetY = s * 0.06; }
  if (opt.alpha) c.globalAlpha = opt.alpha;
  c.drawImage(img, x, y, s, s);
  c.restore();
}
// Lv 胶囊：返回宽度
function lvPill(c, x, yMid, lv, stage, size, bg) {
  size = size || 10;
  c.save();
  c.font = 'bold ' + size + 'px ' + NUM;
  var t = 'Lv.' + (lv || 1), w = c.measureText(t).width + size * 1.1, h = size * 1.45;
  fillRR(c, x, yMid - h / 2, w, h, size * 0.5, bg || STAGE_COLOR[stage] || STAGE_COLOR[1]);
  c.fillStyle = bg ? '#16231B' : '#FFFFFF'; c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillText(t, x + w / 2, yMid + size * 0.06);
  c.restore();
  return w;
}
// 品牌标方块
function logo(c, imgs, x, y, s, dark) {
  fillRR(c, x, y, s, s, s * 0.27, dark ? '#1A2620' : '#F4F7F3');
  var im = dark ? (imgs.logoNight || imgs.logo) : (imgs.logo || imgs.logoNight);
  if (im) { c.drawImage(im, x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.8); return; }
  // 没传 logo：画一个通用的山形占位标
  c.save(); c.strokeStyle = dark ? '#C8F560' : '#17331F'; c.lineWidth = s * 0.08; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + s * 0.2, y + s * 0.72); c.lineTo(x + s * 0.42, y + s * 0.34); c.lineTo(x + s * 0.56, y + s * 0.56);
  c.lineTo(x + s * 0.66, y + s * 0.44); c.lineTo(x + s * 0.8, y + s * 0.72); c.stroke(); c.restore();
}

// ---- 几张海报共用的三块：顶栏、头像行、底栏 ----
function head(c, d, color, x0, x1, y) {
  c.save(); c.textBaseline = 'alphabetic';
  c.fillStyle = color || '#ECF3EE'; font(c, 8.4, '600', MONO);
  alpha(c, 0.7, function () {
    spaced(c, d.brand.en + ' · ' + d.brand.label, x0 || 18, y || 25, 1.5);
    if (d.shortId) spaced(c, 'ID ' + d.shortId, x1 || 282, y || 25, 1.5, 'right');
  });
  c.restore();
}
function who(c, d, imgs, x, y, color, ring) {
  var s = 28.5;
  c.save();
  avatar(c, d, imgs, x + s / 2, y + s / 2, s / 2, ring || LIME, 2.1);
  c.fillStyle = color || '#ECF3EE';
  font(c, 16, 'bold');
  var nm = clip1(c, d.name, 150);
  c.textBaseline = 'middle'; c.fillText(nm, x + s + 7.8, y + s / 2 + 0.5);
  var nw = c.measureText(nm).width;
  lvPill(c, x + s + 7.8 + nw + 7.8, y + s / 2, d.lv, d.stage, 10);
  c.restore();
}
// right：右侧两行小字；opt：{ x0, x1, bottom, color, line, dark }
function foot(c, d, imgs, right, opt) {
  opt = opt || {};
  var x0 = opt.x0 || 18, x1 = opt.x1 || 282, bottom = opt.bottom || 385, s = 27;
  var top = bottom - s, lineY = top - 10.2;
  c.save(); c.textBaseline = 'alphabetic';
  c.fillStyle = opt.line || 'rgba(255,255,255,.12)'; c.fillRect(x0, lineY, x1 - x0, 0.6);
  logo(c, imgs, x0, top, s, opt.dark);
  var ink = opt.color || '#ECF3EE';
  c.fillStyle = ink; font(c, 10.8, 'bold'); c.fillText(d.brand.name, x0 + s + 7.8, top + 12);
  alpha(c, 0.6, function () { font(c, 8.1); c.fillText(d.brand.tagline, x0 + s + 7.8, top + 24); });
  if (right && right.length) {
    alpha(c, 0.55, function () {
      font(c, 7.8, '500', MONO);
      var y = top + 13.5 - (right.length - 1) * 6;
      right.forEach(function (t, i) { spaced(c, t, x1, y + i * 12, 0.6, 'right'); });
    });
  }
  c.restore();
}
function starfield(c, seed, n, maxR, maxA) {
  var r = rng(seed);
  c.fillStyle = '#FFFFFF';
  for (var i = 0; i < n; i++) {
    var x = r() * W, y = r() * H, rr0 = r() * maxR + 0.15, a = r() * maxA + 0.05;
    c.globalAlpha = a; c.beginPath(); c.arc(x, y, rr0, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}
// 平滑曲线（二次贝塞尔过中点）
function smooth(c, p) {
  c.beginPath(); c.moveTo(p[0][0], p[0][1]);
  for (var i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  if (p.length > 1) c.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
}
// 等高线装饰（名片材质上的那几条）
function topo(c, x, y, w, h, color, a) {
  c.save();
  c.strokeStyle = color; c.globalAlpha = a; c.lineWidth = 0.8;
  [0, 12, 24].forEach(function (dy) {
    c.beginPath();
    c.moveTo(x - 10, y + h * 0.76 + dy);
    c.quadraticCurveTo(x + w * 0.19, y + h * 0.56 + dy, x + w * 0.37, y + h * 0.7 + dy);
    c.quadraticCurveTo(x + w * 0.55, y + h * 0.84 + dy, x + w * 0.72, y + h * 0.59 + dy);
    c.quadraticCurveTo(x + w * 0.88, y + h * 0.42 + dy, x + w + 10, y + h * 0.69 + dy);
    c.stroke();
  });
  [[0.12, 0.11], [0.074, 0.058]].forEach(function (r) {
    c.beginPath();
    if (c.ellipse) c.ellipse(x + w * 0.83, y + h * 0.35, w * r[0] * 1.05, h * r[1] * 1.0, 0, 0, Math.PI * 2);
    else c.arc(x + w * 0.83, y + h * 0.35, h * r[1], 0, Math.PI * 2);
    c.stroke();
  });
  c.restore();
}
// 四档材质（和名片 WXSS .t1~.t4 同色）
function tierFill(c, key, x, y, w, h) {
  if (key === 't2') return angle(c, 135, x, y, w, h, [[0, '#F4F6F5'], [0.28, '#C9D1CD'], [0.48, '#EEF1EF'], [0.72, '#AEB8B3'], [1, '#DCE2DF']]);
  if (key === 't3') return angle(c, 135, x, y, w, h, [[0, '#1B2A4E'], [0.35, '#2E4A8A'], [0.6, '#5B6CFF'], [1, '#23305C']]);
  if (key === 't4') return angle(c, 130, x, y, w, h, [[0, '#6B4A12'], [0.22, '#D9B25A'], [0.4, '#F7E3A6'], [0.58, '#C9952E'], [0.76, '#F2D78C'], [1, '#8A5E18']]);
  return rad(c, x + w * 0.92, y, Math.max(w, h) * 1.25, [[0, '#2F5A44'], [0.45, '#17331F'], [1, '#0E1A13']]);
}
var TIER_INK = { t1: '#ECF3EE', t2: '#1E2A24', t3: '#ECF3EE', t4: '#2A1E08' };
var TIER_STROKE = { t1: '#C8F560', t2: '#3C4A43', t3: '#C9D2FF', t4: '#6B4A12' };
var TIER_RING = { t1: '#C8F560', t2: '#FFFFFF', t3: '#A9B4FF', t4: '#FFF1C4' };

module.exports = {
  W: W, H: H, CN: CN, NUM: NUM, MONO: MONO, HAND: HAND, LIME: LIME, STAGE_COLOR: STAGE_COLOR,
  TIER_INK: TIER_INK, TIER_STROKE: TIER_STROKE, TIER_RING: TIER_RING,
  font: font, rr: rr, fillRR: fillRR, lin: lin, rad: rad, angle: angle, spaced: spaced, spacedW: spacedW,
  wrap: wrap, clip1: clip1, fit: fit, rng: rng, alpha: alpha, cover: cover, avatar: avatar, medal: medal,
  lvPill: lvPill, logo: logo, head: head, who: who, foot: foot, starfield: starfield, smooth: smooth, topo: topo, tierFill: tierFill
};

},
"./posters.js": function (module, exports, require) {
// 名片分享图 8 种样式（样式名见 data.js 的 STYLES）。
// 每个函数 (c, d, imgs) 在 300×400 逻辑坐标里画一整张；d 来自 data.build，imgs 是 loader 预先加载好的图：
//   avatar / logo / logoNight / 'm:<勋章id>'（亮）/ 'm:<勋章id>-off'（灰）/ p0~p3（用户照片）
// 闪光、倾斜这些动效不画进图里，由页面的 CSS / WXSS 叠在图上（见 examples/fx.css）（导出的图是静态的）。
// 名片闪卡的「卡里套卡」拆成两层：flashBg（底）+ flashCard（卡），弹层里两层各自动；导出用 flash（合成一张）。
var K = require('./kit.js');
var W = K.W, H = K.H, LIME = K.LIME, MONO = K.MONO, NUM = K.NUM;
var font = K.font, spaced = K.spaced, alpha = K.alpha, fillRR = K.fillRR, lin = K.lin, rad = K.rad;

function begin(c) { c.textBaseline = 'top'; c.textAlign = 'left'; c.globalAlpha = 1; c.lineCap = 'butt'; c.setLineDash && c.setLineDash([]); }
function dash(c, a) { if (c.setLineDash) c.setLineDash(a || []); }
function sinceFoot(d) { return ['SINCE', d.since || '']; }
function img(imgs, id, on) { return imgs['m:' + id + (on ? '' : '-off')]; }
// 数字 + 小单位（单位比数字小、半透明），返回总宽
function numUnit(c, v, unit, x, y, size, usize, color, align) {
  font(c, size, 'bold', NUM);
  var vw = c.measureText(v).width;
  font(c, usize, 'bold');
  var uw = unit ? c.measureText(unit).width + usize * 0.25 : 0;
  var x0 = align === 'center' ? x - (vw + uw) / 2 : x;
  c.fillStyle = color;
  font(c, size, 'bold', NUM); c.fillText(v, x0, y);
  if (unit) alpha(c, 0.6, function () { font(c, usize, 'bold'); c.fillText(unit, x0 + vw + usize * 0.25, y + size - usize * 1.08); });
  return vw + uw;
}

// ================= 1 山脊大字 =================
var RIDGE_FRONT = [[0, 262], [18, 252], [36, 257], [58, 238], [78, 244], [100, 226], [120, 233], [140, 216], [158, 222], [174, 208], [190, 196], [206, 210], [222, 204], [240, 222], [258, 216], [278, 236], [300, 228]];
var RIDGE_BACK = [[0, 200], [30, 178], [60, 190], [96, 150], [120, 168], [150, 140], [176, 156], [212, 120], [240, 146], [270, 132], [300, 150]];
function poly(c, pts, close) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (close) { c.lineTo(300, 400); c.lineTo(0, 400); c.closePath(); }
}
function ridge(c, d, imgs) {
  begin(c);
  c.fillStyle = rad(c, 186, 200, 290, [[0, '#2C5A3F'], [0.48, '#12261A'], [1, '#060C08']]); c.fillRect(0, 0, W, H);
  poly(c, RIDGE_BACK, true); c.fillStyle = lin(c, 0, 120, 0, 400, [[0, 'rgba(46,90,64,.55)'], [0.6, 'rgba(18,38,26,0)']]); c.fill();
  K.head(c, d); K.who(c, d, imgs, 18, 33);
  // 大字：系统里没有窄体数字，横向压到 0.72 左右 + 按宽度再缩
  c.save();
  var big = d.zero ? '01' : d.kmInt;
  font(c, 204, 'bold', NUM);
  var bw = c.measureText(big).width, sx = Math.min(0.74, 236 / bw);
  c.translate(-4, 66); c.scale(sx, 1);
  if (d.zero) { c.strokeStyle = 'rgba(200,245,96,.9)'; c.lineWidth = 1.5 / sx; c.strokeText(big, 0, 0); }
  else { c.fillStyle = lin(c, 0, 20, 0, 160, [[0.1, '#F6F3DF'], [0.6, '#DDF7A0'], [1, '#8FB64A']]); c.fillText(big, 0, 0); }
  c.restore();
  c.fillStyle = LIME; c.textAlign = 'right';
  font(c, 18, 'bold', NUM); c.fillText(d.zero ? 'START' : (d.kmDec || '') + ' KM', 285, 75);
  alpha(c, 0.6, function () { c.fillStyle = '#ECF3EE'; font(c, 7.8); spaced(c, d.zero ? '第一座山' : '累计里程', 285, 97, 0.8, 'right'); });
  c.textAlign = 'left';
  // 前山
  poly(c, RIDGE_FRONT, true); c.fillStyle = lin(c, 0, 196, 0, 400, [[0, '#0F2016'], [0.35, '#08120C'], [1, '#050A07']]); c.fill();
  poly(c, RIDGE_FRONT, false); c.strokeStyle = lin(c, 0, 0, 300, 0, [[0, 'rgba(200,245,96,.15)'], [0.63, LIME], [1, 'rgba(200,245,96,.15)']]);
  c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke();
  if (d.zero) {
    c.save(); c.strokeStyle = LIME; c.lineWidth = 1.4; c.lineCap = 'round'; dash(c, [2, 4]); c.globalAlpha = 0.9;
    c.beginPath(); c.moveTo(40, 330); c.bezierCurveTo(80, 300, 70, 280, 110, 262); c.bezierCurveTo(150, 244, 150, 236, 190, 198); c.stroke();
    c.restore();
    c.strokeStyle = LIME; c.lineWidth = 1.3; c.beginPath(); c.moveTo(190, 198); c.lineTo(190, 176); c.stroke();
    c.fillStyle = LIME; c.beginPath(); c.moveTo(190, 176); c.lineTo(206, 181); c.lineTo(190, 186); c.closePath(); c.fill();
    c.fillStyle = LIME; font(c, 7.5, '600', MONO); c.fillText('山顶', 207, 156); c.fillText('等你插旗', 207, 166);
  } else {
    c.fillStyle = 'rgba(200,245,96,.25)'; c.beginPath(); c.arc(190, 196, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = LIME; c.beginPath(); c.arc(190, 196, 3, 0, Math.PI * 2); c.fill();
    if (d.peak) { font(c, 7.5, '600', MONO); spaced(c, '▲ 最高到过 ' + d.peak.altText + ' M · ' + d.peak.name, 120, 229.5, 0.4); }
  }
  // 下半
  if (d.zero) {
    c.fillStyle = '#ECF3EE'; font(c, 27, 'bold'); c.fillText('第 1 座山', 18, 268);
    c.fillStyle = LIME; c.fillText('在等你', 18, 299);
    alpha(c, 0.78, function () { c.fillStyle = '#ECF3EE'; font(c, 10.2); c.fillText('挑一条好走的路线，第一步就算数。', 18, 334); });
  } else {
    var cols = [[d.upText, 'm', '累计爬升'], [String(d.walks), '次', '出发'], [String(d.routes), '条', '不同路线']];
    cols.forEach(function (s, i) {
      var x = 18 + i * 88 + (i ? 7.8 : 0);
      if (i) { c.fillStyle = 'rgba(236,243,238,.16)'; c.fillRect(18 + i * 88, 277, 0.6, 34); }
      numUnit(c, s[0], s[1], x, 277, 21.6, 10.2, '#ECF3EE');
      alpha(c, 0.6, function () { c.fillStyle = '#ECF3EE'; font(c, 8.1); c.fillText(s[2], x, 302); });
    });
    alpha(c, 0.78, function () { c.fillStyle = '#ECF3EE'; font(c, 10.8); spaced(c, K.clip1(c, '“' + d.sig + '”', 250), 18, 322, 0.6); });
  }
  K.foot(c, d, imgs, sinceFoot(d));
}

// ================= 2 山野星图 =================
// 投影：经度按纬度余弦压，放进绘图框；离主群太远的星画成边上的箭头
function project(points, box, center) {
  var latc, lngc, i;
  var inside = points.slice(), out = [];
  if (center) { latc = center.lat; lngc = center.lng; }
  else if (points.length) {
    var la = points.map(function (p) { return p.lat; }).sort(function (a, b) { return a - b; });
    var ln = points.map(function (p) { return p.lng; }).sort(function (a, b) { return a - b; });
    latc = la[Math.floor(la.length / 2)]; lngc = ln[Math.floor(ln.length / 2)];
    inside = points.filter(function (p) { return Math.abs(p.lat - latc) <= 3.2 && Math.abs(p.lng - lngc) <= 4.2; });
    out = points.filter(function (p) { return inside.indexOf(p) < 0; });
    if (!inside.length) { inside = points.slice(); out = []; }
  } else { latc = 30.2; lngc = 120.2; }
  var cos = Math.cos(latc * Math.PI / 180);
  var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  (center ? [center] : inside).forEach(function (p) {
    x0 = Math.min(x0, p.lng * cos); x1 = Math.max(x1, p.lng * cos); y0 = Math.min(y0, p.lat); y1 = Math.max(y1, p.lat);
  });
  var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  var spanX = Math.max(x1 - x0, 0.6 * cos) * 1.24, spanY = Math.max(y1 - y0, 0.6) * 1.24;
  if (center) { spanX = 3 * cos * 1.6; spanY = 3; }
  var k = Math.min(box.w / spanX, box.h / spanY);
  var bx = box.x + box.w / 2, by = box.y + box.h / 2;
  function X(lng) { return bx + (lng * cos - cx) * k; }
  function Y(lat) { return by - (lat - cy) * k; }
  return {
    X: X, Y: Y, inside: inside, out: out,
    lng0: (cx - box.w / 2 / k) / cos, lng1: (cx + box.w / 2 / k) / cos, lat0: cy - box.h / 2 / k, lat1: cy + box.h / 2 / k
  };
}
function graticule(c, pr, box) {
  var span = pr.lat1 - pr.lat0, step = span > 2.4 ? 1 : span > 1.2 ? 0.5 : 0.25;
  c.save();
  c.strokeStyle = 'rgba(159,245,227,.07)'; c.lineWidth = 0.6;
  c.fillStyle = 'rgba(231,246,238,.32)'; font(c, 5.5, '500', MONO);
  var g, v;
  for (g = Math.ceil(pr.lng0 / step) * step; g <= pr.lng1; g += step) {
    v = pr.X(g); c.beginPath(); c.moveTo(v, box.y); c.lineTo(v, box.y + box.h); c.stroke();
    c.textAlign = 'center'; c.fillText((Math.round(g * 100) / 100) + '°E', v, box.y + box.h + 4);
  }
  for (g = Math.ceil(pr.lat0 / step) * step; g <= pr.lat1; g += step) {
    v = pr.Y(g); c.beginPath(); c.moveTo(box.x, v); c.lineTo(box.x + box.w, v); c.stroke();
    c.textAlign = 'right'; c.fillText((Math.round(g * 100) / 100) + '°', box.x - 3, v - 2.5);
  }
  c.restore();
}
function starmap(c, d, imgs) {
  begin(c);
  c.fillStyle = '#04080A'; c.fillRect(0, 0, W, H);
  c.fillStyle = rad(c, 150, 184, 170, [[0, 'rgba(94,230,208,.10)'], [1, 'rgba(94,230,208,0)']]); c.fillRect(0, 0, W, H);
  K.starfield(c, 11, 90, 0.6, 0.35);
  var box = { x: 26, y: 92, w: 254, h: 160 };
  K.head(c, d, '#E7F6EE'); K.who(c, d, imgs, 18, 33, '#E7F6EE');
  if (d.zero || !d.stars.length) {
    var o = d.origin || { lat: 31.23, lng: 121.47, name: '' };
    var pz = project([], box, o);
    graticule(c, pz, box);
    var hx = pz.X(o.lng), hy = pz.Y(o.lat);
    c.strokeStyle = 'rgba(200,245,96,.5)'; c.lineWidth = 1; c.beginPath(); c.arc(hx, hy, 14, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(200,245,96,.22)'; c.beginPath(); c.arc(hx, hy, 24, 0, Math.PI * 2); c.stroke();
    c.save(); c.shadowColor = LIME; c.shadowBlur = 8; c.fillStyle = LIME; c.beginPath(); c.arc(hx, hy, 3.4, 0, Math.PI * 2); c.fill(); c.restore();
    c.fillStyle = 'rgba(231,246,238,.8)'; font(c, 6.4, '600', MONO);
    spaced(c, '你在这里' + (o.name ? ' · ' + o.name : ''), hx + 8, hy - 12, 0.3);
    c.fillStyle = '#E7F6EE'; font(c, 25.2, 'bold'); c.fillText('第 1 座山', 18, 279);
    var w1 = c.measureText('第 1 座山').width;
    c.save(); c.shadowColor = 'rgba(200,245,96,.5)'; c.shadowBlur = 12; c.fillStyle = LIME; c.fillText('在等你', 18 + w1, 279); c.restore();
    alpha(c, 0.6, function () { c.fillStyle = '#E7F6EE'; font(c, 9.6); c.fillText('每走完一条路线，这张星图上就多亮一颗星。', 18, 316); });
    K.foot(c, d, imgs, sinceFoot(d), { color: '#E7F6EE' });
    return;
  }
  var pr = project(d.stars, box);
  graticule(c, pr, box);
  var top = d.stars.slice().sort(function (a, b) { return b.km - a.km; });
  var hi = top[0];
  function radius(s) { return 1.6 + Math.min(s.km, 36) / 9; }
  // 连线：按第一次去的先后，只连图里的
  c.save(); c.strokeStyle = 'rgba(159,245,227,.28)'; c.lineWidth = 0.7; dash(c, [2, 3]);
  c.beginPath();
  pr.inside.forEach(function (s, i) { var x = pr.X(s.lng), y = pr.Y(s.lat); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.stroke(); c.restore();
  var labels = [];
  var labelSet = top.slice(0, d.stars.length <= 6 ? 6 : 4);
  pr.inside.forEach(function (s) {
    var x = pr.X(s.lng), y = pr.Y(s.lat), r = radius(s), big = s === hi || labelSet.indexOf(s) >= 0;
    c.globalAlpha = big ? 0.9 : 0.5;
    c.fillStyle = rad(c, x, y, r * 2.6, [[0, 'rgba(200,245,96,.7)'], [1, 'rgba(200,245,96,0)']]);
    c.beginPath(); c.arc(x, y, r * 2.6, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    c.fillStyle = s === hi ? LIME : '#EFFFF8'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    if (big) labels.push({ s: s, x: x + r + 3, y: y - 3.5 });
  });
  font(c, 6.4, '600', MONO);
  var placed = [];
  labels.forEach(function (l) {
    var t = l.s.name + ' ' + l.s.km, w = K.spacedW(c, t, 0.3);
    var x = l.x + w > 290 ? l.x - w - 2 * (radius(l.s) + 3) : l.x;
    var hit = placed.some(function (p) { return Math.abs(p.y - l.y) < 8 && x < p.x + p.w && x + w > p.x; });
    if (hit) return;
    placed.push({ x: x, y: l.y, w: w });
    c.fillStyle = l.s === hi ? LIME : 'rgba(231,246,238,.8)';
    spaced(c, t, x, l.y, 0.3);
  });
  // 图外的星：贴边画箭头
  pr.out.slice(0, 2).forEach(function (s, i) {
    var left = s.lng < pr.lng0, x = left ? 30 : 270;
    var y = Math.max(box.y + 10, Math.min(box.y + box.h - 10, pr.Y(s.lat))) + i * 12;
    c.fillStyle = rad(c, x, y, 12, [[0, 'rgba(200,245,96,.7)'], [1, 'rgba(200,245,96,0)']]); c.beginPath(); c.arc(x, y, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = LIME; c.beginPath(); c.arc(x, y, radius(s), 0, Math.PI * 2); c.fill();
    c.strokeStyle = LIME; c.lineWidth = 1;
    var dir = left ? -1 : 1;
    c.beginPath(); c.moveTo(x + dir * 6, y); c.lineTo(x + dir * 14, y); c.moveTo(x + dir * 11, y - 3); c.lineTo(x + dir * 14, y); c.lineTo(x + dir * 11, y + 3); c.stroke();
    font(c, 6.4, '600', MONO);
    spaced(c, s.name + ' ' + s.km + ' km · 在图' + (left ? '左' : '右') + '边外', left ? x + 8 : x - 8, y - 3.5, 0.3, left ? 'left' : 'right');
  });
  // 下面：大数字 + 说明
  c.save(); c.shadowColor = 'rgba(200,245,96,.45)'; c.shadowBlur = 16; c.fillStyle = LIME;
  font(c, 60, 'bold', NUM); c.fillText(String(d.stars.length), 18, 280); var kw = c.measureText(String(d.stars.length)).width; c.restore();
  c.fillStyle = '#E7F6EE'; font(c, 13.8, 'bold'); c.fillText('条路线，连成我的山野星图', 18 + kw + 9, 294);
  alpha(c, 0.75, function () { font(c, 9.9); c.fillText(d.kmInt + d.kmDec + ' km · 星越亮，那条路走得越长', 18 + kw + 9, 316); });
  K.foot(c, d, imgs, sinceFoot(d), { color: '#E7F6EE' });
}

// ================= 3 徽章陈列 =================
function badge(c, d, imgs) {
  begin(c);
  c.fillStyle = rad(c, 150, 104, 250, [[0, '#2A2F2C'], [0.55, '#141816'], [1, '#0B0D0C']]); c.fillRect(0, 0, W, H);
  // 顶光
  c.save();
  c.beginPath(); c.moveTo(130, 0); c.lineTo(170, 0); c.lineTo(222, 210); c.lineTo(78, 210); c.closePath();
  c.fillStyle = lin(c, 78, 0, 222, 0, [[0, 'rgba(255,250,225,0)'], [0.5, 'rgba(255,250,225,.10)'], [1, 'rgba(255,250,225,0)']]); c.fill();
  c.restore();
  K.head(c, d, '#EDEFEA'); K.who(c, d, imgs, 18, 33, '#EDEFEA');
  var hero = d.latest || d.next || { id: 'first', title: '第一次出发', desc: '' };
  var on = !!d.latest, s = 102, hx = 150 - s / 2, hy = 58.5;
  c.save();
  if (on) { c.shadowColor = 'rgba(217,178,90,.35)'; c.shadowBlur = 36; }
  else { c.shadowColor = 'rgba(200,245,96,.35)'; c.shadowBlur = 24; }
  var hi = img(imgs, hero.id, on);
  if (hi) c.drawImage(hi, hx, hy, s, s);
  c.restore();
  c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; font(c, 7.2, 'bold', MONO);
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 3;
  spaced(c, on ? (d.latest.date ? d.latest.date.short : '') : '未获得', 150, hy + s * 0.732 - 3, 0.9, 'center');
  c.restore();
  c.fillStyle = '#D9B25A'; font(c, 7.5, '600', MONO); spaced(c, on ? 'LATEST · 最新点亮' : 'NEXT · 下一枚', 150, 166.5, 1.6, 'center');
  c.fillStyle = '#EDEFEA'; font(c, 18.6, 'bold'); c.textAlign = 'center'; c.fillText(hero.title, 150, 178);
  alpha(c, 0.6, function () {
    font(c, 8.7);
    var t = on ? (hero.desc + (d.latest.date ? ' · ' + d.latest.date.full : '')) : (d.zero ? '走完第一条路线，这一格就会点亮' : (hero.desc || ''));
    c.fillText(K.clip1(c, t, 250), 150, 203);
  });
  c.textAlign = 'left';
  c.fillStyle = '#EDEFEA'; font(c, 10.2, 'bold'); spaced(c, '山野陈列柜', 18, 231, 1.6);
  font(c, 10.2, 'bold', NUM); c.textAlign = 'right';
  var tot = ' / ' + d.total, tw = c.measureText(tot).width;
  alpha(c, 0.55, function () { c.fillStyle = '#EDEFEA'; c.fillText(tot, 282, 231); });
  c.fillStyle = '#D9B25A'; c.fillText(String(d.lit), 282 - tw, 231); c.textAlign = 'left';
  // 陈列柜
  var sx = 18, sy = 250.5, sw = 264, sh = 92;
  fillRR(c, sx, sy, sw, sh, 9, lin(c, 0, sy, 0, sy + sh, [[0, 'rgba(255,255,255,.035)'], [1, 'rgba(255,255,255,.01)']]));
  c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(sx + 9, sy, sw - 18, 0.6);
  var cell = 36, gap = 6, ox = sx + 9, oy = sy + 7.2;
  d.medals.forEach(function (m, i) {
    var x = ox + (i % 6) * (cell + gap), y = oy + Math.floor(i / 6) * (cell + gap);
    K.medal(c, img(imgs, m.id, m.on), x, y, cell, m.next ? { glow: 'rgba(200,245,96,.95)' } : (m.on ? {} : { shadow: false }));
  });
  K.foot(c, d, imgs, d.zero ? ['第 1 座山', '在等你'] : sinceFoot(d), { color: '#EDEFEA' });
}

// ================= 4 胶片照片 =================
function unexposed(c, x, y, w, h, seed, txt) {
  c.save(); K.rr(c, x, y, w, h, 3); c.clip();
  c.fillStyle = lin(c, x, y, x + w, y + h, [[0, '#3A1C0C'], [1, '#1A0B05']]); c.fillRect(x, y, w, h);
  var lx = seed % 2 ? x + w * 0.95 : x + w * 0.05;
  c.fillStyle = rad(c, lx, y + h * 0.2, Math.max(w, h) * 0.9, [[0, 'rgba(255,122,42,.85)'], [0.35, 'rgba(210,68,28,.45)'], [1, 'rgba(210,68,28,0)']]);
  c.fillRect(x, y, w, h);
  var r = K.rng(seed);
  c.fillStyle = '#000'; for (var i = 0; i < w * h / 40; i++) { c.globalAlpha = r() * 0.25; c.fillRect(x + r() * w, y + r() * h, 0.8, 0.8); }
  c.globalAlpha = 1;
  if (txt) {
    var cx = x + w / 2, cy = y + h / 2;
    c.strokeStyle = 'rgba(255,177,92,.55)'; c.lineWidth = 1.2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx - 24, cy); c.lineTo(cx - 8, cy - 24); c.lineTo(cx + 4, cy - 8); c.lineTo(cx + 12, cy - 18); c.lineTo(cx + 28, cy + 4); c.stroke();
    c.fillStyle = 'rgba(255,177,92,.8)'; font(c, 10, '600', MONO); spaced(c, txt, cx, cy + 22, 2.6, 'center');
  }
  c.restore();
}
function photo(c, im, x, y, w, h) {
  c.save(); K.rr(c, x, y, w, h, 3); c.clip();
  K.cover(c, im, x, y, w, h);
  // 暖色 + 暗角，像冲出来的底片
  c.fillStyle = 'rgba(255,150,60,.08)'; c.fillRect(x, y, w, h);
  c.fillStyle = rad(c, x + w / 2, y + h / 2, Math.max(w, h) * 0.72, [[0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.5)']]); c.fillRect(x, y, w, h);
  c.restore();
}
function film(c, d, imgs) {
  begin(c);
  c.fillStyle = '#0E0D0B'; c.fillRect(0, 0, W, H);
  // 片孔
  [0, W - 18].forEach(function (hx) {
    for (var i = 0; i < 11; i++) { var y = 6 + (388 / 11) * (i + 0.5) - 5.4; fillRR(c, hx + 5.1, y, 7.8, 10.8, 2.1, '#2A2722'); }
  });
  c.save(); c.translate(9, 200); c.rotate(-Math.PI / 2);
  c.fillStyle = 'rgba(229,138,58,.8)'; font(c, 6.6, '600', MONO); c.textBaseline = 'middle';
  spaced(c, d.brand.en + ' 400  ▸ 12A    ▸ 13    ▸ 13A', 0, 0, 1.5, 'center'); c.restore();
  K.who(c, d, imgs, 25.5, 18, '#F1EBDD');
  var shown = d.photos.filter(function (p, i) { return imgs['p' + i]; });
  c.fillStyle = 'rgba(229,138,58,.8)'; font(c, 6.6, '600', MONO);
  spaced(c, 'ROLL 01 · ' + d.photoCount + ' EXP', 274.5, 30, 1.5, 'right');
  var fx = 25.5, fy = 57, fw = 249, fh = 186;
  fillRR(c, fx - 1.5, fy - 1.5, fw + 3, fh + 3, 4, '#050504');
  if (imgs.p0) photo(c, imgs.p0, fx, fy, fw, fh);
  else unexposed(c, fx, fy, fw, fh, 3, 'NOT YET EXPOSED');
  if (imgs.p0 && d.photos[0] && d.photos[0].at) {
    var dt = new Date(d.photos[0].at), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    c.save(); c.shadowColor = 'rgba(255,120,40,.7)'; c.shadowBlur = 4; c.fillStyle = '#FF9A3C'; font(c, 9.3, '600', MONO);
    spaced(c, "'" + String(dt.getFullYear()).slice(2) + ' ' + p2(dt.getMonth() + 1) + ' ' + p2(dt.getDate()), 267, 226.5, 0.7, 'right');
    c.restore();
  }
  // 说明 + 小样
  if (d.zero) {
    c.fillStyle = '#F1EBDD'; font(c, 19.2, 'bold'); c.fillText('第 1 座山', 25.5, 254);
    c.fillStyle = '#FFB15C'; c.fillText('在等你', 25.5, 276);
    alpha(c, 0.6, function () { c.fillStyle = '#F1EBDD'; font(c, 9); c.fillText('这卷还没曝光，第一张留给山顶。', 25.5, 302); });
  } else {
    font(c, 19.2, 'bold'); c.fillStyle = '#FFB15C'; c.fillText(String(d.walks), 25.5, 262);
    var ww = c.measureText(String(d.walks)).width;
    c.fillStyle = '#F1EBDD'; c.fillText(' 次出发', 25.5 + ww, 262);
    alpha(c, 0.6, function () {
      c.fillStyle = '#F1EBDD'; font(c, 9);
      c.fillText(d.kmInt + d.kmDec + ' km · ' + (d.photoCount ? '实拍 ' + d.photoCount + ' 张' : '还没存照片'), 25.5, 288);
    });
  }
  for (var m = 0; m < 3; m++) {
    var mx = 274.5 - 30 - (2 - m) * 34.2, my = 262;
    fillRR(c, mx - 1, my - 1, 32, 39.5, 2.5, '#050504');
    var im = imgs['p' + (m + 1)];
    if (im) photo(c, im, mx, my, 30, 37.5); else unexposed(c, mx, my, 30, 37.5, 4 + m);
  }
  var right = imgs.p0 && d.photos[0] && d.photos[0].name ? [d.photos[0].name] : sinceFoot(d);
  K.foot(c, d, imgs, right, { x0: 25.5, x1: 274.5, color: '#F1EBDD' });
}

// ================= 5 名片闪卡（卡里套卡） =================
var CARD_W = 240, CARD_H = 138;
function flashBg(c, d, imgs) {
  begin(c);
  c.fillStyle = rad(c, 150, 120, 240, [[0, '#26332C'], [0.55, '#101512'], [1, '#070908']]); c.fillRect(0, 0, W, H);
  // 顶上一束光
  c.save(); c.beginPath(); c.moveTo(150, -30); c.lineTo(250, 240); c.lineTo(50, 240); c.closePath();
  c.fillStyle = lin(c, 50, 0, 250, 0, [[0, 'rgba(220,255,200,0)'], [0.5, 'rgba(220,255,200,.09)'], [1, 'rgba(220,255,200,0)']]); c.fill(); c.restore();
  // 浮尘
  c.fillStyle = '#FFFFFF';
  for (var gx = 6; gx < W; gx += 27) for (var gy = 9; gy < 260; gy += 33) {
    var dd = Math.sqrt(Math.pow((gx - 150) / 180, 2) + Math.pow((gy - 152) / 160, 2));
    if (dd >= 1) continue;
    c.globalAlpha = 0.18 * (1 - dd); c.beginPath(); c.arc(gx, gy, 0.75, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  // 地面光
  c.save(); c.translate(150, 228); c.scale(1, 0.12);
  c.fillStyle = rad(c, 0, 0, 102, [[0, 'rgba(200,245,96,.22)'], [1, 'rgba(200,245,96,0)']]); c.beginPath(); c.arc(0, 0, 102, 0, Math.PI * 2); c.fill(); c.restore();
  K.head(c, d);
  // 卡面说明
  c.fillStyle = '#ECF3EE'; font(c, 19.2, 'bold');
  if (d.zero) {
    c.fillText('第 1 座山', 18, 249); var w0 = c.measureText('第 1 座山').width; c.fillStyle = LIME; c.fillText('在等你', 18 + w0, 249);
  } else {
    c.fillText(d.tierName, 18, 249); var w1 = c.measureText(d.tierName).width; c.fillStyle = LIME; c.fillText(' 闪卡', 18 + w1, 249);
  }
  alpha(c, 0.6, function () { c.fillStyle = '#ECF3EE'; font(c, 7.8, '600', MONO); spaced(c, d.stage + ' / 4 卡面', 282, 256, 0.8, 'right'); });
  var names = ['', '深林', '磨砂银', '钛蓝', '鎏金'];
  var fills = [null,
    [[0, '#2F5A44'], [1, '#0E1A13']], [[0, '#F4F6F5'], [0.6, '#AEB8B3'], [1, '#DCE2DF']],
    [[0, '#1B2A4E'], [0.6, '#5B6CFF'], [1, '#23305C']], [[0, '#6B4A12'], [0.45, '#F7E3A6'], [0.7, '#C9952E'], [1, '#8A5E18']]];
  var inks = ['', LIME, '#1E2A24', '#C9D2FF', '#2A1E08'];
  var cw = (264 - 18) / 4;
  for (var i = 1; i <= 4; i++) {
    var x = 18 + (i - 1) * (cw + 6), y = 282, lock = i > d.stage;
    c.save();
    if (lock) c.globalAlpha = 0.38;
    if (i === d.stage) { c.shadowColor = 'rgba(200,245,96,.5)'; c.shadowBlur = 9; }
    fillRR(c, x, y, cw, 22.2, 4.2, K.angle(c, 135, x, y, cw, 22.2, fills[i]));
    c.restore();
    if (i === d.stage) { c.strokeStyle = LIME; c.lineWidth = 1.2; K.rr(c, x - 0.6, y - 0.6, cw + 1.2, 23.4, 4.8); c.stroke(); }
    c.save(); if (lock) c.globalAlpha = 0.45;
    c.fillStyle = lock && (i === 2 || i === 4) ? '#1E2A24' : inks[i]; font(c, 7.8, 'bold'); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText((lock ? '🔒 ' : '') + names[i], x + cw / 2, y + 11.4);
    c.restore();
  }
  alpha(c, 0.7, function () {
    c.fillStyle = '#ECF3EE'; font(c, 9);
    var s = d.zero ? '走得越多，卡面越稀有：深林 → 磨砂银 → 钛蓝 → 鎏金' :
      d.kmInt + d.kmDec + ' km · ' + d.walks + ' 次出发 · ' + (d.tierNext ? '再升 ' + d.tierNext.need + ' 级解锁' + d.tierNext.name : '已是最高阶卡面');
    c.fillText(K.clip1(c, s, 264), 18, 312);
  });
  K.foot(c, d, imgs, sinceFoot(d));
}
// 卡本身：画在 (0,0)-(240,138)；导出时 flash() 平移旋转后再画一次
function flashCard(c, d, imgs) {
  begin(c);
  var key = d.tierKey, ink = K.TIER_INK[key], w = CARD_W, h = CARD_H;
  c.save(); K.rr(c, 0, 0, w, h, 13.8); c.clip();
  c.fillStyle = K.tierFill(c, key, 0, 0, w, h); c.fillRect(0, 0, w, h);
  K.topo(c, 0, 0, w, h, K.TIER_STROKE[key], 0.28);
  // 斜着一道光泽 + 细闪点（静态的，动起来的那层在 WXSS）
  c.fillStyle = lin(c, 0, 0, w, h, [[0.25, 'rgba(255,255,255,0)'], [0.47, 'rgba(255,255,255,.12)'], [0.68, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, w, h);
  var r = K.rng(5); c.fillStyle = '#FFFFFF';
  for (var i = 0; i < 70; i++) { c.globalAlpha = r() * 0.5; c.beginPath(); c.arc(r() * w, r() * h, r() * 0.5 + 0.2, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1;
  c.fillStyle = ink;
  alpha(c, 0.7, function () { font(c, 7.8, 'bold'); spaced(c, d.brand.name + ' · ' + d.brand.label, 18, 15, 1.5); });
  alpha(c, 0.55, function () {
    font(c, 6.6, 'bold', MONO);
    var t = 'NO.' + d.stage + ' ' + d.tierName, tw = K.spacedW(c, t, 1.3) + 9.6;
    c.strokeStyle = ink; c.lineWidth = 0.6; K.rr(c, w - 18 - tw, 13, tw, 13, 3); c.stroke();
    spaced(c, t, w - 18 - 4.8, 16.2, 1.3, 'right');
  });
  K.avatar(c, d, imgs, 18 + 25.5, 39 + 25.5, 25.5, K.TIER_RING[key], 2.1);
  c.fillStyle = ink; font(c, 19.8, 'bold');
  var nm = K.clip1(c, d.name, w - 81 - 60);
  c.fillText(nm, 81, 45);
  K.lvPill(c, 81 + c.measureText(nm).width + 6, 55, d.lv, d.stage, 9);
  alpha(c, 0.65, function () { c.fillStyle = ink; font(c, 9.6); K.wrap(c, d.sig, w - 81 - 18, 2).forEach(function (l, i) { c.fillText(l, 81, 72 + i * 13.5); }); });
  alpha(c, 0.6, function () { c.fillStyle = ink; font(c, 7.5, '500', MONO); spaced(c, 'SINCE ' + d.since + (d.shortId ? ' · ID ' + d.shortId : ''), 18, h - 22, 0.45); });
  if (d.worn) K.medal(c, imgs['m:' + d.worn.id], w - 12 - 39, h - 9 - 39, 39);
  else if (d.next) K.medal(c, imgs['m:' + d.next.id + '-off'], w - 12 - 39, h - 9 - 39, 39, { alpha: 0.7, shadow: false });
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 0.9; K.rr(c, 0.45, 0.45, w - 0.9, h - 0.9, 13.6); c.stroke();
}
// 导出用：底 + 卡（卡固定转 -3°，比原来小，四个角都在画面里）
function flash(c, d, imgs) {
  flashBg(c, d, imgs);
  c.save();
  c.translate(150, 63 + CARD_H / 2); c.rotate(-3 * Math.PI / 180); c.translate(-CARD_W / 2, -CARD_H / 2);
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.shadowOffsetY = 15;
  fillRR(c, 0, 0, CARD_W, CARD_H, 13.8, '#0E1A13'); c.restore();
  flashCard(c, d, imgs);
  c.restore();
}

// ================= 6 铭牌闪卡（整张海报就是一张竖版卡） =================
function tag(c, d, imgs) {
  begin(c);
  var key = d.tierKey, ink = K.TIER_INK[key], stroke = K.TIER_STROKE[key];
  if (key === 't1') c.fillStyle = rad(c, 255, 0, 380, [[0, '#33634A'], [0.45, '#17331F'], [1, '#0B1610']]);
  else if (key === 't2') c.fillStyle = K.angle(c, 140, 0, 0, W, H, [[0, '#F6F8F7'], [0.26, '#C6CFCB'], [0.46, '#EEF1EF'], [0.7, '#A9B4AF'], [1, '#DDE3E0']]);
  else c.fillStyle = K.tierFill(c, key, 0, 0, W, H);
  c.fillRect(0, 0, W, H);
  // 等高线
  c.save(); c.strokeStyle = stroke; c.globalAlpha = 0.22; c.lineWidth = 0.9;
  [0, 16, 32].forEach(function (dy) {
    c.beginPath(); c.moveTo(-10, 250 + dy); c.quadraticCurveTo(70, 205 + dy, 140, 236 + dy); c.quadraticCurveTo(210, 267 + dy, 300, 214 + dy); c.stroke();
  });
  [[46, 24], [28, 13], [12, 5]].forEach(function (e) {
    c.beginPath(); if (c.ellipse) c.ellipse(236, 96, e[0], e[1], 0, 0, Math.PI * 2); c.stroke();
  });
  c.restore();
  // 拉丝
  c.save(); c.globalAlpha = key === 't1' ? 0.05 : 0.16; c.fillStyle = 'rgba(255,255,255,.55)';
  for (var x = 0; x < W; x += 4.2) c.fillRect(x, 0, 0.9, H);
  c.restore();
  // 内框、铆钉、挂绳孔
  c.save(); c.globalAlpha = 0.22; c.strokeStyle = ink; c.lineWidth = 1.05; K.rr(c, 10.5, 10.5, W - 21, H - 21, 12); c.stroke(); c.restore();
  c.fillStyle = ink;
  [[22.5, 22.5], [W - 22.5, 22.5], [22.5, H - 22.5], [W - 22.5, H - 22.5]].forEach(function (p) {
    c.globalAlpha = 0.3; c.beginPath(); c.arc(p[0], p[1], 3, 0, Math.PI * 2); c.fill();
  });
  c.globalAlpha = 1;
  fillRR(c, 123, 18, 54, 9.6, 4.8, 'rgba(0,0,0,.35)');
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.9; K.rr(c, 122.5, 17.5, 55, 10.6, 5.3); c.stroke();
  // 顶行
  c.fillStyle = ink;
  alpha(c, 0.7, function () {
    font(c, 7.8, '600', MONO); spaced(c, d.brand.en + ' · ' + d.brand.label, 27, 39, 1.1);
    var dw = 4 * 4.5 + 3 * 2.4;
    font(c, 7.8, 'bold'); c.textAlign = 'right'; c.fillText(d.tierName, 273 - dw - 4.8, 39); c.textAlign = 'left';
    for (var i = 1; i <= 4; i++) {
      var cx = 273 - dw + (i - 1) * 6.9 + 2.25;
      c.beginPath(); c.arc(cx, 43, 1.8, 0, Math.PI * 2);
      if (i <= d.stage) c.fill(); else { c.strokeStyle = ink; c.lineWidth = 0.9; c.stroke(); }
    }
  });
  // 头像 + 佩戴勋章
  c.save(); c.shadowColor = 'rgba(0,0,0,.3)'; c.shadowBlur = 15; c.shadowOffsetY = 6;
  c.fillStyle = '#2B3A32'; c.beginPath(); c.arc(150, 108, 48, 0, Math.PI * 2); c.fill(); c.restore();
  K.avatar(c, d, imgs, 150, 108, 48, K.TIER_RING[key], 3);
  if (d.worn) K.medal(c, imgs['m:' + d.worn.id], 150 + 48 - 39 + 12, 60 + 96 - 39 + 6, 39);
  // 名字、等级、签名
  c.fillStyle = ink; c.textAlign = 'center';
  var nz = K.fit(c, d.name, 27, 16, 'bold', null, 240);
  spaced(c, K.clip1(c, d.name, 240), 150, 171 + (27 - nz) / 2, 1, 'center');
  font(c, 9.6, 'bold', NUM);
  var lt = 'Lv.' + d.lv, lw = c.measureText(lt).width + 12;
  font(c, 8.4, '600', MONO);
  var st = 'SINCE ' + d.since, sw = K.spacedW(c, st, 0.7);
  var gx = 150 - (lw + 6 + sw) / 2;
  K.lvPill(c, gx, 213.5, d.lv, d.stage, 9.6);
  alpha(c, 0.85, function () { c.fillStyle = ink; font(c, 8.4, '600', MONO); spaced(c, st, gx + lw + 6, 209.5, 0.7); });
  alpha(c, 0.85, function () { c.fillStyle = ink; font(c, 11.4, 'bold'); c.textAlign = 'center'; c.fillText(K.clip1(c, '「 ' + d.sig + ' 」', 228), 150, 231); });
  c.textAlign = 'left';
  // 撕线
  c.save(); c.globalAlpha = 0.3; c.strokeStyle = ink; c.lineWidth = 1.05; dash(c, [3, 3]);
  c.beginPath(); c.moveTo(10.5, 261); c.lineTo(289.5, 261); c.stroke(); c.restore();
  if (d.zero) {
    c.fillStyle = ink; font(c, 19.2, 'bold'); c.fillText('第 1 座山', 27, 273);
    var zw = c.measureText('第 1 座山').width; c.fillStyle = key === 't2' || key === 't4' ? '#0FB862' : LIME; c.fillText('在等你', 27 + zw, 273);
    alpha(c, 0.65, function () { c.fillStyle = ink; font(c, 8.4); c.fillText('走起来，卡面会从深林升到磨砂银、钛蓝、鎏金', 27, 299); });
  } else {
    var cols = [[d.kmInt + d.kmDec, 'km', '累计里程'], [String(d.walks), '次', '出发'], [String(d.routes), '条', '走过路线']];
    var colW = 258 / 3;
    cols.forEach(function (s, i) {
      var cx = 21 + colW * i + colW / 2;
      if (i) { c.save(); c.globalAlpha = 0.18; c.fillStyle = ink; c.fillRect(21 + colW * i, 274.5, 0.6, 34); c.restore(); }
      numUnit(c, s[0], s[1], cx, 274.5, 24.6, 9, ink, 'center');
      alpha(c, 0.55, function () { c.fillStyle = ink; font(c, 7.8); c.textAlign = 'center'; spaced(c, s[2], cx, 303, 0.9, 'center'); c.textAlign = 'left'; });
    });
  }
  // 底
  var fy = H - 24 - 25.2;
  K.logo(c, imgs, 27, fy, 25.2, false);
  c.fillStyle = ink; font(c, 10.2, 'bold'); c.fillText(d.brand.name, 27 + 25.2 + 7.2, fy + 3);
  alpha(c, 0.6, function () { font(c, 7.5); c.fillText(d.brand.tagline, 27 + 25.2 + 7.2, fy + 16); });
  if (d.shortId) alpha(c, 0.55, function () { font(c, 7.5, '600', MONO); spaced(c, 'NO.' + d.shortId, 273, fy + 9, 0.75, 'right'); });
  // 一道静态的镭射（动的那层在 WXSS）
  c.save(); c.globalAlpha = key === 't1' ? 0.1 : 0.16;
  c.fillStyle = K.angle(c, 120, 0, 0, W, H, [[0.3, 'rgba(255,106,213,0)'], [0.4, 'rgba(255,106,213,.6)'], [0.47, 'rgba(143,184,255,.6)'], [0.54, 'rgba(148,240,255,.55)'], [0.6, 'rgba(168,255,200,.5)'], [0.66, 'rgba(255,243,168,.5)'], [0.74, 'rgba(255,106,213,0)']]);
  c.fillRect(0, 0, W, H); c.restore();
}

// ================= 7 山野通行证 =================
var NOTCH = '#0E1411';
function barcode(c, x, y, w, h, seed) {
  var r = K.rng(seed), p = 0, sc = w / 200;
  c.fillStyle = '#16231B';
  while (p < 200) { var bw = r() < 0.5 ? 1 : (r() < 0.6 ? 2 : 3); if (r() > 0.35) c.fillRect(x + p * sc, y, bw * sc, h); p += bw + (r() < 0.5 ? 1 : 2); }
}
function mountain(c, x, y, s, color, lw) {
  c.save(); c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x + s * 3 / 24, y + s * 18 / 24); c.lineTo(x + s * 9 / 24, y + s * 7 / 24); c.lineTo(x + s * 13 / 24, y + s * 14 / 24);
  c.lineTo(x + s * 15.5 / 24, y + s * 10 / 24); c.lineTo(x + s * 21 / 24, y + s * 18 / 24); c.stroke(); c.restore();
}
function pass(c, d, imgs) {
  begin(c);
  var ink = '#16231B';
  c.fillStyle = '#EEEBE2'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#15301F'; c.fillRect(0, 0, W, 42);
  fillRR(c, 129, 6.6, 42, 7.2, 3.6, '#0A140E');
  mountain(c, 18, 14, 13.8, LIME, 1.5);
  c.fillStyle = '#ECF3EE'; font(c, 9.6, 'bold'); spaced(c, 'MOUNTAIN PASS · 山野通行证', 36.6, 16.5, 0.55);
  if (d.shortId) { c.fillStyle = LIME; font(c, 9, '600', MONO); spaced(c, 'NO.' + d.shortId, 282, 17, 0.5, 'right'); }
  // 出发地 → 最近一次
  var from = (d.origin && d.origin.name) || '出发地', to = d.zero || !d.last ? '？' : d.last.name;
  var fz = K.fit(c, from, 25.8, 15, 'bold', null, 96);
  c.fillStyle = ink; c.fillText(from, 18, 57 + (25.8 - fz) * 0.8);
  var fw = c.measureText(from).width;
  var tz = K.fit(c, to, 25.8, 15, 'bold', null, 120);
  c.fillStyle = d.zero || !d.last ? '#E2572B' : ink; c.textAlign = 'right'; c.fillText(to, 282, 57 + (25.8 - tz) * 0.8);
  var tw = c.measureText(to).width; c.textAlign = 'left';
  alpha(c, 0.55, function () {
    c.fillStyle = ink; font(c, 7.2, '500', MONO);
    spaced(c, '出发地', 18, 87.5, 0.6);
    spaced(c, d.zero || !d.last ? '第 1 座山' : '最近一次' + (d.last.date ? ' · ' + d.last.date.short : ''), 282, 87.5, 0.6, 'right');
  });
  var m0 = 18 + fw + 9, m1 = 282 - tw - 9;
  if (m1 - m0 > 24) {
    c.save(); c.strokeStyle = 'rgba(22,35,27,.4)'; c.lineWidth = 0.9; dash(c, [2.4, 2.4]);
    c.beginPath(); c.moveTo(m0, 70); c.lineTo(m1, 70); c.stroke(); c.restore();
    var mx = (m0 + m1) / 2;
    c.fillStyle = '#EEEBE2'; c.fillRect(mx - 6, 64, 12, 10);
    c.fillStyle = ink; c.globalAlpha = 0.7; font(c, 7.8); c.textAlign = 'center'; c.fillText('▲', mx, 64.5);
    font(c, 6.6, '600', MONO); spaced(c, d.zero ? 'GATE 01' : 'NO.' + d.walks + ' TRAIL', mx, 76, 0.66, 'center');
    c.globalAlpha = 1; c.textAlign = 'left';
  }
  c.fillStyle = 'rgba(22,35,27,.14)'; c.fillRect(18, 108, 264, 0.6);
  // 旅客
  K.avatar(c, d, imgs, 18 + 19.5, 123 + 19.5, 19.5, '#15301F', 1.8, '#15301F');
  alpha(c, 0.5, function () { c.fillStyle = ink; font(c, 6.9, '600', MONO); spaced(c, 'PASSENGER', 66, 125, 1); });
  c.fillStyle = ink; font(c, 16.8, 'bold'); var nm = K.clip1(c, d.name, 110); c.fillText(nm, 66, 135);
  K.lvPill(c, 66 + c.measureText(nm).width + 4.8, 144, d.lv, d.stage, 8.4, '#DCD8CC');
  alpha(c, 0.7, function () { c.fillStyle = ink; font(c, 9); c.fillText(K.clip1(c, '“' + d.sig + '”', 150), 66, 156.5); });
  // 印章
  c.save(); c.translate(282 - 31.5, 114 + 31.5); c.rotate(-14 * Math.PI / 180); c.globalAlpha = 0.88;
  c.strokeStyle = '#E2572B'; c.lineWidth = 1.5; dash(c, [3, 2]); c.beginPath(); c.arc(0, 0, 30.75, 0, Math.PI * 2); c.stroke();
  dash(c, []); c.lineWidth = 0.9; c.globalAlpha = 0.62; c.beginPath(); c.arc(0, 0, 26.6, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = 0.88; c.fillStyle = '#E2572B'; c.textAlign = 'center';
  if (d.zero || !d.last) {
    font(c, 10.2, 'bold'); c.fillText(d.brand.stamp, 0, -9);
    font(c, 6.6, '600', MONO); c.fillText(d.since || '', 0, 5);
  } else {
    font(c, 10.2, 'bold'); c.fillText('已走完', 0, -14);
    font(c, 6.6, '600', MONO);
    if (d.last.alt) c.fillText('海拔 ' + d.last.altText + ' M', 0, 0);
    if (d.last.date) c.fillText(d.last.date.short, 0, d.last.alt ? 9 : 0);
  }
  c.restore();
  // 数据
  fillRR(c, 18, 186, 264, 51, 7.2, '#E3DFD3');
  if (d.zero) {
    alpha(c, 0.5, function () { c.fillStyle = ink; font(c, 6.6, '600', MONO); spaced(c, 'BOARDING STATUS', 30, 197, 1.3); });
    c.fillStyle = ink; font(c, 15, 'bold'); c.fillText('待启程 · 首峰未解锁', 30, 209);
    font(c, 9, 'bold', MONO); var gw = K.spacedW(c, 'GATE 01', 0.7) + 15.6;
    fillRR(c, 270 - gw, 202, gw, 17, 4.2, '#15301F'); c.fillStyle = LIME; spaced(c, 'GATE 01', 270 - 7.8, 206, 0.7, 'right');
  } else {
    [['DISTANCE', d.kmInt + d.kmDec, 'km'], ['ASCENT', d.upText, 'm'], ['TRIPS', String(d.walks), '次']].forEach(function (s, i) {
      var x = 18 + i * 88 + 9;
      if (i) { c.fillStyle = 'rgba(22,35,27,.12)'; c.fillRect(18 + i * 88, 195, 0.6, 33); }
      alpha(c, 0.5, function () { c.fillStyle = ink; font(c, 6.6, '600', MONO); spaced(c, s[0], x, 195, 0.8); });
      numUnit(c, s[1], s[2], x, 207, 21, 9, ink);
    });
  }
  // 撕口
  c.save(); c.strokeStyle = 'rgba(22,35,27,.3)'; c.lineWidth = 1.2; dash(c, [3.6, 3]);
  c.beginPath(); c.moveTo(12, 258); c.lineTo(288, 258); c.stroke(); c.restore();
  c.fillStyle = NOTCH; c.beginPath(); c.arc(0, 258, 10.2, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(300, 258, 10.2, 0, Math.PI * 2); c.fill();
  // 存根
  alpha(c, 0.65, function () {
    c.fillStyle = ink; font(c, 6.9, '600', MONO);
    spaced(c, d.originText || d.brand.en, 18, 273, 0.4);
    spaced(c, 'SINCE ' + d.since, 282 - 51 - 9, 273, 0.4, 'right');
  });
  barcode(c, 18, 285, 282 - 51 - 9 - 18, 33, d.zero ? 5 : (Number(d.shortId) || 9));
  fillRR(c, 231, 273, 51, 45, 6, '#FFFFFF');
  c.strokeStyle = 'rgba(22,35,27,.1)'; c.lineWidth = 0.6; K.rr(c, 231, 273, 51, 45, 6); c.stroke();
  if (imgs.logo) c.drawImage(imgs.logo, 231 + 10.5, 273 + 7.5, 30, 30);
  else K.logo(c, imgs, 231 + 10.5, 273 + 7.5, 30, false);
  c.fillStyle = ink; font(c, 8.1, 'bold'); c.textBaseline = 'alphabetic'; c.fillText(d.brand.name + ' · ' + d.brand.tagline, 18, 386);
  alpha(c, 0.5, function () { font(c, 6.9, '600', MONO); spaced(c, 'KEEP STUB', 282, 386, 1.6, 'right'); });
  c.textBaseline = 'top';
}

// ================= 8 测绘手账 =================
function hatch(c, path, x0, y0, x1, y1) {
  c.save(); path(); c.clip();
  c.strokeStyle = 'rgba(30,122,76,.35)'; c.lineWidth = 0.9;
  for (var x = x0 - (y1 - y0); x < x1; x += 4) { c.beginPath(); c.moveTo(x, y1); c.lineTo(x + (y1 - y0), y0); c.stroke(); }
  c.restore();
}
function journal(c, d, imgs) {
  begin(c);
  var ink = '#1A2620', green = '#1E7A4C', red = '#C8452E';
  c.fillStyle = '#F2EEE4'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(30,110,70,.09)';
  for (var g = 9; g < W; g += 18) c.fillRect(g, 0, 0.6, H);
  for (g = 9; g < H; g += 18) c.fillRect(0, g, W, 0.6);
  c.strokeStyle = 'rgba(26,38,32,.18)'; c.lineWidth = 0.6; K.rr(c, 9, 9, W - 18, H - 18, 6); c.stroke();
  c.fillStyle = green; font(c, 7.8, '600', MONO); spaced(c, 'FIELD ARCHIVE // SINCE ' + d.since, 21, 21, 1.1);
  // 印章：名字
  c.save(); c.translate(279 - 28.5, 18 + 28.5); c.rotate(6 * Math.PI / 180); c.globalAlpha = 0.9;
  c.strokeStyle = red; c.lineWidth = 1.8; K.rr(c, -27.6, -27.6, 55.2, 55.2, 4.8); c.stroke();
  c.fillStyle = red; c.textAlign = 'center';
  var sealName = d.zero ? '待启程' : String(d.name).slice(0, 4);
  K.fit(c, sealName, 10.8, 7, 'bold', null, 46); c.fillText(sealName, 0, -9);
  font(c, 6.6, 'bold', MONO); c.fillText('LV.' + d.lv + (d.shortId ? ' #' + String(d.shortId).slice(-4) : ''), 0, 5);
  c.restore();
  // 人
  K.avatar(c, d, imgs, 21 + 19.5, 39 + 19.5, 19.5, ink, 1.5, ink);
  c.fillStyle = ink; font(c, 19.8, 'bold'); c.fillText(K.clip1(c, d.name, 150), 69, 41);
  alpha(c, 0.6, function () { font(c, 8.4); c.fillText('山野档案 · ' + d.tierName + '阶', 69, 66); });
  // 数字
  if (d.zero) {
    c.fillStyle = ink; font(c, 30, 'bold'); c.fillText('第 1 座山', 21, 96);
    c.fillStyle = green; c.fillText('在等你', 21, 130);
  } else {
    c.save(); font(c, 66, 'bold', NUM); var t = d.kmInt + d.kmDec, nw = c.measureText(t).width, sx = Math.min(0.86, 150 / nw);
    c.translate(21, 98); c.scale(sx, 1); c.fillStyle = ink; c.fillText(t, 0, 0); c.restore();
    var kx = 21 + nw * sx + 5;
    c.fillStyle = green; font(c, 12, 'bold', NUM); c.fillText('KM', kx, 134);
    alpha(c, 0.6, function () { c.fillStyle = ink; font(c, 8.1); c.fillText('累计徒步里程', 21, 155); });
    [[String(d.walks), '足迹'], [String(d.routes), '路线']].forEach(function (s, i) {
      var x = 279 - (1 - i) * 42 - 27;
      c.fillStyle = ink; font(c, 22.2, 'bold', NUM); c.fillText(s[0], x, 105);
      alpha(c, 0.6, function () { font(c, 7.8); c.fillText(s[1], x, 131); });
    });
  }
  // 标本框
  var bx = 21, by = 171, bw = 258, bh = 126;
  fillRR(c, bx, by, bw, bh, 6, 'rgba(232,226,212,.75)');
  c.strokeStyle = 'rgba(26,38,32,.18)'; c.lineWidth = 0.6; K.rr(c, bx, by, bw, bh, 6); c.stroke();
  c.save(); c.translate(bx, by);
  var L = d.longest;
  c.fillStyle = '#6B5A3A'; font(c, 7, '600', MONO);
  var title = 'SPECIMEN 01 // ';
  if (d.zero || !L) title += d.zero ? '待测绘' : '待测绘 · 开轨迹走一次';
  else title += (L.alt ? '最长一条 · ' : '最长一条轨迹 · ') + (L.name || '未命名');
  spaced(c, K.clip1(c, title, 236), 10, 8, 0.7);
  c.fillStyle = 'rgba(26,38,32,.3)'; c.fillRect(14, 110, 238, 0.6);
  if (L && L.alt && !d.zero) {
    var A = L.alt, n = A.list.length, span = Math.max(A.hi - A.lo, 1);
    var pts = A.list.map(function (a, i) { return [14 + 238 * i / (n - 1), 100 - (a - A.lo) / span * 70]; });
    var line = function () { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]); };
    hatch(c, function () { line(); c.lineTo(252, 110); c.lineTo(14, 110); c.closePath(); }, 14, 20, 252, 110);
    line(); c.strokeStyle = green; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke();
    var tp = pts[A.top];
    c.fillStyle = red; c.beginPath(); c.arc(tp[0], tp[1], 2.6, 0, Math.PI * 2); c.fill();
    font(c, 6.5, '600', MONO);
    var lbl = A.hiText + ' M', right = tp[0] > 200;
    c.textAlign = right ? 'right' : 'left'; c.fillText(lbl, tp[0] + (right ? -6 : 6), tp[1] - 9);
    c.save(); c.translate(tp[0] + (right ? -40 : 30), tp[1] + 6); c.rotate(-6 * Math.PI / 180);
    font(c, 14, 'normal', K.HAND); c.textAlign = right ? 'right' : 'left'; c.fillText('这段最高', 0, 0); c.restore();
    c.textAlign = 'left';
    alpha(c, 0.55, function () {
      c.fillStyle = ink; font(c, 6.5, '600', MONO); c.fillText('0 KM', 14, 114);
      c.textAlign = 'right'; c.fillText(L.km + ' KM' + (L.up ? ' · ↑' + L.up + ' M' : ''), 252, 114); c.textAlign = 'left';
    });
  } else if (L && L.shape && !d.zero) {
    var sw = 220, sh = 80, ox = 133, oy = 62;
    var p = L.shape.map(function (q) { var s = Math.min(sw, sh / Math.max(q[3], 0.01)); return [ox + (q[0] - q[2] / 2) * s, oy + (q[1] - q[3] / 2) * s]; });
    K.smooth(c, p); c.strokeStyle = green; c.lineWidth = 1.6; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    c.fillStyle = red; c.beginPath(); c.arc(p[0][0], p[0][1], 2.6, 0, Math.PI * 2); c.fill();
    alpha(c, 0.55, function () { c.fillStyle = ink; font(c, 6.5, '600', MONO); c.textAlign = 'right'; c.fillText(L.km + ' KM', 252, 114); c.textAlign = 'left'; });
  } else {
    c.save(); c.strokeStyle = green; c.globalAlpha = 0.7; c.lineWidth = 1.2; dash(c, [2, 4]);
    c.beginPath(); c.moveTo(14, 100); c.quadraticCurveTo(60, 96, 90, 78); c.quadraticCurveTo(120, 60, 150, 44); c.quadraticCurveTo(200, 18, 252, 92); c.stroke(); c.restore();
    c.strokeStyle = red; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(64, 84); c.lineTo(74, 94); c.moveTo(74, 84); c.lineTo(64, 94); c.stroke();
    c.save(); c.translate(84, 66); c.rotate(-6 * Math.PI / 180); c.fillStyle = red; font(c, 15, 'normal', K.HAND);
    c.fillText(d.zero ? '你的第一个点' : '开着轨迹记录走一次', 0, 0); c.restore();
  }
  c.restore();
  var pk = d.peak && d.peak.geo ? { lat: d.peak.geo[0], lng: d.peak.geo[1] } : d.origin;
  var coord = pk ? [Math.abs(pk.lat).toFixed(2) + '°' + (pk.lat >= 0 ? 'N' : 'S'), Math.abs(pk.lng).toFixed(2) + '°' + (pk.lng >= 0 ? 'E' : 'W')] : sinceFoot(d);
  K.foot(c, d, imgs, coord, { color: ink, line: 'rgba(26,38,32,.14)', dark: true });
}

module.exports = {
  ridge: ridge, star: starmap, badge: badge, film: film, flash: flash, flashBg: flashBg, flashCard: flashCard,
  tag: tag, pass: pass, journal: journal, CARD_W: CARD_W, CARD_H: CARD_H, NOTCH: NOTCH, project: project
};

},
"./data.js": function (module, exports, require) {
// 山野名片分享图的数据整理。
// 纯函数：调用方把用户资料、足迹、成就、轨迹、出发地读好传进来，这里只做整理，不读任何存储，方便测。
// 原则（不编数据）：每个字段都来自用户自己的记录；没有的就是空，画图时换成「第 1 座山在等你」或「还没曝光」那一版。
//   · 最高海拔 = 走过的路线里 route.alt 最大的那条（路线库的最高海拔字段），不是瞎写的山名
//   · 星图 = 走过的路线按 route.geo 真实经纬度摆位置，按第一次去的先后连线，星的大小 = 这条路线累计走过的 km
//   · 海拔剖面 = 本机最长一条 GPS 轨迹的真实海拔点（[lat, lng, alt, t]）；没有海拔就画轨迹形状；都没有就留空位
//   · 胶片 = 用户自己存的照片（足迹记录 photos + 轨迹沿途照片），一张都没有就是「还没曝光」
var STYLES = [
  { k: 'flash', n: '名片闪卡' },
  { k: 'tag', n: '铭牌闪卡' },
  { k: 'ridge', n: '山脊大字' },
  { k: 'star', n: '山野星图' },
  { k: 'badge', n: '徽章陈列' },
  { k: 'film', n: '胶片照片' },
  { k: 'pass', n: '山野通行证' },
  { k: 'journal', n: '测绘手账' }
];
// 品牌文字默认值（占位）。用的时候在 build({ brand: {...} }) 里换成你自己的
var BRAND = { name: 'Trailcard', en: 'TRAILCARD', label: '山野名片', tagline: '开源徒步名片', stamp: '准予入山' };
// 勋章图地址：默认返回空（画的时候自动跳过）。传 build({ medalSrc: function (id, on) { return url; } }) 换成你自己的图
function noMedal() { return ''; }
var TIER_NAMES = ['', '深林', '磨砂银', '钛蓝', '鎏金'];

function pad(n) { return (n < 10 ? '0' : '') + n; }
function thousands(n) {
  var s = String(Math.round(Number(n) || 0)), out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return s + out;
}
// 186.4 → { int: '186', dec: '.4' }；1234.5 → { int: '1,234', dec: '' }（四位数以上不带小数，大字放不下）
function splitKm(km) {
  var v = Math.round((Number(km) || 0) * 10) / 10;
  var i = Math.floor(v), d = Math.round((v - i) * 10);
  if (i >= 1000) return { int: thousands(i), dec: '' };
  return { int: String(i), dec: d ? '.' + d : '' };
}
function dateParts(ts) {
  var d = new Date(Number(ts) || 0);
  if (!ts || isNaN(d.getTime())) return null;
  var y = d.getFullYear(), m = pad(d.getMonth() + 1), dd = pad(d.getDate());
  return { full: y + '.' + m + '.' + dd, short: String(y).slice(2) + '.' + m + '.' + dd, film: "'" + String(y).slice(2) + ' ' + m + ' ' + dd };
}
function geoOk(g) { return g && g.length >= 2 && isFinite(Number(g[0])) && isFinite(Number(g[1])) && (Number(g[0]) || Number(g[1])); }
function coordText(lat, lng) {
  return Math.abs(lat).toFixed(2) + '°' + (lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(lng).toFixed(2) + '°' + (lng >= 0 ? 'E' : 'W');
}
function mainName(rec) {
  return String((rec && (rec.main || (rec.route && rec.route.name))) || '').split(' · ')[0].trim();
}

// 星图：每条走过的路线一颗星，按第一次去的时间排（records 是新的在前）
function stars(records) {
  var by = {}, order = [];
  (records || []).slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).forEach(function (x) {
    var r = x && x.route;
    if (!r || !geoOk(r.geo)) return;
    if (!by[x.id]) { by[x.id] = { id: x.id, name: mainName(x), lat: Number(r.geo[0]), lng: Number(r.geo[1]), km: 0, n: 0 }; order.push(by[x.id]); }
    by[x.id].km += Number(x.km) || 0;
    by[x.id].n++;
  });
  order.forEach(function (s) { s.km = Math.round(s.km * 10) / 10; });
  return order;
}

// 走过的路线里最高的那条（路线库 alt = 最高海拔）
function peak(records) {
  var best = null;
  (records || []).forEach(function (x) {
    var alt = Number(x && x.route && x.route.alt) || 0;
    if (alt > 0 && (!best || alt > best.alt)) best = { name: mainName(x), alt: alt, altText: thousands(alt), geo: x.route.geo };
  });
  return best;
}

// 照片：足迹记录的 photos（路径字符串）+ 轨迹沿途照片（{ path }），新的在前，最多 4 张
function photos(records, tracks) {
  var list = [];
  (records || []).forEach(function (x) {
    (x.photos || []).forEach(function (p) { if (p && typeof p === 'string') list.push({ path: p, at: x.at, name: mainName(x) }); });
  });
  (tracks || []).forEach(function (t) {
    (t.photos || []).forEach(function (p) { if (p && p.path) list.push({ path: p.path, at: (t.startAt || 0) + (Number(p.t) || 0), name: t.name || '' }); });
  });
  var seen = {};
  list = list.filter(function (p) { if (seen[p.path]) return false; seen[p.path] = 1; return true; });
  list.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  return { list: list.slice(0, 4), count: list.length };
}

// 最长一条轨迹 → 海拔剖面（按累计距离取 60 个点）或者形状
function profile(track) {
  var pts = (track && track.points) || [];
  if (pts.length < 2) return null;
  function dist(a, b) {
    var dLat = (b[0] - a[0]) * Math.PI / 180, dLng = (b[1] - a[1]) * Math.PI / 180;
    var h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.pow(Math.sin(dLng / 2), 2);
    return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  var acc = [0], i, lo = Infinity, hi = -Infinity, valid = 0, alts = [];
  for (i = 0; i < pts.length; i++) {
    if (i > 0) acc.push(acc[i - 1] + dist(pts[i - 1], pts[i]));
    var a = Number(pts[i][2]) || 0;
    alts.push(a);
    if (a > 0) {
      valid++;
      if (a < lo) lo = a;
      if (a > hi) hi = a;
    }
  }
  var total = acc[acc.length - 1];
  var out = { name: String(track.name || '').trim(), km: Number(track.km) || Math.round(total * 10) / 10, up: Number(track.up) || 0,
    dur: track.durText || '', alt: null, shape: null };
  if (valid >= 2 && valid * 2 >= pts.length && hi - lo >= 20 && total > 0) {
    var N = 60, prof = [], j = 0, top = 0;
    for (i = 0; i <= N; i++) {
      var at = total * i / N;
      while (j < acc.length - 2 && acc[j + 1] < at) j++;
      var span = acc[j + 1] - acc[j], t = span > 0 ? (at - acc[j]) / span : 0;
      var av = alts[j] + (alts[j + 1] - alts[j]) * Math.max(0, Math.min(1, t));
      prof.push(Math.round(av));
      if (av > prof[top]) top = i;
    }
    out.alt = { list: prof, lo: lo, hi: hi, hiText: thousands(hi), top: top };
  }
  // 形状：降采样到 80 个点，经度按纬度余弦压一下，归一到 0~1
  var step = Math.max(1, Math.floor(pts.length / 80)), sh = [];
  var lat0 = pts[0][0] * Math.PI / 180;
  for (i = 0; i < pts.length; i += step) sh.push([pts[i][1] * Math.cos(lat0), -pts[i][0]]);
  sh.push([pts[pts.length - 1][1] * Math.cos(lat0), -pts[pts.length - 1][0]]);
  var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (i = 0; i < sh.length; i++) {
    if (sh[i][0] < x0) x0 = sh[i][0];
    if (sh[i][0] > x1) x1 = sh[i][0];
    if (sh[i][1] < y0) y0 = sh[i][1];
    if (sh[i][1] > y1) y1 = sh[i][1];
  }
  var s = Math.max(x1 - x0, y1 - y0);
  if (s > 0) out.shape = sh.map(function (p) { return [(p[0] - x0) / s, (p[1] - y0) / s, (x1 - x0) / s, (y1 - y0) / s]; });
  return out;
}

// src：{ card, records, verified, stats, items, summary, wornId, tracks, longest, origin: { name, g }, stages, brand, medalSrc }
function build(src) {
  var FLAT_SRC = typeof src.medalSrc === 'function' ? src.medalSrc : noMedal;
  var brand = {}, sb = src.brand || {};
  Object.keys(BRAND).forEach(function (k) { brand[k] = BRAND[k]; });
  Object.keys(sb).forEach(function (k) { if (sb[k]) brand[k] = sb[k]; });   // 可选 logo / logoNight：品牌标图片地址
  var card = src.card || {}, records = src.records || [], verified = src.verified || [], st = src.stats || {};
  var items = src.items || [], sum = src.summary || {};
  var stage = Math.max(1, Math.min(4, Number(card.stage) || 1));
  var kmS = splitKm(st.km);
  var medals = items.map(function (x) { return { id: x.id, on: !!x.unlocked, title: x.title, img: FLAT_SRC(x.id, !!x.unlocked) }; });
  var lit = medals.filter(function (m) { return m.on; }).length;
  var nextId = sum.next ? sum.next.id : '';
  medals.forEach(function (m) { m.next = !m.on && m.id === nextId; });
  var unlocked = items.filter(function (x) { return x.unlocked; }).sort(function (a, b) { return (b.unlockedAt || 0) - (a.unlockedAt || 0); });
  var latest = unlocked[0] ? { id: unlocked[0].id, title: unlocked[0].title, desc: unlocked[0].desc, date: dateParts(unlocked[0].unlockedAt), img: FLAT_SRC(unlocked[0].id, true) } : null;
  var wornItem = items.filter(function (x) { return x.unlocked && x.id === src.wornId; })[0] || unlocked[0] || null;
  var next = sum.next ? { id: sum.next.id, title: sum.next.title, desc: sum.next.desc } : null;
  var last = records[0] || null;
  var origin = src.origin || {};
  var og = geoOk(origin.g) ? { name: origin.name || '', lat: Number(origin.g[0]), lng: Number(origin.g[1]) } : null;
  var ph = photos(records, src.tracks);
  var stages = src.stages || [];
  var nextStage = stages[stage] || null;   // STAGES 下标 = 阶段号 - 1，下一阶就是 stages[stage]
  var lv = Number(card.lv) || 1;
  return {
    brand: brand,
    zero: !records.length && !(src.tracks && src.tracks.length),
    name: card.nickname || '山野行者', initial: card.initial || '山', avatar: card.avatar || '',
    bio: String(card.bio || '').trim(), sig: String(card.bio || '').trim() || '走在山野里。',
    lv: lv, stage: stage, tierKey: 't' + stage, tierName: TIER_NAMES[stage],
    tierNext: nextStage ? { name: TIER_NAMES[stage + 1], need: Math.max(1, nextStage.from - lv) } : null,
    since: card.since || '', shortId: card.shortId || '',
    km: Number(st.km) || 0, kmInt: kmS.int, kmDec: kmS.dec, up: Number(st.up) || 0, upText: thousands(st.up),
    walks: records.length, routes: Number(st.routeCount) || 0, provs: (st.provinces || []).length,
    medals: medals, lit: lit, total: medals.length || 12,
    worn: wornItem ? { id: wornItem.id, img: FLAT_SRC(wornItem.id, true) } : null,
    latest: latest, next: next ? Object.assign(next, { img: FLAT_SRC(next.id, false) }) : null,
    peak: peak(verified),
    last: last ? { name: mainName(last), date: dateParts(last.at), alt: Number(last.route && last.route.alt) || 0, altText: thousands(last.route && last.route.alt) } : null,
    origin: og, originText: og ? coordText(og.lat, og.lng) : '',
    stars: stars(verified),
    photos: ph.list, photoCount: ph.count,
    longest: profile(src.longest),
    trackCount: (src.tracks || []).length
  };
}

module.exports = { STYLES: STYLES, BRAND: BRAND, build: build, splitKm: splitKm, thousands: thousands, stars: stars, peak: peak, photos: photos, profile: profile, coordText: coordText, };

},
"./index.js": function (module, exports, require) {
// 入口：平台无关。只依赖标准 Canvas 2D 接口，浏览器 / 微信小程序 Canvas 2D / node-canvas 都能画。
// 用法：
//   var TC = require('trailcard');
//   var d = TC.build({ card: {...}, records: [...], ... });          // 整理数据（见 README）
//   var src = TC.sources(d);                                        // 这张图要加载哪些图片：{ key: url }
//   ... 按你的平台把图加载成 imgs = { key: Image }（加载失败的不放，画的时候自动跳过）
//   var sz = TC.size('flash'); canvas.width = sz.w * scale; ...
//   TC.draw(ctx, 'flash', d, imgs, scale);
var K = require('./kit.js');
var P = require('./posters.js');
var D = require('./data.js');

var SCALE = 3.6;   // 300×400 逻辑坐标 × 3.6 = 1080×1440

// 这份数据要用到的图：key → 地址。key 约定：avatar / logo / logoNight / 'm:<勋章id>'（亮）/ 'm:<id>-off'（灰）/ p0~p3（照片）
function sources(d) {
  var out = {};
  function put(k, v) { if (v) out[k] = v; }
  put('avatar', d.avatar);
  put('logo', d.brand && d.brand.logo);
  put('logoNight', d.brand && d.brand.logoNight);
  (d.medals || []).forEach(function (m) { put('m:' + m.id + (m.on ? '' : '-off'), m.img); });
  if (d.worn) put('m:' + d.worn.id, d.worn.img);
  if (d.next) put('m:' + d.next.id + '-off', d.next.img);
  if (d.latest) put('m:' + d.latest.id, d.latest.img);
  (d.photos || []).forEach(function (ph, i) { put('p' + i, ph.path); });
  return out;
}

// 逻辑尺寸：flashCard 是名片闪卡里单独那张小卡（做视差动效用），其余都是 300×400
function size(style) {
  return style === 'flashCard' ? { w: P.CARD_W, h: P.CARD_H } : { w: K.W, h: K.H };
}

// 在 ctx 上画一张。canvas 的像素尺寸由调用方按 size(style) × scale 设好
function draw(ctx, style, d, imgs, scale) {
  var fn = P[style];
  if (!fn) throw new Error('unknown style: ' + style);
  scale = scale || SCALE;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  var sz = size(style);
  ctx.clearRect(0, 0, sz.w * scale, sz.h * scale);
  ctx.scale(scale, scale);
  fn(ctx, d, imgs || {});
}

module.exports = {
  STYLES: D.STYLES, BRAND: D.BRAND, build: D.build, sources: sources, size: size, draw: draw, SCALE: SCALE,
  // 也导出底层，想自己加样式时用
  kit: K, posters: P, data: D
};

}
};
var cache = {};
function req(n) { if (cache[n]) return cache[n].exports; var m = cache[n] = { exports: {} }; defs[n](m, m.exports, req); return m.exports; }
var api = req("./index.js");
if (typeof module === "object" && module.exports) module.exports = api; else root.Trailcard = api;
})(this);
