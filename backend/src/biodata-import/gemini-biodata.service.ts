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

  /**
   * Stage 1 only: human-section JSON (lines/personal/family/contact). No profile mapping.
   */
  async extractDocument(
    ocrText: string,
    detectedLanguages: string[] = [],
  ): Promise<{ raw: unknown; document: GeminiBiodataDocument; model: string }> {
    const prompt = this.buildDocumentPrompt(
      `Detected OCR languages: ${detectedLanguages.join(', ') || 'unknown'}\n\nOCR TEXT:\n${ocrText.slice(0, MAX_OCR_CHARACTERS)}`,
    );
    return this.generateDocument(prompt);
  }

  /**
   * Stage 1 only from image (+ optional OCR evidence). Returns Gemini raw JSON, not proposals.
   */
  async extractDocumentFromImage(
    image: Buffer,
    mimeType: 'image/jpeg' | 'image/png',
    ocrText = '',
    detectedLanguages: string[] = [],
  ): Promise<{ raw: unknown; document: GeminiBiodataDocument; model: string }> {
    const prompt = this.buildDocumentPrompt(
      [
        'Read the attached biodata image directly.',
        ocrText.trim()
          ? 'Use the OCR text below as a second source of evidence for exact Marathi characters and phone digits when legible. The image remains authoritative for layout and ownership.'
          : 'The image is the sole authority. Do not invent missing OCR.',
        `Detected OCR languages: ${detectedLanguages.join(', ') || 'unknown'}`,
        ocrText.trim() ? `OCR TEXT:\n${ocrText.slice(0, MAX_OCR_CHARACTERS)}` : '',
      ].filter(Boolean).join('\n\n'),
    );
    return this.generateDocument([
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: image.toString('base64') } },
          { text: prompt },
        ],
      },
    ]);
  }

  async extractProfileDraft(
    ocrText: string,
    detectedLanguages: string[],
  ): Promise<BiodataExtractionDraft> {
    const { raw, document } = await this.extractDocument(ocrText, detectedLanguages);
    return this.mapDocumentToDraft(document, detectedLanguages, ocrText, raw);
  }

  async extractProfileDraftFromImage(
    image: Buffer,
    mimeType: 'image/jpeg' | 'image/png',
    ocrText = '',
    detectedLanguages: string[] = [],
  ): Promise<BiodataExtractionDraft> {
    const { raw, document } = await this.extractDocumentFromImage(
      image,
      mimeType,
      ocrText,
      detectedLanguages,
    );
    return this.mapDocumentToDraft(document, detectedLanguages, ocrText, raw);
  }

  /**
   * Gemini reads like a careful human: segment by meaning (Header / Personal / Family / Contact),
   * not by pixels. WaniConnect field paths are assigned afterward by our mapper.
   */
  private buildDocumentPrompt(input: string): string {
    return [
      'You are a meticulous Indian matrimonial biodata transcriber and extractor.',
      'Your output must match what a careful bilingual human reads from the document.',
      'Do NOT invent WaniConnect profile field paths. Do NOT map to application fields. Do NOT invent facts.',
      'Do not use outside knowledge to complete a missing person, city, phone, relationship, or status.',
      '',
      'Before returning JSON, silently complete these passes in order:',
      'PASS 1 — TRANSCRIBE: inspect the image in natural reading order and identify every meaningful row, label, heading, person, continuation row, phone, and address.',
      'PASS 2 — OWNERSHIP: attach each value to the label/person/kinship heading that visually owns it. A continuation row stays with its person until a new person or heading begins.',
      'PASS 3 — AUDIT: compare the structured result to the image and OCR. Every visible family person and every legible phone must appear exactly once under the correct owner. Correct omissions or shifted ownership before answering.',
      '',
      'Segment by MEANING into:',
      '  HEADER  — invocations, “परिचय पत्र”, decorative titles (not profile facts)',
      '  PERSONAL — candidate’s own details only (name, birth, height, education, job, income, weekly off, expectations)',
      '  FAMILY   — parents, grandparents, siblings, kaka/mama/fuva/mavsa and similar kinship',
      '  CONTACT  — address and contact mobiles',
      '',
      'Return ONLY the JSON required by the response schema, in this exact human-section shape:',
      '1) lines[] — ALL meaningful source rows in reading order, including headings and continuation rows.',
      '   original, english, section (HEADER|PERSONAL|FAMILY|CONTACT|OTHER)',
      '2) personal{} — candidate facts only (English values; transliterate names/places).',
      '   fullNameEnglish, title, birthDate, birthTime, birthPlaceEnglish, birthNameEnglish,',
      '   gotraEnglish, heightEnglish, bloodGroup, educationEnglish, occupationEnglish,',
      '   employerEnglish, annualIncomeEnglish, otherIncomeEnglish, otherInfoEnglish, weeklyOffEnglish, expectationsEnglish',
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
      'BROTHER=भाऊ/बंधू; SISTER=बहिण/भगिनी; COUSIN=आतेभाऊ/आतेबहीण/मामेभाऊ/मामेबहीण/चुलत भाऊ/चुलत बहीण;',
      'ADDRESS=पत्ता/संपर्क',
      '',
      'Ownership rules (critical):',
      '- Segment by meaning even if the PDF is 1-column, 2-column, photo-side, English-only, or mixed.',
      '- Use visual layout from the image to resolve columns, boxes, and row ownership. OCR order may be flattened or interleaved.',
      '- A kinship heading owns every person beneath/beside it until the next kinship heading. Keep one family[] block per visible heading.',
      '- Split every multi-person block into separate people[] entries. Never stop after the first one; preserve the source order and count.',
      '- FATHER and MOTHER may contain only a person explicitly labelled as father or mother. Never fill a missing parent using a KAKA, MAMA, FUVA, MAVSA, grandparent, or contact person.',
      '- आतेभाऊ is a male COUSIN, not a brother and never a sister. मावसा is MAVSA, not mother. मामा is MAMA, not mother.',
      '- A person’s title, deceased status, city, phone, occupation, and education belong only to that same person. Never copy them to a parent or neighbouring person.',
      '- कै./Late status applies only to the person whose own name has that marker. A Late KAKA must never make MOTHER or anyone else deceased.',
      '- A phone belongs to the nearest explicitly labelled person/candidate/contact row. Do not assign one phone to two people.',
      '- Candidate phone remains candidate/contact evidence; it must not replace or invalidate a sibling/relative phone.',
      '- Keep original as the complete source evidence for that person, including attached continuation text when it supplies city, phone, occupation, or education.',
      '',
      'Value rules:',
      '- Put city ONLY in cityEnglish (place names). NEVER put job/education text in cityEnglish.',
      '- Put degrees / “1st Year B-Tech…” in educationEnglish, NEVER cityEnglish.',
      '- Put job/business descriptions in occupationEnglish (father business line belongs on FATHER person or father occupation, not city).',
      '- (City, phone) parentheses → cityEnglish + mobile separately.',
      '- A trailing parenthetical place/demonym such as “(सामनेरकर)” / “(Samnerkar)” belongs in cityEnglish, NOT inside nameEnglish. nameEnglish = given name only; cityEnglish = Samnerkar.',
      '- कै./Late./Lt./Dec. => isDeceased=true, title=Late. Keep the given name intact.',
      '- श्री./Shri. => title; do NOT strip श्री that is part of the given name (श्रीकृष्ण → Shrikrishna, not Krishna).',
      '- सौ./Smt./Mrs. => Smt.; चि./Chi. => Chi.; डॉ./Dr. => Dr.',
      '- Never put title or Mob./मो. into nameEnglish. Convert Devanagari digits in mobile to ASCII.',
      '- Candidate’s own name/phone/dob stay in personal{} and lines[]; NEVER as BROTHER/SISTER in family[].',
      '- अपेक्षा / expectations belong in personal.expectationsEnglish, NOT family[].',
      '- इतर माहिती / Other information belongs in personal.otherInfoEnglish. Property/flat ownership is not income unless the document explicitly calls it income or rent.',
      '- Preserve decimal values and qualifiers exactly: “14.35 LPA + Incentive” must not become “14” or “14 LPA”.',
      '- personal.employerEnglish / occupationEnglish are CANDIDATE job only — NEVER create a FATHER/MOTHER/relative person from a company name (Draeger, Pvt Ltd, Enterprises).',
      '- family[].relation MUST match the kinship heading text (काकाश्री→KAKA, आजोबा→AJOBBA, भाऊ→BROTHER). Do not shift people under the wrong heading.',
      '- वडिलांचा व्यवसाय is father occupation text on the FATHER person — not a separate relative and not the father name.',
      '- If a value is absent or unreadable, omit that optional property. Never borrow a value from another row to make the object complete.',
      '- Prefer one source row per lines[] item. Do not dump the whole page into one line.',
      '',
      'Personal field formatting (must match structured extraction, not free prose):',
      '- birthDate = ISO YYYY-MM-DD only (example 1998-04-30). Never include weekday in birthDate; weekday stays only in lines[].',
      '- birthTime = 24-hour HH:mm only (example 09:27). Do not append AM/PM/मि.',
      '- bloodGroup normalize “B+ve”/“B positive” → “B+”.',
      '- birthNameEnglish: Devanagari क in “(क)” → “(Ka)”, not “(K)”.',
      '- weeklyOffEnglish = comma-separated English day names: “Saturday, Sunday”.',
      '- expectationsEnglish: अनुरूप/अनुरुप → “Compatible”; नोकरीस प्राधान्य → “preference for working partner”.',
      '- otherInfoEnglish holds flat/property notes; do not put them in otherIncomeEnglish unless labelled as income/rent.',
      '',
      'Transliteration (Marathi → English names):',
      '- Keep common surname endings exact: पुरे→pure (Mahalpure), शिरोरे→Shirore, येवले→Yeole, बघान/बधान→Badhan, कोतकर→Kotkar.',
      '- Place names: अभोणा→Abhona; गोंदेगांव→Gondegaon; छ. संभाजीनगर→Chh. Sambhajinagar.',
      '- Titles exactly: “Shri.”, “Smt.”, “Chi.”, “Dr.”, “Late.” (include the period).',
      '- When ह.मु. / currently-resident city is given, prefer that cityEnglish (e.g. नांदगांव (ह.मु., पुणे) → cityEnglish “Pune”).',
      '- Set isDeceased true/false explicitly when status is clear from the line.',
      '',
      'Contact mobiles[]: include candidate mobile plus clearly labelled parent mobiles when present on the page.',
      '',
      'Final audit checklist (perform silently before emitting JSON):',
      '- Count visible people under each kinship heading; family[].people count must match.',
      '- Verify mother title/name/mobile/status only against the explicit mother row.',
      '- Verify COUSIN and MAVSA headings were not converted to siblings or parents.',
      '- Verify every mobile digit against image/OCR and preserve all 10 digits.',
      '- Verify no person, phone, or deceased marker was duplicated across owners.',
      '- Verify birthDate is YYYY-MM-DD and birthTime is HH:mm.',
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

    let lastError: unknown;
    for (const model of modelsToTry) {
      try {
        const response = await this.getClient().models.generateContent({
          model,
          contents: contents as never,
          config: {
            temperature: 0,
            maxOutputTokens: model.includes('2.0') ? 8_192 : 32_768,
            ...(model.includes('2.5')
              ? { thinkingConfig: { thinkingBudget: 8_192 } }
              : {}),
            responseMimeType: 'application/json',
            responseJsonSchema: this.documentSchema(),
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
        // Invalid / unavailable model → try the next known-good Vertex model.
        if (!/"code"\s*:\s*404|NOT_FOUND|was not found/i.test(message)) {
          throw error;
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
  ): BiodataExtractionDraft {
    // Sticky must read Document AI OCR (layout truth), NOT a Gemini-rebuilt
    // family dump — rebuilt text re-encodes Gemini's wrong kinship slots.
    const stickyOcr = (evidenceText || '').trim() || documentToOcrText(document, '');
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
        otherInfoEnglish: {
          type: 'string',
          description: 'Non-income other information, such as owned property or general notes.',
        },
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
                description: 'Must be determined from this block’s visible kinship heading, never from a neighbouring block.',
                enum: [
                  'FATHER', 'MOTHER', 'AJOBBA', 'AAJOL', 'KAKA', 'MAMA', 'FUVA', 'MAVSA',
                  'BROTHER', 'SISTER', 'COUSIN', 'ADDRESS', 'OTHER',
                ],
              },
              people: {
                type: 'array',
                description: 'Every person owned by this heading, in source order; do not omit later people.',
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
