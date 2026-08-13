import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { PrismaClient } from './generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function loadOptimizedNetwork() {
  console.log('📥 Loading optimized provider network...');

  const csvPath = '/Users/andrew/network/data/optimized-networks/optimized_provider_network.csv';
  const fileContent = fs.readFileSync(csvPath, 'utf-8');

  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
  });

  console.log(`✅ Parsed ${records.length} optimized providers`);

  // These are already in the database, just for reference
  // In production, you'd update their status to "Optimized"

  console.log(`🎉 Optimized network data reference loaded!`);
  console.log(`Total providers in optimized network: ${records.length}`);

  // Summary by state
  const byState = {};
  records.forEach((r) => {
    const state = r.state || 'Unknown';
    byState[state] = (byState[state] || 0) + 1;
  });

  console.log(`📊 Breakdown by state:`, byState);

  await prisma.$disconnect();
}

loadOptimizedNetwork().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
