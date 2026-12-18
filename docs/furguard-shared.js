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

// --- Simple illustrated portrait, drawn from species and coat colour ---
function portrait(p) {
  const c = COLORS[p.color1][1], c2 = p.color2 ? COLORS[p.color2][1] : c;
  const eye = p.color1 === 1 ? "#f3d36b" : "#1b2030";
  const ears = p.type === 2
    ? `<path d="M38 62 L50 18 L78 48 Z" fill="${c}"/><path d="M162 62 L150 18 L122 48 Z" fill="${c}"/><path d="M47 52 L53 30 L68 47 Z" fill="#f2a7a0"/><path d="M153 52 L147 30 L132 47 Z" fill="#f2a7a0"/>`
    : `<ellipse cx="44" cy="86" rx="22" ry="46" fill="${c2}" transform="rotate(18 44 86)"/><ellipse cx="156" cy="86" rx="22" ry="46" fill="${c2}" transform="rotate(-18 156 86)"/>`;
  return `<svg viewBox="0 0 200 200" role="img" aria-label="Illustration of ${p.name}">
    <ellipse cx="100" cy="196" rx="70" ry="10" fill="rgba(0,0,0,.12)"/>
    <path d="M40 200 Q42 140 100 138 Q158 140 160 200 Z" fill="${c}"/>
    ${ears}
    <circle cx="100" cy="96" r="62" fill="${c}"/>
    <ellipse cx="128" cy="82" rx="22" ry="18" fill="${c2}" opacity=".9"/>
    <ellipse cx="100" cy="122" rx="${p.type === 2 ? 26 : 32}" ry="${p.type === 2 ? 18 : 24}" fill="#fff" opacity=".85"/>
    <circle cx="78" cy="92" r="8" fill="${eye}"/><circle cx="122" cy="92" r="8" fill="${eye}"/>
    <circle cx="80" cy="89" r="2.5" fill="#fff"/><circle cx="124" cy="89" r="2.5" fill="#fff"/>
    <path d="M92 112 Q100 104 108 112 Q100 120 92 112 Z" fill="#3a2a2a"/>
    <path d="M100 118 Q100 128 90 130 M100 118 Q100 128 110 130" stroke="#3a2a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
}


root.FurGuardShared = { COLORS, needs, reason, portrait };
})(typeof window !== "undefined" ? window : globalThis);
