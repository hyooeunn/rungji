import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { SessionsModule } from '../sessions/sessions.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { GrokService } from './grok.service.js';

@Module({
  imports: [CategoriesModule, TasksModule, SessionsModule],
  controllers: [AiController],
  providers: [GrokService, AiService],
})
export class AiModule {}
