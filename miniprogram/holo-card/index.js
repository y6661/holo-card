// 小程序闪卡组件：<holo-card preset="gold" light="{{false}}" radius="24rpx"><image src="..." mode="aspectFill"/></holo-card>
// 组件本身铺满父容器，请给外层设好宽高。倾斜在 tilt.wxs 里直接改样式，不走 setData，不掉帧。
Component({
  options: { virtualHost: false },
  properties: {
    preset: { type: String, value: 'rainbow' },   // rainbow / silver / gold / soft
    light: { type: Boolean, value: false },       // 浅色卡面
    idle: { type: Boolean, value: true },         // 待机轻摆 + 镭射流动
    radius: { type: String, value: '24rpx' },
    maxTilt: { type: Array, value: [14, 12] }     // 左右 / 上下最大角度
  }
});
