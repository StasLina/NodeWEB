import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from './app.module';
import './setup';
import { Model } from 'mongoose';
import { getModelToken } from '@nestjs/mongoose';
import { User } from '../src/users/user.schema';
import { Course } from '../src/courses/course.schema';
import { Lesson } from '../src/lessons/lesson.schema';

describe('Courses (e2e)', () => {
  let app: INestApplication;
  let teacherToken: string;
  let teacherId: string;
  let studentToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TestAppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const teacherRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Teacher', email: 'teacher@test.com', password: '123456', role: 'teacher' });
    teacherToken = teacherRes.body.access_token;
    teacherId = teacherRes.body.user.id;

    const studentRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Student', email: 'student@test.com', password: '123456', role: 'student' });
    studentToken = studentRes.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /courses', () => {
    it('should return empty list initially', async () => {
      const res = await request(app.getHttpServer()).get('/courses').expect(200);
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /courses', () => {
    it('should create a course as teacher', async () => {
      const res = await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Node.js 101', description: 'Learn Node.js' })
        .expect(201);

      expect(res.body.title).toBe('Node.js 101');
      expect(res.body.teacherId).toBeDefined();
    });

    it('should reject creation by student', async () => {
      await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ title: 'Test Course', description: 'Test' })
        .expect(403);
    });

    it('should reject creation without auth', async () => {
      await request(app.getHttpServer())
        .post('/courses')
        .send({ title: 'Test', description: 'Test' })
        .expect(401);
    });
  });

  describe('GET /courses/:id', () => {
    let courseId: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Test Course', description: 'Desc' });
      courseId = res.body._id;
    });

    it('should return course details', async () => {
      const res = await request(app.getHttpServer())
        .get(`/courses/${courseId}`)
        .expect(200);

      expect(res.body._id).toBe(courseId);
      expect(res.body.title).toBe('Test Course');
    });

    it('should return 404 for non-existent course', async () => {
      await request(app.getHttpServer())
        .get('/courses/000000000000000000000000')
        .expect(404);
    });
  });

  describe('PUT /courses/:id', () => {
    it('should update by owner teacher', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Original', description: 'Original desc' });

      const res = await request(app.getHttpServer())
        .put(`/courses/${createRes.body._id}`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Updated' })
        .expect(200);

      expect(res.body.title).toBe('Updated');
    });

    it('should reject update by another teacher', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Mine', description: 'Only I can edit' });

      const otherRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Other', email: 'other@test.com', password: '123456', role: 'teacher' });
      const otherToken = otherRes.body.access_token;

      await request(app.getHttpServer())
        .put(`/courses/${createRes.body._id}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ title: 'Hacked' })
        .expect(403);
    });
  });

  describe('DELETE /courses/:id', () => {
    it('should delete by owner teacher', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'To Delete', description: 'Will be deleted' });

      await request(app.getHttpServer())
        .delete(`/courses/${createRes.body._id}`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/courses/${createRes.body._id}`)
        .expect(404);
    });
  });

  describe('POST /courses/:id/enroll', () => {
    let courseId: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post('/courses')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Enrollable', description: 'Join me' });
      courseId = res.body._id;
    });

    it('should allow student to enroll', async () => {
      const res = await request(app.getHttpServer())
        .post(`/courses/${courseId}/enroll`)
        .set('Authorization', `Bearer ${studentToken}`)
        .expect(201);

      expect(res.body.studentsCount).toBe(1);
    });

    it('should reject enrollment by teacher', async () => {
      await request(app.getHttpServer())
        .post(`/courses/${courseId}/enroll`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .expect(403);
    });
  });
});
