import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class FlagChatMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  reason!: string;
}