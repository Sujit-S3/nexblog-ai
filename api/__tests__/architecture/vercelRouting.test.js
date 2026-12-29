import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, '../..');

/**
 * The Vercel project for the API uses Root Directory `api/`, so `index.js`
 * sits at the project root. Vercel zero-configuration Express detection
 * (root index.js importing express + default-exported app) routes every
 * request to the app with its original path preserved.
 *
 * A catch-all rewrite to `/index.js` breaks that: Express receives the
 * literal path `/index.js` for every request ("Cannot GET /index.js"),
 * so /api/v1/health, /api/auth/* callbacks, etc. never match.
 */
describe('Vercel Express routing config', () => {
  const vercelJson = JSON.parse(fs.readFileSync(path.join(apiRoot, 'vercel.json'), 'utf-8'));

  test('no catch-all rewrite to /index.js (would strip the original path)', () => {
    const rewrites = vercelJson.rewrites || [];
    for (const rewrite of rewrites) {
      expect(rewrite.destination).not.toBe('/index.js');
      expect(rewrite.destination).not.toBe('/index');
    }
    expect(rewrites).toHaveLength(0);
  });

  test('all API host responses are explicitly noindex without rewrites or CORS overrides', () => {
    expect(vercelJson.headers).toEqual([{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]);
    const pattern = new RegExp('^' + vercelJson.headers[0].source + ' is zero-config detectable: root index.js imports express and default-exports the app', () => {
    const entry = fs.readFileSync(path.join(apiRoot, 'index.js'), 'utf-8');
    expect(entry).toMatch(/from 'express'/);
    expect(entry).toMatch(/export default app/);
  });

  test('Express routes keep their /api mounts (health + auth callbacks)', () => {
    const entry = fs.readFileSync(path.join(apiRoot, 'index.js'), 'utf-8');
    expect(entry).toContain("app.use('/api/v1/health'");
    expect(entry).toContain("app.use('/api/auth'");
  });
});
);
    for (const route of ['/', '/api/v1/health', '/api/auth/me', '/api/post/getPosts']) {
      expect(pattern.test(route)).toBe(true);
    }
    expect(vercelJson.functions).toEqual({ 'index.js': { maxDuration: 60 } });
  });

  test('entry file is zero-config detectable: root index.js imports express and default-exports the app', () => {
    const entry = fs.readFileSync(path.join(apiRoot, 'index.js'), 'utf-8');
    expect(entry).toMatch(/from 'express'/);
    expect(entry).toMatch(/export default app/);
  });

  test('Express routes keep their /api mounts (health + auth callbacks)', () => {
    const entry = fs.readFileSync(path.join(apiRoot, 'index.js'), 'utf-8');
    expect(entry).toContain("app.use('/api/v1/health'");
    expect(entry).toContain("app.use('/api/auth'");
  });
});
