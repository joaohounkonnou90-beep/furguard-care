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
    :host{all:initial;display:block;font:15px/1.5 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#F5F5F7;max-width:520px}
    .card{border-radius:16px;overflow:hidden;background:#2E2E2E}
    .top{display:flex;gap:16px;align-items:center;padding:16px 18px}
    .top svg{width:76px;height:76px;flex:none;background:#262627;border-radius:12px}
    .risk{font:300 38px/1 Fraunces,Georgia,serif;color:#DD90D8}
    .lbl{font-size:13px;color:#9F9FA0}
    .why{font-weight:300;font-size:16px;margin-top:4px;color:#F5F5F7}
    .bot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:14px 18px;background:#262627}
    .need{font-size:14px;color:#9F9FA0}
    .need b{color:#F5F5F7;font-weight:400}
    a{display:inline-block;background:#FFFFFF;color:#000000;text-decoration:none;font-weight:400;border-radius:8px;padding:11px 18px;min-height:44px;box-sizing:border-box}
    a::after{content:" \\2192"}
    a:hover{background:#E6E6E8}
    a:focus-visible{outline:2px solid #847DFF;outline-offset:2px}
    .foot{font:400 10px/1.6 "Roboto Mono",ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#9F9FA0;padding:10px 18px 14px}
    .low .risk{color:#00B3DD}
    .ph{display:block;flex:none;width:76px;height:76px}
    .ph img{width:76px;height:76px;object-fit:cover;border-radius:12px;display:block;background:#262627}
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
        <div class="top">${S.petImage ? S.petImage(full, 76) : S.portrait(full)}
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
