import app from '../hono/hono';
import emailService from '../service/email-service';
import result from '../model/result';
import userContext from '../security/user-context';
import attService from '../service/att-service';
import telegramService from '../service/telegram-service';
import { EMAIL_VIEWER_CSP } from '../template/email-viewer';

app.get('/email/view/:token', async (c) => {
	const content = await telegramService.getEmailContent(c, c.req.param());
	c.header('Cache-Control', 'no-store');
	c.header('Content-Security-Policy', EMAIL_VIEWER_CSP);
	c.header('Referrer-Policy', 'no-referrer');
	c.header('X-Content-Type-Options', 'nosniff');
	return c.html(content);
});

app.get('/email/list', async (c) => {
	const data = await emailService.list(c, c.req.query(), userContext.getUserId(c));
	return c.json(result.ok(data));
});

app.get('/email/latest', async (c) => {
	const list = await emailService.latest(c, c.req.query(), userContext.getUserId(c));
	return c.json(result.ok(list));
});

app.get('/email/content', async (c) => {
	const data = await emailService.content(c, c.req.query(), userContext.getUserId(c));
	return c.json(result.ok(data));
});

app.delete('/email/delete', async (c) => {
	await emailService.delete(c, c.req.query(), userContext.getUserId(c));
	return c.json(result.ok());
});

app.get('/email/attList', async (c) => {
	const attList = await attService.list(c, c.req.query(), userContext.getUserId(c));
	return c.json(result.ok(attList));
});

app.post('/email/send', async (c) => {
	const email = await emailService.send(c, await c.req.json(), userContext.getUserId(c));
	return c.json(result.ok(email));
});

app.put('/email/read', async (c) => {
	const params = await c.req.json();
	if (Array.isArray(params?.emailIds)) c.set('readBatchSize', params.emailIds.length);
	await emailService.read(c, params, userContext.getUserId(c));
	return c.json(result.ok());
})

