import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SAMPLE_INBOX_MESSAGES } from "../data/sampleInboxMessages";
import { EASE_OUT_EXPO } from "../motion/variants";
import "../../styles/inboxPrototype.css";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
  { id: "starred", label: "Starred" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatMessageDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatShortDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

function SearchIcon() {
  return (
    <svg className="inbox-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function StarIcon({ filled }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill={filled ? "#facc15" : "none"}
      stroke={filled ? "#facc15" : "currentColor"}
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9Z" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Unpublished cosmic-themed inbox prototype for reviewing portfolio contact messages.
 * Gated behind `import.meta.env.DEV` until Cloudflare Access / auth is added.
 */
export default function PrivateInboxDashboard({ onExitPrototype }) {
  const shouldReduceMotion = useReducedMotion();
  const [messages, setMessages] = useState(() => SAMPLE_INBOX_MESSAGES);
  const [selectedId, setSelectedId] = useState(() => SAMPLE_INBOX_MESSAGES[0]?.id ?? null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [copiedEmailId, setCopiedEmailId] = useState(null);

  const counts = useMemo(() => {
    const unread = messages.filter((m) => !m.read).length;
    const starred = messages.filter((m) => m.starred).length;
    return {
      all: messages.length,
      unread,
      read: messages.length - unread,
      starred,
    };
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((msg) => {
      if (activeFilter === "unread" && msg.read) return false;
      if (activeFilter === "read" && !msg.read) return false;
      if (activeFilter === "starred" && !msg.starred) return false;
      if (!q) return true;
      return (
        msg.name.toLowerCase().includes(q) ||
        msg.email.toLowerCase().includes(q) ||
        msg.subject.toLowerCase().includes(q) ||
        msg.message.toLowerCase().includes(q) ||
        (msg.tag && msg.tag.toLowerCase().includes(q))
      );
    });
  }, [messages, activeFilter, searchQuery]);

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) ?? filteredMessages[0] ?? null,
    [messages, selectedId, filteredMessages],
  );

  useEffect(() => {
    if (!copiedEmailId) return undefined;
    const timer = setTimeout(() => setCopiedEmailId(null), 1800);
    return () => clearTimeout(timer);
  }, [copiedEmailId]);

  const handleSelectMessage = (id) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id && !msg.read ? { ...msg, read: true } : msg)),
    );
  };

  const handleToggleRead = (id) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, read: !msg.read } : msg)),
    );
  };

  const handleToggleStar = (id) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, starred: !msg.starred } : msg)),
    );
  };

  const handleMarkAllRead = () => {
    setMessages((prev) => prev.map((msg) => (msg.read ? msg : { ...msg, read: true })));
  };

  const handleDeleteMessage = (id) => {
    setMessages((prev) => {
      const next = prev.filter((msg) => msg.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
        setMobileDetailOpen(false);
      }
      return next;
    });
  };

  const handleResetSamples = () => {
    setMessages(SAMPLE_INBOX_MESSAGES);
    setSelectedId(SAMPLE_INBOX_MESSAGES[0]?.id ?? null);
    setSearchQuery("");
    setActiveFilter("all");
    setMobileDetailOpen(false);
  };

  const handleCopyEmail = async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.email);
      setCopiedEmailId(msg.id);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div className="inbox-shell">
      <div className="wrap inbox-container">
        <header className="inbox-topbar">
          <div className="inbox-brand-group">
            <div className="mark" aria-hidden="true">
              JR
            </div>
            <div className="inbox-title-wrap">
              <h1>Private Inbox</h1>
              <p className="inbox-subtitle">
                Sample prototype synced to the D1 contact_messages layout
              </p>
            </div>
          </div>

          <div className="inbox-top-actions">
            <span className="inbox-lock-pill" title="Excluded from production builds until authentication is added">
              <LockIcon />
              <span>Unpublished Prototype · Local Dev Only</span>
            </span>

            <span className="inbox-unread-pill" aria-live="polite">
              <span className="inbox-unread-dot" aria-hidden="true" />
              <span>{counts.unread} unread</span>
            </span>

            <button
              type="button"
              className="inbox-ghost-btn"
              onClick={handleMarkAllRead}
              disabled={counts.unread === 0}
            >
              Mark all read
            </button>

            <button
              type="button"
              className="inbox-ghost-btn"
              onClick={onExitPrototype}
            >
              ← Portfolio
            </button>
          </div>
        </header>

        <section className="inbox-toolbar" aria-label="Search and filter messages">
          <div className="inbox-search-box">
            <SearchIcon />
            <input
              type="search"
              className="inbox-search-input"
              aria-label="Search messages"
              placeholder="Search sender, email, subject, or message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="inbox-search-clear"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
              >
                ×
              </button>
            )}
          </div>

          <div className="inbox-filter-group" role="tablist" aria-label="Message status filter">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={activeFilter === filter.id}
                className={`inbox-filter-btn ${activeFilter === filter.id ? "is-active" : ""}`}
                onClick={() => setActiveFilter(filter.id)}
              >
                <span>{filter.label}</span>
                <span className="inbox-filter-count">{counts[filter.id]}</span>
              </button>
            ))}
          </div>
        </section>

        <div className={`inbox-workspace ${mobileDetailOpen && selectedMessage ? "has-mobile-detail" : ""}`}>
          {/* Message List Pane */}
          <section className="inbox-pane inbox-list-pane" aria-label="Message list">
            <div className="inbox-pane-header">
              <span>Messages</span>
              <span>{filteredMessages.length} shown</span>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="inbox-empty">
                <h3>No matching messages</h3>
                <p>
                  {messages.length === 0
                    ? "All sample messages were removed from the prototype view."
                    : "Try clearing your search query or switching filters."}
                </p>
                {messages.length === 0 ? (
                  <button type="button" className="inbox-ghost-btn" onClick={handleResetSamples}>
                    Restore sample messages
                  </button>
                ) : (
                  <button
                    type="button"
                    className="inbox-ghost-btn"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveFilter("all");
                    }}
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              <ul className="inbox-list">
                {filteredMessages.map((msg) => {
                  const isSelected = selectedMessage?.id === msg.id;
                  return (
                    <li key={msg.id}>
                      <button
                        type="button"
                        className={`inbox-row ${!msg.read ? "is-unread" : "is-read"} ${isSelected ? "is-selected" : ""}`}
                        onClick={() => handleSelectMessage(msg.id)}
                        aria-current={isSelected ? "true" : undefined}
                      >
                        <div className="inbox-row-top">
                          <div className="inbox-sender-meta">
                            <span
                              className={`inbox-status-indicator ${!msg.read ? "is-unread" : "is-read"}`}
                              aria-label={!msg.read ? "Unread message" : "Read message"}
                            />
                            <span className="inbox-avatar" aria-hidden="true">
                              {getInitials(msg.name)}
                            </span>
                            <span className="inbox-sender-name">{msg.name}</span>
                          </div>
                          <span className="inbox-row-time">{formatShortDate(msg.submitted_at)}</span>
                        </div>

                        <div className="inbox-row-subject">{msg.subject}</div>
                        <p className="inbox-row-snippet">{msg.message}</p>

                        <div className="inbox-row-badges">
                          {msg.tag && <span className="inbox-tag">{msg.tag}</span>}
                          <span className="inbox-read-label">
                            {!msg.read ? "Unread" : "Read"}
                          </span>
                          {msg.starred && (
                            <span className="inbox-read-label" aria-label="Starred">
                              ★ Starred
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Message Details Pane */}
          <section className="inbox-pane inbox-detail-pane" aria-label="Message details">
            <div className="inbox-pane-header">
              <span>Message Details</span>
              {selectedMessage && <span>Record #{selectedMessage.id}</span>}
            </div>

            {!selectedMessage ? (
              <div className="inbox-empty">
                <h3>Select a message</h3>
                <p>Choose an inquiry from the list to inspect its full content and sender details.</p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedMessage.id}
                  className="inbox-detail-body"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                >
                  <button
                    type="button"
                    className="inbox-mobile-back"
                    onClick={() => setMobileDetailOpen(false)}
                  >
                    ← Back to messages
                  </button>

                  <div className="inbox-detail-head">
                    <div>
                      <h2 className="inbox-detail-subject">{selectedMessage.subject}</h2>
                      <div className="inbox-detail-sender">
                        <span className="inbox-avatar" aria-hidden="true">
                          {getInitials(selectedMessage.name)}
                        </span>
                        <div className="inbox-detail-sender-text">
                          <strong>{selectedMessage.name}</strong>
                          <span className="inbox-detail-email">{selectedMessage.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="inbox-detail-meta">
                      <span
                        className={`inbox-status-badge ${!selectedMessage.read ? "is-unread" : "is-read"}`}
                      >
                        <span
                          className={`inbox-status-indicator ${!selectedMessage.read ? "is-unread" : "is-read"}`}
                          aria-hidden="true"
                        />
                        {!selectedMessage.read ? "Unread" : "Read"}
                      </span>
                      <time dateTime={selectedMessage.submitted_at}>
                        {formatMessageDate(selectedMessage.submitted_at)}
                      </time>
                    </div>
                  </div>

                  <div className="inbox-detail-actions">
                    <a
                      className="inbox-primary-btn"
                      href={`mailto:${encodeURIComponent(selectedMessage.email)}?subject=${encodeURIComponent(`Re: ${selectedMessage.subject}`)}`}
                    >
                      Reply via Email
                    </a>

                    <button
                      type="button"
                      className="inbox-ghost-btn"
                      onClick={() => handleToggleRead(selectedMessage.id)}
                    >
                      {selectedMessage.read ? "Mark as Unread" : "Mark as Read"}
                    </button>

                    <button
                      type="button"
                      className="inbox-ghost-btn"
                      onClick={() => handleToggleStar(selectedMessage.id)}
                    >
                      <StarIcon filled={selectedMessage.starred} />
                      <span>{selectedMessage.starred ? "Starred" : "Star"}</span>
                    </button>

                    <button
                      type="button"
                      className="inbox-ghost-btn"
                      onClick={() => handleCopyEmail(selectedMessage)}
                    >
                      {copiedEmailId === selectedMessage.id ? "Copied Email ✓" : "Copy Email"}
                    </button>

                    <button
                      type="button"
                      className="inbox-ghost-btn"
                      onClick={() => handleDeleteMessage(selectedMessage.id)}
                    >
                      Archive
                    </button>
                  </div>

                  <article className="inbox-message-card">{selectedMessage.message}</article>

                  <div className="inbox-d1-meta-bar">
                    <span>Table schema: contact_messages (prototype sample)</span>
                    <span>Access guard: Unpublished until Cloudflare Access / auth is configured</span>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
