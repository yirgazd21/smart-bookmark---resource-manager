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
      <div className="page-container flex flex-col gap-8">
        
        {loading ? (
          <div className="flex justify-center p-16">
            <Spinner />
          </div>
        ) : (
          <>
            {/* Health Overview Summary Cards */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-5">
              <div className="glass-panel p-6 flex items-center gap-4">
                <div className="p-3 rounded-full bg-primary/10 text-primary">
                  <Activity size={24} />
                </div>
                <div>
                  <h4 className="text-xs text-muted-foreground font-semibold uppercase">Scan Progress</h4>
                  <p className="text-2xl font-extrabold">{totalBookmarks} Links</p>
                </div>
              </div>

              <div className="glass-panel p-6 flex items-center gap-4">
                <div className="p-3 rounded-full bg-success/10 text-success">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h4 className="text-xs text-muted-foreground font-semibold uppercase">Healthy Links</h4>
                  <p className="text-2xl font-extrabold">{workingCount} Online</p>
                </div>
              </div>

              <div className="glass-panel p-6 flex items-center gap-4">
                <div className={`p-3 rounded-full ${deadCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}`}>
                  <HeartCrack size={24} />
                </div>
                <div>
                  <h4 className="text-xs text-muted-foreground font-semibold uppercase">Dead Links</h4>
                  <p className={`text-2xl font-extrabold ${deadCount > 0 ? 'text-destructive' : ''}`}>{deadCount} Offline</p>
                </div>
              </div>

              <div className="glass-panel p-6 flex items-center gap-4">
                <div className={`p-3 rounded-full ${healthPercentage > 80 ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}>
                  <ShieldAlert size={24} />
                </div>
                <div>
                  <h4 className="text-xs text-muted-foreground font-semibold uppercase">Library Health</h4>
                  <p className="text-2xl font-extrabold">{healthPercentage}%</p>
                </div>
              </div>
            </div>

            {/* Quick clean and lists block */}
            <div className="glass-panel p-8 flex flex-col gap-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h3 className="text-xl font-extrabold">Offline & Broken Links Scanning</h3>
                  <p className="text-sm text-muted-foreground">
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
                <div className="text-center py-12 px-4 text-muted-foreground flex flex-col items-center gap-3">
                  <ShieldCheck size={48} className="text-success" />
                  <p className="font-semibold text-foreground">All links are healthy!</p>
                  <p className="text-[0.8125rem]">No offline or broken bookmarks detected in your library.</p>
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 mt-2">
                  {brokenLinks.map((b) => (
                    <div
                      key={b._id}
                      className="p-4 rounded border border-border bg-card/30 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-2 overflow-hidden">
                          <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                          <h4 className="text-sm font-bold truncate">{b.title}</h4>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mb-3">{b.url}</p>
                        
                        <span className="inline-flex items-center gap-1 text-[10px] bg-destructive/10 text-destructive py-0.5 px-2 rounded font-bold uppercase">
                          <AlertTriangle size={10} />
                          Offline / Link Broken
                        </span>
                      </div>

                      <div className="flex gap-2">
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
                          className="inline-flex items-center justify-center rounded border border-border py-1.5 px-2 text-foreground bg-secondary text-xs hover:bg-secondary/80 transition-colors"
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
