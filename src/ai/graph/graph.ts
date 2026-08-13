import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { LlmService } from '../services/llm.service';
import { allTools } from '../tools';

const graphState = Annotation.Root({
  question: Annotation<string>,
  toolName: Annotation<string | null>,
  toolInput: Annotation<Record<string, unknown> | null>,
  toolResult: Annotation<Record<string, unknown> | null>,
  finalResponse: Annotation<string>,
});

const llmService = new LlmService();

function toolArgNames(t: (typeof allTools)[number]): string[] {
  return Object.keys((t.schema as any)?.shape ?? {});
}

const toolCatalog = allTools
  .map((t) => {
    const argNames = toolArgNames(t);
    const argsDesc = argNames.length ? ` Arguments (use these exact key names): {${argNames.join(', ')}}` : ' No arguments needed.';
    return `- ${t.name}: ${t.description}${argsDesc}`;
  })
  .join('\n');

function tryParseToolSelection(raw: string): { tool: string | null; input: Record<string, unknown> | null } {
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  const candidate = jsonMatch ? jsonMatch[0] : raw;
  try {
    const parsed = JSON.parse(candidate);
    return { tool: parsed.tool ?? null, input: parsed.input ?? {} };
  } catch {
    const toolMatch = raw.match(/"tool"\s*:\s*"([^"]+)"/);
    return { tool: toolMatch?.[1] ?? null, input: {} };
  }
}

async function routingNode(state: typeof graphState.State) {
  const prompt = [
    'You are a routing assistant for a provider network analytics chatbot.',
    'Available tools (call one if it can answer the question, using REAL data — never invent numbers yourself):',
    toolCatalog,
    '',
    'Respond with ONLY a JSON object, no other text:',
    '{"tool": "<tool_name>", "input": {<tool arguments as an object, or {} if none needed>}}',
    'If no tool applies, respond with:',
    '{"tool": null, "input": null}',
    '',
    `User question: ${state.question}`,
  ].join('\n');

  const response = await llmService.generate(prompt);
  const { tool, input } = tryParseToolSelection(response);
  return { toolName: tool, toolInput: input };
}

async function toolExecutionNode(state: typeof graphState.State) {
  const toolName = state.toolName;
  if (!toolName) {
    return { toolResult: null };
  }

  const tool = allTools.find((t) => t.name === toolName);
  if (!tool) {
    return { toolResult: { error: `Unknown tool: ${toolName}` } };
  }

  const rawInput = state.toolInput ?? {};

  try {
    const raw = await (tool.invoke as any)(rawInput);
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return { toolResult: parsed };
  } catch (firstError: any) {
    // Small local models sometimes use different argument names than the
    // schema (e.g. state1/state2 instead of stateA/stateB) despite the
    // prompt listing the exact keys. Retry once by positionally remapping
    // the given values onto the tool's expected argument names in order —
    // this recovers the common case without needing per-tool special-casing.
    try {
      const expectedKeys = toolArgNames(tool);
      const providedValues = Object.values(rawInput);
      if (expectedKeys.length > 0 && providedValues.length === expectedKeys.length) {
        const remapped = Object.fromEntries(expectedKeys.map((key, i) => [key, providedValues[i]]));
        const raw = await (tool.invoke as any)(remapped);
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return { toolResult: parsed };
      }
    } catch {
      // fall through to the error below
    }
    return { toolResult: { error: `Tool execution failed: ${firstError.message}` } };
  }
}

async function finalResponseNode(state: typeof graphState.State) {
  if (!state.toolResult) {
    const prompt = [
      'You are a healthcare provider network assistant. No specific data tool matched this question.',
      'Answer briefly and generally (2-3 sentences), and suggest the user ask about network overview, access gaps, provider review, cost, or state comparisons for a data-backed answer.',
      `Question: ${state.question}`,
    ].join('\n');
    const response = await llmService.generate(prompt);
    return { finalResponse: response };
  }

  const prompt = [
    'You are a provider network analytics assistant. Answer the question using ONLY the real data below.',
    'Do not invent any numbers not present in this data.',
    `Question: ${state.question}`,
    `Real data: ${JSON.stringify(state.toolResult)}`,
    'Answer in 2-4 concise sentences, citing the specific numbers.',
  ].join('\n');

  const response = await llmService.generate(prompt);
  return { finalResponse: response };
}

function shouldRunTool(state: typeof graphState.State) {
  return state.toolName ? 'tool' : 'final';
}

export function createAiGraph() {
  const workflow = new StateGraph(graphState);

  workflow.addNode('routing', routingNode);
  workflow.addNode('tool', toolExecutionNode);
  workflow.addNode('final', finalResponseNode);
  // @ts-expect-error - StateGraph typing doesn't recognize added node names
  workflow.addEdge(START, 'routing');
  // @ts-expect-error - StateGraph typing doesn't recognize added node names
  workflow.addConditionalEdges('routing', shouldRunTool, { tool: 'tool', final: 'final' });
  // @ts-expect-error - StateGraph typing doesn't recognize added node names
  workflow.addEdge('tool', 'final');
  // @ts-expect-error - StateGraph typing doesn't recognize END with added nodes
  workflow.addEdge('final', END);

  return workflow.compile();
}
