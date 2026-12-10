// 数据整理的单元测试：node test/data.test.js（无依赖）
var assert = require('assert');
var TC = require('../src/index.js');
var R1 = { id: 'a', name: '甲山 · 主峰', alt: 1918, geo: [27.48, 114.18] };
var R2 = { id: 'b', name: '乙山', alt: 1489, geo: [30.02, 118.98] };
var R3 = { id: 'c', name: '丙溪', alt: 120, geo: [30.19, 120.12] };
function rec(r, at, km, photos) { return { id: r.id, at: at, route: r, main: r.name.split(' · ')[0], km: km, photos: photos || [] }; }
var RECS = [rec(R3, 5000, 6, ['p3']), rec(R2, 4000, 20, ['p1', 'p2']), rec(R1, 3000, 31.2), rec(R2, 2000, 18, ['p1'])];
var ITEMS = ['m1', 'm2', 'm3', 'm4', 'm5'].map(function (id, i) { return { id: id, title: id, unlocked: i < 3, unlockedAt: i < 3 ? 1000 + i : 0 }; });
var STAGES = [{ from: 1 }, { from: 4 }, { from: 7 }, { from: 9 }];
var n = 0;
function t(name, fn) { fn(); n++; console.log('ok', name); }

t('数据：最高海拔、星图顺序、km 累加、下一阶', function () {
  var d = TC.build({ card: { nickname: 'A', lv: 5, stage: 2 }, records: RECS, verified: RECS, stats: { km: 75.2, up: 3200, routeCount: 3 },
    items: ITEMS, summary: { next: ITEMS[3] }, wornId: 'm2', stages: STAGES, medalSrc: function (id, on) { return id + (on ? '' : '-off'); } });
  assert.strictEqual(d.peak.name, '甲山'); assert.strictEqual(d.peak.altText, '1,918');
  assert.strictEqual(d.stars.map(function (s) { return s.id; }).join(), 'b,a,c');
  assert.strictEqual(d.stars[0].km, 38);
  assert.strictEqual(d.kmInt + d.kmDec, '75.2');
  assert.strictEqual(d.worn.id, 'm2'); assert.strictEqual(d.worn.img, 'm2');
  assert.strictEqual(d.next.img, 'm4-off');
  assert.strictEqual(d.tierNext.name, '钛蓝'); assert.strictEqual(d.tierNext.need, 2);
  assert.strictEqual(d.brand.name, TC.BRAND.name, '没传 brand 用默认占位');
});
t('品牌：只覆盖传入的字段', function () {
  var d = TC.build({ brand: { name: 'X', logo: 'x.png' } });
  assert.strictEqual(d.brand.name, 'X'); assert.strictEqual(d.brand.en, TC.BRAND.en);
  assert.strictEqual(TC.sources(d).logo, 'x.png');
});
t('新用户：全空也能整理，不编数据', function () {
  var d = TC.build({ card: {}, items: ITEMS.map(function (x) { return Object.assign({}, x, { unlocked: false }); }), summary: { next: ITEMS[0] } });
  assert.strictEqual(d.zero, true); assert.strictEqual(d.peak, null); assert.strictEqual(d.stars.length, 0); assert.strictEqual(d.worn, null);
  assert.deepStrictEqual(Object.keys(TC.sources(d)), [], '没给 medalSrc 就不加载勋章图');
});
t('8 种样式都有画法', function () {
  assert.strictEqual(TC.STYLES.length, 8);
  TC.STYLES.forEach(function (s) { assert.strictEqual(typeof TC.posters[s.k], 'function', s.k); });
});
console.log(n + ' passed');
