// Checks that the donor page and the Worker compute fees identically, in whole cents,
// and that the lines always add up to the gift. Run: node scripts/test_fees.mjs
import { readFileSync } from "node:fs";
const grab = (file, sig) => {
  const src = readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const i = src.indexOf(sig); if (i < 0) throw new Error("fees() not found in " + file);
  let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); }
};
const pageSrc = grab("docs/index.html", "function fees(gift)");
const workerSrc = grab("worker/src/index.js", "function fees(gift, mode)");
// Compiled once: rebuilding the function for each of the 999,002 cases took many minutes.
const pageFees = new Function("state", "gift", pageSrc + "; return fees(gift);");
const page = (gift, mode) => pageFees({ mode }, gift);
const worker = new Function(workerSrc + "; return fees;")();
const cents = (x) => Math.round(x * 100);
let n = 0, fail = 0;
for (let c = 500; c <= 500000; c++) for (const mode of ["monthly", "once"]) {
  const g = c / 100, p = page(g, mode), w = worker(g, mode); n++;
  const ok = cents(p.card) + cents(p.rec) + cents(p.net) === c && cents(w.fees) + cents(w.net) === c
    && cents(p.card) + cents(p.rec) === cents(w.fees) && cents(p.net) === cents(w.net);
  if (!ok && fail++ < 5) console.log("FAIL", g, mode, p, w);
}
const ref = page(30, "monthly");
const refOk = ref.card === 1.9 && ref.rec === 0.21 && ref.net === 27.89;
console.log(`${n} amounts x modes checked, ${fail} failures; RM 30 monthly -> fee ${ref.card}, recurring ${ref.rec}, net ${ref.net} ${refOk ? "(matches spec)" : "(MISMATCH)"}`);
process.exit(fail || !refOk ? 1 : 0);
