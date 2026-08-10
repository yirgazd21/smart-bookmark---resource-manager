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
      <div className="page-container max-w-[600px]">
        <div className="glass-panel p-10 text-center">
          <h3 className="text-xl font-bold mb-4">Backup Bookmarks & Collections</h3>
          <p className="text-sm text-muted-foreground mb-8">
            Download a backup of all your saved bookmarks, private notes, tags, and collections folder mapping.
          </p>

          <div className="grid grid-cols-3 gap-4 mb-8">
            {/* HTML Selector */}
            <div
              onClick={() => setFormat('html')}
              className={`p-6 rounded border-2 cursor-pointer flex flex-col items-center gap-2 transition-all duration-200 ${
                format === 'html' ? 'border-primary bg-primary/5' : 'border-border bg-transparent'
              }`}
            >
              <FileCode size={28} className={format === 'html' ? 'text-primary' : 'text-muted-foreground'} />
              <span className="text-sm font-bold">HTML Export</span>
              <span className="text-[10px] text-muted-foreground">Browser Importable</span>
            </div>

            {/* JSON Selector */}
            <div
              onClick={() => setFormat('json')}
              className={`p-6 rounded border-2 cursor-pointer flex flex-col items-center gap-2 transition-all duration-200 ${
                format === 'json' ? 'border-primary bg-primary/5' : 'border-border bg-transparent'
              }`}
            >
              <Database size={28} className={format === 'json' ? 'text-primary' : 'text-muted-foreground'} />
              <span className="text-sm font-bold">JSON Format</span>
              <span className="text-[10px] text-muted-foreground">Raw Data File</span>
            </div>

            {/* CSV Selector */}
            <div
              onClick={() => setFormat('csv')}
              className={`p-6 rounded border-2 cursor-pointer flex flex-col items-center gap-2 transition-all duration-200 ${
                format === 'csv' ? 'border-primary bg-primary/5' : 'border-border bg-transparent'
              }`}
            >
              <Sheet size={28} className={format === 'csv' ? 'text-primary' : 'text-muted-foreground'} />
              <span className="text-sm font-bold">CSV Sheets</span>
              <span className="text-[10px] text-muted-foreground">Excel Compatible</span>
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
