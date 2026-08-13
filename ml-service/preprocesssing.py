"""
Provider Network Optimization - Data Preprocessing
====================================================
Cleans and merges two real CMS datasets:
  1. Hospital_General_Information.csv   (CMS Provider Data Catalog - hospital quality)
  2. MUP_PHY_R26_P05_V10_D24_Prov.csv   (Medicare Physician & Other Practitioners)

No synthetic data is generated. Coordinates come from real ZIP-code centroid
reference data (the offline `zipcodes` package). Drive time is an ESTIMATE
(straight-line distance / assumed speed) since no live routing engine is
available offline - swap in a real routing API (OSRM/Google) for production use.
"""

import pandas as pd
import numpy as np
import zipcodes
from sklearn.neighbors import BallTree

# ----------------------------------------------------------------------
# 1. LOAD & RENAME - Dataset 1: Hospital General Information
# ----------------------------------------------------------------------
HOSPITAL_RENAME = {
    'Facility ID': 'facility_id',
    'Facility Name': 'facility_name',
    'Address': 'facility_address',
    'City/Town': 'facility_city',
    'State': 'facility_state',
    'ZIP Code': 'facility_zip',
    'County/Parish': 'facility_county',
    'Hospital Type': 'hospital_type',
    'Hospital Ownership': 'hospital_ownership',
    'Emergency Services': 'has_emergency_services',
    'Hospital overall rating': 'hospital_quality_rating',
    'Hospital overall rating footnote': 'quality_rating_footnote',
}

def load_hospitals(path: str) -> pd.DataFrame:
    df = pd.read_csv(path, low_memory=False)
    df = df[list(HOSPITAL_RENAME.keys())].rename(columns=HOSPITAL_RENAME)
    # CMS uses "Not Available" (string) for missing ratings - coerce honestly to NaN
    df['hospital_quality_rating'] = pd.to_numeric(df['hospital_quality_rating'], errors='coerce')
    return df

# ----------------------------------------------------------------------
# 2. LOAD & RENAME - Dataset 2: Medicare Physician & Other Practitioners
# ----------------------------------------------------------------------
PHYSICIAN_RENAME = {
    'Rndrng_NPI': 'provider_npi',
    'Rndrng_Prvdr_Last_Org_Name': 'provider_last_name',
    'Rndrng_Prvdr_First_Name': 'provider_first_name',
    'Rndrng_Prvdr_Crdntls': 'provider_credential',
    'Rndrng_Prvdr_St1': 'provider_address',
    'Rndrng_Prvdr_City': 'provider_city',
    'Rndrng_Prvdr_State_Abrvtn': 'provider_state',
    'Rndrng_Prvdr_Zip5': 'provider_zip',
    'Rndrng_Prvdr_RUCA': 'rural_urban_code',
    'Rndrng_Prvdr_RUCA_Desc': 'rural_urban_desc',
    'Rndrng_Prvdr_Type': 'specialty',
    'Tot_Benes': 'total_beneficiaries',
    'Tot_Srvcs': 'total_services',
    'Tot_Mdcr_Alowd_Amt': 'medicare_allowed_amount',
    'Tot_Mdcr_Pymt_Amt': 'medicare_payment_amount',
    'Tot_Mdcr_Stdzd_Amt': 'medicare_standardized_amount',
    'Drug_Sprsn_Ind': 'drug_data_suppressed_flag',
    'Med_Sprsn_Ind': 'medical_data_suppressed_flag',
}

def load_physicians(path: str) -> pd.DataFrame:
    df = pd.read_csv(path, usecols=list(PHYSICIAN_RENAME.keys()), low_memory=False)
    df = df.rename(columns=PHYSICIAN_RENAME)
    return df

# ----------------------------------------------------------------------
# 3. GEOCODE - real ZIP-centroid lookup (no invented coordinates)
# ----------------------------------------------------------------------
def build_zip_lookup() -> dict:
    lookup = {}
    for z in zipcodes.list_all():
        if z['lat'] and z['long']:
            lookup[z['zip_code']] = (float(z['lat']), float(z['long']))
        else:
            lookup[z['zip_code']] = (None, None)
    return lookup

def clean_zip5(z) -> str:
    s = str(z).strip().split('.')[0]
    return s.zfill(5)[:5]

def geocode(df: pd.DataFrame, zip_col: str, lat_col: str, lon_col: str,
            zip_lookup: dict) -> pd.DataFrame:
    df[zip_col] = df[zip_col].apply(clean_zip5)
    df[lat_col] = df[zip_col].map(lambda z: zip_lookup.get(z, (None, None))[0])
    df[lon_col] = df[zip_col].map(lambda z: zip_lookup.get(z, (None, None))[1])
    return df

# ----------------------------------------------------------------------
# 4. DATA QUALITY FIX - exclude military/APO-FPO addresses
#    (state codes AA/AE/AP have no real domestic ZIP centroid,
#     which otherwise corrupts distance/drive-time calculations)
# ----------------------------------------------------------------------
def remove_non_geocodable(df: pd.DataFrame, state_col='provider_state',
                           lat_col='provider_lat', lon_col='provider_lon') -> pd.DataFrame:
    military_states = ['AA', 'AE', 'AP']
    df = df[~df[state_col].isin(military_states)].copy()
    df = df[(df[lat_col] != 0) | (df[lon_col] != 0)]
    df = df.dropna(subset=[lat_col, lon_col])
    return df

