import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { runQuery } from './db';

export const networkOverviewTool = tool(
  async () => {
    const rows = await runQuery(`
      SELECT
        COUNT(*) as total,
        ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min,
        ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
        ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
        COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count
      FROM "ProviderNetworkOptimization"
    `);
    const s = rows[0];
    return JSON.stringify({
      totalProviders: parseInt(s.total),
      access30min: parseFloat(s.access_30min),
      avgQuality: parseFloat(s.avg_quality),
      avgCostPerService: parseFloat(s.avg_cost),
      gapCount: parseInt(s.gap_count),
    });
  },
  {
    name: 'get_network_overview',
    description:
      'Get network-wide totals: total providers, 30-minute access compliance %, average quality rating, average cost per service, and access gap count. Use for general "how is the network doing" questions.',
    schema: z.object({}),
  },
);
