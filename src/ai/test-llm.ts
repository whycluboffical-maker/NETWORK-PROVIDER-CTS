import { LlmService } from "./services/llm.service";

async function main() {
  const llmService = new LlmService();
  const prompt = "Reply with exactly: AI MODULE READY";
  const response = await llmService.generate(prompt);

  console.log("Prompt:", prompt);
  console.log("Response:", response);
}

main().catch((error) => {
  console.error("LLM test failed:", error);
  process.exit(1);
});
