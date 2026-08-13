const fs = require('fs');
const { parse } = require('csv-parse/sync');
const { Client } = require('pg');

async function loadData() {
  const client = new Client({
    connectionString: 'postgresql://andrew@localhost:5432/cts_hackathon',
  });

  try {
    await client.connect();
    
    // Read CSV
    const fileContent = fs.readFileSync('provider_network_200k_dataset.csv', 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });
    
    console.log(`Parsed ${records.length} records\n`);
    
    // Batch insert
    const batchSize = 500;
    let inserted = 0;
    let skipped = 0;

    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);
      
      for (const record of batch) {
        try {
          const sql = `
            INSERT INTO "ProviderNetworkOptimization" (
              "providerNpi", "providerFirstName", "providerLastName", "providerCredential",
              "providerAddress", "providerCity", "providerState", "providerZip",
              "providerLat", "providerLon", "ruralUrbanCode", "ruralUrbanDesc",
              "specialty", "totalBeneficiaries", "totalServices",
              "medicareAllowedAmount", "medicarePaymentAmount", "medicareStandardizedAmount",
              "paymentPerBeneficiary", "servicesPerBeneficiary", "costPerService",
              "distanceToNearestHospitalMiles", "assumedAvgSpeedMph", "driveTimeMinutesEst",
              "accessWithin30min", "nearestFacilityId", "nearestFacilityName",
              "nearestHospitalType", "nearestHospitalHasEr", "nearestHospitalQualityRating",
              "predictedStatus"
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
                      $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31)
          `;

          const values = [
            record.provider_npi || null,
            record.provider_first_name || null,
            record.provider_last_name || null,
            record.provider_credential || null,
            record.provider_address || null,
            record.provider_city || 'Unknown',
            record.provider_state || 'US',
            record.provider_zip || null,
            parseFloat(record.provider_lat) || null,
            parseFloat(record.provider_lon) || null,
            parseFloat(record.rural_urban_code) || null,
            record.rural_urban_desc || null,
            record.specialty || null,
            parseFloat(record.total_beneficiaries) || null,
            parseFloat(record.total_services) || null,
            parseFloat(record.medicare_allowed_amount) || null,
            parseFloat(record.medicare_payment_amount) || null,
            parseFloat(record.medicare_standardized_amount) || null,
            parseFloat(record.payment_per_beneficiary) || null,
            parseFloat(record.services_per_beneficiary) || null,
            parseFloat(record.cost_per_service) || null,
            parseFloat(record.distance_to_nearest_hospital_miles) || null,
            parseFloat(record.assumed_avg_speed_mph) || null,
            parseFloat(record.drive_time_minutes_est) || null,
            record.access_within_30min === '1' || record.access_within_30min === '1' ? 1 : (record.access_within_30min === '0' ? 0 : null),
            record.nearest_facility_id || null,
            record.nearest_facility_name || null,
            record.nearest_hospital_type || null,
            record.nearest_hospital_has_er === '1' ? 1 : (record.nearest_hospital_has_er === '0' ? 0 : null),
            parseFloat(record.nearest_hospital_quality_rating) || null,
            'Retain'
          ];

          await client.query(sql, values);
          inserted++;
        } catch (err) {
          skipped++;
        }
      }

      const progress = Math.min(i + batchSize, records.length);
      const pct = Math.round((progress / records.length) * 100);
      process.stdout.write(`\r📥 Progress: ${progress}/${records.length} (${pct}%) | Inserted: ${inserted} | Skipped: ${skipped}`);
    }

    console.log(`\n\n✅ Load complete! Inserted: ${inserted}, Skipped: ${skipped}\n`);
    
    // Verify
    const result = await client.query('SELECT COUNT(*) as total FROM "ProviderNetworkOptimization"');
    console.log(`📊 Total records in database: ${result.rows[0].total}\n`);
    
    // Show stats
    const stats = await client.query(`
      SELECT
        COUNT(*) as total_providers,
        COUNT(DISTINCT "providerState") as unique_states,
        COUNT(DISTINCT "providerCity") as unique_cities,
        ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
        ROUND(AVG("nearestHospitalQualityRating")::numeric, 1) as avg_quality,
        SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::float / COUNT(*) * 100 as access_compliance_pct
      FROM "ProviderNetworkOptimization"
    `);
    
    console.log('📈 Database Statistics:');
    console.log(`   Total Providers: ${stats.rows[0].total_providers}`);
    console.log(`   States: ${stats.rows[0].unique_states}`);
    console.log(`   Cities: ${stats.rows[0].unique_cities}`);
    console.log(`   Avg Cost: $${stats.rows[0].avg_cost}`);
    console.log(`   Avg Quality: ${stats.rows[0].avg_quality}/5`);
    console.log(`   Access Compliance: ${stats.rows[0].access_compliance_pct.toFixed(1)}%\n`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

loadData();
