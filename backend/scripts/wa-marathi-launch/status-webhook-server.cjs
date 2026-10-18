/**
 * Local Meta WhatsApp status webhook (file log only — no DB, no sends).
 * Same JSONL shape as Nest WhatsAppWebhookService for blast joins.
 *
 *   node status-webhook-server.cjs
 *   # then cloudflared tunnel --url http://127.0.0.1:8799
 *   # register: node register-webhook-override.cjs --url=https://xxx.trycloudflare.com/webhook
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const VERIFY =
	process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN ||
	process.env.VERIFY_TOKEN ||
	'wani_wa_verify_2026';
const PORT = Number(process.env.PORT || 8799);
const LOG_DIR = path.join(__dirname, 'webhook-data');
const EVENTS = path.join(LOG_DIR, 'events.jsonl');
const STATUSES = path.join(LOG_DIR, 'statuses.jsonl');

fs.mkdirSync(LOG_DIR, { recursive: true });

function appendStatusRows(payload) {
	let n = 0;
	const entries = Array.isArray(payload?.entry) ? payload.entry : [];
	for (const entry of entries) {
		for (const change of entry?.changes || []) {
			const value = change?.value || {};
			const meta = value.metadata || {};
			for (const st of value.statuses || []) {
				const row = {
					at: new Date().toISOString(),
					wamid: String(st.id || ''),
					status: String(st.status || ''),
					recipient_id: String(st.recipient_id || ''),
					timestamp: st.timestamp ? String(st.timestamp) : undefined,
					conversation_id: st.conversation?.id
						? String(st.conversation.id)
						: undefined,
					conversation_origin: st.conversation?.origin?.type
						? String(st.conversation.origin.type)
						: undefined,
					pricing_model: st.pricing?.pricing_model
						? String(st.pricing.pricing_model)
						: undefined,
					category: st.pricing?.category
						? String(st.pricing.category)
						: undefined,
					errors: st.errors || undefined,
					phone_number_id: meta.phone_number_id
						? String(meta.phone_number_id)
						: undefined,
					display_phone_number: meta.display_phone_number
						? String(meta.display_phone_number)
						: undefined,
				};
				fs.appendFileSync(STATUSES, `${JSON.stringify(row)}\n`);
				n += 1;
				console.log(
					`status=${row.status} to=${row.recipient_id} wamid=${row.wamid.slice(0, 28)}…`,
				);
			}
		}
	}
	return n;
}

const server = http.createServer((req, res) => {
	const u = new URL(req.url, `http://localhost:${PORT}`);
	const isWebhookPath =
		u.pathname === '/' ||
		u.pathname === '/webhook' ||
		u.pathname === '/api/whatsapp/webhook';

	if (req.method === 'GET' && isWebhookPath) {
		if (u.searchParams.get('hub.mode') === 'subscribe') {
			const challenge = u.searchParams.get('hub.challenge') || '';
			const token = u.searchParams.get('hub.verify_token') || '';
			if (token === VERIFY) {
				res.writeHead(200, { 'Content-Type': 'text/plain' });
				res.end(challenge);
				console.log('Verified webhook challenge');
				return;
			}
			res.writeHead(403);
			res.end('bad verify token');
			return;
		}
		res.writeHead(200, { 'Content-Type': 'text/plain' });
		res.end('wani status webhook');
		return;
	}

	if (req.method === 'POST' && isWebhookPath) {
		let body = '';
		req.on('data', (c) => {
			body += c;
		});
		req.on('end', () => {
			let parsed = body;
			try {
				parsed = JSON.parse(body);
			} catch {
				/* keep raw */
			}
			fs.appendFileSync(
				EVENTS,
				`${JSON.stringify({ at: new Date().toISOString(), parsed })}\n`,
			);
			const n =
				typeof parsed === 'object' ? appendStatusRows(parsed) : 0;
			res.writeHead(200, { 'Content-Type': 'application/json' });
			res.end(JSON.stringify({ ok: true, statuses: n }));
		});
		return;
	}

	res.writeHead(404);
	res.end('no');
});

server.listen(PORT, '127.0.0.1', () => {
	console.log(`listening on ${PORT}`);
	console.log(`events → ${EVENTS}`);
	console.log(`statuses → ${STATUSES}`);
	console.log(`verify_token=${VERIFY}`);
});
