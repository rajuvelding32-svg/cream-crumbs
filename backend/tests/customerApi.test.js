import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetUser = vi.fn();
const mockFrom = vi.fn();
const mockRpc = vi.fn();

vi.mock('../src/config/supabase.js', () => ({
  getSupabaseAuthClient: () => ({
    auth: { getUser: mockGetUser },
  }),
  getSupabaseAdmin: () => ({
    from: mockFrom,
    rpc: mockRpc,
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
const { calculateCheckoutSummary } = await import('../src/services/checkoutService.js');

function createChain(result) {
  const chain = {
    select: () => chain,
    insert: () => chain,
    update: () => chain,
    upsert: () => chain,
    delete: () => chain,
    eq: () => chain,
    neq: () => chain,
    gte: () => chain,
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

describe('Cream & Crumbs Customer & Store API', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('allows authenticated customer to access /api/v1/auth/me while blocking /api/v1/admin/dashboard', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'cust-1' } }, error: null });
    mockFrom.mockImplementation(() =>
      createChain({
        data: { id: 'cust-1', email: 'buyer@example.com', role: 'customer', is_active: true },
        error: null,
      })
    );

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer cust-token');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('customer');

    const adminRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', 'Bearer cust-token');
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe('FORBIDDEN');
  });

  it('requires authentication on /api/v1/customer/wishlist', async () => {
    const res = await request(app).get('/api/v1/customer/wishlist');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/store/bootstrap returns public settings and categories', async () => {
    mockFrom.mockImplementation((table) => {
      if (table === 'business_settings') {
        return createChain({ data: { bakery_name: 'Cream & Crumbs', currency_symbol: '₹' }, error: null });
      }
      if (table === 'categories') {
        return createChain({
          data: [{ id: 'cat-1', name: 'Birthday Cakes', slug: 'birthday-cakes', parent_id: null }],
          error: null,
        });
      }
      return createChain({ data: [], error: null });
    });

    const res = await request(app).get('/api/v1/store/bootstrap');
    expect(res.status).toBe(200);
    expect(res.body.data.business.bakery_name).toBe('Cream & Crumbs');
    expect(res.body.data.categories[0].slug).toBe('birthday-cakes');
  });

  it('validates contact inquiry body and returns 400 on invalid email', async () => {
    const res = await request(app)
      .post('/api/v1/store/contact')
      .send({ name: 'Asha', email: 'not-an-email', message: 'Hello bakery' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('computes authoritative server-side totals, coupon discount, delivery, and GST', async () => {
    const fakeSupabase = {
      from: (table) => {
        if (table === 'products') {
          return createChain({
            data: [
              {
                id: 'prod-1',
                name: 'Truffle Cake',
                base_price: 1000,
                discount_price: null,
                is_active: true,
                is_archived: false,
                is_available: true,
                tax_configuration_id: null,
              },
            ],
          });
        }
        if (table === 'tax_configurations') {
          return createChain({
            data: [
              { id: 'tax-1', tax_mode: 'exclusive', cgst_rate: 2.5, sgst_rate: 2.5, igst_rate: 0, is_default: true, is_active: true },
            ],
          });
        }
        if (table === 'business_settings') {
          return createChain({ data: { bakery_name: 'Cream & Crumbs', accepting_orders: true, currency_code: 'INR', currency_symbol: '₹' } });
        }
        if (table === 'delivery_settings') {
          return createChain({ data: { is_enabled: true, base_delivery_charge: 50, free_delivery_above: 2000, min_order_amount: 200 } });
        }
        if (table === 'pickup_settings') {
          return createChain({ data: { is_enabled: true } });
        }
        if (table === 'coupons') {
          return createChain({
            data: {
              id: 'cpn-1',
              code: 'SWEET10',
              offer_name: 'Sweet 10%',
              discount_type: 'percentage',
              discount_value: 10,
              min_order_amount: 500,
              max_discount_amount: 200,
              usage_limit: null,
              per_customer_limit: null,
              times_used: 0,
              is_active: true,
            },
          });
        }
        return createChain({ data: [] });
      },
    };

    const summary = await calculateCheckoutSummary({
      supabase: fakeSupabase,
      items: [{ product_id: 'prod-1', variant_id: null, selected_option_ids: [], quantity: 1 }],
      fulfilment_method: 'home_delivery',
      coupon_code: 'SWEET10',
      customerId: 'cust-1',
    });

    // Subtotal 1000 - 10% (100) = 900 taxable; 5% GST = 45; delivery = 50 => grand total 995
    expect(summary.totals.subtotal).toBe(1000);
    expect(summary.totals.discount_amount).toBe(100);
    expect(summary.totals.tax_total).toBe(45);
    expect(summary.totals.delivery_charge).toBe(50);
    expect(summary.totals.grand_total).toBe(995);
  });
});
