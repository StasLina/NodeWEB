import {
  Controller, Post, Get, UseInterceptors, UploadedFile, Param, Res, UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { createReadStream, existsSync } from 'fs';
import { join } from 'path';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
  constructor(private uploadService: UploadService) {}

  @Post('course-cover')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadCourseCover(@UploadedFile() file: Express.Multer.File) {
    return this.uploadService.uploadCourseCover(file);
  }

  @Post('lesson-image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadLessonImage(@UploadedFile() file: Express.Multer.File) {
    return this.uploadService.uploadLessonImage(file);
  }
}

@Controller('uploads')
export class UploadsController {
  @Get(':filename')
  async getFile(@Param('filename') filename: string, @Res() res: Response) {
    const paths = [
      join(process.cwd(), 'uploads', 'processed', filename),
      join(process.cwd(), 'uploads', 'original', filename),
    ];

    for (const filePath of paths) {
      if (existsSync(filePath)) {
        return createReadStream(filePath).pipe(res);
      }
    }

    res.status(404).json({ message: 'File not found' });
  }
}
