import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ImageDocument = Image & Document;

@Schema({ timestamps: true })
export class Image {
  @Prop({ required: true })
  filename: string;

  @Prop({ required: true })
  originalName: string;

  @Prop({ required: true, enum: ['processing', 'ready'], default: 'processing' })
  status: string;

  @Prop({ required: true, enum: ['course-cover', 'lesson-image'] })
  type: string;

  @Prop()
  path: string;

  @Prop()
  processedPath: string;
}

export const ImageSchema = SchemaFactory.createForClass(Image);
