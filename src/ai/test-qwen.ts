import { ChatOllama } from "@langchain/ollama";

async function main() {
  const model = new ChatOllama({
    model: "qwen3:8b",
    baseUrl: "http://localhost:11434",
    temperature: 0,
  });

  console.log("Connecting to Qwen...");

  const response = await model.invoke("Say exactly: QWEN CONNECTION SUCCESS");

  console.log("Raw response:");
  console.log(response);

  console.log("Content:");
  console.log(response.content);
}

main().catch((error) => {
  console.error("Qwen test failed:");
  console.error(error);
  throw error;
});