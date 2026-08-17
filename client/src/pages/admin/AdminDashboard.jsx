import React, { useState, useEffect } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import LogoAvatar from '../../components/common/LogoAvatar';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import useDebounce from '../../hooks/useDebounce';
import {
  Users,
  Bookmark,
  ShieldAlert,
  FolderOpen,
  Plus,
  Trash2,
  Edit,
  Globe,
  Star,
  Search,
  ChevronLeft,
  ChevronRight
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
  const [resSubcategory, setResSubcategory] = useState('');
  const [resPricing, setResPricing] = useState('unknown');
  const [resLogo, setResLogo] = useState('');
  const [resThumbnail, setResThumbnail] = useState('');
  const [resStatus, setResStatus] = useState('ACTIVE');
  const [resFeatured, setResFeatured] = useState(false);
  const [submittingResource, setSubmittingResource] = useState(false);
  const [resTags, setResTags] = useState('');

  // Resource Search and Pagination States
  const [resSearch, setResSearch] = useState('');
  const debouncedResSearch = useDebounce(resSearch, 300);
  const [resPage, setResPage] = useState(1);
  const [resTotalPages, setResTotalPages] = useState(1);

  // Category Management States
  const [categories, setCategories] = useState([]);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [activeCat, setActiveCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catIcon, setCatIcon] = useState('Bookmark');
  const [submittingCategory, setSubmittingCategory] = useState(false);
  const [catSubcategories, setCatSubcategories] = useState('');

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

  const fetchResources = async (page = resPage, search = debouncedResSearch) => {
    try {
      const params = new URLSearchParams({
        page,
        limit: 10,
        search
      });
      const res = await api.get(`/api/resources?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setResources(json.data);
        setResTotalPages(json.totalPages || 1);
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

  useEffect(() => {
    setResPage(1);
  }, [debouncedResSearch]);

  useEffect(() => {
    if (!loading) {
      fetchResources(resPage, debouncedResSearch);
    }
  }, [resPage, debouncedResSearch, activeTab]);

  // Category CRUD Handlers
  const handleOpenCreateCategory = () => {
    setActiveCat(null);
    setCatName('');
    setCatDescription('');
    setCatIcon('Bookmark');
    setCatSubcategories('');
    setCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat) => {
    setActiveCat(cat);
    setCatName(cat.name);
    setCatDescription(cat.description || '');
    setCatIcon(cat.icon || 'Bookmark');
    setCatSubcategories(cat.subcategories ? cat.subcategories.join(', ') : '');
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setSubmittingCategory(true);
    try {
      let res;
      const payload = {
        name: catName,
        description: catDescription,
        icon: catIcon,
        subcategories: catSubcategories
      };

      if (activeCat) {
        // Update
        res = await api.patch(`/api/admin/categories/${activeCat._id}`, payload);
      } else {
        // Create
        res = await api.post('/api/admin/categories', payload);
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
    setResSubcategory('');
    setResPricing('unknown');
    setResTags('');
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
    setResSubcategory(res.subcategory || '');
    setResPricing(res.pricing || 'unknown');
    setResTags(res.tags ? res.tags.map(t => typeof t === 'string' ? t : t.name).join(', ') : '');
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
        subcategory: resSubcategory,
        pricing: resPricing,
        tags: resTags,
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
        <div className="flex justify-center items-center flex-1">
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
        <div className="flex gap-2 border-b border-border pb-3 mb-8">
          {['stats', 'resources', 'categories', 'users'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`bg-transparent border-none py-2 px-4 text-sm font-semibold cursor-pointer border-b-2 capitalize transition-colors ${
                activeTab === tab ? 'border-b-primary text-primary' : 'border-b-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* View Switching */}
        {activeTab === 'stats' && (
          <div className="flex flex-col gap-8">
            {/* Stat Counters Grid */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6">
              <div className="glass-panel p-6 flex items-center gap-4">
                <Users size={24} className="text-primary" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Total Users</p>
                  <h3 className="text-2xl font-extrabold">{statsObj.totalUsers}</h3>
                </div>
              </div>
              <div className="glass-panel p-6 flex items-center gap-4">
                <Bookmark size={24} className="text-primary" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Total Bookmarks</p>
                  <h3 className="text-2xl font-extrabold">{statsObj.totalBookmarks}</h3>
                </div>
              </div>
              <div className="glass-panel p-6 flex items-center gap-4">
                <FolderOpen size={24} className="text-primary" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Platform Resources</p>
                  <h3 className="text-2xl font-extrabold">{statsObj.totalResources}</h3>
                </div>
              </div>
              <div className="glass-panel p-6 flex items-center gap-4">
                <Globe size={24} className="text-success" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Public Collections</p>
                  <h3 className="text-2xl font-extrabold">{statsObj.publicCollections}</h3>
                </div>
              </div>
            </div>

            {/* Recent Audit Logs */}
            <div className="glass-panel p-6">
              <h3 className="text-base font-bold mb-4">Recent Platform Activity Audit</h3>
              {(!data?.recentActivity || data.recentActivity.length === 0) ? (
                <div className="p-6 text-center text-muted-foreground">No audit logs recorded yet.</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {data.recentActivity.map((log) => (
                    <div key={log._id} className="flex justify-between py-2 px-3 rounded border border-border text-[0.8125rem]">
                      <div>
                        <strong>{log.userId?.username || 'System'}</strong>: {log.action}
                        <span className="ml-2 text-muted-foreground text-[11px]">
                          ({JSON.stringify(log.details)})
                        </span>
                      </div>
                      <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleTimeString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Resources Management Section */}
        {activeTab === 'resources' && (
          <div className="glass-panel p-6">
            <div className="flex justify-between items-center flex-wrap gap-4 mb-6">
              <h3 className="text-base font-bold">Platform Resources ({resources.length})</h3>
              
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <input
                    type="text"
                    placeholder="Search resources by title, url..."
                    className="w-full py-1.5 pl-8 pr-3 rounded border border-border bg-transparent text-foreground text-xs outline-none focus:border-primary"
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                  />
                  <Search size={14} className="absolute left-2.5 top-[9px] text-muted-foreground" />
                </div>

                <Button size="small" onClick={handleOpenCreateResource}>
                  <Plus size={16} /> Add Global Resource
                </Button>
              </div>
            </div>
            
            <div className="overflow-x-auto border border-border rounded">
              <table className="w-full border-collapse text-[0.8125rem] text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary font-semibold">
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">URL</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Saves</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 w-[100px]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resources.map((res) => (
                    <tr key={res._id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-semibold">
                        <span className="flex items-center gap-2">
                          <LogoAvatar logo={res.logo} title={res.title} size={16} />
                          {res.title}
                          {res.featured && <Star size={12} fill="hsl(38 92% 50%)" color="hsl(38 92% 50%)" />}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{res.url}</td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span>{res.category?.name || 'Other'}</span>
                          {res.subcategory && <span className="text-[10px] text-muted-foreground font-medium capitalize">{res.subcategory.replace('-', ' ')}</span>}
                          {res.pricing && res.pricing !== 'unknown' && <span className="text-[9px] uppercase tracking-wider font-bold text-primary">{res.pricing}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold">{res.saveCount || 0}</td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] py-0.5 px-1.5 rounded font-bold ${
                          res.status === 'ACTIVE' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
                        }`}>{res.status}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button onClick={() => handleOpenEditResource(res)} className="bg-transparent border-none cursor-pointer text-muted-foreground hover:text-foreground transition-colors"><Edit size={14} /></button>
                          <button onClick={() => handleDeleteResource(res._id)} className="bg-transparent border-none cursor-pointer text-destructive hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {resTotalPages > 1 && (
              <div className="flex justify-between items-center mt-4 pt-4 border-t border-border">
                <span className="text-xs text-muted-foreground">
                  Page <strong>{resPage}</strong> of <strong>{resTotalPages}</strong>
                </span>
                
                <div className="flex gap-2">
                  <button
                    disabled={resPage === 1}
                    onClick={() => setResPage(prev => Math.max(prev - 1, 1))}
                    className="p-1.5 rounded border border-border bg-transparent text-foreground cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-secondary transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    disabled={resPage === resTotalPages}
                    onClick={() => setResPage(prev => Math.min(prev + 1, resTotalPages))}
                    className="p-1.5 rounded border border-border bg-transparent text-foreground cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-secondary transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Categories Section */}
        {activeTab === 'categories' && (
          <div className="glass-panel p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-base font-bold">Global Categories ({categories.length})</h3>
              <Button size="small" onClick={handleOpenCreateCategory}>
                <Plus size={16} /> Add Category
              </Button>
            </div>
            
            <div className="overflow-x-auto border border-border rounded">
              <table className="w-full border-collapse text-[0.8125rem] text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary font-semibold">
                    <th className="py-3 px-4">Icon</th>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4 w-[100px]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat._id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 text-primary font-bold">{cat.icon || 'Bookmark'}</td>
                      <td className="py-3 px-4 font-semibold">{cat.name}</td>
                      <td className="py-3 px-4 text-muted-foreground">{cat.slug}</td>
                      <td className="py-3 px-4">{cat.description || 'No description.'}</td>
                      <td className="py-3 px-4">
                        {cat.slug !== 'other' ? (
                          <div className="flex gap-2">
                            <button onClick={() => handleOpenEditCategory(cat)} className="bg-transparent border-none cursor-pointer text-muted-foreground hover:text-foreground transition-colors"><Edit size={14} /></button>
                            <button onClick={() => handleDeleteCategory(cat._id)} className="bg-transparent border-none cursor-pointer text-destructive hover:text-red-600 transition-colors"><Trash2 size={14} /></button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground italic">Protected</span>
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
          <div className="glass-panel p-6">
            <h3 className="text-base font-bold mb-4">Platform User Accounts ({usersList.length})</h3>
            
            <div className="overflow-x-auto border border-border rounded">
              <table className="w-full border-collapse text-[0.8125rem] text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary font-semibold">
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Joined Date</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((usr) => (
                    <tr key={usr._id} className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-semibold">{usr.username}</td>
                      <td className="py-3 px-4">{usr.email}</td>
                      <td className="py-3 px-4 text-muted-foreground">{new Date(usr.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories Modal */}
        <Modal isOpen={categoryModalOpen} onClose={() => setCategoryModalOpen(false)} title={activeCat ? 'Edit Category' : 'Create Global Category'}>
          <form onSubmit={handleSaveCategory} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Category Name</label>
              <input
                type="text"
                placeholder="e.g. Developer Tools"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Description</label>
              <textarea
                rows={2}
                placeholder="Briefly describe topic contents..."
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none resize-none focus:border-primary"
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Icon Identifier (Lucide Icon name)</label>
              <input
                type="text"
                placeholder="e.g. Code, Palette, graduaction-cap"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Subcategories (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. frontend, backend, framework"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={catSubcategories}
                onChange={(e) => setCatSubcategories(e.target.value)}
              />
            </div>
            <Button type="submit" isLoading={submittingCategory} style={{ marginTop: '0.5rem' }}>Save Category</Button>
          </form>
        </Modal>

        {/* Platform Resource Modal */}
        <Modal isOpen={resourceModalOpen} onClose={() => setResourceModalOpen(false)} title={activeRes ? 'Edit Platform Resource' : 'Add Platform Resource'}>
          <form onSubmit={handleSaveResource} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Title</label>
              <input
                type="text"
                placeholder="e.g. freeCodeCamp"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Website URL</label>
              <input
                type="text"
                placeholder="https://freecodecamp.org"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Description</label>
              <textarea
                rows={3}
                placeholder="Briefly describe platform resource..."
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none resize-none focus:border-primary"
                value={resDescription}
                onChange={(e) => setResDescription(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground">Category</label>
                <select
                  className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                  value={resCategory}
                  onChange={(e) => {
                    setResCategory(e.target.value);
                    setResSubcategory(''); // Reset subcategory when category changes
                  }}
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground">Status</label>
                <select
                  className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                  value={resStatus}
                  onChange={(e) => setResStatus(e.target.value)}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground">Subcategory</label>
                {(() => {
                  const currentResCatObj = categories.find(c => c.slug === resCategory);
                  const resCatHasSub = currentResCatObj && currentResCatObj.subcategories && currentResCatObj.subcategories.length > 0;

                  return resCatHasSub ? (
                    <select
                      className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary w-full"
                      value={resSubcategory}
                      onChange={(e) => setResSubcategory(e.target.value)}
                    >
                      <option value="">Select Subcategory (None)</option>
                      {currentResCatObj.subcategories.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder="e.g. general, tools (optional)"
                      className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary w-full"
                      value={resSubcategory}
                      onChange={(e) => setResSubcategory(e.target.value)}
                    />
                  );
                })()}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground">Pricing</label>
                <select
                  className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                  value={resPricing}
                  onChange={(e) => setResPricing(e.target.value)}
                >
                  <option value="unknown">Unknown / Mixed</option>
                  <option value="free">Free</option>
                  <option value="freemium">Freemium</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">Tags (comma separated)</label>
              <input
                type="text"
                placeholder="e.g. #ai, #coding, #private"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={resTags}
                onChange={(e) => setResTags(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground">Favicon URL</label>
                <input
                  type="text"
                  placeholder="https://example.com/favicon.ico"
                  className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                  value={resLogo}
                  onChange={(e) => setResLogo(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-muted-foreground">Thumbnail URL</label>
                <input
                  type="text"
                  placeholder="https://example.com/thumb.jpg"
                  className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                  value={resThumbnail}
                  onChange={(e) => setResThumbnail(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="resFeatured"
                checked={resFeatured}
                onChange={(e) => setResFeatured(e.target.checked)}
                className="cursor-pointer"
              />
              <label htmlFor="resFeatured" className="text-sm font-medium cursor-pointer">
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
