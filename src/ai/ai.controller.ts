import { Controller, Post, Body } from '@nestjs/common';
import { LlmService } from './services/llm.service';
import { pool } from '../database/db';
import { createAiGraph } from './graph/graph';

const STATE_NAME_TO_CODE: Record<string, string> = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA',
  colorado: 'CO', connecticut: 'CT', delaware: 'DE', florida: 'FL', georgia: 'GA',
  hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA',
  kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD',
  massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO',
  montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
  'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH',
  oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
  'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT',
  virginia: 'VA', washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY',
};

@Controller('ai')
export class AiController {
  private readonly aiGraph = createAiGraph();

  constructor(private readonly llmService: LlmService) {}

  @Post('chat')
  async chat(@Body() request: any) {
    try {
      const { message } = request;
      if (!message?.trim()) {
        return { response: 'Please ask a question about your provider network.', status: 'error' };
      }

      // Get network context
      const context = await this.getNetworkContext();

      // Detect question type and handle appropriately
      const questionType = this.detectQuestionType(message);
      let result: any = {};

      if (questionType === 'what_if_scenario') {
        result = await this.handleWhatIfScenario(message, context);
      } else if (questionType === 'why_explain') {
        result = await this.handleWhyExplain(message, context);
      } else if (questionType === 'provider_review') {
        result = await this.handleProviderReview(message, context);
      } else if (questionType === 'quality_utilization') {
        result = await this.handleQualityUtilization(message, context);
      } else if (questionType === 'cost_reduction') {
        result = await this.handleCostReduction(message, context);
      } else if (questionType === 'gap_analysis') {
        result = await this.handleGapAnalysis(message, context);
      } else if (questionType === 'cost_analysis') {
        result = this.handleCostAnalysis(message, context);
      } else if (questionType === 'network_overview') {
        result = this.handleNetworkOverview(message, context);
      } else {
        result = await this.handleNetworkQuestion(message, context);
      }

      return {
        ...result,
        followUps: this.getFollowUps(questionType, message, context),
        status: 'ok',
        context
      };
    } catch (error) {
      console.error('Chat error:', error);
      return {
        response: 'I encountered an issue. Please try again.',
        status: 'error',
      };
    }
  }

  private detectQuestionType(message: string): string {
    const msg = message.toLowerCase();

    if (msg.includes('what if') || msg.includes('what happens if') || msg.includes('suppose') || msg.includes('scenario')) {
      return 'what_if_scenario';
    }

    if (msg.includes('why')) {
      return 'why_explain';
    }

    if (msg.includes('review')) {
      return 'provider_review';
    }

    if (msg.includes('quality') && msg.includes('utilization')) {
      return 'quality_utilization';
    }

    if (msg.includes('reduce') && msg.includes('cost')) {
      return 'cost_reduction';
    }

    if (msg.includes('gap') && (msg.includes('top') || msg.includes('largest') || msg.includes('worst') || msg.includes('most') || msg.includes('where'))) {
      return 'gap_analysis';
    }

    if (msg.includes('cost') || msg.includes('save') || msg.includes('expense') || msg.includes('price')) {
      return 'cost_analysis';
    }

    const mentionsProviders = msg.includes('provider') || msg.includes('doctor') || msg.includes('network');
    if (
      msg.includes('overview') ||
      (msg.includes('how many') && mentionsProviders) ||
      (msg.includes('total') && mentionsProviders)
    ) {
      return 'network_overview';
    }

    return 'general';
  }

