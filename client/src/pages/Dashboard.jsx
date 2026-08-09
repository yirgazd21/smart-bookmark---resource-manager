import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import Spinner from '../components/common/Spinner';
import {
  Bookmark,
  Star,
  FolderHeart,
  BookOpen,
  Plus,
  ExternalLink,
  Sparkles,
  RefreshCw,
  FolderPlus
} from 'lucide-react';

const Dashboard = () => {
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Quick Add Modal States
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [aiFetching, setAiFetching] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit fields inside modal after AI fetch
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [favicon, setFavicon] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [isFetched, setIsFetched] = useState(false);

  // Categories list cache
  const [allCategories, setAllCategories] = useState([]);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/api/dashboard/stats');
      if (res.ok) {
        const json = await res.json();
        setStats(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/api/categories');
      if (res.ok) {
        const json = await res.json();
        setAllCategories(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchCategories();
  }, []);

  const handleFetchAiData = async () => {
    if (!urlInput.trim()) {
      addNotification('Please enter a valid URL', 'warning');
      return;
    }

    setAiFetching(true);
    try {
      const res = await api.post('/api/bookmarks/ai-suggest', { url: urlInput });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || 'Failed to analyze URL');
      }

      const data = json.data;
      if (data.isDuplicate) {
        addNotification('You have already bookmarked this URL!', 'warning');
        setQuickAddOpen(false);
        navigate(`/bookmarks`); // Redirect to my bookmarks
        return;
      }

      setTitle(data.title || '');
      setDescription(data.description || data.summary || '');
      setCategory(data.category || 'other');
      setTags(data.tags ? data.tags.join(', ') : '');
      setFavicon(data.favicon || '');
      setThumbnail(data.thumbnail || '');
      setIsFetched(true);
      addNotification('Metadata resolved with AI suggestions!', 'success');
    } catch (err) {
      addNotification(err.message || 'Scraper failed. Please enter details manually.', 'error');
      // Set empty so user can fill manually
      setIsFetched(true);
    } finally {
      setAiFetching(false);
    }
  };

  const handleSaveBookmark = async (e) => {
    e.preventDefault();
    if (!urlInput.trim() || !title.trim()) {
      addNotification('URL and Title are required', 'warning');
      return;
    }

    setSaving(true);
    try {
      const tagsArray = tags.split(',').map((t) => t.trim()).filter(Boolean);
      const res = await api.post('/api/bookmarks', {
        url: urlInput,
        title,
        description,
        category,
        tags: tagsArray,
        notes
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to save bookmark');
      }

      addNotification('Bookmark saved successfully!', 'success');
      setQuickAddOpen(false);
      resetQuickAddForm();
      fetchDashboardData(); // Refresh list
    } catch (err) {
      addNotification(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const resetQuickAddForm = () => {
    setUrlInput('');
    setTitle('');
    setDescription('');
    setCategory('');
    setTags('');
    setNotes('');
    setFavicon('');
    setThumbnail('');
    setIsFetched(false);
  };

  const handleSavePlatformResource = async (resourceId) => {
    try {
      const res = await api.post(`/api/resources/${resourceId}/save`);
      const json = await res.json();
      if (res.ok) {
        addNotification('Platform resource saved to your library!', 'success');
        fetchDashboardData();
      } else {
        addNotification(json.message || 'Could not save resource', 'error');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const trackVisitAndOpen = async (bookmark) => {
    window.open(bookmark.url, '_blank');
    try {
      await api.patch(`/api/bookmarks/${bookmark._id}`, {
        visitCount: (bookmark.visitCount || 0) + 1,
        lastVisitedAt: new Date()
      });
      fetchDashboardData();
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

  const counts = stats?.counts || { totalBookmarks: 0, totalFavorites: 0, totalCollections: 0, totalUnread: 0 };

  return (
    <MainLayout>
      <div className="page-container">
        {/* Welcome Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.5px' }}>Dashboard Overview</h2>
            <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>Organize and manage your personal web resource catalog.</p>
          </div>
          <Button onClick={() => setQuickAddOpen(true)}>
            <Plus size={18} />
            Quick Add Bookmark
          </Button>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' }}>
              <Bookmark size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>Bookmarks</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{counts.totalBookmarks}</h3>
            </div>
          </div>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: 'hsl(38 92% 50% / 0.1)', color: 'hsl(38 92% 50%)' }}>
              <Star size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>Favorites</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{counts.totalFavorites}</h3>
            </div>
          </div>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: 'hsl(var(--success) / 0.1)', color: 'hsl(var(--success))' }}>
              <FolderHeart size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>Collections</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{counts.totalCollections}</h3>
            </div>
          </div>
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: 'hsl(var(--destructive) / 0.1)', color: 'hsl(var(--destructive))' }}>
              <BookOpen size={24} />
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>Unread</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{counts.totalUnread}</h3>
            </div>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'start' }}>
          
          {/* Left Side Lists */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Recently Added Bookmarks */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Recently Saved</h3>
              {(!stats?.recentlyAdded || stats.recentlyAdded.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>
                  No bookmarks saved yet. Click "Quick Add" to add your first bookmark.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {stats.recentlyAdded.map((b) => (
                    <div key={b._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                        <img src={b.favicon || 'https://via.placeholder.com/16'} alt="favicon" style={{ width: '16px', height: '16px', borderRadius: '2px', objectFit: 'contain' }} onError={(e) => e.target.src = 'https://via.placeholder.com/16'} />
                        <div style={{ overflow: 'hidden' }}>
                          <p style={{ fontWeight: 600, fontSize: '0.875rem', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</p>
                          <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.url}</p>
                        </div>
                      </div>
                      <button onClick={() => trackVisitAndOpen(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--primary))', padding: '0.5rem', borderRadius: '50%' }}>
                        <ExternalLink size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Popular/Suggested resources */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>Suggested Platform Resources</h3>
              {(!stats?.suggestedResources || stats.suggestedResources.length === 0) ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>
                  No suggestions available. Check back later!
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  {stats.suggestedResources.map((res) => (
                    <div key={res._id} style={{ padding: '1rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                          <img src={res.logo || 'https://via.placeholder.com/16'} alt="logo" style={{ width: '16px', height: '16px', borderRadius: '2px', objectFit: 'contain' }} onError={(e) => e.target.src = 'https://via.placeholder.com/16'} />
                          <h4 style={{ fontSize: '0.875rem', fontWeight: 700 }}>{res.title}</h4>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{res.description}</p>
                      </div>
                      <Button size="small" variant="secondary" onClick={() => handleSavePlatformResource(res._id)}>
                        Save to Library
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Side Categories Split */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem' }}>My Categories</h3>
            {(!stats?.categoriesOverview || stats.categoriesOverview.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>
                No active categories.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats.categoriesOverview.map((item) => (
                  <div key={item.category?._id || Math.random()} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', borderBottom: '1px solid hsl(var(--border))' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{item.category?.name || 'Other'}</span>
                    <span style={{ backgroundColor: 'hsl(var(--secondary))', color: 'hsl(var(--secondary-foreground))', fontSize: '0.75rem', padding: '0.125rem 0.5rem', borderRadius: '10px', fontWeight: 'bold' }}>
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Add Modal */}
        <Modal isOpen={quickAddOpen} onClose={() => { setQuickAddOpen(false); resetQuickAddForm(); }} title="Quick Add Bookmark">
          <form onSubmit={handleSaveBookmark} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>URL</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="https://example.com/resource"
                  style={{
                    flex: 1,
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius)',
                    border: '1px solid hsl(var(--border))',
                    backgroundColor: 'transparent',
                    color: 'hsl(var(--foreground))',
                    fontSize: '0.875rem',
                    outline: 'none'
                  }}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                />
                <Button onClick={handleFetchAiData} isLoading={aiFetching} variant="outline" style={{ display: 'flex', gap: '0.25rem' }}>
                  <Sparkles size={16} />
                  Analyze
                </Button>
              </div>
            </div>

            {isFetched && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', animation: 'fadeIn 0.3s' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Title</label>
                  <input
                    type="text"
                    style={{
                      padding: '0.5rem 0.75rem',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'transparent',
                      color: 'hsl(var(--foreground))',
                      fontSize: '0.875rem',
                      outline: 'none'
                    }}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Description (Summary)</label>
                  <textarea
                    rows={3}
                    style={{
                      padding: '0.5rem 0.75rem',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'transparent',
                      color: 'hsl(var(--foreground))',
                      fontSize: '0.875rem',
                      outline: 'none',
                      resize: 'none'
                    }}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Category</label>
                    <select
                      style={{
                        padding: '0.5rem 0.75rem',
                        borderRadius: 'var(--radius)',
                        border: '1px solid hsl(var(--border))',
                        backgroundColor: 'hsl(var(--card))',
                        color: 'hsl(var(--foreground))',
                        fontSize: '0.875rem',
                        outline: 'none'
                      }}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {allCategories.map((cat) => (
                        <option key={cat._id} value={cat.slug}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Tags (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. tutorial, js"
                      style={{
                        padding: '0.5rem 0.75rem',
                        borderRadius: 'var(--radius)',
                        border: '1px solid hsl(var(--border))',
                        backgroundColor: 'transparent',
                        color: 'hsl(var(--foreground))',
                        fontSize: '0.875rem',
                        outline: 'none'
                      }}
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Personal Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Study this for exams"
                    style={{
                      padding: '0.5rem 0.75rem',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'transparent',
                      color: 'hsl(var(--foreground))',
                      fontSize: '0.875rem',
                      outline: 'none'
                    }}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <Button type="submit" isLoading={saving} style={{ marginTop: '0.5rem' }}>
                  Add Bookmark
                </Button>
              </div>
            )}
          </form>
        </Modal>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
