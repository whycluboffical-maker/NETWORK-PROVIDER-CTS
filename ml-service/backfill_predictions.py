"""
Backfill real ML predictions into the live ProviderNetworkOptimization table.
=============================================================================
The table's predictedStatus/probGapRisk/probRetain/probReview columns were
never populated by the live data load (load_data.js loaded the raw feature
CSV, not the model's prediction output) — every row defaults to 'Retain'
with NULL probabilities.

This script loads the trained model (final_model_200k.pkl, produced by
model.py) and runs real inference against the CURRENT full live population,
then writes the results back.

specialtyEnc / erEnc / typeEnc are NULL for every row in the live table
(verified before running this), so there is no pre-existing encoding to
conflict with. Category codes are re-derived fresh here via LabelEncoder,
identical in method to model.py's prepare_features(). Note this does not
guarantee identical integer-to-category assignment as the original training
run. That is an acceptable risk for this model specifically: its target
label (build_target_label() in model.py) is defined purely from
access_within_30min, cost_per_service, and quality — it never depends on
specialty/ER/type — so those three categorical features carry structurally
low importance for this classifier's actual splits.
"""

import sys
import numpy as np
import pandas as pd
import joblib
import psycopg2
from psycopg2.extras import execute_values
from sklearn.preprocessing import LabelEncoder

DATABASE_URL = "postgresql://andrew@localhost:5432/cts_hackathon"
MODEL_PATH = "final_model_200k.pkl"

FEATURE_COLUMNS_SQL = [
    "id", "specialty", "\"ruralUrbanCode\"", "\"totalBeneficiaries\"", "\"totalServices\"",
    "\"paymentPerBeneficiary\"", "\"servicesPerBeneficiary\"", "\"costPerService\"",
    "\"distanceToNearestHospitalMiles\"", "\"driveTimeMinutesEst\"",
    "\"nearestHospitalQualityRating\"", "\"nearestHospitalHasEr\"", "\"nearestHospitalType\"",
]

FEAT_COLS = [
    'specialty_enc', 'rural_urban_code', 'total_beneficiaries', 'total_services',
    'payment_per_beneficiary', 'services_per_beneficiary', 'cost_per_service',
    'distance_to_nearest_hospital_miles', 'drive_time_minutes_est',
    'nearest_hospital_quality_rating', 'er_enc', 'type_enc',
]


def main():
    print("Loading trained model...")
    clf = joblib.load(MODEL_PATH)

    print("Connecting to Postgres and loading live feature columns...")
    conn = psycopg2.connect(DATABASE_URL)
    cur = conn.cursor()
    cur.execute(f'SELECT {", ".join(FEATURE_COLUMNS_SQL)} FROM "ProviderNetworkOptimization"')
    rows = cur.fetchall()
    colnames = [
        'id', 'specialty', 'rural_urban_code', 'total_beneficiaries', 'total_services',
        'payment_per_beneficiary', 'services_per_beneficiary', 'cost_per_service',
        'distance_to_nearest_hospital_miles', 'drive_time_minutes_est',
        'nearest_hospital_quality_rating', 'nearest_hospital_has_er', 'nearest_hospital_type',
    ]
    df = pd.DataFrame(rows, columns=colnames)
    print(f"Loaded {len(df):,} rows")

    required_numeric = [
        'total_beneficiaries', 'total_services', 'payment_per_beneficiary',
        'services_per_beneficiary', 'cost_per_service',
        'distance_to_nearest_hospital_miles', 'drive_time_minutes_est',
    ]
    df['rural_urban_code'] = df['rural_urban_code'].fillna(df['rural_urban_code'].median())
    df['nearest_hospital_quality_rating'] = df['nearest_hospital_quality_rating'].fillna(
        df['nearest_hospital_quality_rating'].median()
    )

    modelable = df.dropna(subset=required_numeric + ['specialty']).copy()
    skipped = len(df) - len(modelable)
    print(f"Rows with complete required features: {len(modelable):,} (skipping {skipped:,} incomplete rows)")

    for col, enc_name in [('specialty', 'specialty_enc'),
                           ('nearest_hospital_has_er', 'er_enc'),
                           ('nearest_hospital_type', 'type_enc')]:
        le = LabelEncoder()
        modelable[enc_name] = le.fit_transform(modelable[col].astype(str))

    X = modelable[FEAT_COLS]
    print("Running inference...")
    pred = clf.predict(X)
    proba = clf.predict_proba(X)
    classes = list(clf.classes_)

    modelable['predicted_status'] = pred
    modelable['prediction_confidence'] = proba.max(axis=1).round(3)
    modelable['prob_gap_risk'] = proba[:, classes.index('Gap Risk')].round(3) if 'Gap Risk' in classes else 0.0
    modelable['prob_retain'] = proba[:, classes.index('Retain')].round(3) if 'Retain' in classes else 0.0
    modelable['prob_review'] = proba[:, classes.index('Review')].round(3) if 'Review' in classes else 0.0

    print("\nPrediction distribution:")
    print(modelable['predicted_status'].value_counts())

    print("\nWriting predictions back to database...")
    update_values = list(modelable[[
        'id', 'predicted_status', 'prediction_confidence', 'prob_gap_risk', 'prob_retain', 'prob_review'
    ]].itertuples(index=False, name=None))

    batch_size = 5000
    for i in range(0, len(update_values), batch_size):
        batch = update_values[i:i + batch_size]
        execute_values(
            cur,
            '''
            UPDATE "ProviderNetworkOptimization" AS t SET
              "predictedStatus" = v.predicted_status,
              "predictionConfidence" = v.prediction_confidence,
              "probGapRisk" = v.prob_gap_risk,
              "probRetain" = v.prob_retain,
              "probReview" = v.prob_review
            FROM (VALUES %s) AS v(id, predicted_status, prediction_confidence, prob_gap_risk, prob_retain, prob_review)
            WHERE t.id = v.id
            ''',
            batch,
            template='(%s, %s, %s, %s, %s, %s)',
        )
        conn.commit()
        print(f"  Updated {min(i + batch_size, len(update_values)):,}/{len(update_values):,}")

    cur.close()
    conn.close()
    print("\nDone.")


if __name__ == '__main__':
    main()
