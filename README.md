# FurGuard & Care

Browser-side machine learning that helps PetFinder.my shelters and donors find the pets that wait longest for adoption. Built for the Kaggle hackathon **PetFinder.my – AI Fur Good**.

**Live shelter tester:** https://joaohounkonnou90-beep.github.io/furguard-care/

## What works today

| Part | Status |
| --- | --- |
| Model 1 — long-stay risk (P(not adopted within 100 days)) | Trained and validated in a public Kaggle notebook |
| Shelter tester — type a new pet, get a calibrated risk and its 3 main drivers | Live, runs 100 % in the browser |
| Donor flow, bot protection, transparency ledger, embeddable widget | In progress |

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

The LightGBM model (450 trees) is exported to `docs/furguard_risk_trees.json` and evaluated in plain JavaScript (`docs/furguard-model.js`): no server, no API call, under 1 ms per prediction. A test checks that the JavaScript output matches LightGBM to 1e-15. Probabilities are calibrated with isotonic regression (`docs/calibration.json`); the exact feature rules are in `docs/feature_spec.json`.

## Repository layout

```
docs/       static site served by GitHub Pages (tester + model files)
notebook/   Kaggle notebook (training, validation, export) and its figures
```

## Data

Trained only on the permitted Kaggle dataset `petfinder-adoption-prediction`. **No competition data is stored in this repository**: re-run the notebook on Kaggle to reproduce the model. Example pets shown in the tester are invented.

## Limitations

- Listings from Malaysia, 2018–2019; adoption behaviour may have changed.
- A high risk is a statistical pattern, not a verdict on a pet, and not proof that a donation changes the outcome.
- The model ignores photo content; text features are simple counts and keywords.

## License

MIT