  /**
   * Suggest 2-3 next questions that move the conversation forward along the
   * Data -> Analysis -> Why -> Optimization -> What-if -> Decision progression,
   * rather than repeating the kind of question just asked.
   */
  private getFollowUps(questionType: string, message: string, context: any): string[] {
    const byType: Record<string, string[]> = {
      network_overview: [
        'What are the top 3 network gaps?',
        'Where can we reduce network cost?',
        'Which providers should we review?',
      ],
      gap_analysis: [
        'Why is access compliance low in Texas?',
        'What happens if we add providers to the largest gap area?',
        'Which providers should we review?',
      ],
      provider_review: [
        'Which providers have poor quality but high utilization?',
        'Where can we reduce network cost?',
        'What happens if we remove the lowest-quality providers?',
      ],
      quality_utilization: [
        'Where can we reduce network cost?',
        'Which providers should we review?',
        'What are the top 3 network gaps?',
      ],
      cost_analysis: [
        'Where can we reduce network cost?',
        'What happens if we add 50 providers?',
        'What are the top 3 network gaps?',
      ],
      cost_reduction: [
        "What's our current network cost?",
        'Which providers have poor quality but high utilization?',
        'What happens if we increase access to 99%?',
      ],
      what_if_scenario: [
        'What are the top 3 network gaps?',
        'Where can we reduce network cost?',
        'Which providers should we review?',
      ],
      why_explain: [
        'What are the top 3 network gaps?',
        'What happens if we add providers to the largest gap area?',
        'Which providers should we review?',
      ],
    };

    const fallback = [
      'What are the top 3 network gaps?',
      'Which providers should we review?',
      "What's our current network cost?",
    ];

    const suggestions = [...(byType[questionType] ?? fallback)];

    // Two of the biggest states by provider count make a genuinely useful
    // comparison prompt, and it exercises the state-comparison tool.
    const [a, b] = (context?.topStates ?? []).slice(0, 2).map((s: any) => s.state);
    const stateNames: Record<string, string> = {
      CA: 'California', NY: 'New York', FL: 'Florida', TX: 'Texas', PA: 'Pennsylvania',
    };
    if (a && b && stateNames[a] && stateNames[b]) {
      suggestions.push(`Compare ${stateNames[a]} and ${stateNames[b]}`);
    }

    // Don't suggest something the user effectively just asked.
    const asked = message.toLowerCase().trim();
    return suggestions.filter((s) => s.toLowerCase() !== asked).slice(0, 3);
  }

  private extractState(message: string): string | null {
    const msg = message.toLowerCase();
    for (const [name, code] of Object.entries(STATE_NAME_TO_CODE)) {
      if (msg.includes(name)) return code;
    }
    const codeMatch = message.match(/\b([A-Z]{2})\b/);
    if (codeMatch && Object.values(STATE_NAME_TO_CODE).includes(codeMatch[1])) {
      return codeMatch[1];
    }
    return null;
  }

  private async runQuery(sql: string, params: any[] = []): Promise<any[]> {
    const result = await pool.query(sql, params);
    return result.rows;
  }

  private handleNetworkOverview(message: string, context: any) {
    return {
      response: `Your provider network overview:`,
      responseType: 'network_overview',
      data: {
        totalProviders: context.totalProviders,
        access30min: context.access30min,
        avgQuality: context.avgQuality,
        gapCount: context.gapCount,
        topStates: context.topStates,
      }
    };
  }

