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
