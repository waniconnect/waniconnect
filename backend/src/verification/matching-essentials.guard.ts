/**
 * Hard matching-essentials API blocks are retired. Always allow.
 * (Aadhaar browse gate is separate and unchanged.)
 */
import { CanActivate, Injectable } from '@nestjs/common';

@Injectable()
export class MatchingEssentialsGuard implements CanActivate {
  canActivate(): boolean {
    return true;
  }
}