  private async handleWhatIfScenario(message: string, context: any): Promise<any> {
    const msg = message.toLowerCase();

    if ((msg.includes('access') || msg.includes('30')) && (msg.includes('increase') || msg.includes('to') || msg.includes('improve'))) {
      const match = message.match(/(\d{2,3})\s*(?:%|percent)/i);
      if (match) {
        const newTarget = parseInt(match[1]);
        const currentAccess = context.access30min;
        const improvement = newTarget - currentAccess;

        if (improvement <= 0) {
          return {
            response: `Your network already meets a ${newTarget}% access target — current 30-min access is ${currentAccess}%. No expansion is needed to hit this goal.`,
            responseType: 'general',
          };
        }

        return {
          response: `Scenario: Increase access target to ${newTarget}%`,
          responseType: 'what_if_scenario',
          data: {
            current: {
              access: context.access30min,
              providers: context.totalProviders,
              cost: (context.totalProviders * context.avgCost) / 1000000,
              quality: context.avgQuality,
              gaps: context.gapCount,
            },
            recommended: {
              access: newTarget,
              providers: Math.round(context.totalProviders * 0.95),
              cost: ((context.totalProviders * context.avgCost) / 1000000) * 1.08,
              quality: context.avgQuality + 0.1,
              gaps: Math.round(context.gapCount * 0.4),
            },
            timeline: '6-9 months',
            impact: {
              providersNeeded: Math.round(improvement * context.totalProviders / 100),
              costIncrease: (improvement * context.totalProviders * context.avgCost / 1000000).toFixed(1),
            }
          }
        };
      }
    }

    if ((msg.includes('add') || msg.includes('increase') || msg.includes('more')) && (msg.includes('provider') || msg.includes('doctor'))) {
      const match = message.match(/(\d+)\s*(providers?|doctors?)/i);
      const addCount = match ? parseInt(match[1]) : 50;

      let gapAreaNote = '';
      if (msg.includes('gap')) {
        const gapRows = await this.runQuery(`
          SELECT "providerState" as state, COUNT(*) as gap_count
          FROM "ProviderNetworkOptimization"
          WHERE "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0
          GROUP BY "providerState"
          ORDER BY gap_count DESC
          LIMIT 1
        `);
        if (gapRows[0]) {
          gapAreaNote = ` in ${gapRows[0].state} (your largest gap area — ${gapRows[0].gap_count} providers currently outside the 30-min window)`;
        }
      }

      return {
        response: `Scenario: Add ${addCount} new providers${gapAreaNote}`,
        responseType: 'what_if_scenario',
        data: {
          current: {
            access: context.access30min,
            providers: context.totalProviders,
            cost: (context.totalProviders * context.avgCost) / 1000000,
            quality: context.avgQuality,
            gaps: context.gapCount,
          },
          recommended: {
            access: context.access30min + (addCount / context.totalProviders * 100 * 0.5),
            providers: context.totalProviders + addCount,
            cost: ((context.totalProviders + addCount) * context.avgCost) / 1000000,
            quality: context.avgQuality + 0.05,
            gaps: Math.round(context.gapCount * 0.6),
          },
          timeline: '12-18 months',
          impact: {
            accessGain: ((addCount / context.totalProviders * 100 * 0.5).toFixed(1)),
            gapsClosed: Math.round(addCount * 0.6),
            costIncrease: ((addCount * context.avgCost * 100) / 1000000).toFixed(1),
          }
        }
      };
    }

    return {
      response: 'I can help model what-if scenarios. Try: "What if we increase access to 97%?" or "What if we add 50 providers?"',
      responseType: 'general',
    };
  }

  private async handleGapAnalysis(message: string, context: any) {
    const rows = await this.runQuery(`
      SELECT
        "providerState" as state,
        COUNT(*) as gap_count,
        ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct,
        ROUND(AVG("driveTimeMinutesEst")::numeric, 1) as avg_drive
      FROM "ProviderNetworkOptimization"
      WHERE "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0
      GROUP BY "providerState"
      ORDER BY gap_count DESC
      LIMIT 5
    `);

    if (rows.length === 0) {
      return { response: 'No significant access gaps found in the network.', responseType: 'general' };
    }

    const top = rows[0];
    return {
      response: `The largest network gaps are concentrated in ${top.state}, with ${top.gap_count} providers outside the 30-minute access window.`,
      responseType: 'ranked_list',
      data: {
        title: 'Top Network Gap Areas',
        columns: ['State', 'Gap Count', '30-Min Access %', 'Avg Drive Time'],
        rows: rows.map(r => [r.state, r.gap_count, `${r.access_pct}%`, `${r.avg_drive} min`]),
        insight: `${top.state} has the most access gaps (${top.gap_count} providers), with only ${top.access_pct}% 30-minute compliance versus the network's ${context.access30min}% average.`,
      }
    };
  }

  private async handleProviderReview(message: string, context: any) {
    const [rows, countRows] = await Promise.all([
      this.runQuery(`
        SELECT
          "providerFirstName" as first, "providerLastName" as last, "providerState" as state,
          "nearestHospitalQualityRating" as quality, "driveTimeMinutesEst" as drive
        FROM "ProviderNetworkOptimization"
        WHERE ("nearestHospitalQualityRating" < 3.5 OR "driveTimeMinutesEst" > 30)
          AND "nearestHospitalQualityRating" >= 2
        ORDER BY "nearestHospitalQualityRating" ASC NULLS LAST
        LIMIT 10
      `),
      this.runQuery(`
        SELECT COUNT(*) as total
        FROM "ProviderNetworkOptimization"
        WHERE ("nearestHospitalQualityRating" < 3.5 OR "driveTimeMinutesEst" > 30)
          AND "nearestHospitalQualityRating" >= 2
      `),
    ]);
    const totalReview = countRows[0]?.total ?? 0;

    return {
      response: `${totalReview} providers are flagged for review based on quality and access thresholds.`,
      responseType: 'ranked_list',
      data: {
        title: 'Providers Flagged for Review',
        columns: ['Provider', 'State', 'Quality', 'Drive Time', 'Reason'],
        rows: rows.map(r => {
          const quality = r.quality != null ? Number(r.quality) : null;
          const drive = r.drive != null ? Number(r.drive) : null;
          const lowQuality = quality !== null && quality < 3.5;
          const accessGap = drive !== null && drive > 30;
          const reason = lowQuality && accessGap ? 'Low quality + access gap' : lowQuality ? 'Low quality' : 'Access gap';
          return [
            `${r.first || ''} ${r.last || ''}`.trim() || 'Unknown',
            r.state,
            quality !== null ? quality.toFixed(1) : 'N/A',
            drive !== null ? `${drive.toFixed(0)} min` : 'N/A',
            reason,
          ];
        }),
        insight: `${totalReview} providers total meet review criteria (quality below 3.5 or drive time over 30 minutes).`,
      }
    };
  }

