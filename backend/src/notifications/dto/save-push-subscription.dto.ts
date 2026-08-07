import { Allow, IsOptional, IsString, ValidateNested } from 'class-validator';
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

  /**
   * Browsers include `expirationTime` (often null) on PushSubscription.toJSON().
   * Nest forbidNonWhitelisted rejects unknown props — allow it so subscribe persists.
   */
  @IsOptional()
  @Allow()
  expirationTime?: number | null;
}

export class SavePushSubscriptionDto {
  @ValidateNested()
  @Type(() => PushSubscriptionPayloadDto)
  subscription!: PushSubscriptionPayloadDto;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
