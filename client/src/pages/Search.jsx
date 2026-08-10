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
      <div className="page-container flex flex-col gap-6">
        
        {/* Toggle Mode Headers */}
        <div className="flex justify-between items-center flex-wrap gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-2xl font-extrabold">Search Directory</h2>
            <p className="text-muted-foreground text-sm">Query your saved bookmarks by index properties or converse with the AI.</p>
          </div>
          
          <div className="flex gap-1 bg-secondary p-1 rounded">
            <button
              onClick={() => setSearchMode('standard')}
              className={`py-1.5 px-4 border-none rounded-[calc(var(--radius)-2px)] cursor-pointer text-[0.8125rem] font-semibold transition-all ${
                searchMode === 'standard' ? 'bg-card text-foreground shadow-sm' : 'bg-transparent text-muted-foreground'
              }`}
            >
              Standard Index
            </button>
            <button
              onClick={() => setSearchMode('ai')}
              className={`py-1.5 px-4 border-none rounded-[calc(var(--radius)-2px)] cursor-pointer text-[0.8125rem] font-semibold flex items-center gap-1 transition-all ${
                searchMode === 'ai' ? 'bg-card text-foreground shadow-sm' : 'bg-transparent text-muted-foreground'
              }`}
            >
              <Sparkles size={14} className="text-primary" />
              AI Chat Assistant
            </button>
          </div>
        </div>

        {searchMode === 'standard' ? (
          <>
            {/* Standard Search Controls */}
            <div className="glass-panel p-6 flex flex-col gap-4">
              <form onSubmit={handleSubmit} className="flex gap-3">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    placeholder="Search matching title, URL description, tags or notes..."
                    className="w-full py-2.5 pl-9 pr-4 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  <SearchIcon size={16} className="absolute left-2.5 top-[13px] text-muted-foreground" />
                </div>
                <Button type="submit">Search</Button>
              </form>

              {/* Quick Filters */}
              <div className="flex gap-3 flex-wrap">
                <select
                  className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>{c.name}</option>
                  ))}
                </select>

                <select
                  className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
                  value={isFavorite}
                  onChange={(e) => setIsFavorite(e.target.value)}
                >
                  <option value="">All Stars</option>
                  <option value="true">Starred Only</option>
                  <option value="false">Unstarred Only</option>
                </select>

                <select
                  className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none focus:border-primary"
                  value={isRead}
                  onChange={(e) => setIsRead(e.target.value)}
                >
                  <option value="">All Progress</option>
                  <option value="true">Read</option>
                  <option value="false">Unread</option>
                </select>

                <select
                  className="py-1.5 px-3 rounded border border-border bg-card text-foreground text-[0.8125rem] outline-none sm:ml-auto focus:border-primary"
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
              <div className="flex justify-center p-16">
                <Spinner />
              </div>
            ) : results.length === 0 ? (
              <div className="glass-panel p-16 text-center text-muted-foreground">
                No matching resources found in your bookmarks.
              </div>
            ) : (
              <div className="grid-cards">
                {results.map((b) => (
                  <div key={b._id} className="glass-panel hover-card p-5 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <LogoAvatar logo={b.favicon} title={b.title} size={16} />
                          <h4 className="text-sm font-bold truncate">{b.title}</h4>
                        </div>
                        {b.isFavorite && <Star size={16} fill="hsl(38 92% 50%)" color="hsl(38 92% 50%)" />}
                      </div>

                      <p className="text-xs text-muted-foreground break-all mb-2">{b.url}</p>
                      
                      {b.summary && (
                        <p className="text-[0.8125rem] text-primary font-medium italic mb-2 line-clamp-2">
                          ✨ AI Summary: {b.summary}
                        </p>
                      )}

                      <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2.4em]">
                        {b.description || 'No description.'}
                      </p>
                    </div>

                    <div className="flex justify-between items-center border-t border-border pt-3 mt-auto">
                      <span className="text-[10px] bg-secondary py-0.5 px-2 rounded font-semibold">
                        {b.category?.name || 'Other'}
                      </span>
                      <button onClick={() => handleOpenBookmark(b)} className="bg-transparent border-none cursor-pointer text-primary flex items-center gap-1 text-xs font-semibold hover:underline">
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
          <div className="glass-panel p-6 flex flex-col gap-4 min-h-[480px]">
            
            {/* Chat Messages */}
            <div className="flex flex-col gap-4 h-[380px] overflow-y-auto p-4 rounded bg-card/15 border border-border">
              {chatMessages.map((msg, idx) => {
                const isAssistant = msg.role === 'assistant';
                return (
                  <div
                    key={idx}
                    className={`flex gap-2 max-w-[85%] items-start ${isAssistant ? 'self-start' : 'self-end'}`}
                  >
                    {isAssistant && (
                      <div className="p-1.5 rounded-full bg-primary/10 text-primary shrink-0">
                        <Bot size={14} />
                      </div>
                    )}
                    <div
                      className={`py-3 px-4 text-sm leading-relaxed break-words whitespace-pre-wrap ${
                        isAssistant
                          ? 'rounded-tr-xl rounded-br-xl rounded-bl-xl bg-secondary/40 text-foreground border border-border'
                          : 'rounded-tl-xl rounded-br-xl rounded-bl-xl bg-primary text-white'
                      }`}
                    >
                      {isAssistant ? renderMessageContent(msg.content) : msg.content}
                    </div>
                  </div>
                );
              })}
              {chatLoading && (
                <div className="flex gap-2 self-start items-center">
                  <div className="p-1.5 rounded-full bg-primary/10 text-primary">
                    <Bot size={14} />
                  </div>
                  <div className="flex gap-1 py-2 px-3 rounded-tr-xl rounded-br-xl rounded-bl-xl bg-secondary/40 border border-border">
                    <span className="text-xs text-muted-foreground">Gemini is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Suggestion Pills */}
            <div className="flex gap-2 flex-wrap items-center">
              <span className="text-xs text-muted-foreground font-semibold">Suggested Questions:</span>
              {suggestionPills.map((pill, idx) => (
                <button
                  key={idx}
                  onClick={(e) => handleSendChatMessage(e, pill)}
                  disabled={chatLoading}
                  className="py-1 px-3 border border-border rounded-full text-xs bg-secondary/30 text-foreground cursor-pointer outline-none transition-colors hover:bg-secondary disabled:opacity-50"
                >
                  {pill}
                </button>
              ))}
            </div>

            {/* Chat Input form */}
            <form onSubmit={handleSendChatMessage} className="flex gap-2 mt-2">
              <input
                type="text"
                placeholder="Ask about your bookmarks (e.g. Find design libraries, list starred items)..."
                className="flex-1 py-2.5 px-4 rounded border border-border bg-transparent text-foreground text-sm outline-none focus:border-primary"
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
