/* FurGuard & Care — measures the model's speed on the visitor's own machine and shows it.
   Fills [data-fg-time="score"] (one risk score) and [data-fg-time="explain"] (score + 12-factor
   explanation) with the median of 7 timed passes after a warm-up. Nothing is claimed in advance. */
(function () {
  const FG_V = "202612200009";
  const els = document.querySelectorAll("[data-fg-time]");
  if (!els.length || !window.FurGuardModel) return;
  const M = window.FurGuardModel;
  const fmt = (ms) => ms < 0.01 ? "<0.01 ms" : ms < 1 ? ms.toFixed(2) + " ms" : ms.toFixed(1) + " ms";
  Promise.all(["furguard_risk_trees.json", "calibration.json", "feature_spec.json", "pets.json"].map((f) => fetch(f + "?v=" + FG_V).then((r) => r.json())))
    .then(([model, cal, spec, pets]) => {
      const L = pets.pets, X = L.map((p) => M.makeFeatures(p, spec));
      const median = (fn, reps) => { fn(); const t = []; for (let i = 0; i < 7; i++) { const a = performance.now(); fn(); t.push((performance.now() - a) / reps); } return t.sort((a, b) => a - b)[3]; };
      const score = median(() => { for (let k = 0; k < 20; k++) for (const x of X) M.calibrate(cal, M.rawProba(model, x)); }, 20 * X.length);
      const explain = median(() => { for (const p of L) M.predict(model, cal, spec, p); }, L.length);
      const res = { score, explain };
      window.__fgTiming = res;
      els.forEach((el) => { el.textContent = fmt(res[el.dataset.fgTime]); });
      document.querySelectorAll("[data-fg-time-note]").forEach((el) => { el.textContent = el.dataset.fgTimeNote.replace("{explain}", fmt(explain)).replace("{score}", fmt(score)); });
    }).catch(() => els.forEach((el) => { el.textContent = "n/a"; }));
})();
