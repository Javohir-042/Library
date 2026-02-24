import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { ImageOwnerType } from '@prisma/client';

@Injectable()
export class BookService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateBookDto) {
    return this.prisma.book.create({
      data: {
        libraryId: dto.libraryId,
        categoryId: dto.categoryId,
        authorId: dto.authorId,
        title: dto.title,
        status: dto.status,
        quantity: dto.quantity,
        description: dto.description,
        pages: dto.page
      },
    });
  }

  async addImage(data: {
    ownerId: number;
    ownerType: ImageOwnerType;
    filename: string;
    url: string;
  }) {
    return this.prisma.image.create({ data });
  }
  async deleteImage(id: number) {
    return this.prisma.image.delete({
      where: { id },
    });
  }

  async findAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const books = await this.prisma.book.findMany({
      skip,
      take: limit,
      include: {
        library: true,
        category: true,
        author: true,
      },
    });

    const images = await this.prisma.image.findMany({
      where: {
        ownerType: ImageOwnerType.BOOK,
        ownerId: { in: books.map((b) => b.id) },
      },
    });

    const imagesByBookId = images.reduce(
      (acc, img) => {
        (acc[img.ownerId] ??= []).push(img);
        return acc;
      },
      {} as Record<number, typeof images>,
    );

    const data = books.map((book) => ({
      ...book,
      images: imagesByBookId[book.id] || [],
    }));

    const total = await this.prisma.book.count();
    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: {
        library: true,
        category: true,
        author: true,
        history: true,
        memberStats: true,
      },
    });

    if (!book) {
      throw new NotFoundException('Book not found');
    }

    const images = await this.prisma.image.findMany({
      where: {
        ownerId: id,
        ownerType: ImageOwnerType.BOOK,
      },
    });

    return { ...book, images };
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);

    return this.prisma.book.update({
      where: { id },
      data: {
        libraryId: dto.libraryId,
        categoryId: dto.categoryId,
        authorId: dto.authorId,
        title: dto.title,
        status: dto.status,
        description: dto.description,
        pages: dto.page,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.book.delete({
      where: { id },
    });
  }
}
