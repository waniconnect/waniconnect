import { Type } from 'class-transformer';
import { IsBoolean, IsEnum } from 'class-validator';
import { InteractionType } from '../../prisma/client';

export class SetInteractionDto {
  @IsEnum(InteractionType)
  type!: InteractionType;

  @Type(() => Boolean)
  @IsBoolean()
  active!: boolean;
}