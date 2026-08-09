import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import { Star, ExternalLink, Trash2 } from 'lucide-react';

const Favorites = () => {
  const { addNotification } = useNotification();
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/bookmarks?isFavorite=true&limit=50');
      if (res.ok) {
        const json = await res.json();
        setBookmarks(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const handleRemoveFavorite = async (b) => {
    try {
      const res = await api.patch(`/api/bookmarks/${b._id}`, { isFavorite: false });
      if (res.ok) {
        setBookmarks((prev) => prev.filter((item) => item._id !== b._id));
        addNotification(`Removed "${b.title}" from favorites`, 'success');
      }
    } catch (e) {
      console.error(e);
    }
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
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Spinner />
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
            You haven't favorited any bookmarks yet. Click the star icon on any bookmark to add it here.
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
                  minHeight: '180px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      <img
                        src={b.favicon || 'https://via.placeholder.com/16'}
                        alt="favicon"
                        style={{ width: '16px', height: '16px', borderRadius: '2px', objectFit: 'contain' }}
                        onError={(e) => e.target.src = 'https://via.placeholder.com/16'}
                      />
                      <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h4>
                    </div>
                    <button
                      onClick={() => handleRemoveFavorite(b)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(38 92% 50%)', padding: '0.25rem' }}
                    >
                      <Star size={18} fill="currentColor" />
                    </button>
                  </div>

                  <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', wordBreak: 'break-all', marginBottom: '0.5rem' }}>
                    {b.url}
                  </p>

                  <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.4em' }}>
                    {b.description || 'No description added.'}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '0.75rem', marginTop: 'auto' }}>
                  <span style={{ fontSize: '10px', backgroundColor: 'hsl(var(--secondary))', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                    {b.category?.name || 'Other'}
                  </span>
                  
                  <button
                    onClick={() => handleOpenBookmark(b)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'hsl(var(--primary))',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      fontWeight: 600
                    }}
                  >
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

export default Favorites;
