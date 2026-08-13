import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { LlmService } from "../services/llm.service";
import { mockTools } from "./mock-tools";

const graphState = Annotation.Root({
  question: Annotation<string>,
  toolName: Annotation<string | null>,
  toolInput: Annotation<Record<string, unknown> | null>,
  toolResult: Annotation<Record<string, unknown> | null>,
  finalResponse: Annotation<string>,
});

const llmService = new LlmService();

async function llmReasoningNode(state: typeof graphState.State) {
  const question = state.question;
  console.log("[graph] reasoning", question);

  const prompt = [
    "You are a routing assistant for an AI tool-calling workflow.",
    "If the user's request clearly maps to one of the available tools, respond with a JSON object:",
    '{"tool":"get_provider_information","input":{"providerId":"provider-001"}}',
    "For analytics use:",
    '{"tool":"get_analytics_results","input":{"subject":"claims-volume","includeDetails":true}}',
    "For recommendations use:",
    '{"tool":"get_recommendations","input":{"context":"provider-network","limit":3}}',
    "For simulations use:",
    '{"tool":"run_simulation","input":{"scenario":"capacity-surge","assumptions":["steady demand"]}}',
    "If no tool is needed, respond with:",
    '{"tool":null,"input":null}',
    "Available tools:",
    "get_provider_information, get_analytics_results, get_recommendations, run_simulation",
    `User question: ${question}`,
  ].join("\n");

  const response = await llmService.generate(prompt);

  try {
    const parsed = JSON.parse(response);
    return {
      toolName: parsed.tool ?? null,
      toolInput: parsed.input ?? null,
      finalResponse: response,
    };
  } catch {
    const fallback = response.match(/"tool"\s*:\s*"([^"]+)"/);
    return {
      toolName: fallback?.[1] ?? null,
      toolInput: null,
      finalResponse: response,
    };
  }
}

async function toolExecutionNode(state: typeof graphState.State) {
  const toolName = state.toolName;
  console.log("[graph] tool", toolName);
  const toolInput = state.toolInput ?? {};

  if (!toolName) {
    return {
      toolResult: null,
      finalResponse: "No tool required.",
    };
  }

  const tool = mockTools.find((candidate) => candidate.name === toolName);

  if (!tool) {
    return {
      toolResult: { status: "error", message: `Unsupported tool: ${toolName}` },
      finalResponse: `Unsupported tool: ${toolName}`,
    };
  }

  const toolResult = await (tool.invoke as any)(toolInput);
  return {
    toolResult: typeof toolResult === "string" ? { value: toolResult } : toolResult,
  };
}

async function finalResponseNode(state: typeof graphState.State) {
  const question = state.question;
  console.log("[graph] final", question);
  const toolResult = state.toolResult;

  const prompt = [
    "You are an assistant returning a final answer to the user.",
    "Use the tool result when relevant.",
    "Do not invent data.",
    `User question: ${question}`,
    `Tool result: ${JSON.stringify(toolResult ?? { status: "none" })}`,
  ].join("\n");

  const response = await llmService.generate(prompt);
  return { finalResponse: response };
}

function shouldRunTool(state: typeof graphState.State) {
  return state.toolName ? "tool" : "final";
}

export function createAiGraph() {
  const workflow = new StateGraph(graphState);

  workflow.addNode("reasoning", llmReasoningNode);
  workflow.addNode("tool", toolExecutionNode);
  workflow.addNode("final", finalResponseNode);
  // @ts-expect-error - StateGraph typing doesn't recognize added node names
  workflow.addEdge(START, "reasoning");
  // @ts-expect-error - StateGraph typing doesn't recognize added node names
  workflow.addConditionalEdges("reasoning", shouldRunTool, {
    tool: "tool",
    final: "final",
  });
  // @ts-expect-error - StateGraph typing doesn't recognize added node names
  workflow.addEdge("tool", "final");
  // @ts-expect-error - StateGraph typing doesn't recognize END with added nodes
  workflow.addEdge("final", END);

  return workflow.compile();
}
