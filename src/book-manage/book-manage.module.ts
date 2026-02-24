import { Module } from '@nestjs/common';
import { BookManageService } from './book-manage.service';
import { BookManageController } from './book-manage.controller';
import { BookManageCron } from './cront-book';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';


@Module({
  imports: [
    PrismaModule, 
  ],
  controllers: [BookManageController],
  providers: [BookManageService, BookManageCron],

})
export class BookManageModule { }
