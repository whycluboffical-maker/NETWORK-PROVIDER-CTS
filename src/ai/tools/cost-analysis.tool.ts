import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { runQuery } from './db';

export const costAnalysisTool = tool(
  async () => {
    const rows = await runQuery(`
      SELECT COUNT(*) as total, ROUND(AVG("costPerService")::numeric, 2) as avg_cost
      FROM "ProviderNetworkOptimization"
    `);
    const s = rows[0];
    const totalProviders = parseInt(s.total);
    const avgCost = parseFloat(s.avg_cost);
    const currentTotalCost = (totalProviders * avgCost) / 1000000;
    const optimizedCost = currentTotalCost * 0.9;
    return JSON.stringify({
      currentTotalCostMillions: parseFloat(currentTotalCost.toFixed(1)),
      currentAvgCostPerService: avgCost,
      projectedOptimizedCostMillions: parseFloat(optimizedCost.toFixed(1)),
      projectedSavingsMillions: parseFloat((currentTotalCost - optimizedCost).toFixed(1)),
      note: 'Optimized projection assumes a 10% reduction with access maintained at or above 95%.',
    });
  },
  {
    name: 'get_cost_analysis',
    description:
      'Get current network cost and a projected optimized cost with savings. Use for "what is our cost", "how much can we save" questions.',
    schema: z.object({}),
  },
);
