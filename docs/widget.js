/* FurGuard & Care — embeddable sponsorship widget.
 *
 * Paste under a pet listing:
 *   <div class="furguard-pet"
 *        data-pet='{"name":"Bruno","type":1,"age_months":96,"breed1":307,"color1":1,"vaccinated":1,"dewormed":1,
 *                   "sterilized":1,"health":1,"photo_amt":2,"fee":100,"state":41336,"description":"...",
 *                   "photo":"https://shelter.example/bruno.jpg"}'   (photo is optional; without it the card shows no picture, the listing already has one)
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
  const FG_V = "202612231715";
  // Share the page's copy when the model script offers it (an older cached script may not).
  const json = (f) => window.FurGuardModel.loadJson ? window.FurGuardModel.loadJson(BASE + f + "?v=" + FG_V) : fetch(BASE + f + "?v=" + FG_V).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });

  const CSS = `
    :host{all:initial;display:block;font:15px/1.55 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#101B2D;max-width:520px}
    .card{border:1px solid #E3E0D6;border-radius:16px;overflow:hidden;background:#FFFFFF;box-shadow:0 10px 30px rgba(16,27,45,.08)}
    .top{display:flex;gap:14px;align-items:center;padding:14px 16px}
    .top svg{width:76px;height:76px;flex:none;background:#101B2D;border-radius:12px}
    .risk{font:700 28px/1 "Space Grotesk",ui-monospace,Menlo,monospace;color:#B8461F;font-variant-numeric:tabular-nums}
    .lbl{font-size:13px;color:#52657D}
    .why{font-weight:500;margin-top:4px;color:#101B2D}
    .bot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 16px;background:#F8F6F0;border-top:1px solid #E3E0D6}
    .need{font-size:14px;color:#52657D}
    a{display:inline-block;background:#FF7545;color:#101B2D;text-decoration:none;font-weight:600;border-radius:10px;padding:10px 18px;min-height:44px;box-sizing:border-box;transition:background-color .18s ease}
    a::after{content:" \\2192"}
    a:hover{background:#ff8b62}
    a:focus-visible{outline:2px solid #101B2D;outline-offset:2px}
    .foot{font:500 11px/1.5 "Space Grotesk",ui-monospace,monospace;letter-spacing:.04em;color:#52657D;padding:8px 16px 12px}
    .low .risk{color:#2F7D62}
    .ph{display:block;flex:none;width:76px;height:76px}
    .ph img{width:76px;height:76px;object-fit:cover;border-radius:10px;display:block;background:#101B2D}
    .ph svg{display:none}
    .ph.fail img{display:none}
    .ph.fail{display:none}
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
        <div class="top">${full.photo && S.petImage ? S.petImage(full, 76, 2.8) : ""}
          <div><div class="risk">${pct}%</div><div class="lbl">risk that ${name} waits more than 100 days</div>
          <div class="why">${top ? esc(S.reason(full, top)) : "Close to a typical listing"}</div></div></div>
        <div class="bot"><span class="need">${name} needs about <b>RM ${need}/month</b> while waiting.</span>
          <a href="${esc(url)}" target="_blank" rel="noopener">Sponsor ${name}</a></div>
        <div class="foot">Estimated in your browser by FurGuard &amp; Care · model trained on 2018–2019 listings${full.photo_credit ? " · photo: " + esc(full.photo_credit) : ""}</div>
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
