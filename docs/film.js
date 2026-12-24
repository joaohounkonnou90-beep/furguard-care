/* FurGuard & Care: scenes of the presentation film, driven by the page's own real values.
   Presentation only: reads what the page, the model and the Worker already produced. */
(() => {
  "use strict";
  const $ = (i) => document.getElementById(i);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

  /* Scene 2: the six demo pets with the highest live risk */
  const FOCUS = { Pepper: "40% 40%", Bella: "60% 30%", Max: "50% 35%", Milo: "60% 40%", Hitam: "45% 35%", Lola: "60% 34%" };
  const six = $("six");
  const drawSix = () => {
    const e = window.__fgEngine, M = window.FurGuardModel;
    if (!six || !e || !M || six.children.length) return;
    e.pets.filter((p) => p.photo)
      .map((p) => ({ p, v: Math.round(100 * M.calibrate(e.cal, M.rawProba(e.model, M.makeFeatures(p, e.spec)))) }))
      .sort((a, b) => b.v - a.v).slice(0, 6)
      .forEach(({ p, v }, i) => {
        const li = el("li"); li.style.setProperty("--i", i); li.style.setProperty("--p", v);
        const pic = el("span", "por"), im = el("img");
        im.src = p.photo.replace(".jpg", p.name === "Milo" ? "-720.webp" : "-480.webp"); im.alt = `Stock photo for the demo profile ${p.name}`;
        im.width = im.height = 240; im.decoding = "async"; im.style.objectPosition = FOCUS[p.name] || p.photo_focus || "50% 40%";
        pic.append(im); li.append(pic, el("b", "", v + "%"), el("span", "nm", p.name)); six.append(li);
      });
  };
  document.addEventListener("fg-engine-ready", drawSix); drawSix();

  /* Scene 4: the bar repeats the bill, line by line */
  const bar = $("moneybar");
  if (bar) {
    const num = (i) => parseFloat(($(i).textContent.match(/[\d,]+\.\d+/) || ["0"])[0].replace(/,/g, "")) || 0;
    const rm = (x) => "RM " + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const sync = () => {
      const g = num("b-gift"), f = num("b-fee"), monthly = !$("b-recrow").hidden, r = monthly ? num("b-rec") : 0, n = num("b-net");
      if (!g) return;
      bar.style.setProperty("--n", n / g); bar.style.setProperty("--f", f / g); bar.style.setProperty("--r", r / g);
      $("mbPct").textContent = Math.round((100 * n) / g) + "%";
      $("mbGift").textContent = rm(g) + (monthly ? " every month" : ", once");
      $("mbNet").textContent = rm(n);
      $("mbFee").textContent = "Card fee, 3% + RM 1: " + rm(f);
      $("mbRec").textContent = monthly ? "Recurring billing, 0.7%: " + rm(r) : "";
    };
    new MutationObserver(sync).observe(document.querySelector(".bill"), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    sync();
  }

  /* Scene 5: twenty requests fly to the layer that really stopped them */
  const field = $("field");
  if (field) {
    const GATES = [["invalid", "Invalid data", 36], ["rate_limit", "Rate limit", 62], ["turnstile", "Human check", 88]];
    const dots = Array.from({ length: 20 }, (_, i) => { const d = el("i"); d.style.setProperty("--d", i); field.append(d); return d; });
    const gates = GATES.map(([k, name, x]) => { const g = el("div", "gate"); g.style.left = x + "%"; const n = el("b", "", ""); g.append(el("span", "", name), n); field.append(g); return { k, x, g, n }; });
    const home = () => dots.forEach((d, i) => { d.style.left = 3 + ((i * 7) % 4) * 5 + "%"; d.style.top = 6 + ((i * 37) % 80) + "%"; d.classList.remove("hit", "lost"); });
    home();
    $("attack").addEventListener("click", () => {
      home(); gates.forEach(({ g, n }) => { g.classList.remove("on"); n.textContent = ""; });
      $("arenaN").textContent = "…"; $("arenaL").textContent = "waiting for the Worker’s answers";
      $("trustT").innerHTML = "I <em>attack</em> my own system.";
    });
    document.addEventListener("fg-attack-done", (e) => {
      const t = { ...e.detail.tally }, accepted = t.accepted || 0, lost = t.network || 0, blocked = 20 - accepted - lost;
      let i = 0;
      gates.forEach(({ k, x, g, n }) => {
        const c = t[k] || 0; n.textContent = c; g.classList.toggle("on", c > 0);
        for (let j = 0; j < c; j++, i++) { const d = dots[i]; d.classList.add("hit"); d.style.left = `calc(${x}% - ${18 + (j % 3) * 14}px)`; d.style.top = 6 + (80 / Math.max(1, c)) * (j + 0.4) + "%"; }
      });
      for (let j = 0; j < accepted; j++, i++) dots[i].style.left = "97%";
      for (let j = 0; j < lost; j++, i++) dots[i].classList.add("lost");
      if (lost === 20) { $("arenaN").textContent = "–"; $("arenaL").textContent = "no answer from the Worker"; return; }
      $("trustT").innerHTML = `<em>${blocked}</em> of <em>20</em> blocked.`;
      $("arenaN").textContent = accepted; $("arenaL").textContent = accepted ? "forged requests accepted" : "forged entries written";
    });
  }

  /* Scene 7: score ring and measured bars on the photo coach */
  const shots = $("shots");
  if (shots) {
    const dress = () => shots.querySelectorAll(".shot:not([data-film])").forEach((c) => {
      const b = c.querySelector("b"), nums = c.querySelector(".nums"); if (!b || !nums) return;
      c.dataset.film = "1"; const v = +b.textContent; c.style.setProperty("--p", v); c.classList.toggle("low", v < 60);
      const m = /Sharpness (\d+) · brightness (\d+)/.exec(nums.textContent);
      if (!m) return;
      const box = el("div", "mbars");
      [["Sharpness", +m[1], 478], ["Brightness", +m[2], 255]].forEach(([n, x, max]) => { const r = el("div"); r.style.setProperty("--v", Math.min(100, (100 * x) / max) + "%"); r.append(el("span", "", n), el("b", "", x), el("i")); box.append(r); });
      nums.before(box); nums.textContent = nums.textContent.split(" · ").slice(2).join(" · ");
    });
    new MutationObserver(dress).observe(shots, { childList: true });
    const demo = $("demoShot");
    demo.addEventListener("click", async () => {
      demo.disabled = true;
      try {
        const blob = await (await fetch("img/hitam.jpg")).blob(), dt = new DataTransfer();
        dt.items.add(new File([blob], "demo-dog.jpg", { type: "image/jpeg" }));
        $("files").files = dt.files; $("files").dispatchEvent(new Event("change", { bubbles: true }));
      } catch { demo.textContent = "The demo photo could not load"; }
      demo.disabled = false;
    });
  }
})();
