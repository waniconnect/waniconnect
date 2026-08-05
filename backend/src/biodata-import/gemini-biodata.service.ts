import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import {
  BiodataExtractionDraft,
  ExtractedProposal,
  resolveBiodataField,
} from './biodata-field-catalog';
import { normalizeBiodataDraft } from './biodata-normalization';
import { getGoogleCredentials, hasGoogleCredentials } from './google-credentials';
import {
  GeminiBiodataDocument,
  documentToOcrText,
  parseGeminiBiodataDocument,
  proposalsFromGeminiDocument,
} from './biodata-gemini-document';

const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;
const MAX_TEXT_CHARACTERS = 80_000;

export type BiodataVisionMimeType = 'image/jpeg' | 'image/png' | 'application/pdf';

@Injectable()
export class GeminiBiodataService {
  private readonly logger = new Logger(GeminiBiodataService.name);
  private client: GoogleGenAI | null = null;
  private clientLocation: string | null = null;

  isConfigured(): boolean {
    return Boolean(
      process.env.GOOGLE_CLOUD_PROJECT?.trim()
      && process.env.GOOGLE_VERTEX_LOCATION?.trim()
      && hasGoogleCredentials(),
    );
  }

  /**
   * Stage 1 from text dump only (QA / fixtures). Prefer vision for live imports.
   */
  async extractDocument(
    text: string,
    detectedLanguages: string[] = [],
  ): Promise<{ raw: unknown; document: GeminiBiodataDocument; model: string }> {
    const prompt = this.buildDocumentPrompt(
      `Detected languages: ${detectedLanguages.join(', ') || 'unknown'}\n\nBIODATA TEXT:\n${text.slice(0, MAX_TEXT_CHARACTERS)}`,
    );
    return this.generateDocument(prompt);
  }

