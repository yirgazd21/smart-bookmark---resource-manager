import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import { useAuth } from '../context/AuthContext';
import LogoAvatar from '../components/common/LogoAvatar';
import useDebounce from '../hooks/useDebounce';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import { Search, Globe, Bookmark, ExternalLink } from 'lucide-react';

const Explore = () => {
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedPricing, setSelectedPricing] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [sortBy, setSortBy] = useState('popular');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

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

  const fetchResources = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', 12);
      params.append('sortBy', sortBy);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedSubcategory) params.append('subcategory', selectedSubcategory);
      if (selectedPricing) params.append('pricing', selectedPricing);
      if (debouncedSearch) params.append('search', debouncedSearch);
      
      const res = await api.get(`/api/resources?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setResources(json.data);
        setTotalPages(json.totalPages);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchResources();
  }, [page, selectedCategory, selectedSubcategory, selectedPricing, debouncedSearch, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchResources();
  };

  const handleSaveResource = async (resource) => {
    if (!user) {
      addNotification('Please log in to save bookmarks to your library.', 'warning');
      navigate('/login');
      return;
    }
    setSavingId(resource._id);
    try {
      const res = await api.post(`/api/resources/${resource._id}/save`);
      const json = await res.json();

      if (res.ok) {
        addNotification(`Saved "${resource.title}" to your library!`, 'success');
        fetchResources();
      } else {
        addNotification(json.message || 'Failed to save resource', 'error');
      }
    } catch (e) {
      addNotification('Could not save resource', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <MainLayout>
      <div className="page-container">
        {/* Search and Category Filters */}
        <div className="flex flex-col gap-6 mb-10">
          <form onSubmit={handleSearchSubmit} className="flex gap-3">
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Search web resources by title, description, or tags..."
                className="w-full py-3 pl-10 pr-4 rounded border border-border bg-card text-foreground text-sm outline-none focus:border-primary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search size={18} className="absolute left-3 top-[15px] text-muted-foreground" />
            </div>
            <Button type="submit">Search</Button>
          </form>

          {/* Categories Horizontal Selector */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => { setSelectedCategory(''); setSelectedSubcategory(''); setSelectedPricing(''); setPage(1); }}
              className={`py-2 px-4 rounded-full border border-border text-[0.8125rem] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                selectedCategory === '' && selectedSubcategory === '' && selectedPricing === '' ? 'bg-primary text-white' : 'bg-card text-foreground'
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => { setSelectedCategory(cat.slug); setSelectedSubcategory(''); setSelectedPricing(''); setPage(1); }}
                className={`py-2 px-4 rounded-full border border-border text-[0.8125rem] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  selectedCategory === cat.slug ? 'bg-primary text-white' : 'bg-card text-foreground'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Secondary Filters & Sorting Controls */}
          <div className="flex flex-wrap gap-4 items-center justify-between border-t border-border/50 pt-4">
            <div className="flex flex-wrap gap-3">
              {/* Subcategories (only if category is selected and has subcategories) */}
              {selectedCategory && (
                (() => {
                  const currentCatObj = categories.find(c => c.slug === selectedCategory);
                  if (currentCatObj && currentCatObj.subcategories && currentCatObj.subcategories.length > 0) {
                    return (
                      <select
                        value={selectedSubcategory}
                        onChange={(e) => { setSelectedSubcategory(e.target.value); setPage(1); }}
                        className="py-2 px-4 rounded border border-border bg-card text-foreground text-[0.8125rem] font-medium outline-none cursor-pointer focus:border-primary"
                      >
                        <option value="">All Subcategories</option>
                        {currentCatObj.subcategories.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                          </option>
                        ))}
                      </select>
                    );
                  }
                  return null;
                })()
              )}

              {/* Pricing Filter */}
              <select
                value={selectedPricing}
                onChange={(e) => { setSelectedPricing(e.target.value); setPage(1); }}
                className="py-2 px-4 rounded border border-border bg-card text-foreground text-[0.8125rem] font-medium outline-none cursor-pointer focus:border-primary"
              >
                <option value="">All Pricing</option>
                <option value="free">Free</option>
                <option value="freemium">Freemium</option>
                <option value="paid">Paid</option>
              </select>
            </div>

            {/* Sort Control */}
            <div className="flex items-center gap-2 sm:ml-auto">
              <span className="text-xs font-semibold text-muted-foreground">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                className="py-2 px-4 rounded border border-border bg-card text-foreground text-[0.8125rem] font-medium outline-none cursor-pointer focus:border-primary"
              >
                <option value="popular">Popularity</option>
                <option value="newest">Newly Added</option>
                <option value="alphabetical">Alphabetical</option>
              </select>
            </div>
          </div>
        </div>

        {/* Resources Grid */}
        {loading ? (
          <div className="flex justify-center p-16">
            <Spinner />
          </div>
        ) : resources.length === 0 ? (
          <div className="text-center p-16 text-muted-foreground">
            No platform resources matched your search filters.
          </div>
        ) : (
          <div className="grid-cards">
            {resources.map((res) => (
              <div
                key={res._id}
                className="glass-panel hover-card p-6 flex flex-col justify-between gap-5 min-h-[220px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <LogoAvatar logo={res.logo} title={res.title} size={32} />
                      <div className="overflow-hidden">
                        <h3 className="text-[0.9375rem] font-bold truncate">{res.title}</h3>
                        <p className="text-xs text-muted-foreground truncate">
                          {res.url.replace(/^https?:\/\/(www\.)?/, '')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs bg-secondary text-secondary-foreground py-0.5 px-2 rounded font-bold">
                        {res.category?.name}
                      </span>
                      {res.pricing && res.pricing !== 'unknown' && (
                        <span className={`text-[9px] py-0.5 px-1.5 rounded font-bold uppercase ${
                          res.pricing === 'free' ? 'bg-success/15 text-success' : res.pricing === 'paid' ? 'bg-destructive/15 text-destructive' : 'bg-primary/15 text-primary'
                        }`}>
                          {res.pricing}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-[0.8125rem] text-muted-foreground line-clamp-3 min-h-[3.6em]">
                    {res.description}
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex gap-1 flex-wrap overflow-hidden h-5 items-center">
                    {res.subcategory && (
                      <span className="text-[10px] bg-muted text-muted-foreground py-0.5 px-1.5 rounded font-semibold mr-1 capitalize">
                        {res.subcategory.replace('-', ' ')}
                      </span>
                    )}
                    {res.tags && res.tags.slice(0, 3).map((t) => (
                      <span key={t._id} className="text-[10px] text-primary font-semibold">
                        #{t.name}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      size="small"
                      style={{ flex: 1 }}
                      onClick={() => handleSaveResource(res)}
                      isLoading={savingId === res._id}
                    >
                      <Bookmark size={14} />
                      Save
                    </Button>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded border border-border p-2 text-foreground bg-secondary hover:bg-secondary/80 transition-colors"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Row */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-10">
            <Button
              variant="outline"
              size="small"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
            >
              Previous
            </Button>
            <span className="text-sm font-semibold">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="small"
              disabled={page === totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Explore;
