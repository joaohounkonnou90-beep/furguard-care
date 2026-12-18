/* FurGuard & Care — Photo coach.
 * Measures a listing photo in the browser (nothing is uploaded) and turns the numbers into plain advice.
 * These are image-quality measurements, not a prediction of clicks: the Pawpularity metadata flags were
 * found to have almost no predictive power, so no "x % more views" figure is ever claimed.
 * Thresholds are provisional and documented in THRESHOLDS below.
 */
(function (root) {
  "use strict";

  const SIZE = 400; // analysis resolution (long side), keeps every photo comparable
  const THRESHOLDS = {
    sharpness: 60,      // variance of the Laplacian below this = blurry
    darkMean: 70,       // mean luminance (0-255) below this = too dark
    brightMean: 200,    // mean luminance above this = washed out
    contrast: 35,       // std of luminance below this = flat
    clipped: 0.12,      // share of pixels at pure black or pure white
    centre: 0.42,       // share of detail in the central area below this = subject small or off-centre
    minSide: 500,       // original short side below this = low resolution
  };

  // Image (img, ImageBitmap or canvas) -> grayscale Float32Array at analysis size
  function toGray(img) {
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const k = SIZE / Math.max(w0, h0);
    const w = Math.max(8, Math.round(w0 * k)), h = Math.max(8, Math.round(h0 * k));
    const c = (typeof OffscreenCanvas !== "undefined") ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const g = new Float32Array(w * h);
    for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    return { g, w, h, w0, h0 };
  }

  function measure(img) {
    const { g, w, h, w0, h0 } = toGray(img);
    let sum = 0, sum2 = 0, clip = 0;
    for (let i = 0; i < g.length; i++) { const v = g[i]; sum += v; sum2 += v * v; if (v <= 4 || v >= 251) clip++; }
    const n = g.length, mean = sum / n, contrast = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    // Laplacian: sharpness (variance) and where the detail sits (energy in the central 60 %)
    let ls = 0, ls2 = 0, cnt = 0, eAll = 0, eMid = 0;
    const x0 = Math.floor(w * 0.2), x1 = Math.ceil(w * 0.8), y0 = Math.floor(h * 0.2), y1 = Math.ceil(h * 0.8);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const l = g[i - 1] + g[i + 1] + g[i - w] + g[i + w] - 4 * g[i];
        ls += l; ls2 += l * l; cnt++;
        const e = Math.abs(l); eAll += e;
        if (x >= x0 && x < x1 && y >= y0 && y < y1) eMid += e;
      }
    }
    const lm = ls / cnt;
    return {
      sharpness: ls2 / cnt - lm * lm,
      brightness: mean,
      contrast,
      clipped: clip / n,
      centre: eAll ? eMid / eAll : 0,  // a uniform image gives about 0.36 (the central area's share)
      width: w0, height: h0,
    };
  }

  // Numbers -> score (0-100) and advice, worst problem first
  function advise(m) {
    const T = THRESHOLDS, tips = [];
    let s = 100;
    if (m.sharpness < T.sharpness) { const p = Math.min(40, 40 * (1 - m.sharpness / T.sharpness) + 10); s -= p; tips.push({ w: p, t: "The photo looks blurry. Hold the phone still, tap the pet's eyes to focus, or use more light." }); }
    if (m.brightness < T.darkMean) { const p = Math.min(25, (T.darkMean - m.brightness) / 2 + 8); s -= p; tips.push({ w: p, t: "Too dark. Take the photo near a window or outdoors in the shade." }); }
    if (m.brightness > T.brightMean) { const p = Math.min(20, (m.brightness - T.brightMean) / 2 + 6); s -= p; tips.push({ w: p, t: "Too bright: details are lost. Avoid direct sun and the flash." }); }
    if (m.contrast < T.contrast) { const p = 12; s -= p; tips.push({ w: p, t: "Flat, low-contrast picture. Choose a plain background of a different colour from the coat." }); }
    if (m.clipped > T.clipped) { const p = 8; s -= p; tips.push({ w: p, t: "Large areas are pure black or white. Move away from strong backlight." }); }
    if (m.centre < T.centre) { const p = 15; s -= p; tips.push({ w: p, t: "The pet seems small or off-centre. Get closer, at the pet's eye level, and fill the frame." }); }
    if (Math.min(m.width, m.height) < T.minSide) { const p = 10; s -= p; tips.push({ w: p, t: `Low resolution (${m.width}×${m.height}). Upload the original photo, not a screenshot.` }); }
    tips.sort((a, b) => b.w - a.w);
    return { score: Math.max(0, Math.round(s)), tips: tips.map((x) => x.t) };
  }

  function analyse(img) { const m = measure(img); return Object.assign({ metrics: m }, advise(m)); }

  // Self-check: blur and darken a copy of the photo and confirm the measures react (shown to judges)
  function degrade(img, kind) {
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const c = document.createElement("canvas"); c.width = w0; c.height = h0;
    const x = c.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.filter = kind === "blur" ? `blur(${Math.max(3, Math.round(Math.max(w0, h0) / 120))}px)` : "brightness(35%)";
    x.drawImage(img, 0, 0);
    return c;
  }

  const api = { measure, advise, analyse, degrade, THRESHOLDS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FurGuardPhotoCoach = api;
})(typeof window !== "undefined" ? window : globalThis);
