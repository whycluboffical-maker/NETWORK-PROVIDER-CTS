import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Client } from 'pg';

interface OptimizationSettings {
  accessTarget: number;
  maxTravelMinutes: number;
  qualityThreshold: number;
  lowUtilization: number;
  strategy: string;
}

@Controller('optimization')
export class OptimizationController {
  @Get()
  async getOptimization(
    @Query('accessTarget') accessTarget: string = '95',
    @Query('maxTravelMinutes') maxTravelMinutes: string = '30',
    @Query('qualityThreshold') qualityThreshold: string = '3.5',
    @Query('lowUtilization') lowUtilization: string = '35',
    @Query('strategy') strategy: string = 'balanced',
  ) {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();
      return await this.computeOptimization(client, {
        accessTarget: parseFloat(accessTarget),
        maxTravelMinutes: parseInt(maxTravelMinutes),
        qualityThreshold: parseFloat(qualityThreshold),
        lowUtilization: parseInt(lowUtilization),
        strategy,
      });
    } catch (error) {
      console.error('Optimization error:', error);
      return {
        settings: {
          accessTarget: parseFloat(accessTarget),
          maxTravelMinutes: parseInt(maxTravelMinutes),
          qualityThreshold: parseFloat(qualityThreshold),
          lowUtilization: parseInt(lowUtilization),
          strategy,
        },
        current: {
          providers: 210000,
          cost: 10.2,
          access: 94.8,
          quality: 3.8,
          access30min: 93.4,
          gaps: 24,
          membersAtRisk: 0,
        },
        recommended: {
          providers: 198500,
          cost: 9.2,
          access: 96.2,
          quality: 3.9,
          access30min: 96.1,
          gaps: 9,
          membersAtRisk: 0,
        },
        actions: {
          add: 12,
          retain: 180500,
          review: 8200,
          remove: 21300,
        },
        costReductionPercent: 9.8,
      };
    } finally {
      try {
        await client.end();
      } catch (e) {
        // ignore
      }
    }
  }

  @Post('runs')
  async saveRun(@Body() body: Partial<OptimizationSettings> & { label?: string }) {
    const settings: OptimizationSettings = {
      accessTarget: body.accessTarget ?? 95,
      maxTravelMinutes: body.maxTravelMinutes ?? 30,
      qualityThreshold: body.qualityThreshold ?? 3.5,
      lowUtilization: body.lowUtilization ?? 35,
      strategy: body.strategy ?? 'balanced',
    };

    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();
      const result = await this.computeOptimization(client, settings);

      const insert = await client.query(
        `
        INSERT INTO "OptimizationRun" (
          label,
          "accessTarget", "maxTravelMinutes", "qualityThreshold", "lowUtilization", strategy,
          "currentProviders", "currentCost", "currentAccess", "currentQuality", "currentAccess30min", "currentGaps", "currentMembersAtRisk",
          "recommendedProviders", "recommendedCost", "recommendedAccess", "recommendedQuality", "recommendedAccess30min", "recommendedGaps", "recommendedMembersAtRisk",
          "addCount", "retainCount", "reviewCount", "removeCount",
          "costReductionPercent"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25
        )
        RETURNING id, "runAt"
        `,
        [
          body.label ?? null,
          settings.accessTarget, settings.maxTravelMinutes, settings.qualityThreshold, settings.lowUtilization, settings.strategy,
          result.current.providers, result.current.cost, result.current.access, result.current.quality, result.current.access30min, result.current.gaps, result.current.membersAtRisk,
          result.recommended.providers, result.recommended.cost, result.recommended.access, result.recommended.quality, result.recommended.access30min, result.recommended.gaps, result.recommended.membersAtRisk,
          result.actions.add, result.actions.retain, result.actions.review, result.actions.remove,
          result.costReductionPercent,
        ],
      );

      return {
        id: insert.rows[0].id,
        runAt: insert.rows[0].runAt,
        ...result,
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

  @Get('runs')
  async listRuns() {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();
      const result = await client.query(`
        SELECT * FROM "OptimizationRun" ORDER BY "runAt" DESC LIMIT 100
      `);

      return {
        runs: result.rows.map((r) => this.formatRun(r)),
        total: result.rowCount,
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

  @Get('runs/:id')
  async getRun(@Param('id') id: string) {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();
      const [runResult, currentResult] = await Promise.all([
        client.query(`SELECT * FROM "OptimizationRun" WHERE id = $1`, [parseInt(id)]),
        this.computeOptimization(client, {
          accessTarget: 95,
          maxTravelMinutes: 30,
          qualityThreshold: 3.5,
          lowUtilization: 35,
          strategy: 'balanced',
        }),
      ]);

      if (runResult.rowCount === 0) {
        return { status: 'error', message: 'Run not found' };
      }

      return {
        run: this.formatRun(runResult.rows[0]),
        liveNetwork: currentResult.current,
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

  private formatRun(r: any) {
    return {
      id: r.id,
      runAt: r.runAt,
      label: r.label,
      settings: {
        accessTarget: r.accessTarget,
        maxTravelMinutes: r.maxTravelMinutes,
        qualityThreshold: r.qualityThreshold,
        lowUtilization: r.lowUtilization,
        strategy: r.strategy,
      },
      current: {
        providers: r.currentProviders,
        cost: r.currentCost,
        access: r.currentAccess,
        quality: r.currentQuality,
        access30min: r.currentAccess30min,
        gaps: r.currentGaps,
        membersAtRisk: r.currentMembersAtRisk,
      },
      recommended: {
        providers: r.recommendedProviders,
        cost: r.recommendedCost,
        access: r.recommendedAccess,
        quality: r.recommendedQuality,
        access30min: r.recommendedAccess30min,
        gaps: r.recommendedGaps,
        membersAtRisk: r.recommendedMembersAtRisk,
      },
      actions: {
        add: r.addCount,
        retain: r.retainCount,
        review: r.reviewCount,
        remove: r.removeCount,
      },
      costReductionPercent: r.costReductionPercent,
      providersChanged: r.addCount + r.reviewCount + r.removeCount,
      accessImprovement: parseFloat((r.recommendedAccess30min - r.currentAccess30min).toFixed(1)),
      gapsResolved: r.currentGaps - r.recommendedGaps,
      costSavings: parseFloat((r.currentCost - r.recommendedCost).toFixed(1)),
    };
  }

  private async computeOptimization(client: Client, settings: OptimizationSettings) {
    const { accessTarget, maxTravelMinutes, qualityThreshold, lowUtilization, strategy } = settings;

    // Get current network stats
    const currentStats = await client.query(`
      SELECT
        COUNT(*) as total,
        ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
        ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
        ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min,
        ROUND(SUM(CASE WHEN "driveTimeMinutesEst" <= 30 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct,
        COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "nearestHospitalQualityRating" < 3.5 THEN 1 END) as gap_count,
        COALESCE(SUM(CASE WHEN "driveTimeMinutesEst" > 30 OR "nearestHospitalQualityRating" < 3.5 THEN "totalBeneficiaries" ELSE 0 END), 0) as members_at_risk
      FROM "ProviderNetworkOptimization"
    `);

    // Get recommended network (providers to retain based on strategy)
    let strategyWhere = '';
    if (strategy === 'cost') {
      strategyWhere = `WHERE "costPerService" < (SELECT AVG("costPerService") FROM "ProviderNetworkOptimization")
                       AND "nearestHospitalQualityRating" >= $1 AND "driveTimeMinutesEst" <= $2`;
    } else if (strategy === 'access') {
      strategyWhere = `WHERE "driveTimeMinutesEst" <= $2 OR "nearestHospitalQualityRating" >= 4.0`;
    } else if (strategy === 'quality') {
      strategyWhere = `WHERE "nearestHospitalQualityRating" >= 4.0`;
    } else {
      // balanced
      strategyWhere = `WHERE ("nearestHospitalQualityRating" >= $1 AND "driveTimeMinutesEst" <= $2)
                       OR "nearestHospitalQualityRating" >= 4.0`;
    }

    const recommendedStats = await client.query(`
      SELECT
        COUNT(*) as total,
        ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
        ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
        ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min,
        ROUND(SUM(CASE WHEN "driveTimeMinutesEst" <= 30 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct,
        COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "nearestHospitalQualityRating" < 3.5 THEN 1 END) as gap_count,
        COALESCE(SUM(CASE WHEN "driveTimeMinutesEst" > 30 OR "nearestHospitalQualityRating" < 3.5 THEN "totalBeneficiaries" ELSE 0 END), 0) as members_at_risk
      FROM "ProviderNetworkOptimization"
      ${strategyWhere}
    `, [qualityThreshold, maxTravelMinutes]);

    // Get provider actions breakdown
    const actionsResult = await client.query(`
      SELECT
        COUNT(CASE WHEN "driveTimeMinutesEst" > 30 AND "nearestHospitalQualityRating" < 2 THEN 1 END) as add_count,
        COUNT(CASE WHEN "nearestHospitalQualityRating" >= $1 AND "driveTimeMinutesEst" <= $2 THEN 1 END) as retain_count,
        COUNT(CASE WHEN ("nearestHospitalQualityRating" < $1 OR "driveTimeMinutesEst" > $2) AND "nearestHospitalQualityRating" >= 2 THEN 1 END) as review_count,
        COUNT(CASE WHEN "nearestHospitalQualityRating" < 2 THEN 1 END) as remove_count
      FROM "ProviderNetworkOptimization"
    `, [qualityThreshold, maxTravelMinutes]);

    const current = currentStats.rows[0];
    const recommended = recommendedStats.rows[0];
    const actions = actionsResult.rows[0];

    const currentCost = (current.total * parseFloat(current.avg_cost)) / 1000000;
    const recommendedCost = (recommended.total * parseFloat(recommended.avg_cost)) / 1000000;
    const costReduction = ((currentCost - recommendedCost) / currentCost) * 100;

    return {
      settings: {
        accessTarget,
        maxTravelMinutes,
        qualityThreshold,
        lowUtilization,
        strategy,
      },
      current: {
        providers: parseInt(current.total),
        cost: parseFloat(currentCost.toFixed(1)),
        access: parseFloat(current.access_pct),
        quality: parseFloat(current.avg_quality),
        access30min: parseFloat(current.access_30min),
        gaps: parseInt(current.gap_count),
        membersAtRisk: parseInt(current.members_at_risk),
      },
      recommended: {
        providers: parseInt(recommended.total),
        cost: parseFloat(recommendedCost.toFixed(1)),
        access: parseFloat(recommended.access_pct),
        quality: parseFloat(recommended.avg_quality),
        access30min: parseFloat(recommended.access_30min),
        gaps: parseInt(recommended.gap_count),
        membersAtRisk: parseInt(recommended.members_at_risk),
      },
      actions: {
        add: parseInt(actions.add_count || 0),
        retain: parseInt(actions.retain_count || 0),
        review: parseInt(actions.review_count || 0),
        remove: parseInt(actions.remove_count || 0),
      },
      costReductionPercent: parseFloat(costReduction.toFixed(1)),
    };
  }
}
