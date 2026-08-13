// Temporary mock data used only for tool-calling tests.
// Replace these with Prisma-backed data later.

export const mockProviderData = {
  providerId: "provider-001",
  name: "Example Provider",
  networkStatus: "active",
  region: "North",
};

export const mockAnalyticsData = {
  subject: "claims-volume",
  summary: "Claims volume is trending upward.",
  score: 0.82,
  notes: ["Seasonal uplift detected", "Model confidence moderate"],
};

export const mockRecommendationData = {
  context: "provider-network",
  recommendations: [
    "Review recent network participation changes.",
    "Compare utilization against prior quarter.",
  ],
};

export const mockSimulationData = {
  scenario: "capacity-surge",
  projection: "Demand is expected to increase over the next period.",
  assumptions: ["steady demand", "stable staffing"],
};
