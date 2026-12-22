import { useNavigate, useLocation } from "react-router-dom"
import { useAdminAuth } from "../../../hooks/useAdminAuth";
import AdminAuthModal from "../components/AdminAuthModal";
import {
  LuBookOpen, LuChevronLeft, LuChevronRight, LuClipboardList, LuFileText, LuGraduationCap, LuLibrary,
  LuLogOut, LuMenu, LuMonitorPlay, LuPresentation, LuRefreshCw, LuServer, LuSettings, LuShieldCheck,
  LuUser, LuUserCheck, LuUserPlus, LuUsers, LuWallet, LuX,
} from "react-icons/lu";
import { RiMoneyDollarBoxLine } from "react-icons/ri";
import { MdOutlineDashboard } from "react-icons/md";
import { useState, useEffect } from "react"
import "./AdminLayout.css"

// Sidebar sections. Each page lives under the category it belongs to, so pages no longer repeat their own tab bars.
const MENU = [
  {
    category: "Overview",
    items: [{ label: "Dashboard", path: "/admin", subtitle: "Welcome back! Here is your school overview.", icon: <MdOutlineDashboard /> }],
  },
  {
    category: "Students",
    items: [
      { label: "All Students", path: "/admin/students", subtitle: "Manage student records and graduate students", icon: <LuUsers /> },
      { label: "Applications", path: "/admin/applications", subtitle: "Manage and review student applications", icon: <LuFileText /> },
      { label: "Admissions", path: "/admin/admissions", subtitle: "Fill in all required information to create a new student record", icon: <LuUserPlus /> },
      { label: "School Fees", path: "/admin/update-fee", subtitle: "Manage student upfront payments and track balances", icon: <LuWallet /> },
      { label: "Student Records", path: "/admin/details", subtitle: "View and edit student and alumni information", icon: <LuClipboardList /> },
      { label: "Alumni", path: "/admin/alumni", subtitle: "View graduated students and their academic records", icon: <LuGraduationCap /> },
    ],
  },
  {
    category: "Academics",
    items: [
      { label: "Courses", path: "/admin/courses", subtitle: "Create and manage courses for your e-learning platform", icon: <LuBookOpen /> },
      { label: "Curriculum", path: "/admin/curriculum", subtitle: "Manage course curriculum and content", icon: <LuLibrary /> },
      { label: "Tutors", path: "/admin/tutors", subtitle: "Manage tutors, their profiles and course assignments", icon: <LuPresentation /> },
      { label: "Allotment", path: "/admin/assignments", icon: <LuUserCheck /> },
    ],
  },
  {
    category: "Finance",
    items: [{ label: "Settlements", path: "/admin/settlements", subtitle: "Manage tutor payments and track financial metrics", icon: <RiMoneyDollarBoxLine /> }],
  },
  {
    category: "E-Learning",
    items: [{ label: "Zoezi Soma", path: "/admin/soma", subtitle: "Manage and monitor all e-learning platform users", icon: <LuMonitorPlay /> }],
  },
  {
    category: "System",
    items: [
      { label: "System Management", path: "/admin/system", subtitle: "Manage system settings and configurations", icon: <LuSettings /> },
      { label: "Admin Users", path: "/admin/admins", subtitle: "Manage who can sign in to this admin panel", icon: <LuShieldCheck /> },
      { label: "Server Subscriptions", path: "/admin/trylist", icon: <LuServer /> },
    ],
  },
]

const COLLAPSED_KEY = "adminSidebarCollapsed"

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === "true"
  } catch {
    return false
  }
}

const adminName = () => {
  try {
    return JSON.parse(localStorage.getItem('adminAuth'))?.username || 'Admin User'
  } catch {
    return 'Admin User'
  }
}

