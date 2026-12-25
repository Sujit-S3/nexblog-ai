import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

let app; let mongoServer; let User;
const realFetch = global.fetch;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret-key-for-auth-tests-1234';
  process.env.NODE_ENV = 'test';
  process.env.CLIENT_URL = 'http://localhost:5173';
  process.env.ALLOWED_ORIGINS = 'https://client.example.com';
  process.env.DISABLE_SEMANTIC_CACHE = 'true';
  delete process.env.META_APP_ID; delete process.env.INSTAGRAM_APP_ID;
  app = (await import('../../index.js')).default;
  User = (await import('../../src/models/user.model.js')).default;
  await mongoose.connect(process.env.MONGO);
}, 120000);

afterAll(async () => {
  global.fetch = realFetch;
  await mongoose.connection.close();
  if (mongoServer) await mongoServer.stop();
});
afterEach(() => { global.fetch = realFetch; });

describe('email/password auth', () => {
  test('signup -> signin -> me -> signout', async () => {
    const agent = request.agent(app);
    expect((await agent.post('/api/auth/signup').send({ username: 'surya_test', email: 'Surya@Example.com', password: 'secret123' })).status).toBe(201);
    const signin = await agent.post('/api/auth/signin').send({ email: 'surya@example.com', password: 'secret123' });
    expect(signin.status).toBe(200);
    expect(signin.body.password).toBeUndefined();
    expect(signin.headers['set-cookie'][0]).toContain('access_token=');
    expect(signin.headers['set-cookie'][0]).toContain('HttpOnly');
    expect((await agent.get('/api/auth/me')).body.email).toBe('surya@example.com');
    await agent.post('/api/auth/signout');
  });
  test('rejects bad input and wrong password generically', async () => {
    expect((await request(app).post('/api/auth/signup').send({ username: 'x', email: 'bad', password: '123' })).status).toBe(400);
    const res = await request(app).post('/api/auth/signin').send({ email: 'surya@example.com', password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.message || res.body.error?.message).toBe('Invalid email or password');
  });
});

describe('Google auth (Firebase ID token verification)', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pubPem = publicKey.export({ type: 'spki', format: 'pem' });
  const sign = (claims, opts = {}) => jwt.sign(
    { email: 'g@example.com', email_verified: true, name: 'G User', ...claims },
    privateKey, { algorithm: 'RS256', keyid: 'test-kid', audience: 'test-project',
      issuer: 'https://securetoken.google.com/test-project', subject: 'google-123', expiresIn: '1h', ...opts });

  beforeEach(async () => {
    process.env.FIREBASE_PROJECT_ID = 'test-project';
    const { _resetCertCache } = await import('../../src/utils/firebaseToken.js');
    _resetCertCache();
    global.fetch = async () => ({ ok: true, json: async () => ({ 'test-kid': pubPem }) });
  });

  test('body-only identity (old bypass) is rejected', async () => {
    const res = await request(app).post('/api/auth/google').send({ email: 'victim@example.com', name: 'Victim' });
    expect(res.status).toBe(400);
    expect(await User.findOne({ email: 'victim@example.com' })).toBeNull();
  });
  test('valid token creates/links user and issues session', async () => {
    const res = await request(app).post('/api/auth/google').send({ idToken: sign({}) });
    expect(res.status).toBe(200);
    expect(res.body.googleId).toBe('google-123');
    expect(res.headers['set-cookie'][0]).toContain('access_token=');
  });
  test('expired token rejected', async () => {
    const res = await request(app).post('/api/auth/google').send({ idToken: sign({}, { expiresIn: '-10s' }) });
    expect(res.status).toBe(401);
  });
  test('wrong audience rejected', async () => {
    const res = await request(app).post('/api/auth/google').send({ idToken: sign({}, { audience: 'other' }) });
    expect(res.status).toBe(401);
  });
});

