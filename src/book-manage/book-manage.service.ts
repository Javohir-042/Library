import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  NotImplementedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookManageDto } from './dto/create-book-manage.dto';
import { bookState } from '@prisma/client';

@Injectable()
export class BookManageService {
  constructor(private readonly prisma: PrismaService) { }

  async create(dto: CreateBookManageDto) {

    const member = await this.prisma.member.findUnique({      //jwt converte need
      where: { id: dto.memberId },
      include: { membership: true },
    });

    console.log(dto.memberId)
    if (!member) throw new NotFoundException('Member not found');

    const now = Date.now();

    const membershipEnd = member.endDate?.getTime?.() ?? null;

    if (!membershipEnd) {
      throw new BadRequestException('Member endDate is missing');
    }

    if (now >= membershipEnd) {
      await this.prisma.member.update({
        where: { id: member.id },
        data: { status: "NOTACTIVE" },
      });

      throw new ForbiddenException('Membership timeout');
    }

    if (!member.isPaid) {
      throw new ForbiddenException('Membership is not paid');
    }

    let stateEndDate = new Date();

    //need to change limit to 3 for book 3 for take 
    if (dto.status == bookState.BORROWED) {

      const activeCountBorrowing = await this.prisma.memberState.count({
        where: {
          memberId: member.id,
          status: bookState.BORROWED,
        },
      });
      if (activeCountBorrowing >= member.membership.limitBorrow) {
        throw new BadRequestException('Reached maximum limit of Borrowing');
      }

      // if (dto.status == bookState.BORROWED) {

        stateEndDate.setDate(stateEndDate.getDate() + 20);

        if (membershipEnd <= stateEndDate.getTime()) stateEndDate = new Date(membershipEnd)

      // }
    }
    if (dto.status == bookState.BOOKED) {

      const activeCountBooking = await this.prisma.memberState.count({
        where: {
          memberId: member.id,
          status: bookState.BOOKED,
        },
      });
      if (activeCountBooking >= member.membership.limitBook) {
        throw new BadRequestException('Reached maximum limit of Booking');
      }


      // if (dto.status == bookState.BOOKED) {

        stateEndDate.setDate(stateEndDate.getDate() + 1);

        if (membershipEnd <= stateEndDate.getTime()) stateEndDate = new Date(membershipEnd)

      // }

    }



    return await this.prisma.$transaction(async (tx) => {


      const book = await tx.book.findUnique({
        where: { id: dto.bookId },
        select: { id: true, status: true, quantity: true },
      });

      if (!book) throw new NotFoundException('Book not found');

      if (book.status !== bookState.AVAILABLE) {
        throw new BadRequestException('Book not available');
      }

// if quantity <= 0 if + dto + quantitySelected from
      let currentQuantity = book.quantity - Number(dto.quantity)

      if (currentQuantity < 0) return new BadRequestException("out of limit")

      if (currentQuantity == 0 ){
        const updatedBook = await tx.book.update({
          where: { id: dto.bookId },
          data: { status: bookState.NOTAVAILABLE },
        });
      }
      
      const updatedBook = await tx.book.update({
        where: { id: dto.bookId },
        data: { quantity: currentQuantity },
      });

      // endDate для MemberState:
      // - если это BOOKED: обычно короткий срок (например 1-2 дня)
      // - если TAKEN: по тарифу/правилам (например 14 дней)
      // Пока сделаю простой вариант: берём из dto, но это лучше заменить на серверный расчёт!


      const state = await tx.memberState.create({
        data: {
          memberId: dto.memberId,
          bookId: dto.bookId,
          startDate: new Date(),
          endDate: stateEndDate,
          status: dto.status,
        },
      });

      return { updatedBook, state };
    });
  }
}