export default function AdminLayout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [hasCheckedInitialAuth, setHasCheckedInitialAuth] = useState(false)

  const { isAuthenticated, isChecking, login, logout, checkAuth } = useAdminAuth()

  const isActive = (path) => location.pathname === path

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, String(!prev))
      } catch {
        // Remembering the choice is a convenience; the toggle still works without storage.
      }
      return !prev
    })
  }

  const go = (path) => {
    navigate(path)
    setMobileOpen(false)
  }

  // Check authentication on mount
  useEffect(() => {
    const initialCheck = async () => {
      await checkAuth();
      setHasCheckedInitialAuth(true);
    };

    initialCheck();
  }, [checkAuth]);

  // Show modal only after initial check and if not authenticated
  useEffect(() => {
    if (hasCheckedInitialAuth && !isChecking && !isAuthenticated) {
      setShowAuthModal(true);
    }
  }, [hasCheckedInitialAuth, isAuthenticated, isChecking]);

  // Close modal when authenticated
  useEffect(() => {
    if (isAuthenticated && showAuthModal) {
      setShowAuthModal(false);
    }
  }, [isAuthenticated, showAuthModal]);

  const handleLogin = async (username, password) => {
    return await login(username, password);
  };

  const handleModalClose = () => {
    // Only navigate away if still not authenticated
    if (!isAuthenticated) {
      navigate('/');
    }
    setShowAuthModal(false);
  };

  const handleLogout = () => {
    logout();
    // Show modal again after logout
    setShowAuthModal(true);
  }

  // Show loading while checking initial authentication
  if (!hasCheckedInitialAuth || isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  const name = adminName()
  // The top bar shows the open page's title, so pages don't spend their first screen on a heading
  const page = MENU.flatMap((section) => section.items).find((item) => isActive(item.path))

  return (
    <>
      <AdminAuthModal
        isOpen={showAuthModal}
        onClose={handleModalClose}
        onAuthenticate={handleLogin}
        isChecking={isChecking}
      />

      {isAuthenticated && (
        <div className="admin-container">
          {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

          {/* Sidebar */}
          <aside className={`admin-sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}>
            {/* Edge controls: collapse/expand and refresh, always reachable even when collapsed */}
            <div className="sidebar-edge-controls">
              <button
                className="edge-btn edge-btn-toggle"
                onClick={toggleCollapsed}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <LuChevronRight /> : <LuChevronLeft />}
              </button>
              <button
                className="edge-btn"
                onClick={() => window.location.reload()}
                title="Refresh page"
                aria-label="Refresh page"
              >
                <LuRefreshCw />
              </button>
            </div>

            <div className="sidebar-header">
              <div className="sidebar-logo">
                <img src="/favicon.png" alt="Nairobi Zoezi Institute" />
              </div>
              <div className="sidebar-brand">
                <span className="sidebar-title">NZI Admin</span>
                <span className="sidebar-subtitle">Nairobi Zoezi Institute</span>
              </div>
              <button className="sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <LuX />
              </button>
            </div>

            <nav className="sidebar-nav">
              {MENU.map((section) => (
                <div key={section.category} className="nav-section">
                  <div className="nav-category">{section.category}</div>
                  <div className={`nav-group ${section.items.length > 1 ? "tree" : ""}`}>
                    {section.items.map((item) => (
                      <button
                        key={item.path}
                        onClick={() => go(item.path)}
                        className={`nav-item ${isActive(item.path) ? "active" : ""}`}
                        title={collapsed ? item.label : undefined}
                        aria-current={isActive(item.path) ? "page" : undefined}
                      >
                        <span className="nav-icon">{item.icon}</span>
                        <span className="nav-label">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="sidebar-footer">
              <div className="user-card">
                <div className="user-avatar">
                  <LuUser />
                </div>
                <div className="user-info">
                  <span className="user-name">{name}</span>
                  <span className="user-role">Administrator</span>
                </div>
                <button className="logout-btn" onClick={handleLogout} title="Log out" aria-label="Log out">
                  <LuLogOut />
                </button>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="admin-content">
            <div className="admin-header">
              <div className="admin-header-title">
                <button className="mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu">
                  <LuMenu />
                </button>
                <div className="admin-page-heading">
                  <h1>{page?.label || "Admin"}</h1>
                  {page?.subtitle && <p>{page.subtitle}</p>}
                </div>
              </div>
              <div className="admin-user">
                <span className="font-bold capitalize">{name}</span>
                <div className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded">
                  ● Authenticated
                </div>
              </div>
            </div>
            <div className="admin-body">
              {children}
            </div>
          </main>
        </div>
      )}
    </>
  );
}