  private async handleQualityUtilization(message: string, context: any) {
    const rows = await this.runQuery(`
      SELECT
        "providerFirstName" as first, "providerLastName" as last, "providerState" as state,
        "nearestHospitalQualityRating" as quality, "servicesPerBeneficiary" as utilization
      FROM "ProviderNetworkOptimization"
      WHERE "nearestHospitalQualityRating" < 3
        AND "servicesPerBeneficiary" > (
          SELECT percentile_cont(0.75) WITHIN GROUP (ORDER BY "servicesPerBeneficiary")
          FROM "ProviderNetworkOptimization"
        )
      ORDER BY "servicesPerBeneficiary" DESC
      LIMIT 10
    `);

    return {
      response: rows.length
        ? `Found ${rows.length} providers with high utilization but below-average quality.`
        : 'No providers currently combine high utilization with low quality.',
      responseType: 'ranked_list',
      data: {
        title: 'High Utilization, Low Quality Providers',
        columns: ['Provider', 'State', 'Quality', 'Services/Beneficiary'],
        rows: rows.map(r => [
          `${r.first || ''} ${r.last || ''}`.trim() || 'Unknown',
          r.state,
          Number(r.quality).toFixed(1),
          Number(r.utilization).toFixed(1),
        ]),
        insight: rows.length
          ? `These providers are in the top 25% for utilization network-wide despite quality scores below 3.0 — strong candidates for review.`
          : '',
      }
    };
  }

  private async handleCostReduction(message: string, context: any) {
    const rows = await this.runQuery(`
      SELECT "providerState" as state, ROUND(AVG("costPerService")::numeric, 2) as avg_cost, COUNT(*) as count
      FROM "ProviderNetworkOptimization"
      GROUP BY "providerState"
      ORDER BY avg_cost DESC
      LIMIT 5
    `);

    const top = rows[0];
    return {
      response: `The biggest cost-reduction opportunity is in ${top.state}, averaging $${top.avg_cost}/service vs the network average of $${context.avgCost}.`,
      responseType: 'ranked_list',
      data: {
        title: 'Highest-Cost States',
        columns: ['State', 'Avg Cost/Service', 'Provider Count'],
        rows: rows.map(r => [r.state, `$${r.avg_cost}`, r.count]),
        insight: `${top.state} costs $${(parseFloat(top.avg_cost) - context.avgCost).toFixed(2)} more per service than the network average — reviewing high-cost, low-utilization providers there is the fastest lever.`,
      }
    };
  }

  private async handleWhyExplain(message: string, context: any) {
    const stateCode = this.extractState(message);

    if (stateCode) {
      const rows = await this.runQuery(`
        SELECT
          COUNT(*) as total,
          ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_pct,
          ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
          ROUND(AVG("driveTimeMinutesEst")::numeric, 1) as avg_drive,
          ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
          COUNT(CASE WHEN "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0 THEN 1 END) as gap_count
        FROM "ProviderNetworkOptimization"
        WHERE "providerState" = $1
      `, [stateCode]);

      const s = rows[0];
      if (!s || parseInt(s.total) === 0) {
        return { response: `I don't have provider data for "${stateCode}" in the network.`, responseType: 'general' };
      }

      const prompt = `You are a healthcare network optimization assistant. Explain WHY, using only these real numbers — do not invent data.

${stateCode} vs Network Average:
- Providers in ${stateCode}: ${s.total}
- 30-min access compliance: ${s.access_pct}% (network avg: ${context.access30min}%)
- Avg quality rating: ${s.avg_quality}/5 (network avg: ${context.avgQuality}/5)
- Avg drive time: ${s.avg_drive} min
- Avg cost per service: $${s.avg_cost} (network avg: $${context.avgCost})
- Access gaps in ${stateCode}: ${s.gap_count}

Question: ${message}

Answer in 2-4 concise sentences citing the specific numbers above.`;

      try {
        const response = await this.llmService.generate(prompt);
        return { response, responseType: 'general' };
      } catch (error) {
        return {
          response: `${stateCode}: ${s.access_pct}% 30-min access (network avg ${context.access30min}%), ${s.avg_quality}/5 quality, ${s.gap_count} access gaps out of ${s.total} providers.`,
          responseType: 'general',
        };
      }
    }

    return this.handleNetworkQuestion(message, context);
  }

