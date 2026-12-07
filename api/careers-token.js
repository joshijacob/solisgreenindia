// Lets staff signed in at /Login/ use the careers project without a second login.
// Vercel environment variable: CAREERS_SERVICE_ACCOUNT (service account JSON of studio-4915153616-f59af)
const crypto = require('crypto');
const { getStaff } = require('./_staff');

const CAREERS_PROJECT = 'studio-4915153616-f59af';
const ACCESS_MS = 4 * 60 * 60 * 1000; // same as the main session

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

  const staff = await getStaff(req);
  if (!staff) return res.status(401).json({ error: 'auth' });
  if (!staff.can('careers_admin')) return res.status(403).json({ error: 'permission' });

  try {
    const account = JSON.parse(process.env.CAREERS_SERVICE_ACCOUNT || '{}');
    if (account.project_id !== CAREERS_PROJECT || !account.client_email || !account.private_key) {
      return res.status(503).json({ error: 'not configured' });
    }
    const now = Math.floor(Date.now() / 1000);
    const part = o => Buffer.from(JSON.stringify(o)).toString('base64url');
    const unsigned = part({ alg: 'RS256', typ: 'JWT' }) + '.' + part({
      iss: account.client_email,
      sub: account.client_email,
      aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      iat: now,
      exp: now + 600,
      uid: 'hr-' + crypto.createHash('sha256').update(staff.email).digest('hex').slice(0, 32),
      claims: { hr: true, hr_until: Date.now() + ACCESS_MS } // checked by the careers rules
    });
    const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), account.private_key).toString('base64url');
    return res.status(200).json({ token: unsigned + '.' + signature });
  } catch (e) {
    console.error('careers-token failed');
    return res.status(503).json({ error: 'not configured' });
  }
};
