import nodemailer from 'nodemailer';

export interface EmailProviderStatus {
  configured: boolean;
  provider: 'smtp' | 'resend' | 'none';
}

export interface PasswordResetEmailParams {
  to: string;
  name: string;
  resetUrl: string;
  expiresMinutes: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hasValidEnvValue(val: string | undefined): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('MY_') || trimmed.startsWith('YOUR_')) return false;
  return true;
}

export function getEmailProviderStatus(): EmailProviderStatus {
  const emailFrom = process.env.EMAIL_FROM;

  if (
    hasValidEnvValue(process.env.SMTP_HOST) &&
    hasValidEnvValue(process.env.SMTP_PORT) &&
    hasValidEnvValue(process.env.SMTP_USER) &&
    hasValidEnvValue(process.env.SMTP_PASS) &&
    hasValidEnvValue(emailFrom)
  ) {
    return { configured: true, provider: 'smtp' };
  }

  if (hasValidEnvValue(process.env.RESEND_API_KEY) && hasValidEnvValue(emailFrom)) {
    return { configured: true, provider: 'resend' };
  }

  return { configured: false, provider: 'none' };
}

export async function sendPasswordResetEmail(params: PasswordResetEmailParams): Promise<void> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    throw new Error('EMAIL_PROVIDER_NOT_CONFIGURED');
  }

  const from = process.env.EMAIL_FROM!.trim();
  const safeName = escapeHtml(params.name || 'there');
  const safeUrl = escapeHtml(params.resetUrl);
  const subject = 'Reset your StyleAI password';

  const textBody = [
    `Hi ${params.name || 'there'},`,
    '',
    'We received a request to reset your StyleAI account password.',
    `Use the link below within ${params.expiresMinutes} minutes to choose a new password:`,
    params.resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email and your password will remain unchanged.',
    '',
    '— The StyleAI Team',
  ].join('\n');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #231F1D; background: #FAF7F2; padding: 32px;">
      <div style="max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E5DACB; border-radius: 16px; padding: 32px;">
        <h1 style="font-family: Georgia, serif; font-size: 24px; margin: 0 0 12px 0; color: #231F1D;">StyleAI</h1>
        <p style="font-size: 14px; line-height: 1.6; color: #362F2B;">Hi ${safeName},</p>
        <p style="font-size: 14px; line-height: 1.6; color: #362F2B;">
          We received a request to reset your StyleAI password. Click the button below within
          <strong>${params.expiresMinutes} minutes</strong> to choose a new password. This link can only be used once.
        </p>
        <p style="margin: 24px 0;">
          <a href="${safeUrl}" style="display: inline-block; background: #231F1D; color: #FAF7F2; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 12px; line-height: 1.5; color: #6E655E;">
          If you did not request a password reset, you can safely ignore this email. Your existing password will remain unchanged.
        </p>
      </div>
    </div>
  `.trim();

  if (status.provider === 'smtp') {
    const port = Number(process.env.SMTP_PORT);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE.toLowerCase() === 'true'
        : port === 465;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    await transporter.sendMail({
      from,
      to: params.to,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return;
  }

  if (status.provider === 'resend') {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!response.ok) {
      throw new Error(`EMAIL_DELIVERY_HTTP_${response.status}`);
    }
  }
}
