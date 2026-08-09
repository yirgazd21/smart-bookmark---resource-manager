import React, { useState, useEffect } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import {
  Users,
  Bookmark,
  ShieldAlert,
  FolderOpen,
  Plus,
  Trash2,
  Edit,
  Globe,
  Star
} from 'lucide-react';

const AdminDashboard = () => {
  const { addNotification } = useNotification();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Section Navigation: 'stats', 'resources', 'categories', 'users'
  const [activeTab, setActiveTab] = useState('stats');

  // Resource Management States
  const [resources, setResources] = useState([]);
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [activeRes, setActiveRes] = useState(null);
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resDescription, setResDescription] = useState('');
  const [resCategory, setResCategory] = useState('');
  const [resLogo, setResLogo] = useState('');
  const [resThumbnail, setResThumbnail] = useState('');
  const [resStatus, setResStatus] = useState('ACTIVE');
  const [resFeatured, setResFeatured] = useState(false);
  const [submittingResource, setSubmittingResource] = useState(false);

  // Category Management States
  const [categories, setCategories] = useState([]);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [activeCat, setActiveCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catIcon, setCatIcon] = useState('Bookmark');
  const [submittingCategory, setSubmittingCategory] = useState(false);

  // Users List Cache
  const [usersList, setUsersList] = useState([]);

  const fetchAdminStats = async () => {
    try {
      const res = await api.get('/api/admin/stats');
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchResources = async () => {
    try {
      const res = await api.get('/api/resources?limit=100');
      if (res.ok) {
        const json = await res.json();
        setResources(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/api/categories');
      if (res.ok) {
        const json = await res.json();
        setCategories(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/api/admin/users');
      if (res.ok) {
        const json = await res.json();
        setUsersList(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchAdminStats(),
      fetchResources(),
      fetchCategories(),
      fetchUsers()
    ]);
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Category CRUD Handlers
  const handleOpenCreateCategory = () => {
    setActiveCat(null);
    setCatName('');
    setCatDescription('');
    setCatIcon('Bookmark');
    setCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat) => {
    setActiveCat(cat);
    setCatName(cat.name);
    setCatDescription(cat.description || '');
    setCatIcon(cat.icon || 'Bookmark');
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSubmittingCategory(true);
    try {
      let res;
      if (activeCat) {
        // Update
        res = await api.patch(`/api/admin/categories/${activeCat._id}`, {
          name: catName,
          description: catDescription,
          icon: catIcon
        });
      } else {
        // Create
        res = await api.post('/api/admin/categories', {
          name: catName,
          description: catDescription,
          icon: catIcon
        });
      }

      if (res.ok) {
        addNotification(activeCat ? 'Category updated successfully!' : 'Category created successfully!', 'success');
        setCategoryModalOpen(false);
        fetchCategories();
        fetchAdminStats();
      } else {
        const json = await res.json();
        addNotification(json.message || 'Error occurred', 'error');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingCategory(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Are you sure you want to delete this category? Platforms resources and bookmarks under it will be moved to default "Other" category.')) return;
    try {
      const res = await api.delete(`/api/admin/categories/${id}`);
      if (res.ok) {
        addNotification('Category deleted successfully!', 'success');
        fetchCategories();
        fetchAdminStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Resource CRUD Handlers
  const handleOpenCreateResource = () => {
    setActiveRes(null);
    setResTitle('');
    setResUrl('');
    setResDescription('');
    setResCategory(categories[0]?.slug || 'other');
    setResLogo('');
    setResThumbnail('');
    setResStatus('ACTIVE');
    setResFeatured(false);
    setResourceModalOpen(true);
  };

  const handleOpenEditResource = (res) => {
    setActiveRes(res);
    setResTitle(res.title);
    setResUrl(res.url);
    setResDescription(res.description || '');
    setResCategory(res.category?.slug || 'other');
    setResLogo(res.logo || '');
    setResThumbnail(res.thumbnail || '');
    setResStatus(res.status || 'ACTIVE');
    setResFeatured(res.featured || false);
    setResourceModalOpen(true);
  };

  const handleSaveResource = async (e) => {
    e.preventDefault();
    setSubmittingResource(true);
    try {
      let res;
      const payload = {
        title: resTitle,
        url: resUrl,
        description: resDescription,
        category: resCategory,
        logo: resLogo,
        thumbnail: resThumbnail,
        status: resStatus,
        featured: resFeatured
      };

      if (activeRes) {
        res = await api.patch(`/api/admin/resources/${activeRes._id}`, payload);
      } else {
        res = await api.post('/api/admin/resources', payload);
      }

      if (res.ok) {
        addNotification(activeRes ? 'Platform resource updated!' : 'Platform resource created!', 'success');
        setResourceModalOpen(false);
        fetchResources();
        fetchAdminStats();
      } else {
        const json = await res.json();
        addNotification(json.message || 'Error occurred', 'error');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingResource(false);
    }
  };

  const handleDeleteResource = async (id) => {
    if (!window.confirm('Are you sure you want to delete this Platform Resource? (User bookmarks linking to it will remain, but the global reference will be deleted).')) return;
    try {
      const res = await api.delete(`/api/admin/resources/${id}`);
      if (res.ok) {
        addNotification('Resource deleted successfully!', 'success');
        fetchResources();
        fetchAdminStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <Spinner />
        </div>
      </MainLayout>
    );
  }

  const statsObj = data?.stats || { totalUsers: 0, totalBookmarks: 0, totalResources: 0, totalCollections: 0, publicCollections: 0 };

  return (
    <MainLayout>
      <div className="page-container">
        
        {/* Admin Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid hsl(var(--border))', paddingBottom: '0.75rem', marginBottom: '2rem' }}>
          {['stats', 'resources', 'categories', 'users'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: 'none',
                border: 'none',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                borderBottom: activeTab === tab ? '2px solid hsl(var(--primary))' : 'none',
                color: activeTab === tab ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* View Switching */}
        {activeTab === 'stats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Stat Counters Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Users size={24} style={{ color: 'hsl(var(--primary))' }} />
                <div>
                  <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Total Users</p>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{statsObj.totalUsers}</h3>
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Bookmark size={24} style={{ color: 'hsl(var(--primary))' }} />
                <div>
                  <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Total Bookmarks</p>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{statsObj.totalBookmarks}</h3>
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <FolderOpen size={24} style={{ color: 'hsl(var(--primary))' }} />
                <div>
                  <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Platform Resources</p>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{statsObj.totalResources}</h3>
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <Globe size={24} style={{ color: 'hsl(var(--success))' }} />
                <div>
                  <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Public Collections</p>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{statsObj.publicCollections}</h3>
                </div>
              </div>
            </div>

            {/* Recent Audit Logs */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Recent Platform Activity Audit</h3>
              {(!data?.recentActivity || data.recentActivity.length === 0) ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>No audit logs recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {data.recentActivity.map((log) => (
                    <div key={log._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0.75rem', borderRadius: '4px', border: '1px solid hsl(var(--border))', fontSize: '0.8125rem' }}>
                      <div>
                        <strong>{log.userId?.username || 'System'}</strong>: {log.action}
                        <span style={{ marginLeft: '0.5rem', color: 'hsl(var(--muted-foreground))', fontSize: '11px' }}>
                          ({JSON.stringify(log.details)})
                        </span>
                      </div>
                      <span style={{ color: 'hsl(var(--muted-foreground))' }}>{new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Resources Management Section */}
        {activeTab === 'resources' && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Platform Resources ({resources.length})</h3>
              <Button size="small" onClick={handleOpenCreateResource}>
                <Plus size={16} /> Add Global Resource
              </Button>
            </div>
            
            <div style={{ overflowX: 'auto', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--secondary))', fontWeight: 600 }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Title</th>
                    <th style={{ padding: '0.75rem 1rem' }}>URL</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Category</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Saves</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Status</th>
                    <th style={{ padding: '0.75rem 1rem', width: '100px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resources.map((res) => (
                    <tr key={res._id} style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <img src={res.logo || 'https://via.placeholder.com/16'} alt="logo" style={{ width: '16px', height: '16px', objectFit: 'contain' }} onError={(e) => e.target.src = 'https://via.placeholder.com/16'} />
                          {res.title}
                          {res.featured && <Star size={12} fill="hsl(38 92% 50%)" color="hsl(38 92% 50%)" />}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', color: 'hsl(var(--muted-foreground))' }}>{res.url}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{res.category?.name || 'Other'}</td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 'bold' }}>{res.saveCount || 0}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span style={{
                          backgroundColor: res.status === 'ACTIVE' ? 'hsl(var(--success) / 0.1)' : 'hsl(var(--muted))',
                          color: res.status === 'ACTIVE' ? 'hsl(var(--success))' : 'hsl(var(--muted-foreground))',
                          fontSize: '10px', padding: '0.125rem 0.375rem', borderRadius: '4px', fontWeight: 700
                        }}>{res.status}</span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button onClick={() => handleOpenEditResource(res)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--muted-foreground))' }}><Edit size={14} /></button>
                          <button onClick={() => handleDeleteResource(res._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--destructive))' }}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories Section */}
        {activeTab === 'categories' && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Global Categories ({categories.length})</h3>
              <Button size="small" onClick={handleOpenCreateCategory}>
                <Plus size={16} /> Add Category
              </Button>
            </div>
            
            <div style={{ overflowX: 'auto', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--secondary))', fontWeight: 600 }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Icon</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Name</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Slug</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Description</th>
                    <th style={{ padding: '0.75rem 1rem', width: '100px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat._id} style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                      <td style={{ padding: '0.75rem 1rem', color: 'hsl(var(--primary))', fontWeight: 'bold' }}>{cat.icon || 'Bookmark'}</td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{cat.name}</td>
                      <td style={{ padding: '0.75rem 1rem', color: 'hsl(var(--muted-foreground))' }}>{cat.slug}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{cat.description || 'No description.'}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {cat.slug !== 'other' ? (
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button onClick={() => handleOpenEditCategory(cat)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--muted-foreground))' }}><Edit size={14} /></button>
                            <button onClick={() => handleDeleteCategory(cat._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--destructive))' }}><Trash2 size={14} /></button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '10px', color: 'hsl(var(--muted-foreground))', fontStyle: 'italic' }}>Protected</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Users Section */}
        {activeTab === 'users' && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1.5rem' }}>Platform User Accounts ({usersList.length})</h3>
            
            <div style={{ overflowX: 'auto', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--secondary))', fontWeight: 600 }}>
                    <th style={{ padding: '0.75rem 1rem' }}>Username</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Email</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Joined Date</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((usr) => (
                    <tr key={usr._id} style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{usr.username}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>{usr.email}</td>
                      <td style={{ padding: '0.75rem 1rem', color: 'hsl(var(--muted-foreground))' }}>{new Date(usr.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories Modal */}
        <Modal isOpen={categoryModalOpen} onClose={() => setCategoryModalOpen(false)} title={activeCat ? 'Edit Category' : 'Create Global Category'}>
          <form onSubmit={handleSaveCategory} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Category Name</label>
              <input
                type="text"
                placeholder="e.g. Developer Tools"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none' }}
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Description</label>
              <textarea
                rows={2}
                placeholder="Briefly describe topic contents..."
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none', resize: 'none' }}
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Icon Identifier (Lucide Icon name)</label>
              <input
                type="text"
                placeholder="e.g. Code, Palette, graduaction-cap"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none' }}
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
              />
            </div>
            <Button type="submit" isLoading={submittingCategory} style={{ marginTop: '0.5rem' }}>Save Category</Button>
          </form>
        </Modal>

        {/* Platform Resource Modal */}
        <Modal isOpen={resourceModalOpen} onClose={() => setResourceModalOpen(false)} title={activeRes ? 'Edit Platform Resource' : 'Add Platform Resource'}>
          <form onSubmit={handleSaveResource} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Title</label>
              <input
                type="text"
                placeholder="e.g. freeCodeCamp"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none' }}
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Website URL</label>
              <input
                type="text"
                placeholder="https://freecodecamp.org"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none' }}
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Description</label>
              <textarea
                rows={3}
                placeholder="Briefly describe platform resource..."
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none', resize: 'none' }}
                value={resDescription}
                onChange={(e) => setResDescription(e.target.value)}
              />
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Category</label>
                <select
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', outline: 'none' }}
                  value={resCategory}
                  onChange={(e) => setResCategory(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Status</label>
                <select
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', outline: 'none' }}
                  value={resStatus}
                  onChange={(e) => setResStatus(e.target.value)}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Favicon URL</label>
                <input
                  type="text"
                  placeholder="https://example.com/favicon.ico"
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none' }}
                  value={resLogo}
                  onChange={(e) => setResLogo(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 600 }}>Thumbnail URL</label>
                <input
                  type="text"
                  placeholder="https://example.com/thumb.jpg"
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', outline: 'none' }}
                  value={resThumbnail}
                  onChange={(e) => setResThumbnail(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                id="resFeatured"
                checked={resFeatured}
                onChange={(e) => setResFeatured(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <label htmlFor="resFeatured" style={{ fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }}>
                Feature this resource on discovery explore pages
              </label>
            </div>

            <Button type="submit" isLoading={submittingResource} style={{ marginTop: '0.5rem' }}>Save Platform Resource</Button>
          </form>
        </Modal>

      </div>
    </MainLayout>
  );
};

export default AdminDashboard;
