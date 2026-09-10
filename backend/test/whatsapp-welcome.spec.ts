import { WhatsAppService } from '../src/whatsapp/whatsapp.service';

describe('WhatsAppService welcome templates', () => {
	const originalEnv = { ...process.env };
	const originalFetch = global.fetch;

	beforeEach(() => {
		process.env = { ...originalEnv };
		process.env.NODE_ENV = 'test';
		process.env.WHATSAPP_ACCESS_TOKEN = 'token';
		process.env.WHATSAPP_PHONE_NUMBER_ID = 'phone-id';
		process.env.WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME = 'welcome_candidate';
		process.env.WHATSAPP_WELCOME_CREATOR_TEMPLATE_NAME = 'welcome_creator';
		process.env.WHATSAPP_WELCOME_HEADER_IMAGE_URL = 'https://waniconnect.com/welcome_image.png';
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

	it('resolves welcome header image from S3/CloudFront when env unset', () => {
		delete process.env.WHATSAPP_WELCOME_HEADER_IMAGE_URL;
		process.env.S3_PUBLIC_BASE_URL = 'https://dhnvn4fx8e5iv.cloudfront.net';
		const service = new WhatsAppService();
		expect(service.resolveWelcomeHeaderImageUrl()).toBe(
			'https://dhnvn4fx8e5iv.cloudfront.net/profile-photos/system/whatsapp-welcome_image.png',
		);
	});

	it('sends candidate welcome with IMAGE header, first_name, and home button', async () => {
		const service = new WhatsAppService();
		await service.sendCandidateWelcome({
			toE164: '919999900001',
			firstName: 'Priya',
		});

		expect(global.fetch).toHaveBeenCalledTimes(1);
		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.name).toBe('welcome_candidate');
		expect(body.template.components).toEqual([
			{
				type: 'header',
				parameters: [
					{
						type: 'image',
						image: { link: 'https://waniconnect.com/welcome_image.png' },
					},
				],
			},
			{
				type: 'body',
				parameters: [
					{
						type: 'text',
						parameter_name: 'first_name',
						text: 'Priya',
					},
				],
			},
			{
				type: 'button',
				sub_type: 'url',
				index: '0',
				parameters: [{ type: 'text', text: 'home' }],
			},
		]);
	});

	it('sends creator welcome with first_name, candidate_name, and home button', async () => {
		const service = new WhatsAppService();
		await service.sendCreatorWelcome({
			toE164: '919999900002',
			firstName: 'Suresh',
			candidateName: 'Priya',
		});

		const [, init] = (global.fetch as jest.Mock).mock.calls[0];
		const body = JSON.parse(init.body);
		expect(body.template.name).toBe('welcome_creator');
		expect(body.template.components).toEqual([
			{
				type: 'header',
				parameters: [
					{
						type: 'image',
						image: { link: 'https://waniconnect.com/welcome_image.png' },
					},
				],
			},
			{
				type: 'body',
				parameters: [
					{ type: 'text', parameter_name: 'first_name', text: 'Suresh' },
					{ type: 'text', parameter_name: 'candidate_name', text: 'Priya' },
				],
			},
			{
				type: 'button',
				sub_type: 'url',
				index: '0',
				parameters: [{ type: 'text', text: 'home' }],
			},
		]);
	});

	it('uses local bypass when welcome template is not configured outside production', async () => {
		delete process.env.WHATSAPP_WELCOME_CANDIDATE_TEMPLATE_NAME;
		const service = new WhatsAppService();
		const result = await service.sendCandidateWelcome({
			toE164: '919999900001',
			firstName: 'Priya',
		});
		expect(result.usedDevBypass).toBe(true);
		expect(global.fetch).not.toHaveBeenCalled();
	});
});
