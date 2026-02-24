import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class MemberService {
  constructor(private readonly prisma: PrismaService) { }

  // create(dto: CreateMemberDto) {
  //   return this.prisma.member.create({
  //     data: {
  //       userId: dto.userId,
  //       membershipId: dto.membershipId,
  //       startDate: new Date(dto.startDate),
  //       endDate: new Date(dto.endDate),
  //       status: dto.status,
  //       isPaid: dto.isPaid ?? false
  //     },
  //   });
  // }

  findAll() {
    return this.prisma.member.findMany({
      include: {
        user: true,
        membership: true,
        memberState: true,
      },
    });
  }

  async findOne(id: number) {
    const member = await this.prisma.member.findUnique({
      where: { id },
      include: {
        user: true,
        membership: true,
        memberState: true,
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    return member;
  }

  async update(id: number, dto: UpdateMemberDto) {
    await this.findOne(id);

    return this.prisma.member.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.startDate && { startDate: new Date(dto.startDate) }),
        ...(dto.endDate && { endDate: new Date(dto.endDate) }),
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.member.delete({
      where: { id },
    });
  }
}
