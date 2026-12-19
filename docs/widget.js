/* FurGuard & Care — embeddable sponsorship widget.
 *
 * Paste under a pet listing:
 *   <div class="furguard-pet"
 *        data-pet='{"name":"Bruno","type":1,"age_months":96,"breed1":307,"color1":1,"vaccinated":1,"dewormed":1,
 *                   "sterilized":1,"health":1,"photo_amt":2,"fee":100,"state":41336,"description":"...",
 *                   "photo":"https://shelter.example/bruno.jpg"}'   (photo is optional; without it an illustration is shown)
 *        data-sponsor-url="https://your-shelter.example/sponsor/bruno"></div>
 *   <script src="https://joaohounkonnou90-beep.github.io/furguard-care/widget.js" async></script>
 *
 * The risk is computed in the visitor's browser: no server, no API key, no data sent anywhere.
 * Styles live in a Shadow DOM, so the host page's CSS is never touched.
 */
(function () {
  "use strict";
  const me = document.currentScript || [...document.scripts].find((s) => /widget\.js/.test(s.src));
  const BASE = me ? new URL(".", me.src).href : "./";
  const load = (src) => new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = BASE + src; s.onload = ok; s.onerror = () => ko(new Error(src)); document.head.append(s);
  });
  const json = (f) => fetch(BASE + f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });

  const CSS = `
    :host{all:initial;display:block;font:15px/1.55 Montserrat,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#181B18;max-width:520px}
    .card{border:1px solid #DFD9CE;border-radius:14px;overflow:hidden;background:#FFFFFF;box-shadow:0 1px 2px rgba(24,27,24,.04)}
    .top{display:flex;gap:14px;align-items:center;padding:14px 16px}
    .top svg{width:76px;height:76px;flex:none;background:#EFEAE0;border-radius:10px}
    .risk{font:600 28px/1 "JetBrains Mono",ui-monospace,Menlo,monospace;color:#C2552F;font-variant-numeric:tabular-nums}
    .lbl{font-size:13px;color:#5E5950}
    .why{font-weight:500;margin-top:4px;color:#3E403A}
    .bot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 16px;background:#F7F4EE;border-top:1px solid #DFD9CE}
    .need{font-size:14px;color:#3E403A}
    a{display:inline-block;background:#B34620;color:#fff;text-decoration:none;font-weight:600;border-radius:10px;padding:10px 18px;min-height:44px;box-sizing:border-box;transition:background-color .18s ease}
    a::after{content:" \\2192"}
    a:hover{background:#963818}
    a:focus-visible{outline:2px solid #1B4332;outline-offset:2px}
    .foot{font:400 11px/1.5 "JetBrains Mono",ui-monospace,monospace;letter-spacing:.04em;color:#5E5950;padding:8px 16px 12px}
    .low .risk{color:#1B4332}
    .ph{display:block;flex:none;width:76px;height:76px}
    .ph img{width:76px;height:76px;object-fit:cover;border-radius:10px;display:block;background:#EFEAE0}
    .ph svg{display:none}
    .ph.fail img{display:none}
    .ph.fail svg{display:block}
  `;

  function render(host, M, S) {
    let pet;
    try { pet = JSON.parse(host.dataset.pet || "{}"); } catch { pet = {}; }
    const root = host.shadowRoot || host.attachShadow({ mode: "open" });
    if (!pet.name || pet.age_months === undefined || !pet.type) {
      root.innerHTML = `<style>${CSS}</style><div class="card"><div class="foot">FurGuard: this pet needs at least a name, type and age_months.</div></div>`;
      return;
    }
    const full = Object.assign({ breed1: pet.type === 2 ? 266 : 307, breed2: 0, color1: 2, color2: 0, gender: 1, maturity_size: 2, fur_length: 1,
      vaccinated: 3, dewormed: 3, sterilized: 3, health: 1, quantity: 1, fee: 0, photo_amt: 1, video_amt: 0, state: 41326, description: "" }, pet);
    const r = FurGuardModel.predict(M.model, M.cal, M.spec, full);
    const top = r.factors.find((f) => f.effect > 0.005);
    const pct = Math.round(r.risk * 100);
    const need = S.needs(full).total;
    const url = host.dataset.sponsorUrl || BASE;
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const name = esc(full.name);
    root.innerHTML = `<style>${CSS}</style>
      <div class="card ${pct < 25 ? "low" : ""}" role="group" aria-label="Sponsor ${name}">
        <div class="top">${S.petImage ? S.petImage(full, 76, 2.8) : S.portrait(full, 2.8)}
          <div><div class="risk">${pct}%</div><div class="lbl">risk that ${name} waits more than 100 days</div>
          <div class="why">${top ? esc(S.reason(full, top)) : "Close to a typical listing"}</div></div></div>
        <div class="bot"><span class="need">${name} needs about <b>RM ${need}/month</b> while waiting.</span>
          <a href="${esc(url)}" target="_blank" rel="noopener">Sponsor ${name}</a></div>
        <div class="foot">Estimated in your browser by FurGuard &amp; Care · model trained on 2018–2019 listings</div>
      </div>`;
  }

  Promise.all([
    window.FurGuardModel ? 0 : load("furguard-model.js"),
    window.FurGuardShared ? 0 : load("furguard-shared.js"),
  ]).then(() => Promise.all(["furguard_risk_trees.json", "calibration.json", "feature_spec.json"].map(json)))
    .then(([model, cal, spec]) => {
      const M = { model, cal, spec };
      const all = () => document.querySelectorAll(".furguard-pet").forEach((el) => render(el, M, window.FurGuardShared));
      all();
      window.FurGuardWidget = { refresh: all, render: (el) => render(el, M, window.FurGuardShared) };
    })
    .catch((e) => console.warn("FurGuard widget could not load:", e.message));
})();
