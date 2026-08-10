import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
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
          <div className="flex justify-center p-16">
            <Spinner />
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="glass-panel p-16 text-center text-muted-foreground">
            You haven't favorited any bookmarks yet. Click the star icon on any bookmark to add it here.
          </div>
        ) : (
          <div className="grid-cards">
            {bookmarks.map((b) => (
              <div
                key={b._id}
                className="glass-panel hover-card p-5 flex flex-col justify-between gap-4 min-h-[180px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <h4 className="text-sm font-bold truncate">{b.title}</h4>
                    </div>
                    <button
                      onClick={() => handleRemoveFavorite(b)}
                      className="bg-transparent border-none cursor-pointer text-amber-500 p-1"
                    >
                      <Star size={18} fill="currentColor" />
                    </button>
                  </div>

                  <p className="text-xs text-muted-foreground break-all mb-2">
                    {b.url}
                  </p>

                  <p className="text-[0.8125rem] text-muted-foreground line-clamp-2 min-h-[2.4em]">
                    {b.description || 'No description added.'}
                  </p>
                </div>

                <div className="flex justify-between items-center border-t border-border pt-3 mt-auto">
                  <span className="text-[10px] bg-secondary py-0.5 px-2 rounded font-semibold">
                    {b.category?.name || 'Other'}
                  </span>
                  
                  <button
                    onClick={() => handleOpenBookmark(b)}
                    className="bg-transparent border-none cursor-pointer text-primary inline-flex items-center gap-1 text-xs font-semibold hover:underline"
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
