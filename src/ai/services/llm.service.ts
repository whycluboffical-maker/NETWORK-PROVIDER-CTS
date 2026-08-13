import { Injectable } from '@nestjs/common';
import { ChatOllama } from "@langchain/ollama";

@Injectable()
export class LlmService {
  private readonly model: ChatOllama;

  constructor() {
    this.model = new ChatOllama({
      model: "qwen3:8b",
      baseUrl: "http://localhost:11434",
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
