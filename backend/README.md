# AgriFiber AI backend

Punjab-focused FastAPI service for crop-residue composition profiles, provisional Decision Tree suitability predictions, purpose-specific material screening, and a verified-source register.

## Run

From the repository root:

```powershell
.\.venv\Scripts\Activate.ps1
python -m uvicorn backend.main:app --reload
```

API docs: http://127.0.0.1:8000/docs

## Main endpoints

- `GET /api/health` — service/model/data status
- `GET /api/residues` — eligible crop/plant-part profiles
- `GET /api/residues/detail?crop=Rice&plant_part=Straw` — median chemistry profile
- `POST /api/predict` — provisional Decision Tree classification for selected crop and part
- `GET /api/purposes` — supported purpose labels
- `POST /api/recommendations` — purpose-specific screening and best available plant part per crop
- `GET /api/sources` — verified source records only

## Recommendation method and constraints

1. Buyer-facing purposes are restricted to Textiles, Paper, Packaging, and Ropes / Sacks. `Other` records are excluded.
2. Purpose assignment is read from the updated row-level dataset. A material record may belong to multiple purposes; assigned records are grouped by crop and plant part for the shortlist.
3. Candidates are ranked by dataset `Fiber_Suitability` class, then descending `Fiber_Suitability_Score`, with `Strict Rule` preferred over `Relative Composition` when suitability is otherwise comparable. Crop-season and actual seller-listing signals remain later tie-breakers.
4. The Decision Tree receives only its trained inputs: `Crop`, `Plant part`, `Cellulose (%)`, `Lignin (%)`, and `Ash (%)`. Its prediction is displayed separately from the purpose classification.
5. `Pulp_Yield_Potential` and `Tensile_Strength_Potential` are dataset-derived indicators, not laboratory measurements.
6. Dataset suitability and purpose assignment are screening indicators, not validated end-product performance. Fibre length, fineness, flexibility, processing behaviour and finished-product tests are missing.
7. The source CSV is currently a header-only template. The API therefore reports that verified Punjab source data is unavailable; it does not fabricate suppliers, districts, coordinates or recoverable quantities.

## Model compatibility

The supplied joblib model was saved with scikit-learn 1.6.1. Keep `scikit-learn==1.6.1` from `requirements.txt` when loading it. Do not upgrade scikit-learn independently.

## Purpose-based recommendation update

The recommendation engine now reads `data/AgriFiber_ML_Training_Cleaned_With_Season_Purpose.csv`.
Buyer-facing purposes are restricted to Textiles, Paper, Packaging, and Ropes / Sacks. A record can belong to more than one purpose; the engine filters the row-level `Purpose` assignments and aggregates the assigned records by crop and plant part.

Ranking order: (1) dataset `Fiber_Suitability` class, (2) `Strict Rule` before `Relative Composition` when suitability classes are equal, (3) descending `Fiber_Suitability_Score`, then existing seasonal generation/listing signals as tie-breakers. The saved Decision Tree model and its five input features are unchanged; its prediction is displayed separately. `Other` records are not returned for buyer purpose recommendations.

`Relative Composition` entries are fallback candidates, not experimentally validated industrial suitability. Seller availability is derived only from actual marketplace listings.
