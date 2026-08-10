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
      <div className="page-container max-w-[1000px]">
        
        {previewItems.length === 0 ? (
          /* File Upload Setup */
          <div className="glass-panel p-10 text-center">
            <h3 className="text-xl font-bold mb-6">Upload Bookmarks backup</h3>
            
            <form onSubmit={handleGetPreview} className="flex flex-col gap-6 items-center">
              <div className="flex gap-6 justify-center">
                <label className="flex items-center gap-1 text-sm font-semibold cursor-pointer">
                  <input type="radio" checked={fileType === 'html'} onChange={() => setFileType('html')} className="cursor-pointer" />
                  Browser HTML Export
                </label>
                <label className="flex items-center gap-1 text-sm font-semibold cursor-pointer">
                  <input type="radio" checked={fileType === 'json'} onChange={() => setFileType('json')} className="cursor-pointer" />
                  JSON Format
                </label>
                <label className="flex items-center gap-1 text-sm font-semibold cursor-pointer">
                  <input type="radio" checked={fileType === 'csv'} onChange={() => setFileType('csv')} className="cursor-pointer" />
                  CSV Spreadsheet
                </label>
              </div>

              <div className="border-2 border-dashed border-border rounded py-12 px-8 w-full max-w-[500px] cursor-pointer relative bg-card/30 hover:border-primary transition-colors">
                <input
                  type="file"
                  accept=".html,.htm,.json,.csv"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <FileUp size={36} className="text-muted-foreground mb-4 mx-auto" />
                <p className="text-sm font-semibold">
                  {fileName ? `Selected: ${fileName}` : 'Click or Drag file to this area to upload'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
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
          <div className="glass-panel p-6 flex flex-col gap-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="text-lg font-bold">Import Preview ({previewItems.length} parsed items)</h3>
                <p className="text-[0.8125rem] text-muted-foreground flex items-center gap-2 mt-1">
                  {duplicateCount > 0 && (
                    <span className="inline-flex items-center gap-1 text-warning font-semibold">
                      <AlertTriangle size={14} /> {duplicateCount} duplicates ignored
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-success font-semibold">
                    <CheckCircle size={14} /> {selectedCount} items selected for import
                  </span>
                </p>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="small" onClick={() => toggleAllItems(true)}>Select All</Button>
                <Button variant="outline" size="small" onClick={() => toggleAllItems(false)}>Deselect All</Button>
                <Button variant="secondary" size="small" onClick={() => { setPreviewItems([]); setFileName(''); setFileContent(''); }}>Reset</Button>
              </div>
            </div>

            {/* List */}
            <div className="max-h-[480px] overflow-y-auto border border-border rounded">
              <table className="w-full border-collapse text-[0.8125rem] text-left">
                <thead>
                  <tr className="border-b border-border bg-secondary font-semibold">
                    <th className="py-3 px-4 w-10">Import</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">URL</th>
                    <th className="py-3 px-4 w-[150px]">Destination Folder</th>
                  </tr>
                </thead>
                <tbody>
                  {previewItems.map((item, idx) => (
                    <tr
                      key={idx}
                      className={`border-b border-border ${item.isDuplicate ? 'bg-warning/5' : 'bg-transparent'}`}
                      style={{ opacity: item.isDuplicate ? 0.55 : 1 }}
                    >
                      <td className="py-3 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={!!selectedItems[idx]}
                          onChange={() => toggleSelectItem(idx)}
                          disabled={item.isDuplicate}
                          className="cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-semibold">{item.title}</td>
                      <td className="py-3 px-4 text-muted-foreground break-all">{item.url}</td>
                      <td className="py-3 px-4">
                        <span className="bg-secondary py-0.5 px-2 rounded text-[10px] font-semibold">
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
