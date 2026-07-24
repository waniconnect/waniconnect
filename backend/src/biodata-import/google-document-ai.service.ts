import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { v1 as documentai } from '@google-cloud/documentai';
import { getGoogleCredentials } from './google-credentials';

export type OcrResult = {
  text: string;
  detectedLanguages: string[];
};

@Injectable()
export class GoogleDocumentAiService {
  private client: documentai.DocumentProcessorServiceClient | null = null;

  isConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLOUD_PROJECT?.trim()
      && process.env.GOOGLE_DOCUMENT_AI_LOCATION?.trim()
      && process.env.GOOGLE_DOCUMENT_AI_PROCESSOR_ID?.trim(),
    );
  }

  async extract(buffer: Buffer, mimeType: string): Promise<OcrResult> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Biodata import is not configured');
    }

    const project = process.env.GOOGLE_CLOUD_PROJECT!.trim();
    const location = process.env.GOOGLE_DOCUMENT_AI_LOCATION!.trim();
    const processorId = process.env.GOOGLE_DOCUMENT_AI_PROCESSOR_ID!.trim();
    const name = `projects/${project}/locations/${location}/processors/${processorId}`;
    const client = this.getClient(location);

    const [result] = await client.processDocument({
      name,
      rawDocument: {
        content: buffer.toString('base64'),
        mimeType,
      },
      processOptions: {
        ocrConfig: {
          hints: { languageHints: ['mr', 'en'] },
          enableNativePdfParsing: true,
        },
      },
    });

    const document = result.document;
    const text = String(document?.text || '').trim();
    if (!text) throw new Error('OCR_EMPTY_RESULT');

    const languages = new Set<string>();
    for (const page of document?.pages || []) {
      for (const detected of page.detectedLanguages || []) {
        if (detected.languageCode) languages.add(detected.languageCode);
      }
    }

    return {
      text,
      detectedLanguages: [...languages],
    };
  }

  private getClient(location: string) {
    if (!this.client) {
      this.client = new documentai.DocumentProcessorServiceClient({
        apiEndpoint: `${location}-documentai.googleapis.com`,
        credentials: getGoogleCredentials(),
      });
    }
    return this.client;
  }
}
