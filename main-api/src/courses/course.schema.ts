import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CourseDocument = Course & Document;

@Schema({ timestamps: true })
export class Course {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  teacherId: Types.ObjectId;

  @Prop({
    type: {
      url: { type: String, default: '' },
      status: { type: String, enum: ['none', 'processing', 'ready'], default: 'none' },
    },
    default: { url: '', status: 'none' },
  })
  coverImage: { url: string; status: string };

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Lesson' }] })
  lessons: Types.ObjectId[];

  @Prop({ default: 0 })
  studentsCount: number;
}

export const CourseSchema = SchemaFactory.createForClass(Course);
