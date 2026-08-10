import React, { useState, useEffect, useRef } from 'react';
import MainLayout from '../components/layout/MainLayout';
import LogoAvatar from '../components/common/LogoAvatar';
import useDebounce from '../hooks/useDebounce';
import { api } from '../services/api';
import Spinner from '../components/common/Spinner';
import Button from '../components/common/Button';
import {
  Search as SearchIcon,
  ExternalLink,
  Star,
  Sparkles,
  Send,
  Bot
} from 'lucide-react';

const Search = () => {
  const [searchMode, setSearchMode] = useState('standard'); // 'standard' or 'ai'
  
  // Standard Search states
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [isFavorite, setIsFavorite] = useState('');
  const [isRead, setIsRead] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // AI Chat states
  const [chatPrompt, setChatPrompt] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I am your AI Chat Assistant. You can ask me questions about your saved bookmarks, ask for summaries of specific categories, or get recommendations based on what you have saved! How can I help you today?'
    }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Debounce query
  const debouncedQuery = useDebounce(query, 300);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/api/categories');
      if (res.ok) {
        const json = await res.json();
        setCategories(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const executeSearch = async () => {
    if (searchMode !== 'standard') return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: debouncedQuery,
        sortBy
      });
      if (category) params.append('category', category);
      if (isFavorite) params.append('isFavorite', isFavorite);
      if (isRead) params.append('isRead', isRead);

      const res = await api.get(`/api/search?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setResults(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    executeSearch();
  }, [debouncedQuery, category, isFavorite, isRead, sortBy, searchMode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    executeSearch();
  };

  const handleOpenBookmark = async (b) => {
    window.open(b.url, '_blank');
    try {
      await api.patch(`/api/bookmarks/${b._id}`, {
        visitCount: (b.visitCount || 0) + 1,
        lastVisitedAt: new Date()
      });
    } catch (e) {
      console.error(e);
    }
  };

  // AI Chat Submit Handler
  const handleSendChatMessage = async (e, textOverride = '') => {
    if (e) e.preventDefault();
    const activeText = textOverride || chatPrompt;
    if (!activeText.trim() || chatLoading) return;

    const userMessage = { role: 'user', content: activeText.trim() };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatPrompt('');
    setChatLoading(true);

    // Scroll to bottom
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const res = await api.post('/api/search/ai-chat', { prompt: activeText.trim() });
      const json = await res.json();
      if (res.ok) {
        setChatMessages((prev) => [...prev, { role: 'assistant', content: json.data }]);
      } else {
        setChatMessages((prev) => [...prev, { role: 'assistant', content: json.message || 'Sorry, I failed to query the AI assistant. Make sure your Gemini API key is configured.' }]);
      }
    } catch (err) {
      console.error(err);
      setChatMessages((prev) => [...prev, { role: 'assistant', content: 'Could not connect to the server.' }]);
    } finally {
      setChatLoading(false);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  const suggestionPills = [
    'What tools do I have saved?',
    'Summarize my AI resources',
    'Which of my bookmarks are offline?',
    'Show me free developer tools'
  ];

  // Helper to parse markdown links: [label](url) -> JSX anchors
  const renderMessageContent = (text) => {
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }
      parts.push(
        <a
          key={match.index}
          href={match[2]}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'hsl(var(--primary))', fontWeight: 600, textDecoration: 'underline', margin: '0 2px' }}
        >
          {match[1]}
        </a>
      );
      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <MainLayout>
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* Toggle Mode Headers */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid hsl(var(--border))', paddingBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Search Directory</h2>
            <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>Query your saved bookmarks by index properties or converse with the AI.</p>
          </div>
          
          <div style={{ display: 'flex', gap: '0.25rem', backgroundColor: 'hsl(var(--secondary))', padding: '0.25rem', borderRadius: 'var(--radius)' }}>
            <button
              onClick={() => setSearchMode('standard')}
              style={{
                padding: '0.375rem 1rem',
                border: 'none',
                borderRadius: 'calc(var(--radius) - 2px)',
                cursor: 'pointer',
                fontSize: '0.8125rem',
                fontWeight: 600,
                backgroundColor: searchMode === 'standard' ? 'hsl(var(--card))' : 'transparent',
                color: searchMode === 'standard' ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                boxShadow: searchMode === 'standard' ? 'var(--shadow-sm)' : 'none'
              }}
            >
              Standard Index
            </button>
            <button
              onClick={() => setSearchMode('ai')}
              style={{
                padding: '0.375rem 1rem',
                border: 'none',
                borderRadius: 'calc(var(--radius) - 2px)',
                cursor: 'pointer',
                fontSize: '0.8125rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                backgroundColor: searchMode === 'ai' ? 'hsl(var(--card))' : 'transparent',
                color: searchMode === 'ai' ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                boxShadow: searchMode === 'ai' ? 'var(--shadow-sm)' : 'none'
              }}
            >
              <Sparkles size={14} style={{ color: 'hsl(var(--primary))' }} />
              AI Chat Assistant
            </button>
          </div>
        </div>

        {searchMode === 'standard' ? (
          <>
            {/* Standard Search Controls */}
            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.75rem' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="Search matching title, URL description, tags or notes..."
                    style={{
                      width: '100%',
                      padding: '0.625rem 1rem 0.625rem 2.25rem',
                      borderRadius: 'var(--radius)',
                      border: '1px solid hsl(var(--border))',
                      backgroundColor: 'transparent',
                      color: 'hsl(var(--foreground))',
                      fontSize: '0.875rem',
                      outline: 'none'
                    }}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <SearchIcon size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'hsl(var(--muted-foreground))' }} />
                </div>
                <Button type="submit">Search</Button>
              </form>

              {/* Quick Filters */}
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <select
                  style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                </select>

                <select
                  style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
                  value={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.value)}
                >
                  <option value="">All Stars</option>
                  <option value="true">Starred Only</option>
                  <option value="false">Unstarred Only</option>
                </select>

                <select
                  style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none' }}
                  value={isRead}
                  onChange={(e) => setIsRead(e.target.value)}
                >
                  <option value="">All Progress</option>
                  <option value="true">Read</option>
                  <option value="false">Unread</option>
                </select>

                <select
                  style={{ padding: '0.375rem 0.75rem', borderRadius: 'var(--radius)', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--foreground))', fontSize: '0.8125rem', outline: 'none', marginLeft: 'auto' }}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="alphabetical">Alphabetical</option>
                  <option value="most-visited">Most Visited</option>
                </select>
              </div>
            </div>

            {/* Results Grid */}
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
                <Spinner />
              </div>
            ) : results.length === 0 ? (
              <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'hsl(var(--muted-foreground))' }}>
                No matching resources found in your bookmarks.
              </div>
            ) : (
              <div className="grid-cards">
                {results.map((b) => (
                  <div key={b._id} className="glass-panel hover-card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
                          <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{b.title}</h4>
                        </div>
                        {b.isFavorite && <Star size={16} fill="hsl(38 92% 50%)" color="hsl(38 92% 50%)" />}
                      </div>

                      <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', wordBreak: 'break-all', marginBottom: '0.5rem' }}>{b.url}</p>
                      
                      {b.summary && (
                        <p style={{ fontSize: '0.8125rem', color: 'hsl(var(--primary))', fontWeight: 500, fontStyle: 'italic', marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          ✨ AI Summary: {b.summary}
                        </p>
                      )}

                      <p style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: '2.4em' }}>
                        {b.description || 'No description.'}
                      </p>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid hsl(var(--border))', paddingTop: '0.75rem', marginTop: 'auto' }}>
                      <span style={{ fontSize: '10px', backgroundColor: 'hsl(var(--secondary))', padding: '0.125rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
                        {b.category?.name || 'Other'}
                      </span>
                      <button onClick={() => handleOpenBookmark(b)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'hsl(var(--primary))', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                        Open Link
                        <ExternalLink size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          /* AI Q&A Chat Mode */
          <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '480px' }}>
            
            {/* Chat Messages */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              height: '380px',
              overflowY: 'auto',
              padding: '1rem',
              borderRadius: 'var(--radius)',
              backgroundColor: 'hsl(var(--card) / 0.15)',
              border: '1px solid hsl(var(--border))'
            }}>
              {chatMessages.map((msg, idx) => {
                const isAssistant = msg.role === 'assistant';
                return (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      alignSelf: isAssistant ? 'flex-start' : 'flex-end',
                      maxWidth: '85%',
                      alignItems: 'flex-start'
                    }}
                  >
                    {isAssistant && (
                      <div style={{ padding: '0.375rem', borderRadius: '50%', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))', flexShrink: 0 }}>
                        <Bot size={14} />
                      </div>
                    )}
                    <div
                      style={{
                        padding: '0.75rem 1rem',
                        borderRadius: isAssistant ? '0 12px 12px 12px' : '12px 0 12px 12px',
                        backgroundColor: isAssistant ? 'hsl(var(--secondary) / 0.4)' : 'hsl(var(--primary))',
                        color: isAssistant ? 'hsl(var(--foreground))' : 'white',
                        fontSize: '0.875rem',
                        lineHeight: '1.5',
                        border: isAssistant ? '1px solid hsl(var(--border))' : 'none',
                        wordBreak: 'break-word',
                        whiteSpace: 'pre-wrap'
                      }}
                    >
                      {isAssistant ? renderMessageContent(msg.content) : msg.content}
                    </div>
                  </div>
                );
              })}
              {chatLoading && (
                <div style={{ display: 'flex', gap: '0.5rem', alignSelf: 'flex-start', alignItems: 'center' }}>
                  <div style={{ padding: '0.375rem', borderRadius: '50%', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' }}>
                    <Bot size={14} />
                  </div>
                  <div style={{ display: 'flex', gap: '0.25rem', padding: '0.5rem 0.75rem', borderRadius: '0 12px 12px 12px', backgroundColor: 'hsl(var(--secondary) / 0.4)', border: '1px solid hsl(var(--border))' }}>
                    <span style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))' }}>Gemini is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Suggestion Pills */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', color: 'hsl(var(--muted-foreground))', fontWeight: 600 }}>Suggested Questions:</span>
              {suggestionPills.map((pill, idx) => (
                <button
                  key={idx}
                  onClick={(e) => handleSendChatMessage(e, pill)}
                  disabled={chatLoading}
                  style={{
                    padding: '0.25rem 0.75rem',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '50px',
                    fontSize: '0.75rem',
                    backgroundColor: 'hsl(var(--secondary) / 0.3)',
                    color: 'hsl(var(--foreground))',
                    cursor: 'pointer',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary))'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'hsl(var(--secondary) / 0.3)'}
                >
                  {pill}
                </button>
              ))}
            </div>

            {/* Chat Input form */}
            <form onSubmit={handleSendChatMessage} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <input
                type="text"
                placeholder="Ask about your bookmarks (e.g. Find design libraries, list starred items)..."
                style={{
                  flex: 1,
                  padding: '0.625rem 1rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid hsl(var(--border))',
                  backgroundColor: 'transparent',
                  color: 'hsl(var(--foreground))',
                  fontSize: '0.875rem',
                  outline: 'none'
                }}
                value={chatPrompt}
                onChange={(e) => setChatPrompt(e.target.value)}
                disabled={chatLoading}
              />
              <Button type="submit" isLoading={chatLoading} style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
                <Send size={14} />
                Ask AI
              </Button>
            </form>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default Search;
