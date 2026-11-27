import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import type { H3Event } from 'h3';

export async function sendLoginCode(event: H3Event, email: string, code: string): Promise<void> {
	const { postboxAccessKeyId, postboxAccessKeySecret } = useRuntimeConfig(event);
	if (!postboxAccessKeyId || !postboxAccessKeySecret) {
		throw new Error('Postbox credentials are missing');
	}

	const client = new SESv2Client({
		region: 'ru-central1',
		endpoint: 'https://postbox.cloud.yandex.net',
		credentials: {
			accessKeyId: postboxAccessKeyId,
			secretAccessKey: postboxAccessKeySecret,
		},
		maxAttempts: 1,
	});

	try {
		await client.send(
			new SendEmailCommand({
				FromEmailAddress: 'Planoday <auth@planoday.ru>',
				Destination: { ToAddresses: [email] },
				Content: {
					Simple: {
						Subject: { Charset: 'UTF-8', Data: 'Код входа в Planoday' },
						Body: {
							Text: {
								Charset: 'UTF-8',
								Data: `Код входа в Planoday: ${code}\n\nКод действует 10 минут. Если вы его не запрашивали, проигнорируйте это письмо.`,
							},
						},
					},
				},
			}),
			{ abortSignal: AbortSignal.timeout(10_000) },
		);
	} finally {
		client.destroy();
	}
}
