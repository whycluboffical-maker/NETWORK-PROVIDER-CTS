import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  mockAnalyticsData,
  mockProviderData,
  mockRecommendationData,
  mockSimulationData,
} from "./mock-data";

export const mockProviderInformationTool = tool(
  async ({ providerId }) => ({
    status: "mock",
    message: "Temporary mock provider response.",
    data: {
      ...mockProviderData,
      providerId,
    },
  }),
  {
    name: "get_provider_information",
    description: "Temporary mock tool for provider information.",
    schema: z.object({
      providerId: z.string().min(1),
    }),
  },
);

export const mockAnalyticsTool = tool(
  async ({ subject, includeDetails }) => ({
    status: "mock",
    message: "Temporary mock analytics response.",
    data: includeDetails ? mockAnalyticsData : { subject, summary: mockAnalyticsData.summary },
  }),
  {
    name: "get_analytics_results",
    description: "Temporary mock tool for analytics and ML results.",
    schema: z.object({
      subject: z.string().min(1),
      includeDetails: z.boolean().optional(),
    }),
  },
);

export const mockRecommendationsTool = tool(
  async ({ context, limit }) => ({
    status: "mock",
    message: "Temporary mock recommendation response.",
    data: {
      ...mockRecommendationData,
      context,
      limit,
    },
  }),
  {
    name: "get_recommendations",
    description: "Temporary mock tool for recommendations.",
    schema: z.object({
      context: z.string().min(1),
      limit: z.number().int().positive().max(10).optional(),
    }),
  },
);

export const mockSimulationTool = tool(
  async ({ scenario, assumptions }) => ({
    status: "mock",
    message: "Temporary mock simulation response.",
    data: {
      ...mockSimulationData,
      scenario,
      assumptions: assumptions ?? mockSimulationData.assumptions,
    },
  }),
  {
    name: "run_simulation",
    description: "Temporary mock tool for simulations.",
    schema: z.object({
      scenario: z.string().min(1),
      assumptions: z.array(z.string()).optional(),
    }),
  },
);

export const mockTools = [
  mockProviderInformationTool,
  mockAnalyticsTool,
  mockRecommendationsTool,
  mockSimulationTool,
];
