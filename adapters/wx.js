// 微信小程序适配（Canvas 2D）：prepare 先把图片一次加载好，render 画一张并导出临时文件。
// 页面里放 <canvas type="2d" id="tc" style="position:fixed;left:-9999px;width:300px;height:400px"></canvas>，
// 用 wx.createSelectorQuery().select('#tc').fields({ node: true }) 拿到 canvas 节点传进来。同一个 canvas 请串行使用。
var TC = require('../src/index.js');

// cloud:// 的图画布读不了，先下载成临时文件；其余路径（wxfile / http 临时文件 / 包内路径）直接用
function localPath(src, cb) {
  if (!src) { cb(''); return; }
  if (String(src).indexOf('cloud://') !== 0) { cb(src); return; }
  if (!wx.cloud || !wx.cloud.downloadFile) { cb(''); return; }
  wx.cloud.downloadFile({ fileID: src, success: function (r) { cb(r.tempFilePath || ''); }, fail: function () { cb(''); } });
}

// cb(imgs)：加载失败的图不放进 imgs
function prepare(canvas, d, cb) {
  if (!canvas) { cb({}); return; }
  var cache = canvas.__tcImgs || (canvas.__tcImgs = {});
  var want = TC.sources(d), imgs = {}, left = 1;
  function done() { if (--left === 0) cb(imgs); }
  Object.keys(want).forEach(function (key) {
    left++;
    localPath(want[key], function (src) {
      if (!src) { done(); return; }
      if (cache[src]) { imgs[key] = cache[src]; done(); return; }
      var im = canvas.createImage();
      im.onload = function () { cache[src] = im; imgs[key] = im; done(); };
      im.onerror = function () { done(); };
      im.src = src;
    });
  });
  done();
}

// cb(tempFilePath)，失败回 ''。flashCard 导出透明圆角 png，其余 jpg（照片多时 png 太大）
function render(canvas, style, d, imgs, cb) {
  if (!canvas) { cb(''); return; }
  var sz = TC.size(style), s = TC.SCALE, card = style === 'flashCard';
  canvas.width = Math.round(sz.w * s); canvas.height = Math.round(sz.h * s);
  try { TC.draw(canvas.getContext('2d'), style, d, imgs, s); } catch (e) { console.error('[trailcard]', style, e); cb(''); return; }
  wx.canvasToTempFilePath({
    canvas: canvas, x: 0, y: 0, width: canvas.width, height: canvas.height, destWidth: canvas.width, destHeight: canvas.height,
    fileType: card ? 'png' : 'jpg', quality: 0.92,
    success: function (r) { cb(r.tempFilePath || ''); },
    fail: function () { cb(''); }
  });
}

module.exports = { prepare: prepare, render: render };
