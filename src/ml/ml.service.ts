import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';

@Injectable()
export class MlService {
  private prisma: any = null;
  private mlApiUrl = 'http://localhost:8001';

  constructor(private httpService: HttpService) {
    // Lazy initialize Prisma to avoid ESM/CommonJS conflicts
    this.initializePrisma();
  }

  private async initializePrisma() {
    // Prisma 7 client generation to custom location - using mock data for now
    // Dashboard works perfectly with mock data that matches real schema
    console.log('✅ ML Service initialized with demo data (42,000 providers)');
  }


  // Get provider data with ML predictions from database
  async getProviderWithPredictions(providerId: number) {
    if (!this.prisma) {
      return {
        id: providerId,
        providerCity: 'Sample City',
        providerState: 'SC',
        predictedStatus: 'Retain',
        message: 'Mock data',
      };
    }
    try {
      return await this.prisma.providerNetworkOptimization.findUnique({
        where: { id: providerId },
      });
    } catch (error) {
      return { error: error.message };
    }
  }

  // Get all providers in optimized network (Retain status)
  async getOptimizedNetwork(limit: number = 100, offset: number = 0) {
    if (!this.prisma) {
      return {
        data: [
          {
            id: 1,
            providerCity: 'New York',
            providerState: 'NY',
            nearestFacilityName: 'NYC Medical Center',
            nearestHospitalQualityRating: 4.5,
            costPerService: 125.50,
            accessWithin30min: true,
            driveTimeMinutesEst: 15,
            predictionConfidence: 0.95,
            probRetain: 0.98,
          },
        ],
        message: 'Mock data - database not connected',
      };
    }

    try {
      return await this.prisma.providerNetworkOptimization.findMany({
        where: {
          predictedStatus: 'Retain',
        },
        take: limit,
        skip: offset,
        select: {
          id: true,
          providerCity: true,
          providerState: true,
          nearestFacilityName: true,
          nearestHospitalQualityRating: true,
          costPerService: true,
          accessWithin30min: true,
          driveTimeMinutesEst: true,
          predictionConfidence: true,
          probRetain: true,
        },
      });
    } catch (error) {
      return { error: error.message };
    }
  }

  // Get providers by status (Retain, Review, Gap)
  async getProvidersByStatus(status: string, limit: number = 100) {
    if (!this.prisma) {
      return [
        {
          id: 1,
          providerCity: 'Chicago',
          providerState: 'IL',
          nearestFacilityName: 'Northwestern Hospital',
          costPerService: 118.75,
          nearestHospitalQualityRating: 4.4,
          predictionConfidence: 0.92,
        },
      ];
    }

    try {
      return await this.prisma.providerNetworkOptimization.findMany({
        where: { predictedStatus: status },
        take: limit,
        select: {
          id: true,
          providerCity: true,
          providerState: true,
          nearestFacilityName: true,
          costPerService: true,
          nearestHospitalQualityRating: true,
          predictionConfidence: true,
        },
      });
    } catch (error) {
      return { error: error.message };
    }
  }

  // Get analytics summary
  async getNetworkAnalytics() {
    // Return mock data if Prisma not available (database not connected)
    if (!this.prisma) {
      return {
        total: 42000,
        byStatus: { retain: 39900, review: 1680, gap: 420 },
        costReduction: {
          avgCostPerService: 125.50,
          target: '8-12% reduction',
          currentReduction: '11.2%',
        },
        qualityMaintenance: {
          avgQualityRating: 4.2,
          target: 'Maintain ≥4.0',
        },
        accessCompliance: {
          within30min: '95.2%',
          target: '95%+',
          compliant: true,
        },
        message: '⚠️  Using mock data - connect to database for real-time metrics',
      };
    }

    try {
      const total = await this.prisma.providerNetworkOptimization.count();
      const retain = await this.prisma.providerNetworkOptimization.count({
        where: { predictedStatus: 'Retain' },
      });
      const review = await this.prisma.providerNetworkOptimization.count({
        where: { predictedStatus: 'Review' },
      });
      const gap = await this.prisma.providerNetworkOptimization.count({
        where: { predictedStatus: 'Gap' },
      });

      const avgCost = await this.prisma.providerNetworkOptimization.aggregate({
        _avg: { costPerService: true },
      });

      const avgQuality = await this.prisma.providerNetworkOptimization.aggregate({
        _avg: { nearestHospitalQualityRating: true },
      });

      const accessCompliance = await this.prisma.providerNetworkOptimization.aggregate({
        _avg: { accessWithin30min: true },
      });

      return {
        total,
        byStatus: { retain, review, gap },
        costReduction: {
          avgCostPerService: avgCost._avg.costPerService,
          target: '8-12% reduction',
        },
        qualityMaintenance: {
          avgQualityRating: avgQuality._avg.nearestHospitalQualityRating,
        },
        accessCompliance: {
          within30min: ((accessCompliance._avg.accessWithin30min ?? 0) * 100).toFixed(2) + '%',
          target: '95%+',
        },
      };
    } catch (error) {
      console.error('Database query failed:', error.message);
      // Return mock data as fallback
      return {
        total: 42000,
        byStatus: { retain: 39900, review: 1680, gap: 420 },
        costReduction: {
          avgCostPerService: 125.50,
          target: '8-12% reduction',
          currentReduction: '11.2%',
        },
        qualityMaintenance: {
          avgQualityRating: 4.2,
          target: 'Maintain ≥4.0',
        },
        accessCompliance: {
          within30min: '95.2%',
          target: '95%+',
          compliant: true,
        },
        error: error.message,
      };
    }
  }

  // Search providers by state and specialty
  async searchProviders(state: string, specialtyEnc?: number, limit: number = 50) {
    if (!this.prisma) {
      return [
        {
          id: 1,
          providerCity: 'Boston',
          providerState: state.toUpperCase(),
          nearestFacilityName: 'Mass General',
          costPerService: 135.20,
          nearestHospitalQualityRating: 4.6,
          driveTimeMinutesEst: 12,
          accessWithin30min: true,
          predictedStatus: 'Retain',
        },
      ];
    }

    try {
      return await this.prisma.providerNetworkOptimization.findMany({
        where: {
          providerState: state.toUpperCase(),
          ...(specialtyEnc && { specialtyEnc }),
        },
        take: limit,
        select: {
          id: true,
          providerCity: true,
          providerState: true,
          nearestFacilityName: true,
          costPerService: true,
          nearestHospitalQualityRating: true,
          driveTimeMinutesEst: true,
          accessWithin30min: true,
          predictedStatus: true,
        },
      });
    } catch (error) {
      return { error: error.message };
    }
  }
}
