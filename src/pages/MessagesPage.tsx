import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, MessageCircle, ArrowLeft, ChevronRight, X, Check } from 'lucide-react';
import { getCreatorById, Creator } from '@/data/creators';
import {
  Message, getInbox, markRead, addAutoMessage,
  getUnreadCount, formatMessageTime, seedInboxForUser,
} from '@/data/messages';
import { getOnlineCreatorIds, INBOX_UPDATE_EVENT } from '@/lib/engagement';
import { getBalance, spendCoins, addCoins, COIN_PACKAGES, MSG_COST, isFirstPurchase, markFirstPurchase } from '@/lib/coins';
import { useAuth } from '@/hooks/use-auth';

interface MessagesPageProps {
  username: string;
  onOpenCreator: (creator: Creator) => void;
  initialCreatorId?: string;
  isActive?: boolean;
}

interface LocalThread {
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  lastText: string;
  lastTs: number;
  unread: boolean;
  isCoinLocked: boolean;
}

interface LocalMsg {
  id: string;
  text: string;
  fromCreator: boolean;
  ts: number;
  isCoinLocked: boolean;
  unlocked: boolean;
}

const THREAD_KEY = (u: string, cid: string) => `privora_thread_${u}_${cid}`;
const UNLOCKED_KEY = (u: string, cid: string) => `privora_unlocked_${u}_${cid}`;

function isCoinPressure(_text: string) {
  return false; // Artık kilid sistemi yok — tüm mesajlar okunabilir
}

function getThreadMessages(username: string, creatorId: string): LocalMsg[] {
  try { return JSON.parse(localStorage.getItem(THREAD_KEY(username, creatorId)) || '[]'); }
  catch { return []; }
}

function saveThreadMessages(username: string, creatorId: string, msgs: LocalMsg[]) {
  localStorage.setItem(THREAD_KEY(username, creatorId), JSON.stringify(msgs));
}

function isUnlocked(username: string, creatorId: string, msgId: string): boolean {
  try {
    const set: string[] = JSON.parse(localStorage.getItem(UNLOCKED_KEY(username, creatorId)) || '[]');
    return set.includes(msgId);
  } catch { return false; }
}

function setUnlocked(username: string, creatorId: string, msgId: string) {
  try {
    const set: string[] = JSON.parse(localStorage.getItem(UNLOCKED_KEY(username, creatorId)) || '[]');
    if (!set.includes(msgId)) {
      set.push(msgId);
      localStorage.setItem(UNLOCKED_KEY(username, creatorId), JSON.stringify(set));
    }
  } catch {}
}

