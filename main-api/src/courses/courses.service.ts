import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Cache } from 'cache-manager';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Course, CourseDocument } from './course.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class CoursesService {
  constructor(
    @InjectModel(Course.name) private courseModel: Model<CourseDocument>,
    private usersService: UsersService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async findAll(): Promise<CourseDocument[]> {
    const cacheKey = 'courses:all';
    const cached = await this.cacheManager.get<CourseDocument[]>(cacheKey);
    if (cached) {
      return cached;
    }
    const courses = await this.courseModel.find().populate('teacherId', 'name email').exec();
    await this.cacheManager.set(cacheKey, courses, 300);
    return courses;
  }

  async findById(id: string): Promise<CourseDocument> {
    const cacheKey = `courses:${id}`;
    const cached = await this.cacheManager.get<CourseDocument>(cacheKey);
    if (cached) {
      return cached;
    }
    const course = await this.courseModel.findById(id).populate('teacherId', 'name email').populate('lessons').exec();
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    await this.cacheManager.set(cacheKey, course, 300);
    return course;
  }

  async create(data: Partial<Course>, teacherId: string): Promise<CourseDocument> {
    const course = new this.courseModel({ ...data, teacherId });
    const saved = await course.save();
    await this.invalidateCache();
    return saved;
  }

  async update(id: string, data: Partial<Course>, userId: string): Promise<CourseDocument> {
    const course = await this.courseModel.findById(id);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    if (course.teacherId.toString() !== userId) {
      throw new ForbiddenException('Only the owner teacher can update this course');
    }
    Object.assign(course, data);
    const saved = await course.save();
    await this.invalidateCache(id);
    return saved;
  }

  async delete(id: string, userId: string): Promise<void> {
    const course = await this.courseModel.findById(id);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    if (course.teacherId.toString() !== userId) {
      throw new ForbiddenException('Only the owner teacher can delete this course');
    }
    await this.courseModel.findByIdAndDelete(id).exec();
    await this.invalidateCache(id);
  }

  async enroll(id: string, userId: string): Promise<CourseDocument> {
    const course = await this.courseModel.findById(id);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    await this.usersService.addEnrolledCourse(userId, id);
    course.studentsCount += 1;
    const saved = await course.save();
    await this.invalidateCache(id);
    return saved;
  }

  async addLesson(courseId: string, lessonId: string): Promise<void> {
    await this.courseModel.findByIdAndUpdate(courseId, { $push: { lessons: lessonId } }).exec();
  }

  async removeLesson(courseId: string, lessonId: string): Promise<void> {
    await this.courseModel.findByIdAndUpdate(courseId, { $pull: { lessons: lessonId } }).exec();
  }

  private async invalidateCache(courseId?: string) {
    await this.cacheManager.del('courses:all');
    if (courseId) {
      await this.cacheManager.del(`courses:${courseId}`);
    }
  }
}
