import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

/** One-shot first message (with interest) before mutual unlock. */
export const DIRECT_FIRST_MESSAGE_MAX_LENGTH = 300;

export class SendFirstMessageDto {
  @IsString()
  @IsNotEmpty()
  toProfileId!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(DIRECT_FIRST_MESSAGE_MAX_LENGTH)
  content!: string;
}
