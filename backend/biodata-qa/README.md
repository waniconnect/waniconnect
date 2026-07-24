# Biodata bulk QA (chat + inbox flow)

## What this is
You drop biodatas → we run detect/map → get a mistake report → fix normalization code → re-run.

## Folders
| Path | Purpose |
|------|---------|
| `backend/biodata-qa/inbox/` | Drop PDFs, images, or OCR `.txt` files |
| `backend/biodata-qa/ocr/` | Cached OCR text |
| `backend/biodata-qa/reports/` | Per-file `.md` + `.json` reports + batch summary |

## Commands
```bash
cd backend
npm run biodata:qa
npm run biodata:qa -- --file ./biodata-qa/inbox/one.pdf
```

## Chat workflow (with Cursor agent)
1. Upload biodata files in chat **or** save them into `backend/biodata-qa/inbox/`
2. Ask the agent to run biodata QA / fix mapping issues
3. Agent runs `npm run biodata:qa`, reads `reports/_summary-*.md`
4. Agent fixes sticky/normalize code for listed error codes
5. Agent re-runs QA until errors are gone
6. New OCR `.txt` copies are also added under `test/fixtures/biodata/` for regression
