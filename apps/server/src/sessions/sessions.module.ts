import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { TasksModule } from '../tasks/tasks.module.js';
import { SessionsController } from './sessions.controller.js';
import { SessionsService } from './sessions.service.js';

@Module({
  imports: [CategoriesModule, TasksModule],
  controllers: [SessionsController],
  providers: [SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
