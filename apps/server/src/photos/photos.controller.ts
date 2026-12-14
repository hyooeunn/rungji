import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { extname } from 'node:path';
import { diskStorage } from 'multer';
import { parseDateParam } from '../common/date-query.js';
import { UserId } from '../common/user.js';
import { PhotosService } from './photos.service.js';
import { UPLOAD_DIR } from './upload-dir.js';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

@Controller('photos')
export class PhotosController {
  constructor(private readonly photos: PhotosService) {}

  @Get()
  list(@UserId() userId: string, @Query('date') date: string) {
    return this.photos.listByDate(userId, parseDateParam(date));
  }

  /** multipart/form-data: file, date, taskId?, sessionId? */
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) =>
        IMAGE_TYPES.includes(file.mimetype)
          ? cb(null, true)
          : cb(new BadRequestException('사진 파일(jpg, png, webp, heic)만 올릴 수 있어요'), false),
    }),
  )
  async upload(
    @UserId() userId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: { date?: string; taskId?: string; sessionId?: string },
  ) {
    if (!file) throw new BadRequestException('사진을 골라 주세요');
    try {
      return await this.photos.create(userId, {
        date: parseDateParam(body.date),
        fileName: file.filename,
        taskId: body.taskId || null,
        sessionId: body.sessionId || null,
      });
    } catch (e) {
      await unlink(file.path).catch(() => undefined);
      throw e;
    }
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@UserId() userId: string, @Param('id') id: string) {
    return this.photos.remove(userId, id);
  }
}