describe('Meta / Instagram OAuth', () => {
  test('unconfigured providers return 503 and providers endpoint reports false', async () => {
    delete process.env.META_APP_ID; delete process.env.META_APP_SECRET; delete process.env.META_REDIRECT_URI;
    delete process.env.INSTAGRAM_APP_ID; delete process.env.INSTAGRAM_APP_SECRET; delete process.env.INSTAGRAM_REDIRECT_URI;
    expect((await request(app).get('/api/auth/meta')).status).toBe(503);
    expect((await request(app).get('/api/auth/instagram')).status).toBe(503);
    const p = await request(app).get('/api/auth/providers');
    expect(p.body).toMatchObject({ email: true, facebook: false, instagram: false });
  });

  const startFlow = async (path) => {
    const res = await request(app).get(path);
    expect(res.status).toBe(302);
    const state = new URL(res.headers.location).searchParams.get('state');
    const cookie = res.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ');
    return { state, cookie, location: res.headers.location };
  };

  test('facebook: bad state rejected, success without email creates metaId user', async () => {
    Object.assign(process.env, { META_APP_ID: '111', META_APP_SECRET: 's', META_REDIRECT_URI: 'http://localhost:3000/api/auth/meta/callback' });
    const { state, cookie, location } = await startFlow('/api/auth/meta');
    expect(location).toContain('facebook.com');
    expect(location).toContain('scope=public_profile%2Cemail');
    const bad = await request(app).get('/api/auth/meta/callback?code=x&state=wrong').set('Cookie', cookie);
    expect(bad.headers.location).toContain('authError=');
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes('/oauth/access_token')) return { ok: true, json: async () => ({ access_token: 'tok' }) };
      if (u.includes('/debug_token')) return { ok: true, json: async () => ({ data: { is_valid: true, app_id: '111', expires_at: Math.floor(Date.now() / 1000) + 3600 } }) };
      return { ok: true, json: async () => ({ id: 'meta-9', name: 'Meta User' }) }; // no email permission
    };
    const ok = await request(app).get(`/api/auth/meta/callback?code=abc&state=${state}`).set('Cookie', cookie);
    expect(ok.status).toBe(302);
    expect(ok.headers.location).toContain('/ai-workspace');
    expect(ok.headers['set-cookie'].join(' ')).toContain('access_token=');
    const user = await User.findOne({ metaId: 'meta-9' });
    expect(user).toBeTruthy();
    expect(user.email).toBeUndefined();
    expect(user.password).toBeUndefined();
  });

  test('facebook: token validation failure redirects with error', async () => {
    const { state, cookie } = await startFlow('/api/auth/meta');
    global.fetch = async (url) => String(url).includes('/oauth/access_token')
      ? { ok: true, json: async () => ({ access_token: 'tok' }) }
      : { ok: true, json: async () => ({ data: { is_valid: false, app_id: '999' } }) };
    const res = await request(app).get(`/api/auth/meta/callback?code=abc&state=${state}`).set('Cookie', cookie);
    expect(res.headers.location).toContain('authError=');
  });

  test('instagram: success creates instagramId user with username', async () => {
    Object.assign(process.env, { INSTAGRAM_APP_ID: '222', INSTAGRAM_APP_SECRET: 's', INSTAGRAM_REDIRECT_URI: 'http://localhost:3000/api/auth/instagram/callback' });
    const { state, cookie, location } = await startFlow('/api/auth/instagram');
    expect(location).toContain('instagram.com/oauth/authorize');
    global.fetch = async (url) => String(url).includes('api.instagram.com')
      ? { ok: true, json: async () => ({ access_token: 'tok', user_id: 555 }) }
      : { ok: true, json: async () => ({ id: '555', username: 'surya.ig' }) };
    const ok = await request(app).get(`/api/auth/instagram/callback?code=abc&state=${state}`).set('Cookie', cookie);
    expect(ok.headers.location).toContain('/ai-workspace');
    const user = await User.findOne({ instagramId: '555' });
    expect(user.username).toContain('suryaig');
    expect(user.email).toBeUndefined();
  });
});

