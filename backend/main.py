
from pathlib import Path
import json, math
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
import sqlite3
from datetime import datetime

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / 'models' / 'agrifiber_Decision Tree_model.joblib'
DATA_PATH = BASE_DIR / 'data' / 'AgriFiber_ML_Training_Cleaned_With_Season_Purpose.csv'
METADATA_PATH = BASE_DIR / 'model_metadata.json'
SOURCES_PATH = BASE_DIR / 'data' / 'punjab_sources.csv'
FEATURES = ['Crop', 'Plant part', 'Cellulose (%)', 'Lignin (%)', 'Ash (%)']
TARGET = 'Fiber_Suitability'
MIN_PROFILE_RECORDS = 1
DB_PATH = BASE_DIR / 'data' / 'agrifiber_marketplace.sqlite3'
SEASONS = ['Kharif', 'Rabi', 'All Year Round']
CROP_SEASONS = {'Barley': 'Rabi', 'Maize': 'All Year Round', 'Rice': 'Kharif', 'Sorghum': 'Kharif', 'Wheat': 'Rabi', 'Soybean': 'Kharif'}

app = FastAPI(title='AgriFiber AI API', description='Punjab-focused crop-residue fibre suitability and purpose-based material discovery.', version='0.3.0')
app.add_middleware(CORSMiddleware, allow_origins=['http://localhost:5173', 'http://127.0.0.1:5173'], allow_credentials=True, allow_methods=['*'], allow_headers=['*'])
model = joblib.load(MODEL_PATH)
df = pd.read_csv(DATA_PATH)
# Crop-level residue-generation season. The Decision Tree input columns remain unchanged.
if 'Availability_Season' not in df.columns:
    df['Availability_Season'] = df['Crop'].astype(str).str.strip().map(CROP_SEASONS).fillna('Season to verify')
else:
    df['Availability_Season'] = df['Availability_Season'].astype(str).str.strip()
with open(METADATA_PATH, encoding='utf-8') as f: metadata = json.load(f)

class PredictionInput(BaseModel):
    crop: str = Field(min_length=1)
    plant_part: str = Field(min_length=1)
    cellulose: float | None = Field(default=None, ge=0, le=100)
    lignin: float | None = Field(default=None, ge=0, le=100)
    ash: float | None = Field(default=None, ge=0, le=100)

class PurposeRecommendInput(BaseModel):
    purpose: str = Field(min_length=2)
    top_n: int = Field(default=5, ge=1, le=10)
    season: str = 'Any season'

    @field_validator('purpose', 'season', mode='before')
    @classmethod
    def clean_recommendation_text(cls, value):
        return value.strip() if isinstance(value, str) else value

class SourceFilter(BaseModel):
    crop: str | None = None
    plant_part: str | None = None

class LoginInput(BaseModel):
    role: str
    phone: str = Field(min_length=6, max_length=30)

    @field_validator('role', mode='before')
    @classmethod
    def clean_role(cls, value):
        return value.strip().casefold() if isinstance(value, str) else value

    @field_validator('phone', mode='before')
    @classmethod
    def clean_phone(cls, value):
        return value.strip() if isinstance(value, str) else value

class RegistrationInput(BaseModel):
    role: str
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=30)
    district: str = Field(min_length=2, max_length=100)
    village: str = Field(min_length=2, max_length=120)

    @field_validator('role', mode='before')
    @classmethod
    def clean_role(cls, value):
        return value.strip().casefold() if isinstance(value, str) else value

    @field_validator('name', 'phone', 'district', 'village', mode='before')
    @classmethod
    def trim_registration_fields(cls, value):
        return value.strip() if isinstance(value, str) else value

