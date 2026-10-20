import settingService from './setting-service';
import mailLinkService from './mail-link-service';
import domainUtils from '../utils/domain-uitls';

function escapeHtml(value) {
	return String(value ?? '').replace(/[&<>"']/g, ch => ({
		'&': '&amp;',
		'<': '&lt;',
		'>': '&gt;',
		'"': '&quot;',
		"'": '&#39;'
	}[ch]));
}

const pushplusService = {

	async sendEmail(c, emailRow, settings, deliveryAccount) {

		try {

			const setting = settings || await settingService.query(c);
			const { pushplusStatus, pushplusToken, customDomain } = setting;

			// 0 = 开启，1 = 关闭
			if (Number(pushplusStatus) !== 0 || !pushplusToken) {
				return;
			}

			const subject = emailRow.subject || '(无主题)';
			const title = `新邮件：${subject}`.slice(0, 100);

			// 与 Telegram 共用 mailLinkService 签发的一次性查看令牌
			let viewOrigin = null;
			try {
				const url = new URL(domainUtils.toOssDomain(customDomain?.trim()));
				if (url.protocol === 'https:' && !url.username && !url.password) viewOrigin = url.origin;
			} catch { /* 未配置自定义域名时不生成链接，只推送摘要 */ }

			let link = '';
			if (viewOrigin) {
				try {
					const token = await mailLinkService.issue(c, emailRow, deliveryAccount);
					if (token) link = `${viewOrigin}/api/email/view/${token}`;
				} catch {
					console.error('生成 PushPlus 邮件查看链接失败');
				}
			}

			const content = `
				<div style="font-size:14px;line-height:1.7;color:#222">
					<p style="font-size:16px;font-weight:600;margin:0 0 10px">${escapeHtml(subject)}</p>
					<p style="margin:4px 0"><b>发件人：</b>${escapeHtml(emailRow.name || '')} &lt;${escapeHtml(emailRow.sendEmail || '')}&gt;</p>
					<p style="margin:4px 0"><b>收件人：</b>${escapeHtml(emailRow.toEmail || '')}</p>
					<p style="margin:4px 0"><b>时间：</b>${escapeHtml(emailRow.createTime || new Date().toISOString())}</p>
					${link ? `<p style="margin:14px 0 0"><a href="${escapeHtml(link)}">查看邮件</a></p>` : ''}
				</div>
			`;

			const res = await fetch('https://www.pushplus.plus/send', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					token: pushplusToken,
					title,
					content,
					template: 'html',
					channel: 'wechat'
				})
			});

			const data = await res.json().catch(() => null);

			if (!res.ok || data?.code !== 200) {
				console.error('PushPlus 推送失败', res.status, JSON.stringify(data));
			}

		} catch (e) {
			console.error('PushPlus 推送异常', e);
		}

	}

};

export default pushplusService;
