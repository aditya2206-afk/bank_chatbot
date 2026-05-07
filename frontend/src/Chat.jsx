import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import MarkdownRenderer from './MarkdownRenderer';

const API_URL = 'http://localhost:5000';

// Icons as components
const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
  </svg>
);

const MoonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
  </svg>
);

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

const MenuIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
  </svg>
);

const SparkleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);

const SUGGESTIONS = [
  { title: "Check Home Loan Rates", desc: "View current interest rates for home loans" },
  { title: "Open Savings Account", desc: "Learn about our savings account options" },
  { title: "Find Nearest ATM", desc: "Locate ATMs in your vicinity" },
  { title: "Credit Card Offers", desc: "Explore our latest credit card rewards" },
];

const formatTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// ─── Welcome Screen ───
const WelcomeScreen = ({ onSuggestionClick }) => (
  <div className="welcome-screen">
    <div className="welcome-icon">
      <SparkleIcon />
    </div>
    <h1 className="welcome-title">Welcome to Banda Bank</h1>
    <p className="welcome-subtitle">
      I'm your AI Banking Assistant. Ask me about loans, accounts, credit cards, or any banking services.
    </p>
    <div className="suggestion-grid">
      {SUGGESTIONS.map((s, i) => (
        <button key={i} className="suggestion-card" onClick={() => onSuggestionClick(s.title)}>
          <div className="suggestion-card-title">{s.title}</div>
          <div className="suggestion-card-desc">{s.desc}</div>
        </button>
      ))}
    </div>
  </div>
);

// ─── Typing Indicator ───
const TypingIndicator = () => (
  <div className="typing-row">
    <div className="message-avatar bot-avatar">B</div>
    <div className="typing-bubble">
      <div className="typing-dot" />
      <div className="typing-dot" />
      <div className="typing-dot" />
    </div>
  </div>
);

// ─── Single Message ───
const MessageRow = ({ msg }) => {
  const [copied, setCopied] = useState(false);
  const isBot = msg.role === 'bot';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <div className={`message-row ${msg.role}`}>
      {isBot && <div className="message-avatar bot-avatar">B</div>}
      <div className="message-content">
        <div className={`message-bubble ${msg.role}`}>
          {isBot ? <MarkdownRenderer content={msg.text} /> : msg.text}
        </div>
        <div className="message-meta">
          <span className="message-time">{msg.time}</span>
          {isBot && (
            <button className={`copy-btn ${copied ? 'copied' : ''}`} onClick={handleCopy} title="Copy message" aria-label="Copy message">
              {copied ? <CheckIcon /> : <CopyIcon />}
            </button>
          )}
        </div>
      </div>
      {!isBot && <div className="message-avatar user-avatar">U</div>}
    </div>
  );
};

// ─── Main Chat Component ───
const Chat = ({ theme, toggleTheme }) => {
  const [conversations, setConversations] = useState([{ id: 1, title: 'New Chat', messages: [] }]);
  const [activeConvId, setActiveConvId] = useState(1);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const nextConvId = useRef(2);

  const activeConv = conversations.find(c => c.id === activeConvId);
  const messages = activeConv?.messages || [];

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 150) + 'px';
    }
  }, [inputValue]);

  const updateConversation = useCallback((convId, updater) => {
    setConversations(prev => prev.map(c => c.id === convId ? updater(c) : c));
  }, []);

  const handleNewChat = () => {
    const id = nextConvId.current++;
    setConversations(prev => [...prev, { id, title: 'New Chat', messages: [] }]);
    setActiveConvId(id);
    setError(null);
    setSidebarOpen(false);
  };

  const handleSend = async (text = inputValue) => {
    if (!text.trim() || isLoading) return;

    setError(null);
    const userMsg = { role: 'user', text: text.trim(), time: formatTime() };

    // Update title from first user message
    updateConversation(activeConvId, c => ({
      ...c,
      title: c.messages.length === 0 ? text.trim().slice(0, 40) : c.title,
      messages: [...c.messages, userMsg],
    }));

    setInputValue('');
    setIsLoading(true);

    // Build history for the API
    const currentMessages = activeConv?.messages || [];
    const history = currentMessages.map(m => ({ role: m.role === 'bot' ? 'model' : 'user', text: m.text }));

    try {
      const res = await axios.post(`${API_URL}/api/chat`, {
        message: text.trim(),
        history,
      });

      const botMsg = { role: 'bot', text: res.data.reply, time: formatTime() };
      updateConversation(activeConvId, c => ({ ...c, messages: [...c.messages, botMsg] }));
    } catch (err) {
      const errorText = err.response?.data?.error || 'Failed to connect to the server. Please make sure the backend is running.';
      setError(errorText);
    } finally {
      setIsLoading(false);
      textareaRef.current?.focus();
    }
  };

  const handleRetry = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      // Remove the last error state and retry
      setError(null);
      handleSend(lastUserMsg.text);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="app-layout">
      {/* Sidebar Overlay (mobile) */}
      <div className={`sidebar-overlay ${sidebarOpen ? 'visible' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-icon">B</div>
            <span className="brand-name">Banda Bank</span>
          </div>
          <button className="new-chat-btn" onClick={handleNewChat} aria-label="New Chat">
            <PlusIcon />
            New Chat
          </button>
        </div>

        <div className="conversation-list">
          {conversations.slice().reverse().map(conv => (
            <div
              key={conv.id}
              className={`conversation-item ${conv.id === activeConvId ? 'active' : ''}`}
              onClick={() => { setActiveConvId(conv.id); setError(null); setSidebarOpen(false); }}
              title={conv.title}
            >
              {conv.title}
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="chat-main">
        {/* Mobile Header */}
        <div className="mobile-header">
          <button className="hamburger-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <MenuIcon />
          </button>
          <span className="brand-name">Banda Bank</span>
        </div>

        {/* Messages or Welcome */}
        {messages.length === 0 && !isLoading ? (
          <WelcomeScreen onSuggestionClick={handleSend} />
        ) : (
          <div className="messages-container">
            <div className="messages-list">
              {messages.map((msg, idx) => (
                <MessageRow key={idx} msg={msg} />
              ))}

              {isLoading && <TypingIndicator />}

              {error && (
                <div className="error-row">
                  <div className="error-bubble">
                    ⚠ {error}
                    <button onClick={handleRetry}>Retry</button>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="input-area">
          <div className="input-wrapper">
            <textarea
              ref={textareaRef}
              placeholder="Ask about banking services..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              rows={1}
              aria-label="Message input"
            />
            <button
              className="send-btn"
              onClick={() => handleSend()}
              disabled={isLoading || !inputValue.trim()}
              aria-label="Send message"
            >
              <SendIcon />
            </button>
          </div>
          <div className="input-hint">
            Banda Bank Assistant may provide approximate rates. Verify with official branch representatives.
          </div>
        </div>
      </main>
    </div>
  );
};

export default Chat;
