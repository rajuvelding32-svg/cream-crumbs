import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/layout/AdminLayout.jsx';
import { ProtectedAdminRoute } from './components/layout/ProtectedAdminRoute.jsx';
import { ProtectedCustomerRoute } from './components/layout/ProtectedCustomerRoute.jsx';
import { ProtectedStaffRoute } from './components/layout/ProtectedStaffRoute.jsx';
import { StaffLayout } from './components/layout/StaffLayout.jsx';
import { StoreLayout } from './components/store/StoreLayout.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { StoreSettingsProvider } from './context/StoreSettingsContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.jsx';
import {
  AdminRolesPage,
  AdminStaffDetailPage,
  AdminStaffListPage,
  AdminStaffReportsPage,
  AdminTasksPage,
} from './pages/admin/AdminStaffPages.jsx';
import {
  AdminStaffActivityLogsPage,
  AdminStaffCreatePage,
} from './pages/admin/AdminStaffEnhancementPages.jsx';
import { CategoriesPage } from './pages/admin/CategoriesPage.jsx';
import { BannersContentPage, GalleryPage } from './pages/admin/ContentPages.jsx';
import { CouponsPage } from './pages/admin/CouponsPage.jsx';
import { CustomersPage } from './pages/admin/CustomersPage.jsx';
import { DashboardPage } from './pages/admin/DashboardPage.jsx';
import { InventoryPage } from './pages/admin/InventoryPage.jsx';
import { ActivityLogsPage, NotificationsPage } from './pages/admin/MonitoringPages.jsx';
import { OrderDetailPage } from './pages/admin/OrderDetailPage.jsx';
import { OrdersListPage } from './pages/admin/OrdersListPage.jsx';
import { ProductFormPage } from './pages/admin/ProductFormPage.jsx';
import { ProductsListPage } from './pages/admin/ProductsListPage.jsx';
import { SettingsPage, ShippingPickupPage } from './pages/admin/ShippingSettingsPages.jsx';
import { InvoicesPage, TaxesPage } from './pages/admin/TaxesInvoicesPages.jsx';
import { VariantsOptionsPage } from './pages/admin/VariantsOptionsPage.jsx';
import { AccountDashboardPage, CustomerOrderDetailPage } from './pages/store/AccountPages.jsx';
import { CartPage } from './pages/store/CartPage.jsx';
import { CheckoutPage } from './pages/store/CheckoutPage.jsx';
import { CustomCakePage } from './pages/store/CustomCakePage.jsx';
import {
  CustomerLoginPage,
  CustomerRegisterPage,
  ResetPasswordPage,
} from './pages/store/CustomerAuthPages.jsx';
import { HomePage } from './pages/store/HomePage.jsx';
import {
  AboutPage,
  BlogPage,
  ContactPage,
  FaqPage,
  GalleryStorePage,
  PolicyPage,
} from './pages/store/InfoPages.jsx';
import { ProductDetailPage } from './pages/store/ProductDetailPage.jsx';
import { ShopPage } from './pages/store/ShopPage.jsx';
import { WishlistPage } from './pages/store/WishlistPage.jsx';
import { StaffDashboardPage } from './pages/staff/StaffDashboardPage.jsx';
import { StaffLoginPage } from './pages/staff/StaffLoginPage.jsx';
import {
  StaffDeliveriesPage,
  StaffInventoryPage,
  StaffNotificationsPage,
  StaffSupportPage,
  StaffTasksPage,
} from './pages/staff/StaffOperationsPages.jsx';
import { StaffOrderDetailPage, StaffOrdersListPage } from './pages/staff/StaffOrdersPages.jsx';
import { StaffProfilePage } from './pages/staff/StaffProfilePage.jsx';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <StoreSettingsProvider>
          <CartProvider>
            <WishlistProvider>
              <BrowserRouter>
                <Routes>
                  {/* Customer Storefront Routes */}
                  <Route element={<StoreLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/shop" element={<ShopPage />} />
                    <Route path="/category/:slug" element={<ShopPage />} />
                    <Route path="/product/:slug" element={<ProductDetailPage />} />
                    <Route path="/custom-cakes" element={<CustomCakePage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/gallery" element={<GalleryStorePage />} />
                    <Route path="/blog" element={<BlogPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/policies/:type" element={<PolicyPage />} />

                    <Route path="/login" element={<CustomerLoginPage />} />
                    <Route path="/register" element={<CustomerRegisterPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    <Route
                      path="/wishlist"
                      element={
                        <ProtectedCustomerRoute>
                          <WishlistPage />
                        </ProtectedCustomerRoute>
                      }
                    />
                    <Route
                      path="/checkout"
                      element={
                        <ProtectedCustomerRoute>
                          <CheckoutPage />
                        </ProtectedCustomerRoute>
                      }
                    />
                    <Route
                      path="/account"
                      element={
                        <ProtectedCustomerRoute>
                          <AccountDashboardPage />
                        </ProtectedCustomerRoute>
                      }
                    />
                    <Route
                      path="/account/orders/:id"
                      element={
                        <ProtectedCustomerRoute>
                          <CustomerOrderDetailPage />
                        </ProtectedCustomerRoute>
                      }
                    />
                  </Route>

                  {/* Admin Portal Routes (Protected & Isolated) */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedAdminRoute>
                        <AdminLayout />
                      </ProtectedAdminRoute>
                    }
                  >
                    <Route index element={<Navigate to="/admin/dashboard" replace />} />
                    <Route path="dashboard" element={<DashboardPage />} />

                    <Route path="products" element={<ProductsListPage />} />
                    <Route path="products/add" element={<ProductFormPage />} />
                    <Route path="products/:id/edit" element={<ProductFormPage />} />

                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="variants" element={<VariantsOptionsPage />} />
                    <Route path="inventory" element={<InventoryPage />} />

                    <Route path="orders" element={<OrdersListPage />} />
                    <Route path="orders/:id" element={<OrderDetailPage />} />

                    <Route path="customers" element={<CustomersPage />} />
                    <Route path="coupons" element={<CouponsPage />} />

                    <Route path="banners" element={<BannersContentPage />} />
                    <Route path="gallery" element={<GalleryPage />} />

                    <Route path="taxes" element={<TaxesPage />} />
                    <Route path="invoices" element={<InvoicesPage />} />

                    <Route path="shipping" element={<ShippingPickupPage />} />
                    <Route path="settings" element={<SettingsPage />} />

                    <Route path="notifications" element={<NotificationsPage />} />
                    <Route path="activity-logs" element={<ActivityLogsPage />} />

                    <Route path="staff" element={<AdminStaffListPage />} />
                    <Route path="staff/new" element={<AdminStaffCreatePage />} />
                    <Route path="staff/activity-logs" element={<AdminStaffActivityLogsPage />} />
                    <Route path="staff/:id" element={<AdminStaffDetailPage />} />
                    <Route path="roles" element={<AdminRolesPage />} />
                    <Route path="tasks" element={<AdminTasksPage />} />
                    <Route path="staff-reports" element={<AdminStaffReportsPage />} />
                  </Route>

                  {/* Staff Portal Routes (RBAC Protected & Isolated) */}
                  <Route path="/staff/login" element={<StaffLoginPage />} />
                  <Route
                    path="/staff"
                    element={
                      <ProtectedStaffRoute>
                        <StaffLayout />
                      </ProtectedStaffRoute>
                    }
                  >
                    <Route index element={<Navigate to="/staff/dashboard" replace />} />
                    <Route
                      path="dashboard"
                      element={
                        <ProtectedStaffRoute anyPermission={['dashboard.view']}>
                          <StaffDashboardPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route path="profile" element={<StaffProfilePage />} />
                    <Route
                      path="orders"
                      element={
                        <ProtectedStaffRoute anyPermission={['orders.view', 'orders.view_assigned', 'orders.view_all']}>
                          <StaffOrdersListPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route
                      path="orders/:id"
                      element={
                        <ProtectedStaffRoute anyPermission={['orders.view', 'orders.view_assigned', 'orders.view_all']}>
                          <StaffOrderDetailPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route
                      path="inventory"
                      element={
                        <ProtectedStaffRoute anyPermission={['inventory.view', 'products.view']}>
                          <StaffInventoryPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route
                      path="deliveries"
                      element={
                        <ProtectedStaffRoute anyPermission={['delivery.view']}>
                          <StaffDeliveriesPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route
                      path="support"
                      element={
                        <ProtectedStaffRoute anyPermission={['customers.support', 'customers.view']}>
                          <StaffSupportPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route
                      path="tasks"
                      element={
                        <ProtectedStaffRoute anyPermission={['tasks.view']}>
                          <StaffTasksPage />
                        </ProtectedStaffRoute>
                      }
                    />
                    <Route
                      path="notifications"
                      element={
                        <ProtectedStaffRoute anyPermission={['notifications.view']}>
                          <StaffNotificationsPage />
                        </ProtectedStaffRoute>
                      }
                    />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </WishlistProvider>
          </CartProvider>
        </StoreSettingsProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
