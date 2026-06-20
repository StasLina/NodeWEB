import { Injectable, Inject } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { extname } from 'path';
import { writeFileSync } from 'fs';
import { v4 as uuid } from 'uuid';
import { Image, ImageDocument } from './image.schema';

@Injectable()
export class UploadService {
  constructor(
    @Inject('KAFKA_SERVICE') private kafkaClient: ClientKafka,
    @InjectModel(Image.name) private imageModel: Model<ImageDocument>,
  ) {}

  async onModuleInit() {
    await this.kafkaClient.connect();
  }

  async uploadCourseCover(file: Express.Multer.File): Promise<any> {
    return this.processUpload(file, 'course-cover');
  }

  async uploadLessonImage(file: Express.Multer.File): Promise<any> {
    return this.processUpload(file, 'lesson-image');
  }

  private async processUpload(file: Express.Multer.File, type: string): Promise<any> {
    const filename = `${uuid()}${extname(file.originalname)}`;
    const originalPath = `uploads/original/${filename}`;

    writeFileSync(originalPath, file.buffer);

    const imageRecord = await this.imageModel.create({
      filename,
      originalName: file.originalname,
      status: 'processing',
      type,
      path: originalPath,
    });

    await this.kafkaClient.emit('image.uploaded', {
      key: filename,
      value: JSON.stringify({
        filename,
        originalName: file.originalname,
        status: 'processing',
        type,
        path: originalPath,
        imageId: imageRecord._id.toString(),
      }),
    });

    return { filename, status: 'processing', message: 'Image uploaded, processing started' };
  }
}
