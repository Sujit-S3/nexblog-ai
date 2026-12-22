import jwt from 'jsonwebtoken';
const CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cache = { certs: null, expiresAt: 0 };
/** Verify a Firebase ID token server-side. Identity is taken ONLY from the verified claims. */
export async function verifyFirebaseIdToken(idToken, { fetchImpl = fetch, projectId = process.env.FIREBASE_PROJECT_ID } = {}) {
  if (!projectId) throw Object.assign(new Error('Google sign-in is not configured (FIREBASE_PROJECT_ID missing)'), { statusCode: 503 });
  if (!idToken || typeof idToken !== 'string') throw Object.assign(new Error('idToken is required'), { statusCode: 400 });
  const decoded = jwt.decode(idToken, { complete: true });
  if (!decoded?.header?.kid) throw Object.assign(new Error('Invalid ID token'), { statusCode: 401 });
  if (!cache.certs || Date.now() > cache.expiresAt) {
    const res = await fetchImpl(CERTS_URL);
    if (!res.ok) throw Object.assign(new Error('Could not fetch Google signing certificates'), { statusCode: 502 });
    cache = { certs: await res.json(), expiresAt: Date.now() + 60 * 60 * 1000 };
  }
  const cert = cache.certs[decoded.header.kid];
  if (!cert) throw Object.assign(new Error('Unknown signing key'), { statusCode: 401 });
  try {
    return jwt.verify(idToken, cert, {
      algorithms: ['RS256'], audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    });
  } catch {
    throw Object.assign(new Error('Invalid or expired ID token'), { statusCode: 401 });
  }
}
export const _resetCertCache = () => { cache = { certs: null, expiresAt: 0 }; };
