import { useCallback, useEffect, useRef, useState } from 'react';
import {
  appendCachedChatMessage,
  fetchChatMessages,
  getCachedChatMessages,
  resolveChatSender,
  sendChatMessage,
} from '../services/chatService';
import { supabase } from '../services/supabaseClient';
import '../styles/pages/MessagesPage.css';

function InlineChatBox({
  ideaId,
  channelType,
  orgId = null,
  currentUserId,
  currentRole,
  title,
  subtitle,
  readOnly = false,
  readOnlyMessage = 'View Only — Only the Team Lead and Mentor can send messages in this channel.',
}) {
  const [messages, setMessages] = useState(
    () => getCachedChatMessages({ ideaId, channelType, orgId }) || []
  );
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(
    () => !getCachedChatMessages({ ideaId, channelType, orgId })
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  const load = useCallback(async () => {
    if (!ideaId || !channelType) return;
    const cached = getCachedChatMessages({ ideaId, channelType, orgId });
    if (cached) {
      setMessages(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const list = await fetchChatMessages({ ideaId, channelType, orgId });
      setMessages(list);
    } catch (err) {
      setError(err.message || 'Could not load chat messages.');
    } finally {
      setLoading(false);
    }
  }, [ideaId, channelType, orgId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!ideaId || !channelType) return undefined;
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel(`inline-chat-${ideaId}-${channelType}-${orgId || 'none'}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        async (payload) => {
          const msg = payload.new;
          if (
            msg.idea_id === ideaId &&
            msg.channel_type === channelType &&
            (orgId ? msg.org_id === orgId : !msg.org_id)
          ) {
            const sender = await resolveChatSender(msg.sender_user_id);
            const enriched = { ...msg, sender };
            appendCachedChatMessage({ ideaId, channelType, orgId }, enriched);
            setMessages((prev) =>
              prev.some((m) => m.id === enriched.id) ? prev : [...prev, enriched]
            );
          }
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', onFocus);
      supabase.removeChannel(channel);
    };
  }, [ideaId, channelType, orgId, load]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!draft.trim() || !currentUserId) return;
    setError('');
    setSending(true);
    try {
      const sent = await sendChatMessage({
        ideaId,
        channelType,
        orgId,
        senderUserId: currentUserId,
        senderRole: currentRole,
        message: draft,
      });
      setDraft('');
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
    } catch (err) {
      setError(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: '#ffffff',
      }}
    >
      <div className="chat-thread-header">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="chat-messages-scroll"
        style={{ minHeight: '220px', maxHeight: '340px' }}
      >
        {loading ? (
          <div className="chat-empty-state">
            <p>Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-empty-state">
            <p>No messages yet. Start the conversation below!</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.sender_user_id === currentUserId;
            const bubbleClass = readOnly
              ? (m.sender_role || '').toLowerCase() === 'student'
                ? 'is-readonly-right'
                : 'is-other'
              : isMe
                ? 'is-me'
                : 'is-other';
            return (
              <div key={m.id} className={`chat-bubble-row ${bubbleClass}`}>
                <div className="chat-bubble-meta">
                  <strong>{isMe ? 'You' : m.sender?.name || 'User'}</strong>
                  <span className="chat-role-tag">{m.sender_role}</span>
                  <span>
                    {new Date(m.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div className="chat-bubble">{m.message}</div>
              </div>
            );
          })
        )}
      </div>

      {error && (
        <div
          className="sideas-alert sideas-alert--error"
          style={{ margin: '0.5rem 1rem' }}
        >
          {error}
        </div>
      )}

      {readOnly ? (
        <div
          className="sideas-readonly-banner"
          style={{ margin: '0.75rem 1rem' }}
        >
          {readOnlyMessage}
        </div>
      ) : (
        <form className="chat-composer" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Type a message..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            className="sideas-primary-btn"
            disabled={sending || !draft.trim()}
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      )}
    </div>
  );
}

export default InlineChatBox;
