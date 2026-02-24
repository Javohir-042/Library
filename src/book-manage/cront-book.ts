import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { bookState } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { log } from 'console';

@Injectable()
export class BookManageCron {
    private readonly logger = new Logger(BookManageCron.name);

    constructor(private readonly prisma: PrismaService) {
    }

    // каждые 5 минут
    @Cron('*/30 * * * *')
    async expireBookings() {
        // console.log("cron")
        const now = new Date();

        try {
            // 1) находим просроченные брони
            const expired = await this.prisma.memberState.findMany({
                where: {
                    status: bookState.BOOKED,
                    endDate: { lte: now },
                },
                select: { id: true, bookId: true },
                take: 500, // чтобы не грузить базу, если вдруг много
            });
            console.log(expired);
            

            if (expired.length === 0) return;

            const stateIds = expired.map((x) => x.id);
            const bookIds = [...new Set(expired.map((x) => x.bookId))];

            await this.prisma.$transaction(async (tx) => {
                // 2) помечаем брони как EXPIRED
                await tx.memberState.updateMany({
                    where: { id: { in: stateIds }, status: bookState.BORROWED },
                    data: { status: bookState.RETURNED },
                });

                // 3) освобождаем книги, но только если они всё ещё BOOKED
                // (чтобы не сломать, если кто-то уже BORROWED)
                await tx.book.updateMany({
                    where: { id: { in: bookIds }, status: 'BOOKED' as any },
                    data: { status: 'AVAILABLE' as any },
                });
            });

            this.logger.log(`Expired bookings: ${stateIds.length}, books freed: ${bookIds.length}`);
        } catch (e: any) {
            this.logger.error(`expireBookings failed: ${e?.message ?? e}`);
        }
    }
}
