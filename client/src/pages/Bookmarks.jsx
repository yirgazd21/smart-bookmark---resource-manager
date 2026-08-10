import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
import useDebounce from '../hooks/useDebounce';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import {
  Search,
  Star,
  BookOpen,
  Trash2,
  Edit,
  ExternalLink,
  ChevronDown,
  Sparkles
} from 'lucide-react';

const Bookmarks = () => {
  const { addNotification } = useNotification();
  const location = useLocation();

  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [tagsList, setTagsList] = useState([]);
  const [collections, setCollections] = useState([]);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedPricing, setSelectedPricing] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [favoriteFilter, setFavoriteFilter] = useState(''); // '', 'true', 'false'
  const [readFilter, setReadFilter] = useState(''); // '', 'true', 'false'
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Edit Modal States
  const [editOpen, setEditOpen] = useState(false);
  const [activeBookmark, setActiveBookmark] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Sync state parameters from URL search query (collapsible sidebar triggers)
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const cat = searchParams.get('category') || '';
    const subcat = searchParams.get('subcategory') || '';
    const price = searchParams.get('pricing') || '';

    setSelectedCategory(cat);
    setSelectedSubcategory(subcat);
    setSelectedPricing(price);
    setPage(1);
  }, [location.search]);

  const fetchFilters = async () => {
    try {
      const [catRes, tagRes, colRes] = await Promise.all([
        api.get('/api/categories'),
        api.get('/api/tags'),
        api.get('/api/collections')
      ]);
      if (catRes.ok) {
        const json = await catRes.json();
        setCategories(json.data);
      }
      if (tagRes.ok) {
        const json = await tagRes.json();
        setTagsList(json.data);
      }
      if (colRes.ok) {
        const json = await colRes.json();
        setCollections(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchBookmarks = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 12,
        sortBy,
        search: debouncedSearch
      });

      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedSubcategory) params.append('subcategory', selectedSubcategory);
      if (selectedPricing) params.append('pricing', selectedPricing);
      if (selectedTag) params.append('tag', selectedTag);
      if (favoriteFilter) params.append('isFavorite', favoriteFilter);
      if (readFilter) params.append('isRead', readFilter);

      const res = await api.get(`/api/bookmarks?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setBookmarks(json.data);
        setTotalPages(json.totalPages);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFilters();
  }, []);

  useEffect(() => {
    fetchBookmarks();
  }, [page, selectedCategory, selectedSubcategory, selectedPricing, selectedTag, favoriteFilter, readFilter, sortBy, debouncedSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchBookmarks();
  };

  const toggleFavorite = async (b) => {
    try {
      const res = await api.patch(`/api/bookmarks/${b._id}`, { isFavorite: !b.isFavorite });
      if (res.ok) {
        setBookmarks((prev) =>
          prev.map((item) => (item._id === b._id ? { ...item, isFavorite: !item.isFavorite } : item))
        );
        addNotification(b.isFavorite ? 'Removed from favorites' : 'Added to favorites', 'success');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const toggleReadStatus = async (b) => {
    try {
      const res = await api.patch(`/api/bookmarks/${b._id}`, { isRead: !b.isRead });
      if (res.ok) {
        setBookmarks((prev) =>
          prev.map((item) => (item._id === b._id ? { ...item, isRead: !item.isRead } : item))
        );
        addNotification(b.isRead ? 'Marked as unread' : 'Marked as read', 'success');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteBookmark = async (id) => {
    if (!window.confirm('Are you sure you want to delete this bookmark?')) return;

    try {
      const res = await api.delete(`/api/bookmarks/${id}`);
      if (res.ok) {
        addNotification('Bookmark deleted', 'success');
        fetchBookmarks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenEdit = (b) => {
    setActiveBookmark(b);
    setEditTitle(b.title);
    setEditDescription(b.description || '');
    setEditCategory(b.category?.slug || 'other');
    setEditTags(b.tags ? b.tags.map((t) => t.name).join(', ') : '');
    setEditNotes(b.notes || '');
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const tagsArray = editTags.split(',').map((t) => t.trim()).filter(Boolean);
      const res = await api.patch(`/api/bookmarks/${activeBookmark._id}`, {
        title: editTitle,
        description: editDescription,
        category: editCategory,
        tags: tagsArray,
        notes: editNotes
      });

      if (res.ok) {
        addNotification('Bookmark updated successfully!', 'success');
        setEditOpen(false);
        fetchBookmarks();
      } else {
        const json = await res.json();
        addNotification(json.message || 'Failed to update', 'error');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingEdit(false);
    }
  };

  const trackVisitAndOpen = async (bookmark) => {
    window.open(bookmark.url, '_blank');
    try {
      await api.patch(`/api/bookmarks/${bookmark._id}`, {
        visitCount: (bookmark.visitCount || 0) + 1,
        lastVisitedAt: new Date()
      });
      fetchBookmarks();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddToCollection = async (bookmarkId, collectionId) => {
    if (!collectionId) return;
    try {
      const res = await api.post(`/api/collections/${collectionId}/bookmarks`, { bookmarkId });
      const json = await res.json();
      if (res.ok) {
        addNotification('Bookmark added to collection!', 'success');
        fetchFilters(); // Refresh collection states
      } else {
        addNotification(json.message || 'Failed to add to collection', 'error');
      }
    } catch (err) {
      console.error(err);
      addNotification('Could not associate bookmark', 'error');
    }
  };

  return (
    <MainLayout>
      <div className="page-container">
        
        {/* Filters and sorting panel */}
        <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Keyword Search */}
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search private library..."
                style={{
                  width: '100%',
                  padding: '0.5rem 1rem 0.5rem 2.25rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'transparent',
                  color: 'hsl(var(--foreground))',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'hsl(var(--muted-foreground))' }} />
            </div>
            <Button type="submit" size="small">Filter</Button>
          </form>

          {/* Selector filters row */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Category Select */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.slug}>{cat.name}</option>
              ))}
            </select>

            {/* Subcategory Select */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={selectedSubcategory}
              onChange={(e) => setSelectedSubcategory(e.target.value)}
            >
              <option value="">All Subcategories</option>
              <option value="general-assistant">General Assistants</option>
              <option value="coding-tool">Coding & Developer Tools</option>
              <option value="image-generator">Image Generation</option>
              <option value="video-generator">Video Tools</option>
              <option value="audio-generator">Audio & Music</option>
            </select>

            {/* Pricing Select */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={selectedPricing}
              onChange={(e) => setSelectedPricing(e.target.value)}
            >
              <option value="">All Prices</option>
              <option value="free">Free</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
            </select>

            {/* Tag Select */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
            >
              <option value="">All Tags</option>
              {tagsList.map((tag) => (
                <option key={tag._id} value={tag.name}>{tag.name}</option>
              ))}
            </select>

            {/* Favorite Filter */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={favoriteFilter}
              onChange={(e) => setFavoriteFilter(e.target.value)}
            >
              <option value="">All Stars</option>
              <option value="true">Starred</option>
              <option value="false">Unstarred</option>
            </select>

            {/* Read/Unread Filter */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value)}
            >
              <option value="">All Progress</option>
              <option value="true">Read</option>
              <option value="false">Unread</option>
            </select>

            {/* Sort Filter */}
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none', marginLeft: 'auto' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest Added</option>
              <option value="oldest">Oldest Added</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="recently-updated">Recently Edited</option>
              <option value="most-visited">Most Visited</option>
            </select>
          </div>
        </div>

        {/* Bookmarks Display List */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Spinner />
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
            No bookmarks found matching your criteria.
          </div>
        ) : (
          <div className="grid-cards">
            {bookmarks.map((b) => (
              <div
                key={b._id}
                className="glass-panel hover-card"
                style={{
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  minHeight: '220px',
                  borderTop: b.healthStatus === 'broken' ? '3px solid hsl(var(--destructive))' : '1px solid hsl(var(--border))'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h4>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      {/* Star Button */}
                      <button
                        onClick={() => toggleFavorite(b)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: b.isFavorite ? 'hsl(38 92% 50%)' : 'hsl(var(--muted-foreground))', padding: '0.25rem' }}
                      >
                        <Star size={16} fill={b.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                      {/* Read Button */}
                      <button
                        onClick={() => toggleReadStatus(b)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: b.isRead ? 'hsl(var(--success))' : 'hsl(var(--muted-foreground))', padding: '0.25rem' }}
                      >
                        <BookOpen size={16} />
                      </button>
                    </div>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', wordBreak: 'break-all', marginBottom: '0.5rem' }}>
                    {b.url}
                  </p>

                  {b.summary && (
                    <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--primary))', fontWeight: 500, fontStyle: 'italic', marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      ✨ AI Summary: {b.summary}
                    </p>
                  )}

                  <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.4em', marginBottom: '0.5rem' }}>
                    {b.description || 'No description added.'}
                  </p>

                  {b.subcategory && (
                    <div style={{ marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '10px', backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))', padding: '0.125rem 0.375rem', borderRadius: '3px', fontWeight: 600, textTransform: 'capitalize' }}>
                        {b.subcategory.replace('-', ' ')}
                      </span>
                    </div>
                  )}

                  {b.notes && (
                    <div style={{ backgroundColor: 'hsl(var(--secondary))', padding: '0.5rem', borderRadius: '4px', fontSize: '0.75rem', color: 'hsl(var(--foreground))', borderLeft: '3px solid hsl(var(--primary))', marginBottom: '0.5rem' }}>
                      <strong>Notes:</strong> {b.notes}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '0.75rem', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '10px', backgroundColor: 'hsl(var(--secondary))', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                      {b.category?.name || 'Other'}
                    </span>
                    {b.pricing && b.pricing !== 'unknown' && (
                      <span style={{
                        fontSize: '9px',
                        backgroundColor: b.pricing === 'free' ? 'hsl(var(--success) / 0.15)' : b.pricing === 'paid' ? 'hsl(var(--destructive) / 0.15)' : 'hsl(var(--primary) / 0.15)',
                        color: b.pricing === 'free' ? 'hsl(var(--success))' : b.pricing === 'paid' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))',
                        padding: '0.05rem 0.375rem',
                        borderRadius: '3px',
                        fontWeight: 700,
                        textTransform: 'uppercase'
                      }}>
                        {b.pricing}
                      </span>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {/* Add to collection directly on the card */}
                    <select
                      onChange={(e) => handleAddToCollection(b._id, e.target.value)}
                      defaultValue=""
                      style={{
                        fontSize: '11px',
                        padding: '0.25rem',
                        borderRadius: '4px',
                        border: '1px solid hsl(var(--border))',
                        backgroundColor: 'hsl(var(--card))',
                        color: 'hsl(var(--muted-foreground))',
                        maxWidth: '120px',
                        outline: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <option value="" disabled>Add to Folder...</option>
                      {collections.map((col) => (
                        <option key={col._id} value={col._id}>{col.name}</option>
                      ))}
                    </select>

                    <button onClick={() => handleOpenEdit(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--muted-foreground))', padding: '0.25rem' }}>
                      <Edit size={14} />
                    </button>
                    <button onClick={() => handleDeleteBookmark(b._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--destructive))', padding: '0.25rem' }}>
                      <Trash2 size={14} />
                    </button>
                    <button onClick={() => trackVisitAndOpen(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--primary))', padding: '0.25rem' }}>
                      <ExternalLink size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2.5rem' }}>
            <Button variant="outline" size="small" disabled={page === 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
              Previous
            </Button>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Page {page} of {totalPages}</span>
            <Button variant="outline" size="small" disabled={page === totalPages} onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
              Next
            </Button>
          </div>
        )}

        {/* Edit Modal */}
        <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Bookmark">
          <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Title</label>
              <input
                type="text"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Description</label>
              <textarea
                rows={3}
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none', resize: 'none' }}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Category</label>
                <select
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.slug}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Tags (comma-separated)</label>
                <input
                  type="text"
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Personal Notes</label>
              <input
                type="text"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
              />
            </div>

            <Button type="submit" isLoading={savingEdit} style={{ marginTop: '0.5rem' }}>
              Save Changes
            </Button>
          </form>
        </Modal>
      </div>
    </MainLayout>
  );
};

export default Bookmarks;
