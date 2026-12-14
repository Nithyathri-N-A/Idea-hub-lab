import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  appendCachedChatMessage,
  fetchChatMessages,
  fetchChatRooms,
  getCachedChatMessages,
  getCachedChatRooms,
  resolveChatSender,
  sendChatMessage,
} from '../../services/chatService';
import { supabase } from '../../services/supabaseClient';
import '../../styles/pages/MessagesPage.css';
import '../../styles/pages/StudentIdeas.css';

function MessagesPage({
  role,
  userProfile,
  studentProfile,
  mentorProfile,
  orgProfile,
}) {
  const initialRooms =
    getCachedChatRooms({
      role,
      studentProfile,
      mentorProfile,
      orgProfile,
    }) || [];
  const [rooms, setRooms] = useState(initialRooms);
  const [activeIdeaId, setActiveIdeaId] = useState(
    initialRooms[0]?.ideaId || null
  );
  const [activeRoomKey, setActiveRoomKey] = useState(
    initialRooms[0]?.key || ''
  );
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');

  const [loadingRooms, setLoadingRooms] = useState(initialRooms.length === 0);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const scrollContainerRef = useRef(null);

  const loadRooms = useCallback(async (showLoader = false) => {
    if (showLoader) setLoadingRooms(true);
    setError('');
    try {
      const list = await fetchChatRooms({
        role,
        studentProfile,
        mentorProfile,
        orgProfile,
      });
      setRooms(list);
      if (list.length > 0) {
        setActiveIdeaId((prev) =>
          prev && list.some((r) => r.ideaId === prev) ? prev : list[0].ideaId
        );
        setActiveRoomKey((prev) =>
          prev && list.some((r) => r.key === prev) ? prev : list[0].key
        );
      } else {
        setActiveIdeaId(null);
        setActiveRoomKey('');
      }
    } catch (err) {
      setError(err.message || 'Could not load chat rooms.');
    } finally {
      if (showLoader) setLoadingRooms(false);
    }
  }, [role, studentProfile, mentorProfile, orgProfile]);

  useEffect(() => {
    const cached = getCachedChatRooms({
      role,
      studentProfile,
      mentorProfile,
      orgProfile,
    });
    if (cached) {
      setRooms(cached);
      setLoadingRooms(false);
    }
    loadRooms(!cached);
  }, [role, studentProfile, mentorProfile, orgProfile, loadRooms]);

  // Group rooms by ideaId so each idea/team appears once in the left sidebar
  const ideaGroups = useMemo(() => {
    const map = new Map();
    for (const room of rooms) {
      if (!map.has(room.ideaId)) {
        map.set(room.ideaId, {
          ideaId: room.ideaId,
          title: room.title,
          channels: [],
        });
      }
      map.get(room.ideaId).channels.push(room);
    }
    return Array.from(map.values());
  }, [rooms]);

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return ideaGroups;
    const q = search.trim().toLowerCase();
    return ideaGroups.filter((g) =>
      [g.title, ...g.channels.map((c) => `${c.subtitle} ${c.badge}`)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [ideaGroups, search]);

  const activeGroup = useMemo(
    () => ideaGroups.find((g) => g.ideaId === activeIdeaId) || null,
    [ideaGroups, activeIdeaId]
  );

  const activeRoom = useMemo(() => {
    if (!activeGroup) return null;
    return (
      activeGroup.channels.find((c) => c.key === activeRoomKey) ||
      activeGroup.channels[0] ||
      null
    );
  }, [activeGroup, activeRoomKey]);

  const loadMessages = useCallback(async (room) => {
    if (!room) {
      setMessages([]);
      return;
    }
    const cached = getCachedChatMessages({
      ideaId: room.ideaId,
      channelType: room.channelType,
      orgId: room.orgId,
    });
    if (cached) {
      setMessages(cached);
      setLoadingMsgs(false);
    } else {
      setLoadingMsgs(true);
    }
    try {
      const list = await fetchChatMessages({
        ideaId: room.ideaId,
        channelType: room.channelType,
        orgId: room.orgId,
      });
      setMessages(list);
    } catch (err) {
      setError(err.message || 'Could not load messages.');
    } finally {
      setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    loadMessages(activeRoom);
  }, [activeRoom, loadMessages]);

  // Real-time subscription + window focus delta sync
  useEffect(() => {
    if (!activeRoom) return undefined;

    const onFocus = () => loadMessages(activeRoom);
    window.addEventListener('focus', onFocus);

    const channel = supabase
      .channel(`chat-rt-${activeRoom.key}`)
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
            msg.idea_id === activeRoom.ideaId &&
            msg.channel_type === activeRoom.channelType &&
            (activeRoom.orgId ? msg.org_id === activeRoom.orgId : !msg.org_id)
          ) {
            const sender = await resolveChatSender(msg.sender_user_id);
            const enriched = { ...msg, sender };
            appendCachedChatMessage(
              {
                ideaId: activeRoom.ideaId,
                channelType: activeRoom.channelType,
                orgId: activeRoom.orgId,
              },
              enriched
            );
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
  }, [activeRoom, loadMessages]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop =
        scrollContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSelectIdeaGroup = (group) => {
    setActiveIdeaId(group.ideaId);
    if (!group.channels.some((c) => c.key === activeRoomKey)) {
      setActiveRoomKey(group.channels[0]?.key || '');
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!activeRoom || !draft.trim() || !userProfile?.id) return;
    setError('');
    setSending(true);
    try {
      const sent = await sendChatMessage({
        ideaId: activeRoom.ideaId,
        channelType: activeRoom.channelType,
        orgId: activeRoom.orgId,
        senderUserId: userProfile.id,
        senderRole: role,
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
    <main className="chat-page">
      {error && (
        <div className="sideas-alert sideas-alert--error">{error}</div>
      )}

      <div className="chat-shell">
        {/* Left Pane: One entry per Idea / Team */}
        <aside className="chat-rooms-pane">
          <div className="chat-rooms-header">
            <h2>Messages</h2>
            <input
              type="search"
              className="chat-search-input"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="chat-rooms-list">
            {loadingRooms ? (
              <div className="chat-empty-state">
                <p>Loading projects...</p>
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="chat-empty-state">
                <p>No active chats yet.</p>
              </div>
            ) : (
              filteredGroups.map((group) => (
                <button
                  key={group.ideaId}
                  type="button"
                  className={`chat-room-item ${
                    group.ideaId === activeIdeaId ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelectIdeaGroup(group)}
                >
                  <strong>{group.title}</strong>
                  <span className="chat-room-sub">
                    {group.channels.map((c) => c.badge).join(' • ')}
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Right Pane: Channel switcher + Thread */}
        <section className="chat-thread-pane">
          {!activeRoom ? (
            <div className="chat-empty-state">
              <h3>No Conversation Selected</h3>
              <p>
                {role === 'student' &&
                  'Create or join a team to chat with your teammates, or chat with your assigned mentor once you are Team Lead.'}
                {role === 'mentor' &&
                  'Once an idea is assigned to you, you can chat with the Team Lead and interested companies here.'}
                {role === 'investor' &&
                  'Select a published idea with an assigned mentor to start chatting with its project mentors.'}
              </p>
            </div>
          ) : (
            <>
              <header
                className="chat-thread-header"
                style={{ flexWrap: 'wrap' }}
              >
                <div>
                  <h3>{activeRoom.title}</h3>
                  <p>{activeRoom.subtitle}</p>
                </div>

                <div
                  className="sideas-phase-tabs"
                  style={{ marginBottom: 0 }}
                >
                  {activeGroup.channels.map((ch) => (
                    <button
                      key={ch.key}
                      type="button"
                      className={`sideas-phase-tab ${
                        ch.key === activeRoom.key ? 'is-active' : ''
                      }`}
                      onClick={() => setActiveRoomKey(ch.key)}
                    >
                      {ch.channelType === 'INVESTOR_MENTOR'
                        ? ch.subtitle.replace(/^Company:\s*/i, '')
                        : ch.badge}
                    </button>
                  ))}
                </div>
              </header>

              <div ref={scrollContainerRef} className="chat-messages-scroll">
                {loadingMsgs ? null : messages.length === 0 ? (
                  <div className="chat-empty-state">
                    <p>No messages yet. Say hello to start the conversation!</p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMe = m.sender_user_id === userProfile?.id;
                    const bubbleClass = activeRoom.readOnly
                      ? (m.sender_role || '').toLowerCase() === 'student'
                        ? 'is-readonly-right'
                        : 'is-other'
                      : isMe
                        ? 'is-me'
                        : 'is-other';
                    return (
                      <div
                        key={m.id}
                        className={`chat-bubble-row ${bubbleClass}`}
                      >
                        <div className="chat-bubble-meta">
                          <strong>
                            {isMe ? 'You' : m.sender?.name || 'User'}
                          </strong>
                          <span className="chat-role-tag">
                            {m.sender_role}
                          </span>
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

              {activeRoom.readOnly ? (
                <div
                  className="sideas-readonly-banner"
                  style={{ margin: '0.85rem 1.25rem' }}
                >
                  View Only — Only the Team Lead and Mentor can send messages
                  in this channel.
                </div>
              ) : (
                <form className="chat-composer" onSubmit={handleSend}>
                  <input
                    type="text"
                    placeholder={`Message ${activeRoom.subtitle}...`}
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
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default MessagesPage;
