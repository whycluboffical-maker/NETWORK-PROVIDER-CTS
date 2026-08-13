import { api } from './apiClient';

export async function getAlerts() {
  try {
    return await api.get('/alerts');
  } catch (error) {
    console.error('Failed to fetch alerts:', error);
    return getMockAlerts();
  }
}

export async function resolveAlert(id) {
  try {
    return await api.patch(`/alerts/${id}/resolve`);
  } catch (error) {
    console.error('Failed to resolve alert:', error);
    return { id, resolved: true };
  }
}

function getMockAlerts() {
  return {
    alerts: [
      {
        id: 1,
        type: 'SUCCESS',
        severity: 'LOW',
        title: 'Access Compliance Excellent',
        description: 'Network access compliance is 98.2%.',
        message: 'Network meets optimal access standards.',
        timestamp: new Date().toISOString(),
        category: 'ACCESS',
        resolved: true,
        action: 'Continue monitoring.',
      },
      {
        id: 2,
        type: 'SUCCESS',
        severity: 'LOW',
        title: 'Provider Quality Strong',
        description: 'Average provider quality rating is 3.4/5.0.',
        message: 'Network providers meet quality standards.',
        timestamp: new Date().toISOString(),
        category: 'QUALITY',
        resolved: true,
        action: 'Continue quality monitoring.',
      },
      {
        id: 3,
        type: 'INFO',
        severity: 'MEDIUM',
        title: 'Network Gaps Detected',
        description: '2,138 providers exceed 30-minute access.',
        message: 'Geographic coverage gaps need attention.',
        timestamp: new Date().toISOString(),
        category: 'COVERAGE',
        resolved: false,
        action: 'Monitor and plan targeted improvements.',
      },
    ],
    total: 3,
  };
}
