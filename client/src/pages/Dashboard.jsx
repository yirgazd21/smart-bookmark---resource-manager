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
        <div className="flex justify-center items-center flex-1">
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
        <div className="flex justify-between items-center flex-wrap gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Dashboard Overview</h2>
            <p className="text-muted-foreground text-sm">Organize and manage your personal web resource catalog.</p>
          </div>
          <Button onClick={() => setQuickAddOpen(true)}>
            <Plus size={18} />
            Quick Add Bookmark
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-6 mb-10">
          <div className="glass-panel p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/10 text-primary">
              <Bookmark size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase">Bookmarks</p>
              <h3 className="text-2xl font-extrabold">{counts.totalBookmarks}</h3>
            </div>
          </div>
          <div className="glass-panel p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-amber-500/10 text-amber-500">
              <Star size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase">Favorites</p>
              <h3 className="text-2xl font-extrabold">{counts.totalFavorites}</h3>
            </div>
          </div>
          <div className="glass-panel p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-success/10 text-success">
              <FolderHeart size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase">Collections</p>
              <h3 className="text-2xl font-extrabold">{counts.totalCollections}</h3>
            </div>
          </div>
          <div className="glass-panel p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-destructive/10 text-destructive">
              <BookOpen size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase">Unread Links</p>
              <h3 className="text-2xl font-extrabold">{counts.totalUnread}</h3>
            </div>
          </div>
        </div>

        {/* Dashboard Grid split: Left recent bookmarks, Right recommendations */}
        <div className="grid grid-cols-[2fr_1fr] gap-8 items-start grid-responsive">
          
          {/* Recent Bookmarks */}
          <div className="glass-panel p-6">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-[1.0625rem] font-extrabold flex items-center gap-2">
                <History size={18} className="text-primary" />
                Recently Added Bookmarks
              </h3>
              <Button variant="outline" size="small" onClick={() => navigate('/bookmarks')}>
                View All
                <ArrowRight size={14} />
              </Button>
            </div>

            {(!stats?.recentlyAdded || stats.recentlyAdded.length === 0) ? (
              <div className="text-center p-12 text-muted-foreground">
                No bookmarks saved yet. Click "Quick Add" to add your first web link!
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {stats.recentlyAdded.map((b) => (
                  <div
                    key={b._id}
                    className="flex items-center justify-between py-3 px-4 rounded border border-border bg-card/30"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <div className="overflow-hidden">
                        <h4 className="text-sm font-bold truncate">{b.title}</h4>
                        <span className="text-xs text-muted-foreground truncate block">{b.url}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => trackVisitAndOpen(b)}
                      className="bg-transparent border-none text-primary text-[0.8125rem] font-semibold cursor-pointer flex items-center gap-1 hover:underline"
                    >
                      Open <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI / Platform Curation Recommendations */}
          <div className="flex flex-col gap-8">
            {/* AI Health Alert (Broken links) */}
            {stats?.brokenLinksCount > 0 && (
              <div
                className="glass-panel p-5 border-l-4 border-l-destructive bg-destructive/3"
              >
                <div className="flex items-center gap-2 text-destructive mb-2">
                  <AlertTriangle size={18} />
                  <h4 className="text-sm font-extrabold">Broken Links Alert</h4>
                </div>
                <p className="text-[0.8125rem] text-muted-foreground">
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
            <div className="glass-panel p-6">
              <h3 className="text-[1.0625rem] font-extrabold mb-4 flex items-center gap-2">
                <TrendingUp size={18} className="text-primary" />
                Recommended for You
              </h3>
              
              {(!stats?.suggestedResources || stats.suggestedResources.length === 0) ? (
                <p className="text-[0.8125rem] text-muted-foreground text-center p-4">
                  Check back later for personalized bookmarks recommendations.
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {stats.suggestedResources.map((rec) => (
                    <div key={rec._id} className="flex flex-col gap-1 border-b border-border/50 pb-3">
                      <h4 className="text-sm font-bold">{rec.title}</h4>
                      <p className="text-xs text-muted-foreground line-clamp-2">{rec.description}</p>
                      <a
                        href={rec.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary font-semibold inline-flex items-center gap-1 mt-1 hover:underline"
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
          <form onSubmit={isFetched ? handleSaveBookmark : (e) => e.preventDefault()} className="flex flex-col gap-5">
            
            {/* URL input (always visible) */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[0.8125rem] font-semibold text-muted-foreground">Website URL</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://example.com"
                  className="flex-1 py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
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
              <div className="flex flex-col gap-4 animate-[fadeIn_0.25s]">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.8125rem] font-semibold text-muted-foreground">Resource Title</label>
                  <input
                    type="text"
                    className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.8125rem] font-semibold text-muted-foreground">Description (Summary)</label>
                  <textarea
                    rows={3}
                    className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none resize-none focus:border-primary"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.8125rem] font-semibold text-muted-foreground">Category</label>
                    <select
                      className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      {allCategories.map((cat) => (
                        <option key={cat._id} value={cat.slug}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.8125rem] font-semibold text-muted-foreground">Tags (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. tutorial, js"
                      className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                      value={tags}
                      onChange={(e) => setTags(e.target.value)}
                    />
                  </div>
                </div>

                {/* Add to Collection Select Field */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.8125rem] font-semibold text-muted-foreground">Add to Collection folder (Optional)</label>
                  <select
                    className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                    value={selectedCollectionId}
                    onChange={(e) => setSelectedCollectionId(e.target.value)}
                  >
                    <option value="">No Collection (Library Only)</option>
                    {collectionsList.map((col) => (
                      <option key={col._id} value={col._id}>{col.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.8125rem] font-semibold text-muted-foreground">Personal Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Study this for exams"
                    className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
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
