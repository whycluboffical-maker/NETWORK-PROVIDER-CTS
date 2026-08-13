import { Controller, Get } from '@nestjs/common';
import { Client } from 'pg';

@Controller('reports')
export class ReportsController {
  @Get('network-summary')
  async getNetworkSummary() {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();

      const [
        networkResult,
        currentStats,
        recommendedStats,
        actionsResult,
        gapsByStateResult,
        qualityByStateResult,
      ] = await Promise.all([
        client.query(`
          SELECT
            COUNT(*) as total,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min_pct,
            ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
            ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
            COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count,
            COALESCE(SUM(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN "totalBeneficiaries" ELSE 0 END), 0) as members_at_risk
          FROM "ProviderNetworkOptimization"
        `),
        client.query(`
          SELECT
            COUNT(*) as total,
            ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
            ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min,
            COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count
          FROM "ProviderNetworkOptimization"
        `),
        client.query(`
          SELECT
            COUNT(*) as total,
            ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
            ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min,
            COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count
          FROM "ProviderNetworkOptimization"
          WHERE ("nearestHospitalQualityRating" >= 3.5 AND "driveTimeMinutesEst" <= 30)
            OR "nearestHospitalQualityRating" >= 4.0
        `),
        client.query(`
          SELECT
            COUNT(CASE WHEN "driveTimeMinutesEst" > 30 AND "nearestHospitalQualityRating" < 2 THEN 1 END) as add_count,
            COUNT(CASE WHEN "nearestHospitalQualityRating" >= 3.5 AND "driveTimeMinutesEst" <= 30 THEN 1 END) as retain_count,
            COUNT(CASE WHEN ("nearestHospitalQualityRating" < 3.5 OR "driveTimeMinutesEst" > 30) AND "nearestHospitalQualityRating" >= 2 THEN 1 END) as review_count,
            COUNT(CASE WHEN "nearestHospitalQualityRating" < 2 THEN 1 END) as remove_count
          FROM "ProviderNetworkOptimization"
        `),
        client.query(`
          SELECT
            "providerState" as state,
            COUNT(*) as gap_count,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct
          FROM "ProviderNetworkOptimization"
          WHERE "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0
          GROUP BY "providerState"
          ORDER BY gap_count DESC
          LIMIT 10
        `),
        client.query(`
          SELECT "providerState" as state, ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality, COUNT(*) as count
          FROM "ProviderNetworkOptimization"
          GROUP BY "providerState"
          HAVING COUNT(*) >= 50
          ORDER BY avg_quality DESC
        `),
      ]);

      const network = networkResult.rows[0];
      const current = currentStats.rows[0];
      const recommended = recommendedStats.rows[0];
      const actions = actionsResult.rows[0];

      const currentCost = (current.total * parseFloat(current.avg_cost)) / 1000000;
      const recommendedCost = (recommended.total * parseFloat(recommended.avg_cost)) / 1000000;
      const costReductionPercent = ((currentCost - recommendedCost) / currentCost) * 100;

      const optimizedCost = currentCost * 0.9;

      const qualityRows = qualityByStateResult.rows;
      const topQualityStates = qualityRows.slice(0, 5).map(r => ({ state: r.state, avgQuality: parseFloat(r.avg_quality), count: parseInt(r.count) }));
      const bottomQualityStates = qualityRows.slice(-5).reverse().map(r => ({ state: r.state, avgQuality: parseFloat(r.avg_quality), count: parseInt(r.count) }));

      return {
        generatedAt: new Date().toISOString(),
        network: {
          totalProviders: parseInt(network.total),
          access30min: parseFloat(network.access_30min_pct),
          avgQuality: parseFloat(network.avg_quality),
          avgCost: parseFloat(network.avg_cost),
          gapCount: parseInt(network.gap_count),
          membersAtRisk: parseInt(network.members_at_risk),
        },
        currentVsOptimized: {
          current: {
            providers: parseInt(current.total),
            cost: parseFloat(currentCost.toFixed(1)),
            access30min: parseFloat(current.access_30min),
            quality: parseFloat(current.avg_quality),
            gaps: parseInt(current.gap_count),
          },
          recommended: {
            providers: parseInt(recommended.total),
            cost: parseFloat(recommendedCost.toFixed(1)),
            access30min: parseFloat(recommended.access_30min),
            quality: parseFloat(recommended.avg_quality),
            gaps: parseInt(recommended.gap_count),
          },
          costReductionPercent: parseFloat(costReductionPercent.toFixed(1)),
        },
        costImpact: {
          current: { totalCost: parseFloat(currentCost.toFixed(1)), perService: parseFloat(current.avg_cost) },
          optimized: { totalCost: parseFloat(optimizedCost.toFixed(1)), perService: parseFloat((current.avg_cost * 0.9).toFixed(2)) },
          savings: { amount: parseFloat((currentCost - optimizedCost).toFixed(1)), percentage: 10 },
        },
        geographicGaps: gapsByStateResult.rows.map(r => ({
          state: r.state,
          gapCount: parseInt(r.gap_count),
          accessPct: parseFloat(r.access_pct),
        })),
        qualityPerformance: {
          avgQuality: parseFloat(network.avg_quality),
          topStates: topQualityStates,
          bottomStates: bottomQualityStates,
        },
        providerRecommendations: {
          add: parseInt(actions.add_count || 0),
          retain: parseInt(actions.retain_count || 0),
          review: parseInt(actions.review_count || 0),
          remove: parseInt(actions.remove_count || 0),
        },
        status: 'ok',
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
