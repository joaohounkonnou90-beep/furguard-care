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

// --- One plain-language reason from the model's top positive factor ---
function reason(p, f) {
  const yrs = Math.floor(p.age_months / 12);
  const m = {
    age: p.age_months >= 84 ? `A senior at ${yrs} years: older pets wait the longest`
      : p.age_months >= 24 ? `An adult at ${yrs} years: most adopters want a ${p.type === 2 ? "kitten" : "puppy"}`
      : `At ${p.age_months} months, past the age most adopters look for`,
    colour: `${COLORS[p.color1][0][0].toUpperCase() + COLORS[p.color1][0].slice(1)} coats are often overlooked`,
    condition: "Has a health condition that worries adopters",
    health: "Not yet vaccinated or sterilised",
    photos: `Only ${p.photo_amt} photo${p.photo_amt === 1 ? "" : "s"} on the listing`,
    description: "A short listing that says little about them",
    breed: "Mixed breed, the least searched-for",
    fee: `Adoption fee of RM ${p.fee}`,
    size: "Larger size, harder to place in flats",
    group: "Listed with siblings",
    name: "Listed without a name",
    state: "Listed in a state with fewer adopters",
  };
  return m[f.key] || f.label;
}

// --- Editorial duotone portrait: fine forest strokes and terracotta accents on paper (stroke width sw).
// Species, ear shape, markings and details come from a stable hash of the name,
// so each invented pet keeps the same face and faces differ. No real photos. ---
function portrait(p, sw = 1.8) {
  const INK = "#1B4332", TERRA = "#C2552F", PAPER = "#F7F4EE";
  const h = [...String(p.name || p.id || "")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const cat = p.type === 2, ear = h % 3, mark = (h >> 2) % 3, tongue = !cat && (h >> 4) % 2 === 1, dark = [1, 2].includes(p.color1);
  const L = `stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  let ears;
  if (cat) ears = `<path d="M54 74 L62 28 L92 56" fill="${PAPER}" ${L}/><path d="M146 74 L138 28 L108 56" fill="${PAPER}" ${L}/><path d="M64 60 L67 42 L80 54" fill="none" stroke="${TERRA}" stroke-width="${sw}" stroke-linecap="round"/><path d="M136 60 L133 42 L120 54" fill="none" stroke="${TERRA}" stroke-width="${sw}" stroke-linecap="round"/>`;
  else if (ear === 0) ears = `<path d="M60 64 Q34 70 38 118 Q44 132 58 118 Q62 96 70 78" fill="${PAPER}" ${L}/><path d="M140 64 Q166 70 162 118 Q156 132 142 118 Q138 96 130 78" fill="${PAPER}" ${L}/>`;
  else if (ear === 1) ears = `<path d="M52 86 Q30 22 70 30 Q84 34 90 52" fill="${PAPER}" ${L}/><path d="M148 86 Q170 22 130 30 Q116 34 110 52" fill="${PAPER}" ${L}/><path d="M56 66 Q50 40 68 42" fill="none" stroke="${TERRA}" stroke-width="${sw}" stroke-linecap="round"/><path d="M144 66 Q150 40 132 42" fill="none" stroke="${TERRA}" stroke-width="${sw}" stroke-linecap="round"/>`;
  else ears = "";
  const flaps = !cat && ear === 2 ? `<path d="M58 52 Q46 72 58 92 Q72 84 82 56 Q70 46 58 52 Z" fill="${PAPER}" ${L}/><path d="M142 52 Q154 72 142 92 Q128 84 118 56 Q130 46 142 52 Z" fill="${PAPER}" ${L}/>` : "";
  // Markings: a soft solid patch over one eye (mark 0), a wide soft blaze on dogs or
  // forehead stripes on cats (mark 1), or a clear face (mark 2).
  const marks = mark === 0 ? `<circle cx="124" cy="88" r="17" fill="${TERRA}" fill-opacity="0.18"/>`
    : mark === 1 ? (cat ? `<path d="M90 50 L92 64 M100 47 L100 62 M110 50 L108 64" stroke="${TERRA}" stroke-width="${sw}" stroke-linecap="round"/>` : `<ellipse cx="100" cy="72" rx="20" ry="22" fill="${TERRA}" fill-opacity="0.16"/>`)
    : "";
  const whiskers = cat ? `<path d="M74 118 L46 112 M74 124 L46 126 M126 118 L154 112 M126 124 L154 126" stroke="${INK}" stroke-width="${Math.max(1.2, sw * .7)}" stroke-linecap="round" opacity=".7"/>` : "";
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Line illustration of ${p.name}, a ${cat ? "cat" : "dog"}">
    <path d="M46 200 Q50 150 100 146 Q150 150 154 200" fill="${PAPER}" ${L}/>
    <path d="M70 160 Q100 172 130 160" fill="none" stroke="${TERRA}" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="174" r="6" fill="${PAPER}" stroke="${TERRA}" stroke-width="${sw}"/>
    ${ears}
    <ellipse cx="100" cy="96" rx="${cat ? 50 : 52}" ry="${cat ? 46 : 50}" fill="${dark ? "#E9E3D6" : PAPER}" ${L}/>
    ${marks}
    ${flaps}
    <circle cx="80" cy="92" r="5" fill="${INK}"/><circle cx="120" cy="92" r="5" fill="${INK}"/>
    <path d="M93 110 Q100 104 107 110 Q100 117 93 110 Z" fill="${TERRA}"/>
    <path d="M100 116 Q100 124 90 126 M100 116 Q100 124 110 126" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round"/>
    ${tongue ? `<path d="M95 127 Q100 138 105 127" fill="${TERRA}" opacity=".85"/>` : ""}
    ${whiskers}
  </svg>`;
}



// --- Pet picture: the shelter's own listing photo when one is given (an http or https
// URL in the optional "photo" field, or a blob: URL for a local preview), otherwise the illustration. If the photo fails to
// load, the illustration shows instead. ---
function photoUrl(p) {
  if (!p || typeof p.photo !== "string" || !p.photo.trim()) return "";
  try { const u = new URL(p.photo.trim(), typeof location !== "undefined" ? location.href : "https://example.org/"); return /^https?:$/.test(u.protocol) || u.protocol === "blob:" ? u.href : ""; }
  catch { return ""; }
}
function petImage(p, size = 140, sw = 1.8) {
  const url = photoUrl(p);
  if (!url) return portrait(p, sw);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return `<span class="ph"><img src="${esc(url)}" alt="Photo of ${esc(p.name || "the pet")} from the shelter's listing" width="${size}" height="${size}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('fail')">${portrait(p, sw)}</span>`;
}

root.FurGuardShared = { COLORS, needs, reason, portrait, petImage, photoUrl };
})(typeof window !== "undefined" ? window : globalThis);
