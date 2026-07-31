import {
  CanActivate,
  Injectable,
} from '@nestjs/common';

/**
 * Hard matching-essentials API blocks are retired.
 * Soft UI uses GET /verification/matching-essentials when
 * MATCHING_ESSENTIALS_GATE_ENABLED=true.
 */
@Injectable()
export class MatchingEssentialsGuard implements CanActivate {
  canActivate(): boolean {
    return true;
  }
}
