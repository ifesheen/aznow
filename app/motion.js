/* Micro-interactions. Everything here is decorative: the app works without it. */
(() => {
  "use strict";
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FA = "۰۱۲۳۴۵۶۷۸۹";
  const fa = (v) => String(v).replace(/\d/g, (d) => FA[d]);
  const num = (t) => Number(t.replace(/[۰-۹]/g, (d) => FA.indexOf(d)));
  const stack = []; const bars = new Map(); const segs = new Map();

  function enter(root, path, changed) {
    const main = root.querySelector("main");
    if (changed && main) {
      const back = stack.length > 1 && stack[stack.length - 2] === path;
      back ? stack.pop() : stack.push(path);
      main.classList.add(back ? "enter-back" : "enter");
      [...main.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 7)));
      root.querySelector('.tab[aria-current="page"]')?.classList.add("tab-in");
      if (!reduce()) root.querySelectorAll(".stat b").forEach(countUp);
      if (main.querySelector(".done-mark")) celebrate(main.querySelector(".done-mark"));
    }
    root.querySelectorAll(".progress-bar").forEach((bar) => {
      const key = path + "|" + bar.getAttribute("aria-label"), i = bar.firstElementChild, to = i.style.width;
      const from = changed ? "0%" : bars.get(key) || to; bars.set(key, to);
      i.style.width = from; i.getBoundingClientRect(); requestAnimationFrame(() => (i.style.width = to));
    });
    root.querySelectorAll(".segmented").forEach((s) => {
      const key = s.getAttribute("aria-label"), idx = [...s.querySelectorAll("button")].findIndex((b) => b.getAttribute("aria-selected") === "true");
      const pill = document.createElement("i"); pill.className = "seg-pill"; pill.setAttribute("aria-hidden", "true");
      s.style.setProperty("--n", s.querySelectorAll("button").length);
      pill.style.setProperty("--x", changed ? idx : segs.get(key) ?? idx); segs.set(key, idx);
      s.prepend(pill); pill.getBoundingClientRect(); requestAnimationFrame(() => pill.style.setProperty("--x", idx));
    });
  }
  function countUp(el) {
    const to = num(el.textContent); if (!to) return;
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 700); el.textContent = fa(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(step); };
    el.textContent = fa(0); requestAnimationFrame(step); setTimeout(() => (el.textContent = fa(to)), 900);
  }
  function celebrate(mark) {
    if (reduce()) return;
    for (let k = 0; k < 14; k++) {
      const d = document.createElement("i"); d.className = "spark"; d.setAttribute("aria-hidden", "true");
      const a = (k / 14) * Math.PI * 2, r = 56 + (k % 3) * 16;
      d.style.setProperty("--dx", Math.cos(a) * r + "px"); d.style.setProperty("--dy", Math.sin(a) * r + "px");
      mark.appendChild(d); setTimeout(() => d.remove(), 1200);
    }
  }
  const pop = (el) => { if (!el) return; el.classList.remove("pop"); el.getBoundingClientRect(); el.classList.add("pop"); };

  document.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".btn,.chip,.row,.tile,.choice,.segmented button,.slot,.help-btn,.icon-btn,.size-pick button");
    if (!el || el.disabled || reduce()) return;
    const r = el.getBoundingClientRect(), s = document.createElement("span"), d = Math.max(r.width, r.height) * 2;
    s.className = "rip"; s.setAttribute("aria-hidden", "true");
    Object.assign(s.style, { width: d + "px", height: d + "px", left: e.clientX - r.left - d / 2 + "px", top: e.clientY - r.top - d / 2 + "px" });
    el.appendChild(s); setTimeout(() => s.remove(), 600);
  });
  addEventListener("scroll", () => document.documentElement.classList.toggle("scrolled", scrollY > 6), { passive: true });
  window.Motion = { enter, pop, reduce };
})();
