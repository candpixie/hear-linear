const R = String.raw;
const YESNO = ["yes", "no"];

function sys(a, b, c, d) {
  return function (p) {
    return [a * p[0] + b * p[1], c * p[0] + d * p[1]];
  };
}

const PAGES = [
  {
    id: "poles",
    title: "Laplace tells you the pitch",
    topics: "Laplace transforms, poles, shifting",
    intro: R`<p>A Laplace transform blows up at certain values of $s$, called poles. Where they sit tells you what you would hear.</p>
      <p>Left and right is the fade. Up and down is the pitch.</p>`,
    caption: "Drag the pole. The top picture is s, the bottom one is the sound it makes.",
    play(box) {
      let a = -0.5;
      let b = 5;
      const read = kit.el("div", "read");
      const g = kit.canvas(box, 270, [-3, 1, -8.5, 8.5], function (g) {
        g.p.globalAlpha = 0.35;
        g.p.fillStyle = kit.color("b3");
        g.p.fillRect(0, 0, g.X(0), g.h);
        g.p.fillStyle = kit.color("b1");
        g.p.fillRect(g.X(0), 0, g.w - g.X(0), g.h);
        g.p.globalAlpha = 1;
        g.axes();
        g.text("fades", -2.9, 7.2, "soft");
        g.text("grows", 0.95, 7.2, "soft", "right");
        [b, -b].forEach(function (y) {
          const dx = 7 * 4 / g.w;
          const dy = 7 * 17 / g.h;
          g.line([[a - dx, y - dy], [a + dx, y + dy]], "warm", 3);
          g.line([[a - dx, y + dy], [a + dx, y - dy]], "warm", 3);
        });
      });
      const wave = kit.canvas(box, 130, [0, 6, -2, 2], function (g) {
        g.axes();
        g.fn(function (t) {
          return Math.max(-3, Math.min(3, Math.exp(a * t) * Math.sin(b * t)));
        }, "accent", 2);
      });
      wave.c.style.marginTop = "14px";
      box.append(read);
      function words() {
        const shift = a === 0 ? "s^2" : "(s" + (a < 0 ? "+" : "-") + Math.abs(a) + ")^2";
        const grow = a === 0 ? "" : "e^{" + a + "t}";
        katex.render(R`F(s)=\frac{${b}}{${shift}+${+(b * b).toFixed(2)}}\qquad f(t)=${grow}\sin ${b}t`, read);
      }
      function place(e) {
        const r = g.c.getBoundingClientRect();
        const x = -3 + ((e.clientX - r.left) / r.width) * 4;
        const y = 8.5 - ((e.clientY - r.top) / r.height) * 17;
        a = Math.round(Math.max(-3, Math.min(1, x)) * 10) / 10;
        a = a === 0 ? 0 : a;
        b = Math.round(Math.max(1, Math.min(8, Math.abs(y))) * 2) / 2;
        words();
        g.redraw();
        wave.redraw();
      }
      function hear() {
        kit.stop();
        kit.tone(70 * b, 0, 2.5, function (t) {
          return (a > 0 ? 0.08 : 0.8) * Math.exp(a * t);
        });
      }
      g.c.style.cursor = "grab";
      g.c.style.touchAction = "none";
      g.c.addEventListener("pointerdown", function (e) {
        g.c.setPointerCapture(e.pointerId);
        place(e);
      });
      g.c.addEventListener("pointermove", function (e) {
        if (e.buttons) {
          place(e);
        }
      });
      g.c.addEventListener("pointerup", hear);
      words();
      kit.button(kit.row(box), "hear it", hear);
    },
    questions: [
      { ask: R`$F(s)=\frac{3}{s^2+9}$. What do you hear?`, options: ["rings forever", "rings and fades", "fades, no ringing"], right: 0, why: R`Poles at $\pm3i$, with no real part. It's $\sin3t$.` },
      { ask: R`$F(s)=\frac{2}{(s+1)^2+4}$. What do you hear?`, options: ["rings forever", "rings and fades", "fades, no ringing"], right: 1, why: R`Poles at $-1\pm2i$. It's $e^{-t}\sin2t$.` },
      { ask: R`$F(s)=\frac{1}{s+4}$. What do you hear?`, options: ["rings forever", "rings and fades", "fades, no ringing"], right: 2, why: R`One real pole at $-4$. It's $e^{-4t}$.` },
      { ask: R`Which one has the highest pitch?`, options: [R`$\frac{2}{s^2+4}$`, R`$\frac{5}{(s+2)^2+25}$`, R`$\frac{3}{(s+6)^2+9}$`], right: 1, why: R`Pitch is $b$: 2, then 5, then 3. The shift only changes the fade.` },
      { ask: R`$\mathcal L^{-1}\left[\frac{10}{s^2+25}\right]$`, options: [R`$10\sin5t$`, R`$2\sin5t$`, R`$2\cos5t$`], right: 1, why: "Sine needs a 5 on top, and 10 is 2 times 5." },
      { ask: R`On paper: find $\mathcal L^{-1}\left[\frac{s+7}{(s+1)^2+9}\right]$.`, why: R`Rewrite the top as $(s+1)+6$. $$e^{-t}\left(\cos3t+2\sin3t\right)$$` }
    ]
  },
  {
    id: "envelopes",
    title: "Envelopes and vibrato",
    topics: "Laplace transforms",
    intro: R`<p>Press a synth key and the volume climbs: $y'+k\,y=3k$, $y(0)=0$.</p>
      <p>Keep this one close: $\mathcal L[\sin bt]=\dfrac{b}{s^2+b^2}$. Sine needs $b$ on top.</p>`,
    caption: "Big k is a click, small k is a swell. It always settles at 3.",
    play(box) {
      let k;
      function y(t) {
        return 3 - 3 * Math.exp(-k.v * t);
      }
      const g = kit.canvas(box, 200, [0, 3, -0.3, 3.6], function (g) {
        g.axes();
        g.line([[0, 3], [3, 3]], "line", 1);
        g.fn(y, "accent", 2.5);
      });
      k = kit.slider(box, "attack k", 0.5, 20, 0.5, 2, function () {
        g.redraw();
      });
      kit.button(kit.row(box), "press the key", function () {
        kit.stop();
        [57, 64, 69].forEach(function (m) {
          kit.tone(kit.midi(m), 0, 3, function (t) {
            return 0.14 * y(t);
          });
        });
      });
    },
    questions: [
      { ask: R`$\mathcal L[4\sin3t]$`, options: [R`$\frac{4}{s^2+9}$`, R`$\frac{12}{s^2+9}$`, R`$\frac{4s}{s^2+9}$`], right: 1, why: R`$4\cdot3$ on top.` },
      { ask: R`$\mathcal L^{-1}\left[\frac{5}{s^2+9}\right]$`, options: [R`$5\sin3t$`, R`$\frac53\sin3t$`, R`$15\sin3t$`], right: 1, why: "You need a 3 on top, so divide by 3 outside." },
      { ask: R`$\mathcal L^{-1}\left[\frac{6}{s^3}\right]$`, options: [R`$6t^2$`, R`$3t^2$`, R`$t^3$`], right: 1, why: R`$\mathcal L[t^2]=\frac{2}{s^3}$, and $6=3\cdot2$.` },
      { ask: R`$\mathcal L^{-1}\left[\frac{2s+8}{s^2+4}\right]$`, options: [R`$2\cos2t+8\sin2t$`, R`$2\cos2t+4\sin2t$`, R`$2\cos4t+2\sin4t$`], right: 1, why: R`Split it. $\frac{8}{s^2+4}=4\cdot\frac{2}{s^2+4}$.` },
      { ask: R`$\mathcal L^{-1}\left[\frac{3}{(s+1)^2+9}\right]$`, options: [R`$e^{-t}\sin3t$`, R`$e^{t}\sin3t$`, R`$\sin3t$`], right: 0, why: R`$s+1$ means shift by $e^{-t}$.` },
      { ask: R`On paper: solve $y'+2y=6$, $y(0)=0$ with Laplace.`, why: R`$Y=\frac{6}{s(s+2)}=\frac3s-\frac{3}{s+2}$ $$y=3-3e^{-2t}$$` },
      { ask: R`On paper: a filter hears a sine. Solve $y'+y=5\sin2t$, $y(0)=0$.`, why: R`$Y=\frac{10}{(s+1)(s^2+4)}=\frac{2}{s+1}+\frac{-2s+2}{s^2+4}$ $$y=2e^{-t}-2\cos2t+\sin2t$$ The $2e^{-t}$ dies out and a sine at the same pitch stays.` }
    ]
  },
  {
    id: "resonance",
    title: "Singing at a glass",
    topics: "resonance, forcing, damping",
    intro: R`<p>$x''+c\,x'+16x=3\cos\omega t$. The glass wants to ring at 4. You choose $\omega$, the note you sing.</p>`,
    caption: "Top: how the glass moves. Bottom: how hard it ends up shaking for every note you could sing. Set c to 0 and sing at 4.",
    play(box) {
      let w;
      let c;
      let path = [];
      const read = kit.el("div", "read");
      function solve() {
        const h = 0.01;
        let x = 0;
        let v = 0;
        function push(t, x, v) {
          return 3 * Math.cos(w.v * t) - c.v * v - 16 * x;
        }
        path = [[0, 0]];
        for (let i = 0; i < 2500; i++) {
          const t = i * h;
          const k1 = push(t, x, v);
          const k2 = push(t + h / 2, x + (h / 2) * v, v + (h / 2) * k1);
          const k3 = push(t + h / 2, x + (h / 2) * v + ((h * h) / 4) * k1, v + (h / 2) * k2);
          const k4 = push(t + h, x + h * v + ((h * h) / 2) * k2, v + h * k3);
          x += h * v + ((h * h) / 6) * (k1 + k2 + k3);
          v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
          path.push([t + h, x]);
        }
      }
      function size(q) {
        return 3 / Math.hypot(16 - q * q, c.v * q);
      }
      const g = kit.canvas(box, 210, [0, 25, -9.5, 9.5], function (g) {
        g.axes();
        g.line(path, "accent", 1.8);
      });
      const peak = kit.canvas(box, 130, [1, 7, -0.6, 8], function (g) {
        g.line([[1, 0], [7, 0]], "line", 1);
        g.line([[4, 0], [4, 8]], "line", 1);
        g.fn(function (q) {
          return Math.min(20, size(q));
        }, "soft", 2);
        g.dot(w.v, Math.min(7.6, size(w.v)), "warm", 6);
        g.text("4", 4.06, 7, "soft");
      });
      peak.c.style.marginTop = "14px";
      function words() {
        if (c.v === 0 && w.v === 4) {
          return "Resonance. It never stops growing.";
        }
        return "It settles down to a size of " + size(w.v).toFixed(2) + ".";
      }
      function undamped() {
        return c.v === 0 && w.v !== 4 ? "It stays bounded, and you hear it swell and drop." : words();
      }
      function update() {
        solve();
        read.textContent = undamped();
        g.redraw();
        peak.redraw();
      }
      w = kit.slider(box, "your note ω", 1, 7, 0.1, 3, update);
      c = kit.slider(box, "damping c", 0, 2, 0.1, 0, update);
      box.append(read);
      solve();
      read.textContent = undamped();
      kit.button(kit.row(box), "hear the glass", function () {
        kit.stop();
        const loud = [];
        for (let i = 0; i < 100; i++) {
          let top = 0;
          for (let j = 0; j < 160 && i * 24 + j < path.length; j++) {
            top = Math.max(top, Math.abs(path[i * 24 + j][1]));
          }
          loud.push(top);
        }
        kit.tone(660, 0, 4, function (t) {
          return loud[Math.min(99, Math.floor((t / 4) * 100))] / 8;
        });
      });
    },
    questions: [
      { ask: R`Which of these resonate? Pick all.`, options: [R`$x''+16x=3\cos4t$`, R`$x''+16x=3\cos5t$`, R`$x''+49x=\cos7t$`], right: [0, 2], why: R`Compare the forcing frequency to $\sqrt{16}=4$ and $\sqrt{49}=7$.` },
      { ask: R`$x''+36x=2\cos\omega t$. Which $\omega$ gives resonance?`, number: [6], why: R`$\sqrt{36}=6$.` },
      { ask: R`$2x''+50x=\cos\omega t$. Which $\omega$ gives resonance?`, number: [5], why: R`Divide by 2 first: $x''+25x$, so $\sqrt{25}=5$.` },
      { ask: "At resonance with no damping, which term makes it grow?", options: [R`$e^{4t}$`, R`$t\sin4t$`, R`$\cos4t$`], right: 1, why: R`The $t$ in front keeps stretching the sine.` },
      { ask: R`Sing at 4, but with damping: $x''+x'+16x=3\cos4t$. Does it grow forever?`, options: YESNO, right: 1, why: "It gets big, but damping holds it to a fixed size." },
      { ask: R`On paper: check that $x=\tfrac38\,t\sin4t$ solves $x''+16x=3\cos4t$.`, why: R`$x''=3\cos4t-6t\sin4t$ and $16x=6t\sin4t$. They add to $3\cos4t$.` }
    ]
  },
  {
    id: "chords",
    title: "Chords are vectors",
    topics: "independence, span, basis",
    intro: R`<p>Use four notes as slots: (C, E, G, B). A chord gets a 1 for each note it has.</p>
      <p>C major $=(1,1,1,0)$, E minor $=(0,1,1,1)$, Cmaj7 $=(1,1,1,1)$.</p>`,
    caption: "Green is your mix of C major and E minor. The outlines are Cmaj7. Try to fill all four exactly.",
    play(box) {
      const C = [1, 1, 1, 0];
      const E = [0, 1, 1, 1];
      const keys = [60, 64, 67, 71];
      let a;
      let b;
      function mix() {
        return C.map(function (v, i) {
          return a.v * v + b.v * E[i];
        });
      }
      const read = kit.el("div", "read");
      const g = kit.canvas(box, 210, [0, 4, -0.35, 2.2], function (g) {
        mix().forEach(function (v, i) {
          g.p.fillStyle = kit.color("accent");
          g.p.fillRect(g.X(i + 0.25), g.Y(v), g.X(0.5), g.Y(0) - g.Y(v));
          g.p.strokeStyle = kit.color("ink");
          g.p.lineWidth = 1.5;
          g.p.strokeRect(g.X(i + 0.25), g.Y(1), g.X(0.5), g.Y(0) - g.Y(1));
          g.text("CEGB"[i], i + 0.5, -0.25, "ink", "center");
        });
      });
      function update() {
        const m = mix();
        const off = m.reduce(function (s, v) {
          return s + Math.abs(v - 1);
        }, 0);
        read.textContent = "mix = (" + m.map(function (v) { return v.toFixed(1); }).join(", ") + "), off by " + off.toFixed(1);
        g.redraw();
      }
      a = kit.slider(box, "C major", 0, 1, 0.1, 1, update);
      b = kit.slider(box, "E minor", 0, 1, 0.1, 0, update);
      box.append(read);
      const row = kit.row(box);
      function chord(w) {
        kit.stop();
        keys.forEach(function (k, i) {
          if (w[i] > 0) {
            kit.tone(kit.midi(k), 0, 1.6, function (t) {
              return 0.5 * w[i] * Math.exp(-1.5 * t);
            });
          }
        });
      }
      kit.button(row, "hear your mix", function () { chord(mix()); });
      kit.button(row, "hear Cmaj7", function () { chord([1, 1, 1, 1]); });
      read.textContent = "mix = (1.0, 1.0, 1.0, 0.0), off by 1.0";
    },
    questions: [
      { ask: "Are C major and E minor independent?", options: YESNO, right: 0, why: "Neither one is a multiple of the other." },
      { ask: R`Can those two chords span $\mathbb R^4$?`, options: YESNO, right: 1, why: R`You need at least 4 vectors to span $\mathbb R^4$.` },
      { ask: "Is Cmaj7 in the span of C major and E minor?", options: YESNO, right: 1, why: R`Slot C forces $a=1$ and slot B forces $b=1$. Then slot E gives $1+1=2$, not 1.` },
      { ask: "What is the dimension of the span of all three chords?", number: [3], why: "They are independent, so each one adds a dimension." },
      { ask: R`Are those three chords a basis for $\mathbb R^4$?`, options: YESNO, right: 1, why: "A basis needs exactly 4 vectors. Three can't span." },
      { ask: R`Five different chords in this $\mathbb R^4$. Can they be independent?`, options: YESNO, right: 1, why: "5 vectors in 4 slots are always dependent." },
      { ask: R`The 7 triads of C major, in all 12 notes ($\mathbb R^{12}$), are independent. What is the dimension of their span?`, number: [7], why: R`7 independent vectors span 7 dimensions, so they don't fill $\mathbb R^{12}$.` },
      { ask: R`On paper: the count rule for $k$ vectors in $\mathbb R^n$. What happens when $k\gt n$, $k\lt n$ and $k=n$?`, why: R`$k\gt n$: always dependent. $k\lt n$: can't span. $k=n$: check the determinant. Nonzero means basis.` }
    ]
  },
  {
    id: "subspaces",
    title: "Which musical sets are subspaces?",
    topics: "subspace tests, dimension",
    intro: R`<p>Test zero first, then adding, then scaling. Dimension is slots minus independent rules.</p>
      <p>The set below is three pitches where the middle one is exactly halfway: $x-2y+z=0$.</p>`,
    caption: "Moving all three up together never breaks the rule. Neither does stretching them.",
    play(box) {
      let x;
      let y;
      let z;
      const read = kit.el("div", "read");
      const g = kit.canvas(box, 190, [0, 4, -13, 13], function (g) {
        g.line([[0, 0], [4, 0]], "line", 1);
        const p = [x.v, y.v, z.v];
        const good = p[0] - 2 * p[1] + p[2] === 0;
        g.line([[1, p[0]], [2, p[1]], [3, p[2]]], good ? "accent" : "warm", 2);
        p.forEach(function (v, i) {
          g.dot(i + 1, v, good ? "accent" : "warm", 8);
        });
      });
      function update() {
        const r = x.v - 2 * y.v + z.v;
        read.textContent = "x − 2y + z = " + r + (r === 0 ? ", in the set" : ", not in the set");
        g.redraw();
      }
      x = kit.slider(box, "x", -12, 12, 1, -4, update);
      y = kit.slider(box, "y", -12, 12, 1, 2, update);
      z = kit.slider(box, "z", -12, 12, 1, 4, update);
      box.append(read);
      read.textContent = "x − 2y + z = -4, not in the set";
      const row = kit.row(box);
      kit.button(row, "hear them", function () {
        kit.stop();
        [x.v, y.v, z.v].forEach(function (v, i) {
          kit.pluck(62 + v, i * 0.4, 0.7);
        });
      });
      kit.button(row, "add (1, 1, 1)", function () {
        if (Math.max(x.v, y.v, z.v) < 12) {
          x.v += 1;
          y.v += 1;
          z.v += 1;
        }
        update();
      });
    },
    questions: [
      { ask: R`Dimension of $\{(x,y,z): x-2y+z=0\}$?`, number: [2], why: "3 slots minus 1 rule." },
      { ask: R`Four volume changes that cancel: $a+b+c+d=0$. Dimension?`, number: [3], why: "4 slots minus 1 rule." },
      { ask: R`Four volumes that total 10: $a+b+c+d=10$. Subspace?`, options: YESNO, right: 1, why: R`Zero fails, because $0\ne10$.` },
      { ask: R`Loudness pairs with $a\ge0$ and $b\ge0$. Which test fails?`, options: ["zero", "adding", "scaling", "none"], right: 2, why: R`$-1\cdot(1,1)=(-1,-1)$ leaves the set.` },
      { ask: R`Pitch slides $p(t)$ in $P_3$ that start at 0, so $p(0)=0$. Dimension?`, number: [3], why: R`$P_3$ has 4 slots, minus 1 rule. Basis: $t,\ t^2,\ t^3$.` },
      { ask: R`How alike 3 sounds are, as a symmetric $3\times3$ matrix. Dimension?`, number: [6], why: "Three on the diagonal, three above it." },
      { ask: "Same, but with zeros on the diagonal. Dimension?", number: [3], why: "Only the three above the diagonal are free." },
      { ask: R`On paper: find a basis for $x-2y+z=0$.`, why: R`$x=2y-z$, so $\{(2,1,0),\,(-1,0,1)\}$. Other bases are fine too.` }
    ]
  },
  {
    id: "transpose",
    title: "Why a song in a new key is the same song",
    topics: "linear maps, kernel, rank-nullity",
    intro: R`<p>A melody is a list of pitches. Your ear mostly keeps the steps between them.</p>
      <p>Linear maps send $\vec 0$ to $\vec 0$, and have no products, squares or absolute values of the variables.</p>`,
    caption: "Change the key. Every pitch changes, and the steps stay the same.",
    play(box) {
      const tune = [0, 4, 7, 5, 4, 2, 0];
      let k;
      let flip = 1;
      const read = kit.el("div", "read");
      function notes() {
        return tune.map(function (n) {
          return flip * n + k.v;
        });
      }
      const g = kit.canvas(box, 210, [0, 8, -16, 16], function (g) {
        g.line([[0, 0], [8, 0]], "line", 1);
        const p = notes();
        g.line(p.map(function (v, i) { return [i + 1, v]; }), "line", 1.5);
        p.forEach(function (v, i) {
          g.dot(i + 1, v, "accent", 8);
        });
      });
      function update() {
        const p = notes();
        const s = p.slice(1).map(function (v, i) {
          return v - p[i];
        });
        read.innerHTML = "pitches: " + p.join(", ") + "<br>steps: " + s.join(", ");
        g.redraw();
      }
      k = kit.slider(box, "key change", -8, 8, 1, 0, update);
      box.append(read);
      read.innerHTML = "pitches: 0, 4, 7, 5, 4, 2, 0<br>steps: 4, 3, -2, -1, -2, -2";
      const row = kit.row(box);
      kit.button(row, "hear it", function () {
        kit.stop();
        notes().forEach(function (v, i) {
          kit.pluck(64 + v, i * 0.3, 0.55);
        });
      });
      kit.button(row, "flip it upside down", function () {
        flip = -flip;
        update();
      });
    },
    questions: [
      { ask: R`Move up 5: $T(x,y,z)=(x+5,\,y+5,\,z+5)$`, options: ["linear", "not linear"], right: 1, why: R`$T(\vec 0)=(5,5,5)$.` },
      { ask: R`Flip: $T(x,y,z)=(-x,-y,-z)$`, options: ["linear", "not linear"], right: 0, why: "It's just multiplying by −1." },
      { ask: R`Steps: $T(x,y,z)=(y-x,\ z-y)$`, options: ["linear", "not linear"], right: 0, why: "Only sums of multiples of the variables." },
      { ask: R`Ring modulator: $T(x,y)=(xy,\ x)$`, options: ["linear", "not linear"], right: 1, why: R`The product $xy$ breaks it.` },
      { ask: R`Rectifier: $T(x,y)=(|x|,|y|)$`, options: ["linear", "not linear"], right: 1, why: R`$T(-\vec v)\ne -T(\vec v)$. It passes the zero test, so zero alone isn't enough.` },
      { ask: R`Mid/side stereo: $T(L,R)=(L+R,\ L-R)$. Determinant of its matrix?`, number: [-2], why: R`$\begin{pmatrix}1&1\\1&-1\end{pmatrix}$ has determinant $-2$. Not zero, so you can get left and right back.` },
      { ask: "For the steps map, what is the dimension of the kernel?", number: [1], why: R`The kernel is the span of $(1,1,1)$, which is shifting every note by the same amount.` },
      { ask: "On paper: write the standard matrix of the steps map and check rank-nullity.", why: R`$\begin{pmatrix}-1&1&0\\0&-1&1\end{pmatrix}$, from $\mathbb R^3$ to $\mathbb R^2$. Rank 2 plus nullity 1 is 3. A key change adds a kernel vector, so the steps don't move.` }
    ]
  },
  {
    id: "sort",
    title: "Sort the equations",
    topics: "separable, linear, first order solving",
    intro: R`<p>Separable: $y'=f(t)\,g(y)$. Linear: $y$ and $y'$ only to the first power, never inside anything.</p>`,
    caption: "Tap anywhere to start a solution there.",
    play(box) {
      const eqs = [
        ["a note dying out", function (t, y) { return -2 * y; }],
        ["tension chasing a line", function (t, y) { return t - y; }],
        ["excitement feeding itself", function (t, y) { return y * y * Math.cos(t); }],
        ["learning a piece", function (t, y) { return y * (2 - y); }]
      ];
      const names = ["y′ = −2y", "y′ = t − y", "y′ = y² cos t", "y′ = y(2 − y)"];
      let pick = 1;
      let starts = [[0, 3]];
      const read = kit.el("div", "read");
      const g = kit.canvas(box, 280, [0, 7, -3, 5], function (g) {
        function F(p) {
          return [1, eqs[pick][1](p[0], p[1])];
        }
        kit.arrows(g, F);
        starts.forEach(function (s) {
          const back = kit.follow(function (p) {
            const f = F(p);
            return [-f[0], -f[1]];
          }, s, s[0]);
          g.line(back, "accent", 2);
          g.line(kit.follow(F, s, 7 - s[0]), "accent", 2.5);
          g.dot(s[0], s[1], "warm", 5);
        });
      });
      g.click(function (x, y) {
        starts.push([x, y]);
        g.redraw();
      });
      const row = kit.row(box);
      eqs.forEach(function (e, i) {
        kit.button(row, e[0], function () {
          pick = i;
          starts = [];
          read.textContent = names[i];
          g.redraw();
        });
      });
      read.textContent = names[1];
      box.append(read);
    },
    questions: [
      [R`$y'=-2y$`, [0, 1], "Both."],
      [R`$y'=t-y$`, [1], "Linear only. A difference can't be split into a product."],
      [R`$y'=y^2\cos t$`, [0], R`Separable only. $y^2$ isn't linear.`],
      [R`$y'=0.1\,y(10-y)$`, [0], R`Separable only. Multiply it out and there's a $y^2$.`],
      [R`$t\,y'+y=\sin t$`, [1], R`Linear only. The $t$ in front of $y'$ is fine.`],
      [R`$y'=t+y^2$`, [2], "Neither."],
      [R`$y'=e^{t+y}$`, [0], R`Separable only, since $e^{t+y}=e^te^y$.`]
    ].map(function (q) {
      return { ask: q[0] + " Pick all that fit.", options: ["separable", "linear", "neither"], right: q[1], why: q[2] };
    }).concat([
      { ask: R`On paper: solve $y'=t-y$, $y(0)=3$ with an integrating factor.`, why: R`$\mu=e^t$, so $(e^ty)'=te^t$ and $e^ty=te^t-e^t+C$ with $C=4$. $$y=t-1+4e^{-t}$$` },
      { ask: R`On paper: solve $y'=y^2\cos t$, $y(0)=\tfrac12$.`, why: R`$-\frac1y=\sin t+C$ with $C=-2$. $$y=\frac{1}{2-\sin t}$$` }
    ])
  },
  {
    id: "models",
    title: "Name that model",
    topics: "decay, logistic, predator-prey",
    intro: R`<p>A song going viral: $L'=0.4L\left(1-\frac{L}{900}\right)$. $L$ is how many people listen.</p>`,
    caption: "Start anywhere above zero and it ends up in the same place.",
    play(box) {
      let n;
      const g = kit.canvas(box, 220, [0, 20, -80, 1500], function (g) {
        g.axes();
        g.line([[0, 900], [20, 900]], "line", 1);
        g.text("900", 19.8, 925, "soft", "right");
        g.fn(function (t) {
          return (900 * n.v) / (n.v + (900 - n.v) * Math.exp(-0.4 * t));
        }, "accent", 2.5);
      });
      n = kit.slider(box, "listeners at the start", 10, 1400, 10, 30, function () {
        g.redraw();
      });
    },
    questions: [
      { ask: R`A song going viral: $L'=0.4L\left(1-\frac{L}{900}\right)$. What is this model?`, options: ["exponential", "logistic", "predator-prey"], right: 1, why: "It grows, then levels off at a limit." },
      { ask: R`Same song, $L(0)=1200$. Where does $L$ end up?`, number: [900], why: "It falls to the limit. Starting above or below, it goes to 900." },
      { ask: R`At what $L$ does it grow fastest?`, number: [450], why: "Half of the limit." },
      { ask: R`Owls and mice: $x'=-2x+xy$, $y'=3y-xy$. Which is the predator?`, options: [R`$x$`, R`$y$`], right: 0, why: R`$x$ dies out alone, from $-2x$. Meeting $y$ helps it, from $+xy$.` },
      { ask: R`Their equilibrium that isn't $(0,0)$, as x, y?`, number: [3, 2], why: R`$x(-2+y)=0$ gives $y=2$. $y(3-x)=0$ gives $x=3$.` },
      { ask: R`Memory for a tune halves every 5 minutes and starts at 20. What is $M(15)$?`, number: [2.5], why: R`Three halvings: $20\to10\to5\to2.5$. Here $k=\frac{\ln2}{5}$.` }
    ]
  },
  {
    id: "string",
    title: "A plucked string",
    topics: "second order equations, damping",
    intro: R`<p>$y''+b\,y'+25y=0$. The $b$ is damping. The 25 is the string pulling back.</p>`,
    caption: "Raise b until the string stops ringing. That happens when the roots turn real.",
    play(box) {
      let b;
      const read = kit.el("div", "read");
      function y(t) {
        const d = b.v * b.v - 100;
        const a = -b.v / 2;
        if (d < 0) {
          const w = Math.sqrt(-d) / 2;
          return Math.exp(a * t) * (Math.cos(w * t) - (a / w) * Math.sin(w * t));
        }
        if (d === 0) {
          return (1 - a * t) * Math.exp(a * t);
        }
        const r = a + Math.sqrt(d) / 2;
        const s = a - Math.sqrt(d) / 2;
        return (s * Math.exp(r * t) - r * Math.exp(s * t)) / (s - r);
      }
      const g = kit.canvas(box, 220, [0, 5, -1.1, 1.1], function (g) {
        g.axes();
        g.fn(y, "accent", 2);
      });
      function words() {
        const d = b.v * b.v - 100;
        if (d < 0) {
          return "roots " + (-b.v / 2).toFixed(1) + " ± " + (Math.sqrt(-d) / 2).toFixed(2) + "i, " + (b.v === 0 ? "rings forever" : "rings and fades");
        }
        if (d === 0) {
          return "one root, −5, twice. It fades with no ringing";
        }
        return "roots " + ((-b.v + Math.sqrt(d)) / 2).toFixed(2) + " and " + ((-b.v - Math.sqrt(d)) / 2).toFixed(2) + ", fades with no ringing";
      }
      function update() {
        read.textContent = words();
        g.redraw();
      }
      b = kit.slider(box, "damping b", 0, 14, 0.5, 1, update);
      box.append(read);
      read.textContent = words();
      const row = kit.row(box);
      kit.button(row, "pluck it", function () {
        kit.stop();
        const d = 100 - b.v * b.v;
        const f = d > 0 ? 44 * Math.sqrt(d) / 2 : 60;
        kit.tone(Math.max(60, f), 0, 2.5, function (t) {
          return d > 0 ? 0.9 * Math.exp((-b.v / 2) * t) : 0.9 * Math.exp(-25 * t);
        });
      });
    },
    questions: [
      { ask: R`$y''+25y=0$`, options: ["rings forever", "rings and fades", "fades, no ringing"], right: 0, why: R`Roots $\pm5i$. $y=c_1\cos5t+c_2\sin5t$.` },
      { ask: R`$y''+10y'+25y=0$`, options: ["rings forever", "rings and fades", "fades, no ringing"], right: 2, why: R`Root $-5$ twice. $y=(c_1+c_2t)e^{-5t}$.` },
      { ask: R`$y''+6y'+5y=0$`, options: ["rings forever", "rings and fades", "fades, no ringing"], right: 2, why: R`Roots $-1$ and $-5$. $y=c_1e^{-t}+c_2e^{-5t}$.` },
      { ask: R`The roots of $r^2+6r+25=0$ are $\alpha\pm\beta i$. Type α, β.`, number: [-3, 4], why: R`$\frac{-6\pm\sqrt{36-100}}{2}=-3\pm4i$.` },
      { ask: R`On paper: solve $y''+6y'+25y=0$, $y(0)=2$, $y'(0)=2$.`, why: R`$c_1=2$, and $-3c_1+4c_2=2$ gives $c_2=2$. $$y=2e^{-3t}(\cos4t+\sin4t)$$` },
      { ask: R`On paper: let $x_1=y$, $x_2=y'$ and write that string as $\vec x\,'=A\vec x$.`, why: R`$A=\begin{pmatrix}0&1\\-25&-6\end{pmatrix}$. Its eigenvalues are the same numbers, $-3\pm4i$.` }
    ]
  },
  {
    id: "drummers",
    title: "Two drummers lock in",
    topics: "real eigenvalues, long run",
    intro: R`<p>$x_1$ and $x_2$ are how far ahead of the beat each drummer is. Each one drifts toward the other.</p>
      $$\vec x\,'=\begin{pmatrix}-1&1\\1&-1\end{pmatrix}\vec x$$`,
    caption: "They end up together. Listen for whether they end up on the beat. Drummers are left and right, the beat is the low click.",
    play(box) {
      let a;
      let b;
      const read = kit.el("div", "read");
      function at(t) {
        const m = (a.v + b.v) / 2;
        const d = ((a.v - b.v) / 2) * Math.exp(-2 * t);
        return [m + d, m - d];
      }
      const g = kit.canvas(box, 210, [0, 3, -9, 9], function (g) {
        g.axes();
        g.fn(function (t) { return at(t)[0]; }, "accent", 2.5);
        g.fn(function (t) { return at(t)[1]; }, "warm", 2.5);
      });
      function update() {
        const m = (a.v + b.v) / 2;
        read.textContent = "both settle at " + m + (m === 0 ? ", on the beat" : ", off the beat");
        g.redraw();
      }
      a = kit.slider(box, "drummer 1 starts", -8, 8, 1, 6, update);
      b = kit.slider(box, "drummer 2 starts", -8, 8, 1, 2, update);
      box.append(read);
      read.textContent = "both settle at 4, off the beat";
      const row = kit.row(box);
      kit.button(row, "hear them", function () {
        kit.stop();
        function tick(f, when, pan) {
          kit.tone(f, when, 0.07, function (t) {
            return Math.exp(-45 * t);
          }, pan);
        }
        for (let i = 0; i < 10; i++) {
          const x = at(i * 0.2);
          const beat = 0.3 + i * 0.6;
          tick(180, beat, 0);
          tick(900, beat - x[0] * 0.025, -0.8);
          tick(1250, beat - x[1] * 0.025, 0.8);
        }
      });
    },
    questions: [
      { ask: "The two eigenvalues, any order?", number: [0, -2], anyOrder: true, why: R`$(\lambda+1)^2-1=\lambda^2+2\lambda=0$.` },
      { ask: R`Which eigenvector goes with $\lambda=-2$?`, options: [R`$(1,1)$`, R`$(1,-1)$`, R`$(1,0)$`], right: 1, why: "That direction is disagreement, and −2 makes it die out." },
      { ask: R`Is $A$ invertible?`, options: YESNO, right: 1, why: "0 is an eigenvalue, so the determinant is 0." },
      { ask: R`Start at $(6,2)$. What does $\vec x$ approach?`, number: [4, 4], why: "They agree, but both are 4 ahead of the beat." },
      { ask: R`On paper: solve it with $\vec x(0)=(6,2)$.`, why: R`$c_1+c_2=6$ and $c_1-c_2=2$, so $c_1=4$, $c_2=2$. $$\vec x=4\begin{pmatrix}1\\1\end{pmatrix}+2e^{-2t}\begin{pmatrix}1\\-1\end{pmatrix}$$` }
    ]
  },
  {
    id: "fade",
    title: "A tone that rings and fades",
    topics: "complex eigenvalues",
    intro: R`<p>For $\lambda=\alpha\pm\beta i$, one part sets the fade and the other sets the pitch.</p>
      $$\vec x\,'=\begin{pmatrix}\alpha&-\beta\\\beta&\alpha\end{pmatrix}\vec x$$`,
    caption: "Tap the plane to start somewhere else. The sound is the same path.",
    play(box) {
      let a;
      let b;
      let start = [3, 1];
      const read = kit.el("div", "read");
      const g = kit.canvas(box, 320, [-7, 7, -4.5, 4.5], function (g) {
        const F = sys(a.v, -b.v, b.v, a.v);
        g.axes();
        kit.arrows(g, F);
        g.line(kit.follow(F, start, 12), "accent", 2.2);
        g.dot(start[0], start[1], "warm", 6);
      });
      function update() {
        read.textContent = a.v < 0 ? "spirals in to 0" : a.v > 0 ? "spirals out, gets louder" : "goes around forever, same size";
        g.redraw();
      }
      a = kit.slider(box, "α", -1, 0.5, 0.1, -0.3, update);
      b = kit.slider(box, "β", 1, 6, 0.5, 2, update);
      box.append(read);
      read.textContent = "spirals in to 0";
      g.click(function (x, y) {
        start = [x, y];
        g.redraw();
      });
      kit.button(kit.row(box), "hear it", function () {
        kit.stop();
        kit.tone(110 * b.v, 0, 3, function (t) {
          const s = a.v > 0 ? 0.15 : 0.8;
          return s * Math.exp(a.v * t * 2);
        });
      });
    },
    questions: [
      { ask: R`$A=\begin{pmatrix}-1&-2\\2&-1\end{pmatrix}$. Eigenvalues $\alpha\pm\beta i$. Type α, β.`, number: [-1, 2], why: R`$(\lambda+1)^2+4=0$, so $\lambda=-1\pm2i$.` },
      { ask: "Long run for that system?", options: [R`goes to $\vec 0$`, "same size forever", "grows"], right: 0, why: R`$e^{-t}$ shrinks everything.` },
      { ask: R`If both $-1$s became 0?`, options: [R`goes to $\vec 0$`, "same size forever", "grows"], right: 1, why: "No real part means no fade." },
      { ask: R`Which one is an eigenvector for $-1+2i$?`, options: [R`$(1,-i)$`, R`$(1,i)$`, R`$(1,1)$`], right: 0, why: R`The top row of $A-\lambda I$ gives $-2i\,a-2b=0$, so $b=-i\,a$.` },
      { ask: R`On paper: solve it with $\vec x(0)=(3,1)$.`, why: R`$\vec p=(1,0)$ and $\vec q=(0,-1)$, then $c_1=3$, $c_2=-1$. $$\vec x=e^{-t}\begin{pmatrix}3\cos2t-\sin2t\\3\sin2t+\cos2t\end{pmatrix}$$` }
    ]
  },
  {
    id: "defective",
    title: "One eigenvector short",
    topics: "repeated eigenvalues, defective matrices",
    intro: R`<p>Sometimes a repeated eigenvalue brings only one eigenvector, and you have to build the second solution.</p>
      $$\vec x\,'=\begin{pmatrix}-3&1\\-1&-1\end{pmatrix}\vec x$$`,
    caption: "Tap to drop a start point. Every path ends up hugging the same line, the one eigenvector.",
    play(box) {
      let starts = [[-4, 2], [3, -3]];
      const F = sys(-3, 1, -1, -1);
      const g = kit.canvas(box, 320, [-7, 7, -4.5, 4.5], function (g) {
        g.axes();
        kit.arrows(g, F);
        g.line([[-4.5, -4.5], [4.5, 4.5]], "soft", 1);
        starts.forEach(function (s) {
          g.line(kit.follow(F, s, 8), "accent", 2.2);
          g.dot(s[0], s[1], "warm", 5);
        });
      });
      g.click(function (x, y) {
        starts.push([x, y]);
        g.redraw();
      });
      kit.button(kit.row(box), "clear", function () {
        starts = [];
        g.redraw();
      });
    },
    questions: [
      { ask: "The eigenvalue?", number: [-2], why: R`$\lambda^2+4\lambda+4=(\lambda+2)^2$.` },
      { ask: "Algebraic multiplicity, geometric multiplicity?", number: [2, 1], why: "It's a double root with one eigenvector, so the matrix is defective." },
      { ask: R`The eigenvector $\vec k$?`, options: [R`$(1,1)$`, R`$(1,-1)$`, R`$(0,1)$`], right: 0, why: R`$A+2I=\begin{pmatrix}-1&1\\-1&1\end{pmatrix}$, so $a=b$.` },
      { ask: R`Long run, even with that $t$ in the solution?`, options: [R`goes to $\vec 0$`, "blows up"], right: 0, why: R`$e^{-2t}$ shrinks faster than $t$ grows.` },
      { ask: R`On paper: find $\vec p$ with $(A+2I)\vec p=\vec k$, then write the general solution.`, why: R`$-p_1+p_2=1$, so $\vec p=(0,1)$ works. $$\vec x=c_1e^{-2t}\begin{pmatrix}1\\1\end{pmatrix}+c_2e^{-2t}\left[t\begin{pmatrix}1\\1\end{pmatrix}+\begin{pmatrix}0\\1\end{pmatrix}\right]$$` }
    ]
  },
  {
    id: "ears",
    title: "Sound in one ear",
    topics: "nonhomogeneous systems, variation of parameters",
    intro: R`<p>Two linked cells, one per ear. Each one leaks and gets a push from the other.</p>
      $$\vec x\,'=\begin{pmatrix}-2&1\\1&-2\end{pmatrix}\vec x+\vec f$$`,
    caption: "Use headphones. Set ear 2 to zero and it still responds, because ear 1 pushes it.",
    play(box) {
      let a;
      let b;
      const read = kit.el("div", "read");
      function rest() {
        return [(2 * a.v + b.v) / 3, (a.v + 2 * b.v) / 3];
      }
      function path(i) {
        return function (t) {
          const r = rest();
          const s = (-(r[0] + r[1]) / 2) * Math.exp(-t);
          const d = (-(r[0] - r[1]) / 2) * Math.exp(-3 * t);
          return r[i] + s + (i ? -d : d);
        };
      }
      const g = kit.canvas(box, 210, [0, 6, -0.4, 4.4], function (g) {
        g.axes();
        g.fn(path(0), "accent", 2.5);
        g.fn(path(1), "warm", 2.5);
      });
      function update() {
        const r = rest();
        read.textContent = "ear 1 settles at " + r[0].toFixed(2) + ", ear 2 at " + r[1].toFixed(2);
        g.redraw();
      }
      a = kit.slider(box, "sound in ear 1", 0, 4, 0.5, 4, update);
      b = kit.slider(box, "sound in ear 2", 0, 4, 0.5, 0, update);
      box.append(read);
      read.textContent = "ear 1 settles at 2.67, ear 2 at 1.33";
      kit.button(kit.row(box), "hear the two cells", function () {
        kit.stop();
        [0, 1].forEach(function (i) {
          const f = path(i);
          kit.tone(330, 0, 3, function (t) {
            return f(t * 2) / 5;
          }, i ? 1 : -1);
        });
      });
    },
    questions: [
      { ask: "The two eigenvalues, any order?", number: [-1, -3], anyOrder: true, why: R`$(\lambda+2)^2-1=0$. Eigenvectors are $(1,1)$ and $(1,-1)$.` },
      { ask: R`Order for $\vec x_p=\Phi\int\Phi^{-1}\vec f\,dt$. What comes first?`, options: [R`integrate $\vec f$`, R`$\Phi^{-1}$ times $\vec f$`, R`$\Phi$ times $\vec f$`], right: 1, why: R`$\Phi^{-1}\vec f$, then integrate, then multiply by $\Phi$.` },
      { ask: R`With $\vec f=(4,0)$, where do the cells settle? Fractions are fine.`, number: [8 / 3, 4 / 3], why: R`$\vec x_p=\left(\frac83,\frac43\right)$, and both exponentials die out.` },
      { ask: R`On paper: do the whole variation of parameters with $\vec f=(4,0)$.`, why: R`$$\Phi=\begin{pmatrix}e^{-t}&e^{-3t}\\e^{-t}&-e^{-3t}\end{pmatrix},\quad \Phi^{-1}\vec f=\begin{pmatrix}2e^t\\2e^{3t}\end{pmatrix}$$ Integrate to get $\left(2e^t,\ \frac23e^{3t}\right)$, then multiply by $\Phi$. $$\vec x_p=\begin{pmatrix}2+\frac23\\2-\frac23\end{pmatrix}=\begin{pmatrix}8/3\\4/3\end{pmatrix}$$` }
    ]
  }
];
