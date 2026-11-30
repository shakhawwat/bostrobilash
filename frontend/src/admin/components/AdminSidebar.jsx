import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  FilePlus,
  ReceiptText,
  BarChart3,
  Package,
  FolderTree,
  Boxes,
  ShoppingBag,
  Users,
  DollarSign,
  Truck,
  CreditCard,
  Receipt,
  BookOpen,
  PieChart,
  Image,
  Tag,
  Star,
  Activity,
  Megaphone,
  MessagesSquare,
  MessageSquare,
  FileText,
  Settings,
  KeyRound,
  ShieldCheck,
  UserCheck,
  History,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import chatService from '../../services/chatService';
import adminDashboardService from '../../services/adminDashboardService';
import adminAuthService from '../../services/adminAuthService';
import { hasPermission } from '../../utils/permissionUtils';

const navigationGroups = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    icon: LayoutDashboard,
    isDirect: true,
    path: '/admin',
    exact: true,
    permission: 'dashboard.view'
  },
  {
    id: 'sales',
    title: 'Sales',
    icon: ShoppingCart,
    items: [
      { label: 'Create Invoice', path: '/admin/invoices/create', icon: FilePlus, permission: 'invoices.create' },
      { label: 'Online Orders', path: '/admin/orders', icon: ShoppingCart, badgeKey: 'orders', permission: 'orders.view' },
      { label: 'Manual Sales', path: '/admin/manual-sales', icon: ReceiptText, permission: 'invoices.view' },
      { label: 'All Invoices', path: '/admin/invoices', icon: ShoppingCart, permission: 'invoices.view' },
      { label: 'Sales by Channel', path: '/admin/channel-reports', icon: BarChart3, permission: 'sales_report.view' }
    ]
  },
  {
    id: 'products',
    title: 'Products',
    icon: Package,
    items: [
      { label: 'All Products', path: '/admin/products', icon: Package, permission: 'products.view' },
      { label: 'Categories', path: '/admin/categories', icon: FolderTree, permission: 'categories.view' }
    ]
  },
  {
    id: 'inventory',
    title: 'Inventory',
    icon: Boxes,
    items: [
      { label: 'Stock Overview', path: '/admin/inventory', icon: Boxes, permission: 'inventory.view' }
    ]
  },
  {
    id: 'purchases',
    title: 'Purchases',
    icon: ShoppingBag,
    items: [
      { label: 'Purchases & Stock In', path: '/admin/purchases', icon: ShoppingBag, permission: 'purchases.view' }
    ]
  },
  {
    id: 'customers',
    title: 'Customers',
    icon: Users,
    items: [
      { label: 'All Customers', path: '/admin/customers', icon: Users, permission: 'customers.view' }
    ]
  },
  {
    id: 'delivery',
    title: 'Delivery',
    icon: Truck,
    items: [
      { label: 'Courier Management', path: '/admin/couriers', icon: Truck, permission: 'delivery.view' },
      { label: 'Delivery Zones', path: '/admin/delivery', icon: Truck, permission: 'delivery.view' },
      { label: 'COD Settlements', path: '/admin/cod-settlements', icon: DollarSign, permission: 'cod.view' }
    ]
  },
  {
    id: 'accounts',
    title: 'Accounts',
    icon: CreditCard,
    items: [
      { label: 'Accounts Overview', path: '/admin/accounts', icon: CreditCard, permission: 'bank.view' },
      { label: 'Expenses', path: '/admin/expenses', icon: Receipt, permission: 'expenses.view' },
      { label: 'Cashbook', path: '/admin/cashbook', icon: BookOpen, permission: 'cashbook.view' }
    ]
  },
  {
    id: 'reports',
    title: 'Reports',
    icon: PieChart,
    items: [
      { label: 'Financial Reports & P&L', path: '/admin/reports', icon: PieChart, permission: 'pl_report.view' }
    ]
  },
  {
    id: 'marketing',
    title: 'Marketing',
    icon: Megaphone,
    items: [
      { label: 'Hero Banners', path: '/admin/banners', icon: Image, permission: 'banners.view' },
      { label: 'Coupons & Discounts', path: '/admin/coupons', icon: Tag, permission: 'coupons.view' },
      { label: 'Reviews', path: '/admin/reviews', icon: Star, permission: 'reviews.view' },
      { label: 'Tracking & Analytics', path: '/admin/marketing/tracking', icon: Activity, permission: 'banners.view' },
      { label: 'Marketing & SEO', path: '/admin/marketing', icon: Megaphone, permission: 'banners.view' }
    ]
  },
  {
    id: 'support',
    title: 'Customer Support',
    icon: MessagesSquare,
    items: [
      { label: 'Live Chat', path: '/admin/live-chat', icon: MessagesSquare, badgeKey: 'chat', permission: 'chat.view' },
      { label: 'Contact Messages', path: '/admin/messages', icon: MessageSquare, permission: 'messages.view' }
    ]
  },
  {
    id: 'website',
    title: 'Website',
    icon: FileText,
    items: [
      { label: 'Pages & Policies', path: '/admin/pages', icon: FileText, permission: 'pages.view' }
    ]
  },
  {
    id: 'settings',
    title: 'Settings',
    icon: Settings,
    items: [
      { label: 'General Settings', path: '/admin/settings', icon: Settings, permission: 'settings.view' },
      { label: 'Team Members', path: '/admin/settings/users', icon: UserCheck, permission: 'users.view' },
      { label: 'Roles & Permissions', path: '/admin/settings/roles', icon: ShieldCheck, permission: 'roles.view' },
      { label: 'Activity History', path: '/admin/settings/activity', icon: History, permission: 'activity.view' },
      { label: 'Change Password', path: '/admin/change-password', icon: KeyRound }
    ]
  }
];

