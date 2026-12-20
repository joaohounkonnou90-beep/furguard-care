/* FurGuard & Care — motion layer (presentation only).
   Counters, word-by-word titles, loading states. Bars that fill are pure CSS (elevate.css).
   Reads the DOM the page already renders; never calls or changes the page's own logic.
   Everything is skipped when the visitor asks for reduced motion. */
(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches) return;
  const T = { counter: 650, counterQuick: 320, wordStep: 45 };
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  /* ---------- 1. Number counters ---------- */
  const NUM = /^(\D*?)(-?[\d,]*\.?\d+)(.*)$/s;
  const last = new WeakMap(); const busy = new WeakSet();
  function parse(txt) {
    const m = NUM.exec(txt.trim()); if (!m) return null;
    const raw = m[2]; const dec = raw.includes(".") ? raw.split(".")[1].length : 0;
    return { pre: m[1], val: parseFloat(raw.replace(/,/g, "")), dec, comma: raw.includes(","), suf: m[3] };
  }
  const fmt = (p, v) => p.pre + (p.comma
    ? v.toLocaleString("en-US", { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec })
    : v.toFixed(p.dec)) + p.suf;
  function count(el, quick) {
    if (busy.has(el)) return;
    const p = parse(el.textContent); if (!p || !isFinite(p.val)) return;
    const from = last.has(el) ? last.get(el) : 0; last.set(el, p.val);
    if (from === p.val) return;
    const dur = quick ? T.counterQuick : T.counter, t0 = performance.now();
    busy.add(el);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(p, from + (p.val - from) * ease(k));
      if (k < 1 && document.visibilityState === "visible") requestAnimationFrame(step);
      else { el.textContent = fmt(p, p.val); busy.delete(el); }
    };
    requestAnimationFrame(step);
  }
  const COUNT_SEL = ".stat .big, .risk b, .tot b, #pct, #mpct, .tiles b";
  const quickSel = "#pct, #mpct";
  function scan(root) {
    (root.matches?.(COUNT_SEL) ? [root] : []).concat([...(root.querySelectorAll?.(COUNT_SEL) || [])])
      .forEach((el) => count(el, el.matches(quickSel)));
  }

  /* ---------- 2. Titles word by word ---------- */
  function words(h) {
    if (h.dataset.fgWords) return; h.dataset.fgWords = "1";
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.append(w); return; }
            const s = document.createElement("span"); s.className = "fg-w"; s.style.setProperty("--w", i++); s.textContent = w; frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h); h.setAttribute("aria-label", h.textContent.replace(/\s+/g, " ").trim());
    [...h.querySelectorAll(".fg-w")].forEach((s) => s.setAttribute("aria-hidden", "true"));
  }
  const titleIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("fg-in"); titleIO.unobserve(e.target); }
  }), { threshold: 0.4 });
  function titles() {
    document.querySelectorAll("main h1, header h1, section > .wrap > h2:not([id]), section h2.reveal").forEach((h) => {
      if (h.closest(".q, .bill, .attack")) return;
      words(h); h.classList.add("fg-words"); titleIO.observe(h);
    });
  }

  /* ---------- 3. Loading states ---------- */
  function loading() {
    const led = document.getElementById("ledger");
    if (led) {
      led.classList.add("fg-loading");
      const done = () => led.classList.remove("fg-loading");
      const rows = document.getElementById("rows");
      if (rows) new MutationObserver((m, o) => { done(); o.disconnect(); }).observe(rows, { childList: true, subtree: true, characterData: true });
      setTimeout(done, 6000);
    }
  }


  /* ---------- 4. Section reveal and selection feedback ---------- */
  function reveal() {
    if (!("IntersectionObserver" in window)) return;
    const vh = window.innerHeight;
    const els = [...document.querySelectorAll("section.band, .how, .site-foot .in")]
      .filter((el) => el.getBoundingClientRect().top > vh * 0.9);   // only what starts below the fold: no flash
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("fg-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    els.forEach((el) => { el.classList.add("fg-rv"); io.observe(el); });
    const all = () => els.forEach((el) => el.classList.add("fg-in"));
    addEventListener("beforeprint", all);
    if (location.hash) setTimeout(all, 50);                            // deep links land on visible content
  }
  function pressFeedback() {
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".chips button, #amts button, [data-pick], .seg button, .ib");
      if (!b) return;
      b.classList.remove("fg-pop"); void b.offsetWidth; b.classList.add("fg-pop");
      setTimeout(() => b.classList.remove("fg-pop"), 450);
    }, true);
  }

  function start() {
    titles(); loading(); reveal(); pressFeedback(); scan(document.body);
    new MutationObserver((ms) => ms.forEach((m) => {
      if (m.type === "characterData") { const el = m.target.parentElement; if (el && el.matches(COUNT_SEL)) count(el, el.matches(quickSel)); return; }
      m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); });
      if (m.target.nodeType === 1 && m.target.matches?.(COUNT_SEL)) count(m.target, m.target.matches(quickSel));
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
