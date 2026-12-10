// 示例用的占位图：全部用代码现画成 SVG，不带任何第三方素材。正式使用时换成你自己的头像 / 勋章 / 照片地址。
function svgUrl(w, h, body) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>');
}
// 头像：渐变底 + 抽象山形
function placeholderAvatar() {
  return svgUrl(256, 256,
    '<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED8FF"/><stop offset="1" stop-color="#E9F6FF"/></linearGradient></defs>' +
    '<rect width="256" height="256" fill="url(#a)"/><circle cx="178" cy="86" r="30" fill="#FFE9A8"/>' +
    '<path d="M0 210 L70 120 L120 175 L170 105 L256 200 L256 256 L0 256Z" fill="#3E7A58"/>' +
    '<path d="M0 236 L90 170 L160 220 L210 190 L256 215 L256 256 L0 256Z" fill="#1F4632"/>');
}
// 勋章：圆形金属感底 + 一个字；off = 灰
var MEDAL_COLORS = ['#2FBF71', '#0EA8E3', '#5B6CFF', '#A855F7', '#F59E0B', '#EF4444'];
function placeholderMedal(id, on, label, i) {
  var c = on ? MEDAL_COLORS[i % MEDAL_COLORS.length] : '#5A625E';
  return svgUrl(128, 128,
    '<defs><radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="#111" stop-opacity=".6"/></radialGradient></defs>' +
    '<circle cx="64" cy="64" r="58" fill="' + c + '"/><circle cx="64" cy="64" r="58" fill="url(#g)"/>' +
    '<circle cx="64" cy="64" r="46" fill="none" stroke="#fff" stroke-opacity="' + (on ? .6 : .25) + '" stroke-width="3" stroke-dasharray="4 5"/>' +
    '<text x="64" y="80" text-anchor="middle" font-size="44" font-weight="bold" font-family="PingFang SC, Microsoft YaHei, sans-serif" fill="#fff" fill-opacity="' + (on ? 1 : .5) + '">' + label + '</text>');
}
// 照片：程序生成的风景色块
function placeholderPhoto(seed) {
  var sky = [['#F6B26B', '#FCE5CD'], ['#6FA8DC', '#CFE2F3'], ['#8E7CC3', '#F4CCCC'], ['#76A5AF', '#D9EAD3']][seed % 4];
  var hill = ['#38614A', '#274E3A', '#4C6B3E', '#2E4A5A'][seed % 4];
  return svgUrl(400, 300,
    '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient></defs>' +
    '<rect width="400" height="300" fill="url(#s)"/>' +
    '<path d="M0 190 L' + (80 + seed * 20) + ' 110 L180 170 L' + (260 + seed * 10) + ' 90 L400 180 L400 300 L0 300Z" fill="' + hill + '" fill-opacity=".7"/>' +
    '<path d="M0 240 L120 180 L220 230 L320 200 L400 230 L400 300 L0 300Z" fill="' + hill + '"/>');
}
