import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedStaffRoute } from '../components/layout/ProtectedStaffRoute.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AdminStaffListPage } from '../pages/admin/AdminStaffPages.jsx';
import { AdminStaffActivityLogsPage } from '../pages/admin/AdminStaffEnhancementPages.jsx';
import { StaffLoginPage } from '../pages/staff/StaffLoginPage.jsx';

const mockUseAuth = vi.fn();
const mockApiRequest = vi.fn();

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/api.js', async () => {
  const actual = await vi.importActual('../services/api.js');
  return {
    ...actual,
    apiRequest: (...args) => mockApiRequest(...args),
  };
});

describe('Cream & Crumbs Staff UI & RBAC Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated or non-staff users to /staff/login', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isStaff: false,
      hasAnyPermission: () => false,
      loading: false,
      authError: null,
      signIn: vi.fn(),
      sendPasswordReset: vi.fn(),
    });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/staff/dashboard']}>
          <Routes>
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route
              path="/staff/dashboard"
              element={
                <ProtectedStaffRoute anyPermission={['dashboard.view']}>
                  <div>Staff Secret Dashboard</div>
                </ProtectedStaffRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByRole('heading', { name: /Staff Portal/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In to Staff Portal/i })).toBeInTheDocument();
    expect(screen.queryByText('Staff Secret Dashboard')).not.toBeInTheDocument();
  });

  it('renders Access Restricted when active staff lacks required module permission', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isStaff: true,
      hasAnyPermission: () => false,
      loading: false,
      authError: null,
    });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/staff/deliveries']}>
          <Routes>
            <Route
              path="/staff/deliveries"
              element={
                <ProtectedStaffRoute anyPermission={['delivery.view']}>
                  <div>Deliveries Queue</div>
                </ProtectedStaffRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Deliveries Queue')).not.toBeInTheDocument();
  });

  it('renders protected module when staff has required permission and toggles forgot password on StaffLoginPage', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isStaff: true,
      hasAnyPermission: (...keys) => keys.includes('orders.view_assigned'),
      loading: false,
      authError: null,
    });

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={['/staff/orders']}>
          <Routes>
            <Route
              path="/staff/orders"
              element={
                <ProtectedStaffRoute anyPermission={['orders.view', 'orders.view_assigned', 'orders.view_all']}>
                  <div>Assigned Orders View</div>
                </ProtectedStaffRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    );

    expect(screen.getByText('Assigned Orders View')).toBeInTheDocument();

    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isStaff: false,
      hasAnyPermission: () => false,
      loading: false,
      authError: null,
      signIn: vi.fn(),
      sendPasswordReset: vi.fn(),
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <StaffLoginPage />
        </MemoryRouter>
      </ToastProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(screen.getByRole('button', { name: /Send Reset Link/i })).toBeInTheDocument();
  });

  it('renders All Staff table columns and opens delete confirmation dialog', async () => {
    mockApiRequest.mockImplementation((path) => {
      if (path.startsWith('/admin/staff')) {
        return Promise.resolve({
          data: [
            {
              id: 'sp-1',
              user_id: 'staff-1',
              staff_code: 'CC-EMP-0001',
              department: 'Bakery Production',
              designation: 'Head Chef',
              status: 'active',
              joined_at: '2026-12-01',
              last_login_at: null,
              roles: [{ id: 'role-1', name: 'Bakery Production Staff' }],
              profile: {
                id: 'staff-1',
                full_name: 'Aria Baker',
                email: 'aria@creamandcrumbs.com',
                phone: '9876543210',
                avatar_url: null,
              },
            },
          ],
          meta: { page: 1, totalPages: 1, total: 1, departments: ['Bakery Production'] },
        });
      }
      if (path === '/admin/roles') {
        return Promise.resolve({ data: [{ id: 'role-1', name: 'Bakery Production Staff' }] });
      }
      return Promise.resolve({ data: [] });
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminStaffListPage />
        </MemoryRouter>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Aria Baker')).toBeInTheDocument();
    });
    expect(screen.getByText('CC-EMP-0001')).toBeInTheDocument();
    expect(screen.getByText('+ Add Staff')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Delete Aria Baker/i }));
    expect(
      screen.getByText(/Are you sure you want to delete this staff account\?/i)
    ).toBeInTheDocument();
  });

  it('renders Staff Activity Logs filters and immutable log rows', async () => {
    mockApiRequest.mockImplementation((path) => {
      if (path.startsWith('/admin/staff/activity')) {
        return Promise.resolve({
          data: [
            {
              id: 'log-1',
              action: 'permissions_updated_by_admin',
              module: 'permissions',
              entity_type: 'user_permissions',
              entity_id: 'staff-1-uuid',
              created_at: '2026-12-04T15:00:00Z',
              staff: { full_name: 'Aria Baker', email: 'aria@creamandcrumbs.com', avatar_url: null },
            },
          ],
          meta: { page: 1, totalPages: 1, total: 1 },
        });
      }
      return Promise.resolve({ data: [] });
    });

    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminStaffActivityLogsPage />
        </MemoryRouter>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Aria Baker')).toBeInTheDocument();
    });
    expect(screen.getByText(/permissions updated by admin/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by module')).toBeInTheDocument();
  });
});
