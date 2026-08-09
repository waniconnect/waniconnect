import { IsNotEmpty, IsString } from 'class-validator';

export class IcebreakersDto {
  @IsString()
  @IsNotEmpty()
  targetProfileId!: string;
}
