import { readdirSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';
import {
  parseStickyFamilySections,
  proposalsFromStickyFamilySections,
} from '../src/biodata-import/biodata-family-reconcile';
import { ExtractedProposal } from '../src/biodata-import/biodata-field-catalog';

const FIXTURE_DIR = join(__dirname, 'fixtures/biodata');

type Expectation = {
  description?: string;
  mustInclude?: Array<{ path: string; value: string }>;
  mustIncludeAll?: Array<{
    path: string;
    value?: string;
    count?: number;
    amongValues?: string[];
  }>;
  mustNotInclude?: Array<{ path: string; value: string }>;
};

function asRegex(pattern: string): RegExp | string {
  const match = pattern.match(/^\/(.+)\/([a-z]*)$/i);
  if (match) return new RegExp(match[1], match[2]);
  return pattern;
}

function pathMatches(actual: string, expected: string): boolean {
  const pattern = asRegex(expected);
  return pattern instanceof RegExp ? pattern.test(actual) : actual === expected;
}

function valueMatches(actual: unknown, expected: string): boolean {
  const pattern = asRegex(expected);
  const text = String(actual ?? '');
  return pattern instanceof RegExp ? pattern.test(text) : text === expected;
}

function runPipeline(ocrText: string): ExtractedProposal[] {
  return normalizeBiodataDraft(
    {
      detectedLanguages: ['mr'],
      proposals: [],
    },
    { ocrText },
  ).proposals;
}

/** Automatic invariants — catch the class of bugs users keep reporting. */
function assertAutoInvariants(ocrText: string, proposals: ExtractedProposal[]) {
  const byPath = new Map(proposals.map((item) => [item.path, item]));
  const sticky = proposalsFromStickyFamilySections(ocrText);
  const sections = parseStickyFamilySections(ocrText);

  // 1) No Devanagari left in profile-facing name/city/occupation values.
  for (const proposal of proposals) {
    if (!/(Name|\.name|City|\.city|Occupation|\.occupation|Title|\.title)$/i.test(proposal.path)) continue;
    expect(proposal.value).not.toMatch(/[\u0900-\u097F]/);
  }

  // 2) Education tokens must never land in city fields.
  for (const proposal of proposals) {
    if (!/(City|\.city)$/i.test(proposal.path)) continue;
    expect(proposal.value).not.toMatch(/E\s*&\s*TC|M\.?\s*E\.?|B\.?\s*Tech|Civil\s*Engg|त्वचारोग/i);
  }

  // 3) If sticky extracted a valid scalar parent/grand mobile, normalize must keep it.
  for (const stickyItem of sticky) {
    if (!/^(father|mother|paternalGrand|maternalGrand)Mobile$/.test(stickyItem.path)) continue;
    if (!/^\+91[6-9]\d{9}$/.test(String(stickyItem.value || ''))) continue;
    const kept = byPath.get(stickyItem.path);
    expect(kept?.value).toBe(stickyItem.value);
  }

  // 4) Honorific on a sticky name ⇒ matching Title proposal exists.
  for (const stickyItem of sticky) {
    if (!/(Name|\.name)$/i.test(stickyItem.path)) continue;
    if (!/सौ\.|श्री\.|डॉ\.|कै\.|Smt\.|Shri\.|Dr\.|Late\./i.test(stickyItem.sourceText || '')) continue;
    const titlePath = stickyItem.path.replace(/Name$/, 'Title').replace(/\.name$/, '.title');
    const title = byPath.get(titlePath) || sticky.find((item) => item.path === titlePath);
    // Normalize may keep sticky title; either sticky or final draft must have it.
    const finalTitle = byPath.get(titlePath);
    expect(finalTitle?.value || title?.value).toBeTruthy();
  }

  // 5) Multiple honorific people under one kinship header must not collapse to 1.
  for (const section of sections) {
    if (!['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'BROTHER', 'SISTER'].includes(section.kind)) continue;
    const sectionText = section.rawLines.join(' ');
    // Married sister + यजमान spouse is one sibling unit, not two collapsed people.
    if (section.kind === 'SISTER' && /यजमान/i.test(sectionText)) continue;
    const honorificHits = sectionText.match(
      /(?:^|[^\u0900-\u097FA-Za-z])(?:कै\.?|श्री\.?|सौ\.?|चि\.?|कु\.?|डॉ\.?)\s*[\u0900-\u097FA-Za-z]/g,
    );
    if ((honorificHits?.length || 0) >= 2) {
      expect(section.people.length).toBeGreaterThanOrEqual(2);
    }
  }

  // 6) Sibling education must not be empty when source has degree tokens and city was wrong historically.
  for (const proposal of proposals) {
    if (!/^siblings\[\d+]\.education$/.test(proposal.path)) continue;
    expect(proposal.value.trim().length).toBeGreaterThan(0);
  }
}

function assertExpectations(proposals: ExtractedProposal[], expected: Expectation) {
  for (const rule of expected.mustInclude || []) {
    const candidates = proposals
      .filter((item) => pathMatches(item.path, rule.path))
      .map((item) => ({ path: item.path, value: item.value }));
    const hit = proposals.find((item) => pathMatches(item.path, rule.path) && valueMatches(item.value, rule.value));
    if (!hit) {
      throw new Error(`mustInclude failed for ${JSON.stringify(rule)}. Candidates: ${JSON.stringify(candidates)}`);
    }
  }

  for (const rule of expected.mustIncludeAll || []) {
    const matches = proposals.filter((item) => pathMatches(item.path, rule.path));
    if (rule.value) {
      const valued = matches.filter((item) => valueMatches(item.value, rule.value!));
      if (rule.count != null) expect(valued.length).toBe(rule.count);
      else expect(valued.length).toBeGreaterThan(0);
    }
    if (rule.amongValues) {
      for (const needed of rule.amongValues) {
        expect(matches.some((item) => valueMatches(item.value, needed))).toBe(true);
      }
    }
  }

  for (const rule of expected.mustNotInclude || []) {
    const bad = proposals.find((item) => pathMatches(item.path, rule.path) && valueMatches(item.value, rule.value));
    expect(bad).toBeUndefined();
  }
}

describe('biodata fixture regression harness', () => {
  const txtFiles = readdirSync(FIXTURE_DIR).filter((name) => name.endsWith('.txt'));

  it('discovers at least the known family OCR fixtures', () => {
    expect(txtFiles.length).toBeGreaterThanOrEqual(2);
  });

  for (const fileName of txtFiles) {
    const base = fileName.replace(/\.txt$/, '');
    const ocrPath = join(FIXTURE_DIR, fileName);
    const expectedPath = join(FIXTURE_DIR, `${base}.expected.json`);

    it(`auto-invariants: ${fileName}`, () => {
      const ocrText = readFileSync(ocrPath, 'utf8');
      const proposals = runPipeline(ocrText);
      assertAutoInvariants(ocrText, proposals);
    });

    if (existsSync(expectedPath)) {
      it(`expected mappings: ${base}.expected.json`, () => {
        const ocrText = readFileSync(ocrPath, 'utf8');
        const expected = JSON.parse(readFileSync(expectedPath, 'utf8')) as Expectation;
        const proposals = runPipeline(ocrText);
        assertExpectations(proposals, expected);
      });
    }
  }
});
