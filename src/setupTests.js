/**
 * Jest runtime polyfills for jsdom in Node environments
 * where TextEncoder/TextDecoder are not globally available.
 */
import { TextDecoder, TextEncoder } from 'util';

if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder;
}

if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder;
}
