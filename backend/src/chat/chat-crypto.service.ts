import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

type EncryptedPayload = {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyVersion: string;
};

@Injectable()
export class ChatCryptoService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyVersion = process.env.CHAT_ENCRYPTION_KEY_VERSION || 'v1';

  encrypt(plaintext: string): EncryptedPayload {
    const key = this.getKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv(this.algorithm, key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      ciphertext: encrypted.toString('base64'),
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
      keyVersion: this.keyVersion,
    };
  }

  decrypt(payload: { ciphertext: string; iv: string; authTag: string }): string {
    const key = this.getKey();
    const decipher = createDecipheriv(
      this.algorithm,
      key,
      Buffer.from(payload.iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(payload.ciphertext, 'base64')),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  }

  private getKey() {
    const raw = process.env.CHAT_ENCRYPTION_SECRET;
    if (!raw) {
      throw new InternalServerErrorException('CHAT_ENCRYPTION_SECRET is not configured');
    }

    return createHash('sha256').update(raw).digest();
  }
}