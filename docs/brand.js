/* FurGuard & Care — presentation layer for the donor page.
   Read-only: it never calls the Worker, never changes the sponsorship, ledger or attack logic.
   It (1) shows the highest-risk demo profile in the hero, scored by the real model;
   (2) times real in-browser predictions; (3) draws the factor chart from the notebook's SHAP values;
   (4) mirrors the bill into a donut; (5) lights the security layers from the Worker answers
   already printed in the console. */
(function () {
  const $ = (i) => document.getElementById(i);
  const S = window.FurGuardShared, MDL = window.FurGuardModel;
  const ringSvg = (pct, cls) => `<svg class="ring ${cls || ""}" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" pathLength="100" class="trk"/><circle cx="22" cy="22" r="18" pathLength="100" class="val" stroke-dasharray="${pct} 100"/></svg>`;

  /* 1 + 2: hero profile and measured inference time */
  if ($("heroPet") && S && MDL) {
    Promise.all(["furguard_risk_trees.json", "calibration.json", "feature_spec.json", "pets.json"].map((f) => fetch(f).then((r) => r.json())))
      .then(([model, cal, spec, pets]) => {
        const list = pets.pets;
        window.__fgEngine = { model, cal, spec, pets: list };
        document.dispatchEvent(new Event("fg-engine-ready"));
        const t0 = performance.now();
        const scored = list.map((p) => ({ p, r: MDL.predict(model, cal, spec, p) }));
        const per = (performance.now() - t0) / list.length;
        if ($("infer")) { $("infer").textContent = per < 1 ? per.toFixed(2) + " ms" : per.toFixed(1) + " ms"; $("inferL").textContent = `per prediction, measured just now in your browser (${list.length} profiles)`; }
        const top = scored.sort((a, b) => b.r.risk - a.r.risk)[0];
        if (!top) return;
        const p = top.p, pct = Math.round(top.r.risk * 100);
        const age = p.age_months < 24 ? `${p.age_months} months` : `${Math.floor(p.age_months / 12)} years`;
        $("hpArt").innerHTML = S.petImage(p) + (p.photo_credit ? `<span class="credit">Stock photo · ${p.photo_credit}</span>` : "");
        $("hpName").textContent = p.name;
        $("hpMeta").textContent = `${p.type === 1 ? "Dog" : "Cat"} · ${age}`;
        $("hpRing").innerHTML = ringSvg(pct, "lg") + `<b>${pct}%</b><span>risk</span>`;
        $("heroPet").setAttribute("aria-label", `Demo profile: ${p.name}, historical risk of waiting more than 100 days ${pct}%`);
        $("heroPet").classList.add("ready");
      }).catch(() => { $("heroPet").hidden = true; });
  }

  /* 3: what drives the prediction (mean |SHAP|, read from notebook section 6) */
  const IMP = [
    ["Age", 0.63, "Older animals waited longer in the historical listings. Age is by far the strongest signal."],
    ["Primary breed", 0.315, "Some breeds were adopted faster than others; generic or mixed labels carried less information."],
    ["Description length", 0.26, "Listings with short or missing descriptions tended to wait longer. This is something a shelter can change."],
    ["Animals in listing", 0.22, "Listings that offered several animals at once waited longer than single-animal listings."],
    ["Number of photos", 0.215, "Listings with few photos waited longer. Also something a shelter can change, and the shelter tester shows by how much."],
    ["Sterilised", 0.19, "Sterilisation status was associated with time on the platform, in both directions depending on age."],
    ["Description words", 0.145, "Word count adds to description length: richer text went with shorter waits."],
    ["Mixed breed", 0.13, "Whether the animal was labelled as a mixed breed."],
    ["State", 0.128, "Where in Malaysia the listing was posted."],
    ["Adoption fee", 0.105, "Whether an adoption fee was asked, and how much."],
  ];
  const bars = $("impBars"), detail = $("impDetail");
  let view = "model", rows = [];
  const showDetail = (i) => {
    bars.querySelectorAll(".ib").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.i === i)));
    const r = rows[i]; if (!r) return;
    detail.innerHTML = view === "model"
      ? `<span class="kicker">Whole model · factor ${i + 1} of ${rows.length}</span><h3>${r.n}</h3><p class="dv"><b>${r.v.toFixed(2)}</b> mean |SHAP|, log-odds (approx.)</p><p>${r.t}</p><p class="small">Read from the SHAP chart in section 6 of the notebook and rounded. It describes the whole model over 14,993 listings, not one animal.</p>`
      : `<span class="kicker">${r.pet} · live, exact</span><h3>${r.n}</h3><p class="dv"><b>${r.v > 0 ? "+" : "−"}${Math.abs(r.v * 100).toFixed(1)}</b> points of risk</p><p>${r.v > 0 ? "Raises" : "Lowers"} ${r.pet}’s score: if this factor were replaced by the value of a typical listing, the risk would move by this much, other things equal.</p><p class="small">Computed now by the same model in your browser. It is a statistical association from 2018–2019 listings: it does not say that ${r.pet} will wait a given time, or that a gift shortens the wait.</p>`;
  };
  const drawBars = () => {
    const max = Math.max(...rows.map((r) => Math.abs(r.v))) || 1;
    bars.innerHTML = rows.map((r, i) => `<button class="ib${r.v < 0 ? " neg" : ""}" aria-pressed="${i === 0}" data-i="${i}"><span class="ib-n">${r.n}</span><span class="ib-t"><i style="--w:${(100 * Math.abs(r.v) / max).toFixed(1)}%"></i></span><span class="ib-v">${view === "model" ? r.v.toFixed(2) : (r.v > 0 ? "+" : "−") + Math.abs(r.v * 100).toFixed(0)}</span></button>`).join("");
    showDetail(0);
  };
  const modelRows = () => IMP.map(([n, v, t]) => ({ n, v, t }));
  const selPet = () => { const e = window.__fgEngine; if (!e) return null; const id = document.querySelector(".pet.sel")?.id; return e.pets.find((p) => p.id === id) || null; };
  const petRows = () => {
    const e = window.__fgEngine, p = selPet(); if (!e || !p) return null;
    const r = MDL.predict(e.model, e.cal, e.spec, p);
    return r.factors.filter((f) => Math.abs(f.effect) >= 0.005).slice(0, 8).map((f) => ({ n: f.label, v: f.effect, pet: p.name }));
  };
  const setView = (v) => {
    const pr = v === "pet" ? petRows() : null;
    if (v === "pet" && !pr) { $("impNote").textContent = "Pick a pet above first: its factors are then computed live."; return; }
    view = v; rows = v === "pet" ? pr : modelRows();
    $("tabModel").setAttribute("aria-selected", String(v === "model")); $("tabPet").setAttribute("aria-selected", String(v === "pet"));
    $("impNote").textContent = v === "model"
      ? "Mean contribution to the score (mean |SHAP|, log-odds), read from the SHAP chart in section 6 of the Kaggle notebook. Select a factor."
      : `Exact what-if effects for ${rows[0]?.pet || "this pet"}, in points of risk, computed now by the model. Orange raises the risk, mint lowers it.`;
    bars.classList.remove("in"); drawBars(); requestAnimationFrame(() => requestAnimationFrame(() => bars.classList.add("in")));
  };
  if (bars) {
    rows = modelRows(); drawBars();
    bars.addEventListener("click", (e) => { const b = e.target.closest(".ib"); if (b) showDetail(+b.dataset.i); });
    $("tabModel").addEventListener("click", () => setView("model"));
    $("tabPet").addEventListener("click", () => setView("pet"));
    $("grid") && new MutationObserver(() => { if (view === "pet") setView("pet"); }).observe($("grid"), { subtree: true, attributes: true, attributeFilter: ["class"] });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { bars.classList.add("in"); io.disconnect(); } }), { threshold: 0.3 });
      io.observe(bars);
    } else bars.classList.add("in");
  }

  /* 4: donut mirrors the bill (same numbers as the split bar the page computes) */
  const sNet = $("s-net"), sFee = $("s-fee");
  if (sNet && $("dNet")) {
    const sync = () => {
      const n = parseFloat(sNet.style.width) || 0, f = parseFloat(sFee.style.width) || 0;
      $("dNet").setAttribute("stroke-dasharray", `${n.toFixed(2)} 100`);
      $("dFee").setAttribute("stroke-dasharray", `${f.toFixed(2)} 100`);
      $("dFee").setAttribute("stroke-dashoffset", (-n).toFixed(2));
      $("dPct").textContent = n ? n.toFixed(1) + "%" : "–";
    };
    new MutationObserver(sync).observe(sNet, { attributes: true, attributeFilter: ["style"] });
    sync();
  }

  /* 5: security layers lit from the Worker's real answers, as printed in the console */
  const con = $("console"), ctrl = $("ctrl");
  if (con && ctrl) {
    const KEYS = { "Invalid data": "invalid", "Rate limit": "rate_limit", "Human check (Turnstile)": "turnstile", "Behaviour rules": "behaviour" };
    const count = {};
    new MutationObserver((ms) => {
      if (!con.textContent.trim()) { Object.keys(count).forEach((k) => delete count[k]); ctrl.querySelectorAll("span").forEach((s) => { s.classList.remove("hit"); s.removeAttribute("data-n"); }); return; }
      ms.forEach((m) => m.addedNodes.forEach((n) => {
        const mm = /\[layer: ([^\]]+)\]/.exec(n.textContent || "");
        if (!mm) return;
        const k = KEYS[mm[1]] || mm[1];
        const el = ctrl.querySelector(`[data-k="${k}"]`);
        if (!el) return;
        count[k] = (count[k] || 0) + 1;
        el.classList.add("hit"); el.dataset.n = count[k];
      }));
    }).observe(con, { childList: true });
    document.addEventListener("fg-attack-done", () => {
      ctrl.querySelectorAll("span").forEach((el) => { if (!el.classList.contains("hit")) { el.classList.add("idle"); el.dataset.n = "0"; } });
    });
    $("attack") && $("attack").addEventListener("click", () => ctrl.querySelectorAll("span").forEach((el) => el.classList.remove("idle")));
    ctrl.removeAttribute("aria-hidden");
  }
})();
