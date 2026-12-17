const main = document.getElementById("main");
const mode = document.getElementById("mode");
const root = document.documentElement;
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem("hear-linear") || "{}");
} catch (e) {
  saved = {};
}

function save() {
  try {
    localStorage.setItem("hear-linear", JSON.stringify(saved));
  } catch (e) {
    // private window, scores just won't be kept
  }
}

function setMode(night) {
  root.classList.toggle("night", night);
  mode.textContent = night ? "day" : "night";
  kit.drawn.forEach(function (g) {
    g.redraw();
  });
}

function math(node) {
  renderMathInElement(node, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false }
    ]
  });
}

function toNumber(s) {
  const t = s.trim().replace("−", "-");
  const m = t.match(/^(-?\d*\.?\d+)\s*(?:\/\s*(\d*\.?\d+))?$/);
  if (!m) {
    return NaN;
  }
  return Number(m[1]) / (m[2] ? Number(m[2]) : 1);
}

function question(q, id, page) {
  const box = kit.el("div", "q");
  box.append(kit.el("p", "", q.ask));
  const say = kit.el("div", "say");
  say.setAttribute("aria-live", "polite");
  let misses = 0;
  let done = false;

  function settle(ok) {
    if (done) {
      return;
    }
    if (ok || misses === 1) {
      done = true;
      say.className = "say " + (ok ? "yes" : "no");
      say.innerHTML = (ok ? "Yes. " : "Not this time. ") + q.why;
      saved[page.id] = saved[page.id] || {};
      if (saved[page.id][id] === undefined) {
        saved[page.id][id] = ok && misses === 0 ? 1 : 0;
      }
      save();
      math(say);
    } else {
      misses = 1;
      say.className = "say no";
      say.textContent = "Not yet. One more try.";
    }
  }

  if (q.options) {
    const many = Array.isArray(q.right);
    const row = kit.el("div", "opts");
    const picks = q.options.map(function (text, i) {
      const b = kit.el("button", "", text);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        if (done) {
          return;
        }
        if (many) {
          b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
          return;
        }
        picks.forEach(function (p) {
          p.setAttribute("aria-pressed", String(p === b));
        });
        settle(i === q.right);
      });
      row.append(b);
      return b;
    });
    box.append(row);
    if (many) {
      kit.button(kit.row(box), "check", function () {
        const on = picks.map(function (p) {
          return p.getAttribute("aria-pressed") === "true";
        });
        settle(on.every(function (v, i) {
          return v === q.right.includes(i);
        }));
      });
    }
  } else if (q.number) {
    const form = kit.el("form", "row");
    const input = kit.el("input");
    input.type = "text";
    input.autocomplete = "off";
    input.setAttribute("aria-label", "your answer");
    input.placeholder = q.number.length > 1 ? "like 1, 2" : "a number";
    const go = kit.el("button", "link", "check");
    form.append(input, go);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const got = input.value.replace(/[()]/g, "").split(",").map(toNumber);
      if (got.some(isNaN)) {
        say.className = "say no";
        say.textContent = "Type numbers, like 3, 0.5 or 8/3.";
        return;
      }
      const want = q.number.slice();
      if (q.anyOrder) {
        got.sort(function (a, b) { return a - b; });
        want.sort(function (a, b) { return a - b; });
      }
      settle(got.length === want.length && got.every(function (v, i) {
        return Math.abs(v - want[i]) < 0.01;
      }));
    });
    box.append(form);
  } else {
    const row = kit.row(box);
    const b = kit.button(row, "I wrote mine on paper, show the answer", function () {
      b.remove();
      say.className = "say work";
      say.innerHTML = q.why;
      math(say);
    });
  }
  box.append(say);
  return box;
}

function score(page) {
  const graded = page.questions.filter(function (q) {
    return q.options || q.number;
  }).length;
  const s = saved[page.id];
  if (!s) {
    return "";
  }
  const right = Object.values(s).reduce(function (a, b) {
    return a + b;
  }, 0);
  return right + " of " + graded + " first try";
}

// Twelve workbooks with different numbers. Each click opens one you haven't had yet.
const VERSIONS = 12;

function pdf(kind, version) {
  return version === 1 ? kind + ".pdf" : "versions/" + kind + "-" + version + ".pdf";
}

