import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import {
  BiodataExtractionDraft,
  ExtractedProposal,
  resolveBiodataField,
} from './biodata-field-catalog';
import { normalizeBiodataDraft } from './biodata-normalization';
import { getGoogleCredentials } from './google-credentials';
import {
  GeminiBiodataDocument,
  documentToOcrText,
  parseGeminiBiodataDocument,
  proposalsFromGeminiDocument,
} from './biodata-gemini-document';

const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;
const MAX_OCR_CHARACTERS = 80_000;

@Injectable()
export class GeminiBiodataService {
  private readonly logger = new Logger(GeminiBiodataService.name);
  private client: GoogleGenAI | null = null;

  isConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLOUD_PROJECT?.trim()
      && process.env.GOOGLE_VERTEX_LOCATION?.trim(),
    );
  }

  async extractProfileDraft(
    ocrText: string,
    detectedLanguages: string[],
  ): Promise<BiodataExtractionDraft> {
    const prompt = this.buildDocumentPrompt(
      `Detected OCR languages: ${detectedLanguages.join(', ') || 'unknown'}\n\nOCR TEXT:\n${ocrText.slice(0, MAX_OCR_CHARACTERS)}`,
    );
    return this.generateDraft(prompt, detectedLanguages, ocrText);
  }

  async extractProfileDraftFromImage(
    image: Buffer,
    mimeType: 'image/jpeg' | 'image/png',
    ocrText = '',
    detectedLanguages: string[] = [],
  ): Promise<BiodataExtractionDraft> {
    const prompt = this.buildDocumentPrompt(
      [
        'Read the attached biodata image directly and use the OCR text below as a second source of evidence.',
        'The image is authoritative for layout and who owns each line. The OCR text is authoritative for exact Marathi characters and phone digits when legible.',
        `Detected OCR languages: ${detectedLanguages.join(', ') || 'unknown'}`,
        `OCR TEXT:\n${ocrText.slice(0, MAX_OCR_CHARACTERS)}`,
      ].join('\n\n'),
    );
    return this.generateDraft([
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: image.toString('base64') } },
          { text: prompt },
        ],
      },
    ], detectedLanguages, ocrText);
  }

  /**
   * Gemini reads like a careful human: segment by meaning (Header / Personal / Family / Contact),
   * not by pixels. WaniConnect field paths are assigned afterward by our mapper.
   */
  private buildDocumentPrompt(input: string): string {
    return [
      'You are reading an Indian matrimonial biodata the way a careful human would.',
      'Do NOT invent WaniConnect profile field paths. Do NOT invent facts.',
      '',
      'Read the page + OCR evidence, then segment by MEANING into:',
      '  HEADER  — invocations, “परिचय पत्र”, decorative titles (not profile facts)',
      '  PERSONAL — candidate’s own details only (name, birth, height, education, job, income, weekly off, expectations)',
      '  FAMILY   — parents, grandparents, siblings, kaka/mama/fuva/mavsa and similar kinship',
      '  CONTACT  — address and contact mobiles',
      '',
      'Return JSON with:',
      '1) lines[] — meaningful rows in reading order.',
      '   original, english, section (HEADER|PERSONAL|FAMILY|CONTACT|OTHER)',
      '2) personal{} — candidate facts only (English values; transliterate names/places).',
      '   fullNameEnglish, title, birthDate, birthTime, birthPlaceEnglish, birthNameEnglish,',
      '   gotraEnglish, heightEnglish, bloodGroup, educationEnglish, occupationEnglish,',
      '   employerEnglish, annualIncomeEnglish, otherIncomeEnglish, weeklyOffEnglish, expectationsEnglish',
      '3) family[] — kinship blocks ONLY (not expectations, not candidate job).',
      '   headingOriginal, headingEnglish, relation, people[]',
      '   relation enum: FATHER, MOTHER, AJOBBA, AAJOL, KAKA, MAMA, FUVA, MAVSA, BROTHER, SISTER, COUSIN, ADDRESS, OTHER',
      '   each person: original, title, nameEnglish, cityEnglish, mobile, occupationEnglish, educationEnglish, isDeceased, isMarried',
      '4) contact{} — addressOriginal, addressEnglish, cityEnglish, pincode, mobiles[]',
      '5) detectedLanguages[]',
      '',
      'Relation glossary:',
      'FATHER=वडिलांचे नाव/Father; MOTHER=आईचे नाव/Mother; AJOBBA=आजोबा; AAJOL=आजोळ;',
      'KAKA=काका/काकाश्री; MAMA=मामा/मामाश्री; FUVA=फुआ/फुवाश्री; MAVSA=मावसा;',
      'BROTHER=भाऊ; SISTER=बहिण; ADDRESS=पत्ता/संपर्क',
      '',
      'Human reading rules (critical):',
      '- Segment by meaning even if the PDF is 1-column, 2-column, photo-side, English-only, or mixed.',
      '- A kinship heading owns every person beneath it until the next kinship heading.',
      '- Split multi-person blocks into separate people[] entries (two काकाश्री = two people).',
      '- Put city ONLY in cityEnglish (place names). NEVER put job/education text in cityEnglish.',
      '- Put degrees / “1st Year B-Tech…” in educationEnglish, NEVER cityEnglish.',
      '- Put job/business descriptions in occupationEnglish (father business line belongs on FATHER person or father occupation, not city).',
      '- (City, phone) parentheses → cityEnglish + mobile separately.',
      '- कै./Late./Lt./Dec. => isDeceased=true, title=Late. Keep the given name intact.',
      '- श्री./Shri. => title; do NOT strip श्री that is part of the given name (श्रीकृष्ण → Shrikrishna, not Krishna).',
      '- सौ./Smt./Mrs. => Smt.; चि./Chi. => Chi.; डॉ./Dr. => Dr.',
      '- Never put title or Mob./मो. into nameEnglish. Convert Devanagari digits in mobile to ASCII.',
      '- Candidate’s own name/phone/dob stay in personal{} and lines[]; NEVER as BROTHER/SISTER in family[].',
      '- अपेक्षा / expectations belong in personal.expectationsEnglish, NOT family[].',
      '- personal.employerEnglish / occupationEnglish are CANDIDATE job only — NEVER create a FATHER/MOTHER/relative person from a company name (Draeger, Pvt Ltd, Enterprises).',
      '- family[].relation MUST match the kinship heading text (काकाश्री→KAKA, आजोबा→AJOBBA, भाऊ→BROTHER). Do not shift people under the wrong heading.',
      '- वडिलांचा व्यवसाय is father occupation text on the FATHER person — not a separate relative and not the father name.',
      '- Prefer short lines. Do not dump the whole page into one line.',
      '',
      input,
    ].join('\n');
  }

  private async generateDraft(
    contents: unknown,
    fallbackLanguages: string[],
    evidenceText?: string,
  ): Promise<BiodataExtractionDraft> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Biodata import is not configured');
    }

    const configuredModel = process.env.GOOGLE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const modelsToTry = [...new Set([
      configuredModel,
      'gemini-2.5-flash',
      'gemini-2.0-flash',
    ])];

    let lastError: unknown;
    for (const model of modelsToTry) {
      try {
        const response = await this.getClient().models.generateContent({
          model,
          contents: contents as never,
          config: {
            temperature: 0,
            responseMimeType: 'application/json',
            responseJsonSchema: this.documentSchema(),
          },
        });

        const rawText = response.text || '{}';
        const rawJson = JSON.parse(rawText);
        const parsed = parseGeminiBiodataDocument(rawJson);
        this.logGeminiDocumentDebug(model, rawJson, parsed);

        // Sticky must read Document AI OCR (layout truth), NOT a Gemini-rebuilt
        // family dump — rebuilt text re-encodes Gemini's wrong kinship slots.
        const stickyOcr = (evidenceText || '').trim() || documentToOcrText(parsed, '');
        const structuredProposals = proposalsFromGeminiDocument(parsed);
        const normalized = normalizeBiodataDraft({
          detectedLanguages: this.cleanLanguages(parsed.detectedLanguages, fallbackLanguages),
          proposals: structuredProposals,
        }, { ocrText: stickyOcr });
        this.logGeminiFamilyProposalsDebug(structuredProposals, normalized.proposals);

        return normalized;
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : String(error);
        // Invalid / unavailable model → try the next known-good Vertex model.
        if (!/"code"\s*:\s*404|NOT_FOUND|was not found/i.test(message)) {
          throw error;
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error('GEMINI_PROVIDER_ERROR');
  }

  private documentSchema() {
    const personSchema = {
      type: 'object',
      additionalProperties: false,
      required: ['original', 'nameEnglish'],
      properties: {
        original: { type: 'string' },
        title: { type: 'string' },
        nameEnglish: { type: 'string' },
        cityEnglish: { type: 'string' },
        mobile: { type: 'string' },
        occupationEnglish: { type: 'string' },
        educationEnglish: { type: 'string' },
        isDeceased: { type: 'boolean' },
        isMarried: { type: 'boolean' },
      },
    };

    const personalSchema = {
      type: 'object',
      additionalProperties: false,
      properties: {
        fullNameEnglish: { type: 'string' },
        title: { type: 'string' },
        birthDate: { type: 'string' },
        birthTime: { type: 'string' },
        birthPlaceEnglish: { type: 'string' },
        birthNameEnglish: { type: 'string' },
        gotraEnglish: { type: 'string' },
        heightEnglish: { type: 'string' },
        bloodGroup: { type: 'string' },
        educationEnglish: { type: 'string' },
        occupationEnglish: { type: 'string' },
        employerEnglish: { type: 'string' },
        annualIncomeEnglish: { type: 'string' },
        otherIncomeEnglish: { type: 'string' },
        weeklyOffEnglish: { type: 'string' },
        expectationsEnglish: { type: 'string' },
      },
    };

    const contactSchema = {
      type: 'object',
      additionalProperties: false,
      properties: {
        addressOriginal: { type: 'string' },
        addressEnglish: { type: 'string' },
        cityEnglish: { type: 'string' },
        pincode: { type: 'string' },
        mobiles: { type: 'array', items: { type: 'string' } },
      },
    };

    return {
      type: 'object',
      additionalProperties: false,
      required: ['detectedLanguages', 'lines', 'personal', 'family', 'contact'],
      properties: {
        detectedLanguages: {
          type: 'array',
          items: { type: 'string' },
        },
        lines: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['original', 'english', 'section'],
            properties: {
              original: { type: 'string' },
              english: { type: 'string' },
              section: {
                type: 'string',
                enum: ['HEADER', 'PERSONAL', 'FAMILY', 'CONTACT', 'OTHER'],
              },
            },
          },
        },
        personal: personalSchema,
        family: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['headingOriginal', 'headingEnglish', 'relation', 'people'],
            properties: {
              headingOriginal: { type: 'string' },
              headingEnglish: { type: 'string' },
              relation: {
                type: 'string',
                enum: [
                  'FATHER', 'MOTHER', 'AJOBBA', 'AAJOL', 'KAKA', 'MAMA', 'FUVA', 'MAVSA',
                  'BROTHER', 'SISTER', 'COUSIN', 'ADDRESS', 'OTHER',
                ],
              },
              people: {
                type: 'array',
                items: personSchema,
              },
            },
          },
        },
        contact: contactSchema,
      },
    };
  }

  private getClient(): GoogleGenAI {
    if (!this.client) {
      this.client = new GoogleGenAI({
        vertexai: true,
        project: process.env.GOOGLE_CLOUD_PROJECT!.trim(),
        location: process.env.GOOGLE_VERTEX_LOCATION!.trim(),
        googleAuthOptions: { credentials: getGoogleCredentials() },
        httpOptions: {
          timeout: Number(process.env.GOOGLE_GEMINI_TIMEOUT_MS || 45_000),
        },
      });
    }
    return this.client;
  }

  private isGeminiDebugEnabled(): boolean {
    const flag = process.env.BIODATA_DEBUG_GEMINI?.trim().toLowerCase();
    if (flag === '0' || flag === 'false' || flag === 'off') return false;
    if (flag === '1' || flag === 'true' || flag === 'on') return true;
    return process.env.NODE_ENV !== 'production';
  }

  /** Console dump so you can compare Gemini family detection vs chat OCR. */
  private logGeminiDocumentDebug(model: string, rawJson: unknown, parsed: GeminiBiodataDocument) {
    if (!this.isGeminiDebugEnabled()) return;

    const familySummary = parsed.family.map((block, index) => ({
      index,
      relation: block.relation,
      headingOriginal: block.headingOriginal,
      headingEnglish: block.headingEnglish,
      peopleCount: block.people.length,
      people: block.people.map((person) => ({
        title: person.title || null,
        nameEnglish: person.nameEnglish,
        cityEnglish: person.cityEnglish || null,
        mobile: person.mobile || null,
        occupationEnglish: person.occupationEnglish || null,
        educationEnglish: person.educationEnglish || null,
        isDeceased: person.isDeceased === true,
        original: person.original,
      })),
    }));

    this.logger.log(`[BIODATA_DEBUG_GEMINI] model=${model} lines=${parsed.lines.length} familyBlocks=${parsed.family.length}`);
    this.logger.log(`[BIODATA_DEBUG_GEMINI] PERSONAL:\n${JSON.stringify(parsed.personal, null, 2)}`);
    this.logger.log(`[BIODATA_DEBUG_GEMINI] CONTACT:\n${JSON.stringify(parsed.contact, null, 2)}`);
    this.logger.log(`[BIODATA_DEBUG_GEMINI] FAMILY SUMMARY:\n${JSON.stringify(familySummary, null, 2)}`);
    this.logger.log(`[BIODATA_DEBUG_GEMINI] RAW JSON:\n${JSON.stringify(rawJson, null, 2)}`);
  }

  private logGeminiFamilyProposalsDebug(
    beforeNormalize: ExtractedProposal[],
    afterNormalize: ExtractedProposal[],
  ) {
    if (!this.isGeminiDebugEnabled()) return;

    const familyPaths = (items: ExtractedProposal[]) => items.filter((item) => (
      /^(father|mother|paternalGrand|maternalGrand)/.test(item.path)
      || item.path.startsWith('relatives[')
      || item.path.startsWith('siblings[')
    ));

    this.logger.log(
      `[BIODATA_DEBUG_GEMINI] FAMILY PROPOSALS (from Gemini document, before sticky/normalize):\n${JSON.stringify(familyPaths(beforeNormalize), null, 2)}`,
    );
    this.logger.log(
      `[BIODATA_DEBUG_GEMINI] FAMILY PROPOSALS (after sticky/normalize):\n${JSON.stringify(familyPaths(afterNormalize), null, 2)}`,
    );
  }

  private cleanLanguages(candidate: unknown, fallback: string[]): string[] {
    const values = Array.isArray(candidate) ? candidate : fallback;
    return [...new Set(values.map((value) => String(value).trim()).filter(Boolean))].slice(0, 5);
  }

  /** Kept for unit tests / legacy proposal sanitizing. */
  private cleanProposals(candidate: unknown, evidenceText?: string): ExtractedProposal[] {
    if (!Array.isArray(candidate)) return [];
    const seen = new Set<string>();
    const output: ExtractedProposal[] = [];

    for (const raw of candidate) {
      if (!raw || typeof raw !== 'object') continue;
      const item = raw as Record<string, unknown>;
      const path = String(item.path || '').trim();
      const value = String(item.value || '').trim();
      const sourceText = String(item.sourceText || '').trim().slice(0, 500);
      const descriptor = resolveBiodataField(path);
      if (!path || !value || seen.has(path) || !descriptor) continue;
      const repeatedIndex = path.match(/\[(\d+)]/)?.[1];
      if (repeatedIndex && Number(repeatedIndex) >= 20) continue;
      if (DEVANAGARI_PATTERN.test(value) && descriptor.type !== 'phone') continue;
      if (
        descriptor.type === 'boolean'
        && !/^(true|false|yes|no|y|n|1|0|deceased|late|living|alive)$/i.test(value)
      ) continue;
      if (descriptor.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) continue;

      let confidence = Number(item.confidence);
      if (!Number.isFinite(confidence)) confidence = 0;
      confidence = Math.max(0, Math.min(1, confidence));
      if (!sourceText || (evidenceText && !evidenceText.includes(sourceText))) {
        confidence = Math.min(confidence, 0.55);
      }

      seen.add(path);
      output.push({
        path,
        value: value.slice(0, 1_000),
        confidence: Math.round(confidence * 100) / 100,
        sourceText,
        warning: item.warning ? String(item.warning).trim().slice(0, 300) : null,
      });
    }

    return output;
  }
}
