import { IsEmail, IsOptional, IsString, Matches, Min } from 'class-validator';

export class SendInviteDto {
  @IsString()
  profileId!: string;

  @IsOptional()
  @Matches(/^\+?\d{10,15}$/)
  invitePhone?: string;

  @IsOptional()
  @IsEmail()
  inviteEmail?: string;

  @IsOptional()
  @Min(1)
  expiresInHours?: number;
}
