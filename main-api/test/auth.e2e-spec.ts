import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { TestAppModule } from './app.module';
import './setup';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [TestAppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/register', () => {
    it('should register a student', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Student', email: 'student@test.com', password: '123456', role: 'student' })
        .expect(201);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.role).toBe('student');
    });

    it('should register a teacher', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Teacher', email: 'teacher@test.com', password: '123456', role: 'teacher' })
        .expect(201);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.role).toBe('teacher');
    });

    it('should reject duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'A', email: 'dup@test.com', password: '123456', role: 'student' })
        .expect(201);

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'B', email: 'dup@test.com', password: '123456', role: 'student' })
        .expect(409);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Test', email: 'test@test.com', password: '123456', role: 'student' });
    });

    it('should login with correct credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@test.com', password: '123456' })
        .expect(201);

      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.email).toBe('test@test.com');
    });

    it('should reject wrong password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'test@test.com', password: 'wrong' })
        .expect(401);
    });

    it('should reject non-existent email', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'nobody@test.com', password: '123456' })
        .expect(401);
    });
  });
});
