import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { runQuery } from './db';

export const providerReviewTool = tool(
  async ({ limit }) => {
    const [rows, countRows] = await Promise.all([
      runQuery(
        `
        SELECT
          "providerFirstName" as first, "providerLastName" as last, "providerState" as state,
          "nearestHospitalQualityRating" as quality, "driveTimeMinutesEst" as drive
        FROM "ProviderNetworkOptimization"
        WHERE ("nearestHospitalQualityRating" < 3.5 OR "driveTimeMinutesEst" > 30)
          AND "nearestHospitalQualityRating" >= 2
        ORDER BY "nearestHospitalQualityRating" ASC NULLS LAST
        LIMIT $1
        `,
        [limit ?? 10],
      ),
      runQuery(`
        SELECT COUNT(*) as total
        FROM "ProviderNetworkOptimization"
        WHERE ("nearestHospitalQualityRating" < 3.5 OR "driveTimeMinutesEst" > 30)
          AND "nearestHospitalQualityRating" >= 2
      `),
    ]);
    return JSON.stringify({
      totalFlaggedForReview: parseInt(countRows[0]?.total ?? 0),
      sample: rows.map((r) => ({
        provider: `${r.first || ''} ${r.last || ''}`.trim() || 'Unknown',
        state: r.state,
        quality: r.quality != null ? Number(r.quality) : null,
        driveTimeMinutes: r.drive != null ? Number(r.drive) : null,
      })),
    });
  },
  {
    name: 'get_providers_for_review',
    description:
      'Get providers flagged for review based on quality below 3.5 or drive time over 30 minutes. Use for "which providers should be reviewed" questions.',
    schema: z.object({
      limit: z.number().int().min(1).max(50).optional().describe('How many sample providers to return, default 10'),
    }),
  },
);
