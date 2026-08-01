import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class InviteEmailVerifyDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(16)
  token!: string;
}
