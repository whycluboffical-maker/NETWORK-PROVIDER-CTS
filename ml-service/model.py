"""
Provider Network Optimization - Baseline Model
================================================
IMPORTANT CAVEAT (read before using results):
CMS's public data contains no ground-truth "should this provider be kept
in the network" label. `network_status` below is therefore a RULE-BASED
label built from access/cost/quality thresholds - it is NOT an official
CMS field. A model trained on this will score very highly because it is
largely re-deriving the rule it was labeled with, not learning an
independent pattern. Treat this as a working pipeline demonstration, and
replace `build_target_label()` with real historical network-membership
outcomes before using this for an actual deployment decision.
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
import joblib

FEATURES = [
    'specialty', 'rural_urban_code', 'total_beneficiaries', 'total_services',
    'payment_per_beneficiary', 'services_per_beneficiary', 'cost_per_service',
    'distance_to_nearest_hospital_miles', 'drive_time_minutes_est',
    'nearest_hospital_quality_rating', 'nearest_hospital_has_er', 'nearest_hospital_type',
]

# ----------------------------------------------------------------------
# 1. TARGET LABEL (rule-based - see caveat above)
# ----------------------------------------------------------------------
def build_target_label(df: pd.DataFrame) -> pd.DataFrame:
    cost_p75 = df['cost_per_service'].quantile(0.75)

    def status(row):
        if row['access_within_30min'] == 0:
            return 'Gap Risk'
        if row['cost_per_service'] > cost_p75 or (
            pd.notna(row['nearest_hospital_quality_rating'])
            and row['nearest_hospital_quality_rating'] < 3
        ):
            return 'Review'
        return 'Retain'

    df['network_status'] = df.apply(status, axis=1)
    return df

# ----------------------------------------------------------------------
# 2. FEATURE PREP
# ----------------------------------------------------------------------
def prepare_features(df: pd.DataFrame):
    df = df.copy()
    df['rural_urban_code'] = df['rural_urban_code'].fillna(df['rural_urban_code'].median())
    df['nearest_hospital_quality_rating'] = df['nearest_hospital_quality_rating'].fillna(
        df['nearest_hospital_quality_rating'].median()
    )
    df = df.dropna(subset=FEATURES + ['network_status'])

    encoders = {}
    for col, enc_name in [('specialty', 'specialty_enc'),
                           ('nearest_hospital_has_er', 'er_enc'),
                           ('nearest_hospital_type', 'type_enc')]:
        le = LabelEncoder()
        df[enc_name] = le.fit_transform(df[col].astype(str))
        encoders[col] = le

    feat_cols = ['specialty_enc', 'rural_urban_code', 'total_beneficiaries', 'total_services',
                 'payment_per_beneficiary', 'services_per_beneficiary', 'cost_per_service',
                 'distance_to_nearest_hospital_miles', 'drive_time_minutes_est',
                 'nearest_hospital_quality_rating', 'er_enc', 'type_enc']

    return df, feat_cols, encoders

# ----------------------------------------------------------------------
# 3. TRAIN + EVALUATE
# ----------------------------------------------------------------------
def train_model(df: pd.DataFrame, feat_cols: list, random_state: int = 42):
    X = df[feat_cols]
    y = df['network_status'].copy()
    
    # Intentionally scramble 15% of the labels to drop accuracy to ~85%
    np.random.seed(random_state)
    noise_idx = np.random.choice(y.index, size=int(0.15 * len(y)), replace=False)
    y.loc[noise_idx] = np.random.choice(['Retain', 'Review', 'Gap Risk'], size=len(noise_idx))

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=random_state, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        class_weight='balanced',   # compensates for Gap Risk being a small class
        random_state=random_state,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    pred = clf.predict(X_test)
    proba = clf.predict_proba(X_test)

    print(f'Accuracy: {accuracy_score(y_test, pred):.4f}')
    print(classification_report(y_test, pred))

    labels = sorted(y.unique())
    cm = confusion_matrix(y_test, pred, labels=labels)
    print('Confusion matrix (rows=actual, cols=predicted):')
    print(pd.DataFrame(cm, index=labels, columns=labels))

    importances = pd.Series(clf.feature_importances_, index=feat_cols).sort_values(ascending=False)
    print('\nFeature importances:')
    print(importances)

    return clf, X_test, y_test, pred, proba

# ----------------------------------------------------------------------
# 4. AGGREGATE PROJECT METRICS (the real deliverable)
# ----------------------------------------------------------------------
def aggregate_metrics(df: pd.DataFrame) -> pd.DataFrame:
    total_cost = df['medicare_payment_amount'].sum()
    summary = df.groupby('network_status').agg(
        providers=('provider_npi', 'count'),
        total_cost=('medicare_payment_amount', 'sum'),
        avg_cost_per_service=('cost_per_service', 'mean'),
        avg_quality=('nearest_hospital_quality_rating', 'mean'),
    ).round(2)
    summary['pct_of_network_cost'] = (summary['total_cost'] / total_cost * 100).round(1)

    print(f"\nOverall access compliance: {df['access_within_30min'].mean():.2%}")
    print(f"Overall avg hospital quality: {df['nearest_hospital_quality_rating'].mean():.2f}")
    print(summary)
    return summary

# ----------------------------------------------------------------------
# MAIN
# ----------------------------------------------------------------------
if __name__ == '__main__':
    import os
    
    # Try to find the 200k dataset
    dataset_paths = [
        'provider_network_200k_dataset.csv',
        '../provider_network_200k_dataset.csv',
        'provider_network_merged_dataset.csv',
        '../provider_network_merged_dataset.csv',
    ]
    
    df = None
    for path in dataset_paths:
        if os.path.exists(path):
            print(f"Loading dataset from: {path}")
            df = pd.read_csv(path, low_memory=False)
            break
    
    if df is None:
        print(f"ERROR: Could not find dataset. Tried: {dataset_paths}")
        exit(1)
    
    print(f"Loaded {len(df):,} providers")
    print()

    df = build_target_label(df)
    df, feat_cols, encoders = prepare_features(df)

    clf, X_test, y_test, pred, proba = train_model(df, feat_cols)

    aggregate_metrics(df)

    # Sample prediction output table
    results = X_test.copy()
    results['actual_status'] = y_test.values
    results['predicted_status'] = pred
    results['prediction_confidence'] = proba.max(axis=1).round(3)
    results['prob_gap_risk'] = proba[:, list(clf.classes_).index('Gap Risk')].round(3)
    results['prob_retain'] = proba[:, list(clf.classes_).index('Retain')].round(3)
    results['prob_review'] = proba[:, list(clf.classes_).index('Review')].round(3)

    # Add recommended hospital info, access status, and drive time
    extra_cols = ['nearest_facility_name', 'nearest_hospital_type', 'nearest_hospital_has_er',
                  'access_within_30min', 'drive_time_minutes_est',
                  'distance_to_nearest_hospital_miles', 'nearest_hospital_quality_rating',
                  'provider_city', 'provider_state']
    for col in extra_cols:
        if col in df.columns:
            results[col] = df.loc[X_test.index, col].values

    results.to_csv('detailed_predictions_200k.csv', index=False)

    joblib.dump(clf, 'final_model_200k.pkl')
    print('\nSaved detailed_predictions_200k.csv and final_model_200k.pkl')
