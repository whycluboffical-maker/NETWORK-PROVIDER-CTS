AI module. `ai.controller.ts` handles `/ai/chat`: keyword-based intent
detection routes each question to a handler that queries PostgreSQL directly
(via `pg`) and either returns structured data or feeds the real query
results into `LlmService` (Ollama + qwen3:8b) for a grounded narrative
answer.

An earlier LangGraph/LangChain tool-calling scaffold (`graph/`, `tools/`)
was removed — it was never wired into `AiController` and its tools were
placeholder stubs (`"status": "mock"` / `"status": "pending"`). If
tool-calling orchestration is needed later, build it against real
Postgres-backed tools from the start rather than mock data.
