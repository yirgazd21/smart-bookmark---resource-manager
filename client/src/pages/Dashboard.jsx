import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import {
  Bookmark,
  Star,
  FolderHeart,
  BookOpen,
  Sparkles,
  ArrowRight,
  Plus,
  AlertTriangle,
  History,
  TrendingUp,
  Globe
} from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const { addNotification } = useNotification();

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

  // Categories & Collections cache
  const [allCategories, setAllCategories] = useState([]);
  const [collectionsList, setCollectionsList] = useState([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState('');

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

  const fetchCollections = async () => {
    try {
      const res = await api.get('/api/collections');
      if (res.ok) {
        const json = await res.json();
        setCollectionsList(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchCategories();
    fetchCollections();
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

      // If collection is selected, link it
      if (selectedCollectionId) {
        await api.post(`/api/collections/${selectedCollectionId}/bookmarks`, {
          bookmarkId: json.data._id
        });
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
    setSelectedCollectionId('');
    setIsFetched(false);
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
              <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase' }}>Unread Links</p>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{counts.totalUnread}</h3>
            </div>
          </div>
        </div>

        {/* Dashboard Grid split: Left recent bookmarks, Right recommendations */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', alignItems: 'start' }} className="grid-responsive">
          
          {/* Recent Bookmarks */}
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.0625rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <History size={18} style={{ color: 'hsl(var(--primary))' }} />
                Recently Added Bookmarks
              </h3>
              <Button variant="outline" size="small" onClick={() => navigate('/bookmarks')}>
                View All
                <ArrowRight size={14} />
              </Button>
            </div>

            {(!stats?.recentlyAdded || stats.recentlyAdded.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'hsl(var(--muted-foreground))' }}>
                No bookmarks saved yet. Click "Quick Add" to add your first web link!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {stats.recentlyAdded.map((b) => (
                  <div
                    key={b._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'hsl(var(--card) / 0.3)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <div style={{ overflow: 'hidden' }}>
                        <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h4>
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', display: 'block' }}>{b.url}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => trackVisitAndOpen(b)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'hsl(var(--primary))',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      Open <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI / Platform Curation Recommendations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* AI Health Alert (Broken links) */}
            {stats?.brokenLinksCount > 0 && (
              <div
                className="glass-panel"
                style={{
                  padding: '1.25rem',
                  borderLeft: '4px solid hsl(var(--destructive))',
                  backgroundColor: 'hsl(var(--destructive) / 0.03)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'hsl(var(--destructive))', marginBottom: '0.5rem' }}>
                  <AlertTriangle size={18} />
                  <h4 style={{ fontSize: '0.875rem', fontWeight: 800 }}>Broken Links Alert</h4>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))' }}>
                  Our background health checker detected that <strong>{stats.brokenLinksCount}</strong> of your bookmarks may be offline or broken.
                </p>
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => navigate('/bookmarks?healthStatus=broken')}
                  style={{ marginTop: '0.75rem', width: '100%', borderColor: 'hsl(var(--destructive) / 0.3)', color: 'hsl(var(--destructive))' }}
                >
                  Inspect Dead Links
                </Button>
              </div>
            )}

            {/* Recommendations */}
            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.0625rem', fontWeight: 800, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <TrendingUp size={18} style={{ color: 'hsl(var(--primary))' }} />
                Recommended for You
              </h3>
              
              {(!stats?.suggestedResources || stats.suggestedResources.length === 0) ? (
                <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', textAlign: 'center', padding: '1rem' }}>
                  Check back later for personalized bookmarks recommendations.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {stats.suggestedResources.map((rec) => (
                    <div key={rec._id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', borderBottom: '1px solid hsl(var(--border) / 0.5)', paddingBottom: '0.75rem' }}>
                      <h4 style={{ fontSize: '0.875rem', fontWeight: 700 }}>{rec.title}</h4>
                      <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{rec.description}</p>
                      <a
                        href={rec.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: '0.75rem', color: 'hsl(var(--primary))', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem' }}
                      >
                        Explore Resource <ArrowRight size={12} />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Add Modal */}
        <Modal isOpen={quickAddOpen} onClose={() => { setQuickAddOpen(false); resetQuickAddForm(); }} title="Quick Save Web Resource">
          <form onSubmit={isFetched ? handleSaveBookmark : (e) => e.preventDefault()} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* URL input (always visible) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Website URL</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="https://example.com"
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
                  disabled={isFetched || aiFetching}
                  required
                />
                {!isFetched && (
                  <Button type="button" onClick={handleFetchAiData} isLoading={aiFetching}>
                    <Sparkles size={16} />
                    Scrape Details
                  </Button>
                )}
              </div>
            </div>

            {/* Resolved Metadata Fields (Visible only after fetch/scrape) */}
            {isFetched && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', animation: 'fadeIn 0.25s' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Resource Title</label>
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

                {/* Add to Collection Select Field */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                  <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Add to Collection folder (Optional)</label>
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
                    value={selectedCollectionId}
                    onChange={(e) => setSelectedCollectionId(e.target.value)}
                  >
                    <option value="">No Collection (Library Only)</option>
                    {collectionsList.map((col) => (
                      <option key={col._id} value={col._id}>{col.name}</option>
                    ))}
                  </select>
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
