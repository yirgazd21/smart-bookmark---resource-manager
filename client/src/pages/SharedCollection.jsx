import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import LogoAvatar from '../components/common/LogoAvatar';
import { api } from '../services/api';
import Spinner from '../components/common/Spinner';
import { FolderHeart, ExternalLink, Bookmark, Globe } from 'lucide-react';

const SharedCollection = () => {
  const { identifier } = useParams();

  const [collection, setCollection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSharedCollection = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/collections/shared/${identifier}`);
      const json = await res.json();
      if (res.ok) {
        setCollection(json.data);
      } else {
        setError(json.message || 'Collection not found or private');
      }
    } catch (e) {
      console.error(e);
      setError('Could not retrieve shared collection');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSharedCollection();
  }, [identifier]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center py-8 px-4">
        <div className="flex justify-center items-center flex-1">
          <Spinner />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center py-8 px-4">
        <div className="p-8 rounded bg-card border border-border flex flex-col gap-3 text-center shadow-sm">
          <Globe size={48} className="text-destructive self-center" />
          <h2 className="text-xl font-extrabold">Shared Collection Unavailable</h2>
          <p className="text-muted-foreground text-sm">{error}</p>
          <Link to="/login" className="text-primary font-semibold text-sm mt-2">
            Go to SmartBookmark
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center py-8 px-4">
      <div className="w-full max-w-[800px] flex flex-col gap-8">
        
        {/* Header Block */}
        <div className="p-8 rounded bg-card border border-border flex flex-col gap-3 text-center shadow-sm">
          <div className="p-2 rounded-full bg-primary/10 text-primary self-center flex">
            <FolderHeart size={36} />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold">{collection.name}</h2>
            <p className="text-sm text-muted-foreground mt-1">{collection.description || 'No description added.'}</p>
          </div>
          <div className="text-xs text-muted-foreground border-t border-border pt-3 mt-2">
            Curated by <strong className="text-foreground">@{collection.creator}</strong> • {collection.bookmarks?.length || 0} bookmarks
          </div>
        </div>

        {/* Bookmarks list */}
        <div className="flex flex-col gap-4">
          {collection.bookmarks.map((b, idx) => (
            <div
              key={idx}
              className="glass-panel p-5 flex justify-between items-center gap-4 rounded border border-border bg-card"
            >
              <div className="flex flex-col gap-1 overflow-hidden">
                <div className="flex items-center gap-2">
                  <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                  <h3 className="text-[0.9375rem] font-bold truncate">{b.title}</h3>
                </div>
                <span className="text-xs text-muted-foreground break-all">{b.url}</span>
                {b.description && (
                  <p className="text-[0.8125rem] text-muted-foreground mt-1">{b.description}</p>
                )}
              </div>

              <a
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded bg-secondary text-primary flex items-center justify-center border border-border hover:bg-secondary/80 transition-colors"
              >
                <ExternalLink size={16} />
              </a>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-[0.8125rem] text-muted-foreground">
          Powered by{' '}
          <Link to="/login" className="text-primary font-semibold">
            SmartBookmark
          </Link>
        </div>

      </div>
    </div>
  );
};

export default SharedCollection;
