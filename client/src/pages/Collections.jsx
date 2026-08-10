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
        
        {/* Header section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>My Folders & Collections</h2>
            <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>Organize your saved resources into public/private folders.</p>
          </div>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={18} />
            Create Collection
          </Button>
        </div>

        {/* Collections List */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
            <Spinner />
          </div>
        ) : collections.length === 0 ? (
          <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
            You haven't created or been added to any collections yet. Click "Create Collection" to start organizing.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {collections.map((col) => {
              const ownerId = col.userId?._id || col.userId;
              const isOwner = user && ownerId && (ownerId.toString() === user.id.toString());
              
              return (
                <div key={col._id} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                      <div style={{ padding: '0.75rem', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' }}>
                        {expandedId === col._id ? <FolderOpen size={24} /> : <Folder size={24} />}
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          {col.name}
                          {col.isPublic ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '10px', backgroundColor: 'hsl(var(--success) / 0.1)', color: 'hsl(var(--success))', padding: '0.125rem 0.375rem', borderRadius: '4px' }}>
                              <Globe size={10} /> Public
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '10px', backgroundColor: 'hsl(var(--muted))', color: 'hsl(var(--muted-foreground))', padding: '0.125rem 0.375rem', borderRadius: '4px' }}>
                              <Lock size={10} /> Private
                            </span>
                          )}
                          {!isOwner && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '10px', backgroundColor: 'hsl(var(--primary) / 0.15)', color: 'hsl(var(--primary))', padding: '0.125rem 0.375rem', borderRadius: '4px' }}>
                              <Users size={10} /> Shared Access
                            </span>
                          )}
                        </h3>
                        <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.125rem' }}>{col.description || 'No description added.'}</p>
                        <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.25rem' }}>
                          {col.bookmarks?.length || 0} bookmarks • Created by: <span style={{ fontWeight: 600 }}>{isOwner ? 'You' : (col.userId?.username || 'Collaborator')}</span>
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      {col.isPublic && (
                        <Button variant="outline" size="small" onClick={() => copyShareLink(col)} style={{ display: 'flex', gap: '0.25rem' }}>
                          <Copy size={14} />
                          Copy Link
                        </Button>
                      )}
                      
                      {isOwner && (
                        <>
                          <Button variant="secondary" size="small" onClick={() => handleTogglePublic(col)}>
                            {col.isPublic ? 'Make Private' : 'Make Public'}
                          </Button>
                          <Button variant="outline" size="small" onClick={() => handleOpenCollaborators(col)} style={{ display: 'flex', gap: '0.25rem' }}>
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
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--destructive))', padding: '0.5rem', borderRadius: '50%' }}
                          onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--destructive) / 0.08)'}
                          onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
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

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              <label htmlFor="isPublic" style={{ fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }}>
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
          <form onSubmit={handleSaveCollectionBookmarks} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--muted-foreground))' }}>
              Select which bookmarks from your library should be included in this collection folder.
            </p>

            <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', padding: '0.5rem' }}>
              {allBookmarks.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))', fontSize: '0.8125rem' }}>
                  No bookmarks in your library. Add bookmarks first.
                </div>
              ) : (
                allBookmarks.map((b) => (
                  <label
                    key={b._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.5rem',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.8125rem'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <input
                      type="checkbox"
                      checked={!!selectedBookmarkIds[b._id]}
                      onChange={() => handleToggleBookmarkSelection(b._id)}
                      style={{ cursor: 'pointer' }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                      <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                      <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.title}</span>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <form onSubmit={handleAddCollaborator} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'hsl(var(--muted-foreground))' }}>Invite by Username or Email</label>
                <input
                  type="text"
                  placeholder="e.g. janedoe or jane@example.com"
                  style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'transparent', color: 'hsl(var(--foreground))', fontSize: '0.875rem', outline: 'none' }}
                  value={collabEmailOrUser}
                  onChange={(e) => setCollabEmailOrUser(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" isLoading={collabSubmitting}>Invite</Button>
            </form>

            <div>
              <h4 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '0.5rem' }}>Current Collaborators</h4>
              {(!activeCollection?.collaborators || activeCollection.collaborators.length === 0) ? (
                <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))' }}>No collaborators invited yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', padding: '0.5rem', maxHeight: '180px', overflowY: 'auto' }}>
                  {activeCollection.collaborators.map((c) => (
                    <div key={c._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem', padding: '0.25rem 0.5rem', borderBottom: '1px solid hsl(var(--border) / 0.5)' }}>
                      <div>
                        <span style={{ fontWeight: 600 }}>{c.username}</span>{' '}
                        <span style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))' }}>({c.email})</span>
                      </div>
                      <button
                        onClick={() => handleRemoveCollaborator(c._id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--destructive))', padding: '0.25rem', borderRadius: '50%' }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--destructive) / 0.08)'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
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
