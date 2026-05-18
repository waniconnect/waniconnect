import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateReportDto {
	@IsEmail()
	@IsNotEmpty()
	@MaxLength(320)
	reporterEmail!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
