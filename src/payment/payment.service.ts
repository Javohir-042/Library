import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentStatus, UserRole } from '@prisma/client';

@Injectable()
export class PaymentService {
  constructor(private readonly prisma: PrismaService) { }

  async create(dto: CreatePaymentDto) {
    const user = await this.prisma.user.findUnique({
      where:{id:dto.userId}
    })
    if(!user || user.role !== UserRole.USER ) throw new BadRequestException('User not found')
    const membership = await this.prisma.membership.findUnique({where:{id: dto.membershipId}})
    if (!membership) {
      throw new NotFoundException('Membership not found');
    }
    if(Number(membership?.price) != Number(dto.amount)){
      throw new BadRequestException('insufficient funds');
    }
    const payment = await this.prisma.payment.create({
      data: {
        userId: dto.userId,
        membershipId: dto.membershipId,
        method: dto.method,
        amount: dto.amount,
        status: dto.status,
        paidAt:
          dto.status === 'SUCCESS'
            ? new Date()
            : null,
      },
    });
    if(payment){
      const member = await this.prisma.member.create({data:{
        isPaid: true,
        endDate: new Date(membership.durationDays),
        membershipId: membership.id,
        startDate: new Date(),
        status: 'ACTIVE',
        userId:dto.userId,
      }})
    }
    return {message:'member create success'}
  }

  findAll() {
    return this.prisma.payment.findMany({
      
      include: {
        user: true,
        membership: true,
      },
    });
  }

  async findOne(id: number) {
    const payment = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        user: true,
        membership: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async update(id: number, dto: UpdatePaymentDto) {
    await this.findOne(id);

    return this.prisma.payment.update({
      where: { id },
      data: {
        ...dto,
        paidAt:
          dto.status === 'SUCCESS'
            ? new Date()
            : undefined,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.payment.delete({
      where: { id },
    });
  }
}
