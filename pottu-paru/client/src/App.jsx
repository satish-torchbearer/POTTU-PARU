import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import useAuth from './hooks/useAuth';
import ProtectedRoute from './components/shared/ProtectedRoute';
import LoadingSpinner from './components/shared/LoadingSpinner';
import ScrollToTop from './components/shared/ScrollToTop';

// ─── Eagerly loaded (critical path) ─────────────────────
import LoginPage from './panels/auth/LoginPage';
import RegisterPage from './panels/auth/RegisterPage';
import RoleSelectionPage from './panels/auth/RoleSelectionPage';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import CustomerLayout from './panels/customer/CustomerLayout';
import HomePage from './panels/customer/pages/HomePage';

// ─── Lazy loaded customer pages ─────────────────────────
const RestaurantListingPage = lazy(() => import('./panels/customer/pages/RestaurantListingPage'));
const RestaurantDetailPage = lazy(() => import('./panels/customer/pages/RestaurantDetailPage'));
const CartPage = lazy(() => import('./panels/customer/pages/CartPage'));
const CheckoutPage = lazy(() => import('./panels/customer/pages/CheckoutPage'));
const OrderConfirmationPage = lazy(() => import('./panels/customer/pages/OrderConfirmationPage'));
const OrderTrackingPage = lazy(() => import('./panels/customer/pages/OrderTrackingPage'));
const OrdersPage = lazy(() => import('./panels/customer/pages/OrdersPage'));
const CustomerDashboard = lazy(() => import('./panels/customer/CustomerDashboard'));
const GroupOrderPage = lazy(() => import('./panels/customer/pages/GroupOrderPage'));
const AboutPage = lazy(() => import('./panels/customer/pages/AboutPage'));
const ContactPage = lazy(() => import('./panels/customer/pages/ContactPage'));
const CareersPage = lazy(() => import('./panels/customer/pages/CareersPage'));
const CustomerProfilePage = lazy(() => import('./panels/customer/pages/CustomerProfilePage'));
const TermsPage = lazy(() => import('./panels/customer/pages/legal/TermsPage'));
const PrivacyPage = lazy(() => import('./panels/customer/pages/legal/PrivacyPage'));
const RefundPage = lazy(() => import('./panels/customer/pages/legal/RefundPage'));
const CancellationPage = lazy(() => import('./panels/customer/pages/legal/CancellationPage'));

// ─── Lazy loaded agent panel ────────────────────────────
const AgentLayout = lazy(() => import('./panels/agent/AgentLayout'));
const AgentDashboardPage = lazy(() => import('./panels/agent/pages/AgentDashboardPage'));
const AgentPickupsPage = lazy(() => import('./panels/agent/pages/AgentPickupsPage'));
const AgentActiveDeliveryPage = lazy(() => import('./panels/agent/pages/AgentActiveDeliveryPage'));
const AgentHistoryPage = lazy(() => import('./panels/agent/pages/AgentHistoryPage'));
const AgentProfilePage = lazy(() => import('./panels/agent/pages/AgentProfilePage'));
const AgentContactAdminPage = lazy(() => import('./panels/agent/pages/AgentContactAdminPage'));
const AgentDeliveryIssuePage = lazy(() => import('./panels/agent/pages/AgentDeliveryIssuePage'));

// ─── Lazy loaded restaurant panel ───────────────────────
const RestaurantLayout = lazy(() => import('./panels/restaurant/RestaurantLayout'));
const RestaurantDashboardPage = lazy(() => import('./panels/restaurant/pages/RestaurantDashboardPage'));
const RestaurantOrdersPage = lazy(() => import('./panels/restaurant/pages/RestaurantOrdersPage'));
const RestaurantMenuPage = lazy(() => import('./panels/restaurant/pages/RestaurantMenuPage'));
const RestaurantKitchenCamPage = lazy(() => import('./panels/restaurant/pages/RestaurantKitchenCamPage'));
const RestaurantChefProfilePage = lazy(() => import('./panels/restaurant/pages/RestaurantChefProfilePage'));
const RestaurantMealPlansPage = lazy(() => import('./panels/restaurant/pages/RestaurantMealPlansPage'));
const RestaurantAnalyticsPage = lazy(() => import('./panels/restaurant/pages/RestaurantAnalyticsPage'));
const RestaurantSupportPage = lazy(() => import('./panels/restaurant/pages/RestaurantSupportPage'));
const RestaurantSetupPage = lazy(() => import('./panels/restaurant/pages/RestaurantSetupPage'));
const RestaurantOffersPage = lazy(() => import('./panels/restaurant/pages/RestaurantOffersPage'));
const RestaurantSubscriptionPage = lazy(() => import('./panels/restaurant/pages/RestaurantSubscriptionPage'));
const RestaurantPaymentSettingsPage = lazy(() => import('./panels/restaurant/pages/RestaurantPaymentSettingsPage'));
const RestaurantDiningPage = lazy(() => import('./panels/restaurant/pages/RestaurantDiningPage'));
const RestaurantProfilePage = lazy(() => import('./panels/restaurant/pages/RestaurantProfilePage'));

