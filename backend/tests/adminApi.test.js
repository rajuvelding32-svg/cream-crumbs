import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetUser = vi.fn();
const mockFrom = vi.fn();

vi.mock('../src/config/supabase.js', () => ({
  getSupabaseAuthClient: () => ({
    auth: { getUser: mockGetUser },
  }),
  getSupabaseAdmin: () => ({
    from: mockFrom,
    rpc: vi.fn(),
    storage: {
      from: () => ({
        upload: vi.fn(),
        remove: vi.fn(),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
        createSignedUrl: vi.fn(),
      }),
    },
  }),
}));

const { createApp } = await import('../src/app.js');

function createQueryChain(result) {
  const chain = {
    select: () => chain,
    insert: () => chain,
    update: () => chain,
    delete: () => chain,
    eq: () => chain,
    neq: () => chain,
    or: () => chain,
    in: () => chain,
    order: () => chain,
    range: () => chain,
    limit: () => chain,
    single: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
    then: (resolve) => Promise.resolve(result).then(resolve),
  };
  return chain;
}

describe('Cream & Crumbs Admin API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/health returns ok status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('cream-and-crumbs-api');
  });

  it('rejects unauthenticated requests to /api/v1/admin/dashboard with 401', async () => {
    const res = await request(app).get('/api/v1/admin/dashboard');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects non-admin customer profiles with 403 FORBIDDEN', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null });
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return createQueryChain({
          data: { id: 'user-1', email: 'cust@example.com', role: 'customer', is_active: true },
          error: null,
        });
      }
      return createQueryChain({ data: [], error: null });
    });

    const res = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', 'Bearer valid-customer-token');

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('validates category body and returns 400 on invalid input', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockFrom.mockImplementation(() =>
      createQueryChain({
        data: { id: 'admin-1', email: 'admin@cream.com', role: 'admin', is_active: true },
        error: null,
      })
    );

    const res = await request(app)
      .post('/api/v1/admin/categories')
      .set('Authorization', 'Bearer admin-token')
      .send({ name: 'A' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks deleting a category that still has linked products (409)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return createQueryChain({
          data: { id: 'admin-1', email: 'admin@cream.com', role: 'admin', is_active: true },
          error: null,
        });
      }
      if (table === 'products') {
        return createQueryChain({ count: 3, error: null });
      }
      return createQueryChain({ count: 0, error: null });
    });

    const res = await request(app)
      .delete('/api/v1/admin/categories/11111111-1111-1111-1111-111111111111')
      .set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CATEGORY_IN_USE');
  });

  it('blocks invalid order status transition (delivered -> pending)', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        return createQueryChain({
          data: { id: 'admin-1', email: 'admin@cream.com', role: 'admin', is_active: true },
          error: null,
        });
      }
      if (table === 'orders') {
        return createQueryChain({
          data: {
            id: 'ord-1',
            order_number: 'CC-1001',
            order_status: 'delivered',
            fulfilment_method: 'home_delivery',
          },
          error: null,
        });
      }
      return createQueryChain({ data: null, error: null });
    });

    const res = await request(app)
      .patch('/api/v1/admin/orders/ord-1/status')
      .set('Authorization', 'Bearer admin-token')
      .send({ order_status: 'pending' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
