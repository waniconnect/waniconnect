# Biodata OCR fixtures

Drop a raw OCR `.txt` here. The regression harness (`npm run test:biodata-fixtures`) will:

1. Run sticky family parse + normalization
2. Enforce **auto-invariants** (phones kept, no Devanagari in names, no education-as-city, multi-person splits, honorific→title)
3. If `name.expected.json` exists beside `name.txt`, assert those mappings too

## Add a new biodata sample

1. Save OCR text as `my-case.txt`
2. (Optional) Copy `bhamre-family-marathi.expected.json` → `my-case.expected.json` and edit rules
3. Run `npm run test:biodata-fixtures` and fix code until green

Values in expected JSON may be plain strings or `/regex/i` patterns.
