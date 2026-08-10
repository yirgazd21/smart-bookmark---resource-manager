import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
import useDebounce from '../hooks/useDebounce';
import { api } from '../services/api';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import { Search as SearchIcon, ExternalLink, Star } from 'lucide-react';

const Search = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  
  // Search parameters
  const [category, setCategory] = useState('');
  const [isFavorite, setIsFavorite] = useState('');
  const [isRead, setIsRead] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Debounce the query input state by 300ms
  const debouncedQuery = useDebounce(query, 300);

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

  const executeSearch = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: debouncedQuery,
        sortBy
      });
      if (category) params.append('category', category);
      if (isFavorite) params.append('isFavorite', isFavorite);
      if (isRead) params.append('isRead', isRead);

      const res = await api.get(`/api/search?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setResults(json.data);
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

  // Automatically trigger search on variable changes (fast search)
  useEffect(() => {
    executeSearch();
  }, [debouncedQuery, category, isFavorite, isRead, sortBy]);

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch();
  };

  const handleOpenBookmark = async (b) => {
    window.open(b.url, '_blank');
    try {
      await api.patch(`/api/bookmarks/${b._id}`, {
        visitCount: (b.visitCount || 0) + 1,
        lastVisitedAt: new Date()
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <MainLayout>
      <div className="page-container">
        
        {/* Search controls */}
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.75rem' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                type="text"
                placeholder="Search matching title, URL description, tags or notes..."
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem 0.625rem 2.25rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'transparent',
                  color: 'hsl(var(--foreground))',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <SearchIcon size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'hsl(var(--muted-foreground))' }} />
            </div>
            <Button type="submit">Search</Button>
          </form>

          {/* Quick Filters */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>{c.name}</option>
              ))}
            </select>

            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={isFavorite}
              onChange={(e) => setIsFavorite(e.target.value)}
            >
              <option value="">All Stars</option>
              <option value="true">Starred Only</option>
              <option value="false">Unstarred Only</option>
            </select>

            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
              value={isRead}
              onChange={(e) => setIsRead(e.target.value)}
            >
              <option value="">All Progress</option>
              <option value="true">Read</option>
              <option value="false">Unread</option>
            </select>

            <select
              style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none', marginLeft: 'auto' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="most-visited">Most Visited</option>
            </select>
          </div>
        </div>

        {/* Results grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Spinner />
          </div>
        ) : results.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
            No matching resources found in your bookmarks.
          </div>
        ) : (
          <div className="grid-cards">
            {results.map((b) => (
              <div key={b._id} className="glass-panel hover-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h4>
                    </div>
                    {b.isFavorite && <Star size={16} fill="hsl(38 92% 50%)" color="hsl(38 92% 50%)" />}
                  </div>

                  <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', wordBreak: 'break-all', marginBottom: '0.5rem' }}>{b.url}</p>
                  <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.4em' }}>
                    {b.description || 'No description.'}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '0.75rem' }}>
                  <span style={{ fontSize: '10px', backgroundColor: 'hsl(var(--secondary))', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                    {b.category?.name || 'Other'}
                  </span>
                  <button onClick={() => handleOpenBookmark(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                    Open Link
                    <ExternalLink size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Search;
