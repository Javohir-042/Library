import { Controller, Get, Post, Body, Patch, Param, Delete, Req } from '@nestjs/common';
// import { MemberStatsService } from './member_stats.service';
// import { CreateMemberStatDto } from './dto/create-member_stat.dto';
import { UpdateMemberStatDto } from './dto/update-member_stat.dto';
import { MemberStateService } from './member_stats.service';
import { CreateMemberStateDto } from './dto/create-member_stat.dto';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('member-stats')
export class MemberStatsController {
  constructor(private readonly memberStatsService: MemberStateService) {}

  // @Post()
  // create(@Body() createMemberStateDto: CreateMemberStateDto) {
  //   return this.memberStatsService.create(createMemberStateDto);
  // }

  @Get()
  findAll() {
    return this.memberStatsService.findAll();
  }

  @Get('archive')
  archive(@Req() req: any) {
    return this.memberStatsService.archive(+req.user.id);
  }

  @Get('current')
  current(@Req() req: any) {
    return this.memberStatsService.current(+req.user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.memberStatsService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateMemberStatDto: UpdateMemberStatDto,
  ) {
    return this.memberStatsService.update(+id, updateMemberStatDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.memberStatsService.remove(+id);
  }
}
