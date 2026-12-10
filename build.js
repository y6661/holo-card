// 不依赖任何打包工具：把 src/ 下几个 CommonJS 文件拼成浏览器可直接 <script> 引入的 dist/trailcard.js（全局变量 Trailcard）
var fs = require('fs'), path = require('path');
var files = ['kit.js', 'posters.js', 'data.js', 'index.js'];
var body = files.map(function (f) {
  var code = fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
  return '"./' + f + '": function (module, exports, require) {\n' + code + '\n}';
}).join(',\n');
var out = '/*! trailcard | MIT */\n(function (root) {\nvar defs = {\n' + body + '\n};\nvar cache = {};\n' +
  'function req(n) { if (cache[n]) return cache[n].exports; var m = cache[n] = { exports: {} }; defs[n](m, m.exports, req); return m.exports; }\n' +
  'var api = req("./index.js");\nif (typeof module === "object" && module.exports) module.exports = api; else root.Trailcard = api;\n})(this);\n';
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'trailcard.js'), out);
console.log('dist/trailcard.js', out.length, 'bytes');
