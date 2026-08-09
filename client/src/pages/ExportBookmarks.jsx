import React, { useState } from 'react';
import MainLayout from '../components/layout/MainLayout';
import { api, getAccessToken } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Button from '../components/common/Button';
import { Download, FileCode, Database, Sheet } from 'lucide-react';

const ExportBookmarks = () => {
  const { addNotification } = useNotification();
  const [format, setFormat] = useState('html');
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      // Execute fetch to pass authorization headers
      const res = await fetch(`/api/export?format=${format}`, {
        headers: {
          'Authorization': `Bearer ${getAccessToken()}`
        }
      });

      if (!res.ok) {
        throw new Error('Export failed');
      }

      // Convert to blob and download
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smart_bookmarks.${format === 'html' ? 'html' : format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      
      addNotification('Bookmarks backup exported successfully!', 'success');
    } catch (err) {
      console.error(err);
      addNotification('Failed to generate export file', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <MainLayout>
      <div className="page-container" style={{ maxWidth: '600px' }}>
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Backup Bookmarks & Collections</h3>
          <p style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))', marginBottom: '2rem' }}>
            Download a backup of all your saved bookmarks, private notes, tags, and collections folder mapping.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
            {/* HTML Selector */}
            <div
              onClick={() => setFormat('html')}
              style={{
                padding: '1.5rem 1rem',
                borderRadius: 'var(--radius)',
                border: `2px solid ${format === 'html' ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                backgroundColor: format === 'html' ? 'hsl(var(--primary) / 0.05)' : 'transparent',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s'
              }}
            >
              <FileCode size={28} style={{ color: format === 'html' ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>HTML Export</span>
              <span style={{ fontSize: '10px', color: 'hsl(var(--muted-foreground))' }}>Browser Importable</span>
            </div>

            {/* JSON Selector */}
            <div
              onClick={() => setFormat('json')}
              style={{
                padding: '1.5rem 1rem',
                borderRadius: 'var(--radius)',
                border: `2px solid ${format === 'json' ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                backgroundColor: format === 'json' ? 'hsl(var(--primary) / 0.05)' : 'transparent',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s'
              }}
            >
              <Database size={28} style={{ color: format === 'json' ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>JSON Format</span>
              <span style={{ fontSize: '10px', color: 'hsl(var(--muted-foreground))' }}>Raw Data File</span>
            </div>

            {/* CSV Selector */}
            <div
              onClick={() => setFormat('csv')}
              style={{
                padding: '1.5rem 1rem',
                borderRadius: 'var(--radius)',
                border: `2px solid ${format === 'csv' ? 'hsl(var(--primary))' : 'hsl(var(--border))'}`,
                backgroundColor: format === 'csv' ? 'hsl(var(--primary) / 0.05)' : 'transparent',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.2s'
              }}
            >
              <Sheet size={28} style={{ color: format === 'csv' ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>CSV Sheets</span>
              <span style={{ fontSize: '10px', color: 'hsl(var(--muted-foreground))' }}>Excel Compatible</span>
            </div>
          </div>

          <Button onClick={handleExport} isLoading={exporting} style={{ width: '100%', maxWidth: '240px' }}>
            <Download size={18} />
            Download Backup
          </Button>
        </div>
      </div>
    </MainLayout>
  );
};

export default ExportBookmarks;
