/**
 * List WhatsApp message templates (name/status/components).
 * Usage (from backend/): node scripts/list-whatsapp-templates.cjs
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const https = require('https');

const token = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
const wabaId = (process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '').trim();
const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();

function get(urlPath) {
	return new Promise((resolve, reject) => {
		const req = https.request(
			{
				hostname: 'graph.facebook.com',
				path: urlPath,
				method: 'GET',
				headers: { Authorization: `Bearer ${token}` },
			},
			(res) => {
				let data = '';
				res.on('data', (c) => { data += c; });
				res.on('end', () => {
					try {
						resolve({ status: res.statusCode, json: JSON.parse(data || '{}') });
					} catch {
						resolve({ status: res.statusCode, json: { raw: data } });
					}
				});
			},
		);
		req.on('error', reject);
		req.end();
	});
}

async function main() {
	if (!token || !wabaId) {
		console.error('Need WHATSAPP_ACCESS_TOKEN and WHATSAPP_BUSINESS_ACCOUNT_ID');
		process.exit(1);
	}

	const fields = 'name,status,language,category,components';
	const { status, json } = await get(
		`/${apiVersion}/${wabaId}/message_templates?limit=100&fields=${fields}`,
	);
	if (status < 200 || status >= 300) {
		console.error(JSON.stringify(json, null, 2));
		process.exit(1);
	}

	const wanted = new Set([
		'interest_received',
		'mutual_match',
		'welcome_candidate',
		'welcome_creator',
		'candidate_profile_invite',
		'family_manager_invite',
		'otp',
	]);

	const rows = (json.data || []).filter((t) => wanted.has(t.name));
	for (const t of rows) {
		console.log('\n====', t.name, t.language, t.status, t.category, '====');
		console.log(JSON.stringify(t.components, null, 2));
	}

	const missing = [...wanted].filter(
		(n) => !(json.data || []).some((t) => t.name === n && t.status === 'APPROVED'),
	);
	if (missing.length) {
		console.log('\nNot APPROVED / missing:', missing.join(', '));
	}
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
