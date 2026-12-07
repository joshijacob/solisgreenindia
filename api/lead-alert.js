// Emails a lead alert from the server, so no mail password is ever public.
// Vercel environment variables:
//   ALERT_GMAIL_USER          Gmail address that sends the alerts
//   ALERT_GMAIL_APP_PASSWORD  16-letter App Password for that address
//   ALERT_EMAIL_TO            where alerts go (optional; defaults to ALERT_GMAIL_USER)

const { getStaff } = require('./_staff');
const { sendMail } = require('./_mail');

const ALLOWED_ORIGINS = ['https://www.solisgreenindia.in', 'https://solisgreenindia.in'];
const ACTIONS = {
  call_click: 'Phone Call Clicked',
  whatsapp_click: 'WhatsApp Chat Inquiry',
  form_submit: 'Quote Form Submitted'
};
const EMAIL = /^[^\s<>@,;:"]+@[^\s<>@,;:"]+\.[a-z]{2,}$/i;

// Best effort only: each server instance keeps its own count.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 8;
const recent = new Map();

function overLimit(ip, now) {
  if (recent.size > 5000) recent.clear();
  const hits = (recent.get(ip) || []).filter(t => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  return hits.length > MAX_PER_WINDOW;
}

// Plain text only: drop control characters and keep within a size limit.
function safe(value, max) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .trim()
    .slice(0, max);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const isTest = body.type === 'test';
  if (!isTest && !Object.prototype.hasOwnProperty.call(ACTIONS, body.type)) {
    return res.status(400).json({ error: 'type' });
  }
  const origin = req.headers.origin || '';
  if (!isTest && !ALLOWED_ORIGINS.includes(origin)) {
    return res.status(403).json({ error: 'origin' });
  }
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (overLimit(ip, Date.now())) return res.status(429).json({ error: 'limit' });

  if (isTest) {
    if (!(await getStaff(req))) return res.status(401).json({ error: 'auth' });
  }

  const user = (process.env.ALERT_GMAIL_USER || '').trim();
  const pass = (process.env.ALERT_GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const to = (process.env.ALERT_EMAIL_TO || user).trim();
  if (!EMAIL.test(user) || !EMAIL.test(to) || !pass) return res.status(503).json({ error: 'not configured' });

  const time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const location = safe(body.location, 120);
  let subject, text;
  if (isTest) {
    subject = 'Solis lead alert test';
    text = `This is a test from the Analytics page.\nLead alert emails are working.\n\nTime: ${time}`;
  } else {
    const campaign = body.campaign && body.campaign !== 'Organic / Direct' ? ` (${safe(body.campaign, 120)})` : '';
    subject = `New lead: ${ACTIONS[body.type]}${location ? ' - ' + location : ''}`;
    text = [
      `Action:   ${ACTIONS[body.type]}`,
      `Location: ${location}`,
      `Page:     ${safe(body.title, 160)}`,
      `Source:   ${safe(body.source, 80)}${campaign}`,
      body.term ? `Keyword:  ${safe(body.term, 120)}` : null,
      `Detail:   ${safe(body.details, 300)}`,
      `Device:   ${safe(body.device, 30)}`,
      `Time:     ${time}`,
      `Page URL: https://www.solisgreenindia.in${safe(body.url, 200)}`,
      '',
      'Full details: https://www.solisgreenindia.in/leads/'
    ].filter(line => line !== null).join('\n');
  }

  try {
    await sendMail({ user, pass, to, subject, text });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('lead-alert email failed:', e.message);
    return res.status(502).json({ ok: false });
  }
};
