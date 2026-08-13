import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { runQuery } from './db';

export const gapAnalysisTool = tool(
  async ({ limit }) => {
    const rows = await runQuery(
      `
      SELECT
        "providerState" as state,
        COUNT(*) as gap_count,
        ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct
      FROM "ProviderNetworkOptimization"
      WHERE "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0
      GROUP BY "providerState"
      ORDER BY gap_count DESC
      LIMIT $1
      `,
      [limit ?? 5],
    );
    return JSON.stringify(
      rows.map((r) => ({ state: r.state, gapCount: parseInt(r.gap_count), access30minPct: parseFloat(r.access_pct) })),
    );
  },
  {
    name: 'get_gap_analysis',
    description:
      'Get the states with the largest 30-minute access gaps, ranked by gap count. Use for "which areas/states have the largest gaps" or "worst access compliance" questions.',
    schema: z.object({
      limit: z.number().int().min(1).max(20).optional().describe('How many states to return, default 5'),
    }),
  },
);
