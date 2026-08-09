import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';

/**
 * Formerly blocked non-mobile clients with 403 MOBILE_DEVICE_REQUIRED.
 * Spoofable UA / client headers are not an auth boundary — keep UX soft-gates
 * in the React PrivateRoute / MobileAppOnlyScreen instead.
 */
@Injectable()
export class MobileDeviceGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    return true;
  }
}
