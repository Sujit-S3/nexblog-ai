import crypto from 'crypto';
import User from '../models/user.model.js';
import bcryptjs from 'bcryptjs';
import { errorHandler } from '../utils/error.js';
import { issueSession, clearSession, publicUser } from '../utils/authSession.js';
import { verifyFirebaseIdToken } from '../utils/firebaseToken.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

export const authProviders = (req, res) => {
  res.json({
    email: true,
    google: Boolean(process.env.FIREBASE_PROJECT_ID),
    facebook: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_REDIRECT_URI),
    instagram: Boolean(process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET && process.env.INSTAGRAM_REDIRECT_URI),
  });
};

export const signup = async (req, res, next) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;
  if (!username || !email || !password) return next(errorHandler(400, 'All fields are required'));
  if (!EMAIL_RE.test(email)) return next(errorHandler(400, 'Please enter a valid email address'));
  if (!/^[a-z0-9_]{3,30}$/.test(username)) return next(errorHandler(400, 'Username must be 3-30 lowercase letters, numbers or underscores'));
  if (String(password).length < 6) return next(errorHandler(400, 'Password must be at least 6 characters'));
  try {
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return next(errorHandler(400, existing.email === email
        ? 'This email address is already registered. Please sign in instead.'
        : 'This username is already taken. Please choose another username.'));
    }
    await new User({ username, email, password: bcryptjs.hashSync(password, 10) }).save();
    res.status(201).json('Signup successful');
  } catch (error) { next(error); }
};

export const signin = async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;
  if (!email || !password) return next(errorHandler(400, 'All fields are required'));
  try {
    const user = await User.findOne({ email });
    if (!user || !user.password || !bcryptjs.compareSync(password, user.password)) {
      return next(errorHandler(401, 'Invalid email or password'));
    }
    issueSession(res, user);
    res.status(200).json(publicUser(user));
  } catch (error) { next(error); }
};

export const signout = (req, res) => { clearSession(res); res.status(200).json('User has been signed out'); };

export const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return next(errorHandler(404, 'User not found'));
    res.status(200).json(publicUser(user));
  } catch (error) { next(error); }
};

async function uniqueUsername(base) {
  const root = (String(base || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'user');
  let candidate = root.length >= 3 ? root : `${root}user`;
  for (let i = 0; await User.exists({ username: candidate }); i += 1) {
    candidate = `${root}${crypto.randomInt(1000, 99999)}`;
    if (i > 20) throw new Error('Could not allocate username');
  }
  return candidate;
}

/** Find by provider id, else link by verified email, else create (no fake email/password). */
export async function findOrCreateSocialUser({ field, providerId, email, emailVerified, name, picture, usernameBase }) {
  let user = await User.findOne({ [field]: providerId });
  if (!user && email && emailVerified) user = await User.findOne({ email: email.toLowerCase() });
  if (user) {
    let changed = false;
    if (!user[field]) { user[field] = providerId; changed = true; }
    if (picture && (!user.profilePicture || user.profilePicture.includes('pixabay'))) { user.profilePicture = picture; changed = true; }
    if (changed) await user.save();
    return user;
  }
  user = new User({
    username: await uniqueUsername(usernameBase || name || email?.split('@')[0]),
    ...(email ? { email: email.toLowerCase() } : {}),
    ...(picture ? { profilePicture: picture } : {}),
    [field]: providerId,
  });
  await user.save();
  return user;
}

export const google = async (req, res, next) => {
  try {
    // Identity comes only from the verified token; body name/email/photo are never trusted.
    const claims = await verifyFirebaseIdToken(req.body.idToken);
    if (!claims.email || claims.email_verified !== true) {
      return next(errorHandler(401, 'Google account email is not verified'));
    }
    const user = await findOrCreateSocialUser({
      field: 'googleId', providerId: claims.sub, email: claims.email, emailVerified: true,
      name: claims.name, picture: claims.picture,
    });
    issueSession(res, user);
    res.status(200).json(publicUser(user));
  } catch (error) {
    if (error.statusCode) return next(errorHandler(error.statusCode, error.message));
    next(error);
  }
};

// ---- Meta (Facebook Login), server-side OAuth ----
const metaConfigured = () => process.env.META_APP_ID && process.env.META_APP_SECRET && process.env.META_REDIRECT_URI;
const graphVersion = () => process.env.META_GRAPH_VERSION || 'v21.0';
const stateCookie = (name, value) => [name, value, {
  httpOnly: true, path: '/api/auth', maxAge: 10 * 60 * 1000, sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
}];

export const metaStart = (req, res, next) => {
  if (!metaConfigured()) return next(errorHandler(503, 'Facebook sign-in is not configured'));
  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(...stateCookie('oauth_state_meta', state));
  const url = new URL(`https://www.facebook.com/${graphVersion()}/dialog/oauth`);
  url.searchParams.set('client_id', process.env.META_APP_ID);
  url.searchParams.set('redirect_uri', process.env.META_REDIRECT_URI);
  url.searchParams.set('state', state);
  url.searchParams.set('scope', 'public_profile,email');
  res.redirect(url.toString());
};

export const metaCallback = async (req, res) => {
  const fail = (msg) => res.redirect(`${clientUrl()}/sign-in?authError=${encodeURIComponent(msg)}`);
  try {
    if (!metaConfigured()) return fail('Facebook sign-in is not configured');
    if (req.query.error) return fail('Facebook sign-in was cancelled');
    if (!req.query.code || !req.query.state || req.query.state !== req.cookies.oauth_state_meta) {
      return fail('Invalid Facebook sign-in state');
    }
    res.clearCookie('oauth_state_meta', { path: '/api/auth' });
    const tokenUrl = new URL(`https://graph.facebook.com/${graphVersion()}/oauth/access_token`);
    tokenUrl.searchParams.set('client_id', process.env.META_APP_ID);
    tokenUrl.searchParams.set('client_secret', process.env.META_APP_SECRET);
    tokenUrl.searchParams.set('redirect_uri', process.env.META_REDIRECT_URI);
    tokenUrl.searchParams.set('code', req.query.code);
    const tokenRes = await fetch(tokenUrl);
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) return fail('Facebook token exchange failed');
    const debugUrl = new URL(`https://graph.facebook.com/${graphVersion()}/debug_token`);
    debugUrl.searchParams.set('input_token', tokenData.access_token);
    debugUrl.searchParams.set('access_token', `${process.env.META_APP_ID}|${process.env.META_APP_SECRET}`);
    const debug = (await (await fetch(debugUrl)).json()).data || {};
    const expired = debug.expires_at && debug.expires_at * 1000 < Date.now();
    if (!debug.is_valid || String(debug.app_id) !== String(process.env.META_APP_ID) || expired) {
      return fail('Facebook token validation failed');
    }
    const meRes = await fetch(`https://graph.facebook.com/${graphVersion()}/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(tokenData.access_token)}`);
    const profile = await meRes.json();
    if (!meRes.ok || !profile.id) return fail('Could not load Facebook profile');
    const user = await findOrCreateSocialUser({
      field: 'metaId', providerId: String(profile.id),
      email: profile.email || null, emailVerified: Boolean(profile.email),
      name: profile.name, picture: profile.picture?.data?.url,
    });
    issueSession(res, user);
    return res.redirect(`${clientUrl()}/ai-workspace`);
  } catch { return fail('Facebook sign-in failed'); }
};

