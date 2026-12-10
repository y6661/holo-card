/*! holo-card | MIT */
// 给任意卡面（图片、Canvas、DOM）套上闪卡效果。零依赖，配合 holo-card.css 使用。
//   var card = HoloCard.attach(el, { preset: 'rainbow', light: false, idle: true, maxTilt: [14, 12] });
//   card.set({ preset: 'gold' });  card.destroy();
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HoloCard = factory();
})(this, function () {
  var PRESETS = ['rainbow', 'silver', 'gold', 'soft'];

  function clamp(v) { return v > 1 ? 1 : (v < -1 ? -1 : v); }

  function attach(el, opts) {
    opts = opts || {};
    var maxY = (opts.maxTilt && opts.maxTilt[0]) || 14, maxX = (opts.maxTilt && opts.maxTilt[1]) || 12;

    // 结构：.hc > .hc-tilt > (.hc-content[原内容] + .hc-fx[镭射 / 细闪 / 反光])
    var tilt = document.createElement('div'); tilt.className = 'hc-tilt';
    var content = document.createElement('div'); content.className = 'hc-content';
    while (el.firstChild) content.appendChild(el.firstChild);
    var fx = document.createElement('div'); fx.className = 'hc-fx';
    fx.innerHTML = '<div class="hc-holo"></div><div class="hc-glint"></div><div class="hc-glare"></div>';
    tilt.appendChild(content); tilt.appendChild(fx); el.appendChild(tilt);
    el.classList.add('hc');
    var holo = fx.children[0], glare = fx.children[2];
    var depths = Array.prototype.slice.call(content.querySelectorAll('[data-hc-depth]'));
    depths.forEach(function (d) {
      if (!d.querySelector(':scope > .hc-sheen')) { var s = document.createElement('div'); s.className = 'hc-sheen'; d.appendChild(s); }
      var cs = getComputedStyle(d).transform; d.__hcBase = cs && cs !== 'none' ? cs : '';
    });

    function set(o) {
      if (o.preset) {
        Array.prototype.slice.call(el.classList).forEach(function (c) { if (/^hc--/.test(c) && !/^hc--(light|idle|live)$/.test(c)) el.classList.remove(c); });
        if (o.preset !== 'rainbow') el.classList.add('hc--' + o.preset);
      }
      if ('light' in o) el.classList.toggle('hc--light', !!o.light);
      if ('idle' in o) el.classList.toggle('hc--idle', o.idle !== false);
      if (o.radius != null) el.style.setProperty('--hc-radius', typeof o.radius === 'number' ? o.radius + 'px' : o.radius);
      for (var k in o) opts[k] = o[k];
    }
    set({ preset: opts.preset || 'rainbow', light: !!opts.light, idle: opts.idle !== false, radius: opts.radius });

    function apply(px, py, live, trans) {
      [tilt, holo, glare].concat(depths).forEach(function (n) { n.style.transition = trans; });
      el.classList.toggle('hc--live', live);
      tilt.style.transform = live || px || py ? 'perspective(1200px) rotateY(' + px * maxY + 'deg) rotateX(' + -py * maxX + 'deg)' : '';
      holo.style.transform = 'translate(' + px * -18 + '%,' + py * -10 + '%)';
      glare.style.transform = 'translate(' + px * 32 + '%,' + py * 32 + '%)';
      depths.forEach(function (d) {
        var k = Number(d.getAttribute('data-hc-depth')) || 1;
        d.style.transform = 'translate(' + px * 10 * k + 'px,' + py * 8 * k + 'px) rotateY(' + px * 14 * k + 'deg) rotateX(' + -py * 12 * k + 'deg) ' + d.__hcBase;
      });
    }
    // pointermove 一帧可能触发多次：只记下最后的位置，下一帧再画（rAF 节流）
    var raf = 0, lastX = 0, lastY = 0;
    function frame() {
      raf = 0;
      var r = el.getBoundingClientRect();
      apply(clamp((lastX - r.left) / r.width * 2 - 1), clamp((lastY - r.top) / r.height * 2 - 1), true, 'none');
    }
    function point(e) {
      lastX = e.clientX; lastY = e.clientY;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function leave() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      apply(0, 0, false, 'transform .8s cubic-bezier(.2,1.4,.4,1), opacity .5s');
    }
    el.addEventListener('pointermove', point);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointercancel', leave);

    return {
      el: el,
      set: set,
      tilt: function (px, py) { apply(clamp(px), clamp(py), true, 'none'); },   // 自己驱动（比如陀螺仪）
      reset: leave,
      destroy: function () {
        el.removeEventListener('pointermove', point); el.removeEventListener('pointerleave', leave); el.removeEventListener('pointercancel', leave);
        while (content.firstChild) el.appendChild(content.firstChild);
        el.removeChild(tilt);
        if (raf) cancelAnimationFrame(raf);
        // 只删本库加的 class（hc、hc--xxx），不碰使用者自己的 class（比如 hc-foo、my-hc）
        Array.prototype.slice.call(el.classList).forEach(function (c) { if (c === 'hc' || c.indexOf('hc--') === 0) el.classList.remove(c); });
        depths.forEach(function (d) { var s = d.querySelector('.hc-sheen'); if (s && s.parentNode === d) d.removeChild(s); d.style.transform = ''; d.style.transition = ''; });
      }
    };
  }

  // 批量：<div data-holo-card="gold">…</div>
  function auto(scope) {
    return Array.prototype.map.call((scope || document).querySelectorAll('[data-holo-card]'), function (el) {
      return attach(el, { preset: el.getAttribute('data-holo-card') || 'rainbow', light: el.hasAttribute('data-holo-light') });
    });
  }

  return { attach: attach, auto: auto, PRESETS: PRESETS };
});
