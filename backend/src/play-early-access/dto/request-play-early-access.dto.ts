import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';

export class RequestPlayEarlyAccessDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  source?: string;
}
