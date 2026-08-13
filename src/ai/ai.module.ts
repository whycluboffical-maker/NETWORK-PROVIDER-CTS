import { Module } from '@nestjs/common';
import { LlmService } from './services/llm.service';
import { AiController } from './ai.controller';

@Module({
  controllers: [AiController],
  providers: [LlmService],
  exports: [LlmService],
})
export class AiModule {}
