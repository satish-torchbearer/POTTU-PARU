import { Routes, Route, Navigate } from 'react-router-dom';
import useAuth from './hooks/useAuth';
import ProtectedRoute from './components/shared/ProtectedRoute';
import LoadingSpinner from './components/shared/LoadingSpinner';
import LoginPage from './panels/auth/LoginPage';
import RegisterPage from './panels/auth/RegisterPage';

// Customer Panel (Public + Protected)
import { CartProvider } from './context/CartContext';
import CustomerLayout from './panels/customer/CustomerLayout';
import HomePage from './panels/customer/pages/HomePage';
import RestaurantListingPage from './panels/customer/pages/RestaurantListingPage';
import RestaurantDetailPage from './panels/customer/pages/RestaurantDetailPage';
import CartPage from './panels/customer/pages/CartPage';
import CheckoutPage from './panels/customer/pages/CheckoutPage';
import OrderConfirmationPage from './panels/customer/pages/OrderConfirmationPage';
import OrderTrackingPage from './panels/customer/pages/OrderTrackingPage';
import CustomerDashboard from './panels/customer/CustomerDashboard';
import GroupOrderPage from './panels/customer/pages/GroupOrderPage';

// Agent Panel
import AgentLayout from './panels/agent/AgentLayout';
import AgentDashboardPage from './panels/agent/pages/AgentDashboardPage';
import AgentPickupsPage from './panels/agent/pages/AgentPickupsPage';
import AgentActiveDeliveryPage from './panels/agent/pages/AgentActiveDeliveryPage';
import AgentHistoryPage from './panels/agent/pages/AgentHistoryPage';
import AgentProfilePage from './panels/agent/pages/AgentProfilePage';

// Restaurant Panel
import RestaurantLayout from './panels/restaurant/RestaurantLayout';
import RestaurantDashboardPage from './panels/restaurant/pages/RestaurantDashboardPage';
import RestaurantOrdersPage from './panels/restaurant/pages/RestaurantOrdersPage';
import RestaurantMenuPage from './panels/restaurant/pages/RestaurantMenuPage';
import RestaurantKitchenCamPage from './panels/restaurant/pages/RestaurantKitchenCamPage';
import RestaurantChefProfilePage from './panels/restaurant/pages/RestaurantChefProfilePage';
import RestaurantMealPlansPage from './panels/restaurant/pages/RestaurantMealPlansPage';
import RestaurantAnalyticsPage from './panels/restaurant/pages/RestaurantAnalyticsPage';

import AdminLayout from './panels/admin/AdminLayout';
import AdminDashboardPage from './panels/admin/pages/AdminDashboardPage';
import AdminRestaurantsPage from './panels/admin/pages/AdminRestaurantsPage';
import AdminUsersPage from './panels/admin/pages/AdminUsersPage';
import AdminAgentsPage from './panels/admin/pages/AdminAgentsPage';
import AdminOrdersPage from './panels/admin/pages/AdminOrdersPage';
import AdminCommissionsPage from './panels/admin/pages/AdminCommissionsPage';
import AdminPromosPage from './panels/admin/pages/AdminPromosPage';
import AdminCoinsPage from './panels/admin/pages/AdminCoinsPage';
import AdminCarbonPage from './panels/admin/pages/AdminCarbonPage';
import Navbar from './components/shared/Navbar';

const App = () => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  // Redirect to role-appropriate dashboard for auth pages
  const getHomePath = () => {
    if (!isAuthenticated) return '/login';
    if (user.role === 'customer') return '/customer';
    return `/${user.role}`;
  };

  return (
    <CartProvider>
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
          <Route path="/customer" element={
            <ProtectedRoute allowedRoles={['customer']}>
              <CustomerDashboard />
            </ProtectedRoute>
          } />
          <Route path="/group-order/:token" element={
            <ProtectedRoute allowedRoles={['customer']}>
              <GroupOrderPage />
            </ProtectedRoute>
          } />
      </Route>

      {/* Auth Routes (Standalone, without CustomerLayout footer, but with Navbar) */}
      <Route path="/login" element={
        isAuthenticated ? <Navigate to={getHomePath()} replace /> : <><Navbar/><LoginPage/></>
      } />
      <Route path="/register" element={
        isAuthenticated ? <Navigate to={getHomePath()} replace /> : <><Navbar/><RegisterPage/></>
      } />

      {/* Restaurant Panel */}
      <Route path="/restaurant" element={
        <ProtectedRoute allowedRoles={['restaurant']}>
          <RestaurantLayout />
        </ProtectedRoute>
      }>
        <Route path="dashboard" element={<RestaurantDashboardPage />} />
        <Route path="orders" element={<RestaurantOrdersPage />} />
        <Route path="menu" element={<RestaurantMenuPage />} />
        <Route path="kitchen-cam" element={<RestaurantKitchenCamPage />} />
        <Route path="chef-profile" element={<RestaurantChefProfilePage />} />
        <Route path="meal-plans" element={<RestaurantMealPlansPage />} />
        <Route path="analytics" element={<RestaurantAnalyticsPage />} />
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
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="agents" element={<AdminAgentsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="commissions" element={<AdminCommissionsPage />} />
        <Route path="promos" element={<AdminPromosPage />} />
        <Route path="coins" element={<AdminCoinsPage />} />
        <Route path="carbon" element={<AdminCarbonPage />} />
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
        <Route path="profile" element={<AgentProfilePage />} />
        <Route index element={<Navigate to="/agent/dashboard" replace />} />
      </Route>

      {/* Fallback route */}
      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </CartProvider>
  );
};

export default App;
