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
