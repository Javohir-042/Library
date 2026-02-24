import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserService } from '../user/user.service';
import { OtpService } from './otp/otp.service';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { User, UserRole } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { LoginUser } from '../user/dto/login-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService implements OnModuleInit{
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly otp: OtpService,
  ) {}

  generateTokens(user: User) {
    const payload = {
      id: user.id,
      role: user.role,
      name: user.firstName,
    };

    const accessToken = this.jwt.sign(payload, {
      secret: process.env.ACCESS_TOKEN_KEY,
      expiresIn: process.env.ACCESS_TOKEN_TIME as any,
    });

    return {
      accessToken,
    };
  }

  async onModuleInit() {
    const phoneA = process.env.SUPER_ADMIN_PHONE;
    const password = process.env.SUPER_ADMIN_SECRET;

    const existingAdmin = await this.prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
    });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(password, 10);
      await this.prisma.user.create({
        data: {
          firstName:"SUPER",
          lastName:"ADMIN",
          isActive:true,
          phone: phoneA!,
          password: hashedPassword,
          role: 'SUPER_ADMIN',
        },
      });
      console.log('✅ SuperAdmin yaratildi');
    } else {
      console.log('ℹ️ SuperAdmin allaqachon mavjud');
    }
  }

  async SenOpt(dto: CreateUserDto) {
    try {
      let roleUser: UserRole = UserRole.USER;
      const existingUser = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });

      if (existingUser) {
        const otp = await this.otp.sendOtp(dto.phone);
        return { data: existingUser, message: 'OTP sent', otp };
      }
      const otp = await this.otp.sendOtp(dto.phone);
      dto.password = await bcrypt.hash(dto.password, 7);

      const user = await this.prisma.user.create({
        data: {
          firstName: dto.firstName,
          lastName: dto.lastName,
          password: dto.password,
          phone: dto.phone,
          role: roleUser,
        },
      });

      return { data: user, message: 'OTP sent', otp };
    } catch (error) {
      console.log(error);
    }
  }

  async VerfyOtp(otp: string, phone: string) {
    try {
      const isValid = this.otp.verifyOtp(phone, otp);
      if (!isValid) {
        throw new BadRequestException('Invalid OTP');
      }
      const user = await this.prisma.user.update({
        where: { phone },
        data: { isActive: true },
      });

      const tokens = await this.generateTokens(user);

      return { tokens, user };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('Something went wrong');
    }
  }

  async login(logDto: LoginUser, res: Response) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { phone: logDto.phone },
      });
      if (!user) {
        throw new UnauthorizedException({
          message: 'incorrect  phone or passwor',
        });
      }
      const confirP = await bcrypt.compare(logDto.password, user.password);
      if (!confirP) {
        throw new UnauthorizedException('incorrect  phone or passwor');
      }
      const token = await this.generateTokens(user);
      return { message: 'User signed in', token, user };
    } catch (error) {
      console.log(error);
      return error;
    }
  }

  async changePassword(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    const otp = await this.otp.sendOtp(user.phone);
    await this.prisma.passwordReset.create({ data: { phone: user.phone } });
    return { message: 'OTP sent', otp };
  }

  async verifyChangePassword(otp, id) {
    try {
      const user = await this.prisma.user.findUnique({ where: { id } });
      if (!user) throw new NotFoundException('User not found');

      const isValid = await this.otp.verifyOtp(user.phone, otp);
      if (!isValid) {
        throw new BadRequestException('Invalid OTP');
      }
      await this.prisma.passwordReset.update({
        where: { phone: user.phone, used: false },
        data: { used: true },
      });
      return { message: 'OTP verified' };
    } catch (error) {
      throw error;
    }
  }

  async newPassword(id, passwor) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    const pass = await this.prisma.passwordReset.findUnique({
      where: { phone: user.phone },
    });
    if (!pass || !pass.used) {
      throw new BadRequestException({ message: 'please verify otp' });
    }
    const hashedPass = await bcrypt.hash(passwor, 7);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPass },
    });
    await this.prisma.passwordReset.delete({ where: { phone: user.phone } });
    return { message: 'passwor changed' };
  }
}
