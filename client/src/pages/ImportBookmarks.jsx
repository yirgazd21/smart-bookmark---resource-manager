import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import { api } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import { FileUp, AlertTriangle, CheckCircle } from 'lucide-react';

const ImportBookmarks = () => {
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const [fileType, setFileType] = useState('html');
  const [fileContent, setFileContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewItems, setPreviewItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState({}); // id/index to boolean
  const [importing, setImporting] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    
    // Guess file type from extension
    const ext = file.name.split('.').pop().toLowerCase();
    if (['html', 'htm'].includes(ext)) {
      setFileType('html');
    } else if (ext === 'json') {
      setFileType('json');
    } else if (ext === 'csv') {
      setFileType('csv');
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setFileContent(event.target.result);
    };
    reader.readAsText(file);
  };

  const handleGetPreview = async (e) => {
    e.preventDefault();
    if (!fileContent) {
      addNotification('Please select a file first', 'warning');
      return;
    }

    setLoadingPreview(true);
    try {
      const res = await api.post('/api/import/preview', {
        fileContent,
        fileType
      });
      const json = await res.json();
      
      if (res.ok) {
        setPreviewItems(json.data);
        
        // Auto-select non-duplicates by default
        const initialSelected = {};
        json.data.forEach((item, idx) => {
          initialSelected[idx] = !item.isDuplicate;
        });
        setSelectedItems(initialSelected);
        addNotification(`Loaded ${json.data.length} items from file!`, 'success');
      } else {
        addNotification(json.message || 'Failed to parse file', 'error');
      }
    } catch (err) {
      console.error(err);
      addNotification('Failed to read file preview', 'error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const toggleSelectItem = (idx) => {
    setSelectedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const toggleAllItems = (select) => {
    const nextSelected = {};
    previewItems.forEach((_, idx) => {
      nextSelected[idx] = select;
    });
    setSelectedItems(nextSelected);
  };

  const handleConfirmImport = async () => {
    const itemsToImport = previewItems
      .filter((_, idx) => selectedItems[idx])
      .map((item) => ({
        url: item.url,
        title: item.title,
        description: item.description,
        folder: item.folder
      }));

    if (itemsToImport.length === 0) {
      addNotification('No bookmarks selected for import', 'warning');
      return;
    }

    setImporting(true);
    try {
      const res = await api.post('/api/import/confirm', { items: itemsToImport });
      const json = await res.json();
      
      if (res.ok) {
        addNotification(`Imported ${json.importedCount} bookmarks successfully!`, 'success');
        navigate('/bookmarks');
      } else {
        addNotification(json.message || 'Import failed', 'error');
      }
    } catch (err) {
      console.error(err);
      addNotification('Could not execute import', 'error');
    } finally {
      setImporting(false);
    }
  };

  const selectedCount = Object.values(selectedItems).filter(Boolean).length;
  const duplicateCount = previewItems.filter((i) => i.isDuplicate).length;

  return (
    <MainLayout>
      <div className="page-container" style={{ maxWidth: '1000px' }}>
        
        {previewItems.length === 0 ? (
          /* File Upload Setup */
          <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem' }}>Upload Bookmarks backup</h3>
            
            <form onSubmit={handleGetPreview} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.875rem', fontWeight: 600 }}>
                  <input type="radio" checked={fileType === 'html'} onChange={() => setFileType('html')} />
                  Browser HTML Export
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.875rem', fontWeight: 600 }}>
                  <input type="radio" checked={fileType === 'json'} onChange={() => setFileType('json')} />
                  JSON Format
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.875rem', fontWeight: 600 }}>
                  <input type="radio" checked={fileType === 'csv'} onChange={() => setFileType('csv')} />
                  CSV Spreadsheet
                </label>
              </div>

              <div
                style={{
                  border: '2px dashed hsl(var(--border))',
                  borderRadius: 'var(--radius)',
                  padding: '3rem 2rem',
                  width: '100%',
                  maxWidth: '500px',
                  cursor: 'pointer',
                  position: 'relative',
                  backgroundColor: 'hsl(var(--card) / 0.3)'
                }}
                onMouseOver={(e) => e.currentTarget.style.borderColor = 'hsl(var(--primary))'}
                onMouseOut={(e) => e.currentTarget.style.borderColor = 'hsl(var(--border))'}
              >
                <input
                  type="file"
                  accept=".html,.htm,.json,.csv"
                  onChange={handleFileChange}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    opacity: 0,
                    cursor: 'pointer'
                  }}
                />
                <FileUp size={36} style={{ color: 'hsl(var(--muted-foreground))', marginBottom: '1rem' }} />
                <p style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                  {fileName ? `Selected: ${fileName}` : 'Click or Drag file to this area to upload'}
                </p>
                <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.25rem' }}>
                  Supports standard browser HTML exports, JSON arrays, or CSV columns
                </p>
              </div>

              <Button type="submit" isLoading={loadingPreview} style={{ minWidth: '180px' }}>
                Preview Bookmarks
              </Button>
            </form>
          </div>
        ) : (
          /* Preview List Table */
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700 }}>Import Preview ({previewItems.length} parsed items)</h3>
                <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                  {duplicateCount > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'hsl(var(--warning))', fontWeight: 600 }}>
                      <AlertTriangle size={14} /> {duplicateCount} duplicates ignored
                    </span>
                  )}
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'hsl(var(--success))', fontWeight: 600 }}>
                    <CheckCircle size={14} /> {selectedCount} items selected for import
                  </span>
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button variant="outline" size="small" onClick={() => toggleAllItems(true)}>Select All</Button>
                <Button variant="outline" size="small" onClick={() => toggleAllItems(false)}>Deselect All</Button>
                <Button variant="secondary" size="small" onClick={() => { setPreviewItems([]); setFileName(''); setFileContent(''); }}>Reset</Button>
              </div>
            </div>

            {/* List */}
            <div style={{ maxHeight: '480px', overflowY: 'auto', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--secondary))', fontWeight: 600 }}>
                    <th style={{ padding: '0.75rem 1rem', width: '40px' }}>Import</th>
                    <th style={{ padding: '0.75rem 1rem' }}>Title</th>
                    <th style={{ padding: '0.75rem 1rem' }}>URL</th>
                    <th style={{ padding: '0.75rem 1rem', width: '150px' }}>Destination Folder</th>
                  </tr>
                </thead>
                <tbody>
                  {previewItems.map((item, idx) => (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: '1px solid hsl(var(--border))',
                        opacity: item.isDuplicate ? 0.55 : 1,
                        backgroundColor: item.isDuplicate ? 'hsl(var(--warning) / 0.02)' : 'transparent'
                      }}
                    >
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={!!selectedItems[idx]}
                          onChange={() => toggleSelectItem(idx)}
                          disabled={item.isDuplicate}
                          style={{ cursor: 'pointer' }}
                        />
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{item.title}</td>
                      <td style={{ padding: '0.75rem 1rem', color: 'hsl(var(--muted-foreground))', wordBreak: 'break-all' }}>{item.url}</td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span style={{ backgroundColor: 'hsl(var(--secondary))', padding: '0.125rem 0.5rem', borderRadius: '4px', fontSize: '10px', fontWeight: 600 }}>
                          {item.folder}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Button onClick={handleConfirmImport} isLoading={importing} style={{ alignSelf: 'flex-end', minWidth: '180px' }}>
              Confirm Import ({selectedCount} items)
            </Button>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default ImportBookmarks;
