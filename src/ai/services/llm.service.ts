import { Injectable } from '@nestjs/common';
import { ChatOllama } from "@langchain/ollama";

@Injectable()
export class LlmService {
  private readonly model: ChatOllama;

  constructor() {
    // Ollama runs alongside the app locally, but in a deployed environment it
    // lives on a separate (GPU) host, so both the URL and model are configurable.
    this.model = new ChatOllama({
      model: process.env.OLLAMA_MODEL || 'qwen3:8b',
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      temperature: 0,
    });
  }

  async generate(prompt: string): Promise<string> {
    const response = await this.model.invoke(prompt);
    return typeof response.content === "string"
      ? response.content
      : JSON.stringify(response.content);
  }
}
