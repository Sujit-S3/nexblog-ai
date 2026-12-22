// eslint-disable-next-line n/no-extraneous-import -- @jest/globals ships with jest (devDependency)
import { jest } from '@jest/globals';
import request from 'supertest';

// Regression: pdf-parse/pdfjs-dist crashing at module load (serverless
// runtimes missing DOMMatrix/canvas/worker globals) used to take down the
// whole API, including /api/v1/health and auth, because documentProcessor
// imported it at top level. Simulate that load crash here.
jest.unstable_mockModule('pdf-parse', () => {
  throw new ReferenceError('DOMMatrix is not defined');
});

let documentProcessor;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.MONGO = process.env.MONGO || 'mongodb://127.0.0.1:27017/nexblog-test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  ({ documentProcessor } = await import('../../src/services/documentProcessor.service.js'));
  app = (await import('../../index.js')).default;
});

describe('pdf parser lazy loading (serverless boot safety)', () => {
  test('documentProcessor imports and non-PDF parsing works even if pdf-parse cannot load', async () => {
    const parsed = await documentProcessor.parseBuffer({
      buffer: Buffer.from('hello nexblog knowledge base'),
      fileType: 'txt',
    });
    expect(parsed.rawText).toContain('hello nexblog');
  });

  test('PDF ingestion fails with a clear 503 instead of crashing the process', async () => {
    await expect(
      documentProcessor.parseBuffer({ buffer: Buffer.from('%PDF-1.4 fake'), fileType: 'pdf' })
    ).rejects.toMatchObject({ statusCode: 503, code: 'PDF_PARSER_UNAVAILABLE' });
  });

  test('API app boots and serves routes without pdf-parse loading', async () => {
    const res = await request(app).get('/api/test');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('API is working!');
  });
});