class ListingInput(BaseModel):
    seller_id: int
    crop: str = Field(min_length=1)
    plant_part: str = Field(min_length=1)
    season: str = Field(min_length=1)
    quantity_tonnes: float = Field(gt=0)
    price_per_tonne: float = Field(gt=0)
    district: str = Field(min_length=2)
    village: str = Field(min_length=2)
    # Coordinates are optional: farmers only need to enter village and district.
    latitude: float | None = None
    longitude: float | None = None
    available_from: str | None = None
    notes: str = ''

    @field_validator('crop', 'plant_part', 'season', 'district', 'village', 'available_from', 'notes', mode='before')
    @classmethod
    def trim_listing_text(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator('season', mode='before')
    @classmethod
    def normalize_season(cls, value):
        if isinstance(value, str):
            cleaned = value.strip()
            for allowed in SEASONS:
                if cleaned.casefold() == allowed.casefold():
                    return allowed
        return value

class BidInput(BaseModel):
    listing_id: int
    buyer_id: int
    price_per_tonne: float = Field(gt=0)
    quantity_tonnes: float = Field(gt=0)


# Restrict the public catalogue to identifiable agricultural residue parts. Keep the
# original dataset category as the model input; never manufacture a new category.
RESIDUE_TERMS = ('straw', 'stover', 'stalk', 'cob', 'husk', 'hull', 'leaf', 'leaves', 'haulm')
NON_RESIDUE_TERMS = ('grain', 'meal', 'sprout', 'silage', 'fodder', 'ground', 'whole ear', 'bran', 'solubles', 'malt')

# Purpose profiles are transparent material-science screening rules, not trained
# application-performance models. All inputs are normalised to 0..1.
PURPOSES = {
 'paper': {'label':'Paper and pulp','cellulose':.28,'pulp':.34,'low_lignin':.18,'low_ash':.10,'ml':.10,'note':'Paper/pulp screening prioritises cellulose and the dataset pulp-yield indicator, while favouring lower lignin and ash. The pulp-yield field is a dataset-derived potential indicator, not a mill trial.'},
 'pulp': {'label':'Paper and pulp','cellulose':.28,'pulp':.34,'low_lignin':.18,'low_ash':.10,'ml':.10,'note':'Paper/pulp screening prioritises cellulose and the dataset pulp-yield indicator, while favouring lower lignin and ash. The pulp-yield field is a dataset-derived potential indicator, not a mill trial.'},
 'textile': {'label':'Textiles and clothing','cellulose':.36,'strength':.24,'low_lignin':.12,'low_ash':.12,'ml':.16,'note':'Textile screening prioritises cellulose and the dataset tensile-strength potential indicator. Fibre length, fineness, flexibility and spinning performance are absent, so this is a preliminary feedstock screen only.'},
 'clothing': {'label':'Textiles and clothing','cellulose':.36,'strength':.24,'low_lignin':.12,'low_ash':.12,'ml':.16,'note':'Textile screening prioritises cellulose and the dataset tensile-strength potential indicator. Fibre length, fineness, flexibility and spinning performance are absent, so this is a preliminary feedstock screen only.'},
 'rope': {'label':'Ropes and twine','cellulose':.25,'strength':.35,'low_lignin':.10,'low_ash':.10,'ml':.20,'note':'Cordage screening prioritises cellulose and the dataset tensile-strength potential indicator. Fibre length, bundle strength, flexibility and abrasion resistance are not measured.'},
 'twine': {'label':'Ropes and twine','cellulose':.25,'strength':.35,'low_lignin':.10,'low_ash':.10,'ml':.20,'note':'Cordage screening prioritises cellulose and the dataset tensile-strength potential indicator. Fibre length, bundle strength, flexibility and abrasion resistance are not measured.'},
 'packaging': {'label':'Sacks and packaging','cellulose':.25,'strength':.25,'pulp':.10,'low_ash':.20,'low_lignin':.05,'ml':.15,'note':'Packaging screening considers cellulose, the dataset tensile/pulp potential indicators and low ash. Burst, tear, moisture and converting tests are unavailable.'},
 'sack': {'label':'Sacks and packaging','cellulose':.25,'strength':.25,'pulp':.10,'low_ash':.20,'low_lignin':.05,'ml':.15,'note':'Packaging screening considers cellulose, the dataset tensile/pulp potential indicators and low ash. Burst, tear, moisture and converting tests are unavailable.'},
 'board': {'label':'Boards and composites','cellulose':.20,'strength':.30,'pulp':.10,'lignin':.10,'low_ash':.15,'ml':.15,'note':'Board/composite screening considers cellulose, the dataset tensile-strength potential indicator, lignin and ash. Panel tests and resin/process compatibility are missing.'},
 'composite': {'label':'Boards and composites','cellulose':.20,'strength':.30,'pulp':.10,'lignin':.10,'low_ash':.15,'ml':.15,'note':'Board/composite screening considers cellulose, the dataset tensile-strength potential indicator, lignin and ash. Panel tests and resin/process compatibility are missing.'},
 'biodegradable': {'label':'Biodegradable products','cellulose':.30,'pulp':.25,'low_lignin':.15,'low_ash':.15,'ml':.15,'note':'Biodegradable-product screening favours plant-derived cellulose and the dataset pulp-potential indicator. Biodegradation rate, toxicity, additives and end-of-life conditions are not measured.'}
}

def db_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_marketplace():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with db_conn() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, district TEXT NOT NULL, village TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS listings (id INTEGER PRIMARY KEY AUTOINCREMENT, seller_id INTEGER NOT NULL, crop TEXT NOT NULL, plant_part TEXT NOT NULL, season TEXT NOT NULL, quantity_tonnes REAL NOT NULL, price_per_tonne REAL NOT NULL, district TEXT NOT NULL, village TEXT NOT NULL, latitude REAL, longitude REAL, available_from TEXT, notes TEXT, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Open', FOREIGN KEY(seller_id) REFERENCES users(id));
        CREATE TABLE IF NOT EXISTS bids (id INTEGER PRIMARY KEY AUTOINCREMENT, listing_id INTEGER NOT NULL, buyer_id INTEGER NOT NULL, price_per_tonne REAL NOT NULL, quantity_tonnes REAL NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(listing_id) REFERENCES listings(id), FOREIGN KEY(buyer_id) REFERENCES users(id));
        """)
        # Older installations required farmers to enter coordinates. Rebuild only
        # that table when needed so existing listings and bids remain intact.
        listing_columns = {row['name']: row for row in conn.execute("PRAGMA table_info(listings)").fetchall()}
        if listing_columns.get('latitude') and listing_columns['latitude']['notnull']:
            conn.execute("PRAGMA foreign_keys=OFF")
            conn.executescript("""
                CREATE TABLE listings_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    seller_id INTEGER NOT NULL,
                    crop TEXT NOT NULL,
                    plant_part TEXT NOT NULL,
                    season TEXT NOT NULL,
                    quantity_tonnes REAL NOT NULL,
                    price_per_tonne REAL NOT NULL,
                    district TEXT NOT NULL,
                    village TEXT NOT NULL,
                    latitude REAL,
                    longitude REAL,
                    available_from TEXT,
                    notes TEXT,
                    created_at TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'Open',
                    FOREIGN KEY(seller_id) REFERENCES users(id)
                );
                INSERT INTO listings_new
                SELECT id,seller_id,crop,plant_part,season,quantity_tonnes,price_per_tonne,
                       district,village,latitude,longitude,available_from,notes,created_at,status
                FROM listings;
                DROP TABLE listings;
                ALTER TABLE listings_new RENAME TO listings;
            """)
            conn.execute("PRAGMA foreign_keys=ON")

init_marketplace()

def usable_rows():
    data = df.copy()
    for col in ['Crop','Plant part']:
        data[col] = data[col].astype(str).str.strip()
    for col in ['Cellulose (%)','Lignin (%)','Ash (%)']:
        data[col] = pd.to_numeric(data[col], errors='coerce')
    data = data.dropna(subset=FEATURES + [TARGET])
    data = data[(data['Crop'] != '') & (data['Plant part'] != '')]
    part_names=data['Plant part'].str.casefold()
    data = data[part_names.str.contains('|'.join(RESIDUE_TERMS), na=False)]
    part_names=data['Plant part'].str.casefold()
    data = data[~part_names.str.contains('|'.join(NON_RESIDUE_TERMS), na=False)]
    return data

usable = usable_rows()

def model_frame(crop, part, cellulose, lignin, ash):
    return pd.DataFrame([{'Crop':crop,'Plant part':part,'Cellulose (%)':cellulose,'Lignin (%)':lignin,'Ash (%)':ash}], columns=FEATURES)

def catalogue_profiles():
    rows=[]
    for (crop, part), group in usable.groupby(['Crop','Plant part'], sort=True):
        vals = group[['Cellulose (%)','Lignin (%)','Ash (%)']].median()
        pulp = pd.to_numeric(group.get('Pulp_Yield_Potential', pd.Series(dtype=float)), errors='coerce').median()
        tensile = pd.to_numeric(group.get('Tensile_Strength_Potential', pd.Series(dtype=float)), errors='coerce').median()
        rows.append({'crop':crop,'plant_part':part,'cellulose':float(vals['Cellulose (%)']),'lignin':float(vals['Lignin (%)']),'ash':float(vals['Ash (%)']), 'pulp_potential':None if pd.isna(pulp) else float(pulp), 'tensile_potential':None if pd.isna(tensile) else float(tensile), 'records':int(len(group)), 'eligible':True, 'label_mode':str(group[TARGET].mode().iloc[0]), 'availability_season':CROP_SEASONS.get(crop, 'Season to verify')})
    return rows

def profiles():
    return [item for item in catalogue_profiles() if item['records'] >= 1]

def class_score(label):
    return {'Not Suitable':0.0,'Moderately Suitable':0.45,'Suitable':0.78,'Highly Suitable':1.0}.get(str(label),0.0)

def norm_high(v, scale=60): return max(0.0,min(1.0,float(v)/scale))
def norm_low(v, scale=30): return max(0.0,min(1.0,1.0-float(v)/scale))
def purpose_score(profile, predicted, key):
    """Purpose-specific transparent screening. Scores intentionally weight evidence differently by end use."""
    cellulose = norm_high(profile['cellulose'], 60)
    low_lignin = norm_low(profile['lignin'], 30)
    low_ash = norm_low(profile['ash'], 25)
    lignin = norm_high(profile['lignin'], 25)
    strength = norm_high(profile['tensile_potential'], 100) if profile.get('tensile_potential') is not None else None
    pulp = norm_high(profile['pulp_potential'], 100) if profile.get('pulp_potential') is not None else None
    ml = class_score(predicted)
    # Distinct weights prevent the general Decision Tree class from overwhelming application-specific properties.
    specs = {
      'paper': [('cellulose',.25),('pulp',.35),('low_lignin',.22),('low_ash',.13),('ml',.05)],
      'pulp': [('cellulose',.25),('pulp',.35),('low_lignin',.22),('low_ash',.13),('ml',.05)],
      'textile': [('cellulose',.34),('strength',.32),('low_lignin',.17),('low_ash',.12),('ml',.05)],
      'clothing': [('cellulose',.34),('strength',.32),('low_lignin',.17),('low_ash',.12),('ml',.05)],
      'rope': [('strength',.42),('cellulose',.25),('low_ash',.12),('low_lignin',.11),('ml',.10)],
      'twine': [('strength',.42),('cellulose',.25),('low_ash',.12),('low_lignin',.11),('ml',.10)],
      'packaging': [('low_ash',.28),('strength',.24),('cellulose',.20),('pulp',.16),('low_lignin',.07),('ml',.05)],
      'sack': [('low_ash',.28),('strength',.24),('cellulose',.20),('pulp',.16),('low_lignin',.07),('ml',.05)],
      'board': [('strength',.28),('lignin',.18),('cellulose',.18),('low_ash',.16),('pulp',.12),('ml',.08)],
      'composite': [('strength',.28),('lignin',.18),('cellulose',.18),('low_ash',.16),('pulp',.12),('ml',.08)],
      'biodegradable': [('cellulose',.34),('low_lignin',.22),('low_ash',.18),('pulp',.16),('ml',.10)]
    }
    values={'cellulose':cellulose,'low_lignin':low_lignin,'low_ash':low_ash,'lignin':lignin,'strength':strength,'pulp':pulp,'ml':ml}
    available=[(w,values[k]) for k,w in specs[key] if values.get(k) is not None]
    return round(100*sum(w*v for w,v in available)/sum(w for w,_ in available),1) if available else 0.0

def load_sources():
    try: return pd.read_csv(SOURCES_PATH)
    except (FileNotFoundError, pd.errors.EmptyDataError): return pd.DataFrame()

def haversine_km(lat1,lon1,lat2,lon2):
    r=6371.0; p1,p2=math.radians(float(lat1)),math.radians(float(lat2)); dp=math.radians(float(lat2)-float(lat1)); dl=math.radians(float(lon2)-float(lon1)); a=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*r*math.asin(math.sqrt(a))

@app.get('/')
def root(): return {'message':'AgriFiber AI API is running','docs':'/docs','health':'/api/health'}
@app.get('/api/health')
def health(): return {'status':'ok','service':'AgriFiber AI API','model':metadata.get('model_name','Decision Tree'),'model_status':'provisional','training_records':metadata.get('training_records'),'source_records':len(load_sources()),'eligible_crop_part_profiles':len(profiles()),'marketplace':'enabled'}
@app.get('/api/metadata')
def get_metadata(): return metadata
@app.get('/api/residues')
def get_residues(crop:str|None=None, search:str|None=None):
    rows=catalogue_profiles()
    if crop: rows=[r for r in rows if r['crop'].casefold()==crop.casefold()]
    if search: rows=[r for r in rows if search.casefold() in r['crop'].casefold() or search.casefold() in r['plant_part'].casefold()]
    return {'count':len(rows),'minimum_records_required':1,'catalogue_status':'dataset_categories_not_commercial_directory','items':[{'Crop':r['crop'],'Plant part':r['plant_part'],'records':r['records'],'eligible':True,'Availability_Season':r['availability_season']} for r in rows]}
@app.get('/api/residues/detail')
def get_residue_detail(crop:str=Query(...), plant_part:str=Query(...)):
    group=df[(df['Crop'].astype(str).str.strip().str.casefold()==crop.casefold()) & (df['Plant part'].astype(str).str.strip().str.casefold()==plant_part.casefold())].copy()
    return composition_profile(crop, plant_part, group)

def composition_profile(crop, plant_part, group=None):
    if group is None:
        group=df[(df['Crop'].astype(str).str.strip().str.casefold()==crop.casefold()) & (df['Plant part'].astype(str).str.strip().str.casefold()==plant_part.casefold())].copy()
    cols=['Cellulose (%)','Lignin (%)','Ash (%)']
    for c in cols: group[c]=pd.to_numeric(group[c], errors='coerce')
    complete=group.dropna(subset=cols)
    method='selected_crop_and_plant_part_median'
    source_records=len(complete)
    if len(complete)==0:
        crop_rows=df[df['Crop'].astype(str).str.strip().str.casefold()==crop.casefold()].copy()
        for c in cols: crop_rows[c]=pd.to_numeric(crop_rows[c], errors='coerce')
        complete=crop_rows.dropna(subset=cols)
        method='selected_crop_median_fallback'
    if len(complete)==0:
        all_rows=df.copy()
        for c in cols: all_rows[c]=pd.to_numeric(all_rows[c], errors='coerce')
        complete=all_rows.dropna(subset=cols)
        method='overall_training_dataset_median_fallback'
    if len(complete)==0:
        raise HTTPException(500, detail='No composition features are available in the training dataset.')
    med=complete[cols].median().to_dict()
    return {'crop':crop,'plant_part':plant_part,'availability_season':CROP_SEASONS.get(crop, 'Season to verify'),'records':source_records,'median_values':med,'mean_values':med,'composition_method':method,'fallback_used':method!='selected_crop_and_plant_part_median','note':'Composition values are dataset-derived estimates. If the selected crop-part has no complete chemistry records, fallback values are used only to supply the trained Decision Tree inputs; they are not crop-part laboratory measurements.'}

@app.post('/api/predict')
def predict(item:PredictionInput):
    group=df[(df['Crop'].astype(str).str.strip().str.casefold()==item.crop.strip().casefold())&(df['Plant part'].astype(str).str.strip().str.casefold()==item.plant_part.strip().casefold())].copy()
    profile=composition_profile(item.crop.strip(), item.plant_part.strip(), group)
    vals=[float(profile['median_values'][c]) for c in ['Cellulose (%)','Lignin (%)','Ash (%)']]
    # This invokes the saved, trained Decision Tree pipeline with exactly its five metadata features.
    frame=model_frame(item.crop.strip(),item.plant_part.strip(),*vals)
    pred=str(model.predict(frame)[0])
    return {'crop':item.crop,'plant_part':item.plant_part,'availability_season':CROP_SEASONS.get(item.crop.strip(), 'Season to verify'),'predicted_class':pred,'composition':{'cellulose':vals[0],'lignin':vals[1],'ash':vals[2]},'records_used':profile['records'],'composition_method':profile['composition_method'],'fallback_used':profile['fallback_used'],'model':metadata.get('model_name','Decision Tree'),'model_status':'provisional','model_features':FEATURES,'confidence':None,'interpretation':'Prediction generated by the saved trained Decision Tree model using Crop, Plant part, Cellulose (%), Lignin (%) and Ash (%). Composition is dataset-derived; this is not a laboratory test.'}

# Buyer-facing purposes are deliberately restricted to the four categories in the
# purpose-classified dataset. Purpose is a dataset rule label, never an Decision Tree input.
PURPOSE_COLUMN_LABELS = {
    'textiles': 'Textiles',
    'paper': 'Paper',
    'packaging': 'Packaging',
    'ropes / sacks': 'Ropes / Sacks',
}
SUITABILITY_RANK = {
    'Highly Suitable': 4,
    'Suitable': 3,
    'Moderately Suitable': 2,
    'Not Suitable': 1,
}

def _purpose_tokens(value):
    return [part.strip().casefold() for part in str(value or '').split(';') if part.strip()]

def _purpose_method_for_row(row, purpose_label):
    methods = [part.strip() for part in str(row.get('Purpose_Classification_Method', '')).split(';') if part.strip()]
    target = purpose_label.casefold() + ':'
    for method in methods:
        if method.casefold().startswith(target):
            return 'Relative Composition' if 'relative composition' in method.casefold() else 'Strict Rule'
    return None

def purpose_candidate_profiles(purpose_label):
    """Aggregate only dataset records assigned to the selected purpose."""
    if 'Purpose' not in df.columns or 'Purpose_Classification_Method' not in df.columns:
        raise HTTPException(500, detail='The purpose-classified dataset is missing required purpose columns.')
    selected = df[df['Purpose'].apply(lambda value: purpose_label.casefold() in _purpose_tokens(value))].copy()
    if selected.empty:
        return []
    selected['Purpose_Classification_Method_Selected'] = selected.apply(
        lambda row: _purpose_method_for_row(row, purpose_label), axis=1
    )
    selected = selected[selected['Purpose_Classification_Method_Selected'].notna()]
    for col in ['Crop', 'Plant part']:
        selected[col] = selected[col].astype(str).str.strip()
    for col in ['Cellulose (%)', 'Lignin (%)', 'Ash (%)', 'Fiber_Suitability_Score', 'Pulp_Yield_Potential', 'Tensile_Strength_Potential']:
        if col in selected.columns:
            selected[col] = pd.to_numeric(selected[col], errors='coerce')
    selected = selected.dropna(subset=['Crop', 'Plant part', 'Cellulose (%)', 'Lignin (%)', 'Ash (%)', 'Fiber_Suitability'])
    part_names = selected['Plant part'].str.casefold()
    selected = selected[part_names.str.contains('|'.join(RESIDUE_TERMS), na=False)]
    part_names = selected['Plant part'].str.casefold()
    selected = selected[~part_names.str.contains('|'.join(NON_RESIDUE_TERMS), na=False)]
    candidates = []
    for (crop, part), group in selected.groupby(['Crop', 'Plant part'], sort=True):
        med = group[['Cellulose (%)', 'Lignin (%)', 'Ash (%)']].median()
        suitability = group['Fiber_Suitability'].astype(str).mode()
        method_values = set(group['Purpose_Classification_Method_Selected'].astype(str))
        # If any assigned record meets the strict rule, the crop-part's purpose
        # classification is marked strict; otherwise it is a relative fallback.
        method = 'Strict Rule' if 'Strict Rule' in method_values else 'Relative Composition'
        score = group['Fiber_Suitability_Score'].median() if 'Fiber_Suitability_Score' in group else None
        pulp = group['Pulp_Yield_Potential'].median() if 'Pulp_Yield_Potential' in group else None
        tensile = group['Tensile_Strength_Potential'].median() if 'Tensile_Strength_Potential' in group else None
        candidates.append({
            'crop': crop, 'plant_part': part,
            'cellulose': float(med['Cellulose (%)']), 'lignin': float(med['Lignin (%)']), 'ash': float(med['Ash (%)']),
            'dataset_suitability': str(suitability.iloc[0]) if len(suitability) else 'Not Rated',
            'dataset_suitability_score': None if pd.isna(score) else float(score),
            'purpose_classification_method': method,
            'pulp_potential': None if pd.isna(pulp) else float(pulp),
            'tensile_potential': None if pd.isna(tensile) else float(tensile),
            'records': int(len(group)),
        })
    return candidates

@app.post('/api/recommendations')
def purpose_recommendations(payload:PurposeRecommendInput):
    purpose_input = payload.purpose.strip().casefold()
    purpose_aliases = {
        'textiles': 'Textiles', 'textile': 'Textiles',
        'paper': 'Paper', 'paper and pulp': 'Paper', 'paper & pulp': 'Paper',
        'packaging': 'Packaging', 'sacks and packaging': 'Packaging',
        'ropes / sacks': 'Ropes / Sacks', 'ropes and sacks': 'Ropes / Sacks',
        'ropes/sacks': 'Ropes / Sacks', 'rope': 'Ropes / Sacks',
    }
    purpose_label = purpose_aliases.get(purpose_input)
    if not purpose_label:
        raise HTTPException(422, detail='Choose one of: Textiles, Paper, Packaging, or Ropes / Sacks.')
    evaluated = purpose_candidate_profiles(purpose_label)
    if not evaluated:
        return {'purpose': purpose_label, 'season_filter': payload.season, 'count': 0, 'recommendations': [],
                'method': 'Dataset purpose assignment, suitability class, strict/relative classification method, and dataset suitability score.',
                'limitation': 'No residue records in the current dataset are assigned to this purpose.'}

    for item in evaluated:
        frame = model_frame(item['crop'], item['plant_part'], item['cellulose'], item['lignin'], item['ash'])
        item['predicted_class'] = str(model.predict(frame)[0])
        item['availability_season'] = CROP_SEASONS.get(item['crop'], 'Season to verify')

    # Actual seller listings are retained as a separate availability signal.
    with db_conn() as conn:
        listing_rows = [dict(r) for r in conn.execute(
            "SELECT crop, plant_part, season, SUM(quantity_tonnes) AS listed_tonnes, COUNT(*) AS listing_count "
            "FROM listings WHERE status='Open' GROUP BY crop, plant_part, season"
        ).fetchall()]
    selected_season = payload.season.strip().casefold()
    for item in evaluated:
        matching = [x for x in listing_rows if x['crop'].casefold() == item['crop'].casefold() and x['plant_part'].casefold() == item['plant_part'].casefold()]
        in_season = [x for x in matching if selected_season in ('any season', '') or x['season'].casefold() == selected_season]
        tonnes = sum(float(x['listed_tonnes'] or 0) for x in in_season)
        count = sum(int(x['listing_count'] or 0) for x in in_season)
        crop_season = item['availability_season']
        season_match = selected_season in ('any season', '') or crop_season.casefold() == selected_season
        season_adjustment = 5.0 if selected_season not in ('any season', '') and crop_season.casefold() == selected_season else (-6.0 if selected_season not in ('any season', '') and crop_season not in ('Season to verify', 'All Year Round') else 0.0)
        listing_bonus = min(15.0, tonnes / 10.0 * 5.0) if count else 0.0
        item['availability_tonnes'] = round(tonnes, 2)
        item['listing_count'] = count
        item['season_match'] = bool(season_match)
        item['season_adjustment'] = round(season_adjustment, 1)
        item['listing_bonus'] = round(listing_bonus, 1)

    # Suitability is primary (class, then numeric score). Strict rule
    # assignments outrank relative fallbacks when suitability is otherwise
    # comparable. Season and real seller listings are later tie-breakers.
    ordered = sorted(evaluated, key=lambda x: (
        SUITABILITY_RANK.get(x['dataset_suitability'], 0),
        x['dataset_suitability_score'] if x['dataset_suitability_score'] is not None else -1,
        1 if x['purpose_classification_method'] == 'Strict Rule' else 0,
        x['season_adjustment'] + x['listing_bonus'],
        class_score(x['predicted_class']), x['records']
    ), reverse=True)
    ranked = []
    crop_counts = {}
    for item in ordered:
        if crop_counts.get(item['crop'], 0) >= 1:
            continue
        ranked.append(item)
        crop_counts[item['crop']] = 1
        if len(ranked) >= payload.top_n:
            break

    results = [{
        'crop': x['crop'], 'plant_part': x['plant_part'],
        'predicted_class': x['predicted_class'],
        'dataset_suitability': x['dataset_suitability'],
        'dataset_suitability_score': x['dataset_suitability_score'],
        'purpose_classification_method': x['purpose_classification_method'],
        'composition': {'cellulose': x['cellulose'], 'lignin': x['lignin'], 'ash': x['ash']},
        'dataset_indicators': {'pulp_yield_potential': x['pulp_potential'], 'tensile_strength_potential': x['tensile_potential']},
        'records_used': x['records'],
        'availability': {'season': payload.season, 'crop_generation_season': x['availability_season'],
                         'listed_tonnes': x['availability_tonnes'], 'listing_count': x['listing_count'],
                         'season_match': x['season_match'], 'season_adjustment': x['season_adjustment'],
                         'listing_bonus': x['listing_bonus']},
        'recommendation_score': x['dataset_suitability_score'],
        'score_type': 'dataset_fiber_suitability_score',
        'reason': (f"Assigned to {purpose_label} by {x['purpose_classification_method']}. "
                   f"Dataset suitability: {x['dataset_suitability']}."),
    } for x in ranked]
    return {
        'purpose': purpose_label, 'season_filter': payload.season, 'count': len(results), 'recommendations': results,
        'method': 'Candidates are filtered by the selected purpose in the updated dataset. They are ranked by dataset Fiber_Suitability class, then Fiber_Suitability_Score (descending), with Strict Rule preferred over Relative Composition when suitability is otherwise comparable. The saved Decision Tree prediction is shown separately; seasonal generation and actual seller listings are retained as later tie-breakers.',
        'limitation': 'Strict Rule means the row met the dataset composition thresholds. Relative Composition is a dataset-relative fallback, not experimentally proven suitability. The dataset score and Decision Tree class are screening indicators, not measured end-product performance. Textile and rope applications still require fibre length, fineness, flexibility and mechanical testing; packaging and paper require process and end-product trials. Seller supply is shown only from actual listings.'
    }
@app.get('/api/sources')
def get_sources(crop:str|None=None, plant_part:str|None=None, district:str|None=None):
    data=load_sources()
    if data.empty: return {'count':0,'status':'awaiting_verified_punjab_source_data','items':[]}
    for col,val in [('crop',crop),('plant_part',plant_part),('district',district)]:
        if val and col in data: data=data[data[col].astype(str).str.casefold()==val.casefold()]
    return {'count':len(data),'status':'source_records_loaded','items':data.where(pd.notna(data),None).to_dict(orient='records')}
@app.post('/api/marketplace/register')
def register_user(item:RegistrationInput):
    role=item.role.casefold()
    if role not in ('buyer','seller'): raise HTTPException(422, detail='Role must be buyer or seller.')
    with db_conn() as conn:
        cur=conn.execute('INSERT INTO users(role,name,phone,district,village,created_at) VALUES(?,?,?,?,?,?)',(role,item.name,item.phone,item.district,item.village,datetime.utcnow().isoformat()))
        uid=cur.lastrowid
    return {'id':uid,'role':role,'name':item.name,'district':item.district,'village':item.village}

@app.post('/api/marketplace/login')
def login_user(item:LoginInput):
    role=item.role.casefold()
    if role not in ('buyer','seller'):
        raise HTTPException(422, detail='Choose buyer or seller.')
    with db_conn() as conn:
        user=conn.execute('SELECT id,role,name,phone,district,village FROM users WHERE role=? AND phone=? ORDER BY id DESC LIMIT 1',(role,item.phone.strip())).fetchone()
    if not user:
        raise HTTPException(404, detail='No account found for this phone number and role. Please register first.')
    return dict(user)

@app.post('/api/marketplace/listings')
def create_listing(item:ListingInput):
    if item.season not in SEASONS: raise HTTPException(422, detail=f'Season must be one of {SEASONS}.')
    with db_conn() as conn:
        seller=conn.execute("SELECT id FROM users WHERE id=? AND role='seller'",(item.seller_id,)).fetchone()
        if not seller: raise HTTPException(404, detail='Register as a seller before creating a listing.')
        cur=conn.execute("INSERT INTO listings(seller_id,crop,plant_part,season,quantity_tonnes,price_per_tonne,district,village,latitude,longitude,available_from,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",(item.seller_id,item.crop,item.plant_part,item.season,item.quantity_tonnes,item.price_per_tonne,item.district,item.village,item.latitude,item.longitude,item.available_from,item.notes,datetime.utcnow().isoformat()))
        lid=cur.lastrowid
    return {'id':lid,'status':'Open','message':'Residue listing published.'}

@app.get('/api/marketplace/sellers')
def marketplace_sellers():
    # Registered sellers are discoverable even before they publish a residue listing.
    with db_conn() as conn:
        rows = conn.execute("SELECT id, name, district, village, created_at FROM users WHERE role='seller' ORDER BY created_at DESC").fetchall()
    return {'count': len(rows), 'items': [dict(row) for row in rows]}

@app.get('/api/marketplace/listings')
def marketplace_listings(crop:str|None=None, season:str|None=None, district:str|None=None):
    with db_conn() as conn:
        rows=conn.execute("SELECT l.*,u.name AS seller_name FROM listings l JOIN users u ON u.id=l.seller_id WHERE l.status='Open' ORDER BY l.created_at DESC").fetchall()
        items=[dict(r) for r in rows]
        for key,val in [('crop',crop),('season',season),('district',district)]:
            if val: items=[x for x in items if str(x[key]).casefold()==val.casefold()]
        for x in items:
            # L1/L2 are ranked seller asking-price quotations for the same material and season.
            quotes=conn.execute("SELECT id, price_per_tonne FROM listings WHERE status='Open' AND lower(crop)=lower(?) AND lower(plant_part)=lower(?) AND lower(season)=lower(?) ORDER BY price_per_tonne ASC",(x['crop'],x['plant_part'],x['season'])).fetchall()
            prices=[float(q['price_per_tonne']) for q in quotes]
            ranked_ids=[int(q['id']) for q in quotes]
            x['L1_price']=prices[0] if prices else None; x['L2_price']=prices[1] if len(prices)>1 else None
            x['quote_rank']='L1' if ranked_ids and ranked_ids[0]==x['id'] else ('L2' if len(ranked_ids)>1 and ranked_ids[1]==x['id'] else 'Other')
            x['bid_count']=conn.execute('SELECT COUNT(*) AS n FROM bids WHERE listing_id=?',(x['id'],)).fetchone()['n']
    return {'count':len(items),'items':items}

@app.post('/api/marketplace/bids')
def place_bid(item:BidInput):
    with db_conn() as conn:
        buyer=conn.execute("SELECT id FROM users WHERE id=? AND role='buyer'",(item.buyer_id,)).fetchone()
        listing=conn.execute("SELECT quantity_tonnes,status FROM listings WHERE id=?",(item.listing_id,)).fetchone()
        if not buyer: raise HTTPException(404, detail='Register as a buyer before placing a bid.')
        if not listing or listing['status']!='Open': raise HTTPException(404, detail='Open listing not found.')
        if item.quantity_tonnes>float(listing['quantity_tonnes']): raise HTTPException(422, detail='Bid quantity cannot exceed listed quantity.')
        conn.execute('INSERT INTO bids(listing_id,buyer_id,price_per_tonne,quantity_tonnes,created_at) VALUES(?,?,?,?,?)',(item.listing_id,item.buyer_id,item.price_per_tonne,item.quantity_tonnes,datetime.utcnow().isoformat()))
        prices=[float(r['price_per_tonne']) for r in conn.execute('SELECT price_per_tonne FROM bids WHERE listing_id=? ORDER BY price_per_tonne ASC',(item.listing_id,)).fetchall()]
    return {'listing_id':item.listing_id,'buyer_offer_count':len(prices),'note':'Buyer offer recorded. L1 and L2 on the marketplace compare seller asking-price quotations for the same residue and season.'}

@app.get('/api/purposes')
def get_purposes():
    return [
        {'id': 'textiles', 'label': 'Textiles', 'description': 'Strict cellulose/lignin rule matches; relative fallback is not used for this purpose.'},
        {'id': 'paper', 'label': 'Paper', 'description': 'Cellulose-rich, lower-lignin residue records.'},
        {'id': 'packaging', 'label': 'Packaging', 'description': 'Cellulose-rich, lower-lignin residue records.'},
        {'id': 'ropes / sacks', 'label': 'Ropes / Sacks', 'description': 'Strict matches first, then relative-composition fallback records.'},
    ]


# ---------------------------------------------------------------------------
# Material purposes and seller discovery (additive endpoints)
# ---------------------------------------------------------------------------
PURPOSE_USES = {
    'Textiles': 'Fibre, yarn and fabric feedstock',
    'Paper': 'Pulp, paper and paperboard',
    'Packaging': 'Fibre-based and moulded packaging',
    'Ropes / Sacks': 'Rope, twine, cordage and sacks',
}

def _part_key(part):
    """Reduce a plant-part name (dataset or seller-entered) to a comparable residue type."""
    text = str(part or '').strip().casefold()
    for key, terms in (('straw', ('straw',)), ('stover', ('stover', 'sover')), ('stalk', ('stalk',)),
                       ('cob', ('cob',)), ('husk', ('husk', 'hull')), ('leaf', ('leaf', 'leaves'))):
        if any(term in text for term in terms):
            return key
    return text

@app.get('/api/residues/purposes')
def get_residue_purposes(crop:str=Query(...), plant_part:str=Query(...)):
    """Manufacturing purposes assigned to a crop/plant-part in the purpose-classified dataset ('Other' is not a purpose)."""
    group = df[(df['Crop'].astype(str).str.strip().str.casefold() == crop.strip().casefold()) &
               (df['Plant part'].astype(str).str.strip().str.casefold() == plant_part.strip().casefold())]
    found = {}
    for _, row in group.iterrows():
        for token in _purpose_tokens(row.get('Purpose')):
            label = PURPOSE_COLUMN_LABELS.get(token)
            if not label:
                continue
            entry = found.setdefault(label, {'purpose': label, 'use': PURPOSE_USES[label], 'method': 'Relative Composition', 'records': 0})
            entry['records'] += 1
            if _purpose_method_for_row(row, label) == 'Strict Rule':
                entry['method'] = 'Strict Rule'
    order = list(PURPOSE_COLUMN_LABELS.values())
    purposes = sorted(found.values(), key=lambda p: order.index(p['purpose']))
    return {
        'crop': crop, 'plant_part': plant_part, 'total_records': int(len(group)), 'purposes': purposes,
        'note': 'Purposes are dataset screening labels (Strict Rule = met the composition thresholds; Relative Composition = dataset-relative fallback). They are not validated end-product performance.',
    }

@app.get('/api/marketplace/material-sellers')
def material_sellers(crop:str|None=None, plant_part:str|None=None, district:str|None=None):
    """Open seller listings (with seller contact and address) for a crop and, optionally, a residue part."""
    with db_conn() as conn:
        rows = conn.execute(
            "SELECT l.id AS listing_id, l.seller_id, u.name AS seller_name, u.phone AS seller_phone, "
            "l.village, l.district, l.crop, l.plant_part, l.season, l.quantity_tonnes, l.price_per_tonne, "
            "l.available_from, l.notes, l.latitude, l.longitude "
            "FROM listings l JOIN users u ON u.id = l.seller_id "
            "WHERE l.status='Open' AND u.role='seller' ORDER BY l.created_at DESC").fetchall()
    items = [dict(r) for r in rows]
    if crop:
        items = [x for x in items if str(x['crop']).strip().casefold() == crop.strip().casefold()]
    if plant_part:
        wanted = _part_key(plant_part)
        items = [x for x in items if _part_key(x['plant_part']) == wanted]
    if district:
        items = [x for x in items if str(x['district']).strip().casefold() == district.strip().casefold()]
    for x in items:
        x['address'] = ', '.join(p for p in [x['village'], x['district'], 'Punjab'] if p)
    return {'count': len(items), 'seller_count': len({x['seller_id'] for x in items}), 'items': items}