function workbooks() {
  const box = kit.el("div");
  const line = kit.el("p", "", "Rather write by hand? ");
  const open = kit.el("a", "", "Get a workbook");
  const keys = kit.el("p");
  open.target = "_blank";
  line.append(open, ". Every click gives you new numbers.");
  box.append(line, keys);

  function ready() {
    let left = saved.deck || [];
    if (!left.length) {
      for (let v = 1; v <= VERSIONS; v++) {
        if (v !== saved.version) {
          left.push(v);
        }
      }
      saved.deck = left;
    }
    open.dataset.version = left[Math.floor(Math.random() * left.length)];
    open.href = pdf("workbook", Number(open.dataset.version));
    keys.innerHTML = saved.version
      ? "You have version " + saved.version + '. When you finish a page, here is <a target="_blank" href="' + pdf("key", saved.version) + '">its key</a>.'
      : "";
  }

  open.addEventListener("click", function () {
    const version = Number(open.dataset.version);
    saved.version = version;
    saved.deck = saved.deck.filter(function (v) {
      return v !== version;
    });
    save();
    // wait so this click still opens the version it was pointing at
    setTimeout(ready, 0);
  });
  ready();
  return box;
}

function home() {
  main.append(kit.el("h1", "", "Linear algebra you can hear"));
  main.append(kit.el("p", "", "Play with the sound, then do the math. Keep paper next to you."));
  const list = kit.el("ol", "toc");
  PAGES.forEach(function (p, i) {
    const li = kit.el("li");
    li.innerHTML = '<a href="#' + p.id + '"><span>' + (i + 1) + "</span><b>" + p.title + "</b><span>" + score(p) + "</span><small>" + p.topics + "</small></a>";
    list.append(li);
  });
  const all = kit.el("p", "allnotes");
  all.innerHTML = '<a href="#notes">Start with my handwritten notes, all in one place</a>';
  main.append(all);
  main.append(list);
  main.append(workbooks());
  main.append(kit.el("p", "", "The stories are simplified. They are here to make the math stick, not to explain how hearing really works."));
}

function allNotes() {
  document.title = "All my notes";
  main.append(kit.el("h1", "", "All my handwritten notes"));
  main.append(kit.el("p", "", "Every page of notes, in topic order. Tap a title to play with that topic."));
  let count = 0;
  PAGES.forEach(function (p, n) {
    const notes = NOTES[p.id] || [];
    if (!notes.length) {
      return;
    }
    const h = kit.el("h2");
    h.innerHTML = '<a href="#' + p.id + '">' + (n + 1) + ". " + p.title + "</a>";
    main.append(h);
    main.append(kit.el("p", "", "<small>" + p.topics + "</small>"));
    notes.forEach(function (note, i) {
      const link = kit.el("a", "note");
      const img = kit.el("img");
      link.href = note.src;
      img.src = note.src;
      img.alt = "Handwritten notes on " + p.topics + ", page " + (i + 1);
      link.append(img);
      main.append(link);
      count += 1;
    });
  });
  if (!count) {
    main.append(kit.el("p", "", "No notes yet."));
  }
  const nav = kit.el("div", "next");
  nav.append(kit.el("div", "", '<a href="#">all pages</a>'));
  main.append(nav);
  math(main);
}

function show() {
  kit.stop();
  kit.drawn = [];
  main.innerHTML = "";
  const id = location.hash.slice(1);
  const n = PAGES.findIndex(function (p) {
    return p.id === id;
  });
  window.scrollTo(0, 0);
  if (id === "notes") {
    allNotes();
    return;
  }
  if (n < 0) {
    document.title = "Linear algebra you can hear";
    home();
    return;
  }
  const p = PAGES[n];
  document.title = p.title;
  main.append(kit.el("h1", "", p.title));
  main.append(kit.el("div", "", p.intro));
  const fig = kit.el("figure");
  main.append(fig);
  p.play(fig);
  fig.append(kit.el("figcaption", "", "Figure " + (n + 1) + ". " + p.caption));
  main.append(kit.el("h2", "", "Your turn"));
  p.questions.forEach(function (q, i) {
    main.append(question(q, i, p));
  });
  const notes = NOTES[p.id] || [];
  if (notes.length) {
    main.append(kit.el("h2", "", "My handwritten notes"));
    notes.forEach(function (note, i) {
      const link = kit.el("a", "note");
      const img = kit.el("img");
      link.href = note.src;
      img.src = note.src;
      img.alt = "Handwritten notes on " + p.topics + ", page " + (i + 1);
      link.append(img);
      main.append(link);
    });
  }
  const nav = kit.el("div", "next");
  nav.append(kit.el("div", "", '<a href="#">all pages</a>'));
  if (PAGES[n + 1]) {
    nav.append(kit.el("div", "", 'next: <a href="#' + PAGES[n + 1].id + '">' + PAGES[n + 1].title + "</a>"));
  }
  main.append(nav);
  math(main);
  kit.drawn.forEach(function (g) {
    g.redraw();
  });
}

mode.addEventListener("click", function () {
  setMode(!root.classList.contains("night"));
});
window.addEventListener("hashchange", show);
window.addEventListener("resize", function () {
  kit.drawn.forEach(function (g) {
    g.redraw();
  });
});
const hour = new Date().getHours();
setMode(hour < 7 || hour >= 18);
show();
