import { Controller, Get } from '@nestjs/common';
import { Client } from 'pg';

@Controller('network/coverage')
export class CoverageController {
  @Get('map')
  async getCoverageMap() {
    const client = new Client({
      connectionString: process.env.DATABASE_URL || 'postgresql://andrew@localhost:5432/cts_hackathon',
    });

    try {
      await client.connect();

      // Get provider data by state with detailed metrics
      const result = await client.query(`
        SELECT
          "providerState" as state,
          COUNT(*) as provider_count,
          COUNT(CASE WHEN "accessWithin30min" = 1 THEN 1 END) as access_30min_count,
          ROUND(AVG("costPerService")::numeric, 2) as avg_cost,
          ROUND(AVG("nearestHospitalQualityRating")::numeric, 1) as avg_quality
        FROM "ProviderNetworkOptimization"
        WHERE "providerState" IS NOT NULL AND "providerState" != ''
        GROUP BY "providerState"
        ORDER BY provider_count DESC
      `);

      const stateCoords = {
        'CA': [-119.4179, 36.1162], 'NY': [-74.006, 40.7128], 'TX': [-99.9018, 31.9686],
        'FL': [-81.5158, 27.9947], 'PA': [-77.2098, 40.5908], 'IL': [-89.6501, 40.3495],
        'OH': [-82.7649, 40.3888], 'NC': [-79.8064, 35.6301], 'MI': [-84.5361, 43.3266],
        'NJ': [-74.5210, 40.2989], 'VA': [-78.1694, 37.7693], 'WA': [-121.4905, 47.7511],
        'AZ': [-111.4312, 33.7298], 'MA': [-71.8083, 42.2352], 'TN': [-86.6923, 35.7478],
        'MO': [-91.8318, 38.4561], 'MD': [-76.5023, 39.0639], 'WI': [-89.5000, 44.5588],
        'CO': [-105.3111, 38.9072], 'MN': [-94.6859, 45.6945], 'SC': [-80.9066, 34.0007],
        'AL': [-87.2468, 32.8067], 'LA': [-91.9623, 31.1695], 'KY': [-84.6701, 37.8393],
        'OR': [-122.0709, 43.8041], 'OK': [-96.9289, 35.5653], 'CT': [-72.7554, 41.5978],
        'UT': [-111.8910, 39.3210], 'NV': [-116.2023, 38.8026], 'NM': [-106.6348, 34.8405],
        'AR': [-92.3731, 34.9697], 'MS': [-89.6787, 32.7416], 'KS': [-96.7265, 38.5266],
        'NE': [-98.2679, 41.4925], 'ID': [-114.1391, 44.2405], 'HI': [-156.4662, 20.7967],
        'NH': [-71.5724, 43.4516], 'ME': [-69.4455, 45.6945], 'MT': [-109.6333, 47.0527],
        'RI': [-71.5118, 41.6809], 'DE': [-75.5277, 39.1582], 'SD': [-99.4388, 44.5012],
        'ND': [-100.4659, 47.5289], 'AK': [-152.2782, 64.0685], 'VT': [-72.7107, 43.9695],
        'WY': [-107.3025, 43.0760], 'WV': [-82.9006, 38.4912], 'AE': [-80.0, 25.0],
        'AA': [-80.0, 25.0],
      };

      const features = (result.rows || []).map((row) => {
        const coords = stateCoords[row.state] || [-95.7129, 37.0902];
        const totalProviders = parseInt(row.provider_count);
        const accessCount = parseInt(row.access_30min_count);
        const coverage = Math.round((accessCount / totalProviders) * 100);

        return {
          type: 'Feature',
          properties: {
            name: row.state,
            providers: totalProviders,
            coverage,
            avgCost: parseFloat(row.avg_cost),
            avgQuality: parseFloat(row.avg_quality),
          },
          geometry: {
            type: 'Point',
            coordinates: coords,
          },
        };
      });

      console.log(`Coverage map: ${features.length} states loaded (210k providers)`);
      return { type: 'FeatureCollection', features };
    } catch (error) {
      console.error('Coverage error:', error.message);
      return { type: 'FeatureCollection', features: [] };
    } finally {
      await client.end();
    }
  }
}
