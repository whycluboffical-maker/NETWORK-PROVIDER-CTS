import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const providerInformationTool = tool(
  async ({ providerId }) => ({
    status: "pending",
    message: "Provider information lookup is pending Prisma integration.",
    providerId,
  }),
  {
    name: "get_provider_information",
    description:
      "Retrieve provider information for a specified provider identifier. Actual data access is pending Prisma integration.",
    schema: z.object({
      providerId: z
        .string()
        .min(1)
        .describe("The provider identifier to look up."),
    }),
  },
);
