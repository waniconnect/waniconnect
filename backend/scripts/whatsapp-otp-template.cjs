/**
 * Create or list WhatsApp Authentication (OTP) templates for production.
 *
 * Usage (from backend/):
 *   node scripts/whatsapp-otp-template.cjs create
 *   node scripts/whatsapp-otp-template.cjs list
 *   node scripts/whatsapp-otp-template.cjs send 9198XXXXXXXX
 */
const path = require('path');
const https = require('https');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
const wabaId = (process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '').trim();
const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
const templateName = (process.env.WHATSAPP_OTP_TEMPLATE_NAME || 'waniconnect_otp').trim();
const language = (process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE || 'en').trim();
const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();

function assertToken() {
	if (!token) {
		console.error('Missing WHATSAPP_ACCESS_TOKEN in backend/.env');
		process.exit(1);
	}
}

function graphRequest(method, requestPath, bodyObj) {
	const body = bodyObj ? JSON.stringify(bodyObj) : null;
	const options = {
		hostname: 'graph.facebook.com',
		path: requestPath,
		method,
		headers: {
			Authorization: `Bearer ${token}`,
			...(body
				? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
				: {}),
		},
	};

	return new Promise((resolve, reject) => {
		const req = https.request(options, (res) => {
			let data = '';
			res.on('data', (chunk) => { data += chunk; });
			res.on('end', () => {
				let json;
				try { json = JSON.parse(data || '{}'); } catch { json = { raw: data }; }
				resolve({ status: res.statusCode || 0, json });
			});
		});
		req.on('error', reject);
		if (body) req.write(body);
		req.end();
	});
}

async function createTemplate() {
	assertToken();
	if (!wabaId) {
		console.error('Missing WHATSAPP_BUSINESS_ACCOUNT_ID in backend/.env');
		process.exit(1);
	}

	const body = {
		name: templateName,
		language,
		category: 'AUTHENTICATION',
		components: [
			{ type: 'BODY', add_security_recommendation: true },
			{ type: 'FOOTER', code_expiration_minutes: 10 },
			{
				type: 'BUTTONS',
				buttons: [{ type: 'OTP', otp_type: 'COPY_CODE', text: 'Copy Code' }],
			},
		],
	};

	console.log(`Creating Authentication template "${templateName}" (${language})…`);
	const { status, json } = await graphRequest(
		'POST',
		`/${apiVersion}/${wabaId}/message_templates`,
		body,
	);
	console.log(JSON.stringify(json, null, 2));
	if (status < 200 || status >= 300) process.exit(1);

	console.log('\nNext:');
	console.log('1. Wait until status is APPROVED in WhatsApp Manager → Message templates.');
	console.log(`2. Set in .env: WHATSAPP_OTP_TEMPLATE_NAME=${templateName}`);
	console.log('3. Set WHATSAPP_FORCE_DEV_OTP=false and restart the backend.');
	console.log('4. Test: node scripts/whatsapp-otp-template.cjs send 91XXXXXXXXXX');
}

async function listTemplates() {
	assertToken();
	if (!wabaId) {
		console.error('Missing WHATSAPP_BUSINESS_ACCOUNT_ID in backend/.env');
		process.exit(1);
	}

	const { status, json } = await graphRequest(
		'GET',
		`/${apiVersion}/${wabaId}/message_templates?limit=50&fields=name,status,language,category`,
	);
	if (status < 200 || status >= 300) {
		console.error(JSON.stringify(json, null, 2));
		process.exit(1);
	}

	const rows = (json.data || []).map((t) => ({
		name: t.name,
		language: t.language,
		status: t.status,
		category: t.category,
	}));
	console.table(rows);

	const match = (json.data || []).find(
		(t) => t.name === templateName && t.language === language,
	);
	if (match) console.log(`\nFound ${templateName} (${language}): ${match.status}`);
	else console.log(`\nNo template named "${templateName}" with language "${language}" yet.`);
}

async function sendTest(toRaw) {
	assertToken();
	if (!phoneNumberId) {
		console.error('Missing WHATSAPP_PHONE_NUMBER_ID in backend/.env');
		process.exit(1);
	}
	if (!process.env.WHATSAPP_OTP_TEMPLATE_NAME?.trim()) {
		console.error('Set WHATSAPP_OTP_TEMPLATE_NAME in .env to your approved template name.');
		process.exit(1);
	}
	if (!toRaw) {
		console.error('Usage: node scripts/whatsapp-otp-template.cjs send 91XXXXXXXXXX');
		process.exit(1);
	}

	const to = String(toRaw).replace(/\D/g, '');
	const code = String(Math.floor(100000 + Math.random() * 900000));
	const body = {
		messaging_product: 'whatsapp',
		to,
		type: 'template',
		template: {
			name: templateName,
			language: { code: language },
			components: [
				{ type: 'body', parameters: [{ type: 'text', text: code }] },
				{
					type: 'button',
					sub_type: 'url',
					index: '0',
					parameters: [{ type: 'text', text: code }],
				},
			],
		},
	};

	console.log(`Sending OTP template "${templateName}" to +${to}…`);
	const { status, json } = await graphRequest(
		'POST',
		`/${apiVersion}/${phoneNumberId}/messages`,
		body,
	);
	console.log(JSON.stringify(json, null, 2));
	if (status >= 200 && status < 300) {
		console.log(`\nIf delivered, WhatsApp should show code: ${code}`);
	} else {
		process.exit(1);
	}
}

const cmd = process.argv[2] || 'list';
const arg = process.argv[3];

(async () => {
	if (cmd === 'create') await createTemplate();
	else if (cmd === 'list') await listTemplates();
	else if (cmd === 'send') await sendTest(arg);
	else {
		console.error('Unknown command. Use: create | list | send <e164digits>');
		process.exit(1);
	}
})().catch((err) => {
	console.error(err);
	process.exit(1);
});
