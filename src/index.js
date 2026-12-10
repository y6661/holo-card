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
