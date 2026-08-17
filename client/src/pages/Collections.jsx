import React, { useState, useEffect } from 'react';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  Share2,
  Trash2,
  Lock,
  Globe,
  Plus,
  Copy,
  ExternalLink,
  ChevronRight,
  Users
} from 'lucide-react';

const Collections = () => {
  const { user } = useAuth();
  const { addNotification } = useNotification();

  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Active Collection Expansion
  const [expandedId, setExpandedId] = useState(null);

  // Manage Bookmarks Modal States
  const [manageOpen, setManageOpen] = useState(false);
  const [activeCollection, setActiveCollection] = useState(null);
  const [allBookmarks, setAllBookmarks] = useState([]);
  const [selectedBookmarkIds, setSelectedBookmarkIds] = useState({});
  const [savingBookmarks, setSavingBookmarks] = useState(false);

  // Collaborators Modal States
  const [collabOpen, setCollabOpen] = useState(false);
  const [collabEmailOrUser, setCollabEmailOrUser] = useState('');
  const [collabSubmitting, setCollabSubmitting] = useState(false);

  const fetchCollections = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/collections');
      if (res.ok) {
        const json = await res.json();
        setCollections(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllBookmarks = async () => {
    try {
      const res = await api.get('/api/bookmarks?limit=100');
      if (res.ok) {
        const json = await res.json();
        setAllBookmarks(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchCollections();
  }, []);

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const res = await api.post('/api/collections', {
        name: name.trim(),
        description: description.trim(),
        isPublic
      });

      if (res.ok) {
        addNotification('Collection created successfully!', 'success');
        setCreateOpen(false);
        setName('');
        setDescription('');
        setIsPublic(false);
        fetchCollections();
      } else {
        const json = await res.json();
        addNotification(json.message || 'Failed to create collection', 'error');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublic = async (col) => {
    try {
      const res = await api.patch(`/api/collections/${col._id}`, { isPublic: !col.isPublic });
      if (res.ok) {
        setCollections((prev) =>
          prev.map((c) => (c._id === col._id ? { ...c, isPublic: !c.isPublic } : c))
        );
        addNotification(
          col.isPublic ? 'Collection is now private' : 'Collection is now public and shareable!',
          'success'
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCollection = async (id) => {
    if (!window.confirm('Are you sure you want to delete this collection? Bookmarks inside will NOT be deleted.')) return;

    try {
      const res = await api.delete(`/api/collections/${id}`);
      if (res.ok) {
        addNotification('Collection deleted', 'success');
        fetchCollections();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const copyShareLink = (col) => {
    const shareUrl = `${window.location.origin}/shared/${col.slug}`;
    navigator.clipboard.writeText(shareUrl);
    addNotification('Shared link copied to clipboard!', 'success');
  };

  const handleOpenManageBookmarks = (col) => {
    setActiveCollection(col);
    fetchAllBookmarks();
    
    // Set initial selected values based on col.bookmarks
    const initialSelected = {};
    if (col.bookmarks) {
      col.bookmarks.forEach((b) => {
        initialSelected[b._id] = true;
      });
    }
    setSelectedBookmarkIds(initialSelected);
    setManageOpen(true);
  };

  const handleToggleBookmarkSelection = (bId) => {
    setSelectedBookmarkIds((prev) => ({
      ...prev,
      [bId]: !prev[bId]
    }));
  };

  const handleSaveCollectionBookmarks = async (e) => {
    e.preventDefault();
    setSavingBookmarks(true);
    try {
      const bookmarkIds = Object.keys(selectedBookmarkIds).filter((key) => selectedBookmarkIds[key]);
      
      const res = await api.patch(`/api/collections/${activeCollection._id}`, {
        bookmarks: bookmarkIds
      });

      if (res.ok) {
        addNotification('Collection bookmarks updated!', 'success');
        setManageOpen(false);
        fetchCollections();
      } else {
        const json = await res.json();
        addNotification(json.message || 'Failed to update bookmarks', 'error');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingBookmarks(false);
    }
  };

  const handleOpenCollaborators = (col) => {
    setActiveCollection(col);
    setCollabEmailOrUser('');
    setCollabOpen(true);
  };

  const handleAddCollaborator = async (e) => {
    e.preventDefault();
    if (!collabEmailOrUser.trim()) return;

    setCollabSubmitting(true);
    try {
      const res = await api.post(`/api/collections/${activeCollection._id}/collaborators`, {
        emailOrUsername: collabEmailOrUser.trim()
      });
      const json = await res.json();

      if (res.ok) {
        addNotification('Collaborator invited successfully!', 'success');
        setCollabEmailOrUser('');
        // Sync local collections list
        setCollections((prev) =>
          prev.map((c) => (c._id === activeCollection._id ? json.data : c))
        );
        setActiveCollection(json.data);
      } else {
        addNotification(json.message || 'Could not add collaborator', 'error');
      }
    } catch (err) {
      console.error(err);
      addNotification('Request failed', 'error');
    } finally {
      setCollabSubmitting(false);
    }
  };

  const handleRemoveCollaborator = async (collaboratorId) => {
    if (!window.confirm('Are you sure you want to remove this collaborator?')) return;

    try {
      const res = await api.delete(`/api/collections/${activeCollection._id}/collaborators/${collaboratorId}`);
      const json = await res.json();

      if (res.ok) {
        addNotification('Collaborator removed successfully', 'success');
        setCollections((prev) =>
          prev.map((c) => (c._id === activeCollection._id ? json.data : c))
        );
        setActiveCollection(json.data);
      } else {
        addNotification(json.message || 'Could not remove collaborator', 'error');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <MainLayout>
      <div className="page-container">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-extrabold">My Folders & Collections</h2>
            <p className="text-muted-foreground text-sm">Organize your saved resources into public/private folders.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="flex gap-2">
            <FolderPlus size={16} />
            New Folder
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center p-16">
            <Spinner size="large" />
          </div>
        ) : collections.length === 0 ? (
          <div className="glass-panel p-16 text-center text-muted-foreground">
            No folders created yet. Click "New Folder" to get started!
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {collections.map((col) => {
              const isOwner = col.userId && user && (col.userId._id === user.id || col.userId === user.id);
              
              return (
                <div key={col._id} className="glass-panel p-6 flex flex-col gap-4">
                  <div className="flex justify-between items-center flex-wrap gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded bg-primary/10 text-primary">
                        <Folder size={24} />
                      </div>
                      <div>
                        <h3 className="text-[1.0625rem] font-bold flex items-center gap-2 flex-wrap">
                          {col.name}
                          {col.isPublic ? (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-success/10 text-success py-0.5 px-1.5 rounded">
                              <Globe size={10} /> Public
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-muted text-muted-foreground py-0.5 px-1.5 rounded">
                              <Lock size={10} /> Private
                            </span>
                          )}
                          {!isOwner && (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-primary/15 text-primary py-0.5 px-1.5 rounded">
                              <Users size={10} /> Shared
                            </span>
                          )}
                        </h3>
                        <p className="text-[0.8125rem] text-muted-foreground mt-0.5">{col.description || 'No description added.'}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {col.bookmarks?.length || 0} bookmarks • Created by: <span className="font-semibold">{isOwner ? 'You' : (col.userId?.username || 'Collaborator')}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 items-center flex-wrap">
                      {col.isPublic && (
                        <Button variant="outline" size="small" onClick={() => copyShareLink(col)}>
                          <Copy size={14} />
                          Copy Link
                        </Button>
                      )}
                      
                      {isOwner && (
                        <>
                          <Button variant="secondary" size="small" onClick={() => handleTogglePublic(col)}>
                            {col.isPublic ? 'Make Private' : 'Make Public'}
                          </Button>
                          <Button variant="outline" size="small" onClick={() => handleOpenCollaborators(col)}>
                            <Users size={14} />
                            Collabs ({col.collaborators?.length || 0})
                          </Button>
                        </>
                      )}

                      <Button variant="outline" size="small" onClick={() => handleOpenManageBookmarks(col)}>
                        Add / Manage Bookmarks
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="small"
                        onClick={() => setExpandedId(expandedId === col._id ? null : col._id)}
                      >
                        {expandedId === col._id ? 'Hide Details' : 'View Bookmarks'}
                      </Button>

                      {isOwner && (
                        <button
                          onClick={() => handleDeleteCollection(col._id)}
                          className="bg-transparent border-none cursor-pointer text-destructive p-2 rounded-full hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded bookmarks list */}
                  {expandedId === col._id && (
                    <div style={{ borderTop: '1px solid hsl(var(--border))', paddingTop: '1rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', animation: 'fadeIn 0.2s' }}>
                      {(!col.bookmarks || col.bookmarks.length === 0) ? (
                        <div style={{ padding: '1.5rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: '0.8125rem' }}>
                          No bookmarks in this collection. Click "Add / Manage Bookmarks" to associate bookmarks.
                        </div>
                      ) : (
                        col.bookmarks.map((b) => (
                          <div key={b._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', borderRadius: '4px', border: '1px solid hsl(var(--border))', fontSize: '0.8125rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                              <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.title}</span>
                              <span style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>({b.url})</span>
                            </div>
                            <a href={b.url} target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center' }}>
                              <ExternalLink size={14} />
                            </a>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Create Modal */}
        <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create New Collection">
          <form onSubmit={handleCreateCollection} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Collection Name</label>
              <input
                type="text"
                placeholder="e.g. React Learning Assets"
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Description</label>
              <textarea
                rows={3}
                placeholder="Briefly describe what this folder holds..."
                style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none', resize: 'none' }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="cursor-pointer"
              />
              <label htmlFor="isPublic" className="text-sm font-medium cursor-pointer">
                Make this collection public (shareable)
              </label>
            </div>

            <Button type="submit" isLoading={submitting} style={{ marginTop: '0.5rem' }}>
              Create Collection
            </Button>
          </form>
        </Modal>

        {/* Manage Bookmarks Modal */}
        <Modal isOpen={manageOpen} onClose={() => setManageOpen(false)} title={`Manage Bookmarks in ${activeCollection?.name}`}>
          <form onSubmit={handleSaveCollectionBookmarks} className="flex flex-col gap-5">
            <p className="text-[0.8125rem] text-muted-foreground">
              Select which bookmarks from your library should be included in this collection folder.
            </p>

            <div className="max-h-[300px] overflow-y-auto border border-border rounded p-2">
              {allBookmarks.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground text-[0.8125rem]">
                  No bookmarks in your library. Add bookmarks first.
                </div>
              ) : (
                allBookmarks.map((b) => (
                  <label
                    key={b._id}
                    className="flex items-center gap-3 p-2 rounded-[4px] cursor-pointer text-[0.8125rem] hover:bg-secondary transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedBookmarkIds[b._id]}
                      onChange={() => handleToggleBookmarkSelection(b._id)}
                      className="cursor-pointer"
                    />
                    <div className="flex items-center gap-2 overflow-hidden">
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <span className="font-semibold overflow-hidden text-ellipsis whitespace-nowrap">{b.title}</span>
                    </div>
                  </label>
                ))
              )}
            </div>

            <Button type="submit" isLoading={savingBookmarks} style={{ marginTop: '0.5rem' }}>
              Save Collection Bookmarks
            </Button>
          </form>
        </Modal>

        {/* Manage Collaborators Modal */}
        <Modal isOpen={collabOpen} onClose={() => setCollabOpen(false)} title={`Collaborators for ${activeCollection?.name}`}>
          <div className="flex flex-col gap-5">
            <form onSubmit={handleAddCollaborator} className="flex gap-2 items-end">
              <div className="flex-1 flex flex-col gap-1.5">
                <label className="text-[0.8125rem] font-semibold text-muted-foreground">Invite by Username or Email</label>
                <input
                  type="text"
                  placeholder="e.g. janedoe or jane@example.com"
                  className="py-2 px-3 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                  value={collabEmailOrUser}
                  onChange={(e) => setCollabEmailOrUser(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" isLoading={collabSubmitting}>Invite</Button>
            </form>

            <div>
              <h4 className="text-sm font-bold mb-2">Current Collaborators</h4>
              {(!activeCollection?.collaborators || activeCollection.collaborators.length === 0) ? (
                <p className="text-xs text-muted-foreground">No collaborators invited yet.</p>
              ) : (
                <div className="flex flex-col gap-2 border border-border rounded p-2 max-h-[180px] overflow-y-auto">
                  {activeCollection.collaborators.map((c) => (
                    <div key={c._id} className="flex justify-between items-center text-[0.8125rem] py-1 px-2 border-b border-border/50">
                      <div>
                        <span className="font-semibold">{c.username}</span>{' '}
                        <span className="text-xs text-muted-foreground">({c.email})</span>
                      </div>
                      <button
                        onClick={() => handleRemoveCollaborator(c._id)}
                        className="bg-transparent border-none cursor-pointer text-destructive p-1 rounded-full hover:bg-destructive/10 transition-colors"
                        title="Remove collaborator"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Modal>

      </div>
    </MainLayout>
  );
};

export default Collections;
