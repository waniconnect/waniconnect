/**
 * Register Meta WABA webhook override → our callback URL (no message sends).
 *
 * Usage:
 *   node register-webhook-override.cjs --url=https://waniconnect.com/api/whatsapp/webhook
 *   node register-webhook-override.cjs --url=https://xxxx.trycloudflare.com/webhook
 *
 * Meta will GET the URL with hub.challenge first — endpoint must be live.
 */
const fs = require('fs');
const path = require('path');

function loadEnv(file) {
	const out = { ...process.env };
	for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
		const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
		if (!m) continue;
		let v = m[2];
		if (
			(v.startsWith('"') && v.endsWith('"')) ||
			(v.startsWith("'") && v.endsWith("'"))
		) {
			v = v.slice(1, -1);
		}
		out[m[1]] = v;
	}
	return out;
}

function argValue(args, key) {
	const hit = args.find((a) => a.startsWith(`${key}=`));
	return hit ? hit.slice(key.length + 1) : null;
}

async function main() {
	const args = process.argv.slice(2);
	const url = argValue(args, '--url');
	if (!url || !/^https:\/\//i.test(url)) {
		console.error('Need --url=https://.../api/whatsapp/webhook (or tunnel /webhook)');
		process.exit(1);
	}

	const env = loadEnv(path.join(__dirname, '..', '..', '.env'));
	const token = env.WHATSAPP_ACCESS_TOKEN.trim();
	const waba = env.WHATSAPP_BUSINESS_ACCOUNT_ID.trim();
	const ver = (env.WHATSAPP_API_VERSION || 'v21.0').trim();
	const verify = (
		env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ||
		env.VERIFY_TOKEN ||
		'wani_wa_verify_2026'
	).trim();

	console.log('Preflight GET challenge simulation against callback…');
	const challenge = `wani_challenge_${Date.now()}`;
	const probe = new URL(url);
	probe.searchParams.set('hub.mode', 'subscribe');
	probe.searchParams.set('hub.verify_token', verify);
	probe.searchParams.set('hub.challenge', challenge);
	const pre = await fetch(probe.toString());
	const preText = await pre.text();
	console.log('preflight HTTP', pre.status, 'body=', preText.slice(0, 120));
	if (pre.status !== 200 || preText !== challenge) {
		console.error(
			'Callback failed verification preflight. Fix the endpoint, then retry.',
		);
		process.exit(2);
	}

	console.log('Ensuring app is subscribed to WABA (no override)…');
	const sub = await fetch(
		`https://graph.facebook.com/${ver}/${waba}/subscribed_apps`,
		{
			method: 'POST',
			headers: { Authorization: `Bearer ${token}` },
		},
	);
	console.log(
		'subscribe-base HTTP',
		sub.status,
		JSON.stringify(await sub.json().catch(() => ({}))),
	);

	console.log('POSTing WABA subscribed_apps override_callback_uri…');
	const res = await fetch(
		`https://graph.facebook.com/${ver}/${waba}/subscribed_apps`,
		{
			method: 'POST',
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				override_callback_uri: url,
				verify_token: verify,
			}),
		},
	);
	const json = await res.json().catch(() => ({}));
	console.log('subscribe HTTP', res.status);
	console.log(JSON.stringify(json, null, 2));

	const check = await fetch(
		`https://graph.facebook.com/${ver}/${waba}/subscribed_apps`,
		{ headers: { Authorization: `Bearer ${token}` } },
	);
	const checkJson = await check.json().catch(() => ({}));
	console.log('\nsubscribed_apps now:');
	console.log(JSON.stringify(checkJson, null, 2));

	if (!res.ok) {
		console.error(
			'\nOverride failed. Usually the Meta App Dashboard has no primary webhook yet.\n' +
				'One-time fix (needs App Dashboard or WHATSAPP_APP_SECRET):\n' +
				'  1) developers.facebook.com → Wani Connect → WhatsApp → Configuration\n' +
				'  2) Callback URL = ' +
				url +
				'\n' +
				'  3) Verify token = ' +
				verify +
				'\n' +
				'  4) Subscribe webhook field: messages\n' +
				'See META-WEBHOOK-SETUP.md',
		);
		process.exit(1);
	}
	console.log('\nOK — Meta will send messages/status webhooks to', url);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
