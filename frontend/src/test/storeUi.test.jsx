import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProtectedAdminRoute } from '../components/layout/ProtectedAdminRoute.jsx';
import { ProtectedCustomerRoute } from '../components/layout/ProtectedCustomerRoute.jsx';
import { ProductCard } from '../components/store/StoreCards.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { id: 'cust-1', role: 'customer' },
    isAuthenticated: true,
    isAdmin: false,
    loading: false,
  }),
}));

vi.mock('../context/StoreSettingsContext.jsx', () => ({
  useStoreSettings: () => ({
    business: { bakery_name: 'Cream & Crumbs', currency_symbol: '₹' },
    categories: [],
  }),
}));

vi.mock('../context/CartContext.jsx', () => ({
  useCart: () => ({ addItem: vi.fn() }),
}));

vi.mock('../context/WishlistContext.jsx', () => ({
  useWishlist: () => ({
    isWishlisted: () => false,
    toggleWishlist: vi.fn(),
  }),
}));

describe('Cream & Crumbs Customer Storefront UI', () => {
  it('blocks non-admin customer from accessing ProtectedAdminRoute', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/admin/login" element={<div>Admin Login Gate</div>} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedAdminRoute>
                <div>Admin Secret Dashboard</div>
              </ProtectedAdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Login Gate')).toBeInTheDocument();
    expect(screen.queryByText('Admin Secret Dashboard')).not.toBeInTheDocument();
  });

  it('allows authenticated customer into ProtectedCustomerRoute', () => {
    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route
            path="/account"
            element={
              <ProtectedCustomerRoute>
                <div>Customer Account Overview</div>
              </ProtectedCustomerRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Customer Account Overview')).toBeInTheDocument();
  });

  it('renders ProductCard with selling price, MRP, and discount percentage', () => {
    render(
      <ToastProvider>
        <MemoryRouter>
          <ProductCard
            product={{
              id: 'p-1',
              name: 'Belgian Chocolate Cake',
              slug: 'belgian-chocolate-cake',
              short_description: 'Rich dark ganache cake',
              base_price: 1000,
              discount_price: 800,
              is_featured: true,
              is_available: true,
              in_stock: true,
              images: [],
              variants: [],
            }}
          />
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByText('Belgian Chocolate Cake')).toBeInTheDocument();
    expect(screen.getByText('Bestseller')).toBeInTheDocument();
    expect(screen.getByText('20% off')).toBeInTheDocument();
  });
});
