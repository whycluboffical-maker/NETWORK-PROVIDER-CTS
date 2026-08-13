import { api } from './apiClient';

export async function getHistory(months = 12) {
  try {
    return await api.get(`/analytics/history?months=${months}`);
  } catch (error) {
    console.error('Failed to fetch analytics history:', error);
    return getMockHistory();
  }
}

function getMockHistory() {
  const today = new Date();
  const history = [];

  for (let i = 11; i >= 0; i--) {
    const date = new Date(today);
    date.setMonth(date.getMonth() - i);
    const dateStr = date.toISOString().split('T')[0];

    history.push({
      date: dateStr,
      totalProviders: 210000 - (i * 500),
      accessCompliance: 97 + (i * 0.1),
      qualityRating: 3.2 + (i * 0.02),
      networkCost: 15 + (i * 0.1),
      networkGaps: 2500 - (i * 50),
      activeProviders: 199500,
    });
  }

  return {
    current: {
      date: today.toISOString().split('T')[0],
      totalProviders: 210000,
      accessCompliance: 98.2,
      qualityRating: 3.4,
      networkCost: 15.5,
      networkGaps: 2138,
      activeProviders: 199500,
    },
    history,
    months: 12,
    status: 'mock',
  };
}