describe('security + platforms', () => {
  test('CORS exact allowlist: evil vercel/localhost-substring origins rejected', async () => {
    const { isOriginAllowed } = await import('../../index.js');
    expect(isOriginAllowed('https://client.example.com')).toBe(true);
    expect(isOriginAllowed('https://evil.vercel.app')).toBe(false);
    expect(isOriginAllowed('https://localhost.evil.com')).toBe(false);
    const res = await request(app).get('/api/auth/providers').set('Origin', 'https://client.example.com');
    expect(res.headers['access-control-allow-origin']).toBe('https://client.example.com');
  });
  test('debug endpoints 404 in production', async () => {
    process.env.NODE_ENV = 'production';
    expect((await request(app).get('/api/debug')).status).toBe(404);
    expect((await request(app).get('/api/debug-db')).status).toBe(404);
    process.env.NODE_ENV = 'test';
  });
  test('health reports platforms without leaking secrets', async () => {
    process.env.GEMINI_API_KEY = 'super-secret-value';
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.data.platforms.ai.gemini).toBe(true);
    expect(res.body.data.platforms.mongodb.reachable).toBe(true);
    expect(res.body.data.platforms.redis.fallback).toBe('in-memory queue');
    expect(JSON.stringify(res.body)).not.toContain('super-secret-value');
    delete process.env.GEMINI_API_KEY;
  });
  test('anthropic adapter + orchestrator fallback when gemini fails', async () => {
    const providerFactory = (await import('../../src/container/ProviderFactory.js')).default;
    expect(providerFactory.getProvider('anthropic').providerName).toBe('anthropic');
    process.env.GEMINI_API_KEY = 'g'; process.env.ANTHROPIC_API_KEY = 'a';
    delete process.env.OPENAI_API_KEY;
    global.fetch = async (url) => {
      if (String(url).includes('generativelanguage')) return { ok: false, status: 500, text: async () => 'boom' };
      return { ok: true, json: async () => ({ model: 'claude-test', content: [{ type: 'text', text: 'hello from anthropic' }], usage: { input_tokens: 3, output_tokens: 4 } }) };
    };
    const { aiOrchestrator } = await import('../../src/ai/orchestrator/orchestrator.js');
    const result = await aiOrchestrator.execute({ prompt: 'Say hello', feature: 'studio-chat' });
    expect(result.provider).toBe('anthropic');
    expect(result.output).toContain('anthropic');
    delete process.env.GEMINI_API_KEY; delete process.env.ANTHROPIC_API_KEY;
  });
});

describe('open registration for all users', () => {
  test('anyone can sign up; isAdmin in body cannot self-grant admin', async () => {
    const agent = request.agent(app);
    const signup = await agent.post('/api/auth/signup')
      .send({ username: 'public_user', email: 'public@example.com', password: 'secret123', isAdmin: true });
    expect(signup.status).toBe(201);
    const signin = await agent.post('/api/auth/signin')
      .send({ email: 'public@example.com', password: 'secret123' });
    expect(signin.status).toBe(200);
    expect(signin.body.isAdmin).toBe(false);
    // Public profile of another user exposes no email / provider ids.
    const profile = await request(app).get(`/api/user/${signin.body._id}`);
    expect(profile.status).toBe(200);
    expect(profile.body.username).toBe('public_user');
    expect(profile.body.email).toBeUndefined();
    expect(profile.body.metaId).toBeUndefined();
  });

  test('account deletion removes the user and their data, not other users', async () => {
    const Post = (await import('../../src/models/post.model.js')).default;
    const Comment = (await import('../../src/models/comment.model.js')).default;
    const KnowledgeDocument = (await import('../../src/models/knowledgeDocument.model.js')).default;
    const agent = request.agent(app);
    await agent.post('/api/auth/signup')
      .send({ username: 'delete_me', email: 'delete@example.com', password: 'secret123' });
    const signin = await agent.post('/api/auth/signin')
      .send({ email: 'delete@example.com', password: 'secret123' });
    const userId = String(signin.body._id);
    const other = await User.findOne({ email: 'public@example.com' });
    const post = await new Post({ userId, title: 'Mine', slug: 'mine-delete-test', content: 'hello' }).save();
    await new Comment({ userId, postId: String(post._id), content: 'my comment' }).save();
    await new Comment({ userId: String(other._id), postId: String(post._id), content: 'other on my post', likes: [userId], numberOfLikes: 1 }).save();
    const otherId = String(other._id);
    const otherPost = await new Post({ userId: otherId, title: 'Other', slug: 'other-delete-test', content: 'hello' }).save();
    const preservedComment = await new Comment({ userId: otherId, postId: String(otherPost._id), content: 'keep this', likes: [userId, otherId], numberOfLikes: 2 }).save();
    await new KnowledgeDocument({ userId, title: 'Doc', source: 'test', fileType: 'txt', checksum: 'abc123' }).save();

    const res = await agent.delete(`/api/user/delete/${userId}`);
    expect(res.status).toBe(200);
    expect(await User.findById(userId)).toBeNull();
    expect(await Post.findOne({ userId })).toBeNull();
    expect(await Comment.findOne({ userId })).toBeNull();
    expect(await Comment.findOne({ postId: String(post._id) })).toBeNull();
    expect(await KnowledgeDocument.findOne({ userId })).toBeNull();
    const preserved = await Comment.findById(preservedComment._id);
    expect(preserved.likes).toEqual([otherId]);
    expect(preserved.numberOfLikes).toBe(1);
    expect(await User.findOne({ email: 'public@example.com' })).not.toBeNull();
    // Session cookie cleared: /me no longer authenticates.
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });
});
