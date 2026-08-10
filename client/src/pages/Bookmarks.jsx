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
        <div className="glass-panel p-5 mb-8 flex flex-col gap-4">
          {/* Keyword Search */}
          <form onSubmit={handleSearchSubmit} className="flex gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search private library..."
                className="w-full py-2 pl-9 pr-4 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Search size={16} className="absolute left-2.5 top-[11px] text-muted-foreground" />
            </div>
            <Button type="submit" size="small">Filter</Button>
          </form>

          {/* Selector filters row */}
          <div className="flex gap-3 flex-wrap items-center">
            {/* Category Select */}
            <select
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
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
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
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
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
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
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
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
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
              value={favoriteFilter}
              onChange={(e) => setFavoriteFilter(e.target.value)}
            >
              <option value="">All Stars</option>
              <option value="true">Starred</option>
              <option value="false">Unstarred</option>
            </select>

            {/* Read/Unread Filter */}
            <select
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value)}
            >
              <option value="">All Progress</option>
              <option value="true">Read</option>
              <option value="false">Unread</option>
            </select>

            {/* Sort Filter */}
            <select
              className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none sm:ml-auto focus:border-primary"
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
          <div className="flex justify-center p-16">
            <Spinner />
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="glass-panel p-16 text-center text-muted-foreground">
            No bookmarks found matching your criteria.
          </div>
        ) : (
          <div className="grid-cards">
            {bookmarks.map((b) => (
              <div
                key={b._id}
                className={`glass-panel hover-card p-5 flex flex-col justify-between gap-4 min-h-[220px] ${
                  b.healthStatus === 'broken' ? 'border-t-3 border-t-destructive' : 'border-t border-t-border'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <h4 className="text-sm font-bold truncate">{b.title}</h4>
                    </div>
                    
                    <div className="flex gap-1">
                      {/* Star Button */}
                      <button
                        onClick={() => toggleFavorite(b)}
                        className={`bg-transparent border-none cursor-pointer p-1 transition-colors ${
                          b.isFavorite ? 'text-amber-500' : 'text-muted-foreground hover:text-amber-500'
                        }`}
                      >
                        <Star size={16} fill={b.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                      {/* Read Button */}
                      <button
                        onClick={() => toggleReadStatus(b)}
                        className={`bg-transparent border-none cursor-pointer p-1 transition-colors ${
                          b.isRead ? 'text-success' : 'text-muted-foreground hover:text-success'
                        }`}
                      >
                        <BookOpen size={16} />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground break-all mb-2">
                    {b.url}
                  </p>

                  {b.summary && (
                    <p className="text-[0.8125rem] text-primary font-medium italic mb-2 line-clamp-2">
                      ✨ AI Summary: {b.summary}
                    </p>
                  )}

                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2.4em] mb-2">
                    {b.description || 'No description added.'}
                  </p>

                  {b.subcategory && (
                    <div className="mb-2">
                      <span className="text-[10px] bg-muted text-muted-foreground py-0.5 px-1.5 rounded font-semibold capitalize">
                        {b.subcategory.replace('-', ' ')}
                      </span>
                    </div>
                  )}

                  {b.notes && (
                    <div className="bg-secondary p-2 rounded text-xs text-foreground border-l-3 border-l-primary mb-2">
                      <strong>Notes:</strong> {b.notes}
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center border-t border-border pt-3 mt-auto">
                  <div className="flex gap-1 items-center">
                    <span className="text-[10px] bg-secondary py-0.5 px-2 rounded font-semibold">
                      {b.category?.name || 'Other'}
                    </span>
                    {b.pricing && b.pricing !== 'unknown' && (
                      <span className={`text-[9px] py-0.5 px-1.5 rounded font-bold uppercase ${
                        b.pricing === 'free' ? 'bg-success/15 text-success' : b.pricing === 'paid' ? 'bg-destructive/15 text-destructive' : 'bg-primary/15 text-primary'
                      }`}>
                        {b.pricing}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex gap-2 items-center">
                    {/* Add to collection directly on the card */}
                    <select
                      onChange={(e) => handleAddToCollection(b._id, e.target.value)}
                      defaultValue=""
                      className="text-[11px] p-1 rounded border border-border bg-card text-muted-foreground max-w-[120px] outline-none cursor-pointer focus:border-primary"
                    >
                      <option value="" disabled>Add to Folder...</option>
                      {collections.map((col) => (
                        <option key={col._id} value={col._id}>{col.name}</option>
                      ))}
                    </select>

                    <button onClick={() => handleOpenEdit(b)} className="bg-transparent border-none cursor-pointer text-muted-foreground p-1 hover:text-foreground transition-colors">
                      <Edit size={14} />
                    </button>
                    <button onClick={() => handleDeleteBookmark(b._id)} className="bg-transparent border-none cursor-pointer text-destructive p-1 hover:text-red-600 transition-colors">
                      <Trash2 size={14} />
                    </button>
                    <button onClick={() => trackVisitAndOpen(b)} className="bg-transparent border-none cursor-pointer text-primary p-1 hover:underline transition-colors">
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
          <div className="flex justify-center items-center gap-4 mt-10">
            <Button variant="outline" size="small" disabled={page === 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
              Previous
            </Button>
            <span className="text-sm font-semibold">Page {page} of {totalPages}</span>
            <Button variant="outline" size="small" disabled={page === totalPages} onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
              Next
            </Button>
          </div>
        )}

        {/* Edit Modal */}
        <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Bookmark">
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[0.8125rem] font-semibold text-muted-foreground">Title</label>
              <input
                type="text"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[0.8125rem] font-semibold text-muted-foreground">Description</label>
              <textarea
                rows={3}
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none resize-none focus:border-primary"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[0.8125rem] font-semibold text-muted-foreground">Category</label>
                <select
                  className="py-2 px-3 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.slug}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.8125rem] font-semibold text-muted-foreground">Tags (comma-separated)</label>
                <input
                  type="text"
                  className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[0.8125rem] font-semibold text-muted-foreground">Personal Notes</label>
              <input
                type="text"
                className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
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
