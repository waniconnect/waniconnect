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
		global.fetch = jest.fn().mockResolvedValue({
			ok: true,
			text: async () => '',
		}) as unknown as typeof fetch;
	});

	afterEach(() => {
		process.env = { ...originalEnv };
		global.fetch = originalFetch;
	});

	it('sends interest_received with IMAGE header and named body vars', async () => {
		const service = new WhatsAppService();
		await service.sendInterestReceived({
			toE164: '919999900001',
			firstName: 'Priya',
			senderName: 'Rohan',
		});

		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.name).toBe('interest_received');
		expect(body.template.components).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					type: 'header',
					parameters: [
						{
							type: 'image',
							image: { link: 'https://waniconnect.com/interest_received.png' },
						},
					],
				}),
				expect.objectContaining({
					type: 'body',
					parameters: [
						{ type: 'text', parameter_name: 'first_name', text: 'Priya' },
						{ type: 'text', parameter_name: 'sender_name', text: 'Rohan' },
					],
				}),
				expect.objectContaining({
					type: 'button',
					sub_type: 'url',
					parameters: [{ type: 'text', text: 'notifications' }],
				}),
			]),
		);
	});

	it('sends mutual_match with match_name and match_name_again', async () => {
		const service = new WhatsAppService();
		await service.sendMutualMatch({
			toE164: '919999900002',
			firstName: 'Priya',
			matchName: 'Rohan',
		});

		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.name).toBe('mutual_match');
		const bodyComponent = body.template.components.find(
			(c: { type: string }) => c.type === 'body',
		);
		expect(bodyComponent.parameters).toEqual([
			{ type: 'text', parameter_name: 'first_name', text: 'Priya' },
			{ type: 'text', parameter_name: 'match_name', text: 'Rohan' },
			{ type: 'text', parameter_name: 'match_name_again', text: 'Rohan' },
		]);
		const button = body.template.components.find(
			(c: { type: string }) => c.type === 'button',
		);
		expect(button.parameters[0].text).toBe('matches');
	});
});
