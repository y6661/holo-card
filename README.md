# holo-card

![holo-card 动态效果](docs/demo.gif)

给任意卡面（图片 / Canvas / DOM）套上闪卡效果：跟手倾斜、镭射彩虹、细闪、反光。零依赖。

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/y6661/holo-card/holo-card.css">
<script src="https://cdn.jsdelivr.net/gh/y6661/holo-card/holo-card.js"></script>
<div data-holo-card="rainbow" style="width:300px;aspect-ratio:5/7"><img src="card.png" style="width:100%;height:100%"></div>
<script>HoloCard.auto()</script>
```

**在线体验**：<https://y6661.github.io/holo-card/examples/> · 预设：`rainbow` / `silver` / `gold` / `soft` · 另附微信小程序组件

## 特点

- **卡面随意**：图片、Canvas、任意 DOM 都行，效果层叠在上面，不改你的内容。
- **4 种预设**：`rainbow` 镭射彩虹（默认）· `silver` 银箔 · `gold` 金箔 · `soft` 柔光。
- **浅色卡面**：加 `light`，镭射改为正片叠底，不会发白。
- **卡里套卡**：给内部元素加 `data-hc-depth`，它会比外层多转一点、带一层流动镭射。
- 纯 CSS 动画 + transform，尊重系统「减少动态效果」设置。

## 浏览器

```html
<link rel="stylesheet" href="holo-card.css">
<script src="holo-card.js"></script>

<div id="card" style="width: 300px; aspect-ratio: 5 / 7;">
  <img src="your-card.png">
</div>

<script>
  var card = HoloCard.attach(document.getElementById('card'), {
    preset: 'gold',      // rainbow / silver / gold / soft
    light: false,        // 浅色卡面设 true
    idle: true,          // 待机轻摆 + 镭射流动
    radius: 16,          // 圆角
    maxTilt: [14, 12]    // 左右 / 上下最大角度
  });
  card.set({ preset: 'silver' });   // 随时切换
  card.tilt(0.5, -0.3);             // 自己驱动（比如接陀螺仪），范围 -1 ~ 1
  card.destroy();                   // 还原
</script>
```

也可以不写 JS 参数，直接标记后批量初始化：

```html
<div data-holo-card="rainbow" data-holo-light>…</div>
<script>HoloCard.auto();</script>
```

> 容器需要有确定的宽高（例如 `width` + `aspect-ratio`），效果层会铺满它。

## 微信小程序

把 `miniprogram/holo-card` 拷进项目，在页面 json 里注册：

```json
{ "usingComponents": { "holo-card": "/components/holo-card/index" } }
```

```html
<view style="width: 600rpx; height: 840rpx;">
  <holo-card preset="gold" radius="24rpx">
    <image src="/images/card.png" mode="aspectFill" style="width: 100%; height: 100%;" />
  </holo-card>
</view>
```

倾斜在 WXS 里直接改样式，不走 `setData`，拖动不掉帧；外层 swiper 照样能左右滑。

> ⚠️ 小程序组件尚未经过实机测试；浏览器版已验证。小程序版暂不支持卡里套卡。

## 自定义

预设只是一组 CSS 变量，可以自己写：

```css
.hc--ice {
  --hc-holo: linear-gradient(115deg, transparent 30%, rgba(160,220,255,.7) 45%, rgba(255,255,255,.8) 50%, transparent 65%);
  --hc-holo-blend: color-dodge;
  --hc-holo-rest: .15;
  --hc-holo-live: .4;
}
```

然后 `card.set({ preset: 'ice' })`。

## 本地看示例

直接用浏览器打开 `examples/index.html`。示例卡面全部由代码现画，不含第三方素材。

## License

MIT
