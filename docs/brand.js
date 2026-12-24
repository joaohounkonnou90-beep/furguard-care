/* FurGuard & Care — presentation layer for the donor page.
   Read-only: it never calls the Worker, never changes the sponsorship, ledger or attack logic.
   It (1) shows the highest-risk demo profile in the hero, scored by the real model;
   (2) times real in-browser predictions; (3) draws the factor chart from the notebook's SHAP values;
   (4) mirrors the bill into a donut; (5) lights the security layers from the Worker answers
   already printed in the console. */
(function () {
  const FG_V = "202612240810";
  const $ = (i) => document.getElementById(i);
  const S = window.FurGuardShared, MDL = window.FurGuardModel;
  const ringSvg = (pct, cls) => `<svg class="ring ${cls || ""}" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" pathLength="100" class="trk"/><circle cx="22" cy="22" r="18" pathLength="100" class="val" stroke-dasharray="${pct} 100"/></svg>`;

  /* 1 + 2: hero profile and measured inference time */
  if (S && MDL) {
    // The first profile's photo is already in the HTML, so the browser can fetch it at once;
    // it is repainted only if the model ranks another pet first.
    const hero = $("heroPet");
    let painted = hero ? hero.dataset.pet || null : null;
    const paint = (p) => {
      const age = p.age_months < 24 ? `${p.age_months} months` : `${Math.floor(p.age_months / 12)} years`;
      $("hpArt").innerHTML = S.petImage(p) + (p.photo_credit ? `<span class="credit">Stock photo · ${p.photo_credit}</span>` : "");
      const img = $("hpArt").querySelector("img"); if (img) { img.loading = "eager"; img.fetchPriority = "high"; }
      $("hpName").textContent = p.name;
      $("hpMeta").textContent = `${p.type === 1 ? "Dog" : "Cat"} · ${age}`;
      $("heroPet").classList.add("ready"); painted = p.id;
    };
    new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))).then(() => Promise.all(["furguard_risk_trees.json", "calibration.json", "feature_spec.json", "pets.json"].map((f) => MDL.loadJson(f + "?v=" + FG_V))))
      .then(([model, cal, spec, pets]) => {
        const list = pets.pets;
        window.__fgEngine = { model, cal, spec, pets: list };
        document.dispatchEvent(new Event("fg-engine-ready"));
        if (!hero) return;
        // Rank with the score alone (one pass per pet; identical risk to predict()), explain nothing here.
        let best = null, bestRisk = -1;
        list.forEach((q) => { const r = MDL.calibrate(cal, MDL.rawProba(model, MDL.makeFeatures(q, spec))); if (r > bestRisk) { bestRisk = r; best = q; } });
        if (!best) return;
        const p = best, pct = Math.round(bestRisk * 100);
        if (painted !== p.id) paint(p);
        $("hpRing").innerHTML = ringSvg(pct, "lg") + `<b>${pct}%</b><span>risk</span>`;
        $("heroPet").setAttribute("aria-label", `Demo profile: ${p.name}, historical risk of waiting more than 100 days ${pct}%`);
      }).catch(() => { if (!hero) return; if (!painted) $("heroPet").hidden = true; else $("hpRing").innerHTML = '<span class="hp-wait">score unavailable</span>'; });
  }

  /* 3: what drives the prediction (mean |SHAP|, read from notebook section 6) */
  const IMP = [
    ["Age", 0.63, "Pets up to 3 months old had the shortest waits in the historical listings; the long-stay rate peaks between 7 and 36 months. Age is by far the strongest signal."],
    ["Primary breed", 0.315, "The main breed chosen on the listing. The effect differs from one breed to another."],
    ["Description length", 0.26, "How long the description is, read together with its word count. The effect is not a straight line. This is something a shelter can change."],
    ["Animals in listing", 0.22, "How many animals share the listing, such as a litter. The model tends to give a higher risk to listings with several animals."],
    ["Number of photos", 0.215, "Listings with few photos waited longer. Also something a shelter can change, and the shelter tester shows by how much."],
    ["Sterilised", 0.19, "Whether the animal is sterilised, not sterilised or not confirmed. This is an association: it does not show that sterilising a pet changes its wait."],
    ["Description words", 0.145, "The number of words, read together with description length. More words do not always mean a lower risk."],
    ["Mixed breed", 0.13, "Whether the animal was labelled as a mixed breed."],
    ["State", 0.128, "Where in Malaysia the listing was posted."],
    ["Adoption fee", 0.105, "Whether an adoption fee was asked, and how much."],
  ];
  const bars = $("impBars"), detail = $("impDetail");
  let view = "model", rows = [];
  // Whether a shelter can act on a factor: a property of the listing field, not a statistic.
  const EDIT = {
    "Description length": ["yes", "A shelter can change this on the listing."],
    "Description words": ["yes", "A shelter can change this on the listing."],
    "Number of photos": ["yes", "A shelter can change this on the listing."],
    "Adoption fee": ["yes", "A shelter can change this on the listing."],
    "Sterilised": ["yes", "A shelter can change this, through veterinary care."],
    // A shelter decides how a group is listed, not how many animals arrive together; the model does not show that splitting a listing shortens the wait.
    "Animals in listing": ["partly", "A shelter decides whether animals that arrive together are listed as a group or one by one, but not how many arrive. The model only shows an association: it does not show that splitting a listing shortens the wait."]
  };
  const EDIT_LABEL = { yes: "Yes", partly: "Partly", no: "No" };
  const EDIT_SHORT = { yes: "a shelter can act on it", partly: "a shelter has partial control", no: "not editable by a shelter" };
  let cur = 0;
  const showDetail = (i, focus) => {
    const r = rows[i]; if (!r) return; cur = i;
    bars.querySelectorAll(".ib").forEach((b) => { const on = +b.dataset.i === i; b.setAttribute("aria-pressed", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    const max = Math.max(...rows.map((x) => Math.abs(x.v))) || 1, sum = rows.reduce((a, x) => a + Math.abs(x.v), 0) || 1;
    const rel = Math.abs(r.v) / max, share = Math.abs(r.v) / sum;
    const edit = view === "model" ? (EDIT[r.n] || ["no", "It describes the animal or its location: a shelter cannot change it."]) : null;
    const nav = `<div class="dnav"><button type="button" data-step="-1" ${i === 0 ? "disabled" : ""} aria-label="Previous factor">← Previous</button><span>${i + 1} / ${rows.length}</span><button type="button" data-step="1" ${i === rows.length - 1 ? "disabled" : ""} aria-label="Next factor">Next →</button></div>`;
    const body = view === "model"
      ? `<span class="kicker">Whole model · rank ${i + 1} of ${rows.length}</span><h3>${r.n}</h3>
         <p class="dv"><b>${r.v.toFixed(2)}</b><span>mean |SHAP|, log-odds (approx.)</span></p>
         <div class="dmeter" aria-hidden="true"><i style="--w:${(rel * 100).toFixed(1)}%"></i></div>
         <dl class="dfacts"><div><dt>Share of these 10 factors</dt><dd>≈ ${Math.round(share * 100)}%</dd></div><div><dt>Versus the strongest</dt><dd>${Math.round(rel * 100)}%</dd></div><div><dt>Shelter can act on it</dt><dd class="${edit[0]}">${EDIT_LABEL[edit[0]]}</dd></div></dl>
         <p>${r.t}</p><p class="small">${edit[1]} Values are read from the SHAP chart in section 6 of the notebook and rounded; they describe the whole model over 14,993 listings, not one animal.</p>`
      : `<span class="kicker">${r.pet} · live, exact · rank ${i + 1} of ${rows.length}</span><h3>${r.n}</h3>
         <p class="dv"><b class="${r.v > 0 ? "up" : "down"}">${r.v > 0 ? "+" : "−"}${Math.abs(r.v * 100).toFixed(1)}</b><span>points of risk</span></p>
         <div class="dmeter ${r.v > 0 ? "" : "neg"}" aria-hidden="true"><i style="--w:${(rel * 100).toFixed(1)}%"></i></div>
         <p>${r.v > 0 ? "Raises" : "Lowers"} ${r.pet}’s score: if this factor were replaced by the value of a typical listing, the risk would move by this much, other things equal.</p>
         <p class="small">Computed now by the same model in your browser. It is a statistical association from 2018–2019 listings: it does not say that ${r.pet} will wait a given time, or that a gift shortens the wait.</p>`;
    detail.innerHTML = body + nav;
    // small screens: the same explanation opens right under the chosen factor
    let inl = $("ibInline"); if (!inl) { inl = document.createElement("div"); inl.id = "ibInline"; inl.className = "ib-inline"; inl.setAttribute("aria-live", "polite"); }
    inl.innerHTML = view === "model" ? `<b>${r.v.toFixed(2)}</b> · rank ${i + 1} of ${rows.length} · ${EDIT_SHORT[edit[0]]}<br>${r.t}${edit[0] === "partly" ? `<span class="ib-note">${edit[1]}</span>` : ""}` : `<b>${r.v > 0 ? "+" : "−"}${Math.abs(r.v * 100).toFixed(1)} pts</b> · ${r.v > 0 ? "raises" : "lowers"} ${r.pet}’s risk versus a typical listing (association, not cause).`;
    const btn = bars.querySelector(`.ib[data-i="${i}"]`); if (btn) btn.after(inl);
  };
  detail && detail.addEventListener("click", (e) => { const b = e.target.closest("[data-step]"); if (b) showDetail(Math.max(0, Math.min(rows.length - 1, cur + +b.dataset.step))); });
  bars && bars.addEventListener("keydown", (e) => {
    const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (!k) return;
    e.preventDefault(); showDetail(Math.max(0, Math.min(rows.length - 1, k === -99 ? 0 : k === 99 ? rows.length - 1 : cur + k)), true);
  });
  const drawBars = () => {
    const max = Math.max(...rows.map((r) => Math.abs(r.v))) || 1;
    bars.innerHTML = rows.map((r, i) => `<button aria-describedby="kbHint" tabindex="${i === 0 ? 0 : -1}" title="${view === "model" ? r.n + ": mean |SHAP| " + r.v.toFixed(2) + " (approx.)" : r.n + ": " + (r.v > 0 ? "raises" : "lowers") + " the risk by " + Math.abs(r.v * 100).toFixed(1) + " points"}" class="ib${r.v < 0 ? " neg" : ""}" aria-pressed="${i === 0}" data-i="${i}"><span class="ib-r" aria-hidden="true">${i + 1}</span><span class="ib-n">${r.n}</span><span class="ib-t"><i style="--w:${(100 * Math.abs(r.v) / max).toFixed(1)}%"></i></span><span class="ib-v">${view === "model" ? r.v.toFixed(2) : (r.v > 0 ? "+" : "−") + Math.abs(r.v * 100).toFixed(0)}</span></button>`).join("");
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
    $("tabModel").tabIndex = v === "model" ? 0 : -1; $("tabPet").tabIndex = v === "pet" ? 0 : -1;
    bars.setAttribute("aria-labelledby", v === "model" ? "tabModel" : "tabPet");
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
    $("tabModel").parentElement.addEventListener("keydown", (e) => {
      const v = { ArrowRight: view === "model" ? "pet" : "model", ArrowLeft: view === "model" ? "pet" : "model", Home: "model", End: "pet" }[e.key];
      if (!v) return;
      e.preventDefault(); setView(v); $(view === "model" ? "tabModel" : "tabPet").focus();
    });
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

  /* 6: payment feedback states (reads the page's own message; changes no logic) */
  const pm = $("paymsg");
  if (pm) new MutationObserver(() => {
    const t = pm.textContent || "";
    pm.dataset.state = /^Recorded|^Already recorded/.test(t) ? "ok" : /^Checking/.test(t) ? "busy" : /^Not recorded|^Please wait|could not|did not load/.test(t) ? "err" : "";
    pm.setAttribute("role", pm.dataset.state === "err" ? "alert" : "status");
  }).observe(pm, { childList: true, characterData: true, subtree: true });

  /* 7: journey rail: highlight the section in view; back-to-top button */
  const rail = document.querySelector(".journey");
  if (rail && "IntersectionObserver" in window) {
    const links = [...rail.querySelectorAll("a")], map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const seen = new Map();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
      let best = null, max = 0; seen.forEach((v, k) => { if (v > max) { max = v; best = k; } });
      links.forEach((a) => a.removeAttribute("aria-current"));
      if (best && map.get(best)) { const a = map.get(best), ol = a.closest("ol"); a.setAttribute("aria-current", "step");
        if (ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: a.parentElement.offsetLeft - 12, behavior: "smooth" }); }
    }, { threshold: [0, 0.15, 0.3, 0.5, 0.75], rootMargin: "-20% 0px -40% 0px" });
    map.forEach((_, id) => { const el = $(id); if (el) io.observe(el); });
  }
  const top = document.querySelector(".totop");
  if (top) {
    const onScroll = () => top.classList.toggle("on", scrollY > innerHeight * 1.2);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    top.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); const m = $("main"); if (m) m.focus({ preventScroll: true }); });
  }
})();
