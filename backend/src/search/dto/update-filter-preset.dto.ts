import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateFilterPresetDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;
}
