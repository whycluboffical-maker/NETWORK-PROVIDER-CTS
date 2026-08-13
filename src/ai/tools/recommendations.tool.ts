import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const recommendationsTool = tool(
  async ({ context, limit }) => ({
    status: "pending",
    message: "Recommendation generation is pending Prisma integration.",
    context,
    limit,
  }),
  {
    name: "get_recommendations",
    description:
      "Generate or retrieve recommendations for a given context. Actual data access is pending Prisma integration.",
    schema: z.object({
      context: z
        .string()
        .min(1)
        .describe("The context or scenario for the recommendations request."),
      limit: z
        .number()
        .int()
        .positive()
        .max(10)
        .optional()
        .describe("Optional maximum number of recommendations to return."),
    }),
  },
);
