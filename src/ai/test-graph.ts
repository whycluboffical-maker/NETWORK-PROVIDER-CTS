import { createAiGraph } from "./graph/graph";

async function main() {
  const app = createAiGraph();
  const result = await app.invoke({
    question: "Please get provider information for provider-001.",
  });

  console.log("Graph result:");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error("Graph test failed:", error);
});
