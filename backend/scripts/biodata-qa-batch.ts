/**
 * Bulk biodata QA: drop files in biodata-qa/inbox/, run this script, get reports + issue list.
 *
 * Usage (from backend/):
 *   npm run biodata:qa
 *   npm run biodata:qa -- --file path/to/one.pdf
 *
 * Supports: .txt/.md (OCR text), .pdf/.png/.jpg/.jpeg/.webp (Document AI when configured)
 */
import { createHash } from 'crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { basename, extname, join, resolve } from 'path';
import { config as loadEnv } from 'dotenv';
import { v1 as documentai } from '@google-cloud/documentai';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';
import {
  parseStickyFamilySections,
  proposalsFromStickyFamilySections,
} from '../src/biodata-import/biodata-family-reconcile';
import { ExtractedProposal } from '../src/biodata-import/biodata-field-catalog';
import { getGoogleCredentials } from '../src/biodata-import/google-credentials';

loadEnv({ path: resolve(__dirname, '../.env') });

const ROOT = resolve(__dirname, '../biodata-qa');
const INBOX = join(ROOT, 'inbox');
const OCR_DIR = join(ROOT, 'ocr');
const REPORTS = join(ROOT, 'reports');
const FIXTURES = resolve(__dirname, '../test/fixtures/biodata');

const TEXT_EXT = new Set(['.txt', '.md']);
const OCR_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff']);

type Issue = {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  path?: string;
  evidence?: string;
};

type FileReport = {
  file: string;
  status: 'ok' | 'issues' | 'skipped' | 'failed';
  ocrChars: number;
  proposalCount: number;
  issues: Issue[];
  highlights: Array<{ path: string; value: string }>;
  error?: string;
};

function ensureDirs() {
  for (const dir of [ROOT, INBOX, OCR_DIR, REPORTS]) {
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }
}

function slug(name: string) {
  return basename(name, extname(name))
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'biodata';
}

function mimeFor(ext: string): string {
  return ({
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.tif': 'image/tiff',
    '.tiff': 'image/tiff',
  } as Record<string, string>)[ext] || 'application/octet-stream';
}

function documentAiConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLOUD_PROJECT?.trim()
    && process.env.GOOGLE_DOCUMENT_AI_LOCATION?.trim()
    && process.env.GOOGLE_DOCUMENT_AI_PROCESSOR_ID?.trim()
    && process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64?.trim(),
  );
}

async function runDocumentAi(buffer: Buffer, mimeType: string): Promise<string> {
  const project = process.env.GOOGLE_CLOUD_PROJECT!.trim();
  const location = process.env.GOOGLE_DOCUMENT_AI_LOCATION!.trim();
  const processorId = process.env.GOOGLE_DOCUMENT_AI_PROCESSOR_ID!.trim();
  const name = `projects/${project}/locations/${location}/processors/${processorId}`;
  const client = new documentai.DocumentProcessorServiceClient({
    apiEndpoint: `${location}-documentai.googleapis.com`,
    credentials: getGoogleCredentials(),
  });
  const [result] = await client.processDocument({
    name,
    rawDocument: { content: buffer.toString('base64'), mimeType },
    processOptions: {
      ocrConfig: {
        hints: { languageHints: ['mr', 'en'] },
        enableNativePdfParsing: true,
      },
    },
  });
  const text = String(result.document?.text || '').trim();
  if (!text) throw new Error('OCR returned empty text');
  return text;
}

function runPipeline(ocrText: string): ExtractedProposal[] {
  return normalizeBiodataDraft(
    { detectedLanguages: ['mr', 'en'], proposals: [] },
    { ocrText },
  ).proposals;
}

function extractValidPhonesFromText(value: string): string[] {
  const ascii = String(value || '').replace(/[०-९]/g, (digit) => '०१२३४५६७८९'.indexOf(digit).toString());
  const found: string[] = [];
  for (const match of ascii.matchAll(/(?<!\d)([6-9]\d{9})(?!\d)/g)) {
    if (!found.includes(match[1])) found.push(match[1]);
  }
  return found;
}

