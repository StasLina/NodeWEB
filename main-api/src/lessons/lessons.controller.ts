import {
  Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { LessonsService } from './lessons.service';

@Controller()
export class LessonsController {
  constructor(private lessonsService: LessonsService) {}

  @Get('courses/:courseId/lessons')
  async findByCourse(@Param('courseId') courseId: string) {
    return this.lessonsService.findByCourse(courseId);
  }

  @Post('courses/:courseId/lessons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('teacher')
  async create(
    @Param('courseId') courseId: string,
    @Body() data: any,
    @Req() req: any,
  ) {
    return this.lessonsService.create(courseId, data, req.user.id);
  }

  @Put('lessons/:id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id') id: string, @Body() data: any) {
    return this.lessonsService.update(id, data);
  }

  @Delete('lessons/:id')
  @UseGuards(JwtAuthGuard)
  async delete(@Param('id') id: string) {
    await this.lessonsService.delete(id);
    return { message: 'Lesson deleted' };
  }
}
