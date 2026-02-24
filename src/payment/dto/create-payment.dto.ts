import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsNumber, Min } from 'class-validator';
import { PaymentMethod, PaymentStatus } from '@prisma/client';

export class CreatePaymentDto {
    @ApiProperty({
        example: 1,
        description: 'User ID',
    })
    @IsInt()
    userId: number;

    @ApiProperty({
        example: 2,
        description: 'Membership ID',
    })
    @IsInt()
    membershipId: number;

    @ApiProperty({
        enum: PaymentMethod,
        example: PaymentMethod.CARD,
        description: 'Payment method',
    })
    @IsEnum(PaymentMethod)
    method: PaymentMethod;

    @ApiProperty({
        example: 199000,
        description: 'Payment amount',
    })
    @IsNumber()
    @Min(0)
    amount: number;

    @ApiProperty({
        enum: PaymentStatus,
        example: PaymentStatus.SUCCESS,
        description: 'Payment status',
    })
    @IsEnum(PaymentStatus)
    status: PaymentStatus;

}
