import { Injectable } from '@nestjs/common';
import { Client } from 'pg';

@Injectable()
export class AlertsService {
  private resolvedIds = new Set<string>();

  private async runQuery(client: Client, sql: string, params: any[] = []): Promise<any[]> {
    const result = await client.query(sql, params);
    return result.rows;
  }

  async getAlerts() {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    const alerts: any[] = [];

    try {
      await client.connect();

      const [
        networkRows,
        stateAccessRows,
        stateGapRows,
        qualityRows,
        qualityWorstStateRows,
        utilizationRows,
        failedRunRows,
      ] = await Promise.all([
        this.runQuery(client, `
          SELECT
            COUNT(*) as total,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min,
            COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count
          FROM "ProviderNetworkOptimization"
        `),
        this.runQuery(client, `
          SELECT "providerState" as state, COUNT(*) as count,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct
          FROM "ProviderNetworkOptimization"
          GROUP BY "providerState"
          HAVING COUNT(*) >= 20
          ORDER BY access_pct ASC
          LIMIT 5
        `),
        this.runQuery(client, `
          SELECT "providerState" as state, COUNT(*) as gap_count,
            ROUND(AVG("driveTimeMinutesEst")::numeric, 1) as avg_drive
          FROM "ProviderNetworkOptimization"
          WHERE "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0
          GROUP BY "providerState"
          ORDER BY gap_count DESC
          LIMIT 3
        `),
        this.runQuery(client, `
          SELECT
            COUNT(*) as total,
            COUNT(CASE WHEN "nearestHospitalQualityRating" < 3.5 THEN 1 END) as low_quality_count
          FROM "ProviderNetworkOptimization"
        `),
        this.runQuery(client, `
          SELECT "providerState" as state, ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality, COUNT(*) as count
          FROM "ProviderNetworkOptimization"
          GROUP BY "providerState"
          HAVING COUNT(*) >= 20
          ORDER BY avg_quality ASC
          LIMIT 1
        `),
        this.runQuery(client, `
          WITH p25 AS (
            SELECT percentile_cont(0.25) WITHIN GROUP (ORDER BY "servicesPerBeneficiary") as threshold
            FROM "ProviderNetworkOptimization"
          )
          SELECT COUNT(*) as total, COUNT(CASE WHEN "servicesPerBeneficiary" < p25.threshold THEN 1 END) as low_util_count
          FROM "ProviderNetworkOptimization", p25
          GROUP BY p25.threshold
        `),
        this.runQuery(client, `
          SELECT id, "runAt", strategy, "accessTarget", "recommendedAccess30min", "costReductionPercent"
          FROM "OptimizationRun"
          ORDER BY "runAt" DESC
          LIMIT 20
        `),
      ]);

      const network = networkRows[0];
      const totalProviders = parseInt(network.total);
      const networkAccess = parseFloat(network.access_30min);
      const networkGapCount = parseInt(network.gap_count);
      const networkGapPct = (networkGapCount / totalProviders) * 100;

      // 1. Network-wide access compliance below 95%
      if (networkAccess < 95) {
        alerts.push({
          id: 'access-network',
          type: 'WARNING',
          severity: networkAccess < 90 ? 'HIGH' : 'MEDIUM',
          title: 'Network Access Compliance Below Target',
          description: `Network-wide 30-minute access compliance is ${networkAccess}%, below the 95% CTS requirement.`,
          message: `${networkGapCount.toLocaleString()} providers currently fall outside the 30-minute access window.`,
          category: 'ACCESS',
          affectedArea: 'Network-wide',
          impact: `${networkGapCount.toLocaleString()} providers non-compliant`,
          action: 'Prioritize provider additions in the lowest-compliance states.',
          timestamp: new Date().toISOString(),
        });
      } else {
        alerts.push({
          id: 'access-network-ok',
          type: 'SUCCESS',
          severity: 'LOW',
          title: 'Network Access Compliance Excellent',
          description: `Network-wide 30-minute access compliance is ${networkAccess}%, meeting the 95% CTS requirement.`,
          message: 'No network-wide action needed; continue monitoring by state.',
          category: 'ACCESS',
          affectedArea: 'Network-wide',
          impact: 'Target met',
          action: 'Continue monitoring for regional drift.',
          timestamp: new Date().toISOString(),
        });
      }

      // 2. States with worst access compliance
      for (const row of stateAccessRows) {
        const accessPct = parseFloat(row.access_pct);
        if (accessPct < 95) {
          alerts.push({
            id: `access-state-${row.state}`,
            type: 'WARNING',
            severity: accessPct < 90 ? 'HIGH' : 'MEDIUM',
            title: `${row.state}: 30-Minute Access Below Target`,
            description: `${row.state} has ${accessPct}% 30-minute access compliance across ${row.count} providers.`,
            message: `This state falls below the 95% access compliance requirement.`,
            category: 'ACCESS',
            affectedArea: row.state,
            impact: `${accessPct}% compliance (target 95%)`,
            action: `Evaluate adding providers or partner facilities in ${row.state}.`,
            timestamp: new Date().toISOString(),
          });
        }
      }

      // 3. States exceeding the 30-minute travel threshold by gap volume
      for (const row of stateGapRows) {
        const gapCount = parseInt(row.gap_count);
        if (gapCount > 0) {
          alerts.push({
            id: `gap-volume-state-${row.state}`,
            type: 'WARNING',
            severity: gapCount > 200 ? 'HIGH' : 'MEDIUM',
            title: `${row.state}: High Volume of 30-Minute Access Gaps`,
            description: `${gapCount} providers in ${row.state} exceed the 30-minute travel threshold (avg drive time ${row.avg_drive} min).`,
            message: `${row.state} has the ${stateGapRows.indexOf(row) === 0 ? 'largest' : 'a significant'} concentration of access gaps in the network.`,
            category: 'COVERAGE',
            affectedArea: row.state,
            impact: `${gapCount} providers affected`,
            action: `Target ${row.state} for network expansion or telehealth coverage.`,
            timestamp: new Date().toISOString(),
          });
        }
      }

      // 4. Critical network-wide coverage gaps
      if (networkGapPct > 5) {
        alerts.push({
          id: 'critical-gaps-network',
          type: 'WARNING',
          severity: networkGapPct > 15 ? 'HIGH' : 'MEDIUM',
          title: 'Critical Coverage Gap Volume',
          description: `${networkGapPct.toFixed(1)}% of the network (${networkGapCount.toLocaleString()} providers) falls outside the 30-minute access window.`,
          message: 'This exceeds the acceptable gap threshold of 5% of the network.',
          category: 'COVERAGE',
          affectedArea: 'Network-wide',
          impact: `${networkGapCount.toLocaleString()} providers, ${networkGapPct.toFixed(1)}% of network`,
          action: 'Run the Optimizer with an Access First strategy to identify priority expansion areas.',
          timestamp: new Date().toISOString(),
        });
      }

      // 5. Providers below quality threshold
      const qualityTotal = parseInt(qualityRows[0].total);
      const lowQualityCount = parseInt(qualityRows[0].low_quality_count);
      const lowQualityPct = (lowQualityCount / qualityTotal) * 100;
      if (lowQualityPct > 5) {
        const worstState = qualityWorstStateRows[0];
        alerts.push({
          id: 'quality-below-threshold',
          type: 'WARNING',
          severity: lowQualityPct > 20 ? 'HIGH' : 'MEDIUM',
          title: 'Providers Below Quality Threshold',
          description: `${lowQualityCount.toLocaleString()} providers (${lowQualityPct.toFixed(1)}% of network) have a quality rating below 3.5.`,
          message: worstState
            ? `${worstState.state} has the lowest average quality (${worstState.avg_quality}/5) among states with 20+ providers.`
            : 'Quality ratings are below threshold across multiple states.',
          category: 'QUALITY',
          affectedArea: worstState ? worstState.state : 'Multiple states',
          impact: `${lowQualityCount.toLocaleString()} providers below 3.5/5`,
          action: 'Review lowest-quality providers for retention or replacement.',
          timestamp: new Date().toISOString(),
        });
      }

      // 6. High numbers of low-utilization providers
      if (utilizationRows.length > 0) {
        const utilTotal = parseInt(utilizationRows[0].total);
        const lowUtilCount = parseInt(utilizationRows[0].low_util_count);
        const lowUtilPct = (lowUtilCount / utilTotal) * 100;
        if (lowUtilPct > 15) {
          alerts.push({
            id: 'low-utilization',
            type: 'INFO',
            severity: lowUtilPct > 30 ? 'HIGH' : 'MEDIUM',
            title: 'High Number of Low-Utilization Providers',
            description: `${lowUtilCount.toLocaleString()} providers (${lowUtilPct.toFixed(1)}% of network) fall in the bottom quartile for service utilization.`,
            message: 'These providers represent a cost-reduction opportunity with limited access impact.',
            category: 'COST',
            affectedArea: 'Network-wide',
            impact: `${lowUtilCount.toLocaleString()} low-utilization providers`,
            action: 'Review for network rationalization using a Cost Saving optimization strategy.',
            timestamp: new Date().toISOString(),
          });
        }
      }

      // 7. Optimization results that failed required targets
      for (const run of failedRunRows) {
        const accessTarget = parseFloat(run.accessTarget);
        const recommendedAccess = parseFloat(run.recommendedAccess30min);
        const costReduction = parseFloat(run.costReductionPercent);
        const missedAccess = recommendedAccess < accessTarget;
        const missedCostBand = costReduction < 8 || costReduction > 12;

        if (missedAccess || missedCostBand) {
          alerts.push({
            id: `failed-run-${run.id}`,
            type: 'WARNING',
            severity: missedAccess ? 'HIGH' : 'MEDIUM',
            title: `Optimization Run Missed Target (${new Date(run.runAt).toLocaleDateString()})`,
            description: missedAccess
              ? `The ${run.strategy} strategy run recommended ${recommendedAccess}% access, below the ${accessTarget}% target.`
              : `The ${run.strategy} strategy run achieved ${costReduction}% cost reduction, outside the 8–12% target band.`,
            message: 'Review this run in History and consider re-running with adjusted constraints.',
            category: 'OPTIMIZATION',
            affectedArea: `Run #${run.id}`,
            impact: missedAccess ? `${(accessTarget - recommendedAccess).toFixed(1)}% below access target` : `${costReduction}% cost reduction (target 8-12%)`,
            action: 'Open this run in History and re-run with adjusted constraints.',
            timestamp: new Date(run.runAt).toISOString(),
          });
        }
      }

      // Attach resolved state and stable numeric-safe ids
      const filtered = alerts
        .filter((a) => !this.resolvedIds.has(a.id))
        .map((a) => ({ ...a, resolved: false }));

      return {
        alerts: filtered,
        total: filtered.length,
        status: 'ok',
      };
    } catch (error) {
      console.error('Alerts error:', error);
      return { alerts: [], total: 0, status: 'error' };
    } finally {
      try {
        await client.end();
      } catch (e) {
        // ignore
      }
    }
  }

  async resolveAlert(id: string) {
    this.resolvedIds.add(id);
    return {
      id,
      resolved: true,
      message: 'Alert resolved',
    };
  }
}
