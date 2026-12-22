import { MemoryQueueProvider } from '../../src/services/queue/providers/MemoryQueueProvider.js';

// Poll instead of fixed sleeps: fixed 50/100ms waits flake under parallel
// Jest load on slow machines.
const waitFor = async (fn, timeoutMs = 5000) => {
  const start = Date.now();
  for (;;) {
    const value = await fn();
    if (value) return value;
    if (Date.now() - start > timeoutMs) return value;
    await new Promise((r) => setTimeout(r, 20));
  }
};

describe('MemoryQueueProvider & Dead Letter Queue (DLQ) Unit Tests', () => {
  let queue;

  beforeEach(() => {
    queue = new MemoryQueueProvider();
  });

  afterEach(async () => {
    await queue.shutdown();
  });

  test('Enqueues job and executes successful worker handler', async () => {
    let handledPayload = null;
    queue.registerWorker('test-queue', async (payload, progress) => {
      handledPayload = payload;
      progress(100);
      return { success: true };
    });

    const { jobId } = await queue.enqueue('test-queue', { foo: 'bar' });
    expect(jobId).toBeDefined();

    const status = await waitFor(async () => {
      const s = await queue.getJobStatus(jobId);
      return s.status === 'completed' ? s : null;
    });
    expect(status.status).toBe('completed');
    expect(status.result.success).toBe(true);
    expect(handledPayload.foo).toBe('bar');
  });

  test('Transitions permanently failed job to DLQ after exceeding maxRetries', async () => {
    queue.registerWorker('failing-queue', async () => {
      throw new Error('Worker intentional crash');
    });

    const { jobId } = await queue.enqueue('failing-queue', { data: 123 }, { maxRetries: 1, backoffMs: 10 });

    const dlqJobs = await waitFor(async () => {
      const jobs = await queue.getDLQ('failing-queue');
      return jobs.length === 1 ? jobs : null;
    });
    expect(dlqJobs.length).toBe(1);
    expect(dlqJobs[0].jobId).toBe(jobId);
    expect(dlqJobs[0].status).toBe('failed');
    expect(dlqJobs[0].error.failureReason).toBe('Worker intentional crash');
  });
});