# ----------------------------------------------------------------------
# 5. SPATIAL JOIN - match each provider to their nearest real hospital
#    NOTE: NPI (physicians) and Facility ID (hospitals) share no direct
#    key, so this is a documented spatial APPROXIMATION, not an official
#    CMS provider-hospital affiliation.
# ----------------------------------------------------------------------
EARTH_RADIUS_MILES = 3958.8

def speed_for_ruca(ruca) -> int:
    """Assumed average drive speed (mph) by CMS RUCA rural/urban class."""
    if pd.isna(ruca):
        return 30
    r = float(ruca)
    if r <= 3:
        return 25   # metropolitan - urban traffic
    elif r <= 6:
        return 35   # micropolitan
    else:
        return 45   # rural

def match_nearest_hospital(physicians: pd.DataFrame, hospitals: pd.DataFrame) -> pd.DataFrame:
    hosp_valid = hospitals.dropna(subset=['facility_lat', 'facility_lon']).reset_index(drop=True)
    prov_valid = physicians.dropna(subset=['provider_lat', 'provider_lon']).copy()

    hosp_rad = np.radians(hosp_valid[['facility_lat', 'facility_lon']].values)
    prov_rad = np.radians(prov_valid[['provider_lat', 'provider_lon']].values)

    tree = BallTree(hosp_rad, metric='haversine')
    dist_rad, idx = tree.query(prov_rad, k=1)
    distance_miles = dist_rad.flatten() * EARTH_RADIUS_MILES
    nearest_idx = idx.flatten()

    prov_valid['distance_to_nearest_hospital_miles'] = distance_miles.round(2)
    prov_valid['nearest_facility_id'] = hosp_valid.loc[nearest_idx, 'facility_id'].values
    prov_valid['nearest_facility_name'] = hosp_valid.loc[nearest_idx, 'facility_name'].values
    prov_valid['nearest_hospital_quality_rating'] = hosp_valid.loc[nearest_idx, 'hospital_quality_rating'].values
    prov_valid['nearest_hospital_type'] = hosp_valid.loc[nearest_idx, 'hospital_type'].values
    prov_valid['nearest_hospital_has_er'] = hosp_valid.loc[nearest_idx, 'has_emergency_services'].values

    # Sanity cap: domestic US distances only (removes any residual bad matches)
    prov_valid = prov_valid[prov_valid['distance_to_nearest_hospital_miles'] < 300]

    prov_valid['assumed_avg_speed_mph'] = prov_valid['rural_urban_code'].apply(speed_for_ruca)
    prov_valid['drive_time_minutes_est'] = (
        (prov_valid['distance_to_nearest_hospital_miles'] / prov_valid['assumed_avg_speed_mph']) * 60 + 5
    ).round(1)
    prov_valid['access_within_30min'] = (prov_valid['drive_time_minutes_est'] <= 30).astype(int)

    return prov_valid

# ----------------------------------------------------------------------
# 6. DERIVED COST / UTILIZATION FEATURES
# ----------------------------------------------------------------------
def add_cost_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.replace([np.inf, -np.inf], np.nan)
    df['cost_per_service'] = (df['medicare_payment_amount'] / df['total_services']).round(2)
    df['payment_per_beneficiary'] = (df['medicare_payment_amount'] / df['total_beneficiaries']).round(2)
    df['services_per_beneficiary'] = (df['total_services'] / df['total_beneficiaries']).round(2)
    return df

# ----------------------------------------------------------------------
# MAIN PIPELINE
# ----------------------------------------------------------------------
if __name__ == '__main__':
    HOSPITAL_PATH = 'Hospital_General_Information.csv'
    PHYSICIAN_PATH = 'MUP_PHY_R26_P05_V10_D24_Prov.csv'
    SAMPLE_SIZE = 60_000
    RANDOM_STATE = 42

    print('Loading real CMS datasets...')
    hospitals = load_hospitals(HOSPITAL_PATH)
    physicians = load_physicians(PHYSICIAN_PATH)

    print('Geocoding with real ZIP-centroid data...')
    zip_lookup = build_zip_lookup()
    hospitals = geocode(hospitals, 'facility_zip', 'facility_lat', 'facility_lon', zip_lookup)
    physicians = geocode(physicians, 'provider_zip', 'provider_lat', 'provider_lon', zip_lookup)

    print('Removing non-geocodable / military addresses...')
    physicians = remove_non_geocodable(physicians)

    print('Spatially matching providers to nearest real hospital...')
    merged = match_nearest_hospital(physicians, hospitals)
    merged = add_cost_features(merged)

    print('Stratified sampling by state...')
    frac = min(1.0, SAMPLE_SIZE / len(merged))
    sample = (merged.groupby('provider_state', group_keys=False)
                     .sample(frac=frac, random_state=RANDOM_STATE)
                     .reset_index(drop=True))

    print(f'Final dataset shape: {sample.shape}')
    print(f"Access compliance rate: {sample['access_within_30min'].mean():.2%}")

    sample.to_csv('provider_network_merged_dataset.csv', index=False)
    print('Saved provider_network_merged_dataset.csv')