import { SetMetadata } from '@nestjs/common';

export const ALLOW_DESKTOP_KEY = 'allowDesktop';

/** Mark a route as reachable from desktop browsers (marketing / account creation / staff). */
export const AllowDesktop = () => SetMetadata(ALLOW_DESKTOP_KEY, true);

export const WANI_CLIENT_HEADER = 'x-wani-client';
export const WANI_CLIENT_VALUE = 'waniconnect-pwa';
export const WANI_DEVICE_PROOF_HEADER = 'x-wani-device-proof';

export const MOBILE_DEVICE_REQUIRED_CODE = 'MOBILE_DEVICE_REQUIRED';

/** Proof is valid for this many ms (covers brief clock skew + slow networks). */
export const DEVICE_PROOF_MAX_AGE_MS = 5 * 60 * 1000;
