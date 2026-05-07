import { IsBoolean } from 'class-validator';

export class SetAccountPausedDto {
  @IsBoolean()
  paused!: boolean;
}
