import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LessonDocument = Lesson & Document;

@Schema({ timestamps: true })
export class Lesson {
  @Prop({ required: true })
  title: string;

  @Prop()
  content: string;

  @Prop({ type: Types.ObjectId, ref: 'Course', required: true })
  courseId: Types.ObjectId;

  @Prop({
    type: [{
      url: { type: String, default: '' },
      status: { type: String, enum: ['processing', 'ready'], default: 'processing' },
    }],
    default: [],
  })
  images: { url: string; status: string }[];

  @Prop({ required: true })
  order: number;
}

export const LessonSchema = SchemaFactory.createForClass(Lesson);
