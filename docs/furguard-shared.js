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

// --- Simple illustrated portrait, drawn from species, coat colours and a stable
// hash of the pet's name, so every pet keeps the same face but faces differ ---
function portrait(p) {
  const c = COLORS[p.color1][1], c2 = p.color2 ? COLORS[p.color2][1] : c;
  const h = [...String(p.name || p.id || "")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const eye = p.color1 === 1 ? "#f3d36b" : "#1b2030";
  const collar = ["#e8553e", "#2f7d6d", "#3b6fd8", "#d9a21b"][(h >> 5) % 4];
  const cat = p.type === 2, earStyle = h % 3, mark = (h >> 2) % 3, tongue = !cat && (h >> 4) % 2 === 1;
  let ears;
  if (cat) ears = `<path d="M40 70 L52 16 L84 48 Z" fill="${c}"/><path d="M160 70 L148 16 L116 48 Z" fill="${c}"/><path d="M50 58 L55 30 L72 47 Z" fill="#f2a7a0"/><path d="M150 58 L145 30 L128 47 Z" fill="#f2a7a0"/>`;
  else if (earStyle === 0) ears = `<ellipse cx="44" cy="88" rx="22" ry="46" fill="${c2}" transform="rotate(18 44 88)"/><ellipse cx="156" cy="88" rx="22" ry="46" fill="${c2}" transform="rotate(-18 156 88)"/>`;
  else if (earStyle === 1) ears = `<path d="M44 74 Q40 26 70 34 L82 52 Z" fill="${c2}"/><path d="M156 74 Q160 26 130 34 L118 52 Z" fill="${c2}"/><path d="M54 64 Q52 40 68 44 L74 54 Z" fill="#f2a7a0" opacity=".7"/><path d="M146 64 Q148 40 132 44 L126 54 Z" fill="#f2a7a0" opacity=".7"/>`;
  else ears = `<path d="M48 56 Q40 40 70 38 Q66 62 48 72 Z" fill="${c2}"/><path d="M152 56 Q160 40 130 38 Q134 62 152 72 Z" fill="${c2}"/>`;
  const marks = mark === 0 ? `<ellipse cx="126" cy="84" rx="22" ry="18" fill="${c2}" opacity=".9"/>`
    : mark === 1 ? (cat ? `<path d="M90 44 L92 62 M100 40 L100 60 M110 44 L108 62" stroke="${c2 === c ? "rgba(0,0,0,.18)" : c2}" stroke-width="5" stroke-linecap="round"/>` : `<path d="M100 38 Q90 70 100 108 Q110 70 100 38 Z" fill="#fff" opacity=".7"/>`)
    : "";
  const whiskers = cat ? `<path d="M70 120 L40 114 M70 126 L40 128 M130 120 L160 114 M130 126 L160 128" stroke="#3a2a2a" stroke-width="2" stroke-linecap="round" opacity=".55"/>` : "";
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Illustration of ${p.name}">
    <ellipse cx="100" cy="196" rx="70" ry="10" fill="rgba(0,0,0,.12)"/>
    <path d="M40 200 Q42 140 100 138 Q158 140 160 200 Z" fill="${c}"/>
    <path d="M62 152 Q100 168 138 152" stroke="${collar}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="100" cy="166" r="7" fill="#f4c542"/>
    ${ears}
    <circle cx="100" cy="96" r="62" fill="${c}"/>
    ${marks}
    <ellipse cx="100" cy="122" rx="${cat ? 26 : 32}" ry="${cat ? 18 : 24}" fill="#fff" opacity=".85"/>
    <circle cx="78" cy="92" r="8" fill="${eye}"/><circle cx="122" cy="92" r="8" fill="${eye}"/>
    <circle cx="80" cy="89" r="2.5" fill="#fff"/><circle cx="124" cy="89" r="2.5" fill="#fff"/>
    <path d="M92 112 Q100 104 108 112 Q100 120 92 112 Z" fill="#3a2a2a"/>
    ${tongue ? `<path d="M94 128 Q100 142 106 128 Z" fill="#e8708a"/>` : ""}
    <path d="M100 118 Q100 128 90 130 M100 118 Q100 128 110 130" stroke="#3a2a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${whiskers}
  </svg>`;
}


root.FurGuardShared = { COLORS, needs, reason, portrait };
})(typeof window !== "undefined" ? window : globalThis);
