// Small helpers for drawing, sliders and sound.
const kit = {};
let ctx = null;
let live = [];

kit.audio = function () {
  if (!ctx) {
    ctx = new AudioContext();
  }
  ctx.resume();
  return ctx;
};

kit.stop = function () {
  live.forEach(function (o) {
    try {
      o.stop();
    } catch (e) {
      // already stopped
    }
  });
  live = [];
};

// env(t) gives loudness from 0 to 1. pan goes from -1 (left) to 1 (right).
kit.tone = function (freq, start, dur, env, pan) {
  const a = kit.audio();
  const osc = a.createOscillator();
  const gain = a.createGain();
  const side = a.createStereoPanner();
  const n = 200;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const edge = Math.min(1, i / 4, (n - 1 - i) / 8);
    const v = Math.max(0, Math.min(1, env((i / (n - 1)) * dur)));
    curve[i] = 0.2 * v * edge;
  }
  osc.type = "triangle";
  osc.frequency.value = freq;
  side.pan.value = pan || 0;
  gain.gain.value = 0;
  const t0 = a.currentTime + 0.05 + start;
  gain.gain.setValueCurveAtTime(curve, t0, dur);
  osc.connect(gain);
  gain.connect(side);
  side.connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  live.push(osc);
};

kit.midi = function (m) {
  return 440 * Math.pow(2, (m - 69) / 12);
};

kit.pluck = function (m, start, dur) {
  kit.tone(kit.midi(m), start, dur, function (t) {
    return 0.8 * Math.exp((-3 * t) / dur);
  });
};

kit.color = function (name) {
  return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim();
};

kit.el = function (tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) {
    e.className = cls;
  }
  if (html !== undefined) {
    e.innerHTML = html;
  }
  return e;
};

kit.slider = function (box, name, min, max, step, value, onChange) {
  const wrap = kit.el("label", "s");
  const input = kit.el("input");
  const out = kit.el("output");
  input.type = "range";
  input.min = min;
  input.max = max;
  input.step = step;
  input.value = value;
  out.textContent = value;
  wrap.append(kit.el("span", "", name), input, out);
  input.addEventListener("input", function () {
    out.textContent = input.value;
    onChange();
  });
  box.append(wrap);
  return {
    get v() {
      return Number(input.value);
    },
    set v(x) {
      input.value = x;
      out.textContent = input.value;
    }
  };
};

kit.row = function (box) {
  const r = kit.el("div", "row");
  box.append(r);
  return r;
};

kit.button = function (row, text, fn) {
  const b = kit.el("button", "link", text);
  b.type = "button";
  b.addEventListener("click", fn);
  row.append(b);
  return b;
};

// A canvas with math coordinates. draw(g) gets called on every redraw.
kit.canvas = function (box, height, range, draw) {
  const c = kit.el("canvas");
  c.style.height = height + "px";
  box.append(c);
  const g = { c: c, r: range };
  g.X = function (x) {
    return ((x - g.r[0]) / (g.r[1] - g.r[0])) * g.w;
  };
  g.Y = function (y) {
    return g.h - ((y - g.r[2]) / (g.r[3] - g.r[2])) * g.h;
  };
  g.line = function (pts, color, width) {
    g.p.beginPath();
    pts.forEach(function (p, i) {
      if (i) {
        g.p.lineTo(g.X(p[0]), g.Y(p[1]));
      } else {
        g.p.moveTo(g.X(p[0]), g.Y(p[1]));
      }
    });
    g.p.strokeStyle = kit.color(color);
    g.p.lineWidth = width || 2;
    g.p.stroke();
  };
  g.fn = function (f, color, width) {
    const pts = [];
    for (let i = 0; i <= 500; i++) {
      const x = g.r[0] + ((g.r[1] - g.r[0]) * i) / 500;
      pts.push([x, f(x)]);
    }
    g.line(pts, color, width);
  };
  g.dot = function (x, y, color, size) {
    g.p.beginPath();
    g.p.arc(g.X(x), g.Y(y), size || 6, 0, 7);
    g.p.fillStyle = kit.color(color);
    g.p.fill();
  };
  g.text = function (s, x, y, color, align) {
    g.p.fillStyle = kit.color(color || "soft");
    g.p.font = "14px 'DM Sans', sans-serif";
    g.p.textAlign = align || "left";
    g.p.fillText(s, g.X(x), g.Y(y));
  };
  g.axes = function () {
    g.line([[g.r[0], 0], [g.r[1], 0]], "line", 1);
    g.line([[0, g.r[2]], [0, g.r[3]]], "line", 1);
  };
  g.redraw = function () {
    const d = window.devicePixelRatio || 1;
    g.w = c.clientWidth;
    g.h = height;
    c.width = g.w * d;
    c.height = g.h * d;
    g.p = c.getContext("2d");
    g.p.scale(d, d);
    draw(g);
  };
  g.click = function (fn) {
    c.style.cursor = "crosshair";
    c.addEventListener("click", function (e) {
      const b = c.getBoundingClientRect();
      const x = g.r[0] + ((e.clientX - b.left) / b.width) * (g.r[1] - g.r[0]);
      const y = g.r[3] - ((e.clientY - b.top) / b.height) * (g.r[3] - g.r[2]);
      fn(x, y);
    });
  };
  kit.drawn.push(g);
  return g;
};
kit.drawn = [];

// Follow x' = F(x) from a start point with RK4.
kit.follow = function (F, start, T) {
  const h = 0.01;
  const pts = [start];
  let p = start;
  for (let i = 0; i < T / h; i++) {
    const a = F(p);
    const b = F([p[0] + (h / 2) * a[0], p[1] + (h / 2) * a[1]]);
    const c = F([p[0] + (h / 2) * b[0], p[1] + (h / 2) * b[1]]);
    const d = F([p[0] + h * c[0], p[1] + h * c[1]]);
    p = [0, 1].map(function (j) {
      return p[j] + (h / 6) * (a[j] + 2 * b[j] + 2 * c[j] + d[j]);
    });
    if (Math.abs(p[0]) > 60 || Math.abs(p[1]) > 60) {
      break;
    }
    pts.push(p);
  }
  return pts;
};

kit.arrows = function (g, F) {
  const s = (g.r[1] - g.r[0]) / 18;
  for (let x = g.r[0] + s / 2; x < g.r[1]; x += s) {
    for (let y = g.r[2] + s / 2; y < g.r[3]; y += s) {
      const f = F([x, y]);
      const dx = g.X(x + f[0]) - g.X(x);
      const dy = g.Y(y + f[1]) - g.Y(y);
      const L = Math.hypot(dx, dy) || 1;
      const k = 8 / L;
      const ux = ((dx * k) / g.w) * (g.r[1] - g.r[0]);
      const uy = ((-dy * k) / g.h) * (g.r[3] - g.r[2]);
      g.line([[x - ux, y - uy], [x + ux, y + uy]], "line", 1.2);
      g.dot(x + ux, y + uy, "line", 2);
    }
  }
};
