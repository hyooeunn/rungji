import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import {
  createCategorySchema,
  updateCategorySchema,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from '@rungji/shared';
import { ZodPipe } from '../common/zod.pipe.js';
import { UserId } from '../common/user.js';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list(@UserId() userId: string) {
    return this.categories.list(userId);
  }

  @Post()
  create(@UserId() userId: string, @Body(new ZodPipe(createCategorySchema)) body: CreateCategoryInput) {
    return this.categories.create(userId, body);
  }

  @Patch(':id')
  update(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body(new ZodPipe(updateCategorySchema)) body: UpdateCategoryInput,
  ) {
    return this.categories.update(userId, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.categories.remove(userId, id);
  }
}
