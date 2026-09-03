import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import {
  LayoutDashboard,
  Compass,
  Bookmark,
  Star,
  FolderHeart,
  Search,
  Upload,
  Download,
  Settings,
  ShieldCheck,
  LogOut,
  Sun,
  Moon,
  Bell,
  Menu,
  X,
  Sparkles,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HeartCrack
} from 'lucide-react';

const MainLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotificationList, setShowNotificationList] = useState(false);
  const [categories, setCategories] = useState([]);
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [topicsFocused, setTopicsFocused] = useState(false);
  const navRef = useRef(null);

  const handleExploreTopicsClick = () => {
    setTopicsFocused(!topicsFocused);
    if (navRef.current) {
      navRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fetch recent notifications
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await api.get('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.data);
      }
    } catch (e) {
      console.error('Failed to load notifications:', e);
    }
  };

  // Fetch global categories dynamically
  const fetchCategories = async () => {
    try {
      const res = await api.get('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.data);
      }
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // refresh every 1 minute
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleLogout = async () => {
    await logout();
    addNotification('Logged out successfully', 'info');
    navigate('/login');
  };

  const markAllRead = async () => {
    try {
      const res = await api.post('/api/notifications/read-all');
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        addNotification('All notifications marked as read', 'success');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'Dashboard';
    if (path === '/explore') return 'Explore Platform Resources';
    if (path === '/bookmarks') return 'My Bookmarks';
    if (path === '/favorites') return 'Favorite Bookmarks';
    if (path === '/collections') return 'My Collections';
    if (path === '/search') return 'Search';
    if (path === '/import') return 'Import Bookmarks';
    if (path === '/export') return 'Export Bookmarks';
    if (path === '/health') return 'Link Health Scan';
    if (path === '/settings') return 'Settings';
    if (path === '/admin') return 'Admin Dashboard';
    if (path.startsWith('/collections/')) return 'Collection Details';
    return 'SmartBookmark';
  };

  const toggleCategoryExpand = (slug) => {
    setExpandedCategory((prev) => (prev === slug ? null : slug));
  };

  const getCategoryFilterLink = (categorySlug, paramType, paramValue) => {
    const basePath = location.pathname === '/bookmarks' ? '/bookmarks' : '/explore';
    return `${basePath}?category=${categorySlug}&${paramType}=${paramValue}`;
  };

  const allNavLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'My Bookmarks', path: '/bookmarks', icon: Bookmark },
    { name: 'Favorites', path: '/favorites', icon: Star },
    { name: 'Collections', path: '/collections', icon: FolderHeart },
    { name: 'Import', path: '/import', icon: Upload },
    { name: 'Export', path: '/export', icon: Download },
    { name: 'Link Health', path: '/health', icon: HeartCrack },
    { name: 'Settings', path: '/settings', icon: Settings }
  ];

  const navLinks = user 
    ? allNavLinks 
    : [{ name: 'Explore', path: '/explore', icon: Compass }];

  if (user && user.role === 'ADMIN') {
    navLinks.push({ name: 'Admin Dashboard', path: '/admin', icon: ShieldCheck });
  }

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const currentSidebarWidth = sidebarCollapsed ? '72px' : '260px';

  return (
    <div className="app-container" style={{ '--sidebar-dynamic-width': currentSidebarWidth }}>
      {/* Sidebar Panel */}
      <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className={`py-6 px-4 flex items-center border-b border-border h-[var(--navbar-height)] ${sidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
          {sidebarCollapsed ? (
            <Link
              to="/dashboard"
              title="SmartBookmark Home"
              className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-secondary transition-all"
            >
              <img src="/logo.png" alt="SmartBookmark Logo" className="w-8 h-8 object-contain" />
            </Link>
          ) : (
            <>
              {topicsFocused ? (
                <button
                  onClick={() => setTopicsFocused(false)}
                  title="Back to main menu"
                  className="flex items-center gap-2 bg-transparent border-none cursor-pointer text-primary text-lg font-extrabold p-0"
                >
                  <ChevronLeft size={20} />
                  <span>Explore Topics</span>
                </button>
              ) : (
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2.5 text-primary no-underline group hover:opacity-90 transition-opacity"
                >
                  <img src="/logo.png" alt="SmartBookmark Logo" className="w-8 h-8 object-contain" />
                  <span className="text-lg font-extrabold tracking-tight">SmartBookmark</span>
                </Link>
              )}
              
              <button
                onClick={() => {
                  if (topicsFocused) {
                    setTopicsFocused(false);
                  } else {
                    setSidebarCollapsed(true);
                  }
                }}
                title={topicsFocused ? "Back to main menu" : "Collapse Sidebar"}
                className="bg-transparent border-none cursor-pointer text-muted-foreground flex items-center justify-center p-1.5 rounded-full hover:bg-secondary transition-colors"
              >
                {topicsFocused ? <ChevronLeft size={18} /> : <Menu size={18} />}
              </button>
            </>
          )}
          <button
            className="mobile-close-btn hidden bg-transparent border-none cursor-pointer text-foreground"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        
        <nav ref={navRef} className="py-4 px-2 flex flex-col gap-1 flex-1 overflow-y-auto">
          {!topicsFocused && navLinks.map((link) => {
            const LinkIcon = link.icon;
            const isActive = location.pathname === link.path || (link.path !== '/dashboard' && location.pathname.startsWith(link.path));
            return (
              <Link
                key={link.name}
                to={link.path}
                title={sidebarCollapsed ? link.name : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center p-3 rounded text-sm transition-all ${
                  sidebarCollapsed ? 'justify-center gap-0' : 'justify-start gap-3'
                } ${
                  isActive ? 'font-semibold bg-primary/10 text-primary' : 'font-medium bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`}
              >
                <LinkIcon size={18} className="shrink-0" />
                {!sidebarCollapsed && <span>{link.name}</span>}
              </Link>
            );
          })}

          {/* Dynamic Categories Section */}
          {categories.length > 0 && (
            <>
              {!topicsFocused && !sidebarCollapsed && (
                <button
                  onClick={handleExploreTopicsClick}
                  className="text-[10px] font-bold uppercase text-muted-foreground py-2.5 px-4.5 border-t border-t-border/50 mt-2 bg-transparent border-none cursor-pointer text-left w-full block outline-none transition-colors hover:text-primary"
                >
                  Explore Topics
                </button>
              )}

              {topicsFocused && !sidebarCollapsed && (
                <button
                  onClick={() => setTopicsFocused(false)}
                  className="flex items-center gap-2 py-2.5 px-3 rounded text-xs font-semibold text-primary bg-primary/5 border-none cursor-pointer w-full mb-3 text-left outline-none transition-colors hover:bg-primary/10"
                >
                  <ChevronLeft size={14} />
                  Back to Main Menu
                </button>
              )}
              
              {(topicsFocused || !sidebarCollapsed || sidebarCollapsed) && (
                <>
                  {categories.filter(c => c.slug !== 'other').map((cat) => {
                    const hasSub = cat.subcategories && cat.subcategories.length > 0;
                    const isExpanded = expandedCategory === cat.slug;
                    
                    if (hasSub) {
                      return (
                        <div key={cat._id} className="flex flex-col">
                          <button
                            onClick={() => {
                              if (sidebarCollapsed) {
                                setSidebarCollapsed(false);
                                setExpandedCategory(cat.slug);
                              } else {
                                toggleCategoryExpand(cat.slug);
                              }
                            }}
                            title={sidebarCollapsed ? cat.name : undefined}
                            className={`w-full py-2.5 px-3 rounded text-[0.8125rem] font-medium bg-transparent text-muted-foreground border-none cursor-pointer transition-all text-left flex items-center hover:bg-secondary hover:text-foreground ${
                              sidebarCollapsed ? 'justify-center' : 'justify-between'
                            }`}
                          >
                            <span className={`flex items-center ${sidebarCollapsed ? 'gap-0' : 'gap-2'}`}>
                              <Sparkles size={14} className="text-primary shrink-0" />
                              {!sidebarCollapsed && cat.name}
                            </span>
                            {!sidebarCollapsed && <ChevronDown size={12} className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />}
                          </button>

                          {isExpanded && !sidebarCollapsed && (
                            <div className="pl-5 flex flex-col gap-1 mt-1 mb-2 border-l border-l-border ml-5">
                              <Link to={`/explore?category=${cat.slug}`} className="text-xs text-muted-foreground py-1 px-2 rounded hover:bg-secondary hover:text-foreground transition-colors">All {cat.name}</Link>
                              
                              <span className="text-[9px] font-bold uppercase text-primary pt-1 px-2 pb-0">Subcategories</span>
                              {cat.subcategories.map((sub) => (
                                <Link key={sub} to={getCategoryFilterLink(cat.slug, 'subcategory', sub)} className="text-xs text-muted-foreground py-1 px-2 rounded hover:bg-secondary hover:text-foreground transition-colors capitalize">
                                  {sub.replace('-', ' ')}
                                </Link>
                              ))}

                              <span className="text-[9px] font-bold uppercase text-primary pt-1 px-2 pb-0">Pricing</span>
                              <Link to={getCategoryFilterLink(cat.slug, 'pricing', 'free')} className="text-xs text-muted-foreground py-1 px-2 rounded hover:bg-secondary hover:text-foreground transition-colors">Free</Link>
                              <Link to={getCategoryFilterLink(cat.slug, 'pricing', 'freemium')} className="text-xs text-muted-foreground py-1 px-2 rounded hover:bg-secondary hover:text-foreground transition-colors">Freemium</Link>
                              <Link to={getCategoryFilterLink(cat.slug, 'pricing', 'paid')} className="text-xs text-muted-foreground py-1 px-2 rounded hover:bg-secondary hover:text-foreground transition-colors">Paid</Link>
                            </div>
                          )}
                        </div>
                      );
                    } else {
                      return (
                        <Link
                          key={cat._id}
                          to={`/explore?category=${cat.slug}`}
                          title={sidebarCollapsed ? cat.name : undefined}
                          className={`flex items-center py-2.5 px-3 rounded text-[0.8125rem] font-medium text-muted-foreground transition-all hover:bg-secondary hover:text-foreground ${
                            sidebarCollapsed ? 'justify-center gap-0' : 'justify-start gap-2'
                          }`}
                        >
                          <Compass size={14} className="text-primary shrink-0" />
                          {!sidebarCollapsed && cat.name}
                        </Link>
                      );
                    }
                  })}
                </>
              )}
            </>
          )}
        </nav>

        {/* Sidebar Compress / Expand Button */}
        <div className="flex justify-center border-t border-t-border/50 py-2">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="bg-transparent border-none cursor-pointer text-muted-foreground p-1.5 rounded-full flex items-center justify-center hover:bg-secondary transition-colors"
          >
            {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* User Info / Profile Section */}
        <div className="p-3 border-t border-t-border flex flex-col gap-2">
          {user ? (
            <>
              <div className={`flex items-center gap-3 p-1.5 ${sidebarCollapsed ? 'justify-center' : 'justify-start'}`}>
                <div
                  title={sidebarCollapsed ? user?.username : undefined}
                  className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm shrink-0"
                >
                  {user?.username ? user.username.substring(0, 2).toUpperCase() : 'US'}
                </div>
                {!sidebarCollapsed && (
                  <div className="overflow-hidden">
                    <p className="text-sm font-semibold truncate">{user?.username}</p>
                    <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                  </div>
                )}
              </div>
              
              <button
                onClick={handleLogout}
                title={sidebarCollapsed ? "Log Out" : undefined}
                className={`flex items-center py-2 px-3 rounded text-sm font-medium bg-transparent text-destructive border-none cursor-pointer transition-colors text-left hover:bg-destructive/8 ${
                  sidebarCollapsed ? 'justify-center gap-0' : 'justify-start gap-3'
                }`}
              >
                <LogOut size={16} className="shrink-0" />
                {!sidebarCollapsed && <span>Log Out</span>}
              </button>
            </>
          ) : (
            <Link
              to="/login"
              title={sidebarCollapsed ? "Log In" : undefined}
              className={`flex items-center py-2 px-3 rounded text-sm font-bold bg-primary text-primary-foreground border-none cursor-pointer transition-colors text-center hover:bg-primary/90 ${
                sidebarCollapsed ? 'justify-center gap-0' : 'justify-center gap-2'
              }`}
            >
              {!sidebarCollapsed && <span>Log In / Sign Up</span>}
              {sidebarCollapsed && <span className="font-bold">In</span>}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content">
        {/* Header Bar */}
        <header className="navbar">
          <button
            className="mobile-toggle-btn hidden bg-transparent border-none cursor-pointer text-foreground"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={24} />
          </button>
          
          <h1 className="text-xl font-extrabold">{getPageTitle()}</h1>
          
          <div className="flex items-center gap-4 ml-auto relative">
            {/* Notification Bell */}
            <button
              onClick={() => setShowNotificationList(!showNotificationList)}
              className="bg-transparent border-none cursor-pointer text-foreground relative p-1 rounded-full hover:bg-secondary transition-colors"
            >
              <Bell size={20} />
              {unreadNotifications.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-destructive text-white text-[9px] font-bold rounded-full w-3.5 h-3.5 flex items-center justify-center">
                  {unreadNotifications.length}
                </span>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="bg-transparent border-none cursor-pointer text-foreground p-1 rounded-full hover:bg-secondary transition-colors"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Dropdown notification panel */}
            {showNotificationList && (
              <div className="glass-panel absolute top-10 right-0 w-[320px] max-h-[400px] overflow-y-auto z-[100] p-4 flex flex-col gap-3 shadow-lg">
                <div className="flex justify-between items-center border-b border-border pb-2">
                  <h4 className="text-sm font-bold">Notifications</h4>
                  {unreadNotifications.length > 0 && (
                    <button onClick={markAllRead} className="bg-transparent border-none text-primary text-[11px] font-semibold cursor-pointer hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                
                {notifications.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center p-4">No notifications yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`py-2 px-3 rounded border border-border text-xs ${
                          n.isRead ? 'bg-transparent' : 'bg-primary/3'
                        }`}
                      >
                        <p className={n.isRead ? 'font-medium' : 'font-bold'}>{n.message}</p>
                        <span className="text-[10px] text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>
        
        {/* Children Page */}
        <main className="content-viewport">
          {children}
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
