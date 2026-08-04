import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  ALLOW_DESKTOP_KEY,
  MOBILE_DEVICE_REQUIRED_CODE,
  WANI_CLIENT_HEADER,
  WANI_DEVICE_PROOF_HEADER,
} from './allow-desktop.decorator';
import {
  getDeviceGateSecret,
  isAlwaysDesktopAllowedPath,
  isDesktopConsoleRole,
  isMobileDeviceGuardDisabled,
  isMobilePhoneUserAgent,
  isValidWaniClientHeader,
  peekJwtRole,
  verifyDeviceProof,
} from './mobile-device.util';

@Injectable()
export class MobileDeviceGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (isMobileDeviceGuardDisabled()) return true;

    const allowDesktop = this.reflector.getAllAndOverride<boolean>(ALLOW_DESKTOP_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (allowDesktop) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const path = req.path || req.url || '';
    if (isAlwaysDesktopAllowedPath(path)) return true;

    const role = peekJwtRole(req.headers.authorization);
    if (isDesktopConsoleRole(role)) return true;

    const userAgent = req.headers['user-agent'];
    if (!isMobilePhoneUserAgent(userAgent)) {
      throw this.deny();
    }

    const clientHeader = req.headers[WANI_CLIENT_HEADER];
    const clientValue = Array.isArray(clientHeader) ? clientHeader[0] : clientHeader;
    if (!isValidWaniClientHeader(clientValue)) {
      throw this.deny();
    }

    // Real iPhone/Android browsers sometimes omit or mismatch the HMAC proof
    // (UA rewriting, missing WebCrypto). Mobile UA + official client header is
    // enough to pass; proof is optional hardening when present.
    const secret = getDeviceGateSecret();
    if (secret) {
      const proofHeader = req.headers[WANI_DEVICE_PROOF_HEADER];
      const proof = Array.isArray(proofHeader) ? proofHeader[0] : proofHeader;
      if (proof && !verifyDeviceProof(proof, userAgent, secret)) {
        throw this.deny();
      }
    }

    return true;
  }

  private deny(): ForbiddenException {
    return new ForbiddenException({
      code: MOBILE_DEVICE_REQUIRED_CODE,
      message:
        'Wani Connect candidate features are available on Android and iPhone only. Open the app on your phone for the best experience.',
    });
  }
}
