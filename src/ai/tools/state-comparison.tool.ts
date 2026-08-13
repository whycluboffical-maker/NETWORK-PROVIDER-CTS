import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { runQuery, resolveStateCode } from './db';

async function statSnapshot(stateCode: string) {
  const rows = await runQuery(
    `
    SELECT
      COUNT(*) as total,
      ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct,
      ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
      ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
      COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count
    FROM "ProviderNetworkOptimization"
    WHERE "providerState" = $1
    `,
    [stateCode],
  );
  const s = rows[0];
  if (!s || parseInt(s.total) === 0) return null;
  return {
    state: stateCode,
    providers: parseInt(s.total),
    access30minPct: parseFloat(s.access_pct),
    avgQuality: parseFloat(s.avg_quality),
    avgCostPerService: parseFloat(s.avg_cost),
    gapCount: parseInt(s.gap_count),
  };
}

export const stateComparisonTool = tool(
  async ({ stateA, stateB }) => {
    const codeA = resolveStateCode(stateA);
    const codeB = resolveStateCode(stateB);
    if (!codeA || !codeB) {
      return JSON.stringify({ error: `Could not resolve one or both state names: "${stateA}", "${stateB}"` });
    }
    const [a, b] = await Promise.all([statSnapshot(codeA), statSnapshot(codeB)]);
    if (!a || !b) {
      return JSON.stringify({ error: 'One or both states have no provider data in the network.' });
    }
    return JSON.stringify({ [codeA]: a, [codeB]: b });
  },
  {
    name: 'compare_states',
    description:
      'Compare two US states side by side on provider count, 30-minute access %, average quality, average cost per service, and gap count. Use for "compare California and Texas" style questions.',
    schema: z.object({
      stateA: z.string().min(2).describe('First state name or 2-letter code'),
      stateB: z.string().min(2).describe('Second state name or 2-letter code'),
    }),
  },
);
