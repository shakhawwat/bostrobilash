import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import StorefrontLayout from './layouts/StorefrontLayout';

import Home from './pages/Home';
import Shop from './pages/Shop';
import Category from './pages/Category';
import ProductDetails from './pages/ProductDetails';
import ErrorBoundary from './components/common/ErrorBoundary';
import ScrollToTop from './components/common/ScrollToTop';
import Search from './pages/Search';
import Wishlist from './pages/Wishlist';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import TrackOrder from './pages/TrackOrder';
import About from './pages/About';
import Contact from './pages/Contact';
import Faq from './pages/Faq';
import ReturnPolicy from './pages/ReturnPolicy';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import NotFound from './pages/NotFound';

import AdminLogin from './admin/AdminLogin';
import AdminLayout from './admin/AdminLayout';
import AdminDashboard from './admin/AdminDashboard';
import AdminProducts from './admin/AdminProducts';
import AdminCategories from './admin/AdminCategories';
import AdminInventory from './admin/AdminInventory';
import AdminPurchases from './admin/AdminPurchases';
import AdminBanners from './admin/AdminBanners';
import AdminOrders from './admin/AdminOrders';
import AdminOrderDetails from './admin/AdminOrderDetails';
import AdminCustomers from './admin/AdminCustomers';
import AdminDelivery from './admin/AdminDelivery';
import AdminCouriers from './admin/AdminCouriers';
import AdminAccounts from './admin/AdminAccounts';
import AdminExpenses from './admin/AdminExpenses';
import AdminCODSettlements from './admin/AdminCODSettlements';
import AdminCashbook from './admin/AdminCashbook';
import AdminFinancialReports from './admin/AdminFinancialReports';
import AdminCoupons from './admin/AdminCoupons';
import AdminReviews from './admin/AdminReviews';
import AdminMessages from './admin/AdminMessages';
import AdminPages from './admin/AdminPages';
import AdminMarketing from './admin/AdminMarketing';
import AdminTracking from './admin/AdminTracking';
import AdminSettings from './admin/AdminSettings';
import AdminUsers from './admin/AdminUsers';
import AdminRoles from './admin/AdminRoles';
import AdminActivityLogs from './admin/AdminActivityLogs';
import AdminLiveChat from './admin/AdminLiveChat';
import AdminChangePassword from './admin/AdminChangePassword';
import AdminProtectedRoute from './admin/AdminProtectedRoute';

import AdminInvoiceCreate from './admin/AdminInvoiceCreate';
import AdminInvoicesList from './admin/AdminInvoicesList';
import AdminChannelReports from './admin/AdminChannelReports';

