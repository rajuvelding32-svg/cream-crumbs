import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DataTable } from '../components/common/DataTable.jsx';
import { EmptyState, StatusBadge } from '../components/common/UiComponents.jsx';
import { ProtectedAdminRoute } from '../components/layout/ProtectedAdminRoute.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    isAuthenticated: false,
    loading: false,
    authError: null,
    signIn: vi.fn(),
    sendPasswordReset: vi.fn(),
  }),
}));

describe('Cream & Crumbs Admin UI', () => {
  it('redirects unauthenticated users to /admin/login', () => {
    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedAdminRoute>
                  <div>Secret Dashboard</div>
                </ProtectedAdminRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByText(/Cream & Crumbs/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to Dashboard/i })).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
  });

  it('toggles forgot password mode on AdminLoginPage', () => {
    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminLoginPage />
        </MemoryRouter>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(screen.getByRole('button', { name: /Send Reset Link/i })).toBeInTheDocument();
  });

  it('renders StatusBadge and DataTable empty state cleanly', () => {
    render(
      <div>
        <StatusBadge status="ready_for_pickup" />
        <DataTable
          columns={[{ key: 'name', label: 'Name' }]}
          rows={[]}
          emptyState={<EmptyState title="No items yet" description="Create your first item." />}
        />
      </div>
    );

    expect(screen.getByText('ready for pickup')).toBeInTheDocument();
    expect(screen.getByText('No items yet')).toBeInTheDocument();
  });
});