// ─── Lazy loaded admin panel ────────────────────────────
const AdminLayout = lazy(() => import('./panels/admin/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./panels/admin/pages/AdminDashboardPage'));
const AdminRestaurantsPage = lazy(() => import('./panels/admin/pages/AdminRestaurantsPage'));
const AdminUsersPage = lazy(() => import('./panels/admin/pages/AdminUsersPage'));
const AdminDeliveryPage = lazy(() => import('./panels/admin/pages/AdminDeliveryPage'));
const AdminOrdersPage = lazy(() => import('./panels/admin/pages/AdminOrdersPage'));
const AdminCommissionsPage = lazy(() => import('./panels/admin/pages/AdminCommissionsPage'));
const AdminPromosPage = lazy(() => import('./panels/admin/pages/AdminPromosPage'));
const AdminCoinsPage = lazy(() => import('./panels/admin/pages/AdminCoinsPage'));
const AdminCarbonPage = lazy(() => import('./panels/admin/pages/AdminCarbonPage'));
const AdminSupportPage = lazy(() => import('./panels/admin/pages/AdminSupportPage'));
const AdminNotificationsPage = lazy(() => import('./panels/admin/pages/AdminNotificationsPage'));
const AdminBannersPage = lazy(() => import('./panels/admin/pages/AdminBannersPage'));
const AdminOffersApprovalPage = lazy(() => import('./panels/admin/pages/AdminOffersApprovalPage'));
const AdminSubscriptionsPage = lazy(() => import('./panels/admin/pages/AdminSubscriptionsPage'));
const AdminDiningPage = lazy(() => import('./panels/admin/pages/AdminDiningPage'));
const AdminCareersPage = lazy(() => import('./panels/admin/pages/AdminCareersPage'));
const AdminApplicationsPage = lazy(() => import('./panels/admin/pages/AdminApplicationsPage'));
const AdminSupportRequestsPage = lazy(() => import('./panels/admin/pages/AdminSupportRequestsPage'));
const AdminAIAssistantPage = lazy(() => import('./panels/admin/pages/AdminAIAssistantPage'));

