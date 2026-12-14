import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module.js';
import { DbModule } from './db/db.module.js';

@Module({
  imports: [
    DbModule,
    CategoriesModule,
  ],
})
export class AppModule {}
