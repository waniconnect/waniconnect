import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly resend: Resend;
  private readonly logger = new Logger(EmailService.name);
  private readonly fromAddress: string;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY environment variable is not set');
    }
    this.resend = new Resend(apiKey);
    this.fromAddress = process.env.RESEND_FROM_EMAIL || 'noreply@auth.waniconnect.com';
  }

  async sendOtpEmail(to: string, code: string): Promise<void> {
    try {
      const { error } = await this.resend.emails.send({
        from: `Wani Connect <${this.fromAddress}>`,
        to,
        subject: 'Your Wani Connect verification code',
        html: `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Verify your email – Wani Connect</title>
          </head>
          <body style="margin:0;padding:0;background-color:#F7F7F8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#F7F7F8;padding:48px 16px;">
              <tr>
                <td align="center">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:520px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">

                    <!-- Header -->
                    <tr>
                      <td style="background:linear-gradient(135deg,#6C5CE7 0%,#a29bfe 100%);padding:36px 40px 32px;text-align:center;">
                        <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.75);">Wani Connect</p>
                        <h1 style="margin:12px 0 0;font-size:26px;font-weight:700;color:#FFFFFF;letter-spacing:-0.5px;">Verify your email</h1>
                      </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                      <td style="padding:40px 40px 32px;">
                        <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:#4B5563;">
                          Use the one-time code below to complete your verification. This code expires in <strong style="color:#1F2937;">10 minutes</strong>.
                        </p>

                        <!-- OTP Block -->
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td align="center" style="padding:0 0 28px;">
                              <div style="display:inline-block;background:#F3F0FF;border:1.5px solid #DDD6FE;border-radius:12px;padding:20px 40px;">
                                <span style="font-size:38px;font-weight:800;letter-spacing:12px;color:#6C5CE7;font-variant-numeric:tabular-nums;">${code}</span>
                              </div>
                            </td>
                          </tr>
                        </table>

                        <p style="margin:0;font-size:13px;line-height:1.6;color:#9CA3AF;">
                          If you didn&rsquo;t request this, you can safely ignore this email. Your account remains secure.
                        </p>
                      </td>
                    </tr>

                    <!-- Divider -->
                    <tr>
                      <td style="padding:0 40px;">
                        <div style="height:1px;background-color:#F3F4F6;"></div>
                      </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                      <td style="padding:24px 40px 32px;text-align:center;">
                        <p style="margin:0;font-size:12px;color:#D1D5DB;">
                          &copy; ${new Date().getFullYear()} Wani Connect &nbsp;&middot;&nbsp; All rights reserved
                        </p>
                      </td>
                    </tr>

                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
      });

      if (error) {
        this.logger.error('Resend API error', error);
        throw new InternalServerErrorException('Failed to send OTP email');
      }
    } catch (err) {
      this.logger.error('Failed to send OTP email', err);
      throw new InternalServerErrorException('Failed to send OTP email');
    }
  }

  async sendPasswordResetEmail(to: string, code: string): Promise<void> {
    try {
      const { error } = await this.resend.emails.send({
        from: `Wani Connect <${this.fromAddress}>`,
        to,
        subject: 'Reset your Wani Connect password',
        html: `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Reset your password – Wani Connect</title>
          </head>
          <body style="margin:0;padding:0;background-color:#F7F7F8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#F7F7F8;padding:48px 16px;">
              <tr>
                <td align="center">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:520px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
                    <tr>
                      <td style="background:linear-gradient(135deg,#6C5CE7 0%,#a29bfe 100%);padding:36px 40px 32px;text-align:center;">
                        <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.75);">Wani Connect</p>
                        <h1 style="margin:12px 0 0;font-size:26px;font-weight:700;color:#FFFFFF;letter-spacing:-0.5px;">Reset your password</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:40px 40px 32px;">
                        <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:#4B5563;">
                          We received a request to reset your password. Use the one-time code below. It expires in <strong style="color:#1F2937;">10 minutes</strong>.
                        </p>
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td align="center" style="padding:0 0 28px;">
                              <div style="display:inline-block;background:#F3F0FF;border:1.5px solid #DDD6FE;border-radius:12px;padding:20px 40px;">
                                <span style="font-size:38px;font-weight:800;letter-spacing:12px;color:#6C5CE7;font-variant-numeric:tabular-nums;">${code}</span>
                              </div>
                            </td>
                          </tr>
                        </table>
                        <p style="margin:0;font-size:13px;line-height:1.6;color:#9CA3AF;">
                          If you did not request a password reset, you can safely ignore this email. Your account remains secure.
                        </p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:0 40px;">
                        <div style="height:1px;background-color:#F3F4F6;"></div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:24px 40px 32px;text-align:center;">
                        <p style="margin:0;font-size:12px;color:#D1D5DB;">
                          &copy; ${new Date().getFullYear()} Wani Connect &nbsp;&middot;&nbsp; All rights reserved
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
      });

      if (error) {
        this.logger.error('Resend API error (password reset)', error);
        throw new InternalServerErrorException('Failed to send password reset email');
      }
    } catch (err) {
      this.logger.error('Failed to send password reset email', err);
      throw new InternalServerErrorException('Failed to send password reset email');
    }
  }

  async sendInviteOtpEmail(to: string, code: string): Promise<void> {
    try {
      const { error } = await this.resend.emails.send({
        from: `Wani Connect <${this.fromAddress}>`,
        to,
        subject: 'Your Wani Connect invite verification code',
        html: `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Invite verification – Wani Connect</title>
          </head>
          <body style="margin:0;padding:0;background-color:#F7F7F8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#F7F7F8;padding:48px 16px;">
              <tr>
                <td align="center">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:520px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
                    <tr>
                      <td style="background:linear-gradient(135deg,#6C5CE7 0%,#a29bfe 100%);padding:36px 40px 32px;text-align:center;">
                        <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.75);">Wani Connect</p>
                        <h1 style="margin:12px 0 0;font-size:26px;font-weight:700;color:#FFFFFF;letter-spacing:-0.5px;">Verify invite</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:40px 40px 32px;">
                        <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:#4B5563;">
                          Use the one-time code below to continue accepting your profile invite. This code expires in <strong style="color:#1F2937;">10 minutes</strong>.
                        </p>
                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td align="center" style="padding:0 0 28px;">
                              <div style="display:inline-block;background:#F3F0FF;border:1.5px solid #DDD6FE;border-radius:12px;padding:20px 40px;">
                                <span style="font-size:38px;font-weight:800;letter-spacing:12px;color:#6C5CE7;font-variant-numeric:tabular-nums;">${code}</span>
                              </div>
                            </td>
                          </tr>
                        </table>
                        <p style="margin:0;font-size:13px;line-height:1.6;color:#9CA3AF;">
                          If this was not you, ignore this email.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
      });

      if (error) {
        this.logger.error('Resend API error (invite OTP)', error);
        throw new InternalServerErrorException('Failed to send invite OTP email');
      }
    } catch (err) {
      this.logger.error('Failed to send invite OTP email', err);
      throw new InternalServerErrorException('Failed to send invite OTP email');
    }
  }

  async sendCandidateInviteEmail(params: {
    to: string;
    inviteUrl: string;
    candidateName?: string | null;
    creatorName?: string | null;
    expiresAt?: Date;
  }): Promise<void> {
    const { to, inviteUrl, candidateName, creatorName, expiresAt } = params;
    const formattedExpiry = expiresAt
      ? expiresAt.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      : null;

    try {
      const { error } = await this.resend.emails.send({
        from: `Wani Connect <${this.fromAddress}>`,
        to,
        subject: 'You have been invited to Wani Connect',
        html: `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <title>Your Wani Connect invite</title>
          </head>
          <body style="margin:0;padding:0;background-color:#F7F7F8;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#F7F7F8;padding:48px 16px;">
              <tr>
                <td align="center">
                  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
                    <tr>
                      <td style="background:linear-gradient(135deg,#6C5CE7 0%,#a29bfe 100%);padding:36px 40px 32px;text-align:center;">
                        <p style="margin:0;font-size:11px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:rgba(255,255,255,0.75);">Wani Connect</p>
                        <h1 style="margin:12px 0 0;font-size:26px;font-weight:700;color:#FFFFFF;letter-spacing:-0.5px;">You are invited</h1>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:36px 40px 32px;">
                        <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#4B5563;">
                          ${candidateName ? `Hi <strong style="color:#1F2937;">${candidateName}</strong>,` : 'Hi,'}
                        </p>
                        <p style="margin:0 0 20px;font-size:15px;line-height:1.7;color:#4B5563;">
                          ${creatorName ? `<strong style="color:#1F2937;">${creatorName}</strong> has created a profile for you on Wani Connect.` : 'A profile has been created for you on Wani Connect.'}
                          Please complete your account setup using the secure link below.
                        </p>

                        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                          <tr>
                            <td align="center" style="padding:8px 0 18px;">
                              <a href="${inviteUrl}" style="display:inline-block;background:#6C5CE7;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:12px 22px;border-radius:10px;">
                                Open Invite & Set Password
                              </a>
                            </td>
                          </tr>
                        </table>

                        <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6B7280;">
                          If the button does not work, copy this link into your browser:
                        </p>
                        <p style="margin:0 0 20px;font-size:12px;line-height:1.6;word-break:break-all;color:#6C5CE7;">${inviteUrl}</p>

                        <p style="margin:0;font-size:13px;line-height:1.6;color:#9CA3AF;">
                          ${formattedExpiry ? `This invite link is valid until <strong style="color:#4B5563;">${formattedExpiry}</strong>.` : 'This invite link is time-limited for your security.'}
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
          </html>
        `,
      });

      if (error) {
        this.logger.error('Resend API error (candidate invite)', error);
        throw new InternalServerErrorException('Failed to send candidate invite email');
      }
    } catch (err) {
      this.logger.error('Failed to send candidate invite email', err);
      throw new InternalServerErrorException('Failed to send candidate invite email');
    }
  }
}