/* ══════════════════════════════════════════════════════════════════════════ */
export function MessagesPage({ username, onOpenCreator, initialCreatorId, isActive = true }: MessagesPageProps) {
  const [threads, setThreads] = useState<LocalThread[]>([]);
  const [openCreatorId, setOpenCreatorId] = useState<string | null>(initialCreatorId ?? null);
  const [onlineIds] = useState(() => getOnlineCreatorIds());
  const prevInitialCreatorId = useRef<string | undefined>(initialCreatorId);

  // Seed inbox on first load
  useEffect(() => {
    seedInboxForUser(username);
    loadThreads();
  }, [username]);

  // When a new deep-link creatorId arrives, open that thread
  useEffect(() => {
    if (initialCreatorId && initialCreatorId !== prevInitialCreatorId.current) {
      prevInitialCreatorId.current = initialCreatorId;
      setOpenCreatorId(initialCreatorId);
    }
  }, [initialCreatorId]);

  // Listen for new messages from engagement engine
  useEffect(() => {
    const handler = () => loadThreads();
    window.addEventListener(INBOX_UPDATE_EVENT, handler);
    window.addEventListener('privora:inbox_update', handler);
    return () => {
      window.removeEventListener(INBOX_UPDATE_EVENT, handler);
      window.removeEventListener('privora:inbox_update', handler);
    };
  }, [username]);

  const loadThreads = useCallback(() => {
    const inbox: Message[] = getInbox(username);

    // Group by creator — latest per creator
    const map = new Map<string, LocalThread>();
    inbox.forEach(msg => {
      const existing = map.get(msg.creatorId);
      if (!existing || msg.timestamp > existing.lastTs) {
        map.set(msg.creatorId, {
          creatorId: msg.creatorId,
          creatorName: msg.creatorName,
          creatorAvatar: msg.creatorAvatar,
          lastText: msg.text,
          lastTs: msg.timestamp,
          unread: !msg.read,
          isCoinLocked: isCoinPressure(msg.text),
        });
      } else if (!msg.read) {
        map.get(msg.creatorId)!.unread = true;
      }
    });

    const sorted = Array.from(map.values()).sort((a, b) => b.lastTs - a.lastTs);
    setThreads(sorted);
  }, [username]);

  if (openCreatorId) {
    const creator = getCreatorById(openCreatorId);
    if (!creator) { setOpenCreatorId(null); return null; }
    return (
      <ConversationView
        username={username}
        creator={creator}
        isOnline={onlineIds.has(creator.id)}
        onBack={() => { setOpenCreatorId(null); loadThreads(); }}
        onViewProfile={() => { onOpenCreator(creator); }}
      />
    );
  }

  const newMatches = threads.filter(t => t.unread).slice(0, 8);
  const allMessages = threads;

  return (
    <div style={{ minHeight: '100vh', background: '#F5EFE8', paddingBottom: 80 }}>

      {/* ── Header ── */}
      <div style={{
        padding: '20px 16px 12px',
        background: '#FFFFFF',
        position: 'sticky', top: 0, zIndex: 10,
        boxShadow: '0 1px 0 rgba(0,0,0,0.06)',
      }}>
        <h2 style={{
          fontWeight: 900, fontSize: '1.55rem', color: '#1C1A2E', margin: 0,
          letterSpacing: '-0.03em', fontFamily: 'var(--font-display)',
        }}>Mesajlar</h2>
      </div>

      {threads.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px', gap: 12 }}>
          <MessageCircle size={48} color="rgba(0,0,0,0.12)" />
          <p style={{ color: '#9898B0', fontSize: '0.9rem', margin: 0, fontWeight: 500 }}>Henüz mesajın yok</p>
          <p style={{ color: '#BBBBCC', fontSize: '0.78rem', margin: 0 }}>Eşleş sekmesinden biriyle eşleş 💘</p>
        </div>
      ) : (
        <div>
          {/* ── YENİ EŞLEŞMELEKİ ── */}
          {newMatches.length > 0 && (
            <div style={{ padding: '16px 16px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ fontWeight: 800, fontSize: '0.78rem', color: '#1C1A2E', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Yeni Eşleşmeler
                </span>
                <span style={{
                  background: 'linear-gradient(135deg,#E91E8C,#9B27AF)',
                  color: '#fff', borderRadius: 20, padding: '1px 8px',
                  fontSize: '0.65rem', fontWeight: 800,
                }}>{newMatches.length}</span>
              </div>
              <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 12, scrollbarWidth: 'none' }}>
                {newMatches.map(t => (
                  <button
                    key={t.creatorId}
                    onClick={() => { markRead(username, `msg_${t.creatorId}_0`); setOpenCreatorId(t.creatorId); }}
                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0, padding: 0 }}
                  >
                    <div style={{ position: 'relative' }}>
                      <div style={{
                        width: 64, height: 64, borderRadius: '50%', overflow: 'hidden',
                        background: 'linear-gradient(135deg,#E91E8C,#9B27AF)',
                        padding: 2.5,
                      }}>
                        <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', background: '#eee' }}>
                          <img src={t.creatorAvatar} alt={t.creatorName}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${t.creatorId}/100/100`; }}
                          />
                        </div>
                      </div>
                      {onlineIds.has(t.creatorId) && (
                        <div style={{ position: 'absolute', bottom: 2, right: 2, width: 14, height: 14, borderRadius: '50%', background: '#22c55e', border: '2.5px solid #F5EFE8' }} />
                      )}
                    </div>
                    <span style={{ fontSize: '0.65rem', color: '#555577', fontWeight: 600, maxWidth: 66, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.creatorName.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── MESAJLAR ── */}
          <div style={{ padding: '8px 16px 0' }}>
            <span style={{ fontWeight: 800, fontSize: '0.78rem', color: '#1C1A2E', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', marginBottom: 8 }}>
              Mesajlar
              {allMessages.filter(t => t.unread).length > 0 && (
                <span style={{ marginLeft: 6, background: '#E91E8C', color: '#fff', borderRadius: 12, padding: '1px 7px', fontSize: '0.62rem', fontWeight: 800 }}>
                  {allMessages.filter(t => t.unread).length}
                </span>
              )}
            </span>
          </div>

          <div style={{ background: '#FFFFFF', margin: '0 12px 8px', borderRadius: 18, overflow: 'hidden', boxShadow: '0 2px 16px rgba(0,0,0,0.06)' }}>
            <AnimatePresence>
              {allMessages.map((thread, i) => {
                const isOnline = onlineIds.has(thread.creatorId);
                return (
                  <motion.button
                    key={thread.creatorId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.025, type: 'spring', stiffness: 300, damping: 26 }}
                    onClick={() => { markRead(username, `msg_${thread.creatorId}_0`); setOpenCreatorId(thread.creatorId); }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
                      background: 'none', border: 'none',
                      borderBottom: i < allMessages.length - 1 ? '1px solid rgba(0,0,0,0.05)' : 'none',
                      cursor: 'pointer', textAlign: 'left', width: '100%',
                      WebkitTapHighlightColor: 'transparent',
                    }}
                  >
                    {/* Avatar */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <div style={{
                        width: 54, height: 54, borderRadius: '50%', overflow: 'hidden',
                        border: `2px solid ${thread.unread ? '#E91E8C' : 'rgba(0,0,0,0.08)'}`,
                        boxShadow: thread.unread ? '0 0 10px rgba(233,30,140,0.22)' : 'none',
                      }}>
                        <img src={thread.creatorAvatar} alt={thread.creatorName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${thread.creatorId}/100/100`; }}
                        />
                      </div>
                      {isOnline ? (
                        <div style={{ position: 'absolute', bottom: 1, right: 1, width: 13, height: 13, borderRadius: '50%', background: '#22c55e', border: '2px solid #fff' }} />
                      ) : (
                        <div style={{ position: 'absolute', bottom: 1, right: 1, width: 13, height: 13, borderRadius: '50%', background: '#CBD5E1', border: '2px solid #fff' }} />
                      )}
                    </div>

                    {/* Text */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 }}>
                        <span style={{ fontWeight: thread.unread ? 800 : 600, fontSize: '0.93rem', color: '#1C1A2E' }}>
                          {thread.creatorName}
                        </span>
                        <span style={{ fontSize: '0.63rem', color: '#BBBBCC', flexShrink: 0, marginLeft: 8 }}>
                          {formatMessageTime(thread.lastTs)}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{
                          fontSize: '0.8rem',
                          color: thread.unread ? '#444466' : '#AAAAAA',
                          fontWeight: thread.unread ? 600 : 400,
                          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1,
                        }}>
                          {thread.lastText.length > 50 ? thread.lastText.slice(0, 50) + '…' : thread.lastText}
                        </span>
                      </div>
                    </div>

                    {/* Unread badge */}
                    {thread.unread && (
                      <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#E91E8C', flexShrink: 0 }} />
                    )}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Conversation Thread View
══════════════════════════════════════════════════════════════════════════ */
function ConversationView({
  username, creator, isOnline, onBack, onViewProfile,
}: {
  username: string; creator: Creator; isOnline: boolean;
  onBack: () => void; onViewProfile: () => void;
}) {
  const [msgs, setMsgs] = useState<LocalMsg[]>([]);
  const [reply, setReply] = useState('');
  const [coinBalance, setCoinBalance] = useState(() => getBalance(username));
  const [showJetonShop, setShowJetonShop] = useState(false);
  const [purchasedId, setPurchasedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMsgs = useCallback(() => {
    // Build conversation from inbox messages
    const inbox = getInbox(username).filter(m => m.creatorId === creator.id);
    const thread = getThreadMessages(username, creator.id);

    // Merge: inbox = creator msgs, thread = user replies + merged
    const inboxConverted: LocalMsg[] = inbox.map(m => ({
      id: m.id,
      text: m.text,
      fromCreator: true,
      ts: m.timestamp,
      isCoinLocked: isCoinPressure(m.text),
      unlocked: isUnlocked(username, creator.id, m.id),
    }));

    // Merge thread replies with inbox (avoid duplicates)
    const merged = [...inboxConverted, ...thread]
      .filter((v, i, a) => a.findIndex(x => x.id === v.id) === i)
      .sort((a, b) => a.ts - b.ts);

    // Mark as read
    inbox.forEach(m => markRead(username, m.id));
    setMsgs(merged);
  }, [username, creator.id]);

  useEffect(() => { loadMsgs(); }, [loadMsgs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  const handleSend = () => {
    if (!reply.trim()) return;
    // 20 jeton düş
    if (coinBalance < MSG_COST) {
      setShowJetonShop(true);
      return;
    }
    const success = spendCoins(username, MSG_COST, `${creator.name}'a mesaj gönderildi`);
    if (!success) { setShowJetonShop(true); return; }
    const newBalance = getBalance(username);
    setCoinBalance(newBalance);

    const newMsg: LocalMsg = {
      id: `reply_${Date.now()}`,
      text: reply.trim(),
      fromCreator: false,
      ts: Date.now(),
      isCoinLocked: false,
      unlocked: true,
    };
    const updated = [...msgs, newMsg];
    setMsgs(updated);
    saveThreadMessages(username, creator.id, updated.filter(m => !m.fromCreator));
    setReply('');

    // Auto-reply after 2–5 seconds
    const delay = 2000 + Math.random() * 3000;
    setTimeout(() => {
      const autoReplies = [
        'Harika 😍 Senden haber almak güzel oldu!',
        'Evet, kesinlikle 💕 Seninle konuşmak çok güzel',
        'Beni düşündüğün için mutlu oldum 🥰',
        'Sen de çok tatlısın 💋',
        'Hmm, bu ilginç... Devamında sana özel bir şey var 🔒',
        'Seninle daha fazla zaman geçirmek istiyorum 💖',
      ];
      const isCoin = Math.random() < 0.3;
      const pool = isCoin
        ? ['🔒 Sana çok özel bir şey gönderdim, kilidi açar mısın?', '💋 Devamını görmek için kilidi aç 🔒', '🔥 Bugünkü özel içeriğim hazır... 20 jetonla açılıyor']
        : autoReplies;
      const text = pool[Math.floor(Math.random() * pool.length)];
      const autoMsg: LocalMsg = {
        id: `auto_reply_${Date.now()}`,
        text,
        fromCreator: true,
        ts: Date.now(),
        isCoinLocked: isCoinPressure(text),
        unlocked: false,
      };
      setMsgs(prev => [...prev, autoMsg]);
    }, delay);
  };

  const handleBuyPackage = (pkg: typeof COIN_PACKAGES[number]) => {
    const firstTime = isFirstPurchase(username);
    const bonus = firstTime ? Math.floor(pkg.coins * 0.2) : pkg.bonus;
    const total = pkg.coins + bonus;
    addCoins(username, total, `${total} Jeton satın alındı (${pkg.label})`);
    if (firstTime) markFirstPurchase(username);
    setPurchasedId(pkg.id);
    setCoinBalance(getBalance(username));
    setTimeout(() => setPurchasedId(null), 1800);
  };

  return (
    <div style={{ height: '100vh', background: '#F5EFE8', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '14px 14px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: '1px solid rgba(0,0,0,0.06)',
        background: '#FFFFFF', flexShrink: 0,
        boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
      }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1C1A2E', padding: 4, display: 'flex' }}>
          <ArrowLeft size={20} />
        </button>

        <div style={{ position: 'relative' }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', overflow: 'hidden', border: '2px solid #E91E8C' }}>
            <img src={creator.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${creator.id}/80/80`; }} />
          </div>
          {isOnline && (
            <div style={{ position: 'absolute', bottom: 1, right: 1, width: 10, height: 10, borderRadius: '50%', background: '#22c55e', border: '2px solid #fff', boxShadow: '0 0 6px rgba(34,197,94,0.6)' }} />
          )}
        </div>

        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1C1A2E', margin: 0 }}>{creator.name}</p>
          <p style={{ fontSize: '0.7rem', color: isOnline ? '#22c55e' : '#AAAAAA', margin: 0, fontWeight: isOnline ? 700 : 400 }}>
            {isOnline ? '● Şu an aktif' : 'Çevrimdışı'}
          </p>
        </div>

        {/* Coin balance chip */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)',
          borderRadius: 20, padding: '4px 10px',
        }}>
          <span style={{ fontSize: '0.8rem' }}>🪙</span>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#f59e0b' }}>{coinBalance}</span>
        </div>

        <button onClick={onViewProfile} style={{
          background: 'linear-gradient(135deg,#e91e8c,#9b27af)', border: 'none',
          borderRadius: 14, padding: '5px 12px', color: '#fff',
          fontWeight: 700, fontSize: '0.72rem', cursor: 'pointer', flexShrink: 0,
        }}>
          Profil
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {msgs.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            style={{ display: 'flex', justifyContent: msg.fromCreator ? 'flex-start' : 'flex-end', gap: 8 }}
          >
            {msg.fromCreator && (
              <div style={{ width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, alignSelf: 'flex-end' }}>
                <img src={creator.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${creator.id}/60/60`; }} />
              </div>
            )}

            <div style={{ maxWidth: '75%' }}>
              {/* Tüm mesajlar serbestçe okunabilir */}
              <div style={{
                background: msg.fromCreator ? '#F0EBE4' : 'linear-gradient(135deg,#E91E8C,#9B27AF)',
                border: msg.fromCreator ? '1px solid rgba(0,0,0,0.05)' : 'none',
                borderRadius: msg.fromCreator ? '14px 14px 14px 4px' : '14px 14px 4px 14px',
                padding: '10px 14px',
              }}>
                <p style={{ color: msg.fromCreator ? '#1C1A2E' : '#fff', fontSize: '0.875rem', margin: 0, lineHeight: 1.5 }}>{msg.text}</p>
              </div>

              <p style={{
                fontSize: '0.6rem', color: '#AAAAAA',
                margin: '3px 0 0',
                textAlign: msg.fromCreator ? 'left' : 'right',
                paddingLeft: msg.fromCreator ? 6 : 0,
                paddingRight: msg.fromCreator ? 0 : 6,
              }}>
                {formatMessageTime(msg.ts)}
              </p>
            </div>
          </motion.div>
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Reply input */}
      <div style={{
        borderTop: '1px solid rgba(0,0,0,0.06)',
        background: '#FFFFFF',
        flexShrink: 0,
        boxShadow: '0 -2px 12px rgba(0,0,0,0.04)',
      }}>
        {/* Jeton cost chip */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '6px 16px 0', gap: 6 }}>
          <span style={{ fontSize: '0.68rem', color: '#9898B0' }}>Her mesaj =</span>
          <span style={{
            background: 'rgba(233,30,140,0.08)', border: '1px solid rgba(233,30,140,0.2)',
            borderRadius: 20, padding: '2px 8px', fontSize: '0.68rem', fontWeight: 700, color: '#E91E8C',
          }}>
            🪙 {MSG_COST} jeton
          </span>
          <button
            onClick={() => setShowJetonShop(true)}
            style={{
              background: 'rgba(155,39,175,0.08)', border: '1px solid rgba(155,39,175,0.2)',
              borderRadius: 20, padding: '2px 8px', fontSize: '0.68rem', fontWeight: 700, color: '#9B27AF',
              cursor: 'pointer',
            }}
          >
            {coinBalance.toLocaleString()} 🪙
          </button>
        </div>

        <div style={{ padding: '6px 12px 28px', display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            value={reply}
            onChange={e => setReply(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
            placeholder={`${creator.name}'a mesaj yaz...`}
            style={{
              flex: 1, background: '#F5F0EC',
              border: '1px solid rgba(0,0,0,0.08)', borderRadius: 22,
              padding: '10px 16px', color: '#1C1A2E', fontSize: '0.875rem', outline: 'none',
            }}
          />
          <motion.button
            whileTap={{ scale: 0.88 }}
            onClick={handleSend}
            disabled={!reply.trim()}
            style={{
              width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
              background: reply.trim() ? 'linear-gradient(135deg,#E91E8C,#9B27AF)' : '#F0EBE6',
              border: 'none', cursor: reply.trim() ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: reply.trim() ? '0 4px 16px rgba(233,30,140,0.4)' : 'none',
              transition: 'background 0.2s, box-shadow 0.2s',
            }}
          >
            <Send size={16} color={reply.trim() ? '#fff' : '#AAAAAA'} />
          </motion.button>
        </div>
      </div>

      {/* Jeton Shop Bottom Sheet */}
      <AnimatePresence>
        {showJetonShop && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 70,
              background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)',
              display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
            }}
            onClick={e => { if (e.target === e.currentTarget) setShowJetonShop(false); }}
          >
            <motion.div
              initial={{ y: 400, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 400, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              style={{
                background: 'linear-gradient(160deg,#12001e,#1c0038)',
                borderTopLeftRadius: 28, borderTopRightRadius: 28,
                padding: '8px 20px 52px',
                border: '1px solid rgba(255,255,255,0.1)',
                maxHeight: '82vh', overflowY: 'auto',
              }}
            >
              <div style={{ width: 44, height: 5, borderRadius: 5, background: 'rgba(255,255,255,0.18)', margin: '12px auto 20px' }} />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <div>
                  <h3 style={{ fontWeight: 900, fontSize: '1.2rem', color: '#fff', margin: 0 }}>🪙 Jeton Satın Al</h3>
                  <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', margin: '4px 0 0' }}>
                    Mesaj başına <strong style={{ color: '#E91E8C' }}>{MSG_COST} jeton</strong> düşülür
                  </p>
                </div>
                <button onClick={() => setShowJetonShop(false)} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 10, padding: 7, cursor: 'pointer' }}>
                  <X size={18} color="rgba(255,255,255,0.6)" />
                </button>
              </div>

              <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.8rem', marginBottom: 20 }}>
                Mevcut bakiye: <strong style={{ color: '#e91e8c' }}>{coinBalance.toLocaleString()} 🪙</strong>
                {isFirstPurchase(username) && (
                  <span style={{ marginLeft: 8, background: 'rgba(34,197,94,0.15)', color: '#22c55e', borderRadius: 20, padding: '2px 8px', fontSize: '0.7rem', fontWeight: 700 }}>
                    İlk alım +%20 bonus!
                  </span>
                )}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {COIN_PACKAGES.map(pkg => {
                  const isBought = purchasedId === pkg.id;
                  const isPopular = (pkg as any).popular;
                  const firstTime = isFirstPurchase(username);
                  const displayCoins = firstTime ? pkg.coins + Math.floor(pkg.coins * 0.2) : pkg.coins;
                  return (
                    <motion.button
                      key={pkg.id}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => !isBought && handleBuyPackage(pkg)}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '14px 16px', borderRadius: 18, cursor: isBought ? 'default' : 'pointer',
                        background: isPopular
                          ? 'linear-gradient(135deg,rgba(233,30,140,0.18),rgba(155,39,175,0.18))'
                          : 'rgba(255,255,255,0.05)',
                        border: `2px solid ${isPopular ? 'rgba(233,30,140,0.6)' : 'rgba(255,255,255,0.08)'}`,
                        position: 'relative', overflow: 'hidden', boxSizing: 'border-box',
                      }}
                    >
                      {isPopular && (
                        <div style={{ position: 'absolute', top: 0, right: 0, background: 'linear-gradient(135deg,#e91e8c,#9b27af)', padding: '3px 12px', borderBottomLeftRadius: 10, fontSize: '0.6rem', fontWeight: 800, color: '#fff' }}>
                          POPÜLER
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 46, height: 46, borderRadius: 14, background: `${pkg.color}20`, border: `1.5px solid ${pkg.color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
                          🪙
                        </div>
                        <div style={{ textAlign: 'left' }}>
                          <p style={{ fontWeight: 900, fontSize: '1rem', color: '#fff', margin: 0, lineHeight: 1.2 }}>
                            {displayCoins.toLocaleString()} Jeton
                            {firstTime && (
                              <span style={{ fontSize: '0.65rem', color: '#22c55e', fontWeight: 700, marginLeft: 6 }}>+%20</span>
                            )}
                          </p>
                          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.72rem', margin: '2px 0 0' }}>{pkg.label} paketi</p>
                        </div>
                      </div>
                      <div>
                        {isBought ? (
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ width: 40, height: 40, borderRadius: '50%', background: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 18px rgba(34,197,94,0.5)' }}>
                            <Check size={20} color="#fff" />
                          </motion.div>
                        ) : (
                          <div style={{ background: pkg.color, borderRadius: 12, padding: '8px 12px', color: '#fff', fontWeight: 900, fontSize: '0.8rem', boxShadow: `0 4px 12px ${pkg.color}60`, textAlign: 'center', minWidth: 66 }}>
                            ₺{pkg.price.toFixed(0)}
                          </div>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