// ─── Suspense fallback ──────────────────────────────────
const SuspenseFallback = () => (
  <div style={{
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    minHeight: '60vh', flexDirection: 'column', gap: '16px',
  }}>
    <div style={{
      width: '48px', height: '48px', borderRadius: '50%',
      border: '4px solid #EDE8E0', borderTopColor: '#E8640C',
      animation: 'spin 0.8s linear infinite',
    }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

// Helper to handle authentication redirects with "from" state support
const AuthRedirectWrapper = ({ element }) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const redirect = searchParams.get('redirect');

  if (isAuthenticated) {
    return <Navigate to={redirect || getHomePath(user)} replace />;
  }
  return element;
};

// Redirect authenticated users to their role-appropriate home
function getHomePath(user) {
  const role = user?.role || localStorage.getItem('userRole') || 'customer';
  switch (role) {
    case 'admin': return '/admin/dashboard';
    case 'restaurant': return '/restaurant/dashboard';
    case 'agent': return '/agent/dashboard';
    case 'customer':
    default: return '/';
  }
}

const App = () => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <ThemeProvider>
      <CartProvider>
        <ScrollToTop />
        <Suspense fallback={<SuspenseFallback />}>
          <Routes>
            {/* Customer Panel Routes (Wrapped in CustomerLayout with Navbar/Footer) */}
            <Route element={<CustomerLayout />}>
              {/* Public */}
              <Route path="/" element={<HomePage />} />
              <Route path="/restaurants" element={<RestaurantListingPage />} />
              <Route path="/restaurants/:id" element={<RestaurantDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              
              {/* Protected Customer specific */}
              <Route path="/checkout" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CheckoutPage />
                </ProtectedRoute>
              } />
              <Route path="/order-confirmation/:orderId" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <OrderConfirmationPage />
                </ProtectedRoute>
              } />
              <Route path="/orders/:orderId/track" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <OrderTrackingPage />
                </ProtectedRoute>
              } />
              <Route path="/orders" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <OrdersPage />
                </ProtectedRoute>
              } />
              <Route path="/customer" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <CustomerProfilePage />
                </ProtectedRoute>
              } />
              <Route path="/group-order/:token" element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <GroupOrderPage />
                </ProtectedRoute>
              } />
              {/* Static Pages */}
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/careers" element={<CareersPage />} />
              <Route path="/legal/privacy" element={<PrivacyPage />} />
              <Route path="/legal/terms" element={<TermsPage />} />
              <Route path="/legal/refund" element={<RefundPage />} />
              <Route path="/legal/cancellation" element={<CancellationPage />} />
            </Route>

            {/* Auth Routes (Standalone — no layout chrome) */}
            <Route path="/login" element={<AuthRedirectWrapper element={<RoleSelectionPage />} />} />
            <Route path="/login/:role" element={<AuthRedirectWrapper element={<LoginPage />} />} />
            <Route path="/register" element={<AuthRedirectWrapper element={<RegisterPage />} />} />

            {/* Restaurant Panel */}
            <Route path="/restaurant" element={
              <ProtectedRoute allowedRoles={['restaurant']}>
                <RestaurantLayout />
              </ProtectedRoute>
            }>
              <Route path="dashboard" element={<RestaurantDashboardPage />} />
              <Route path="setup" element={<RestaurantSetupPage />} />
              <Route path="orders" element={<RestaurantOrdersPage />} />
              <Route path="menu" element={<RestaurantMenuPage />} />
              <Route path="offers" element={<RestaurantOffersPage />} />
              <Route path="subscription" element={<RestaurantSubscriptionPage />} />
              <Route path="payment-settings" element={<RestaurantPaymentSettingsPage />} />
              <Route path="kitchen-cam" element={<RestaurantKitchenCamPage />} />
              <Route path="chef-profile" element={<RestaurantChefProfilePage />} />
              <Route path="meal-plans" element={<RestaurantMealPlansPage />} />
              <Route path="analytics" element={<RestaurantAnalyticsPage />} />
              <Route path="support" element={<RestaurantSupportPage />} />
              <Route path="dining" element={<RestaurantDiningPage />} />
              <Route path="profile" element={<RestaurantProfilePage />} />
              <Route index element={<Navigate to="/restaurant/dashboard" replace />} />
            </Route>

            {/* Admin Panel */}
            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }>
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="restaurants" element={<AdminRestaurantsPage />} />
              <Route path="banners" element={<AdminBannersPage />} />
              <Route path="offers-approval" element={<AdminOffersApprovalPage />} />
              <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="delivery" element={<AdminDeliveryPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="commissions" element={<AdminCommissionsPage />} />
              <Route path="promos" element={<AdminPromosPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route path="coins" element={<AdminCoinsPage />} />
              <Route path="carbon" element={<AdminCarbonPage />} />
              <Route path="support" element={<AdminSupportPage />} />
              <Route path="support-requests" element={<AdminSupportRequestsPage />} />
              <Route path="ai-assistant" element={<AdminAIAssistantPage />} />
              <Route path="dining" element={<AdminDiningPage />} />
              <Route path="careers/jobs" element={<AdminCareersPage />} />
              <Route path="careers/applications" element={<AdminApplicationsPage />} />
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
            </Route>

            {/* Agent Panel */}
            <Route path="/agent" element={
              <ProtectedRoute allowedRoles={['agent']}>
                <AgentLayout />
              </ProtectedRoute>
            }>
              <Route path="dashboard" element={<AgentDashboardPage />} />
              <Route path="pickups" element={<AgentPickupsPage />} />
              <Route path="active-delivery" element={<AgentActiveDeliveryPage />} />
              <Route path="history" element={<AgentHistoryPage />} />
              <Route path="delivery-issue" element={<AgentDeliveryIssuePage />} />
              <Route path="profile" element={<AgentProfilePage />} />
              <Route path="contact-admin" element={<AgentContactAdminPage />} />
              <Route index element={<Navigate to="/agent/dashboard" replace />} />
            </Route>

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </CartProvider>
    </ThemeProvider>
  );
};

export default App;
