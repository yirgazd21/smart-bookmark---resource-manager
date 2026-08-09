import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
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

  const pageStyle = {
    minHeight: '100vh',
    backgroundColor: 'hsl(var(--background))',
    color: 'hsl(var(--foreground))',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '2rem 1rem'
  };

  const containerStyle = {
    width: '100%',
    maxWidth: '800px',
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem'
  };

  const headerPanelStyle = {
    padding: '2rem',
    borderRadius: 'var(--radius)',
    backgroundColor: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    textAlign: 'center',
    boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
  };

  if (loading) {
    return (
      <div style={pageStyle}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
          <Spinner />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={pageStyle}>
        <div style={headerPanelStyle}>
          <Globe size={48} style={{ color: 'hsl(var(--destructive))', alignSelf: 'center' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Shared Collection Unavailable</h2>
          <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>{error}</p>
          <Link to="/login" style={{ color: 'hsl(var(--primary))', fontWeight: 600, fontSize: '0.875rem', marginTop: '0.5rem' }}>
            Go to SmartBookmark
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <div style={containerStyle}>
        
        {/* Header Block */}
        <div style={headerPanelStyle}>
          <div style={{ padding: '0.5rem', borderRadius: '50%', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))', alignSelf: 'center', display: 'flex' }}>
            <FolderHeart size={36} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{collection.name}</h2>
            <p style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.25rem' }}>{collection.description || 'No description added.'}</p>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', borderTop: '1px solid hsl(var(--border))', paddingTop: '0.75rem', marginTop: '0.5rem' }}>
            Curated by <strong style={{ color: 'hsl(var(--foreground))' }}>@{collection.creator}</strong> • {collection.bookmarks?.length || 0} bookmarks
          </div>
        </div>

        {/* Bookmarks list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {collection.bookmarks.map((b, idx) => (
            <div
              key={idx}
              className="glass-panel"
              style={{
                padding: '1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                borderRadius: 'var(--radius)',
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))'
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <img
                    src={b.favicon || 'https://via.placeholder.com/16'}
                    alt="favicon"
                    style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                    onError={(e) => e.target.src = 'https://via.placeholder.com/16'}
                  />
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h3>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', wordBreak: 'break-all' }}>{b.url}</span>
                {b.description && (
                  <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.25rem' }}>{b.description}</p>
                )}
              </div>

              <a
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  padding: '0.5rem',
                  borderRadius: 'var(--radius)',
                  backgroundColor: 'hsl(var(--secondary))',
                  color: 'hsl(var(--primary))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid hsl(var(--border))'
                }}
              >
                <ExternalLink size={16} />
              </a>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{ textAlign: 'center', marginTop: '2rem', fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))' }}>
          Powered by{' '}
          <Link to="/login" style={{ color: 'hsl(var(--primary))', fontWeight: 600 }}>
            SmartBookmark
          </Link>
        </div>

      </div>
    </div>
  );
};

export default SharedCollection;
