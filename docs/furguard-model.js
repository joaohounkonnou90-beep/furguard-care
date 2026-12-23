/* FurGuard & Care — long-stay risk model, evaluated in the browser (no server, no API).
   Mirrors make_deploy_features() in the Kaggle notebook. Works in browsers and in Node (for tests). */
(function (root) {
  "use strict";

  // Raw input -> model features, in the exact order of spec.features
  function makeFeatures(pet, spec) {
    const desc = String(pet.description || "");
    const low = desc.toLowerCase();
    const name = String(pet.name || "").trim().toLowerCase();
    const clip = (v, a, b) => Math.min(b, Math.max(a, v));
    const num = (v, d = 0) => (v === "" || v === null || v === undefined || isNaN(+v) ? d : +v);
    const breed1 = num(pet.breed1), breed2 = num(pet.breed2);
    const c1 = num(pet.color1), c2 = num(pet.color2), c3 = num(pet.color3);
    const vacc = num(pet.vaccinated, 3), dew = num(pet.dewormed, 3), ster = num(pet.sterilized, 3);
    const fee = num(pet.fee);
    const words = desc.trim() === "" ? 0 : desc.trim().split(/\s+/).length;
    const f = {
      is_dog: num(pet.type) === 1 ? 1 : 0,
      age_months: clip(num(pet.age_months), 0, 255),
      breed1: breed1,
      breed2: breed2,
      is_generic_breed: spec.generic_breed_ids.includes(breed1) ? 1 : 0,
      is_mixed_breed: breed2 > 0 && breed2 !== breed1 ? 1 : 0,
      gender: num(pet.gender, 1),
      color1: c1,
      n_colors: [c1, c2, c3].filter((c) => c > 0).length,
      is_dark_fur: spec.dark_color_ids.includes(c1) ? 1 : 0,
      maturity_size: num(pet.maturity_size, 2),
      fur_length: num(pet.fur_length, 1),
      vaccinated: vacc,
      dewormed: dew,
      sterilized: ster,
      health: num(pet.health, 1),
      health_score: [vacc, dew, ster].filter((v) => v === 1).length,
      quantity: clip(num(pet.quantity, 1), 1, 20),
      fee: clip(fee, 0, 3000),
      is_free: fee === 0 ? 1 : 0,
      state: num(pet.state, 41326),
      photo_amt: clip(num(pet.photo_amt), 0, 30),
      video_amt: clip(num(pet.video_amt), 0, 10),
      has_name: ["", "no name", "unknown", "noname"].includes(name) ? 0 : 1,
      desc_len: clip([...desc].length, 0, 5000),
      desc_words: clip(words, 0, 1000),
      n_med_keywords: spec.med_keywords.filter((k) => low.includes(k)).length,
    };
    return spec.features.map((k) => Math.fround(f[k])); // float32, as in training
  }

  function treeValue(node, x) {
    while (node.v === undefined) {
      const val = x[node.f];
      if (Number.isNaN(val) || (node.mt === "Zero" && val === 0)) node = node.dl ? node.l : node.r;
      else node = val <= node.t ? node.l : node.r;
    }
    return node.v;
  }

  function rawProba(model, x) {
    let s = 0;
    for (const t of model.trees) s += treeValue(t, x);
    return 1 / (1 + Math.exp(-s));
  }

  // Isotonic calibration: linear interpolation between thresholds, clipped at both ends
  function calibrate(cal, p) {
    const xs = cal.x, ys = cal.y;
    if (p <= xs[0]) return ys[0];
    if (p >= xs[xs.length - 1]) return ys[ys.length - 1];
    let i = 1;
    while (xs[i] < p) i++;
    const w = (p - xs[i - 1]) / (xs[i] - xs[i - 1] || 1);
    return ys[i - 1] + w * (ys[i] - ys[i - 1]);
  }

  // Groups of features explained together, in plain words
  const GROUPS = [
    { key: "age", label: "Age", feats: ["age_months"] },
    { key: "breed", label: "Breed", feats: ["breed1", "breed2", "is_generic_breed", "is_mixed_breed"] },
    { key: "colour", label: "Coat colour", feats: ["color1", "n_colors", "is_dark_fur"] },
    { key: "health", label: "Vaccination, deworming, sterilisation", feats: ["vaccinated", "dewormed", "sterilized", "health_score"] },
    { key: "condition", label: "Health condition", feats: ["health"] },
    { key: "photos", label: "Number of photos and videos", feats: ["photo_amt", "video_amt"] },
    { key: "description", label: "Description (length, health words)", feats: ["desc_len", "desc_words", "n_med_keywords"] },
    { key: "group", label: "Number of pets in the listing", feats: ["quantity"] },
    { key: "fee", label: "Adoption fee", feats: ["fee", "is_free"] },
    { key: "size", label: "Size and fur length", feats: ["maturity_size", "fur_length"] },
    { key: "name", label: "Has a name", feats: ["has_name"] },
    { key: "state", label: "State", feats: ["state"] },
  ];

  // What-if explanation: reset each group to a typical pet's value and measure the change
  function explain(model, cal, spec, x) {
    const base = calibrate(cal, rawProba(model, x));
    const idx = Object.fromEntries(spec.features.map((k, i) => [k, i]));
    const out = GROUPS.map((g) => {
      const z = x.slice();
      g.feats.forEach((k) => (z[idx[k]] = Math.fround(spec.typical_values_for_what_if[k])));
      return { key: g.key, label: g.label, effect: base - calibrate(cal, rawProba(model, z)) };
    });
    return out.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  }

  function predict(model, cal, spec, pet) {
    const x = makeFeatures(pet, spec);
    const raw = rawProba(model, x);
    return { features: x, raw: raw, risk: calibrate(cal, raw), factors: explain(model, cal, spec, x) };
  }

  // Each JSON file is fetched and parsed once per page, however many scripts ask for it.
  const files = new Map();
  function loadJson(url) {
    const key = new URL(url, root.location ? root.location.href : undefined).href;
    if (!files.has(key)) {
      const p = fetch(key).then((r) => { if (!r.ok) throw new Error(key.split("/").pop().split("?")[0]); return r.json(); });
      files.set(key, p);
      p.catch(() => files.delete(key)); // a failed download can be tried again
    }
    return files.get(key);
  }

  const api = { loadJson, makeFeatures, rawProba, calibrate, explain, predict, GROUPS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FurGuardModel = api;
})(typeof window !== "undefined" ? window : globalThis);
