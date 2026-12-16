# AgriFiber AI — updated milestone

## Project journeys

1. **Suitability Check** — choose a crop and plant part. The saved Decision Tree model is called with its exact five training features. The composition median uses exact crop-part records where available; if none are complete, it falls back to crop-level and then overall training-dataset medians. The UI labels any fallback.
2. **Recommendations** — choose a manufacturing purpose and season. A purpose-specific material-property screen is combined with a capped bonus from actual seller-listed quantities for the selected season. No listing means no assumed commercial supply. Results are indicative, not validated product-performance claims.
3. **Buyer / Seller Marketplace** — pilot registration, farmer residue listings, season, quantity, asking price, village/district and user-entered map coordinates. Buyers can submit bids; L1 and L2 show the lowest and second-lowest seller asking-price quotations for the same residue and season. The marketplace uses a local SQLite database. This is a prototype, not a full GeM procurement/payment/verification system. The separate Source Finder still shows only verified source-register data.

The Compare page and algorithm-comparison UI have been removed. Existing visual styling is retained. Navbar navigation uses React Router links so Home returns to `/` from every page.

## Start the project (PowerShell)

Backend, from the project root:

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install --only-binary=:all: -r backend\requirements.txt
python -m uvicorn backend.main:app --reload
```

Frontend, in a second PowerShell window:

```powershell
cd frontend\app
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). API docs: http://127.0.0.1:8000/docs.

Keep scikit-learn at **1.6.1** to match the supplied joblib model.

## Important data constraints

- The checker does not block predictions for low-record combinations. It uses exact-combination chemistry when available, otherwise a clearly labelled broader median fallback. Fallback predictions have greater uncertainty.
- Composition values are dataset medians, not lab measurements.
- Purpose scores use the existing dataset indicators where available plus distinct application-specific weights. They are transparent heuristics, not trained manufacturing models.
- The current dataset supports only a small number of eligible crops (Barley, Maize, Rice and Wheat). The engine returns fewer than five if fewer than five eligible crops exist.
- Source data is not currently populated. No supplier, district quantity, location, price or season is fabricated.


## Marketplace pilot notes

- Seller coordinates are entered by the seller and displayed on OpenStreetMap; the app does not infer a farm location.
- Buyer/seller IDs are prototype session identifiers, not secure authentication. Do not use real sensitive identity or payment information.
- L1 = lowest seller asking-price quote; L2 = second-lowest seller asking-price quote among listings for the same residue and season. L2 is unavailable until a second comparable seller listing exists.
- To use the trained model, install the exact pinned dependencies in `backend/requirements.txt`, especially `scikit-learn==1.6.1`, before starting FastAPI.


## Latest functionality and model notes

- Suitability Checker calls the saved Decision Tree pipeline at `backend/models/agrifiber_Decision Tree_model.joblib`. It sends exactly the five trained features listed in `backend/model_metadata.json`; `Availability_Season` is not passed to this model.
- If a selected crop/residue-part group has no complete composition rows, the API falls back to the selected crop median and then the overall dataset median. The Decision Tree still runs; the UI labels the fallback instead of blocking the result.
- The training catalogue now includes `Availability_Season` as crop-level metadata: Barley=Rabi, Maize=All Year Round, Rice=Kharif, Sorghum=Kharif, Wheat=Rabi, Soybean=Kharif. This is a provisional Punjab crop-calendar mapping and must be validated against local residue collection dates.
- Purpose recommendations use the saved Decision Tree prediction plus a transparent purpose-specific property score, crop-level seasonal match, and an additional bonus only for actual farmer marketplace listings. The purpose score is a screening heuristic, not a separately trained product-performance model.
- Buyer/seller marketplace registrations and listings are stored in a local SQLite database. Seller-entered quantity, prices and coordinates are not independently verified. L1/L2 are the lowest and second-lowest comparable seller asking-price quotes for the same crop, residue part and season; they are not official GeM tender outcomes.

## Run locally

Backend (Python 3.13 recommended; use the pinned scikit-learn version):

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Frontend (in a second terminal):

```powershell
cd frontend\app
npm install
npm run dev
```

Use the exact `scikit-learn==1.6.1` pin in `backend/requirements.txt` to load the supplied joblib model. Do not retrain or replace the model unless you intentionally create a new version and update its metadata.

## Login, seller map and database

- The navigation bar has a **Login** dropdown with Buyer and Seller entry points.
- The login page follows a two-column portal layout and omits CAPTCHA. The **Not a user? Register** link switches to registration on the same page.
- Buyer and seller profiles and seller residue listings are stored in `backend/data/agrifiber_marketplace.sqlite3` (SQLite). Keep this database file when updating the app if you need to retain accounts/listings.
- Seller listings require latitude and longitude. The marketplace map plots only coordinates submitted with saved seller listings; it does not fabricate farmer locations. OpenStreetMap/Leaflet tiles are used for the combined seller map.
- Prototype login is phone-number + role matching only. It is not production authentication; add OTP/password verification and security controls before deployment.

## Recommendation screening update

Buyer recommendations now expose only Textiles, Paper, Packaging, and Ropes / Sacks, using the row-level Purpose and Purpose_Classification_Method columns in the updated purpose-classified dataset. Records can be assigned to multiple purposes. Candidates are ranked by dataset Fiber_Suitability class, then descending Fiber_Suitability_Score, with Strict Rule preferred over Relative Composition when suitability is otherwise comparable. Seasonal generation metadata and actual seller listings remain secondary tie-breakers. The saved Decision Tree and its five input features are unchanged; its prediction is shown separately from the dataset purpose assignment. Relative Composition is a dataset-relative fallback, not experimentally validated industrial suitability.


### Marketplace deployment note

The frontend and all users must point to the same running backend/database for seller registrations and listings to be shared. Set `VITE_API_BASE_URL` to the public FastAPI base URL when the API is hosted on a different domain. For same-origin deployments, the frontend uses its own origin automatically; local development uses `http://127.0.0.1:8000`. Seller map pins are estimated from village and district using OpenStreetMap geocoding and are approximate, not exact farm coordinates.
