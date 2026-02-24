import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateUserDto {
    @ApiProperty({
    example: 'John',
    description: 'First name',
  })
  @IsString()
  @Length(2, 50)
  firstName: string;

  @ApiProperty({
    example: 'Doe',
    description: 'Last name',
  })
  @IsString()
  @Length(2, 50)
  lastName: string;

  @ApiProperty({
    example: '123456',
    description: 'password',
  })
   @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'User avatar (optional)',
  })
  @IsOptional()
  avatar?: string;
}
