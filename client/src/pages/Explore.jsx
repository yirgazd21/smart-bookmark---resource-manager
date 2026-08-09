import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import { Search, Globe, Bookmark, ExternalLink } from 'lucide-react';

const Explore = () => {
  const { addNotification } = useNotification();
  const location = useLocation();
  
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedPricing, setSelectedPricing] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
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
      const params = new URLSearchParams({
        page,
        limit: 12,
        category: selectedCategory,
        subcategory: selectedSubcategory,
        pricing: selectedPricing,
        search: searchQuery
      });
      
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
  }, [page, selectedCategory, selectedSubcategory, selectedPricing]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchResources();
  };

  const handleSaveResource = async (resource) => {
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2.5rem' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search web resources by title, description, or tags..."
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem 0.75rem 2.5rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'hsl(var(--card))',
                  color: 'hsl(var(--foreground))',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search size={18} style={{ position: 'absolute', left: '12px', top: '14px', color: 'hsl(var(--muted-foreground))' }} />
            </div>
            <Button type="submit">Search</Button>
          </form>

          {/* Categories Horizontal Selector */}
          <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
            <button
              onClick={() => { setSelectedCategory(''); setSelectedSubcategory(''); setSelectedPricing(''); setPage(1); }}
              style={{
                padding: '0.5rem 1rem',
                borderRadius: '100px',
                border: '1px solid hsl(var(--border))',
                fontSize: '0.8125rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                backgroundColor: selectedCategory === '' && selectedSubcategory === '' && selectedPricing === '' ? 'hsl(var(--primary))' : 'hsl(var(--card))',
                color: selectedCategory === '' && selectedSubcategory === '' && selectedPricing === '' ? '#fff' : 'hsl(var(--foreground))'
              }}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => { setSelectedCategory(cat.slug); setSelectedSubcategory(''); setSelectedPricing(''); setPage(1); }}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '100px',
                  border: '1px solid hsl(var(--border))',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  backgroundColor: selectedCategory === cat.slug ? 'hsl(var(--primary))' : 'hsl(var(--card))',
                  color: selectedCategory === cat.slug ? '#fff' : 'hsl(var(--foreground))'
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Resources Grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Spinner />
          </div>
        ) : resources.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'hsl(var(--muted-foreground))' }}>
            No platform resources matched your search filters.
          </div>
        ) : (
          <div className="grid-cards">
            {resources.map((res) => (
              <div
                key={res._id}
                className="glass-panel hover-card"
                style={{
                  padding: '1.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.25rem',
                  minHeight: '220px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                      <img
                        src={res.logo || 'https://via.placeholder.com/32'}
                        alt="logo"
                        style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'contain', backgroundColor: '#fff', border: '1px solid hsl(var(--border))' }}
                        onError={(e) => e.target.src = 'https://via.placeholder.com/32'}
                      />
                      <div style={{ overflow: 'hidden' }}>
                        <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{res.title}</h3>
                        <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                          {res.url.replace(/^https?:\/\/(www\.)?/, '')}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                      <span style={{ fontSize: '0.75rem', backgroundColor: 'hsl(var(--secondary))', color: 'hsl(var(--secondary-foreground))', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: 'bold' }}>
                        {res.category?.name}
                      </span>
                      {res.pricing && res.pricing !== 'unknown' && (
                        <span style={{
                          fontSize: '9px',
                          backgroundColor: res.pricing === 'free' ? 'hsl(var(--success) / 0.15)' : res.pricing === 'paid' ? 'hsl(var(--destructive) / 0.15)' : 'hsl(var(--primary) / 0.15)',
                          color: res.pricing === 'free' ? 'hsl(var(--success))' : res.pricing === 'paid' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))',
                          padding: '0.05rem 0.375rem',
                          borderRadius: '3px',
                          fontWeight: 700,
                          textTransform: 'uppercase'
                        }}>
                          {res.pricing}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '3.6em' }}>
                    {res.description}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', overflow: 'hidden', height: '20px', alignItems: 'center' }}>
                    {res.subcategory && (
                      <span style={{ fontSize: '10px', backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))', padding: '0.05rem 0.375rem', borderRadius: '3px', fontWeight: 600, marginRight: '0.25rem', textTransform: 'capitalize' }}>
                        {res.subcategory.replace('-', ' ')}
                      </span>
                    )}
                    {res.tags && res.tags.slice(0, 3).map((t) => (
                      <span key={t._id} style={{ fontSize: '10px', color: 'hsl(var(--primary))', fontWeight: 600 }}>
                        #{t.name}
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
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
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 'var(--radius)',
                        border: '1px solid hsl(var(--border))',
                        padding: '0.5rem',
                        color: 'hsl(var(--foreground))',
                        backgroundColor: 'hsl(var(--secondary))'
                      }}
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
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2.5rem' }}>
            <Button
              variant="outline"
              size="small"
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
            >
              Previous
            </Button>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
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
