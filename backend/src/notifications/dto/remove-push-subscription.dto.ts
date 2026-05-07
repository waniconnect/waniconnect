import { IsString } from 'class-validator';

export class RemovePushSubscriptionDto {
  @IsString()
  endpoint!: string;
}
