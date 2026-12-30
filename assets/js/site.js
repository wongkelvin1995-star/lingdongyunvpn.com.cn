/* 灵动云官网交互脚本：导航、滚动进度、视差、章节显现、套餐周期、设备标签、法律弹层、地球网络动画 */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }

  /* ---------- 导航 ---------- */
  var hd = $('.hd'), menu = $('.hd__menu'), nav = $('#nav');
  function closeMenu() {
    if (!hd) return;
    hd.classList.remove('is-open');
    d.body.classList.remove('no-scroll');
    if (menu) menu.setAttribute('aria-expanded', 'false');
  }
  if (menu && nav) {
    menu.addEventListener('click', function () {
      var open = hd.classList.toggle('is-open');
      menu.setAttribute('aria-expanded', String(open));
      d.body.classList.toggle('no-scroll', open);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- 滚动：进度条、顶栏、悬浮条、视差 ---------- */
  var bar = $('.progress__bar'), dock = $('.dock'), hero = $('.hero');
  var layers = $$('[data-depth]'), ticking = false;
  if (dock) d.body.classList.add('has-dock');
  function frame() {
    ticking = false;
    var y = window.scrollY || root.scrollTop, vh = window.innerHeight;
    var max = root.scrollHeight - vh;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (hd) hd.classList.toggle('is-stuck', y > 12);
    if (dock) dock.classList.toggle('is-on', y > (hero ? hero.offsetHeight * 0.7 : 320));
    if (reduce) return;
    for (var i = 0; i < layers.length; i++) {
      var el = layers[i], host = el.closest('[data-px]') || el.parentElement;
      var r = host.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      var c = r.top + r.height / 2 - vh / 2;
      el.style.setProperty('--py', (-c * parseFloat(el.getAttribute('data-depth'))).toFixed(1) + 'px');
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();

  /* ---------- 章节显现与当前导航 ---------- */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });

    var links = {};
    $$('.nav a[href*="#"]').forEach(function (a) { links[a.getAttribute('href').split('#')[1]] = a; });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = links[e.target.id];
        if (a && e.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('is-now'); });
          a.classList.add('is-now');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('section[id]').forEach(function (s) { if (links[s.id]) spy.observe(s); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 套餐周期切换 ---------- */
  var seg = $('.seg');
  if (seg) {
    var cyc = { m: ['/月', 1], q: ['/季', 3], h: ['/半年', 6], y: ['/年', 12] };
    var fmt = function (n) { return String(Math.round(n * 100) / 100); };
    var setCycle = function (k) {
      $$('.seg__btn', seg).forEach(function (b) {
        var on = b.getAttribute('data-cycle') === k;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      $$('.plan[data-m]').forEach(function (p) {
        var m = +p.getAttribute('data-m'), v = +p.getAttribute('data-' + k), n = cyc[k][1];
        $('.plan__num', p).textContent = fmt(v);
        $('.plan__per', p).textContent = cyc[k][0];
        $('.plan__note', p).textContent = k === 'm'
          ? '按月订阅，适合先用一个月再决定周期'
          : '折合 ¥' + fmt(v / n) + '/月，比连续月付少付 ¥' + fmt(m * n - v);
      });
    };
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('.seg__btn');
      if (b) setCycle(b.getAttribute('data-cycle'));
    });
  }

  /* ---------- 设备标签 ---------- */
  $$('[data-tabs]').forEach(function (box) {
    var tabs = $$('[role="tab"]', box), panels = $$('[role="tabpanel"]', box);
    if (!tabs.length) return;
    function act(i) {
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
      panels.forEach(function (p, j) { p.hidden = j !== i; });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { act(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        act(n); tabs[n].focus();
        tabs[n].scrollIntoView({ block: 'nearest', inline: 'center' });
      });
    });
    $('.tabs__list', box).hidden = false;
    box.classList.add('is-tabbed');
    act(0);
  });

  /* ---------- 用户评价（仅在 reviews.js 填入真实评价后显示） ---------- */
  var rv = $('#reviews');
  if (rv) {
    var list = (window.LD_REVIEWS || []).filter(function (r) { return r && r.name && r.text; });
    if (list.length) {
      var grid = $('.reviews__grid', rv);
      list.forEach(function (r) {
        var fig = d.createElement('figure'); fig.className = 'review';
        var q = d.createElement('blockquote'); q.textContent = r.text;
        var cap = d.createElement('figcaption');
        var av = d.createElement('span'); av.className = 'review__av'; av.setAttribute('aria-hidden', 'true'); av.textContent = String(r.name).charAt(0);
        var who = d.createElement('span'); who.className = 'review__who';
        var b = d.createElement('b'); b.textContent = r.name;
        var s = d.createElement('small'); s.textContent = [r.plan, r.date].filter(Boolean).join(' · ');
        who.appendChild(b); who.appendChild(s); cap.appendChild(av); cap.appendChild(who);
        fig.appendChild(q); fig.appendChild(cap); grid.appendChild(fig);
      });
      rv.hidden = false;
      $$('[data-reviews-link]').forEach(function (a) { a.hidden = false; });
    }
  }

  /* ---------- 隐私政策 / 服务条款弹层 ---------- */
  var sheet = $('#legal');
  if (sheet && typeof sheet.showModal === 'function' && window.fetch && window.DOMParser) {
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-legal]');
      if (!a) return;
      var url = a.getAttribute('href');
      if (location.pathname === url) return;
      e.preventDefault();
      fetch(url).then(function (r) { if (!r.ok) throw new Error(); return r.text(); }).then(function (html) {
        var body = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-legal-body]');
        if (!body) throw new Error();
        $('.sheet__title', sheet).textContent = a.getAttribute('data-legal') === 'privacy' ? '隐私政策' : '服务条款';
        var box = $('.sheet__body', sheet);
        box.innerHTML = '';
        box.appendChild(d.importNode(body, true));
        $('.sheet__full', sheet).setAttribute('href', url);
        closeMenu();
        sheet.showModal();
        box.scrollTop = 0;
      }).catch(function () { location.href = url; });
    });
    sheet.addEventListener('click', function (e) {
      if (e.target === sheet || e.target.closest('[data-close]')) sheet.close();
    });
  }

  /* ---------- 首屏：全球网络点阵地球 ---------- */
  var cv = $('#globe');
  if (cv && cv.getContext) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, R = 0, running = false, raf = 0;
    var small = window.innerWidth < 760;
    var N = small ? 520 : 900, pts = [];
    var ga = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var yy = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - yy * yy), th = ga * i;
      pts.push([Math.cos(th) * rr, yy, Math.sin(th) * rr]);
    }
    var vec = function (lat, lon) {
      var a = lat * Math.PI / 180, o = lon * Math.PI / 180;
      return [Math.cos(a) * Math.cos(o), Math.sin(a), Math.cos(a) * Math.sin(o)];
    };
    /* 示意用枢纽点位，仅作视觉表达 */
    var hubs = [vec(22, 114), vec(35, 139), vec(1, 104), vec(34, -118), vec(50, 8), vec(51, 0), vec(-33, 151), vec(37, 127), vec(40, -74)];
    var arcs = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 3], [2, 6], [4, 8], [0, 7], [5, 8], [2, 4]];
    var tilt = -0.38, ct = Math.cos(tilt), st = Math.sin(tilt);
    var rot = function (p, a) {
      var c = Math.cos(a), s = Math.sin(a);
      var x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c, y = p[1];
      return [x, y * ct - z * st, y * st + z * ct];
    };
    var slerp = function (a, b, t) {
      var dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
      var om = Math.acos(dot), so = Math.sin(om) || 1;
      var k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so;
      return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
    };
    var size = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), box = cv.getBoundingClientRect();
      W = box.width; H = box.height; R = Math.min(W, H) * 0.4;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var draw = function (t) {
      var a = t * 0.00011, cx = W / 2, cy = H / 2, i, p, s;
      ctx.clearRect(0, 0, W, H);
      var halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.22);
      halo.addColorStop(0, 'rgba(122,92,255,0.10)'); halo.addColorStop(0.75, 'rgba(46,107,255,0.07)'); halo.addColorStop(1, 'rgba(46,107,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, 6.2832); ctx.fill();
      for (i = 0; i < N; i++) {
        p = rot(pts[i], a);
        var front = p[2] > 0;
        ctx.fillStyle = front ? 'rgba(70,84,220,' + (0.28 + p[2] * 0.6).toFixed(2) + ')' : 'rgba(122,92,255,0.10)';
        s = front ? 1.1 + p[2] * 0.9 : 0.9;
        ctx.fillRect(cx + p[0] * R - s / 2, cy - p[1] * R - s / 2, s, s);
      }
      ctx.lineCap = 'round';
      for (i = 0; i < arcs.length; i++) {
        var A = hubs[arcs[i][0]], B = hubs[arcs[i][1]], prev = null, k;
        var head = ((t * 0.00022) + i * 0.37) % 1.35;
        for (k = 0; k <= 40; k++) {
          var u = k / 40, q = slerp(A, B, u), lift = 1 + 0.22 * Math.sin(Math.PI * u);
          p = rot([q[0] * lift, q[1] * lift, q[2] * lift], a);
          var pt = [cx + p[0] * R, cy - p[1] * R, p[2]];
          if (prev && pt[2] > -0.05 && prev[2] > -0.05) {
            var dist = head - u, glow = dist > 0 && dist < 0.3 ? 1 - dist / 0.3 : 0;
            ctx.strokeStyle = 'rgba(' + Math.round(46 + 130 * u) + ',' + Math.round(107 - 10 * u) + ',255,' + (0.16 + glow * 0.75).toFixed(2) + ')';
            ctx.lineWidth = 1 + glow * 1.6;
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
          }
          prev = pt;
        }
      }
      for (i = 0; i < hubs.length; i++) {
        p = rot(hubs[i], a);
        if (p[2] <= 0) continue;
        var x = cx + p[0] * R, y = cy - p[1] * R, pulse = (Math.sin(t * 0.003 + i) + 1) / 2;
        ctx.fillStyle = 'rgba(122,92,255,' + (0.14 + pulse * 0.12).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(x, y, 6 + pulse * 4, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#5A4BFF'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 6.2832); ctx.fill();
      }
    };
    var loop = function (t) { draw(t); if (running) raf = requestAnimationFrame(loop); };
    var start = function () { if (!running && !reduce) { running = true; raf = requestAnimationFrame(loop); } };
    var stop = function () { running = false; cancelAnimationFrame(raf); };
    size(); draw(reduce ? 42000 : 0);
    window.addEventListener('resize', function () { size(); if (!running) draw(42000); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(cv);
    } else { start(); }
    d.addEventListener('visibilitychange', function () { d.hidden ? stop() : (cv.getBoundingClientRect().bottom > 0 && start()); });
  }
})();
