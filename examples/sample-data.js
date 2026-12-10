// 示例数据：虚构的用户和记录（地名只是常见山名，坐标为近似值，仅用于演示）。
// 你的项目里把这些字段换成真实数据即可，字段说明见 README。
var MEDALS = [
  ['first', '初'], ['km50', '五'], ['km100', '百'], ['up3000', '升'], ['routes5', '路'], ['night', '夜'],
  ['rain', '雨'], ['snow', '雪'], ['summit', '顶'], ['sunrise', '日'], ['team', '伴'], ['photo', '影']
];
var STAGES = [{ stage: 1, from: 1 }, { stage: 2, from: 4 }, { stage: 3, from: 7 }, { stage: 4, from: 9 }];

function sampleInput(mode, lv) {
  var R1 = { id: 'r1', name: '黄山 · 西海大峡谷', alt: 1864, geo: [30.13, 118.17] };
  var R2 = { id: 'r2', name: '天目山', alt: 1506, geo: [30.35, 119.43] };
  var R3 = { id: 'r3', name: '莫干山', alt: 724, geo: [30.6, 119.87] };
  var R4 = { id: 'r4', name: '四明山', alt: 1012, geo: [29.75, 121.08] };
  var day = 86400000, t0 = Date.UTC(2026, 2, 1);
  function rec(r, at, km, photos) { return { id: r.id, at: at, route: r, main: r.name.split(' · ')[0], km: km, photos: photos || [] }; }
  var records = [
    rec(R4, t0 + 200 * day, 14.2, [placeholderPhoto(0)]),
    rec(R3, t0 + 150 * day, 9.8, [placeholderPhoto(1)]),
    rec(R2, t0 + 90 * day, 18.5, [placeholderPhoto(2)]),
    rec(R1, t0 + 40 * day, 21.3, [placeholderPhoto(3)]),
    rec(R3, t0 + 10 * day, 8.6)
  ];
  var unlockedN = mode === 'zero' ? 0 : 7;
  var items = MEDALS.map(function (m, i) {
    return { id: m[0], title: m[1], desc: '', unlocked: i < unlockedN, unlockedAt: i < unlockedN ? t0 + i * 20 * day : 0 };
  });
  // 一条假轨迹：两段上升一段下降，用来画海拔剖面
  var pts = [];
  for (var i = 0; i < 400; i++) {
    var f = i / 399;
    pts.push([30.12 + f * 0.03, 118.15 + Math.sin(f * 5) * 0.01 + f * 0.02, 620 + Math.sin(f * Math.PI) * 1100 + Math.sin(f * 17) * 60, i * 30000]);
  }
  var zero = mode === 'zero';
  return {
    brand: { name: 'Trailcard', en: 'TRAILCARD', tagline: '开源徒步名片' },   // 换成你自己的品牌；可加 logo / logoNight 图片地址
    medalSrc: function (id, on) {
      var i = MEDALS.findIndex(function (m) { return m[0] === id; });
      return i < 0 ? '' : placeholderMedal(id, on, MEDALS[i][1], i);
    },
    card: { nickname: zero ? '新来的行者' : '山野行者', bio: zero ? '' : '我去，太帅了', avatar: placeholderAvatar(),
      lv: zero ? 1 : lv, stage: zero ? 1 : (lv >= 9 ? 4 : lv >= 7 ? 3 : lv >= 4 ? 2 : 1), since: '2026.03', shortId: '000123' },
    records: zero ? [] : records,
    verified: zero ? [] : records,
    stats: zero ? { km: 0, up: 0, routeCount: 0, provinces: [] } : { km: 72.4, up: 4860, routeCount: 4, provinces: ['安徽', '浙江'] },
    items: items,
    summary: { next: items[unlockedN] || null },
    wornId: 'up3000',
    tracks: zero ? [] : [{ name: '黄山西海', startAt: t0 + 40 * day, photos: [] }],
    longest: zero ? null : { name: '黄山西海大峡谷', km: 21.3, up: 1320, durText: '7h12m', points: pts },
    origin: { name: '杭州', g: [30.27, 120.15] },
    stages: STAGES
  };
}
