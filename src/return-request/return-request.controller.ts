import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query } from '@nestjs/common';
import { ReturnRequestService } from './return-request.service';
import { CreateReturnRequestDto } from './dto/create-return-request.dto';
import { UpdateReturnRequestDto } from './dto/update-return-request.dto';
import { PhoneReturnRequeestDto } from './dto/phone-return-request.dto';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('return-request')
export class ReturnRequestController {
  constructor(private readonly returnRequestService: ReturnRequestService) {}

  @Post("phone")
  findByPhone(@Body() dto: PhoneReturnRequeestDto){
    return this.returnRequestService.findByPhone(dto)
  }

  // 1️⃣ Client creates return request
  @Post()
  create(@Body() dto: CreateReturnRequestDto) {
    return this.returnRequestService.create(dto);
  }

  // 2️⃣ Staff accepts return request
  @Post(':id/accept')
  accept(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReturnRequestDto,
  ) {
    return this.returnRequestService.accept(id, dto);
  }

  // 3️⃣ Staff rejects return request
  @Post(':id/reject')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReturnRequestDto,
  ) {
    return this.returnRequestService.reject(id, dto);
  }

  
}
// pri najatiy otpravlyayu s front url na back