export default function AdminSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile
}) {
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const location = useLocation();

  // Find which group contains the current route pathname
  const getActiveGroupId = (pathname) => {
    for (const group of navigationGroups) {
      if (group.isDirect) {
        if (group.exact && pathname === group.path) return group.id;
        if (!group.exact && pathname.startsWith(group.path)) return group.id;
      } else if (group.items) {
        for (const item of group.items) {
          if (pathname === item.path || (item.path !== '/admin' && pathname.startsWith(item.path))) {
            return group.id;
          }
        }
      }
    }
    return null;
  };

  // State for single open accordion group
  const [expandedGroupId, setExpandedGroupId] = useState(() => {
    return getActiveGroupId(location.pathname);
  });

  // Automatically expand group containing active route on location change (or refresh)
  useEffect(() => {
    const activeId = getActiveGroupId(location.pathname);
    if (activeId && activeId !== 'dashboard') {
      setExpandedGroupId(activeId);
    }
  }, [location.pathname]);

  useEffect(() => {
    let isMounted = true;

    adminAuthService.getMe()
      .then((res) => {
        if (isMounted && res && res.admin) {
          setCurrentAdmin(res.admin);
        }
      })
      .catch(() => {});

    const fetchCounters = async () => {
      try {
        const [chatRes, dashRes] = await Promise.allSettled([
          chatService.getStats(),
          adminDashboardService.getDashboardStats()
        ]);

        if (isMounted && chatRes.status === 'fulfilled' && chatRes.value?.success) {
          setUnreadChatCount(chatRes.value.data?.waitingConversations || 0);
        }
        if (isMounted && dashRes.status === 'fulfilled' && dashRes.value?.success) {
          setPendingOrdersCount(dashRes.value.data?.businessOverview?.pendingOrders?.count || 0);
        }
      } catch (err) {}
    };

    fetchCounters();
    const interval = setInterval(fetchCounters, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Filter groups based on permissions
  const filteredGroups = navigationGroups.map(group => {
    if (group.isDirect) {
      if (group.permission && !hasPermission(group.permission, currentAdmin)) {
        return null;
      }
      return group;
    }

    const visibleItems = (group.items || []).filter(item => {
      if (!item.permission) return true;
      return hasPermission(item.permission, currentAdmin);
    });

    if (visibleItems.length === 0) return null;
    return { ...group, items: visibleItems };
  }).filter(Boolean);

  const toggleGroup = (groupId) => {
    setExpandedGroupId(prev => (prev === groupId ? null : groupId));
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="bb-admin-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`bb-admin-sidebar ${collapsed ? 'collapsed' : ''} ${
          mobileOpen ? 'mobile-open' : ''
        }`}
        aria-label="Admin Navigation"
      >
        {/* Fixed Brand Header */}
        <div className="bb-admin-sidebar-header">
          <div className="d-flex align-items-center gap-2 overflow-hidden">
            <BrandLogo />
            {!collapsed && (
              <span
                className="badge"
                style={{
                  backgroundColor: '#650D23',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: '700',
                  letterSpacing: '0.04em',
                  padding: '4px 7px'
                }}
              >
                {currentAdmin?.roleDetails?.name?.toUpperCase() || 'ADMIN'}
              </span>
            )}
          </div>
          <button
            type="button"
            className="btn btn-sm btn-link text-secondary p-0 d-lg-none"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Independent Scrolling Navigation List */}
        <nav className="bb-admin-sidebar-nav">
          {filteredGroups.map((group) => {
            const GroupIcon = group.icon;

            // Direct link (e.g. Dashboard)
            if (group.isDirect) {
              return (
                <div key={group.id} className={`bb-admin-nav-group group-${group.id}`}>
                  <NavLink
                    to={group.path}
                    end={group.exact}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      `bb-admin-nav-link ${isActive ? 'active' : ''}`
                    }
                    title={collapsed ? group.title : undefined}
                  >
                    <div className={`bb-sidebar-icon-wrap bb-sidebar-icon-${group.id}`}>
                      <GroupIcon size={18} className="flex-shrink-0" />
                    </div>
                    {!collapsed && (
                      <span className="bb-admin-nav-text flex-grow-1 text-truncate">
                        {group.title}
                      </span>
                    )}
                  </NavLink>
                </div>
              );
            }

            // Accordion collapsible group
            const isExpanded = expandedGroupId === group.id;
            const hasActiveChild = (group.items || []).some(
              item => location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path))
            );

            return (
              <div key={group.id} className={`bb-admin-nav-group group-${group.id}`}>
                {/* Group Heading / Accordion Trigger */}
                <button
                  type="button"
                  className={`bb-admin-nav-group-btn ${hasActiveChild ? 'has-active' : ''} ${isExpanded ? 'is-expanded' : ''}`}
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={isExpanded}
                  title={collapsed ? group.title : undefined}
                >
                  <div className="d-flex align-items-center gap-2 overflow-hidden">
                    <div className={`bb-sidebar-icon-wrap bb-sidebar-icon-${group.id}`}>
                      <GroupIcon size={18} className="flex-shrink-0" />
                    </div>
                    {!collapsed && (
                      <span className="text-truncate">{group.title}</span>
                    )}
                  </div>
                  {!collapsed && (
                    <ChevronRight
                      size={16}
                      className={`bb-admin-group-chevron ${isExpanded ? 'expanded' : ''}`}
                    />
                  )}
                </button>

                {/* Collapsible Submenu Items */}
                <div className={`bb-admin-group-items ${isExpanded || collapsed ? 'expanded' : 'collapsed'}`}>
                  {group.items.map((item, iIdx) => {
                    const ItemIcon = item.icon;
                    return (
                      <NavLink
                        key={iIdx}
                        to={item.path}
                        end={item.exact}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `bb-admin-nav-link bb-admin-nav-sublink ${isActive ? 'active' : ''}`
                        }
                        title={collapsed ? item.label : undefined}
                      >
                        <ItemIcon size={17} className="flex-shrink-0 text-muted" />
                        {!collapsed && (
                          <span className="bb-admin-nav-text flex-grow-1 text-truncate">
                            {item.label}
                          </span>
                        )}
                        {!collapsed && item.badgeKey === 'chat' && unreadChatCount > 0 && (
                          <span className="bb-sidebar-counter counter-chat">
                            {unreadChatCount}
                          </span>
                        )}
                        {!collapsed && item.badgeKey === 'orders' && pendingOrdersCount > 0 && (
                          <span className="bb-sidebar-counter counter-orders">
                            {pendingOrdersCount}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Desktop Collapse Toggle Footer */}
        <div className="bb-admin-sidebar-footer d-none d-lg-flex justify-content-end">
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary w-100 d-flex align-items-center justify-content-center gap-2"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{ height: '36px', fontSize: '13px' }}
          >
            {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> <span>Collapse</span></>}
          </button>
        </div>
      </aside>
    </>
  );
}
