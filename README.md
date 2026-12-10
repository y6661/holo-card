# Trailcard

徒步「山野名片」分享图生成器：8 种卡面，纯 Canvas 2D 绘制，**浏览器和微信小程序 Canvas 2D 通用**，零依赖。

## 预览

**在线体验**：<https://y6661.github.io/trailcard-miniprogram/examples/>（鼠标移到卡上会倾斜反光，可切换卡面、下载大图）

![动态效果：倾斜 + 镭射闪光](docs/demo.gif)

**有记录的用户**（Lv.7 钛蓝卡面）

![8 种卡面：有记录的用户](docs/preview.jpg)

**新用户**（没有任何记录时自动切换为「第 1 座山在等你」）

![8 种卡面：新用户](docs/preview-new-user.jpg)

> 截图里的头像、勋章、照片都是示例页用代码现画的占位图，数据是虚构的。

> ⚠️ 小程序适配（`adapters/wx.js`、`adapters/tilt.wxs`）尚未经过实机测试；浏览器示例页已验证。

| 样式 key | 名称 | 样式 key | 名称 |
|---|---|---|---|
| `flash` | 名片闪卡（卡里套卡） | `badge` | 徽章陈列 |
| `tag` | 铭牌闪卡 | `film` | 胶片照片 |
| `ridge` | 山脊大字 | `pass` | 山野通行证 |
| `star` | 山野星图 | `journal` | 测绘手账 |

- 统一按 300×400 逻辑坐标绘制，默认放大 3.6 倍导出 1080×1440。
- **不编数据**：每个字段都来自传入的真实记录；新用户（没有任何记录）自动切换为「第 1 座山在等你」版本。
- 卡面随等级分四阶：深林 → 磨砂银 → 钛蓝 → 鎏金。
- 闪光、倾斜等动效不画进图里，由页面 CSS 叠加（见 `examples/fx.css`、`adapters/tilt.wxs`）。

## 快速看效果

直接用浏览器打开 `examples/index.html`（不需要服务器）。可切换「有记录 / 新用户」和四阶卡面，鼠标在卡上移动会倾斜反光，每张都能下载 1080×1440 PNG。

## 用法

```js
var TC = require('trailcard');            // 浏览器：<script src="dist/trailcard.js"></script> 后用全局 Trailcard

var d = TC.build({
  brand: { name: '你的品牌', en: 'YOURBRAND', label: '山野名片', tagline: '一句话介绍', stamp: '准予入山',
           logo: '/img/logo.png', logoNight: '/img/logo-night.png' },   // 都可省略，省略用占位
  medalSrc: function (id, unlocked) { return '/medals/' + id + (unlocked ? '' : '-off') + '.png'; },  // 可省略
  card: { nickname, avatar, bio, lv, stage /*1~4*/, since: '2026.03', shortId },
  records: [{ id /*路线 id*/, at /*时间戳*/, km, photos: [url], route: { name, alt /*最高海拔 m*/, geo: [lat, lng] } }],  // 新的在前
  verified: [...],          // 用于星图 / 最高海拔的记录（可与 records 相同）
  stats: { km, up /*累计爬升 m*/, routeCount, provinces: [] },
  items: [{ id, title, desc, unlocked, unlockedAt }],   // 成就 / 勋章
  summary: { next: item },  // 下一枚要解锁的
  wornId: 'xxx',            // 佩戴的勋章
  tracks: [{ name, startAt, photos: [{ path, t }] }],
  longest: { name, km, up, durText, points: [[lat, lng, alt, t], ...] },  // 最长一条轨迹，画海拔剖面
  origin: { name: '杭州', g: [lat, lng] },
  stages: [{ from: 1 }, { from: 4 }, { from: 7 }, { from: 9 }]   // 每阶起始等级
});

var src = TC.sources(d);  // { key: url }：这张图需要加载的图片，按你的平台加载成 imgs = { key: Image }
var sz = TC.size('flash'), s = TC.SCALE;
canvas.width = sz.w * s; canvas.height = sz.h * s;
TC.draw(canvas.getContext('2d'), 'flash', d, imgs, s);
```

加载失败的图片不放进 `imgs` 即可：头像会换成首字，勋章跳过，照片换成「还没曝光」。

### 名片闪卡的视差动效

`flash` 是合成好的静态图（适合导出分享）。想做「卡里套卡」的浮动视差，分开画两层：`flashBg`（300×400 底）+ `flashCard`（240×138 小卡，透明圆角），再用 CSS 叠放，示例见 `examples/index.html`。

### 微信小程序

```js
var wxTC = require('trailcard/adapters/wx.js');
wxTC.prepare(canvasNode, d, function (imgs) {
  wxTC.render(canvasNode, 'flash', d, imgs, function (tempFilePath) { /* 预览、保存、分享 */ });
});
```

- 支持 `cloud://` 图片（先下载成临时文件再画）。同一个 canvas 请串行使用。
- 手指倾斜 + 跟手反光：`adapters/tilt.wxs`，节点 id 约定见文件头注释；样式参考 `examples/fx.css`（px 换成 rpx 即可）。

## 开发

```bash
npm run build   # src/ → dist/trailcard.js（无依赖的拼接脚本）
npm test        # 数据整理的单元测试
```

## 字体与素材

- 只用系统字体（PingFang SC / Microsoft YaHei / DIN Alternate / Menlo 等，按 fallback 顺序），不附带字体文件。
- 示例中的头像、勋章、照片全部由 `examples/placeholders.js` 用代码现画，不含第三方素材。示例数据为虚构。

## License

MIT
