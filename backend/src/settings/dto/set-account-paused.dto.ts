import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class SetAccountPausedDto {
  @IsBoolean()
  paused!: boolean;

  /** When pausing: 7, 14, 30, or omit/null for until manually resumed. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @IsIn([7, 14, 30])
  durationDays?: number | null;
}