  /**
   * Stage 1 from image/PDF pixels (or PDF bytes). No separate OCR pipeline.
   * Returns Gemini raw bilingual JSON, not profile field paths.
   */
  async extractDocumentFromImage(
    media: Buffer,
    mimeType: BiodataVisionMimeType,
    detectedLanguages: string[] = [],
  ): Promise<{ raw: unknown; document: GeminiBiodataDocument; model: string }> {
    const kind = mimeType === 'application/pdf' ? 'PDF document' : 'biodata image';
    const prompt = this.buildDocumentPrompt(
      [
        `Read the attached ${kind} directly from the pixels/pages.`,
        'The attached file is the sole authority. Do not invent missing text.',
        'Transcribe visible Marathi and English exactly, then structure into the schema.',
        `Hint languages (may be incomplete): ${detectedLanguages.join(', ') || 'mr, en'}`,
      ].join('\n\n'),
    );
    return this.generateDocument([
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: media.toString('base64') } },
          { text: prompt },
        ],
      },
    ]);
  }

  async extractProfileDraft(
    text: string,
    detectedLanguages: string[],
  ): Promise<BiodataExtractionDraft> {
    const { raw, document } = await this.extractDocument(text, detectedLanguages);
    // Text dumps are flat OCR — sticky family reconciliation helps recover kinship.
    return this.mapDocumentToDraft(document, detectedLanguages, text, raw, true);
  }

  async extractProfileDraftFromImage(
    media: Buffer,
    mimeType: BiodataVisionMimeType,
    detectedLanguages: string[] = [],
  ): Promise<BiodataExtractionDraft> {
    const { raw, document } = await this.extractDocumentFromImage(
      media,
      mimeType,
      detectedLanguages,
    );
    // Vision returns a clean structured tree; sticky OCR reconciliation would
    // fabricate fake relatives from candidate/career lines, so skip it.
    return this.mapDocumentToDraft(document, detectedLanguages, undefined, raw, false);
  }

  /**
   * Gemini reads the biodata image like a careful bilingual human and returns
   * a nested Marathi+English tree (chat-style). Mapping to profile paths is stage 2.
   */
  private buildDocumentPrompt(input: string): string {
    return [
      'You are a meticulous Indian matrimonial biodata reader.',
      'Read the attached biodata image/PDF from the pixels. Return a bilingual structured tree.',
      'Do NOT invent WaniConnect profile field paths. Do NOT invent missing people or phones.',
      'Do not use outside knowledge to complete a missing person, city, phone, relationship, or status.',
      '',
      'Before returning JSON, silently complete these passes in order:',
      'PASS 1 — TRANSCRIBE: inspect the image/PDF in natural reading order and identify every meaningful row, label, heading, person, continuation row, phone, and address.',
      'PASS 2 — OWNERSHIP: attach each value to the label/person/kinship heading that visually owns it. A continuation row stays with its person until a new person or heading begins.',
      'PASS 3 — AUDIT: compare the structured result to the visible pixels. Every visible family person and every legible phone must appear exactly once under the correct owner. Correct omissions or shifted ownership before answering.',
      '',
      'Return ONLY JSON matching the response schema — a chat-style bilingual tree:',
      '{',
      '  documentType, language[], invocations[],',
      '  photos: { portrait, fullLength },',
      '  career: {',
      '    education:{mr,en,degree,field,college},',
      '    job:{mr,en,designation,employer,companyAddress,workCity,employmentStatus},',
      '    annualIncome:{mr,en,amountLpa}, otherIncome?, weeklyOff?',
      '  },',
      '  personal: {',
      '    name:{mr,en,title,fullName}, dayOfBirth?, dateOfBirth:{mr,en,iso}, birthName?,',
      '    timeOfBirth:{mr,en,time24h}, placeOfBirth?, height:{mr,en,feet,inches}, bloodGroup:{mr,en,code}, gotra?, otherInfo?',
      '  },',
      '  family: {',
      '    father?, mother?, residence:{mr,en}, brother?, sister?,',
      '    paternalGrandfather?, maternalSideAajol?,',
      '    paternalUncleKaka[], fuva[], mama[], mavsa[], cousin?',
      '  },',
      '  expectations:{mr,en},',
      '  ocrNotes[]',
      '}',
      '',
      'Bilingual field rules:',
      '- Every human-readable fact should keep BOTH mr (exact visible Marathi/source text) and en (English transliteration or translation).',
      '- personal.name.title = Ku./Chi./Shri./Smt./Dr./Late. when present; fullName = English name without the title prefix.',
      '- dateOfBirth.iso = YYYY-MM-DD. timeOfBirth.time24h = HH:mm.',
      '- bloodGroup.code = A+/B+/AB+/O- style. height.feet/inches as numbers when clear.',
      '- annualIncome.amountLpa = numeric LPA when clear (example 4 for “4 LPA”).',
      '- career.education.degree = short degree code when clear (B.E., B.Tech, MBA, B.Pharmacy…); field = specialisation; college = institute name.',
      '- career.job MUST be split: designation = job title only; employer = company name only; companyAddress / workCity when printed.',
      '- career.job.employmentStatus = Employed | Business Owner | Self-Employed | Student | Not Working when clear from the biodata.',
      '- Never stuff company address or city into designation. Never put the whole job line into a single field.',
      '- mobile fields: mr may keep Devanagari digits; en must be ASCII digits; e164Hint like +91XXXXXXXXXX when 10-digit Indian mobile.',
      '- family.father / mother / paternalGrandfather / maternalSideAajol are single person objects when only one is shown.',
      '- brother, sister, paternalUncleKaka, fuva, mama, mavsa, cousin are arrays — one entry per visible person, never stop after the first.',
      '- Person object fields: name, occupation?, education?, place?, mobile?, mobiles[]?, role?, note?, deceased?.',
      '- कै./Late. => deceased=true on that person only. A Late KAKA must never make MOTHER or anyone else deceased.',
      '- Put city/place ONLY in place (not inside name). Put degrees in education/note, jobs in occupation/role/job.',
      '- Candidate education/job/income belong in career{}, NEVER as a family person.',
      '- अपेक्षा / expectations belong in expectations{}, NOT family.',
      '- FATHER/MOTHER only from explicit father/mother labels. आतेभाऊ is a male COUSIN, not a brother and never a sister. मावसा is MAVSA, not mother. मामा is MAMA, not mother.',
      '- invocations[] = top blessing lines (॥ श्री … ॥). photos flags if portrait/full-length photos are visible.',
      '- ocrNotes[] = short English notes about ambiguity (handwritten gotra, two phones on one uncle, etc.).',
      '- If a value is absent or unreadable, omit that optional property. Never borrow values across people.',
      '',
      'Transliteration hints:',
      '- पुरे→pure (Mahalpure), शिरोरे→Shirore, येवले→Yeole/Yewale, बघान/बधान→Badhan, कोतकर→Kotkar.',
      '- Titles exactly: “Shri.”, “Smt.”, “Chi.”, “Ku.”, “Dr.”, “Late.”',
      '',
      'Final audit checklist (silent):',
      '- Count visible people under each kinship heading; array lengths must match.',
      '- Verify every mobile digit against the image and preserve all 10 digits.',
      '- Verify dateOfBirth.iso is YYYY-MM-DD and timeOfBirth.time24h is HH:mm when known.',
      '- Every visible family person and every legible phone must appear exactly once under the correct owner.',
      '',
      input,
    ].join('\n');
  }

  private async generateDocument(
    contents: unknown,
  ): Promise<{ raw: unknown; document: GeminiBiodataDocument; model: string }> {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('Biodata import is not configured');
    }

    const configuredModel = process.env.GOOGLE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const modelsToTry = [...new Set([
      configuredModel,
      'gemini-2.5-flash',
      'gemini-2.0-flash',
    ])];
    const configuredLocation = process.env.GOOGLE_VERTEX_LOCATION?.trim() || 'global';
    // Many Gemini Flash models are only reliably available on the `global` endpoint.
    const locationsToTry = [...new Set([configuredLocation, 'global'])];

    let lastError: unknown;
    for (const location of locationsToTry) {
      for (const model of modelsToTry) {
        try {
          const response = await this.getClient(location).models.generateContent({
            model,
            contents: contents as never,
            config: {
              temperature: 0,
              maxOutputTokens: model.includes('2.0') ? 8_192 : 32_768,
              ...(model.includes('2.5')
                ? { thinkingConfig: { thinkingBudget: 8_192 } }
                : {}),
              // Vertex rejects deeply nested responseJsonSchema (INVALID_ARGUMENT).
              // Chat-style bilingual trees work with MIME JSON + prompt only.
              responseMimeType: 'application/json',
            },
          });

          const rawText = response.text || '{}';
          const rawJson = JSON.parse(rawText);
          const parsed = parseGeminiBiodataDocument(rawJson);
          this.logGeminiDocumentDebug(model, rawJson, parsed);
          return { raw: rawJson, document: parsed, model };
        } catch (error) {
          lastError = error;
          const message = error instanceof Error ? error.message : String(error);
          this.logger.error(
            `[BIODATA_GEMINI] location=${location} model=${model} failed: ${message.slice(0, 500)}`,
          );
          if (/UNAUTHENTICATED|PERMISSION_DENIED|invalid_grant/i.test(message)) {
            throw error;
          }
          // 404 / unsupported model or region → try next model, then next location.
        }
      }
    }

    throw lastError instanceof Error ? lastError : new Error('GEMINI_PROVIDER_ERROR');
  }

  /** Stage 2: map human-section Gemini document → review proposals (+ sticky/normalize). */
  private mapDocumentToDraft(
    document: GeminiBiodataDocument,
    fallbackLanguages: string[],
    evidenceText: string | undefined,
    raw: unknown,
    useStickyOcr = true,
  ): BiodataExtractionDraft {
    // Sticky kinship recovery is only for flat OCR text dumps. For the structured
    // bilingual vision tree it re-parses rebuilt text and invents fake relatives,
    // so we skip it and trust the clean structured proposals.
    const stickyOcr = useStickyOcr
      ? ((evidenceText || '').trim() || documentToOcrText(document, ''))
      : '';
    const structuredProposals = proposalsFromGeminiDocument(document);
    const normalized = normalizeBiodataDraft({
      detectedLanguages: this.cleanLanguages(document.detectedLanguages, fallbackLanguages),
      proposals: structuredProposals,
    }, { ocrText: stickyOcr });
    this.logGeminiFamilyProposalsDebug(structuredProposals, normalized.proposals);

    return {
      ...normalized,
      geminiDocument: raw,
    };
  }

  /**
   * Reference shape for prompts/docs. Not sent to Vertex as responseJsonSchema —
   * nested bilingual trees trigger INVALID_ARGUMENT on Vertex Gemini.
   */
  private documentSchema() {
    const bilingual = {
      type: 'object',
      additionalProperties: false,
      properties: {
        mr: { type: 'string' },
        en: { type: 'string' },
      },
    };

    const mobile = {
      type: 'object',
      additionalProperties: false,
      properties: {
        mr: { type: 'string' },
        en: { type: 'string' },
        e164Hint: { type: 'string' },
      },
    };

    const namedPerson = {
      type: 'object',
      additionalProperties: false,
      properties: {
        name: {
          type: 'object',
          additionalProperties: false,
          properties: {
            mr: { type: 'string' },
            en: { type: 'string' },
            title: { type: 'string' },
            fullName: { type: 'string' },
          },
        },
        occupation: bilingual,
        education: bilingual,
        place: bilingual,
        mobile,
        mobiles: { type: 'array', items: mobile },
        role: bilingual,
        note: bilingual,
        deceased: { type: 'boolean' },
        isMarried: { type: 'boolean' },
      },
    };

    return {
      type: 'object',
      additionalProperties: false,
      required: ['documentType', 'language', 'personal', 'family'],
      properties: {
        documentType: { type: 'string' },
        language: { type: 'array', items: { type: 'string' } },
        invocations: { type: 'array', items: { type: 'string' } },
        photos: {
          type: 'object',
          additionalProperties: false,
          properties: {
            portrait: { type: 'boolean' },
            fullLength: { type: 'boolean' },
          },
        },
        career: {
          type: 'object',
          additionalProperties: false,
          properties: {
            education: bilingual,
            job: bilingual,
            annualIncome: {
              type: 'object',
              additionalProperties: false,
              properties: {
                mr: { type: 'string' },
                en: { type: 'string' },
                amountLpa: { type: 'number' },
              },
            },
            otherIncome: bilingual,
            weeklyOff: bilingual,
          },
        },
        personal: {
          type: 'object',
          additionalProperties: false,
          properties: {
            name: {
              type: 'object',
              additionalProperties: false,
              properties: {
                mr: { type: 'string' },
                en: { type: 'string' },
                title: { type: 'string' },
                fullName: { type: 'string' },
              },
            },
            dayOfBirth: bilingual,
            dateOfBirth: {
              type: 'object',
              additionalProperties: false,
              properties: {
                mr: { type: 'string' },
                en: { type: 'string' },
                iso: { type: 'string' },
              },
            },
            birthName: bilingual,
            timeOfBirth: {
              type: 'object',
              additionalProperties: false,
              properties: {
                mr: { type: 'string' },
                en: { type: 'string' },
                time24h: { type: 'string' },
              },
            },
            placeOfBirth: bilingual,
            height: {
              type: 'object',
              additionalProperties: false,
              properties: {
                mr: { type: 'string' },
                en: { type: 'string' },
                feet: { type: 'number' },
                inches: { type: 'number' },
              },
            },
            bloodGroup: {
              type: 'object',
              additionalProperties: false,
              properties: {
                mr: { type: 'string' },
                en: { type: 'string' },
                code: { type: 'string' },
              },
            },
            gotra: bilingual,
            otherInfo: bilingual,
          },
        },
        family: {
          type: 'object',
          additionalProperties: false,
          properties: {
            father: namedPerson,
            mother: namedPerson,
            residence: bilingual,
            brother: { type: 'array', items: namedPerson },
            sister: { type: 'array', items: namedPerson },
            paternalGrandfather: namedPerson,
            maternalSideAajol: namedPerson,
            paternalUncleKaka: { type: 'array', items: namedPerson },
            fuva: { type: 'array', items: namedPerson },
            mama: { type: 'array', items: namedPerson },
            mavsa: { type: 'array', items: namedPerson },
            cousin: { type: 'array', items: namedPerson },
          },
        },
        expectations: bilingual,
        ocrNotes: { type: 'array', items: { type: 'string' } },
      },
    };
  }

  private getClient(locationOverride?: string): GoogleGenAI {
    const location = (locationOverride || process.env.GOOGLE_VERTEX_LOCATION || 'global').trim();
    // Rebuild when the location changes (e.g. fallback from a regional endpoint to global).
    if (!this.client || this.clientLocation !== location) {
      this.client = new GoogleGenAI({
        vertexai: true,
        project: process.env.GOOGLE_CLOUD_PROJECT!.trim(),
        location,
        googleAuthOptions: { credentials: getGoogleCredentials() },
        httpOptions: {
          timeout: Number(process.env.GOOGLE_GEMINI_TIMEOUT_MS || 90_000),
        },
      });
      this.clientLocation = location;
    }
    return this.client;
  }

  private isGeminiDebugEnabled(): boolean {
    const flag = process.env.BIODATA_DEBUG_GEMINI?.trim().toLowerCase();
    if (flag === '0' || flag === 'false' || flag === 'off') return false;
    if (flag === '1' || flag === 'true' || flag === 'on') return true;
    return process.env.NODE_ENV !== 'production';
  }

  /** Console dump so you can compare Gemini family detection vs expected reading. */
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
