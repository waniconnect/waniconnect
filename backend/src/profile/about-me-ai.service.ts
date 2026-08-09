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
  currentCountry?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  employmentStatus?: string | null;
  educationLevel?: string | null;
  degreeType?: string | null;
  fieldOfStudy?: string | null;
  collegeName?: string | null;
  hobbies?: string[] | null;
  motherTongue?: string | null;
  community?: string | null;
  maritalStatus?: string | null;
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
    const displayName =
      String(facts.fullName || '').trim() ||
      String(facts.firstName || '').trim() ||
      'I';
    const firstName = String(facts.firstName || displayName).trim().split(/\s+/)[0] || 'I';

    if (this.isConfigured()) {
      try {
        const about = await this.generateWithGemini(facts, displayName, firstName);
        const cleaned = this.finalizeAbout(about);
        if (cleaned) return { about: cleaned, source: 'ai' };
      } catch (err) {
        this.logger.warn(
          `About Me AI failed, using template: ${(err as Error)?.message || err}`,
        );
      }
    }
    return { about: this.buildTemplate(facts, displayName), source: 'template' };
  }

  /**
   * Jeevansaathi-style first-person matrimonial intro:
   * identity → education/career → partner intent.
   */
  private buildTemplate(
    facts: AboutProfileFacts,
    displayName: string,
  ): string {
    const city = this.formatCity(facts);
    const profession = this.professionPhrase(facts);
    const education = this.educationPhrase(facts);
    const hobbies = (facts.hobbies || [])
      .map((h) => String(h).trim())
      .filter(Boolean)
      .slice(0, 3);

    const ageBit = facts.age && facts.age > 0 ? `${facts.age}-year-old ` : '';
    const fromBit = city ? ` from ${city}` : '';

    const sentence1 = `I am ${displayName}, a ${ageBit}${profession}${fromBit}.`
      .replace(/\s+/g, ' ')
      .trim();

    const sentence2Parts: string[] = [];
    if (education) {
      sentence2Parts.push(`With ${education}`);
      if (facts.fieldOfStudy || /tech|engineer|software|develop/i.test(profession)) {
        sentence2Parts.push(' and a passion for technology');
      }
      sentence2Parts.push(', I am dedicated to my career.');
    } else if (facts.occupation || facts.companyName) {
      sentence2Parts.push(
        `I am dedicated to my work${facts.companyName ? ` at ${facts.companyName}` : ''} and growing steadily in my career.`,
      );
    }
    let sentence2 = sentence2Parts.join('').replace(/\s+/g, ' ').trim();
    if (sentence2 && !/[.!?]$/.test(sentence2)) sentence2 += '.';

    let sentence3 = '';
    if (hobbies.length) {
      sentence3 = `Outside of work, I enjoy ${this.joinNatural(hobbies)}.`;
    }

    const closing =
      'I am looking for a compatible life partner to share life’s journey and grow together with mutual respect and understanding.';

    return [sentence1, sentence2, sentence3, closing]
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async generateWithGemini(
    facts: AboutProfileFacts,
    displayName: string,
    firstName: string,
  ): Promise<string> {
    const city = this.formatCity(facts);
    const prompt = [
      'You write matrimonial "About Me" bios for an Indian matchmaking app (WaniConnect).',
      'Write in FIRST PERSON, warm, confident, and respectful — similar quality to leading Indian matrimony sites.',
      '',
      'STRUCTURE (follow this order, 3–4 short sentences, ~70–120 words):',
      '1) Introduce full name, age, profession/role, and city/state.',
      '2) Mention education (degree / field) and career dedication — only using given facts.',
      '3) Optional: 1 short line on hobbies/interests if provided.',
      '4) Close with looking for a compatible life partner to share life’s journey and grow together.',
      '',
      'RULES:',
      '- Complete, grammatical sentences only. Never cut off mid-word or mid-sentence.',
      '- Do NOT invent employers, degrees, cities, hobbies, income, or community details.',
      '- If a fact is missing, skip it smoothly — never write "not provided" or placeholders.',
      '- No bullet points, no emojis, no phone/email, no quotes around the whole bio.',
      '- Prefer natural phrases like "software professional" over dumping raw job titles when helpful.',
      '- Do not over-emphasize community/caste; omit community unless it fits naturally in one short phrase.',
      '- Return ONLY the bio paragraph text.',
      '',
      'FACTS (use only what is present):',
      `Full name: ${displayName}`,
      `First name: ${firstName}`,
      `Gender: ${facts.gender || ''}`,
      `Age: ${facts.age ?? ''}`,
      `Height: ${facts.height || ''}`,
      `City/location: ${city}`,
      `Occupation / role: ${facts.occupation || ''}`,
      `Company: ${facts.companyName || ''}`,
      `Employment status: ${facts.employmentStatus || ''}`,
      `Education level: ${facts.educationLevel || ''}`,
      `Degree: ${facts.degreeType || ''}`,
      `Field of study: ${facts.fieldOfStudy || ''}`,
      `College: ${facts.collegeName || ''}`,
      `Hobbies: ${(facts.hobbies || []).filter(Boolean).join(', ')}`,
      `Mother tongue: ${facts.motherTongue || ''}`,
      `Marital status: ${facts.maritalStatus || ''}`,
      `Community: ${facts.community || ''}`,
      '',
      'Example style (do not copy wording; invent fresh sentences from the facts above):',
      '"I am [Name], a [age]-year-old [profession] from [City]. With a [degree] and a passion for [field], I am dedicated to my career. Looking for a compatible partner to share life’s journey and grow together."',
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
              temperature: 0.55,
              // Keep headroom so Gemini 2.5 thinking cannot eat the whole budget.
              maxOutputTokens: model.includes('2.5') ? 2048 : 1024,
              ...(model.includes('2.5')
                ? { thinkingConfig: { thinkingBudget: 0 } }
                : {}),
            },
          });
          const text = String(response.text || '')
            .replace(/^["'“”]+|["'“”]+$/g, '')
            .replace(/\s+/g, ' ')
            .trim();
          if (text.length < 60) {
            throw new BadRequestException('Generated about text too short');
          }
          return text.slice(0, 1500);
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

  /** Drop incomplete trailing fragments like "Ladshakhiya W". */
  private finalizeAbout(raw: string): string {
    let text = String(raw || '')
      .replace(/^["'“”\s]+|["'“”\s]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) return '';

    // Prefer ending on a complete sentence.
    const lastStop = Math.max(text.lastIndexOf('.'), text.lastIndexOf('!'), text.lastIndexOf('?'));
    if (lastStop >= 40) {
      text = text.slice(0, lastStop + 1).trim();
    } else if (!/[.!?]$/.test(text)) {
      // Truncated mid-sentence — refuse so template can take over.
      return '';
    }

    if (text.length < 60) return '';
    return text;
  }

  private formatCity(facts: AboutProfileFacts): string {
    const parts = [facts.currentCity, facts.currentState]
      .map((p) => String(p || '').trim())
      .filter((p) => p && p.toLowerCase() !== 'other');
    return parts.join(', ');
  }

  private professionPhrase(facts: AboutProfileFacts): string {
    const role = String(facts.occupation || '').trim();
    if (!role) {
      if (/business/i.test(String(facts.employmentStatus || ''))) return 'business professional';
      if (/student/i.test(String(facts.employmentStatus || ''))) return 'student';
      return 'professional';
    }
    if (/developer|engineer|software|full.?stack|data/i.test(role)) {
      return 'software professional';
    }
    return role.replace(/^a\s+/i, '').trim() || 'professional';
  }

  private educationPhrase(facts: AboutProfileFacts): string {
    const degree = String(facts.degreeType || facts.educationLevel || '').trim();
    const field = String(facts.fieldOfStudy || '').trim();
    if (!degree && !field) return '';
    if (degree && field) {
      const shortDegree = degree
        .replace(/bachelor of engineering\/bachelor of technology/i, 'B.Tech')
        .replace(/b\.e\.\/b\.tech[^\w]*/i, 'B.Tech')
        .replace(/^bachelor'?s?/i, 'a Bachelor’s');
      if (/^a\s/i.test(shortDegree) || /b\.?tech|b\.?e\.|m\.?tech|mba|phd/i.test(shortDegree)) {
        return `${shortDegree} in ${field}`;
      }
      return `a ${shortDegree} in ${field}`;
    }
    if (field) return `a background in ${field}`;
    const d = degree.replace(/^bachelor'?s?/i, 'a Bachelor’s');
    return /^a\s/i.test(d) ? d : `a ${d}`;
  }

  private joinNatural(items: string[]): string {
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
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
