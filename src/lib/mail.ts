const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The branded email: logo, heading, text, then the 6-digit code or a button for the link on the last line. */
export function emailHtml(subject: string, text: string, code?: string): string {
  const base = (process.env.PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');
  const parts = text.split(/\n+/).filter(Boolean);
  const link = /^https?:\/\/\S+$/.test(parts[parts.length - 1] ?? '') ? parts.pop() : undefined;
  const p = parts.map((t) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#4A4E6E">${esc(t)}</p>`).join('');
  const box = code ? `<p style="margin:0 0 20px;padding:16px;border-radius:12px;background:#F7F5FF;text-align:center;font-size:34px;font-weight:700;letter-spacing:8px;color:#0E1540">${esc(code)}</p>` : '';
  const button = link ? `<p style="margin:8px 0 4px"><a href="${esc(link)}" style="display:inline-block;padding:14px 26px;border-radius:12px;background:#E8C766;color:#0A1030;font-size:16px;font-weight:700;text-decoration:none">Open Neptune Breaks</a></p>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head>
<body style="margin:0;background:#F7F5FF;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border-radius:18px">
<tr><td style="padding:28px 28px 8px"><a href="${esc(base)}"><img src="${esc(base)}/brand/email-logo.png" width="158" height="60" alt="Neptune Breaks" style="display:block;border:0;font-size:20px;font-weight:700;color:#0E1540"></a></td></tr>
<tr><td style="padding:14px 28px 26px"><h1 style="margin:0 0 14px;font-size:23px;line-height:1.25;color:#0E1540">${esc(subject)}</h1>${box}${p}${button}</td></tr></table>
<p style="margin:16px 0 0;font-size:12.5px;color:#5B5F7A">Neptune Breaks. Live card breaks and graded singles.</p>
</td></tr></table></body></html>`;
}

/** Sends an email through Resend. Without RESEND_API_KEY the message goes to the server log instead. */
export async function sendEmail(to: string, subject: string, text: string, code?: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email → ${to}] ${subject}`);
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text, html: emailHtml(subject, text, code) }),
  });
  if (!r.ok) throw new Error('Email could not be sent');
}
