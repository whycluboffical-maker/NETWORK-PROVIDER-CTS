import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const simulationsTool = tool(
  async ({ scenario, assumptions }) => ({
    status: "pending",
    message: "Simulation execution is pending Prisma integration.",
    scenario,
    assumptions,
  }),
  {
    name: "run_simulation",
    description:
      "Run a simulation for a provided scenario. Actual data access is pending Prisma integration.",
    schema: z.object({
      scenario: z
        .string()
        .min(1)
        .describe("The scenario description for the simulation."),
      assumptions: z
        .array(z.string())
        .optional()
        .describe("Optional assumptions for the simulation."),
    }),
  },
);
