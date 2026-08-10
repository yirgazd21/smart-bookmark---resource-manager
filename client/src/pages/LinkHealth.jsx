import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import {
  ShieldAlert,
  ShieldCheck,
  HeartCrack,
  Trash2,
  ExternalLink,
  Activity,
  AlertTriangle
} from 'lucide-react';

const LinkHealth = () => {
  const { addNotification } = useNotification();
  const [brokenLinks, setBrokenLinks] = useState([]);
  const [totalBookmarks, setTotalBookmarks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [batchCleaning, setBatchCleaning] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [healthRes, statsRes] = await Promise.all([
        api.get('/api/health/broken'),
        api.get('/api/dashboard/stats')
      ]);

      if (healthRes.ok) {
        const json = await healthRes.json();
        setBrokenLinks(json.data);
      }
      if (statsRes.ok) {
        const json = await statsRes.json();
        setTotalBookmarks(json.data.counts.totalBookmarks || 0);
      }
    } catch (e) {
      console.error(e);
      addNotification('Failed to retrieve link health data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDeleteIndividual = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      const res = await api.delete(`/api/bookmarks/${id}`);
      if (res.ok) {
        setBrokenLinks((prev) => prev.filter((item) => item._id !== id));
        setTotalBookmarks((prev) => Math.max(0, prev - 1));
        addNotification(`Deleted "${title}" successfully`, 'success');
      } else {
        addNotification('Failed to delete bookmark', 'error');
      }
    } catch (e) {
      console.error(e);
      addNotification('Could not connect to the server', 'error');
    }
  };

  const handleBatchClean = async () => {
    if (brokenLinks.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete all ${brokenLinks.length} broken bookmarks? This action cannot be undone.`)) return;
    
    setBatchCleaning(true);
    try {
      const res = await api.delete('/api/health/broken');
      if (res.ok) {
        addNotification(`Successfully cleaned up ${brokenLinks.length} broken links!`, 'success');
        setTotalBookmarks((prev) => Math.max(0, prev - brokenLinks.length));
        setBrokenLinks([]);
      } else {
        addNotification('Failed to batch clean bookmarks', 'error');
      }
    } catch (e) {
      console.error(e);
      addNotification('Error cleaning bookmarks', 'error');
    } finally {
      setBatchCleaning(false);
    }
  };

  const deadCount = brokenLinks.length;
  const workingCount = Math.max(0, totalBookmarks - deadCount);
  const healthPercentage = totalBookmarks > 0 ? Math.round((workingCount / totalBookmarks) * 100) : 100;

  return (
    <MainLayout>
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Spinner />
          </div>
        ) : (
          <>
            {/* Health Overview Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' }}>
                  <Activity size={24} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', fontWeight: 600, textTransform: 'uppercase' }}>Scan Progress</h4>
                  <p style={{ fontSize: '1.5rem', fontWeight: 800 }}>{totalBookmarks} Links</p>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: 'hsl(var(--success) / 0.1)', color: 'hsl(var(--success))' }}>
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', fontWeight: 600, textTransform: 'uppercase' }}>Healthy Links</h4>
                  <p style={{ fontSize: '1.5rem', fontWeight: 800 }}>{workingCount} Online</p>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: deadCount > 0 ? 'hsl(var(--destructive) / 0.1)' : 'hsl(var(--success) / 0.1)', color: deadCount > 0 ? 'hsl(var(--destructive))' : 'hsl(var(--success))' }}>
                  <HeartCrack size={24} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', fontWeight: 600, textTransform: 'uppercase' }}>Dead Links</h4>
                  <p style={{ fontSize: '1.5rem', fontWeight: 800, color: deadCount > 0 ? 'hsl(var(--destructive))' : 'inherit' }}>{deadCount} Offline</p>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '50%', backgroundColor: healthPercentage > 80 ? 'hsl(var(--success) / 0.1)' : 'hsl(var(--warning) / 0.1)', color: healthPercentage > 80 ? 'hsl(var(--success))' : 'hsl(var(--warning))' }}>
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <h4 style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', fontWeight: 600, textTransform: 'uppercase' }}>Library Health</h4>
                  <p style={{ fontSize: '1.5rem', fontWeight: 800 }}>{healthPercentage}%</p>
                </div>
              </div>
            </div>

            {/* Quick clean and lists block */}
            <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Offline & Broken Links Scanning</h3>
                  <p style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))' }}>
                    These bookmarks are currently returning errors (e.g. 404, 500, or DNS timeout) during background pings.
                  </p>
                </div>
                {deadCount > 0 && (
                  <Button
                    variant="destructive"
                    onClick={handleBatchClean}
                    isLoading={batchCleaning}
                    style={{ gap: '0.5rem' }}
                  >
                    <Trash2 size={16} />
                    Batch Clean Dead Links
                  </Button>
                )}
              </div>

              {deadCount === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'hsl(var(--muted-foreground))', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                  <ShieldCheck size={48} style={{ color: 'hsl(var(--success))' }} />
                  <p style={{ fontWeight: 600, color: 'hsl(var(--foreground))' }}>All links are healthy!</p>
                  <p style={{ fontSize: '0.8125rem' }}>No offline or broken bookmarks detected in your library.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem', marginTop: '0.5rem' }}>
                  {brokenLinks.map((b) => (
                    <div
                      key={b._id}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius)',
                        border: '1px solid hsl(var(--border))',
                        backgroundColor: 'hsl(var(--card) / 0.3)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '1rem'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', overflow: 'hidden' }}>
                          <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h4>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden', marginBottom: '0.75rem' }}>{b.url}</p>
                        
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '10px',
                          backgroundColor: 'hsl(var(--destructive) / 0.12)',
                          color: 'hsl(var(--destructive))',
                          padding: '0.125rem 0.5rem',
                          borderRadius: '4px',
                          fontWeight: 700,
                          textTransform: 'uppercase'
                        }}>
                          <AlertTriangle size={10} />
                          Offline / Link Broken
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Button
                          variant="destructive"
                          size="small"
                          onClick={() => handleDeleteIndividual(b._id, b.title)}
                          style={{ flex: 1, padding: '0.375rem' }}
                        >
                          <Trash2 size={12} />
                          Delete
                        </Button>
                        <a
                          href={b.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 'var(--radius)',
                            border: '1px solid hsl(var(--border))',
                            padding: '0.375rem 0.5rem',
                            color: 'hsl(var(--foreground))',
                            backgroundColor: 'hsl(var(--secondary))',
                            fontSize: '0.75rem'
                          }}
                        >
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
};

export default LinkHealth;