function findIssues(ocrText: string, proposals: ExtractedProposal[]): Issue[] {
  const issues: Issue[] = [];
  const byPath = new Map(proposals.map((p) => [p.path, p]));
  const sticky = proposalsFromStickyFamilySections(ocrText);
  const sections = parseStickyFamilySections(ocrText);

  for (const proposal of proposals) {
    if (!/(Name|\.name|City|\.city|Occupation|\.occupation)$/i.test(proposal.path)) continue;
    if (/[\u0900-\u097F]/.test(proposal.value)) {
      issues.push({
        severity: 'error',
        code: 'DEVANAGARI_IN_VALUE',
        message: 'Profile value still contains Devanagari; expected English Latin.',
        path: proposal.path,
        evidence: proposal.value.slice(0, 80),
      });
    }
  }

  for (const proposal of proposals) {
    if (!/(City|\.city)$/i.test(proposal.path)) continue;
    if (/E\s*&\s*TC|M\.?\s*E\.?|B\.?\s*Tech|Civil\s*Engg|त्वचारोग/i.test(proposal.value)) {
      issues.push({
        severity: 'error',
        code: 'EDUCATION_AS_CITY',
        message: 'Education/branch text mapped to City.',
        path: proposal.path,
        evidence: proposal.value,
      });
    }
  }

  for (const stickyItem of sticky) {
    if (!/^(father|mother|paternalGrand|maternalGrand)Mobile$/.test(stickyItem.path)) continue;
    if (!/^\+91[6-9]\d{9}$/.test(String(stickyItem.value || ''))) {
      issues.push({
        severity: 'warning',
        code: 'STICKY_INVALID_MOBILE',
        message: 'Sticky extracted an invalid mobile format.',
        path: stickyItem.path,
        evidence: String(stickyItem.value || ''),
      });
      continue;
    }
    if (!byPath.has(stickyItem.path)) {
      issues.push({
        severity: 'error',
        code: 'MOBILE_DROPPED_IN_NORMALIZE',
        message: 'Phone was extracted then dropped during normalization.',
        path: stickyItem.path,
        evidence: stickyItem.value,
      });
    }
  }

  for (const stickyItem of sticky) {
    if (!/(Name|\.name)$/i.test(stickyItem.path)) continue;
    if (!/सौ\.|श्री\.|डॉ\.|कै\.|Smt\.|Shri\.|Dr\.|Late\./i.test(stickyItem.sourceText || '')) continue;
    const titlePath = stickyItem.path.replace(/Name$/, 'Title').replace(/\.name$/, '.title');
    if (!byPath.get(titlePath)?.value) {
      issues.push({
        severity: 'error',
        code: 'HONORIFIC_WITHOUT_TITLE',
        message: 'Name source has an honorific but Title was not mapped.',
        path: titlePath,
        evidence: (stickyItem.sourceText || '').slice(0, 120),
      });
    }
  }

  for (const stickyItem of sticky) {
    if (!/(Name|\.name)$/i.test(stickyItem.path)) continue;
    const source = stickyItem.sourceText || '';
    // Section headers / personal-info labels are not relatives — skip phone checks.
    if (/वैयक्तिक\s*माहिती|कौटुंबिक\s*माहिती|जन्म\s*(?:तारीख|नाव|वार)/i.test(source)) continue;
    const phones = extractValidPhonesFromText(source);
    if (!phones.length) continue;
    const mobilePath = stickyItem.path
      .replace(/Name$/, 'Mobile')
      .replace(/\.name$/, '.mobile');
    if (!byPath.get(mobilePath)?.value) {
      issues.push({
        severity: 'error',
        code: 'PHONE_IN_SOURCE_NOT_MAPPED',
        message: 'Phone digits appear on the name source line but Mobile is empty.',
        path: mobilePath,
        evidence: source.slice(0, 140),
      });
    }
  }

  for (const section of sections) {
    if (!['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'BROTHER', 'SISTER'].includes(section.kind)) continue;
    // Married sister lines: सौ. NAME यजमान श्री. SPOUSE — one person + spouse, not two siblings.
    const sectionText = section.rawLines.join(' ');
    if (section.kind === 'SISTER' && /यजमान/i.test(sectionText)) continue;
    // Honorifics must start a token (avoid matching कु inside बारकु).
    const honorificHits = sectionText.match(
      /(?:^|[^\u0900-\u097FA-Za-z])(?:कै\.?|श्री\.?|सौ\.?|चि\.?|कु\.?|डॉ\.?)\s*[\u0900-\u097FA-Za-z]/g,
    );
    if ((honorificHits?.length || 0) >= 2 && section.people.length < 2) {
      issues.push({
        severity: 'error',
        code: 'MULTI_PERSON_COLLAPSED',
        message: `${section.kind} has ${honorificHits!.length} honorific names but only ${section.people.length} person(s).`,
        evidence: section.rawLines.join(' | ').slice(0, 200),
      });
    }
  }

  const nameWithShri = proposals.find((p) =>
    /(Name|\.name)$/i.test(p.path) && /^(?:Shri\.|Smt\.|Dr\.|Late\.)\s+/i.test(p.value));
  if (nameWithShri) {
    issues.push({
      severity: 'warning',
      code: 'TITLE_LEAKED_INTO_NAME',
      message: 'Title prefix still present inside Full name value.',
      path: nameWithShri.path,
      evidence: nameWithShri.value,
    });
  }

  if (!proposals.some((p) => p.path.startsWith('father') || p.path.startsWith('mother') || p.path.startsWith('siblings') || p.path.startsWith('relatives'))) {
    issues.push({
      severity: 'warning',
      code: 'NO_FAMILY_MAPPED',
      message: 'No father/mother/sibling/relative fields were produced from this OCR.',
    });
  }

  return issues;
}

function highlights(proposals: ExtractedProposal[]) {
  const prefer = [
    /^father/, /^mother/, /^paternalGrand/, /^maternalGrand/,
    /^siblings\[/, /^relatives\[/, /^addresses\[/,
  ];
  return proposals
    .filter((p) => prefer.some((re) => re.test(p.path)))
    .slice(0, 80)
    .map((p) => ({ path: p.path, value: p.value }));
}

function writeMarkdown(report: FileReport, proposals: ExtractedProposal[], ocrPreview: string) {
  const lines = [
    `# Biodata QA — ${report.file}`,
    '',
    `- Status: **${report.status}**`,
    `- OCR chars: ${report.ocrChars}`,
    `- Proposals: ${report.proposalCount}`,
    `- Issues: ${report.issues.length}`,
    '',
    '## Issues',
    '',
  ];
  if (!report.issues.length) lines.push('_No automated issues found._', '');
  for (const issue of report.issues) {
    lines.push(`- **[${issue.severity}] ${issue.code}**${issue.path ? ` (\`${issue.path}\`)` : ''}: ${issue.message}`);
    if (issue.evidence) lines.push(`  - Evidence: \`${issue.evidence.replace(/`/g, "'")}\``);
  }
  lines.push('', '## Mapped family fields', '');
  for (const row of report.highlights) {
    lines.push(`- \`${row.path}\` = ${row.value}`);
  }
  lines.push('', '## OCR preview', '', '```', ocrPreview.slice(0, 2500), '```', '');
  lines.push('', '## All proposals', '');
  for (const p of proposals) {
    lines.push(`- \`${p.path}\` = ${p.value}`);
  }
  return `${lines.join('\n')}\n`;
}

async function processOne(filePath: string): Promise<FileReport> {
  const file = basename(filePath);
  const ext = extname(file).toLowerCase();
  const id = `${slug(file)}-${createHash('sha1').update(filePath).digest('hex').slice(0, 8)}`;

  try {
    let ocrText = '';
    if (TEXT_EXT.has(ext)) {
      ocrText = readFileSync(filePath, 'utf8');
    } else if (OCR_EXT.has(ext)) {
      if (!documentAiConfigured()) {
        return {
          file,
          status: 'skipped',
          ocrChars: 0,
          proposalCount: 0,
          issues: [{
            severity: 'warning',
            code: 'OCR_NOT_CONFIGURED',
            message: 'PDF/image needs Document AI. Provide a .txt OCR dump, or set GOOGLE_* biodata env vars.',
          }],
          highlights: [],
        };
      }
      ocrText = await runDocumentAi(readFileSync(filePath), mimeFor(ext));
    } else {
      return {
        file,
        status: 'skipped',
        ocrChars: 0,
        proposalCount: 0,
        issues: [{ severity: 'warning', code: 'UNSUPPORTED_TYPE', message: `Unsupported extension ${ext}` }],
        highlights: [],
      };
    }

    writeFileSync(join(OCR_DIR, `${id}.txt`), ocrText, 'utf8');
    const proposals = runPipeline(ocrText);
    const issues = findIssues(ocrText, proposals);
    const report: FileReport = {
      file,
      status: issues.some((i) => i.severity === 'error') ? 'issues' : 'ok',
      ocrChars: ocrText.length,
      proposalCount: proposals.length,
      issues,
      highlights: highlights(proposals),
    };

    writeFileSync(join(REPORTS, `${id}.json`), JSON.stringify({ ...report, proposals }, null, 2), 'utf8');
    writeFileSync(join(REPORTS, `${id}.md`), writeMarkdown(report, proposals, ocrText), 'utf8');

    // Keep a copy in fixtures so regression harness grows with real cases.
    const fixtureName = `${slug(file)}.txt`;
    if (!existsSync(join(FIXTURES, fixtureName))) {
      writeFileSync(join(FIXTURES, fixtureName), ocrText, 'utf8');
    }

    return report;
  } catch (error) {
    return {
      file,
      status: 'failed',
      ocrChars: 0,
      proposalCount: 0,
      issues: [],
      highlights: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function listInboxFiles(explicit?: string[]): string[] {
  if (explicit?.length) return explicit.map((p) => resolve(p));
  if (!existsSync(INBOX)) return [];
  return readdirSync(INBOX)
    .filter((name) => !name.startsWith('.'))
    .map((name) => join(INBOX, name))
    .filter((path) => TEXT_EXT.has(extname(path).toLowerCase()) || OCR_EXT.has(extname(path).toLowerCase()));
}

async function main() {
  ensureDirs();
  const args = process.argv.slice(2);
  const fileArgs: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--file' && args[i + 1]) {
      fileArgs.push(args[i + 1]);
      i += 1;
    } else if (!args[i].startsWith('-')) {
      fileArgs.push(args[i]);
    }
  }

  const files = listInboxFiles(fileArgs.length ? fileArgs : undefined);
  if (!files.length) {
    process.stdout.write(
      [
        'No biodata files found.',
        `Drop .txt / .pdf / images into: ${INBOX}`,
        'Or pass: npm run biodata:qa -- --file path/to/biodata.pdf',
        '',
      ].join('\n'),
    );
    process.exit(0);
  }

  const reports: FileReport[] = [];
  for (const file of files) {
    process.stdout.write(`Processing ${basename(file)}...\n`);
    reports.push(await processOne(file));
  }

  const summaryPath = join(REPORTS, `_summary-${new Date().toISOString().replace(/[:.]/g, '-')}.md`);
  const summary = [
    '# Biodata QA batch summary',
    '',
    `| File | Status | Proposals | Errors | Warnings |`,
    `|---|---|---:|---:|---:|`,
    ...reports.map((r) => {
      const errors = r.issues.filter((i) => i.severity === 'error').length;
      const warnings = r.issues.filter((i) => i.severity === 'warning').length;
      return `| ${r.file} | ${r.status}${r.error ? ` (${r.error})` : ''} | ${r.proposalCount} | ${errors} | ${warnings} |`;
    }),
    '',
    '## Errors to fix in code',
    '',
  ];
  for (const r of reports) {
    for (const issue of r.issues.filter((i) => i.severity === 'error')) {
      summary.push(`- **${r.file}** · \`${issue.code}\`${issue.path ? ` · \`${issue.path}\`` : ''}: ${issue.message}`);
    }
  }
  writeFileSync(summaryPath, `${summary.join('\n')}\n`, 'utf8');

  process.stdout.write(`\nWrote ${reports.length} report(s) under ${REPORTS}\n`);
  process.stdout.write(`Summary: ${summaryPath}\n`);
  const errorCount = reports.reduce((n, r) => n + r.issues.filter((i) => i.severity === 'error').length, 0);
  process.exit(errorCount > 0 ? 2 : 0);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
  process.exit(1);
});
