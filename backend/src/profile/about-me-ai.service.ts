import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import {
  getGoogleCredentials,
  hasGoogleCredentials,
} from '../biodata-import/google-credentials';

type AboutProfileFacts = {
  firstName?: string | null;
  fullName?: string | null;
  gender?: string | null;
  age?: number | null;
  height?: string | null;
  currentCity?: string | null;
  currentState?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  educationLevel?: string | null;
  fieldOfStudy?: string | null;
  collegeName?: string | null;
  hobbies?: string[] | null;
  motherTongue?: string | null;
  community?: string | null;
};

@Injectable()
export class AboutMeAiService {
  private readonly logger = new Logger(AboutMeAiService.name);
  private client: GoogleGenAI | null = null;
  private clientLocation: string | null = null;

  isConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLOUD_PROJECT?.trim() &&
        process.env.GOOGLE_VERTEX_LOCATION?.trim() &&
        hasGoogleCredentials(),
    );
  }

  async generateAbout(facts: AboutProfileFacts): Promise<{ about: string; source: 'ai' | 'template' }> {
    const name = String(facts.firstName || facts.fullName || '').trim().split(/\s+/)[0] || 'The candidate';
    if (this.isConfigured()) {
      try {
        const about = await this.generateWithGemini(facts, name);
        if (about) return { about, source: 'ai' };
      } catch (err) {
        this.logger.warn(
          `About Me AI failed, using template: ${(err as Error)?.message || err}`,
        );
      }
    }
    return { about: this.buildTemplate(facts, name), source: 'template' };
  }

  private buildTemplate(facts: AboutProfileFacts, name: string): string {
    const city = [facts.currentCity, facts.currentState].filter(Boolean).join(', ');
    const jobBits = [facts.occupation, facts.companyName].filter(Boolean);
    const eduBits = [
      facts.fieldOfStudy || facts.educationLevel,
      facts.collegeName,
    ].filter(Boolean);
    const hobbies = (facts.hobbies || []).map((h) => String(h).trim()).filter(Boolean).slice(0, 4);

    const lines: string[] = [];
    lines.push(
      `${name} is looking for a life partner who values family, honesty, and mutual respect.`,
    );

    const mid: string[] = [];
    if (jobBits.length) mid.push(`currently working as ${jobBits.join(' at ')}`);
    if (eduBits.length) mid.push(`with a background in ${eduBits.join(', ')}`);
    if (city) mid.push(`based in ${city}`);
    if (mid.length) {
      lines.push(`${name.charAt(0).toUpperCase()}${name.slice(1)} is ${mid.join(', ')}.`);
    }

    if (hobbies.length) {
      lines.push(`Outside of work, interests include ${hobbies.join(', ')}.`);
    }

    lines.push(
      'Open to connecting with a like-minded partner for a happy and lasting marriage.',
    );
    return lines.join(' ').replace(/\s+/g, ' ').trim();
  }

  private async generateWithGemini(facts: AboutProfileFacts, name: string): Promise<string> {
    const prompt = [
      'Write a short matrimonial "About Me" bio for an Indian community matchmaking profile.',
      'Tone: warm, respectful, modest, first- or third-person is fine; prefer third-person for family-managed profiles.',
      'Length: 60–110 words, 2–4 short sentences. No bullet points. No emojis. No contact details.',
      'Do not invent employers, degrees, cities, or hobbies that are not in the facts.',
      'If a fact is missing, simply omit it. Do not say "not provided".',
      'Return ONLY the bio text, no title or quotes.',
      '',
      `Name: ${name}`,
      `Gender: ${facts.gender || ''}`,
      `Age: ${facts.age ?? ''}`,
      `Height: ${facts.height || ''}`,
      `Location: ${[facts.currentCity, facts.currentState].filter(Boolean).join(', ')}`,
      `Occupation: ${facts.occupation || ''}`,
      `Company: ${facts.companyName || ''}`,
      `Education: ${facts.educationLevel || ''}`,
      `Field of study: ${facts.fieldOfStudy || ''}`,
      `College: ${facts.collegeName || ''}`,
      `Hobbies: ${(facts.hobbies || []).join(', ')}`,
      `Mother tongue: ${facts.motherTongue || ''}`,
      `Community: ${facts.community || ''}`,
    ].join('\n');

    const configuredModel = process.env.GOOGLE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const modelsToTry = [...new Set([configuredModel, 'gemini-2.5-flash', 'gemini-2.0-flash'])];
    const configuredLocation = process.env.GOOGLE_VERTEX_LOCATION?.trim() || 'global';
    const locationsToTry = [...new Set([configuredLocation, 'global'])];

    let lastError: unknown;
    for (const location of locationsToTry) {
      for (const model of modelsToTry) {
        try {
          const response = await this.getClient(location).models.generateContent({
            model,
            contents: prompt,
            config: {
              temperature: 0.6,
              maxOutputTokens: 512,
            },
          });
          const text = String(response.text || '')
            .replace(/^["'\s]+|["'\s]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim();
          if (text.length < 40) {
            throw new BadRequestException('Generated about text too short');
          }
          return text.slice(0, 1200);
        } catch (error) {
          lastError = error;
          const message = error instanceof Error ? error.message : String(error);
          if (/UNAUTHENTICATED|PERMISSION_DENIED|invalid_grant/i.test(message)) {
            throw error;
          }
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new ServiceUnavailableException('About Me generation failed');
  }

  private getClient(locationOverride?: string): GoogleGenAI {
    const location = (locationOverride || process.env.GOOGLE_VERTEX_LOCATION || 'global').trim();
    if (this.client && this.clientLocation === location) return this.client;
    this.client = new GoogleGenAI({
      vertexai: true,
      project: process.env.GOOGLE_CLOUD_PROJECT!.trim(),
      location,
      googleAuthOptions: { credentials: getGoogleCredentials() },
      httpOptions: {
        timeout: Number(process.env.GOOGLE_GEMINI_TIMEOUT_MS || 60_000),
      },
    } as ConstructorParameters<typeof GoogleGenAI>[0]);
    this.clientLocation = location;
    return this.client;
  }
}