// ---- Instagram Login (Instagram API with Instagram Login) ----
const igConfigured = () => process.env.INSTAGRAM_APP_ID && process.env.INSTAGRAM_APP_SECRET && process.env.INSTAGRAM_REDIRECT_URI;

export const instagramStart = (req, res, next) => {
  if (!igConfigured()) return next(errorHandler(503, 'Instagram sign-in is not configured'));
  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(...stateCookie('oauth_state_instagram', state));
  const url = new URL('https://www.instagram.com/oauth/authorize');
  url.searchParams.set('client_id', process.env.INSTAGRAM_APP_ID);
  url.searchParams.set('redirect_uri', process.env.INSTAGRAM_REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'instagram_business_basic');
  url.searchParams.set('state', state);
  res.redirect(url.toString());
};

export const instagramCallback = async (req, res) => {
  const fail = (msg) => res.redirect(`${clientUrl()}/sign-in?authError=${encodeURIComponent(msg)}`);
  try {
    if (!igConfigured()) return fail('Instagram sign-in is not configured');
    if (req.query.error) return fail('Instagram sign-in was cancelled');
    if (!req.query.code || !req.query.state || req.query.state !== req.cookies.oauth_state_instagram) {
      return fail('Invalid Instagram sign-in state');
    }
    res.clearCookie('oauth_state_instagram', { path: '/api/auth' });
    const tokenRes = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.INSTAGRAM_APP_ID,
        client_secret: process.env.INSTAGRAM_APP_SECRET,
        grant_type: 'authorization_code',
        redirect_uri: process.env.INSTAGRAM_REDIRECT_URI,
        code: String(req.query.code).replace(/#_$/, ''),
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) return fail('Instagram token exchange failed');
    const meRes = await fetch(`https://graph.instagram.com/me?fields=id,username,account_type&access_token=${encodeURIComponent(tokenData.access_token)}`);
    const profile = await meRes.json();
    if (!meRes.ok || !profile.id) return fail('Could not load Instagram profile');
    const user = await findOrCreateSocialUser({
      field: 'instagramId', providerId: String(profile.id),
      email: null, emailVerified: false, name: profile.username, usernameBase: profile.username,
    });
    issueSession(res, user);
    return res.redirect(`${clientUrl()}/ai-workspace`);
  } catch { return fail('Instagram sign-in failed'); }
};