import { CartProvider } from './context/CartContext';

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Storefront Layout Routes */}
          <Route path="/" element={<StorefrontLayout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop pageTitle="সকল পণ্য" />} />
            <Route path="category/:slug" element={<Category />} />
            <Route path="product/:slug" element={<ErrorBoundary><ProductDetails /></ErrorBoundary>} />
            <Route path="new-arrivals" element={<Shop pageTitle="নতুন কালেকশন" forceNewest={true} />} />
            <Route path="offers" element={<Shop pageTitle="বিশেষ অফার" forceOnSale={true} />} />
            <Route path="search" element={<Search />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order-success" element={<OrderSuccess />} />
            <Route path="track-order" element={<TrackOrder />} />
            <Route path="about" element={<About />} />
            <Route path="contact" element={<Contact />} />
            <Route path="faq" element={<Faq />} />
            <Route path="return-policy" element={<ReturnPolicy />} />
            <Route path="privacy-policy" element={<PrivacyPolicy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin Login */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Dedicated Admin Shell */}
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminLayout />
              </AdminProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />

            {/* Sales & Invoices Routes */}
            <Route path="invoices/create" element={<AdminProtectedRoute requiredPermission="invoices.create"><AdminInvoiceCreate /></AdminProtectedRoute>} />
            <Route path="manual-sales" element={<AdminProtectedRoute requiredPermission="invoices.view"><AdminInvoicesList /></AdminProtectedRoute>} />
            <Route path="invoices" element={<AdminProtectedRoute requiredPermission="invoices.view"><AdminInvoicesList /></AdminProtectedRoute>} />
            <Route path="channel-reports" element={<AdminProtectedRoute requiredPermission="sales_report.view"><AdminChannelReports /></AdminProtectedRoute>} />

            <Route path="products" element={<AdminProtectedRoute requiredPermission="products.view"><AdminProducts /></AdminProtectedRoute>} />
            <Route path="categories" element={<AdminProtectedRoute requiredPermission="categories.view"><AdminCategories /></AdminProtectedRoute>} />
            <Route path="inventory" element={<AdminProtectedRoute requiredPermission="inventory.view"><AdminInventory /></AdminProtectedRoute>} />
            <Route path="purchases" element={<AdminProtectedRoute requiredPermission="purchases.view"><AdminPurchases /></AdminProtectedRoute>} />
            <Route path="orders" element={<AdminProtectedRoute requiredPermission="orders.view"><AdminOrders /></AdminProtectedRoute>} />
            <Route path="orders/:id" element={<AdminProtectedRoute requiredPermission="orders.view"><AdminOrderDetails /></AdminProtectedRoute>} />
            <Route path="customers" element={<AdminProtectedRoute requiredPermission="customers.view"><AdminCustomers /></AdminProtectedRoute>} />
            <Route path="couriers" element={<AdminProtectedRoute requiredPermission="delivery.view"><AdminCouriers /></AdminProtectedRoute>} />
            <Route path="delivery" element={<AdminProtectedRoute requiredPermission="delivery.view"><AdminDelivery /></AdminProtectedRoute>} />
            <Route path="accounts" element={<AdminProtectedRoute requiredPermission="bank.view"><AdminAccounts /></AdminProtectedRoute>} />
            <Route path="payments" element={<AdminProtectedRoute requiredPermission="bank.view"><AdminAccounts /></AdminProtectedRoute>} />
            <Route path="expenses" element={<AdminProtectedRoute requiredPermission="expenses.view"><AdminExpenses /></AdminProtectedRoute>} />
            <Route path="cod-settlements" element={<AdminProtectedRoute requiredPermission="cod.view"><AdminCODSettlements /></AdminProtectedRoute>} />
            <Route path="cashbook" element={<AdminProtectedRoute requiredPermission="cashbook.view"><AdminCashbook /></AdminProtectedRoute>} />
            <Route path="reports" element={<AdminProtectedRoute requiredPermission="pl_report.view"><AdminFinancialReports /></AdminProtectedRoute>} />
            <Route path="banners" element={<AdminProtectedRoute requiredPermission="banners.view"><AdminBanners /></AdminProtectedRoute>} />
            <Route path="coupons" element={<AdminProtectedRoute requiredPermission="coupons.view"><AdminCoupons /></AdminProtectedRoute>} />
            <Route path="reviews" element={<AdminProtectedRoute requiredPermission="reviews.view"><AdminReviews /></AdminProtectedRoute>} />
            <Route path="live-chat" element={<AdminProtectedRoute requiredPermission="chat.view"><AdminLiveChat /></AdminProtectedRoute>} />
            <Route path="messages" element={<AdminProtectedRoute requiredPermission="messages.view"><AdminMessages /></AdminProtectedRoute>} />
            <Route path="pages" element={<AdminProtectedRoute requiredPermission="pages.view"><AdminPages /></AdminProtectedRoute>} />
            <Route path="marketing" element={<AdminProtectedRoute requiredPermission="banners.view"><AdminMarketing /></AdminProtectedRoute>} />
            <Route path="marketing/tracking" element={<AdminProtectedRoute requiredPermission="banners.view"><AdminTracking /></AdminProtectedRoute>} />
            <Route path="settings" element={<AdminProtectedRoute requiredPermission="settings.view"><AdminSettings /></AdminProtectedRoute>} />
            <Route path="settings/users" element={<AdminProtectedRoute requiredPermission="users.view"><AdminUsers /></AdminProtectedRoute>} />
            <Route path="settings/roles" element={<AdminProtectedRoute requiredPermission="roles.view"><AdminRoles /></AdminProtectedRoute>} />
            <Route path="settings/activity" element={<AdminProtectedRoute requiredPermission="activity.view"><AdminActivityLogs /></AdminProtectedRoute>} />
            <Route path="change-password" element={<AdminChangePassword />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}
