/* FurGuard & Care — shared helpers for the donor page and the embeddable widget. */
(function (root) {
"use strict";
const COLORS = { 1: ["black", "#2b2b2e"], 2: ["brown", "#8a5a3b"], 3: ["golden", "#d9a441"], 4: ["yellow", "#e8c76a"], 5: ["cream", "#f1e2c6"], 6: ["gray", "#9aa0a6"], 7: ["white", "#f4f4f1"] };
// --- Monthly care budget: transparent rule table (assumptions, to be validated with a partner shelter) ---
function needs(p) {
  const food = p.type === 2 ? 60 : [0, 80, 120, 160, 200][p.maturity_size] || 120;
  const items = [["Food", food], ["Routine vet care", 20]];
  if (p.vaccinated !== 1) items.push(["Vaccines (first month)", 40]);
  if (p.dewormed !== 1) items.push(["Deworming", 10]);
  if (p.sterilized !== 1) items.push(["Sterilisation, spread over 6 months", 30]);
  if (p.health === 2) items.push(["Treatment of a minor injury", 50]);
  if (p.health === 3) items.push(["Ongoing treatment", 120]);
  return { items, total: items.reduce((s, i) => s + i[1], 0) };
}

// --- One plain-language reason from one of the model's positive factors ---
// Only states what the listing says and what the model or the notebook shows. It never guesses why adopters
// choose a pet, and never contradicts the listing (a vaccinated pet is not called "not yet vaccinated").
function reason(p, f) {
  const age = p.age_months < 24 ? `${p.age_months} month${p.age_months === 1 ? "" : "s"}` : `${Math.floor(p.age_months / 12)} years`;
  const words = String(p.description || "").trim().split(/\s+/).filter(Boolean).length;
  const care = [["vaccinated", "vaccinated"], ["dewormed", "dewormed"], ["sterilized", "sterilised"]];
  const missing = care.filter(([k]) => +p[k] === 2).map((c) => c[1]), unsure = care.filter(([k]) => +p[k] === 3).map((c) => c[1]);
  const or = (l) => (l.length > 1 ? l.slice(0, -1).join(", ") + " or " + l[l.length - 1] : l[0]);
  const coat = (COLORS[p.color1] || ["This"])[0], photos = +p.photo_amt || 0;
  const m = {
    // Notebook, section 2: pets of 0-3 months have the lowest long-stay rate, every older group a higher one.
    age: p.age_months > 3 ? `Aged ${age}: pets over 3 months waited longer in past listings` : `Aged ${age}`,
    colour: `${coat[0].toUpperCase() + coat.slice(1)} coat: linked to a higher score`,
    condition: +p.health > 1 ? "Has a health condition" : "Health status on the listing",
    health: missing.length ? `Listed as not yet ${or(missing)}` : unsure.length ? `Not confirmed as ${or(unsure)}` : "Vaccination and sterilisation status",
    photos: photos === 0 ? "No photo on the listing" : photos < 3 ? `Only ${photos} photo${photos === 1 ? "" : "s"} on the listing` : "Number of photos and videos",
    description: words === 0 ? "No description on the listing" : words < 44 ? `Short description (${words} word${words === 1 ? "" : "s"})` : "Length and wording of the description",
    breed: "Breed: linked to a higher score",
    fee: +p.fee > 0 ? `Adoption fee of RM ${p.fee}` : "Listed without an adoption fee",
    size: "Size and coat length: linked to a higher score",
    group: +p.quantity > 1 ? `${p.quantity} pets in one listing` : "Listed alone",
    name: "Listed without a name",
    state: "Location: linked to a higher score",
  };
  return m[f.key] || f.label;
}

// --- Premium portrait: a semi-realistic vector painting, generated from the pet's own fields.
// One key light (top left), a warm glow behind the head on a midnight-navy backdrop, coat colours
// mapped to realistic tones, irises with catchlights, a greying muzzle from 7 years, long-fur tufts,
// and a blaze or patch in the second coat colour. Face details come from a stable hash of the name,
// so every invented pet keeps its face. No real photos. (sw kept for API compatibility.) ---
const COAT = { 1: "#2b2724", 2: "#7a4b2f", 3: "#c58d3e", 4: "#d9b463", 5: "#e6d3b1", 6: "#8b8d91", 7: "#ece7de" };
function mix(hex, to, k) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
function portrait(p, sw = 1.8) {
  const h = [...String(p.name || p.id || "")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const uid = "pt" + (h % 1e7).toString(36) + (p.id ? String(p.id).replace(/\W/g, "") : "");
  const cat = p.type === 2, dark = [1, 2].includes(p.color1);
  const base = COAT[p.color1] || COAT[3], sec = p.color2 ? COAT[p.color2] : null;
  const hi = mix(base, "#ffffff", dark ? 0.22 : 0.3), lo = mix(base, "#000000", dark ? 0.45 : 0.32);
  const muz = cat ? mix(base, "#f3ece2", 0.45) : mix(base, "#efe6d8", dark ? 0.18 : 0.42);
  const ear = h % 3, mark = (h >>> 3) % 3, senior = p.age_months >= 84, fluffy = p.fur_length >= 2;
  const iris = cat ? ["#9bb34a", "#c9a23a", "#6fa3b8"][(h >>> 5) % 3] : ["#6b3e1f", "#8a5a2b", "#4e2f17"][(h >>> 5) % 3];
  const g = (id) => `url(#${uid}${id})`;
  const head = cat ? "M100 46 C134 46 154 70 154 100 C154 130 130 150 100 150 C70 150 46 130 46 100 C46 70 66 46 100 46Z"
                   : "M100 42 C131 42 151 63 154 92 C157 121 141 147 119 156 C111 159 89 159 81 156 C59 147 43 121 46 92 C49 63 69 42 100 42Z";
  const defs = `<defs>
    <radialGradient id="${uid}bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#22324d"/><stop offset=".55" stop-color="#16233a"/><stop offset="1" stop-color="#0c1524"/></radialGradient>
    <radialGradient id="${uid}glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ff7545" stop-opacity=".34"/><stop offset="1" stop-color="#ff7545" stop-opacity="0"/></radialGradient>
    <radialGradient id="${uid}fur" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
    <radialGradient id="${uid}muz" cx="45%" cy="30%" r="70%"><stop offset="0" stop-color="${mix(muz, "#ffffff", .2)}"/><stop offset="1" stop-color="${mix(muz, "#000000", .12)}"/></radialGradient>
    <radialGradient id="${uid}eye" cx="40%" cy="38%" r="65%"><stop offset="0" stop-color="${mix(iris, "#ffffff", .35)}"/><stop offset=".6" stop-color="${iris}"/><stop offset="1" stop-color="${mix(iris, "#000000", .55)}"/></radialGradient>
    <linearGradient id="${uid}nose" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cat ? "#c98b80" : "#3a3330"}"/><stop offset="1" stop-color="${cat ? "#9b625a" : "#111010"}"/></linearGradient>
    <radialGradient id="${uid}grey" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#e4e0d8" stop-opacity=".75"/><stop offset="1" stop-color="#e4e0d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="${uid}sec" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="${sec || hi}" stop-opacity=".95"/><stop offset=".7" stop-color="${sec || hi}" stop-opacity=".6"/><stop offset="1" stop-color="${sec || hi}" stop-opacity="0"/></radialGradient>
    <clipPath id="${uid}clip"><path d="${head}"/></clipPath>
    <linearGradient id="${uid}rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="${dark ? .38 : .22}"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ff9b72" stop-opacity="${dark ? .28 : .12}"/></linearGradient>
    <linearGradient id="${uid}body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${mix(lo, "#000000", .3)}"/></linearGradient>
  </defs>`;
  // fur strokes, deterministic
  let strokes = "";
  for (let k = 0; k < 14; k++) {
    const r = (h >>> (k % 24)) ^ (k * 2654435761 >>> 0);
    const side = k % 2 ? 1 : -1, x = 100 + side * (30 + (r % 22)), y = 70 + ((r >> 5) % 60), len = 5 + ((r >> 9) % 6);
    strokes += `<path d="M${x} ${y} q${side * 2} ${len * .6} ${side * 4} ${len}" stroke="${k % 3 ? lo : hi}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="${k % 3 ? .35 : .45}"/>`;
  }
  let ears;
  if (cat) ears = `<path d="M52 82 L60 30 Q64 26 70 30 L96 56 Z" fill="${g("fur")}"/><path d="M148 82 L140 30 Q136 26 130 30 L104 56 Z" fill="${g("fur")}"/>
      <path d="M62 66 L66 40 L86 58 Z" fill="#c98b80" opacity=".55"/><path d="M138 66 L134 40 L114 58 Z" fill="#c98b80" opacity=".55"/>`;
  else if (ear === 0) ears = `<path d="M62 58 Q30 56 30 104 Q32 134 50 136 Q62 120 66 92 Z" fill="${mix(lo, base, .3)}"/><path d="M138 58 Q170 56 170 104 Q168 134 150 136 Q138 120 134 92 Z" fill="${mix(lo, base, .3)}"/>`;
  else if (ear === 1) ears = `<path d="M52 88 Q38 30 66 24 Q80 26 90 50 Z" fill="${g("fur")}"/><path d="M148 88 Q162 30 134 24 Q120 26 110 50 Z" fill="${g("fur")}"/>
      <path d="M58 72 Q52 40 68 36 Q76 40 80 52 Z" fill="#b98376" opacity=".5"/><path d="M142 72 Q148 40 132 36 Q124 40 120 52 Z" fill="#b98376" opacity=".5"/>`;
  else ears = `<path d="M56 74 Q40 34 66 30 Q86 34 88 52 Q74 52 66 66 Z" fill="${g("fur")}"/><path d="M144 74 Q160 34 134 30 Q114 34 112 52 Q126 52 134 66 Z" fill="${g("fur")}"/>
      <path d="M66 30 Q86 34 88 52 Q76 50 70 44 Z" fill="${lo}" opacity=".55"/><path d="M134 30 Q114 34 112 52 Q124 50 130 44 Z" fill="${lo}" opacity=".55"/>`;
  const tufts = fluffy ? `<path d="M48 108 l-9 4 l7 4 l-8 6 l9 2 l-5 8 l10 -3" fill="${g("fur")}"/><path d="M152 108 l9 4 l-7 4 l8 6 l-9 2 l5 8 l-10 -3" fill="${g("fur")}"/>` : "";
  const patch = !sec ? "" : mark === 0 ? `<ellipse cx="${(h >>> 7) % 2 ? 122 : 78}" cy="90" rx="22" ry="20" fill="${g("sec")}"/>`
    : `<path d="M100 44 C108 60 112 80 110 98 L90 98 C88 80 92 60 100 44Z" fill="${g("sec")}"/>`;
  const tabby = cat && mark === 1 ? `<path d="M86 52 l3 14 M100 48 l0 16 M114 52 l-3 14 M58 104 l12 2 M58 114 l12 -1 M142 104 l-12 2 M142 114 l-12 -1" stroke="${lo}" stroke-width="3" stroke-linecap="round" opacity=".55"/>` : "";
  const ey = cat ? 96 : 92, ex = cat ? 22 : 22;
  const eye = (cx, flip) => cat
    ? `<path d="M${cx - 10} ${ey} Q${cx} ${ey - 8.5} ${cx + 10} ${ey} Q${cx} ${ey + 7.5} ${cx - 10} ${ey}Z" fill="${g("eye")}" stroke="#1a1410" stroke-width="1.4"/>
       <ellipse cx="${cx}" cy="${ey}" rx="1.9" ry="6" fill="#0b0908"/><circle cx="${cx - 3.2}" cy="${ey - 2.5}" r="1.4" fill="#fff" opacity=".9"/>`
    : `<path d="M${cx - 9} ${ey + 1} Q${cx - 4} ${ey - 8} ${cx + 3} ${ey - 7} Q${cx + 9} ${ey - 5} ${cx + 9} ${ey + 1} Q${cx + 3} ${ey + 7.5} ${cx - 2} ${ey + 7} Q${cx - 8} ${ey + 6} ${cx - 9} ${ey + 1}Z" fill="#1a1410"/><circle cx="${cx}" cy="${ey + .6}" r="5.9" fill="${g("eye")}"/>
       <path d="M${cx - 8} ${ey - 1} Q${cx} ${ey - 9} ${cx + 8} ${ey - 2}" stroke="${lo}" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>
       <circle cx="${cx + flip * .5}" cy="${ey + 1}" r="3.2" fill="#0b0908"/><circle cx="${cx - 2.2}" cy="${ey - 2}" r="1.5" fill="#fff" opacity=".92"/><circle cx="${cx + 2.6}" cy="${ey + 2.6}" r=".9" fill="#fff" opacity=".5"/>
       <path d="M${cx - 9} ${ey + 6} Q${cx} ${ey + 11} ${cx + 9} ${ey + 6}" stroke="${lo}" stroke-width="1.4" fill="none" opacity=".6"/>`;
  const brows = cat ? "" : `<path d="M${100 - ex - 10} ${ey - 13} Q${100 - ex} ${ey - 17} ${100 - ex + 8} ${ey - 15}" stroke="${mix(lo, "#000000", .2)}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".55"/>
      <path d="M${100 + ex + 10} ${ey - 13} Q${100 + ex} ${ey - 17} ${100 + ex - 8} ${ey - 15}" stroke="${mix(lo, "#000000", .2)}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".55"/>`;
  const muzzle = cat
    ? `<ellipse cx="91" cy="117" rx="11" ry="9" fill="${g("muz")}"/><ellipse cx="109" cy="117" rx="11" ry="9" fill="${g("muz")}"/><ellipse cx="100" cy="125" rx="7" ry="5" fill="${g("muz")}"/>`
    : `<ellipse cx="100" cy="122" rx="31" ry="25" fill="${g("muz")}"/><ellipse cx="100" cy="140" rx="22" ry="6" fill="${lo}" opacity=".35"/>`;
  const nose = cat ? `<path d="M94 108 Q100 105 106 108 Q101 115 100 115 Q99 115 94 108Z" fill="${g("nose")}"/>`
    : `<path d="M88 108 Q100 101 112 108 Q112 117 100 120 Q88 117 88 108Z" fill="${g("nose")}"/><ellipse cx="95" cy="107" rx="4" ry="1.8" fill="#fff" opacity=".28"/>`;
  const mouth = cat ? `<path d="M100 115 L100 120 M100 120 Q95 124 91 122 M100 120 Q105 124 109 122" stroke="#5b3a32" stroke-width="1.3" fill="none" stroke-linecap="round"/>`
    : `<path d="M100 120 L100 128 M100 128 Q91 136 82 131 M100 128 Q109 136 118 131" stroke="${mix(lo, "#000000", .35)}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const whisk = cat ? `<g stroke="#f4efe6" stroke-width=".9" opacity=".55" stroke-linecap="round"><path d="M86 118 L52 112"/><path d="M86 121 L52 124"/><path d="M114 118 L148 112"/><path d="M114 121 L148 124"/></g>` : "";
  const grey = senior ? `<ellipse cx="100" cy="122" rx="34" ry="26" fill="${g("grey")}"/><ellipse cx="${100 - ex}" cy="${ey - 14}" rx="10" ry="5" fill="${g("grey")}"/><ellipse cx="${100 + ex}" cy="${ey - 14}" rx="10" ry="5" fill="${g("grey")}"/>` : "";
  const label = `Illustration of ${p.name || "a demo pet"}, a ${cat ? "cat" : "dog"} (demo profile)`;
  return `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label.replace(/"/g, "")}">
    ${defs}
    <rect width="200" height="200" fill="${g("bg")}"/>
    <ellipse cx="100" cy="98" rx="92" ry="86" fill="${g("glow")}"/>
    <path d="M22 200 Q34 150 100 142 Q166 150 178 200Z" fill="${g("body")}"/>
    ${sec ? `<path d="M76 200 Q84 160 100 156 Q116 160 124 200Z" fill="${g("sec")}" opacity=".8"/>` : ""}
    <path d="M66 152 Q100 166 134 152" stroke="#ff7545" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/><circle cx="100" cy="166" r="5.5" fill="#f3c9a8" stroke="#ff7545" stroke-width="1.5"/>
    ${ears}${tufts}
    <path d="${head}" fill="${g("fur")}"/>
    <g clip-path="${g("clip")}">${patch}${tabby}${strokes}</g>
    ${muzzle}${grey}${brows}
    ${eye(100 - ex, 1)}${eye(100 + ex, -1)}
    ${nose}${mouth}${whisk}
    <path d="${head}" fill="none" stroke="${g("rim")}" stroke-width="2.6"/>
  </svg>`;
}

// --- Pet picture: the shelter's own listing photo when one is given (an http or https
// URL in the optional "photo" field, or a blob: URL for a local preview). Pages only show photographs: the hidden
// illustration below is never displayed (a failed photo shows a "Photo unavailable" placeholder). ---
function photoUrl(p) {
  if (!p || typeof p.photo !== "string" || !p.photo.trim()) return "";
  try { const u = new URL(p.photo.trim(), typeof location !== "undefined" ? location.href : "https://example.org/"); return /^https?:$/.test(u.protocol) || u.protocol === "blob:" ? u.href : ""; }
  catch { return ""; }
}
function petImage(p, size = 140, sw = 1.8) {
  const url = photoUrl(p);
  if (!url) return portrait(p, sw);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const set = /^[\w./-]+ \d+w(, [\w./-]+ \d+w)*$/.test(p.photo_srcset || "") ? `srcset="${p.photo_srcset}" sizes="(max-width: 860px) 92vw, 460px" ` : "";
  return `<span class="ph"><img src="${esc(url)}" ${set} alt="${p.photo_credit ? `Stock photo used for the demo profile ${esc(p.name || "")}; not a real shelter animal` : `Photo of ${esc(p.name || "the pet")} from the shelter's listing`}" width="${size}" height="${size}" ${p.photo_focus && /^[0-9. %]+$/.test(p.photo_focus) ? `style="object-position:${p.photo_focus}" ` : ""}loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('.ph').classList.add('fail')">${portrait(p, sw)}</span>`;
}

// Coat colours as text, each named once: "black, golden & white"
function coatText(p) {
  const l = [...new Set([p.color1, p.color2, p.color3].map(Number))].filter((c) => COLORS[c]).map((c) => COLORS[c][0]);
  return l.length > 1 ? l.slice(0, -1).join(", ") + " & " + l[l.length - 1] : l[0] || "";
}

root.FurGuardShared = { coatText, COLORS, needs, reason, portrait, petImage, photoUrl };
})(typeof window !== "undefined" ? window : globalThis);
