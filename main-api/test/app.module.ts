import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CacheModule } from '@nestjs/cache-manager';
import { AuthModule } from '../src/auth/auth.module';
import { UsersModule } from '../src/users/users.module';
import { CoursesModule } from '../src/courses/courses.module';
import { LessonsModule } from '../src/lessons/lessons.module';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/eduplatform',
      }),
    }),
    CacheModule.register({ isGlobal: true, store: 'memory' }),
    AuthModule,
    UsersModule,
    CoursesModule,
    LessonsModule,
  ],
})
export class TestAppModule {}
