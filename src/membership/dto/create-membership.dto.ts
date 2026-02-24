import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Subscription } from '@prisma/client';

export class CreateMembershipDto {
    @ApiProperty({
        enum: Subscription,
        example: Subscription.PRO,
        description: 'Membership type',
    })
    @IsEnum(Subscription)
    name: Subscription;

    @ApiProperty({
        example: 199000,
        description: 'Membership price',
    })
    @Min(0)
    price: number;

    @ApiProperty({
        example: 30,
        description: 'Duration in days',
    })
    @IsInt()
    @Min(1)
    durationDays: number;

    @ApiPropertyOptional({
        example: 'Access to 5 books for 30 days',
        description: 'Membership description',
    })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({
        example: 5,
        description: 'Book borrow limit',
    })
    @IsInt()
    @Min(1)
    limitBorrow: number;

    @ApiProperty({
        example: 5,
        description: 'Book rent limit',
    })
    @IsInt()
    @Min(1)
    limitBook: number;
}
