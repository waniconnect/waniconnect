---
name: biodata-qa
description: >-
  Bulk biodata import QA: when the user uploads matrimony biodata PDFs/images/OCR
  text (one or many) or asks to detect/map/find mistakes in biodata import, run the
  inbox QA pipeline, report mapping errors, fix normalization/sticky code, and
  re-check until clean.
---

# Biodata bulk QA + fix

## When to use
- User uploads one or more biodata files in chat
- User asks to detect, map, find mistakes, or fix biodata OCR/import mapping
- User says they will dump biodatas in bulk for you to check

## Workflow (do this, in order)

1. **Collect inputs**
   - If files are attached in chat, copy/save them into `backend/biodata-qa/inbox/`
   - Prefer also writing OCR `.txt` beside PDFs when the user pastes text
   - Supported: `.txt`, `.md`, `.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`

2. **Run QA**
   ```bash
   cd backend
   npm run biodata:qa
   ```
   Or for specific files:
   ```bash
   npm run biodata:qa -- --file path/to/file.pdf
   ```

3. **Read the report**
   - Open the newest `backend/biodata-qa/reports/_summary-*.md`
   - Open per-file `*.md` reports for evidence
   - Treat `severity: error` as must-fix; warnings as should-fix

4. **Fix code (not the profile UI forms)**
   - Primary files:
     - `backend/src/biodata-import/biodata-family-reconcile.ts`
     - `backend/src/biodata-import/biodata-normalization.ts`
     - `backend/src/biodata-import/biodata-transliterate.ts`
   - Common error codes:
     - `MOBILE_DROPPED_IN_NORMALIZE` / `PHONE_IN_SOURCE_NOT_MAPPED`
     - `HONORIFIC_WITHOUT_TITLE`
     - `EDUCATION_AS_CITY`
     - `MULTI_PERSON_COLLAPSED`
     - `DEVANAGARI_IN_VALUE`
     - `TITLE_LEAKED_INTO_NAME`

5. **Re-run until clean**
   ```bash
   npm run biodata:qa
   npm run test:biodata-fixtures
   ```
   Stop when summary has **0 errors** (warnings may remain if intentional).

6. **Tell the user briefly**
   - How many files processed
   - Top mistakes found
   - What you fixed
   - Ask them to re-import in the app to verify UI

## Notes
- Do **not** change Signup/Edit Profile form layouts unless asked
- PDF/image extraction uses Gemini vision (Vertex). If skipped, ask for a `.txt` dump or set `GOOGLE_CLOUD_PROJECT`, `GOOGLE_VERTEX_LOCATION`, and `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64`
- New source text is auto-copied into `backend/test/fixtures/biodata/` when missing, growing the regression suite
