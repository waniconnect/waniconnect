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
  private readonly keysByVersion: Map<string, Buffer>;

  constructor() {
    this.keysByVersion = this.buildKeyring();
  }

  encrypt(plaintext: string, aad?: string): EncryptedPayload {
    const key = this.getKey(this.keyVersion);
    const iv = randomBytes(12);
    const cipher = createCipheriv(this.algorithm, key, iv);
    if (aad) {
      cipher.setAAD(Buffer.from(aad, 'utf8'));
    }
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      ciphertext: encrypted.toString('base64'),
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
      keyVersion: this.keyVersion,
    };
  }

  decrypt(
    payload: { ciphertext: string; iv: string; authTag: string; keyVersion?: string | null },
    aad?: string,
  ): string {
    const version = payload.keyVersion || this.keyVersion;
    const key = this.getKey(version);
    const decipher = createDecipheriv(
      this.algorithm,
      key,
      Buffer.from(payload.iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
    if (aad) {
      decipher.setAAD(Buffer.from(aad, 'utf8'));
    }

    try {
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(payload.ciphertext, 'base64')),
        decipher.final(),
      ]);
      return decrypted.toString('utf8');
    } catch (error) {
      // Backward compatible with messages encrypted before AAD was introduced.
      if (aad) {
        return this.decrypt(payload);
      }
      throw error;
    }
  }

  encryptBuffer(plain: Buffer, aad?: string): Buffer {
    const payload = this.encrypt(plain.toString('base64'), aad);
    const versionBuf = Buffer.from(payload.keyVersion, 'utf8');
    const iv = Buffer.from(payload.iv, 'base64');
    const tag = Buffer.from(payload.authTag, 'base64');
    const ciphertext = Buffer.from(payload.ciphertext, 'base64');
    const header = Buffer.alloc(8);
    header.write('WCENC1', 0, 6, 'ascii');
    header.writeUInt8(versionBuf.length, 6);
    header.writeUInt8(iv.length, 7);
    return Buffer.concat([header, versionBuf, iv, tag, ciphertext]);
  }

  decryptBuffer(blob: Buffer, aad?: string): Buffer {
    if (blob.length < 8 || blob.toString('ascii', 0, 6) !== 'WCENC1') {
      // Legacy plaintext attachments written before Phase 5.
      return blob;
    }
    const versionLen = blob.readUInt8(6);
    const ivLen = blob.readUInt8(7);
    let offset = 8;
    const keyVersion = blob.slice(offset, offset + versionLen).toString('utf8');
    offset += versionLen;
    const iv = blob.slice(offset, offset + ivLen);
    offset += ivLen;
    const tag = blob.slice(offset, offset + 16);
    offset += 16;
    const ciphertext = blob.slice(offset);
    const plainB64 = this.decrypt(
      {
        ciphertext: ciphertext.toString('base64'),
        iv: iv.toString('base64'),
        authTag: tag.toString('base64'),
        keyVersion,
      },
      aad,
    );
    return Buffer.from(plainB64, 'base64');
  }

  private getKey(version: string) {
    const key = this.keysByVersion.get(version);
    if (!key) {
      throw new InternalServerErrorException(
        `CHAT encryption key version "${version}" is not configured`,
      );
    }
    return key;
  }

  private buildKeyring(): Map<string, Buffer> {
    const ring = new Map<string, Buffer>();
    const currentRaw = process.env.CHAT_ENCRYPTION_SECRET;
    if (!currentRaw) {
      throw new InternalServerErrorException('CHAT_ENCRYPTION_SECRET is not configured');
    }
    ring.set(this.keyVersion, createHash('sha256').update(currentRaw).digest());

    const previousRaw = process.env.CHAT_ENCRYPTION_SECRET_PREVIOUS?.trim();
    const previousVersion = process.env.CHAT_ENCRYPTION_KEY_VERSION_PREVIOUS?.trim();
    if (previousRaw && previousVersion) {
      ring.set(previousVersion, createHash('sha256').update(previousRaw).digest());
    }

    return ring;
  }
}
