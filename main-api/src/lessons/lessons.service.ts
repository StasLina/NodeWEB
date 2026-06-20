import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lesson, LessonDocument } from './lesson.schema';
import { CoursesService } from '../courses/courses.service';

@Injectable()
export class LessonsService {
  constructor(
    @InjectModel(Lesson.name) private lessonModel: Model<LessonDocument>,
    private coursesService: CoursesService,
  ) {}

  async findByCourse(courseId: string): Promise<LessonDocument[]> {
    return this.lessonModel.find({ courseId }).sort({ order: 1 }).exec();
  }

  async create(courseId: string, data: Partial<Lesson>, userId: string): Promise<LessonDocument> {
    const course = await this.coursesService.findById(courseId);
    const ownerId = typeof course.teacherId === 'object' && course.teacherId._id
      ? course.teacherId._id.toString()
      : course.teacherId.toString();
    if (ownerId !== userId) {
      throw new ForbiddenException('Only the course owner can add lessons');
    }
    const lesson = new this.lessonModel({ ...data, courseId });
    const saved = await lesson.save();
    await this.coursesService.addLesson(courseId, saved._id.toString());
    return saved;
  }

  async update(id: string, data: Partial<Lesson>): Promise<LessonDocument> {
    const lesson = await this.lessonModel.findByIdAndUpdate(id, data, { new: true }).exec();
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    return lesson;
  }

  async delete(id: string): Promise<void> {
    const lesson = await this.lessonModel.findById(id);
    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }
    await this.coursesService.removeLesson(lesson.courseId.toString(), id);
    await this.lessonModel.findByIdAndDelete(id).exec();
  }
}
