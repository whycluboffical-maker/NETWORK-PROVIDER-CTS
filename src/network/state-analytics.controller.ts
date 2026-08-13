import { Controller, Get } from '@nestjs/common';
import { Client } from 'pg';

@Controller('network/state-analytics')
export class StateAnalyticsController {
  @Get()
  async getStateAnalytics() {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();

      const result = await client.query(`
        SELECT
          "providerState" as state,
          COUNT(*) as total_providers,
          COUNT(CASE WHEN "accessWithin30min" = 1 THEN 1 END) as access_30min,
          ROUND(COUNT(CASE WHEN "accessWithin30min" = 1 THEN 1 END)::numeric / COUNT(*) * 100, 1) as compliance_pct,
          ROUND(AVG("nearestHospitalQualityRating")::numeric, 1) as avg_quality,
          ROUND(SUM("costPerService")::numeric, 0)::bigint as total_cost,
          COUNT(CASE WHEN "driveTimeMinutesEst" > 30 THEN 1 END) as network_gaps
        FROM "ProviderNetworkOptimization"
        WHERE "providerState" IS NOT NULL AND "providerState" != ''
        GROUP BY "providerState"
        ORDER BY total_providers DESC
      `);

      return {
        total_states: result.rows.length,
        states: result.rows.map(row => ({
          state: row.state,
          total_providers: parseInt(row.total_providers),
          access_30min_count: parseInt(row.access_30min),
          compliance_percentage: parseFloat(row.compliance_pct),
          avg_quality: parseFloat(row.avg_quality),
          total_network_cost: parseInt(row.total_cost),
          network_gaps: parseInt(row.network_gaps),
          gap_percentage: parseFloat((parseInt(row.network_gaps) / parseInt(row.total_providers) * 100).toFixed(1)),
        })),
      };
    } catch (error) {
      console.error('State analytics error:', error);
      return {
        total_states: 0,
        states: [],
      };
    } finally {
      try {
        await client.end();
      } catch (e) {
        // ignore
      }
    }
  }
}
