import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateSavedBookDto } from './dto/create-saved-book.dto';
import { UpdateSavedBookDto } from './dto/update-saved-book.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SavedBooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(bookId: number, userId: number) {
    try {
      return await this.prisma.savedBook.create({
        data: { userId, bookId },
      });
    } catch (error) {
      if (error.code === 'P2002') {
        throw new BadRequestException('Book already saved');
      } else if(error.code === 'P2003'){
        throw new BadRequestException('Book not found');
      }
      throw error;
    }
  }

  async findAll() {
    return await this.prisma.savedBook.findMany();
  }

  async findOneUser(userId: number) {
    return await this.prisma.savedBook.findMany({
      where: { userId },
      include: {
        book: true,
      },
    });
  }
  async findOneBook(bookId: number) {
    return await this.prisma.savedBook.findMany({
      where: { bookId },
      include: {
        user: true,
      },
    });
  }


    async remove(bookId: number, userId: number) {
    try {
      // delete o'rniga deleteMany ishlatish ham mumkin, 
      // lekin aynan delete xatosini tutmoqchi bo'lsangiz:
      return await this.prisma.savedBook.delete({
        where: {
          userId_bookId: {
            bookId: bookId,
            userId: userId,
          },
        },
      });
    } catch (error) {
      if (error.code === 'P2025') {
        throw new NotFoundException(`Saved book not found`);
      }
      throw error;
    }
  }
}
  

