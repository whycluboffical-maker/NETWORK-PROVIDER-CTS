import { Injectable, NotFoundException } from '@nestjs/common';
import { pool } from '../database/db';

@Injectable()
export class ProvidersService {

  async getProviders(specialty?: string, minQuality?: string, limit = 100, offset = 0) {
    try {

      let query = `
        SELECT
          id,
          COALESCE("providerNpi", id::text) as npi,
          COALESCE(CONCAT("providerFirstName", ' ', "providerLastName"), 'Unknown Provider') as name,
          specialty,
          "nearestHospitalQualityRating" as "qualityScore",
          CONCAT("providerCity", ', ', "providerState") as location,
          "providerState" as state,
          "providerCity" as city,
          COALESCE("predictedStatus", 'Retain') as status,
          ROUND("costPerService"::numeric, 2) as "monthlyCost",
          ROUND("driveTimeMinutesEst"::numeric, 1) as "accessDriveTime",
          CASE
            WHEN "accessWithin30min" = 1 THEN 'Good Access'
            ELSE 'Limited Access'
          END as recommendation,
          "totalBeneficiaries" as beneficiaries,
          "totalServices" as services,
          ROUND("servicesPerBeneficiary"::numeric, 2) as utilization
        FROM "ProviderNetworkOptimization"
        WHERE 1=1
      `;

      const params: any[] = [];

      if (specialty && specialty !== 'All') {
        query += ` AND specialty ILIKE $${params.length + 1}`;
        params.push(`%${specialty}%`);
      }

      if (minQuality && minQuality !== 'All') {
        const quality = Number(minQuality);
        query += ` AND "nearestHospitalQualityRating" >= $${params.length + 1}`;
        params.push(quality);
      }

      query += ` ORDER BY RANDOM() LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(limit, offset);

      const result = await pool.query(query, params);

      return result.rows.map(row => ({
        ...row,
        id: row.npi,
        utilization: row.utilization ? `${(row.utilization * 100).toFixed(0)}%` : 'N/A',
        accessDriveTime: row.accessDriveTime ? `${row.accessDriveTime} min` : 'N/A',
        reason: `Provider in ${row.city}, ${row.state}. Quality: ${row.qualityScore || 'N/A'}/5. Services: ${row.services || 0}.`,
      }));
    } catch (error) {
      console.error('Error fetching providers:', error.message);
      // Return empty array on error instead of throwing
      return [];
    }
  }

  async getProviderDistribution() {
    try {

      const result = await pool.query(`
        SELECT
          "providerState" as state,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM "ProviderNetworkOptimization")::numeric, 1) as percentage
        FROM "ProviderNetworkOptimization"
        GROUP BY "providerState"
        ORDER BY count DESC
      `);

      const totalProviders = result.rows.reduce((sum, row) => sum + parseInt(row.count), 0);

      return {
        totalProviders,
        uniqueStates: result.rows.length,
        stateDistribution: result.rows,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Error fetching provider distribution:', error.message);
      return {
        totalProviders: 0,
        uniqueStates: 0,
        stateDistribution: [],
        error: error.message,
      };
    }
  }

  async getProviderById(id: string) {
    try {

      const result = await pool.query(
        `SELECT
          id,
          COALESCE("providerNpi", id::text) as npi,
          COALESCE(CONCAT("providerFirstName", ' ', "providerLastName"), 'Unknown Provider') as name,
          specialty,
          "nearestHospitalQualityRating" as "qualityScore",
          CONCAT("providerCity", ', ', "providerState") as location,
          "providerState" as state,
          "providerCity" as city,
          "providerZip" as zip,
          "providerAddress" as address,
          COALESCE("predictedStatus", 'Retain') as status,
          ROUND("costPerService"::numeric, 2) as "monthlyCost",
          ROUND("driveTimeMinutesEst"::numeric, 1) as "accessDriveTime",
          "totalBeneficiaries" as beneficiaries,
          "totalServices" as services,
          ROUND("servicesPerBeneficiary"::numeric, 2) as utilization,
          "providerLat" as latitude,
          "providerLon" as longitude,
          CASE
            WHEN "accessWithin30min" = 1 THEN 'Good Access - Within 30 minutes'
            ELSE 'Limited Access - Beyond 30 minutes'
          END as recommendation
        FROM "ProviderNetworkOptimization"
        WHERE COALESCE("providerNpi", id::text) = $1 OR id = $1::int`,
        [id],
      );

      if (result.rows.length === 0) {
        throw new NotFoundException(`Provider ${id} not found`);
      }

      const row = result.rows[0];
      return {
        ...row,
        id: row.npi,
        utilization: row.utilization ? `${(row.utilization * 100).toFixed(0)}%` : 'N/A',
        accessDriveTime: row.accessDriveTime ? `${row.accessDriveTime} min` : 'N/A',
        reason: `Provider in ${row.city}, ${row.state}. Quality: ${row.qualityScore || 'N/A'}/5. Services: ${row.services || 0}. Location: ${row.address || 'N/A'}`,
      };
    } catch (error) {
      console.error('Error fetching provider:', error.message);
      throw new NotFoundException(`Provider ${id} not found`);
    }
  }
}