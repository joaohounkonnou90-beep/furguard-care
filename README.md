# FurGuard & Care

Browser-side machine learning that helps PetFinder.my shelters and donors find the pets that wait longest for adoption. Built for the Kaggle hackathon **PetFinder.my – AI Fur Good**.

**Live demo:** https://joaohounkonnou90-beep.github.io/furguard-care/ (donor page) · [shelter tester](https://joaohounkonnou90-beep.github.io/furguard-care/shelter.html) · [listing widget](https://joaohounkonnou90-beep.github.io/furguard-care/widget.html)

## What works today

| Part | Status |
| --- | --- |
| Model 1 — long-stay risk (P(not adopted within 100 days)) | Trained and validated in a public Kaggle notebook |
| Shelter tester — type a new pet, get a calibrated risk and its 3 main drivers | Live, runs 100 % in the browser |
| Donor page — 3-question quiz, pets ranked by risk, monthly needs, exact fees, test-mode sponsorship, certificate, share link, ledger | Live (test mode, shared public ledger) |
| Photo coach — measures sharpness, light, contrast and framing in the browser, picks the best cover photo, and proves itself by re-scoring a blurred and a darkened copy | Live, on the shelter page |
| Embeddable listing widget — one script tag under any listing, Shadow DOM, risk computed by the visitor's browser | Live |
| Bot protection (Turnstile + Worker) and public ledger | Live (test mode) |
| Stripe test checkout | In progress |

## Model 1 results (5-fold CV grouped by `RescuerID`, 14,993 listings)

| Model | ROC-AUC | PR-AUC | Brier |
| --- | --- | --- | --- |
| Age rule (no training) | 0.643 | 0.366 | – |
| Logistic regression | 0.677 | 0.443 | 0.186 |
| **LightGBM, deployed features (browser)** | **0.748** | **0.532** | **0.170** |
| LightGBM, research ceiling (paid Google NLP/Vision features) | 0.757 | 0.538 | 0.168 |

- Dropping the features that need paid Google APIs costs only 0.009 ROC-AUC: inference runs for free in the browser.
- A random split would overstate ROC-AUC by +0.033, because one rescuer posts many similar listings. All scores above are grouped by rescuer.

## How it runs for $0

The LightGBM model (450 trees) is exported to `docs/furguard_risk_trees.json` and evaluated in plain JavaScript (`docs/furguard-model.js`): no server, no API call. Scoring one pet takes a few hundredths of a millisecond on a laptop and the full 12-factor explanation well under a millisecond; the pages measure and show the time on the visitor's own device (`docs/timing.js`). A test checks that the JavaScript output matches LightGBM to 1e-15. Probabilities are calibrated with isotonic regression (`docs/calibration.json`); the exact feature rules are in `docs/feature_spec.json`.

## Repository layout

```
docs/       static site served by GitHub Pages (donor page, shelter tester, model files, synthetic pets)
scripts/    make_synthetic_pets.py: generates the invented demo pets (seed 7)
notebook/   Kaggle notebook (training, validation, export) and its figures
```

## Embed the widget

```html
<div class="furguard-pet"
     data-pet='{"name":"Bruno","type":1,"age_months":96,"color1":1,"vaccinated":1,"photo_amt":2,"description":"..."}'
     data-sponsor-url="https://your-shelter.example/sponsor"></div>
<script src="https://joaohounkonnou90-beep.github.io/furguard-care/widget.js" async></script>
```

Fields use the PetFinder.my listing codes; missing ones get neutral defaults. The widget loads the model once (about 1 MB, cached), styles itself in a Shadow DOM, and sends no data anywhere.

## Data

Trained only on the permitted Kaggle dataset `petfinder-adoption-prediction`. **No competition data is stored in this repository**: re-run the notebook on Kaggle to reproduce the model. Pets shown on the site are invented by `scripts/make_synthetic_pets.py` from hand-set distributions; their risk is computed live by the model.

## Photo coach

`docs/photo-coach.js` measures each photo at 400 px in the browser: variance of the Laplacian (sharpness), mean and spread of luminance (light, contrast), share of clipped pixels, and the share of detail in the central 60 % of the frame. Thresholds are provisional and listed in the file. It does not predict clicks: the Pawpularity metadata flags explain almost none of the score, so no percentage is promised. A built-in check blurs and darkens a copy of the best photo; both copies must score lower.

## Payments

The demo simulates payment, as the competition requires. In production the payment account belongs to PetFinder.my or the shelter (Stripe Malaysia or a local FPX gateway) and pays them directly; FurGuard only ranks pets and draws the interface, and never holds money.

## Fees shown to donors

Card fee: Stripe Malaysia, 3% + RM 1.00 per transaction; recurring billing adds 0.7%. The fixed RM 1 makes small one-off gifts expensive (13% on RM 10), so the page encourages monthly sponsorships. Monthly care budgets come from a transparent rule table in `docs/furguard-shared.js`, not from the model, and must be validated with a partner shelter.

## Limitations

- Listings from Malaysia, 2018–2019; adoption behaviour may have changed.
- A high risk is a statistical pattern, not a verdict on a pet, and not proof that a donation changes the outcome.
- The model ignores photo content; text features are simple counts and keywords.

## License

MIT
