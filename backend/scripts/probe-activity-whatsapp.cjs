/**
 * One-shot: send interest_received + mutual_match templates to a phone.
 * Usage (from backend/):
 *   node scripts/probe-activity-whatsapp.cjs 9198XXXXXXXX
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const phoneArg = String(process.argv[2] || '').replace(/\D/g, '');
if (!phoneArg) {
	console.error('Usage: node scripts/probe-activity-whatsapp.cjs 91XXXXXXXXXX');
	process.exit(1);
}

async function sendTemplate(name, language, components) {
	const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
	const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
	const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
	if (!token || !phoneNumberId) {
		throw new Error('Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID');
	}

	const url = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;
	const body = {
		messaging_product: 'whatsapp',
		to: phoneArg,
		type: 'template',
		template: {
			name,
			language: { code: language },
			components,
		},
	};

	console.log('\n=== Sending', name, '===');
	console.log(JSON.stringify(body, null, 2));

	const res = await fetch(url, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${token}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(body),
	});
	const text = await res.text();
	console.log('status', res.status);
	console.log(text);
	return res.ok;
}

async function main() {
	const interestName = (process.env.WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME || 'interest_received').trim();
	const interestLang = (process.env.WHATSAPP_INTEREST_RECEIVED_TEMPLATE_LANGUAGE || 'en').trim();
	const interestImage = (
		process.env.WHATSAPP_INTEREST_RECEIVED_HEADER_IMAGE_URL
		|| 'https://waniconnect.com/interest_received.png'
	).trim();

	const matchName = (process.env.WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME || 'mutual_match').trim();
	const matchLang = (process.env.WHATSAPP_MUTUAL_MATCH_TEMPLATE_LANGUAGE || 'en').trim();
	const matchImage = (
		process.env.WHATSAPP_MUTUAL_MATCH_HEADER_IMAGE_URL
		|| 'https://waniconnect.com/mutual_match.png'
	).trim();

	const interestOk = await sendTemplate(interestName, interestLang, [
		{
			type: 'header',
			parameters: [{ type: 'image', image: { link: interestImage } }],
		},
		{
			type: 'body',
			parameters: [
				{ type: 'text', parameter_name: 'first_name', text: 'Priya' },
				{ type: 'text', parameter_name: 'sender_name', text: 'Rohan' },
			],
		},
		{
			type: 'button',
			sub_type: 'url',
			index: '0',
			parameters: [{ type: 'text', text: 'notifications' }],
		},
	]);

	const matchOk = await sendTemplate(matchName, matchLang, [
		{
			type: 'header',
			parameters: [{ type: 'image', image: { link: matchImage } }],
		},
		{
			type: 'body',
			parameters: [
				{ type: 'text', parameter_name: 'first_name', text: 'Priya' },
				{ type: 'text', parameter_name: 'match_name', text: 'Rohan' },
				{ type: 'text', parameter_name: 'match_name_again', text: 'Rohan' },
			],
		},
		{
			type: 'button',
			sub_type: 'url',
			index: '0',
			parameters: [{ type: 'text', text: 'matches' }],
		},
	]);

	process.exit(interestOk && matchOk ? 0 : 2);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
