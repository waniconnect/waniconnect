/**
 * Join webhook statuses.jsonl with recipients Excel (analysis only).
 *
 *   node summarize-statuses.cjs
 *   node summarize-statuses.cjs --statuses=webhook-data/statuses.jsonl --xlsx=recipients-1000.xlsx
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function argValue(args, key) {
	const hit = args.find((a) => a.startsWith(`${key}=`));
	return hit ? hit.slice(key.length + 1) : null;
}

function loadStatuses(file) {
	if (!fs.existsSync(file)) return [];
	return fs
		.readFileSync(file, 'utf8')
		.split(/\r?\n/)
		.filter(Boolean)
		.map((line) => {
			try {
				return JSON.parse(line);
			} catch {
				return null;
			}
		})
		.filter(Boolean);
}

function readExcelPhones(xlsx) {
	const py = `
import openpyxl, json
wb = openpyxl.load_workbook(${JSON.stringify(xlsx)}, data_only=True)
ws = wb.active
headers = [c.value for c in next(ws.iter_rows(min_row=1, max_row=1))]
rows = []
for r in ws.iter_rows(min_row=2, values_only=True):
    d = dict(zip(headers, r))
    rows.append({
      'phone': str(d.get('phone_e164') or '').strip(),
      'wamid': str(d.get('wa_message_id') or '').strip(),
      'status': str(d.get('status') or '').strip(),
    })
print(json.dumps(rows))
`;
	const r = spawnSync('python', ['-c', py], {
		encoding: 'utf8',
		maxBuffer: 20 * 1024 * 1024,
	});
	if (r.status !== 0) {
		throw new Error(r.stderr || r.stdout || 'python excel read failed');
	}
	return JSON.parse(r.stdout);
}

function main() {
	const args = process.argv.slice(2);
	const statusesFile =
		argValue(args, '--statuses') ||
		path.join(__dirname, 'webhook-data', 'statuses.jsonl');
	const xlsx =
		argValue(args, '--xlsx') ||
		path.join(__dirname, 'recipients-1000.xlsx');

	const events = loadStatuses(statusesFile);
	const byWamid = new Map();
	const byPhone = new Map();
	const counts = {};

	for (const e of events) {
		const st = String(e.status || '').toLowerCase();
		counts[st] = (counts[st] || 0) + 1;
		if (e.wamid) {
			const prev = byWamid.get(e.wamid) || [];
			prev.push(e);
			byWamid.set(e.wamid, prev);
		}
		if (e.recipient_id) {
			const phone = String(e.recipient_id).replace(/\D/g, '');
			const prev = byPhone.get(phone) || new Set();
			prev.add(st);
			byPhone.set(phone, prev);
		}
	}

	let excel = [];
	try {
		excel = readExcelPhones(xlsx);
	} catch (err) {
		console.warn('Excel join skipped:', err.message);
	}

	const delivered = [];
	const failed = [];
	const sentOnly = [];
	const noWebhook = [];

	for (const row of excel) {
		const wamid = row.wamid;
		const eventsFor = wamid ? byWamid.get(wamid) || [] : [];
		const statuses = new Set(eventsFor.map((e) => String(e.status).toLowerCase()));
		const phone = String(row.phone || '').replace(/\D/g, '');
		if (statuses.has('failed')) failed.push(phone);
		else if (statuses.has('delivered') || statuses.has('read')) delivered.push(phone);
		else if (statuses.has('sent')) sentOnly.push(phone);
		else if (wamid) noWebhook.push(phone);
	}

	const out = {
		statuses_file: statusesFile,
		raw_event_rows: events.length,
		status_counts: counts,
		unique_wamids: byWamid.size,
		unique_recipients: byPhone.size,
		excel_rows: excel.length,
		excel_join: {
			delivered_or_read: delivered.length,
			failed: failed.length,
			sent_not_delivered: sentOnly.length,
			api_accepted_no_webhook_yet: noWebhook.length,
		},
		failed_phones_sample: failed.slice(0, 50),
		sent_not_delivered_sample: sentOnly.slice(0, 50),
	};

	const reportPath = path.join(__dirname, 'status-summary.json');
	fs.writeFileSync(reportPath, JSON.stringify(out, null, 2));
	console.log(JSON.stringify(out, null, 2));
	console.log('\nWrote', reportPath);
}

main();
