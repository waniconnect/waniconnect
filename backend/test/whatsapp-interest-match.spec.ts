import { WhatsAppService } from '../src/whatsapp/whatsapp.service';

describe('WhatsAppService interest + mutual match templates', () => {
	const originalEnv = { ...process.env };
	const originalFetch = global.fetch;

	beforeEach(() => {
		process.env = { ...originalEnv };
		process.env.NODE_ENV = 'test';
		process.env.WHATSAPP_ACCESS_TOKEN = 'token';
		process.env.WHATSAPP_PHONE_NUMBER_ID = 'phone-id';
		process.env.WHATSAPP_INTEREST_RECEIVED_TEMPLATE_NAME = 'interest_received';
		process.env.WHATSAPP_MUTUAL_MATCH_TEMPLATE_NAME = 'mutual_match';
		process.env.WHATSAPP_INTEREST_RECEIVED_HEADER_IMAGE_URL =
			'https://waniconnect.com/interest_received.png';
		process.env.WHATSAPP_MUTUAL_MATCH_HEADER_IMAGE_URL =
			'https://waniconnect.com/mutual_match.png';
		process.env.WHATSAPP_API_VERSION = 'v21.0';
		process.env.WHATSAPP_HEADER_IMAGE_MODE = 'link';
		global.fetch = jest.fn().mockResolvedValue({
			ok: true,
			text: async () => JSON.stringify({
				messages: [{ id: 'wamid.test', message_status: 'accepted' }],
			}),
		}) as unknown as typeof fetch;
	});

	afterEach(() => {
		process.env = { ...originalEnv };
		global.fetch = originalFetch;
	});

	it('sends interest_received with IMAGE header, body vars, and notifications button', async () => {
		const service = new WhatsAppService();
		await service.sendInterestReceived({
			toE164: '919999900001',
			firstName: 'Priya',
			senderName: 'Rohan',
		});

		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.name).toBe('interest_received');
		expect(body.template.components).toEqual([
			{
				type: 'header',
				parameters: [
					{
						type: 'image',
						image: { link: 'https://waniconnect.com/interest_received.png' },
					},
				],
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
	});

	it('sends mutual_match with match_name vars and matches button', async () => {
		const service = new WhatsAppService();
		await service.sendMutualMatch({
			toE164: '919999900002',
			firstName: 'Priya',
			matchName: 'Rohan',
		});

		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.name).toBe('mutual_match');
		expect(body.template.components).toEqual([
			{
				type: 'header',
				parameters: [
					{
						type: 'image',
						image: { link: 'https://waniconnect.com/mutual_match.png' },
					},
				],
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
	});

	it('rewrites multi-MB site header PNGs to CloudFront when S3_PUBLIC_BASE_URL is set', async () => {
		process.env.S3_PUBLIC_BASE_URL = 'https://dhnvn4fx8e5iv.cloudfront.net';
		const service = new WhatsAppService();
		await service.sendInterestReceived({
			toE164: '919999900001',
			firstName: 'Priya',
			senderName: 'Rohan',
		});

		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.components[0].parameters[0].image).toEqual({
			link: 'https://dhnvn4fx8e5iv.cloudfront.net/profile-photos/system/whatsapp-interest_received.png',
		});
	});
});
