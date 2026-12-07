// Shared check for API functions. Files starting with "_" are not public endpoints.
const PROJECT = 'studio-5037599641-c95bb';
const SUPER_ADMIN = 'solisgreenenergysolutions@gmail.com';

// Returns { email, can(permission) } for an active staff member, otherwise null.
// Firestore validates the token; its rules let a person read only their own record
// and only when signed in with Google, so a forged or foreign token gets 401/403 here.
async function getStaff(req) {
  try {
    const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return null;
    const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    const email = String(claims.email || '').toLowerCase();
    if (!email) return null;

    const resp = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/staff/${encodeURIComponent(email)}`,
      { headers: { Authorization: 'Bearer ' + token } });
    if (email === SUPER_ADMIN && (resp.ok || resp.status === 404)) {
      return { email, can: () => true };
    }
    if (!resp.ok) return null;
    const fields = (await resp.json()).fields || {};
    if (!fields.status || fields.status.stringValue !== 'active') return null;
    const perms = (fields.permissions && fields.permissions.mapValue && fields.permissions.mapValue.fields) || {};
    return { email, can: p => Boolean(perms[p] && perms[p].booleanValue === true) };
  } catch (e) {
    return null;
  }
}

module.exports = { getStaff };
