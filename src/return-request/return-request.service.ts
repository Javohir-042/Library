import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateReturnRequestDto } from './dto/create-return-request.dto';
import { UpdateReturnRequestDto } from './dto/update-return-request.dto';
import { PrismaService } from '../prisma/prisma.service';
import { bookState, Prisma, ReturnRequestStatus } from '@prisma/client';
import { PhoneReturnRequeestDto } from './dto/phone-return-request.dto';
import { Member } from '../member/entities/member.entity';

@Injectable()
export class ReturnRequestService {
  constructor(private readonly prisma: PrismaService) { }

  async create(dto: CreateReturnRequestDto) {
    
    const existing = await this.prisma.returnRequest.findFirst({
      where: {
        memberId: dto.memberId,
        bookId: dto.bookId,
        status: ReturnRequestStatus.PENDING,
      },
    });
    if (existing) return existing;

    const book = await this.prisma.book.findFirst({
      where: {id: dto.bookId}
    })
    if(!book)throw new NotFoundException("book not found")
      //now we have qunatity
      // if(book.status !== bookState.BORROWED) throw new BadRequestException("book not taken")

      //check if member have book current and only post what he have 
      //find from memberstate from data from returnRequest visual from returnRequest memberid and 
      // bookid and find from state where both arr correnct 
      const isthereBook =await this.prisma.memberState.findFirst({
        where: {
          bookId: dto.bookId,
          memberId: dto.memberId
        }
      })
      if(!isthereBook) throw new BadRequestException("you dont have such a book")
    try {
      return await this.prisma.returnRequest.create({
        data: {
          memberId: dto.memberId,
          bookId: dto.bookId,
          
        },
      });
    } catch (e) {
     
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException('Pending request already exists');
      }
      throw e;
    }
  }


//what i need == should be returned ,, user-name-number, book-name-img, start-end-date,
//and from front status active or expired fn in fron with logic returning true or false comparing now with end date
  // 
  async findByPhone(dto: PhoneReturnRequeestDto){
    const requests = await this.prisma.returnRequest.findMany({
      where:{
        member:{
          user:{phone: dto.phone}
        }
      },
      include: {
        book: { select: { id: true,  title: true, } },
        member: {
          select: {
            id: true,
            user: { select: { firstName: true, phone: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const bookimg = requests.map((e) => {
      return e.book.id
    })
    const images = await this.prisma.image.findMany({
      where: { ownerId: { in: bookimg }, ownerType: 'BOOK' },
    });

    const imageMap = new Map<number, (typeof images)[number]>();

    for (const img of images) {
      imageMap.set(img.ownerId, img);
    }
  
    if (requests.length === 0) {
      // чтобы отличать "юзер не найден" vs "у него просто нет заявок"
      const exists = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException('User not found');
      return [];
    }


    const pairMap = new Map<string, { memberId: number; bookId: number }>();
    for (const r of requests) {
      pairMap.set(`${r.memberId}:${r.bookId}`, { memberId: r.memberId, bookId: r.bookId });
    }
    const pairs = Array.from(pairMap.values());

    // 3) Тянем все memberState для этих пар
    const states = await this.prisma.memberState.findMany({
      where: { OR: pairs },
      select: { memberId: true, bookId: true, startDate: true, endDate: true, status: true },
    });

    // 4) Делаем map чтобы быстро подставлять state
    const stateMap = new Map(states.map(s => [`${s.memberId}:${s.bookId}`, s]));

    // 5) Склеиваем и возвращаем формат под фронт
    return requests.map(r => {
      const state = stateMap.get(`${r.memberId}:${r.bookId}`) ?? null;
      const image = imageMap.get(r.book.id) ?? null

      return {
        request: {
          id: r.id,
          status: r.status,      // PENDING / ACCEPTED / REJECTED
          note: r.note,
          createdAt: r.createdAt,
          decidedAt: r.decidedAt,
        },
        user: r.member.user,     // firstName lastName phone
        book: {...r.book, image},            // name/title/img
        memberState: state
          ? { startDate: state.startDate, endDate: state.endDate, status: state.status }
          : null,
      };
    });
  
  }


  // общий метод чтобы не дублировать код
  private async changeStatus(
    id: number,
    status: ReturnRequestStatus,
    dto: UpdateReturnRequestDto,
  ) {
    const req = await this.prisma.returnRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException('Return request not found');

    if (req.status !== ReturnRequestStatus.PENDING) {
      throw new BadRequestException('Request already processed');
    }
    
    //if accepted book quantity by id + 1
    // const memberBook = await this.prisma.memberState.findFirst({
    //   where: {
    //     bookId: dto.bookId,
    //     memberId: dto.memberId,
    //   }
    // })

    // if (!memberBook) throw new NotFoundException("no such a book")

    
    return await this.prisma.returnRequest.update({
      where: { id },
      data: {
        status,
        note: dto.note ?? null,
        decidedAt: new Date(),
      },
    });
  }

  
  async accept(id: number, dto: UpdateReturnRequestDto) {
    return this.changeStatus(id, ReturnRequestStatus.ACCEPTED, dto);
  }

  
  async reject(id: number, dto: UpdateReturnRequestDto) {
    return this.changeStatus(id, ReturnRequestStatus.REJECTED, dto);
  }


}
