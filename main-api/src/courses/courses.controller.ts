import {
  Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';
import { CoursesService } from './courses.service';

@Controller('courses')
export class CoursesController {
  constructor(private coursesService: CoursesService) {}

  @Get()
  async findAll() {
    return this.coursesService.findAll();
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.coursesService.findById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('teacher')
  async create(@Body() data: any, @Req() req: any) {
    return this.coursesService.create(data, req.user.id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('teacher')
  async update(@Param('id') id: string, @Body() data: any, @Req() req: any) {
    return this.coursesService.update(id, data, req.user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('teacher')
  async delete(@Param('id') id: string, @Req() req: any) {
    await this.coursesService.delete(id, req.user.id);
    return { message: 'Course deleted' };
  }

  @Post(':id/enroll')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('student')
  async enroll(@Param('id') id: string, @Req() req: any) {
    return this.coursesService.enroll(id, req.user.id);
  }
}
