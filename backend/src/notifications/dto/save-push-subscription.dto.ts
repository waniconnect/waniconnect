import { IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class SubscriptionKeysDto {
  @IsString()
  p256dh!: string;

  @IsString()
  auth!: string;
}

class PushSubscriptionPayloadDto {
  @IsString()
  endpoint!: string;

  @ValidateNested()
  @Type(() => SubscriptionKeysDto)
  keys!: SubscriptionKeysDto;
}

export class SavePushSubscriptionDto {
  @ValidateNested()
  @Type(() => PushSubscriptionPayloadDto)
  subscription!: PushSubscriptionPayloadDto;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
