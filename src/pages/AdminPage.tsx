import React, { useState, useEffect, useMemo } from 'react';
import { api, AdminUser, DbMessage, Conversation } from '@/lib/api';
import { CREATORS, getCreatorById, Creator } from '@/data/creators';
import { LogOut, Users, MessageSquare, Send, Trash2, RefreshCw, ChevronLeft, Bot, Search, User, ChevronRight } from 'lucide-react';

type Tab = 'conversations' | 'users' | 'messages' | 'bots';

interface AdminPageProps {
  onLogout: () => void;
}

export function AdminPage({ onLogout }: AdminPageProps) {
  const [tab, setTab] = useState<Tab>('conversations');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [allMessages, setAllMessages] = useState<DbMessage[]>([]);
  const [openChat, setOpenChat] = useState<{ conv: Conversation; messages: DbMessage[] } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userFilter, setUserFilter] = useState('');
  const [botSearch, setBotSearch] = useState('');
  const [botGender, setBotGender] = useState<'all' | 'female' | 'male'>('all');
  const [selectedBot, setSelectedBot] = useState<Creator | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [u, c, m] = await Promise.all([
        api.admin.getUsers(),
        api.admin.getConversations(),
        api.admin.getMessages(),
      ]);
      setUsers(u);
      setConversations(c);
      setAllMessages(m);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openConversation = async (conv: Conversation) => {
    const msgs = await api.admin.getMessages(conv.from_username);
    const filtered = msgs.filter(m => m.creator_id === conv.creator_id);
    setOpenChat({ conv, messages: filtered });
    setReplyText('');
  };

  const sendReply = async () => {
    if (!openChat || !replyText.trim()) return;
    setSending(true);
    try {
      const msg = await api.admin.reply(
        openChat.conv.from_username,
        openChat.conv.creator_id,
        openChat.conv.creator_name,
        replyText.trim()
      );
      setOpenChat(prev => prev ? { ...prev, messages: [...prev.messages, msg] } : null);
      setReplyText('');
    } catch (err) { alert('Hata: ' + (err as Error).message); }
    setSending(false);
  };

  const deleteMsg = async (id: number) => {
    if (!confirm('Bu mesajı silmek istiyor musun?')) return;
    await api.admin.deleteMessage(id);
    if (openChat) {
      setOpenChat(prev => prev ? { ...prev, messages: prev.messages.filter(m => m.id !== id) } : null);
    }
    setAllMessages(prev => prev.filter(m => m.id !== id));
  };

  const handleLogout = async () => {
    await api.auth.logout();
    onLogout();
  };

  const filteredConvs = userFilter
    ? conversations.filter(c => c.from_username.toLowerCase().includes(userFilter.toLowerCase()))
    : conversations;

  const filteredBots = useMemo(() => {
    return CREATORS.filter(c => {
      if (botGender !== 'all' && c.gender !== botGender) return false;
      if (botSearch) {
        const q = botSearch.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.username.toLowerCase().includes(q);
      }
      return true;
    });
  }, [botSearch, botGender]);

  // ── Konuşma detay görünümü ──────────────────────────────────────────────
  if (openChat) {
    const creator = getCreatorById(openChat.conv.creator_id);
    const avatar = creator?.avatar || `https://picsum.photos/seed/${openChat.conv.creator_id}/60/60`;
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f14', color: '#fff', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ background: '#1a1a26', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <button onClick={() => setOpenChat(null)} style={btnStyle}><ChevronLeft size={18} /> Geri</button>
          <img src={avatar} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '2px solid #e91e8c' }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{openChat.conv.creator_name} → @{openChat.conv.from_username}</div>
            <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)' }}>{openChat.conv.message_count} mesaj</div>
          </div>
        </div>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20, maxHeight: 500, overflowY: 'auto', background: '#12121c', borderRadius: 12, padding: 16 }}>
            {openChat.messages.map(msg => (
              <div key={msg.id} style={{ display: 'flex', justifyContent: msg.is_from_creator ? 'flex-start' : 'flex-end', gap: 6, alignItems: 'flex-end' }}>
                {msg.is_from_creator && (
                  <img src={avatar} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                )}
                <div style={{ maxWidth: '70%' }}>
                  <div style={{ background: msg.is_from_creator ? '#1e1e30' : 'linear-gradient(135deg,#e91e8c,#9b27af)', padding: '8px 12px', borderRadius: msg.is_from_creator ? '14px 14px 14px 4px' : '14px 14px 4px 14px', fontSize: '0.875rem', lineHeight: 1.5 }}>
                    {msg.text}
                  </div>
                  <div style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.3)', marginTop: 2, display: 'flex', justifyContent: msg.is_from_creator ? 'flex-start' : 'flex-end', gap: 8, alignItems: 'center' }}>
                    <span>{new Date(msg.created_at).toLocaleString('tr-TR')}</span>
                    <button onClick={() => deleteMsg(msg.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff4444', padding: 0 }}>
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap' }}>{openChat.conv.creator_name} olarak:</span>
            <input
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') sendReply(); }}
              placeholder={`@${openChat.conv.from_username} kullanıcısına cevap ver...`}
              style={{ flex: 1, background: '#1e1e30', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '10px 14px', color: '#fff', fontSize: '0.875rem', outline: 'none' }}
            />
            <button onClick={sendReply} disabled={!replyText.trim() || sending} style={{ background: 'linear-gradient(135deg,#e91e8c,#9b27af)', border: 'none', borderRadius: 10, padding: '10px 18px', color: '#fff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Send size={15} /> {sending ? '...' : 'Gönder'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Bot profil detay görünümü ───────────────────────────────────────────
  if (selectedBot) {
    const botConvs = conversations.filter(c => c.creator_id === selectedBot.id);
    return (
      <div style={{ minHeight: '100vh', background: '#0f0f14', color: '#fff', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ background: '#1a1a26', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <button onClick={() => setSelectedBot(null)} style={btnStyle}><ChevronLeft size={18} /> Botlara Dön</button>
        </div>
        <div style={{ maxWidth: 700, margin: '0 auto', padding: 20 }}>
          {/* Bot Header */}
          <div style={{ background: '#1a1a26', borderRadius: 16, padding: 20, marginBottom: 16, display: 'flex', gap: 16, alignItems: 'flex-start', border: '1px solid rgba(255,255,255,0.08)' }}>
            <img src={selectedBot.avatar} alt="" style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '3px solid #e91e8c', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <h2 style={{ margin: 0, fontWeight: 800, fontSize: '1.2rem' }}>{selectedBot.name}</h2>
                <span style={{ background: selectedBot.gender === 'female' ? 'rgba(233,30,140,0.2)' : 'rgba(100,150,255,0.2)', color: selectedBot.gender === 'female' ? '#e91e8c' : '#99aaff', borderRadius: 6, padding: '2px 8px', fontSize: '0.68rem', fontWeight: 700 }}>
                  {selectedBot.gender === 'female' ? '♀ Kadın' : '♂ Erkek'}
                </span>
              </div>
              <p style={{ margin: '0 0 4px', color: 'rgba(255,255,255,0.5)', fontSize: '0.82rem' }}>@{selectedBot.username} · {selectedBot.age} yaş · {selectedBot.city}</p>
              <p style={{ margin: '0 0 8px', color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', lineHeight: 1.4 }}>{selectedBot.bio}</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {[
                  `🪙 ${selectedBot.monthlyPrice} jeton`,
                  `👥 ${selectedBot.subscriberCount.toLocaleString('tr-TR')} takipçi`,
                  `🗓️ ${selectedBot.joinedYear} katıldı`,
                  selectedBot.isVerified ? '✅ Doğrulanmış' : '⭕ Doğrulanmamış',
                ].map(t => (
                  <span key={t} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '4px 10px', fontSize: '0.75rem', color: 'rgba(255,255,255,0.75)' }}>{t}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Bot Conversations */}
          <h3 style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
            Bu Botla Sohbetler ({botConvs.length})
          </h3>
          {botConvs.length === 0 ? (
            <p style={{ color: 'rgba(255,255,255,0.3)', textAlign: 'center', padding: 30 }}>Henüz sohbet yok</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {botConvs.map((conv, i) => (
                <div key={i} style={{ background: '#1a1a26', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: '#e91e8c' }}>@{conv.from_username}</span>
                    <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem', marginLeft: 8 }}>{conv.message_count} mesaj · {new Date(conv.last_message_at).toLocaleDateString('tr-TR')}</span>
                  </div>
                  <button onClick={() => openConversation(conv)} style={{ background: 'linear-gradient(135deg,#e91e8c,#9b27af)', border: 'none', borderRadius: 8, padding: '6px 14px', color: '#fff', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}>
                    Aç
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Ana panel görünümü ─────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#0f0f14', color: '#fff', fontFamily: 'system-ui, sans-serif' }}>
      {/* Top bar */}
      <div style={{ background: '#1a1a26', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: '1.3rem' }}>🔥</span>
          <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>Privora Admin</span>
          <span style={{ background: '#e91e8c', borderRadius: 20, padding: '2px 10px', fontSize: '0.7rem', fontWeight: 700 }}>PANEL</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={load} style={btnStyle}><RefreshCw size={14} /> Yenile</button>
          <button onClick={handleLogout} style={{ ...btnStyle, background: 'rgba(255,60,60,0.15)', borderColor: 'rgba(255,60,60,0.3)', color: '#ff4444' }}>
            <LogOut size={14} /> Çıkış
          </button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', gap: 12, padding: '16px 20px', background: '#12121c', borderBottom: '1px solid rgba(255,255,255,0.06)', overflowX: 'auto' }}>
        {[
          { label: 'Toplam Kullanıcı', value: users.length, icon: '👤' },
          { label: 'Bot Creator', value: CREATORS.length, icon: '🤖' },
          { label: 'Kadın Bot', value: CREATORS.filter(c => c.gender === 'female').length, icon: '♀' },
          { label: 'Erkek Bot', value: CREATORS.filter(c => c.gender === 'male').length, icon: '♂' },
          { label: 'Aktif Sohbet', value: conversations.length, icon: '💬' },
          { label: 'Toplam Mesaj', value: allMessages.length, icon: '📩' },
        ].map(s => (
          <div key={s.label} style={{ background: '#1a1a26', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '12px 18px', flexShrink: 0 }}>
            <div style={{ fontSize: '1.2rem' }}>{s.icon}</div>
            <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>{s.value}</div>
            <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.45)' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, padding: '12px 20px 0', borderBottom: '1px solid rgba(255,255,255,0.07)', overflowX: 'auto' }}>
        {[
          { id: 'conversations' as Tab, icon: <MessageSquare size={14} />, label: `Sohbetler (${conversations.length})` },
          { id: 'users' as Tab, icon: <Users size={14} />, label: `Kullanıcılar (${users.length})` },
          { id: 'bots' as Tab, icon: <Bot size={14} />, label: `Botlar (${CREATORS.length})` },
          { id: 'messages' as Tab, icon: <MessageSquare size={14} />, label: `Mesajlar (${allMessages.length})` },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: 'none', border: 'none', cursor: 'pointer', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 6,
            color: tab === t.id ? '#fff' : 'rgba(255,255,255,0.4)', fontWeight: tab === t.id ? 700 : 400,
            borderBottom: tab === t.id ? '2px solid #e91e8c' : '2px solid transparent',
            fontSize: '0.82rem', marginBottom: -1, whiteSpace: 'nowrap',
          }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div style={{ padding: 20, maxWidth: 1200, margin: '0 auto' }}>
        {loading && <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.4)' }}>Yükleniyor...</div>}

        {/* Sohbetler Sekmesi */}
        {!loading && tab === 'conversations' && (
          <div>
            <div style={{ marginBottom: 12, display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
                <input value={userFilter} onChange={e => setUserFilter(e.target.value)} placeholder="Kullanıcı adına göre filtrele..." style={{ background: '#1e1e30', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 12px 8px 30px', color: '#fff', fontSize: '0.85rem', outline: 'none', width: 260 }} />
              </div>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.45)', fontSize: '0.75rem' }}>
                  {['Kullanıcı', 'İçerik Üreticisi', 'Mesaj Sayısı', 'Son Mesaj', 'İşlem'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredConvs.map((conv, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ background: 'rgba(233,30,140,0.15)', borderRadius: 6, padding: '3px 8px', fontWeight: 600 }}>@{conv.from_username}</span>
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <img src={getCreatorById(conv.creator_id)?.avatar || `https://picsum.photos/seed/${conv.creator_id}/40/40`} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }} onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${conv.creator_id}/40/40`; }} />
                        <span>{conv.creator_name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.7)' }}>{conv.message_count}</td>
                    <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem' }}>{new Date(conv.last_message_at).toLocaleString('tr-TR')}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <button onClick={() => openConversation(conv)} style={{ background: 'linear-gradient(135deg,#e91e8c,#9b27af)', border: 'none', borderRadius: 8, padding: '5px 14px', color: '#fff', fontWeight: 600, fontSize: '0.78rem', cursor: 'pointer' }}>
                        Aç & Cevapla
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredConvs.length === 0 && (
                  <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Sohbet bulunamadı</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Kullanıcılar Sekmesi */}
        {!loading && tab === 'users' && (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.45)', fontSize: '0.75rem' }}>
                {['ID', 'İç Kullanıcı Adı', 'Görünen Ad', 'Handle', 'Rol', 'Kayıt Tarihi'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem' }}>
                  <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.4)' }}>#{u.id}</td>
                  <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem' }}>{u.username}</td>
                  <td style={{ padding: '10px 12px', fontWeight: 600 }}>{u.display_name || '—'}</td>
                  <td style={{ padding: '10px 12px', color: '#e91e8c', fontWeight: 600 }}>{u.handle ? `@${u.handle}` : '—'}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ background: u.is_admin ? 'rgba(233,30,140,0.2)' : 'rgba(255,255,255,0.06)', color: u.is_admin ? '#e91e8c' : 'rgba(255,255,255,0.6)', borderRadius: 6, padding: '2px 8px', fontSize: '0.72rem', fontWeight: 600 }}>
                      {u.is_admin ? 'Admin' : 'Üye'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', color: 'rgba(255,255,255,0.5)', fontSize: '0.78rem' }}>{new Date(u.created_at).toLocaleString('tr-TR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Botlar Sekmesi */}
        {!loading && tab === 'bots' && (
          <div>
            {/* Filtre araçları */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
                <input value={botSearch} onChange={e => setBotSearch(e.target.value)} placeholder="Ad veya kullanıcı adı ara..." style={{ background: '#1e1e30', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '8px 12px 8px 30px', color: '#fff', fontSize: '0.85rem', outline: 'none', width: 240 }} />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['all', 'female', 'male'] as const).map(g => (
                  <button key={g} onClick={() => setBotGender(g)} style={{
                    background: botGender === g ? (g === 'female' ? '#e91e8c' : g === 'male' ? '#818cf8' : '#444') : 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '6px 14px',
                    color: '#fff', cursor: 'pointer', fontSize: '0.8rem', fontWeight: botGender === g ? 700 : 400,
                  }}>
                    {g === 'all' ? `Tümü (${CREATORS.length})` : g === 'female' ? `♀ Kadın (${CREATORS.filter(c => c.gender === 'female').length})` : `♂ Erkek (${CREATORS.filter(c => c.gender === 'male').length})`}
                  </button>
                ))}
              </div>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', marginLeft: 'auto' }}>
                {filteredBots.length} sonuç
              </span>
            </div>

            {/* Bot grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
              {filteredBots.map(bot => (
                <div
                  key={bot.id}
                  onClick={() => setSelectedBot(bot)}
                  style={{
                    background: '#1a1a26', border: '1px solid rgba(255,255,255,0.07)',
                    borderRadius: 12, padding: '14px', cursor: 'pointer',
                    display: 'flex', gap: 12, alignItems: 'center',
                    transition: 'border-color 0.2s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(233,30,140,0.4)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.07)'; }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <img
                      src={bot.avatar} alt={bot.name}
                      style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${bot.gender === 'female' ? '#e91e8c' : '#818cf8'}` }}
                      onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${bot.username}/52/52`; }}
                    />
                    <span style={{
                      position: 'absolute', bottom: 0, right: 0,
                      background: bot.gender === 'female' ? '#e91e8c' : '#818cf8',
                      borderRadius: '50%', width: 18, height: 18, fontSize: '0.6rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
                      border: '2px solid #1a1a26',
                    }}>
                      {bot.gender === 'female' ? '♀' : '♂'}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {bot.name}
                      {bot.isVerified && <span style={{ color: '#e91e8c', fontSize: '0.7rem' }}>✓</span>}
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.75rem' }}>@{bot.username} · {bot.age} yaş · {bot.city}</div>
                    <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.72rem', marginTop: 2, display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>
                      {bot.bio}
                    </div>
                  </div>
                  <ChevronRight size={16} style={{ color: 'rgba(255,255,255,0.3)', flexShrink: 0 }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tüm Mesajlar Sekmesi */}
        {!loading && tab === 'messages' && (
          <div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {allMessages.slice(0, 100).map(msg => (
                <div key={msg.id} style={{ background: '#1a1a26', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '10px 14px', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ flexShrink: 0 }}>
                    <span style={{ background: msg.is_from_creator ? 'rgba(233,30,140,0.2)' : 'rgba(100,150,255,0.15)', color: msg.is_from_creator ? '#e91e8c' : '#99aaff', borderRadius: 6, padding: '2px 8px', fontSize: '0.68rem', fontWeight: 700 }}>
                      {msg.is_from_creator ? '✨ Creator' : '👤 Kullanıcı'}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', marginBottom: 4 }}>
                      <b style={{ color: 'rgba(255,255,255,0.7)' }}>@{msg.from_username}</b> ↔ <b style={{ color: '#e91e8c' }}>{msg.creator_name}</b> · {new Date(msg.created_at).toLocaleString('tr-TR')}
                    </div>
                    <p style={{ fontSize: '0.85rem', margin: 0, lineHeight: 1.5, wordBreak: 'break-word' }}>{msg.text}</p>
                  </div>
                  <button onClick={() => deleteMsg(msg.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,100,100,0.6)', flexShrink: 0, padding: 4 }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {allMessages.length === 0 && <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.3)', padding: 40 }}>Mesaj bulunamadı</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 6,
  background: 'rgba(255,255,255,0.07)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 8, padding: '7px 14px',
  color: 'rgba(255,255,255,0.8)', cursor: 'pointer',
  fontSize: '0.82rem', fontWeight: 600,
};
