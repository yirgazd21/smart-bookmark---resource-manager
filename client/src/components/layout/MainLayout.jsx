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

  const navLinks = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'My Bookmarks', path: '/bookmarks', icon: Bookmark },
    { name: 'Favorites', path: '/favorites', icon: Star },
    { name: 'Collections', path: '/collections', icon: FolderHeart },
    { name: 'Search', path: '/search', icon: Search },
    { name: 'Import', path: '/import', icon: Upload },
    { name: 'Export', path: '/export', icon: Download },
    { name: 'Link Health', path: '/health', icon: HeartCrack },
    { name: 'Settings', path: '/settings', icon: Settings }
  ];

  if (user && user.role === 'ADMIN') {
    navLinks.push({ name: 'Admin Dashboard', path: '/admin', icon: ShieldCheck });
  }

  const unreadNotifications = notifications.filter((n) => !n.isRead);
  const currentSidebarWidth = sidebarCollapsed ? '72px' : '260px';

  return (
    <div className="app-container" style={{ '--sidebar-dynamic-width': currentSidebarWidth }}>
      {/* Sidebar Panel */}
      <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div style={{
          padding: '1.5rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarCollapsed ? 'center' : 'space-between',
          borderBottom: '1px solid hsl(var(--border))',
          height: 'var(--navbar-height)'
        }}>
          {sidebarCollapsed ? (
            <button
              onClick={() => { setSidebarCollapsed(false); setTopicsFocused(true); }}
              title="Expand Sidebar"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'hsl(var(--primary) / 0.1)',
                color: 'hsl(var(--primary))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1rem',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              SB
            </button>
          ) : (
            <>
              {topicsFocused ? (
                <button
                  onClick={() => setTopicsFocused(false)}
                  title="Back to main menu"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'hsl(var(--primary))',
                    fontSize: '1.125rem',
                    fontWeight: 800,
                    padding: 0
                  }}
                >
                  <ChevronLeft size={20} />
                  <span>Explore Topics</span>
                </button>
              ) : (
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'hsl(var(--primary))', letterSpacing: '-0.5px' }}>SmartBookmark</h2>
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
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'hsl(var(--muted-foreground))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0.375rem',
                  borderRadius: '50%'
                }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                {topicsFocused ? <ChevronLeft size={18} /> : <Menu size={18} />}
              </button>
            </>
          )}
          <button
            style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--foreground))' }}
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        
        <nav ref={navRef} style={{ padding: '1rem 0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, overflowY: 'auto' }}>
          {!topicsFocused && navLinks.map((link) => {
            const LinkIcon = link.icon;
            const isActive = location.pathname === link.path || (link.path !== '/dashboard' && location.pathname.startsWith(link.path));
            return (
              <Link
                key={link.name}
                to={link.path}
                title={sidebarCollapsed ? link.name : undefined}
                onClick={() => setMobileMenuOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                  gap: sidebarCollapsed ? '0' : '0.75rem',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.875rem',
                  fontWeight: isActive ? 600 : 500,
                  backgroundColor: isActive ? 'hsl(var(--primary) / 0.1)' : 'transparent',
                  color: isActive ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))';
                    e.currentTarget.style.color = 'hsl(var(--foreground))';
                  }
                }}
                onMouseOut={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = 'hsl(var(--muted-foreground))';
                  }
                }}
              >
                <LinkIcon size={18} style={{ flexShrink: 0 }} />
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
                  style={{
                    fontSize: '10px',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    color: 'hsl(var(--muted-foreground))',
                    padding: '1.25rem 1.0625rem 0.5rem 1.0625rem',
                    borderTop: '1px solid hsl(var(--border) / 0.5)',
                    marginTop: '0.5rem',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                    display: 'block',
                    outline: 'none',
                    transition: 'color 0.2s'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.color = 'hsl(var(--primary))'}
                  onMouseOut={(e) => e.currentTarget.style.color = 'hsl(var(--muted-foreground))'}
                >
                  Explore Topics
                </button>
              )}

              {topicsFocused && !sidebarCollapsed && (
                <button
                  onClick={() => setTopicsFocused(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.625rem 0.75rem',
                    borderRadius: 'var(--radius)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: 'hsl(var(--primary))',
                    backgroundColor: 'hsl(var(--primary) / 0.05)',
                    border: 'none',
                    cursor: 'pointer',
                    width: '100%',
                    marginBottom: '0.75rem',
                    textAlign: 'left',
                    outline: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--primary) / 0.1)'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--primary) / 0.05)'}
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
                        <div key={cat._id} style={{ display: 'flex', flexDirection: 'column' }}>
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
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: sidebarCollapsed ? 'center' : 'space-between',
                              width: '100%',
                              padding: '0.625rem 0.75rem',
                              borderRadius: 'var(--radius)',
                              fontSize: '0.8125rem',
                              fontWeight: 500,
                              backgroundColor: 'transparent',
                              color: 'hsl(var(--muted-foreground))',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                              textAlign: 'left'
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))';
                              e.currentTarget.style.color = 'hsl(var(--foreground))';
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.color = 'hsl(var(--muted-foreground))';
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: sidebarCollapsed ? '0' : '0.5rem' }}>
                              <Sparkles size={14} style={{ color: 'hsl(var(--primary))', flexShrink: 0 }} />
                              {!sidebarCollapsed && cat.name}
                            </span>
                            {!sidebarCollapsed && <ChevronDown size={12} style={{ transform: isExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
                          </button>

                          {isExpanded && !sidebarCollapsed && (
                            <div style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem', marginBottom: '0.5rem', borderLeft: '1px solid hsl(var(--border))', marginLeft: '1.25rem' }}>
                              <Link to={`/explore?category=${cat.slug}`} style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>All {cat.name}</Link>
                              
                              <span style={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', color: 'hsl(var(--primary))', padding: '0.25rem 0.5rem 0 0.5rem' }}>Subcategories</span>
                              {cat.subcategories.map((sub) => (
                                <Link key={sub} to={getCategoryFilterLink(cat.slug, 'subcategory', sub)} style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', padding: '0.25rem 0.5rem', borderRadius: '4px', textTransform: 'capitalize' }}>
                                  {sub.replace('-', ' ')}
                                </Link>
                              ))}

                              <span style={{ fontSize: '9px', fontWeight: 'bold', textTransform: 'uppercase', color: 'hsl(var(--primary))', padding: '0.25rem 0.5rem 0 0.5rem' }}>Pricing</span>
                              <Link to={getCategoryFilterLink(cat.slug, 'pricing', 'free')} style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>Free</Link>
                              <Link to={getCategoryFilterLink(cat.slug, 'pricing', 'freemium')} style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>Freemium</Link>
                              <Link to={getCategoryFilterLink(cat.slug, 'pricing', 'paid')} style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>Paid</Link>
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
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                            gap: sidebarCollapsed ? '0' : '0.5rem',
                            padding: '0.625rem 0.75rem',
                            borderRadius: 'var(--radius)',
                            fontSize: '0.8125rem',
                            fontWeight: 500,
                            color: 'hsl(var(--muted-foreground))',
                            transition: 'all 0.2s'
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))';
                            e.currentTarget.style.color = 'hsl(var(--foreground))';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'hsl(var(--muted-foreground))';
                          }}
                        >
                          <Compass size={14} style={{ color: 'hsl(var(--primary))', flexShrink: 0 }} />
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
        <div style={{ display: 'flex', justifyContent: 'center', borderTop: '1px solid hsl(var(--border) / 0.5)', padding: '0.5rem 0' }}>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'hsl(var(--muted-foreground))',
              padding: '0.375rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* User Info / Profile Section */}
        <div style={{ padding: '0.75rem', borderTop: '1px solid hsl(var(--border))', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.375rem', justifyContent: sidebarCollapsed ? 'center' : 'flex-start' }}>
            <div
              title={sidebarCollapsed ? user?.username : undefined}
              style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'hsl(var(--primary))', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.875rem', flexShrink: 0 }}
            >
              {user?.username ? user.username.substring(0, 2).toUpperCase() : 'US'}
            </div>
            {!sidebarCollapsed && (
              <div style={{ overflow: 'hidden' }}>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{user?.username}</p>
                <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{user?.email}</p>
              </div>
            )}
          </div>
          
          <button
            onClick={handleLogout}
            title={sidebarCollapsed ? "Log Out" : undefined}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: sidebarCollapsed ? '0' : '0.75rem',
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: 'var(--radius)',
              fontSize: '0.875rem',
              fontWeight: 500,
              backgroundColor: 'transparent',
              color: 'hsl(var(--destructive))',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'left'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--destructive) / 0.08)'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <LogOut size={16} style={{ flexShrink: 0 }} />
            {!sidebarCollapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content">
        {/* Header Bar */}
        <header className="navbar">
          <button
            className="mobile-toggle-btn"
            style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--foreground))' }}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={24} />
          </button>
          
          <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{getPageTitle()}</h1>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: 'auto', position: 'relative' }}>
            {/* Notification Bell */}
            <button
              onClick={() => setShowNotificationList(!showNotificationList)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'hsl(var(--foreground))',
                position: 'relative',
                padding: '0.25rem',
                borderRadius: '50%'
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <Bell size={20} />
              {unreadNotifications.length > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  backgroundColor: 'hsl(var(--destructive))',
                  color: '#fff',
                  fontSize: '9px',
                  fontWeight: 'bold',
                  borderRadius: '50%',
                  width: '15px',
                  height: '15px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {unreadNotifications.length}
                </span>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'hsl(var(--foreground))',
                padding: '0.25rem',
                borderRadius: '50%'
              }}
              onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))'}
              onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Dropdown notification panel */}
            {showNotificationList && (
              <div className="glass-panel" style={{
                position: 'absolute',
                top: '40px',
                right: 0,
                width: '320px',
                maxHeight: '400px',
                overflowY: 'auto',
                zIndex: 100,
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid hsl(var(--border))', paddingBottom: '0.5rem' }}>
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 700 }}>Notifications</h4>
                  {unreadNotifications.length > 0 && (
                    <button onClick={markAllRead} style={{ background: 'none', border: 'none', color: 'hsl(var(--primary))', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
                      Mark all read
                    </button>
                  )}
                </div>
                
                {notifications.length === 0 ? (
                  <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', textAlign: 'center', padding: '1rem' }}>No notifications yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        style={{
                          padding: '0.5rem 0.75rem',
                          borderRadius: '4px',
                          border: '1px solid hsl(var(--border))',
                          backgroundColor: n.isRead ? 'transparent' : 'hsl(var(--primary) / 0.03)',
                          fontSize: '0.75rem'
                        }}
                      >
                        <p style={{ fontWeight: n.isRead ? 500 : 700 }}>{n.message}</p>
                        <span style={{ fontSize: '10px', color: 'hsl(var(--muted-foreground))' }}>{new Date(n.createdAt).toLocaleDateString()}</span>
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
