import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from './app.module';
import './setup';

describe('Lessons (e2e)', () => {
  let app: INestApplication;
  let teacherToken: string;
  let courseId: string;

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

    const courseRes = await request(app.getHttpServer())
      .post('/courses')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ title: 'Test Course', description: 'Test' });
    courseId = courseRes.body._id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /courses/:courseId/lessons', () => {
    it('should return empty list initially', async () => {
      const res = await request(app.getHttpServer())
        .get(`/courses/${courseId}/lessons`)
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it('should return lessons after creation', async () => {
      await request(app.getHttpServer())
        .post(`/courses/${courseId}/lessons`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Lesson 1', content: 'Content', order: 1 })
        .expect(201);

      const res = await request(app.getHttpServer())
        .get(`/courses/${courseId}/lessons`)
        .expect(200);

      expect(res.body.length).toBe(1);
      expect(res.body[0].title).toBe('Lesson 1');
    });
  });

  describe('POST /courses/:courseId/lessons', () => {
    it('should create a lesson as course owner', async () => {
      const res = await request(app.getHttpServer())
        .post(`/courses/${courseId}/lessons`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Introduction', content: 'Lesson content', order: 1 })
        .expect(201);

      expect(res.body.title).toBe('Introduction');
      expect(res.body.order).toBe(1);
    });

    it('should reject creation by non-owner teacher', async () => {
      const otherRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Other', email: 'other@test.com', password: '123456', role: 'teacher' });
      const otherToken = otherRes.body.access_token;

      await request(app.getHttpServer())
        .post(`/courses/${courseId}/lessons`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ title: 'Hacked Lesson', content: 'No', order: 1 })
        .expect(403);
    });

    it('should reject creation without auth', async () => {
      await request(app.getHttpServer())
        .post(`/courses/${courseId}/lessons`)
        .send({ title: 'No Auth', content: 'No', order: 1 })
        .expect(401);
    });
  });

  describe('PUT /lessons/:id', () => {
    let lessonId: string;

    beforeEach(async () => {
      const res = await request(app.getHttpServer())
        .post(`/courses/${courseId}/lessons`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Original', content: 'Original', order: 1 });
      lessonId = res.body._id;
    });

    it('should update lesson', async () => {
      const res = await request(app.getHttpServer())
        .put(`/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'Updated Title' })
        .expect(200);

      expect(res.body.title).toBe('Updated Title');
    });
  });

  describe('DELETE /lessons/:id', () => {
    it('should delete lesson', async () => {
      const res = await request(app.getHttpServer())
        .post(`/courses/${courseId}/lessons`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ title: 'To Delete', content: 'Bye', order: 1 });
      const lessonId = res.body._id;

      await request(app.getHttpServer())
        .delete(`/lessons/${lessonId}`)
        .set('Authorization', `Bearer ${teacherToken}`)
        .expect(200);

      const lessonsRes = await request(app.getHttpServer())
        .get(`/courses/${courseId}/lessons`)
        .expect(200);

      expect(lessonsRes.body.find((l: any) => l._id === lessonId)).toBeUndefined();
    });
  });
});
