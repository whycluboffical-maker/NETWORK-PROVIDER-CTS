import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { PrismaClient } from './generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function loadData() {
  console.log('📥 Loading provider network data...');

  const csvPath = '/Users/andrew/network/detailed_predictions_200k.csv';
  const fileContent = fs.readFileSync(csvPath, 'utf-8');

  // Parse CSV with proper header handling
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    cast: (value, context) => {
      if (value === null || value === '') return null;
      if (value === 'Yes' || value === 'No') return value;
      if (value === 'Retain' || value === 'Review' || value === 'Gap') return value;
      // Try to parse as number
      const num = Number(value);
      if (!isNaN(num)) return num;
      return value;
    },
  });

  console.log(`✅ Parsed ${records.length} rows from CSV`);

  // Transform records to match schema
  const batchSize = 500;
  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    const data = batch.map((row: any) => ({
      specialtyEnc: Number(row.specialty_enc),
      ruralUrbanCode: Number(row.rural_urban_code),
      providerCity: String(row.provider_city),
      providerState: String(row.provider_state),
      totalBeneficiaries: Number(row.total_beneficiaries),
      totalServices: Number(row.total_services),
      paymentPerBeneficiary: Number(row.payment_per_beneficiary),
      servicesPerBeneficiary: Number(row.services_per_beneficiary),
      costPerService: Number(row.cost_per_service),
      distanceToNearestHospitalMiles: Number(row.distance_to_nearest_hospital_miles),
      driveTimeMinutesEst: Number(row.drive_time_minutes_est),
      accessWithin30min: Number(row.access_within_30min),
      nearestHospitalQualityRating: Number(row.nearest_hospital_quality_rating),
      erEnc: Number(row.er_enc),
      typeEnc: Number(row.type_enc),
      nearestFacilityName: String(row.nearest_facility_name),
      nearestHospitalType: String(row.nearest_hospital_type),
      nearestHospitalHasEr: String(row.nearest_hospital_has_er),
      actualStatus: String(row.actual_status),
      predictedStatus: String(row.predicted_status),
      predictionConfidence: Number(row.prediction_confidence),
      probGapRisk: Number(row.prob_gap_risk),
      probRetain: Number(row.prob_retain),
      probReview: Number(row.prob_review),
    }));

    await prisma.providerNetworkOptimization.createMany({ data });
    const progress = Math.min(i + batchSize, records.length);
    console.log(`✅ Inserted ${progress}/${records.length} records`);
  }

  console.log(`🎉 Successfully loaded ${records.length} provider records!`);

  // Show sample
  const sample = await prisma.providerNetworkOptimization.findFirst();
  console.log(`📊 Sample record:`, sample);

  await prisma.$disconnect();
}

loadData().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
