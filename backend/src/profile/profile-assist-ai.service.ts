import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import {
  getGoogleCredentials,
  hasGoogleCredentials,
} from '../biodata-import/google-credentials';

export type AssistProfileFacts = {
  firstName?: string | null;
  fullName?: string | null;
  age?: number | null;
  gender?: string | null;
  currentCity?: string | null;
  currentState?: string | null;
  occupation?: string | null;
  companyName?: string | null;
  educationLevel?: string | null;
  degreeType?: string | null;
  fieldOfStudy?: string | null;
  hobbies?: string[] | null;
  motherTongue?: string | null;
  community?: string | null;
  maritalStatus?: string | null;
  about?: string | null;
  photoCount?: number | null;
  hasAbout?: boolean;
  hasEducation?: boolean;
  hasEmployment?: boolean;
  hasFamily?: boolean;
  hasHobbies?: boolean;
  hasKundali?: boolean;
  hasPartnerPrefs?: boolean;
};

export type CoachTip = {
  id: string;
  title: string;
  detail: string;
  step?: number;
  tab?: string;
};

@Injectable()
export class ProfileAssistAiService {
  private readonly logger = new Logger(ProfileAssistAiService.name);
  private client: GoogleGenAI | null = null;
  private clientLocation: string | null = null;

  isConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLOUD_PROJECT?.trim() &&
        process.env.GOOGLE_VERTEX_LOCATION?.trim() &&
        hasGoogleCredentials(),
    );
  }

  async generateIcebreakers(
    actor: AssistProfileFacts,
    target: AssistProfileFacts,
  ): Promise<{ suggestions: string[]; source: 'ai' | 'template' }> {
    const templates = this.icebreakerTemplates(actor, target);
    if (this.isConfigured()) {
      try {
        const ai = await this.askGeminiJson(
          [
            'You write short, respectful first messages for an Indian matrimony app (WaniConnect).',
            'Return ONLY JSON: {"suggestions":["...","...","..."]} with exactly 3 strings.',
            'Each suggestion ≤ 140 characters, warm, specific, no flirting slang, no asking for phone/socials.',
            'Use only shared/public facts below. Prefer city, career, education, or hobbies overlaps.',
            'Do not invent facts. Do not mention income, caste pressure, or appearance.',
            '',
            `Sender: ${this.factsLine(actor)}`,
            `Recipient: ${this.factsLine(target)}`,
          ].join('\n'),
          1024,
        );
        const list = this.normalizeSuggestions(ai?.suggestions);
        if (list.length >= 2) {
          return { suggestions: list.slice(0, 3), source: 'ai' };
        }
      } catch (err) {
        this.logger.warn(`Icebreakers AI failed: ${(err as Error)?.message || err}`);
      }
    }
    return { suggestions: templates, source: 'template' };
  }

  async generateProfileCoach(
    facts: AssistProfileFacts,
  ): Promise<{ summary: string; tips: CoachTip[]; source: 'ai' | 'template' }> {
    const tips = this.coachTemplates(facts);
    const summary = this.coachSummary(facts, tips);
    if (!tips.length) {
      return {
        summary: 'Your profile looks solid — keep photos and About Me fresh.',
        tips: [],
        source: 'template',
      };
    }
    if (this.isConfigured()) {
      try {
        const tipLines = tips
          .map((t) => `- ${t.id}: ${t.title} — ${t.detail}`)
          .join('\n');
        const ai = await this.askGeminiJson(
          [
            'You coach matrimony profile completeness for WaniConnect.',
            'Return ONLY JSON: {"summary":"...","tips":[{"id":"...","title":"...","detail":"..."}]}',
            'Keep summary ≤ 120 chars. Keep each tip title ≤ 40 chars and detail ≤ 100 chars.',
            'Only improve wording of the tip ids listed — do not invent new tip ids or sections.',
            'Warm, practical, never scolding. No emojis.',
            '',
            `Profile: ${this.factsLine(facts)}`,
            `Gaps to coach:\n${tipLines}`,
          ].join('\n'),
          1536,
        );
        const merged = this.mergeCoachTips(tips, ai);
        if (merged.length) {
          return {
            summary: String(ai?.summary || summary).trim().slice(0, 160) || summary,
            tips: merged,
            source: 'ai',
          };
        }
      } catch (err) {
        this.logger.warn(`Profile coach AI failed: ${(err as Error)?.message || err}`);
      }
    }
    return { summary, tips, source: 'template' };
  }

  async generatePhotoTips(
    facts: AssistProfileFacts,
  ): Promise<{ headline: string; tips: string[]; source: 'ai' | 'template' }> {
    const count = Number(facts.photoCount || 0);
    const templates = this.photoTipTemplates(count, facts);
    if (this.isConfigured()) {
      try {
        const ai = await this.askGeminiJson(
          [
            'You give photo tips for an Indian matrimony profile (WaniConnect).',
            'Return ONLY JSON: {"headline":"...","tips":["...","...","..."]}',
            'Exactly 3 tips. Each tip ≤ 110 characters. Practical, respectful, no beauty filters or face editing.',
            'Focus on clear face, natural light, variety (solo portrait, full length, lifestyle), family-appropriate clothing.',
            `Candidate already has ${count} photo(s). Gender: ${facts.gender || 'unknown'}.`,
            `Name: ${facts.firstName || facts.fullName || 'candidate'}.`,
          ].join('\n'),
          1024,
        );
        const list = this.normalizeSuggestions(ai?.tips);
        if (list.length >= 2) {
          return {
            headline:
              String(ai?.headline || templates.headline).trim().slice(0, 80) ||
              templates.headline,
            tips: list.slice(0, 3),
            source: 'ai',
          };
        }
      } catch (err) {
        this.logger.warn(`Photo tips AI failed: ${(err as Error)?.message || err}`);
      }
    }
    return { ...templates, source: 'template' };
  }

  private icebreakerTemplates(
    actor: AssistProfileFacts,
    target: AssistProfileFacts,
  ): string[] {
    const theirFirst =
      String(target.firstName || '').trim() ||
      String(target.fullName || '').trim().split(/\s+/)[0] ||
      'there';
    const city = String(target.currentCity || '').trim();
    const myCity = String(actor.currentCity || '').trim();
    const job = String(target.occupation || '').trim();
    const hobby = (target.hobbies || []).map((h) => String(h).trim()).filter(Boolean)[0];
    const degree = String(target.degreeType || target.fieldOfStudy || '').trim();

    const out: string[] = [];
    if (city && myCity && city.toLowerCase() === myCity.toLowerCase()) {
      out.push(
        `Hi ${theirFirst}, nice to connect — we’re both in ${city}. Would love to know what you enjoy about the city.`,
      );
    } else if (city) {
      out.push(
        `Hi ${theirFirst}, your profile stood out. How are you finding life in ${city}?`,
      );
    }
    if (job) {
      out.push(
        `Hello ${theirFirst}, I noticed you work as ${job}. What’s something you enjoy about your work?`,
      );
    }
    if (hobby) {
      out.push(
        `Hi ${theirFirst}, I saw you enjoy ${hobby}. Always nice meeting someone with similar interests — how did you get into it?`,
      );
    }
    if (degree) {
      out.push(
        `Hi ${theirFirst}, your education background looks strong. What field are you most passionate about?`,
      );
    }
    out.push(
      `Hi ${theirFirst}, I liked reading your profile. Would be glad to know what you’re looking for in a life partner.`,
    );
    out.push(
      `Hello ${theirFirst}, hope you’re having a good day. Your profile felt genuine — happy to chat if you’re open to it.`,
    );
    return this.uniqueTrim(out).slice(0, 3);
  }

  private coachTemplates(facts: AssistProfileFacts): CoachTip[] {
    const tips: CoachTip[] = [];
    const photos = Number(facts.photoCount || 0);
    if (photos < 1) {
      tips.push({
        id: 'photos',
        title: 'Add photos',
        detail: 'Profiles with clear photos get far more interest. Start with one clear face photo.',
        step: 2,
        tab: 'photos',
      });
    } else if (photos < 3) {
      tips.push({
        id: 'photos',
        title: 'Add more photos',
        detail: 'Aim for 3–5: a clear face, a full-length, and one lifestyle shot.',
        step: 2,
        tab: 'photos',
      });
    }
    if (!facts.hasAbout && !String(facts.about || '').trim()) {
      tips.push({
        id: 'about',
        title: 'Write About Me',
        detail: 'A short first-person intro helps families understand you beyond the biodata fields.',
        step: 1,
        tab: 'basic',
      });
    }
    if (!facts.hasEducation) {
      tips.push({
        id: 'education',
        title: 'Add education',
        detail: 'Degree and college are among the first things families check.',
        step: 3,
        tab: 'education',
      });
    }
    if (!facts.hasEmployment) {
      tips.push({
        id: 'career',
        title: 'Add career details',
        detail: 'Role and company (or business) make your profile feel complete and trustworthy.',
        step: 3,
        tab: 'career',
      });
    }
    if (!facts.hasHobbies) {
      tips.push({
        id: 'hobbies',
        title: 'Add interests',
        detail: 'A few hobbies give others easy conversation starters.',
        step: 2,
        tab: 'lifestyle',
      });
    }
    if (!facts.hasFamily) {
      tips.push({
        id: 'family',
        title: 'Add family basics',
        detail: 'Parents’ details help families feel comfortable starting a conversation.',
        step: 4,
        tab: 'family',
      });
    }
    if (!facts.hasKundali) {
      tips.push({
        id: 'kundali',
        title: 'Add birth details',
        detail: 'Birth place and time unlock Kundali Milan with matches.',
        step: 1,
        tab: 'kundali',
      });
    }
    if (!facts.hasPartnerPrefs) {
      tips.push({
        id: 'prefs',
        title: 'Set partner preferences',
        detail: 'Age, location, and education prefs improve match quality.',
        step: 1,
        tab: 'prefs',
      });
    }
    return tips.slice(0, 4);
  }

  private coachSummary(facts: AssistProfileFacts, tips: CoachTip[]): string {
    if (!tips.length) return 'Your profile looks solid — keep photos and About Me fresh.';
    const first = String(facts.firstName || '').trim() || 'there';
    if (tips.length === 1) {
      return `${first}, one quick improvement will make your profile stronger.`;
    }
    return `${first}, ${tips.length} small updates will help your profile stand out.`;
  }

  private photoTipTemplates(
    count: number,
    facts: AssistProfileFacts,
  ): { headline: string; tips: string[] } {
    const headline =
      count < 1
        ? 'Photo tips for a stronger first impression'
        : count < 3
          ? 'Improve your photo set'
          : 'Keep your photo set family-ready';
    const tips = [
      'Use a recent clear face photo in natural light — avoid heavy filters or group crops as the main photo.',
      'Add one full-length photo in modest, everyday clothing so families get a true sense of you.',
      count < 3
        ? 'Include a lifestyle shot (travel, hobby, or with family) to show personality beyond a studio pose.'
        : 'Refresh older photos every few months so visitors see how you look today.',
    ];
    if (facts.gender && /female|woman|girl/i.test(String(facts.gender))) {
      tips[1] =
        'Add one full-length photo in modest attire — wedding-style studio sets work well as secondary photos.';
    }
    return { headline, tips };
  }

  private mergeCoachTips(base: CoachTip[], ai: any): CoachTip[] {
    const byId = new Map<string, { title?: string; detail?: string }>();
    for (const tip of Array.isArray(ai?.tips) ? ai.tips : []) {
      const id = String(tip?.id || '').trim();
      if (!id) continue;
      byId.set(id, tip);
    }
    return base.map((tip) => {
      const hit = byId.get(tip.id);
      if (!hit) return tip;
      return {
        ...tip,
        title: String(hit.title || tip.title).trim().slice(0, 48) || tip.title,
        detail: String(hit.detail || tip.detail).trim().slice(0, 140) || tip.detail,
      };
    });
  }

  private factsLine(f: AssistProfileFacts): string {
    const hobbies = (f.hobbies || []).filter(Boolean).slice(0, 4).join(', ');
    return [
      `name=${f.fullName || f.firstName || ''}`,
      `age=${f.age ?? ''}`,
      `city=${[f.currentCity, f.currentState].filter(Boolean).join(', ')}`,
      `job=${f.occupation || ''}`,
      `company=${f.companyName || ''}`,
      `education=${f.degreeType || f.educationLevel || ''}`,
      `field=${f.fieldOfStudy || ''}`,
      `hobbies=${hobbies}`,
      `community=${f.community || ''}`,
      `photos=${f.photoCount ?? ''}`,
    ].join('; ');
  }

  private normalizeSuggestions(raw: unknown): string[] {
    if (!Array.isArray(raw)) return [];
    return this.uniqueTrim(
      raw.map((s) => String(s || '').replace(/\s+/g, ' ').trim()).filter((s) => s.length >= 12),
    );
  }

  private uniqueTrim(items: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of items) {
      const key = item.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(item.slice(0, 280));
    }
    return out;
  }

  private async askGeminiJson(prompt: string, maxOutputTokens: number): Promise<any> {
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
              maxOutputTokens: model.includes('2.5') ? Math.max(maxOutputTokens, 2048) : maxOutputTokens,
              responseMimeType: 'application/json',
              ...(model.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
            },
          });
          const text = String(response.text || '').trim();
          if (!text) throw new Error('Empty Gemini response');
          const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
          return JSON.parse(cleaned);
        } catch (error) {
          lastError = error;
          const message = error instanceof Error ? error.message : String(error);
          if (/UNAUTHENTICATED|PERMISSION_DENIED|invalid_grant/i.test(message)) {
            throw error;
          }
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Gemini assist failed');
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