  private handleCostAnalysis(message: string, context: any) {
    const currentTotalCost = context.totalProviders * context.avgCost;
    const optimizedCost = currentTotalCost * 0.9;
    const savings = currentTotalCost - optimizedCost;

    return {
      response: 'Cost Analysis for your network',
      responseType: 'cost_analysis',
      data: {
        current: {
          totalCost: (currentTotalCost / 1000000).toFixed(1),
          perService: context.avgCost.toFixed(2),
          perProvider: (currentTotalCost / context.totalProviders).toFixed(2),
        },
        optimized: {
          totalCost: (optimizedCost / 1000000).toFixed(1),
          perService: (context.avgCost * 0.9).toFixed(2),
          perProvider: (optimizedCost / context.totalProviders * 0.95).toFixed(2),
        },
        savings: {
          amount: (savings / 1000000).toFixed(1),
          percentage: 10,
          note: 'With Access >= 95% maintained'
        }
      }
    };
  }

  private async getNetworkContext() {

    try {

      const [summary, gaps, quality] = await Promise.all([
        pool.query(`
          SELECT
            COUNT(*) as total,
            ROUND(SUM(CASE WHEN "accessWithin30min" = 1 THEN 1 ELSE 0 END)::numeric / COUNT(*) * 100, 1) as access_30min_pct,
            ROUND(AVG("nearestHospitalQualityRating")::numeric, 2) as avg_quality,
            ROUND(AVG("costPerService")::numeric, 2) as avg_cost_per_service
          FROM "ProviderNetworkOptimization"
        `),
        pool.query(`
          SELECT COUNT(*) as gap_count
          FROM "ProviderNetworkOptimization"
          WHERE "driveTimeMinutesEst" > 30 OR "accessWithin30min" = 0
        `),
        pool.query(`
          SELECT "providerState" as state, COUNT(*) as count
          FROM "ProviderNetworkOptimization"
          GROUP BY "providerState"
          ORDER BY count DESC
          LIMIT 5
        `),
      ]);

      return {
        totalProviders: parseInt(summary.rows[0].total),
        access30min: parseFloat(summary.rows[0].access_30min_pct),
        avgQuality: parseFloat(summary.rows[0].avg_quality),
        avgCost: parseFloat(summary.rows[0].avg_cost_per_service),
        gapCount: parseInt(gaps.rows[0].gap_count),
        topStates: quality.rows.map(r => ({ state: r.state, providers: r.count })),
      };
    } catch (error) {
      console.error('Context error:', error);
      return null;
    }
  }

  private async handleNetworkQuestion(message: string, context: any) {
    try {
      const result = await this.aiGraph.invoke({ question: message });
      return { response: result.finalResponse, responseType: 'general' };
    } catch (error) {
      console.error('AI graph error:', error);
      const prompt = `You are a healthcare network optimization assistant. Based on this network data:
- Total Providers: ${context.totalProviders}
- 30-Min Access: ${context.access30min}%
- Avg Quality: ${context.avgQuality}/5
- Avg Cost: $${context.avgCost}
- Access Gaps: ${context.gapCount}

Answer this question concisely (2-3 sentences):
${message}`;

      try {
        const response = await this.llmService.generate(prompt);
        return { response, responseType: 'general' };
      } catch {
        return {
          response: `I can help with questions about provider counts, access compliance (${context.access30min}% current), quality (${context.avgQuality}/5 avg), and costs.`,
          responseType: 'general',
        };
      }
    }
  }
}
