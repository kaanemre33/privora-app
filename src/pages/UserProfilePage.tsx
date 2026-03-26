import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut, Shield, X, Check, Bell, Lock, HelpCircle,
  ChevronRight, ChevronDown, Star, ShieldCheck, Camera, Edit3, AtSign, FileText, Loader2, Save,
  Plus, Trash2, Menu,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getBalance, addCoins, getCoinStats, COIN_PACKAGES, CoinTransaction, getHistory, isFirstPurchase, markFirstPurchase } from '@/lib/coins';
import { getInbox, getUnreadCount } from '@/data/messages';
import { ALL_POSTS, getUnlockedPosts } from '@/data/posts';
import { CREATORS } from '@/data/creators';

interface Props {
  onLogout: () => void;
  onNavigate?: (tab: string) => void;
}

const MATCH_KEY = (u: string) => `privora_matches_${u}`;
const getArr = (k: string): string[] => {
  try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; }
};

const FOLLOWERS_KEY = (u: string) => `privora_followers_${u}`;
const FOLLOWING_KEY = (u: string) => `privora_following_${u}`;
const POSTS_KEY = (u: string) => `privora_posts_count_${u}`;

function getOrInitStat(key: string, min: number, max: number): number {
  try {
    const v = localStorage.getItem(key);
    if (v !== null) return parseInt(v, 10);
    const val = Math.floor(Math.random() * (max - min + 1)) + min;
    localStorage.setItem(key, String(val));
    return val;
  } catch { return min; }
}

export function UserProfilePage({ onLogout, onNavigate }: Props) {
  const { currentUser, logoutMutation, updateProfileMutation } = useAuth();
  const [showCoinShop, setShowCoinShop] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showUnlocked, setShowUnlocked] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [balance, setBalance] = useState(0);
  const [stats, setStats] = useState<ReturnType<typeof getCoinStats> | null>(null);
  const [purchasedId, setPurchasedId] = useState<string | null>(null);
  const [history, setHistory] = useState<CoinTransaction[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photosFileRef = useRef<HTMLInputElement>(null);
  const [profilePhotos, setProfilePhotos] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('privora_profile_photos');
      if (stored) return JSON.parse(stored);
      const legacyGallery = localStorage.getItem('privora_gallery');
      if (legacyGallery) {
        const parsed = JSON.parse(legacyGallery);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const legacy = localStorage.getItem('privora_avatar');
      return legacy ? [legacy] : [];
    } catch { return []; }
  });
  const [photoIndex, setPhotoIndex] = useState(0);
  const [showSupport, setShowSupport] = useState(false);
  const [showHamburger, setShowHamburger] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [notifEnabled, setNotifEnabled] = useState(() => {
    try { return localStorage.getItem('privora_notif') !== 'false'; } catch { return true; }
  });
  const [privateMode, setPrivateMode] = useState(() => {
    try { return localStorage.getItem('privora_private') === 'true'; } catch { return false; }
  });
  const [secureMode, setSecureMode] = useState(() => {
    try { return localStorage.getItem('privora_secure') === 'true'; } catch { return false; }
  });

  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [postsCount, setPostsCount] = useState(0);

  const username = currentUser?.username ?? '';
  const displayName = currentUser?.displayName || currentUser?.handle || username;
  const handle = currentUser?.handle;

  const openEditProfile = () => {
    setEditDisplayName(currentUser?.displayName || '');
    setEditBio(currentUser?.bio || '');
    setEditError('');
    setShowEditProfile(true);
  };

  const saveEditProfile = async () => {
    if (!editDisplayName.trim()) { setEditError('Görünen ad boş olamaz'); return; }
    setEditSaving(true);
    setEditError('');
    try {
      await updateProfileMutation.mutateAsync({
        displayName: editDisplayName.trim(),
        bio: editBio.trim() || undefined,
      });
      setShowEditProfile(false);
    } catch (err) {
      setEditError((err as Error).message);
    }
    setEditSaving(false);
  };

  useEffect(() => {
    if (!username) return;
    refreshData();
    setFollowersCount(getOrInitStat(FOLLOWERS_KEY(username), 0, 0));
    setFollowingCount(getOrInitStat(FOLLOWING_KEY(username), 0, 0));
    setPostsCount(getOrInitStat(POSTS_KEY(username), 0, 0));
  }, [username]);

  const refreshData = () => {
    setBalance(getBalance(username));
    setStats(getCoinStats(username));
    setHistory(getHistory(username).slice(0, 20));
  };

  const handleBuy = (pkg: typeof COIN_PACKAGES[number]) => {
    const firstTime = isFirstPurchase(username);
    const bonus = firstTime ? Math.floor(pkg.coins * 0.2) : pkg.bonus;
    const total = pkg.coins + bonus;
    addCoins(username, total, `${total} Jeton satın alındı (${pkg.label})`);
    if (firstTime) markFirstPurchase(username);
    setPurchasedId(pkg.id);
    setTimeout(() => { setPurchasedId(null); refreshData(); }, 1500);
  };

  const handleLogout = () => { logoutMutation.mutate(); onLogout(); };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.toLowerCase() !== 'hesabımı sil') return;
    try {
      // Token'ı temizlemeden önce al
      const token = localStorage.getItem('privora_token');
      // Backend'e sil isteği gönder (best-effort, bekleme)
      if (token) {
        fetch('/api-server/auth/delete-account', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }
      // Tüm yerel verileri temizle
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) keysToRemove.push(key);
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
      logoutMutation.mutate();
      onLogout();
    } catch {
      // Hata durumunda yine de çıkış yap
      logoutMutation.mutate();
      onLogout();
    }
  };

  const syncPhotos = (photos: string[]) => {
    try {
      localStorage.setItem('privora_profile_photos', JSON.stringify(photos));
      if (photos.length > 0) localStorage.setItem('privora_avatar', photos[0]);
      else localStorage.removeItem('privora_avatar');
    } catch {}
  };

  const handlePhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setProfilePhotos(prev => {
      const remaining = 9 - prev.length;
      const toProcess = files.slice(0, remaining);
      if (!toProcess.length) return prev;
      let loaded = 0;
      const newPhotos: string[] = [];
      toProcess.forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          newPhotos.push(ev.target?.result as string);
          loaded++;
          if (loaded === toProcess.length) {
            setProfilePhotos(p => {
              const updated = [...p, ...newPhotos];
              syncPhotos(updated);
              return updated;
            });
          }
        };
        reader.readAsDataURL(file);
      });
      return prev;
    });
    e.target.value = '';
  };

  const handlePhotoRemove = (idx: number) => {
    setProfilePhotos(prev => {
      const updated = prev.filter((_, i) => i !== idx);
      syncPhotos(updated);
      if (photoIndex >= updated.length) setPhotoIndex(Math.max(0, updated.length - 1));
      return updated;
    });
  };

  const doToggle = (key: string, val: boolean, setter: (v: boolean) => void) => {
    const next = !val;
    setter(next);
    try { localStorage.setItem(key, next.toString()); } catch {}
  };

  if (!currentUser) return null;

  const inbox = getInbox(username);
  const messageCount = inbox.length;
  const unreadCount = getUnreadCount(username);
  const matchCount = getArr(MATCH_KEY(username)).length;
  const initials = (displayName || username).slice(0, 2).toUpperCase();

  const lastTx = history[0];
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklySpent = history
    .filter(tx => tx.type === 'spend' && tx.ts > weekAgo)
    .reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div style={{ minHeight: '100vh', background: '#F5EFE8', paddingBottom: 100 }}>

      {/* Hidden file inputs */}
      <input
        ref={photosFileRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handlePhotoAdd}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handlePhotoAdd}
      />

      {/* ══════════════ PROFİL DÜZENLEME MODALİ ══════════════ */}
      <AnimatePresence>
        {showEditProfile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 9999,
              background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)',
              display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
            }}
            onClick={(e) => { if (e.target === e.currentTarget) setShowEditProfile(false); }}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              style={{
                background: '#12001f',
                border: '1px solid rgba(233,30,140,0.2)',
                borderRadius: '24px 24px 0 0',
                padding: '24px 20px 40px',
                width: '100%', maxWidth: 480,
              }}
            >
              {/* Handle bar */}
              <div style={{ width: 40, height: 4, background: 'rgba(255,255,255,0.2)', borderRadius: 2, margin: '0 auto 20px' }} />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                <h3 style={{ color: '#fff', fontWeight: 800, fontSize: '1.2rem', margin: 0 }}>Profili Düzenle</h3>
                <button onClick={() => setShowEditProfile(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)' }}>
                  <X size={22} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Aktif profil fotoğrafı önizleme */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 4 }}>
                  <div
                    style={{
                      width: 64, height: 64, borderRadius: '50%',
                      background: profilePhotos.length > 0 ? 'transparent' : 'linear-gradient(135deg,#e91e8c,#9b27af)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden', flexShrink: 0,
                      border: '2px solid rgba(233,30,140,0.5)',
                    }}
                  >
                    {profilePhotos.length > 0
                      ? <img src={profilePhotos[0]} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#fff' }}>{initials}</span>
                    }
                  </div>
                  <div>
                    <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', margin: '0 0 2px' }}>
                      İlk fotoğraf aktif profil fotoğrafıdır
                    </p>
                    <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem', marginTop: 0 }}>JPG, PNG — max 5MB</p>
                  </div>
                </div>

                {/* Görünen Ad */}
                <div>
                  <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Görünen Ad *
                  </label>
                  <input
                    type="text"
                    value={editDisplayName}
                    onChange={e => setEditDisplayName(e.target.value.slice(0, 50))}
                    placeholder="Adın ve soyadın"
                    style={{
                      width: '100%', padding: '12px 14px', boxSizing: 'border-box',
                      background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 10, color: '#fff', fontSize: '0.95rem', outline: 'none',
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'rgba(233,30,140,0.6)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
                  />
                </div>

                {/* Kullanıcı Adı (readonly) */}
                {handle && (
                  <div>
                    <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Kullanıcı Adı <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.68rem', fontWeight: 400 }}>(değiştirilemez)</span>
                    </label>
                    <div style={{
                      width: '100%', padding: '12px 14px', boxSizing: 'border-box',
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 10, color: 'rgba(255,255,255,0.4)', fontSize: '0.95rem',
                      display: 'flex', alignItems: 'center', gap: 6,
                    }}>
                      <AtSign size={14} /> @{handle}
                    </div>
                  </div>
                )}

                {/* Bio */}
                <div>
                  <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Hakkında
                  </label>
                  <textarea
                    value={editBio}
                    onChange={e => setEditBio(e.target.value.slice(0, 200))}
                    placeholder="Kendini kısaca tanıt..."
                    rows={3}
                    style={{
                      width: '100%', padding: '12px 14px', boxSizing: 'border-box',
                      background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 10, color: '#fff', fontSize: '0.9rem', outline: 'none',
                      resize: 'none', fontFamily: 'inherit', lineHeight: 1.5,
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'rgba(233,30,140,0.6)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
                  />
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.72rem', textAlign: 'right', marginTop: 2 }}>{editBio.length}/200</p>
                </div>

                {/* Profil Fotoğraflarım */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Camera size={14} /> Profil Fotoğraflarım
                    </label>
                    <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.28)' }}>
                      {profilePhotos.length}/9
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {profilePhotos.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative', aspectRatio: '1', borderRadius: 10, overflow: 'hidden', border: idx === 0 ? '2px solid rgba(233,30,140,0.7)' : '1px solid rgba(255,255,255,0.1)' }}>
                        <img src={src} alt={`profil ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        {idx === 0 && (
                          <div style={{
                            position: 'absolute', bottom: 0, left: 0, right: 0,
                            background: 'linear-gradient(transparent,rgba(233,30,140,0.8))',
                            padding: '6px 4px 4px',
                            fontSize: '0.55rem', fontWeight: 800, color: '#fff', textAlign: 'center',
                          }}>AKTİF</div>
                        )}
                        <button
                          onClick={() => handlePhotoRemove(idx)}
                          style={{
                            position: 'absolute', top: 4, right: 4,
                            background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: '50%',
                            width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', color: '#fca5a5',
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                    {profilePhotos.length < 9 && (
                      <button
                        onClick={() => photosFileRef.current?.click()}
                        style={{
                          aspectRatio: '1', borderRadius: 10, border: '1.5px dashed rgba(233,30,140,0.4)',
                          background: 'rgba(233,30,140,0.05)', cursor: 'pointer',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: 4, color: 'rgba(233,30,140,0.7)',
                        }}
                      >
                        <Plus size={20} />
                        <span style={{ fontSize: '0.65rem', fontWeight: 600 }}>Ekle</span>
                      </button>
                    )}
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.7rem', marginTop: 6 }}>
                    İlk fotoğraf aktif profil fotoğrafı olur · max 9 fotoğraf
                  </p>
                </div>

                {editError && (
                  <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 8, padding: '10px 14px', color: '#fca5a5', fontSize: '0.82rem' }}>
                    {editError}
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={saveEditProfile}
                  disabled={editSaving || !editDisplayName.trim()}
                  style={{
                    width: '100%', padding: '15px',
                    background: (editSaving || !editDisplayName.trim()) ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg,#e91e8c,#7c3aed)',
                    border: 'none', borderRadius: 12, color: '#fff',
                    fontSize: '1rem', fontWeight: 700, cursor: (editSaving || !editDisplayName.trim()) ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    boxShadow: (!editSaving && editDisplayName.trim()) ? '0 6px 24px rgba(233,30,140,0.35)' : 'none',
                  }}
                >
                  {editSaving ? <><Loader2 size={16} className="animate-spin" /> Kaydediliyor...</> : <><Save size={16} /> Değişiklikleri Kaydet</>}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══════════════ INSTAGRAM-STYLE PROFILE HEADER ══════════════ */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        padding: '52px 20px 0',
        background: 'linear-gradient(170deg,#FDEEF7 0%,#F5EFE8 50%,#EEE6F8 100%)',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
      }}>
        <div style={{ position: 'absolute', top: -60, left: -60, width: 240, height: 240, borderRadius: '50%', background: 'rgba(233,30,140,0.08)', filter: 'blur(80px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -40, right: -30, width: 180, height: 180, borderRadius: '50%', background: 'rgba(155,39,175,0.08)', filter: 'blur(70px)', pointerEvents: 'none' }} />

        {/* Hamburger menu button — top right */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowHamburger(true)}
          style={{
            position: 'absolute', top: 54, right: 20, zIndex: 10,
            width: 38, height: 38, borderRadius: 12,
            background: 'rgba(255,255,255,0.7)',
            border: '1px solid rgba(0,0,0,0.08)',
            boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Menu size={18} color="#555577" />
        </motion.button>

        {/* Edit profile button — just left of hamburger */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={openEditProfile}
          style={{
            position: 'absolute', top: 54, right: 66, zIndex: 10,
            width: 38, height: 38, borderRadius: 12,
            background: 'rgba(255,255,255,0.7)',
            border: '1px solid rgba(0,0,0,0.08)',
            boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Edit3 size={16} color="#555577" />
        </motion.button>

        {/* Row: SwipeableAvatar left + 3-column Instagram stats right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, position: 'relative', zIndex: 1 }}>
          {/* Swipeable Avatar */}
          <SwipeableAvatar
            photos={profilePhotos}
            index={photoIndex}
            setIndex={setPhotoIndex}
            initials={initials}
            onAddPhoto={() => fileInputRef.current?.click()}
            onDeletePhoto={handlePhotoRemove}
          />

          {/* 3-column stats: Gönderi | Takipçi | Takip */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-around', paddingRight: 96 }}>
            {[
              { label: 'Gönderi', value: postsCount },
              { label: 'Takipçi', value: followersCount },
              { label: 'Takip', value: followingCount },
            ].map((stat, i) => (
              <div key={stat.label} style={{ textAlign: 'center', flex: 1, borderRight: i < 2 ? '1px solid rgba(0,0,0,0.08)' : 'none' }}>
                <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#1C1A2E', lineHeight: 1, letterSpacing: '-0.02em' }}>
                  {stat.value >= 1000 ? `${(stat.value / 1000).toFixed(1)}B` : stat.value}
                </div>
                <div style={{ fontSize: '0.65rem', color: '#9898B0', marginTop: 3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Name / handle / bio / badges */}
        <div style={{ marginTop: 14, position: 'relative', zIndex: 1 }}>
          <h2 style={{ fontWeight: 900, fontSize: '1.15rem', color: '#1C1A2E', margin: '0 0 2px', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
            {displayName}
          </h2>
          <p style={{ fontSize: '0.78rem', color: '#9898B0', margin: '0 0 6px' }}>
            {handle ? `@${handle}` : `@${username}`}
          </p>
          {currentUser.bio && (
            <p style={{ fontSize: '0.82rem', color: '#555577', margin: '0 0 8px', lineHeight: 1.5 }}>
              {currentUser.bio}
            </p>
          )}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            <span style={badge('#22c55e', 'rgba(34,197,94,0.13)')}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e', display: 'inline-block', flexShrink: 0 }} />
              Aktif
            </span>
            <span style={badge('#e91e8c', 'rgba(233,30,140,0.13)')}>
              <Star size={9} /> Premium
            </span>
            {currentUser.isAdmin && (
              <span style={badge('#f59e0b', 'rgba(245,158,11,0.13)')}>
                <Shield size={9} /> Admin
              </span>
            )}
          </div>
        </div>

        {/* Full-width Profili Düzenle button */}
        <div style={{ position: 'relative', zIndex: 1, paddingBottom: 20 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={openEditProfile}
            style={{
              width: '100%', padding: '12px',
              background: 'rgba(255,255,255,0.8)',
              border: '1px solid rgba(0,0,0,0.1)',
              borderRadius: 12,
              color: '#1C1A2E', fontWeight: 700, fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              boxSizing: 'border-box',
            }}
          >
            <Edit3 size={15} color="#E91E8C" /> Profili Düzenle
          </motion.button>
        </div>
      </div>

      {/* ══════════════ İSTATİSTİKLER ══════════════ */}
      <div style={{ padding: '16px 16px 0' }}>
        <SectionLabel>İstatistikler</SectionLabel>
        <div style={{
          background: '#FFFFFF',
          border: '1px solid rgba(0,0,0,0.06)',
          borderRadius: 20, padding: '16px',
          boxShadow: '0 2px 16px rgba(0,0,0,0.05)',
        }}>
          {/* 4 stat squares */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
            {([
              { label: 'Jeton', value: balance.toLocaleString(), emoji: '🪙', color: '#E91E8C', onClick: () => setShowCoinShop(true) },
              { label: 'Eşleşme', value: matchCount, emoji: '💘', color: '#22c55e', onClick: () => onNavigate?.('discover') },
              { label: 'Beğeni', value: stats?.unlockCount ?? 0, emoji: '❤️', color: '#E91E8C', onClick: undefined },
              { label: 'Harcama', value: `${weeklySpent}`, emoji: '💸', color: '#f59e0b', onClick: () => setShowHistory(true) },
            ] as const).map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.28 }}
                whileTap={s.onClick ? { scale: 0.92 } : {}}
                onClick={s.onClick}
                style={{
                  background: '#F9F5F2',
                  border: '1px solid rgba(0,0,0,0.05)',
                  borderRadius: 16, padding: '12px 4px 10px', textAlign: 'center',
                  cursor: s.onClick ? 'pointer' : 'default',
                }}
              >
                <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>{s.emoji}</div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: s.color, lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: '0.57rem', color: '#9898B0', marginTop: 3, fontWeight: 600, lineHeight: 1.3 }}>{s.label}</div>
              </motion.div>
            ))}
          </div>

          {/* Jeton buy button */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowCoinShop(true)}
            style={{
              width: '100%', background: 'linear-gradient(135deg,#E91E8C,#9B27AF)',
              border: 'none',
              borderRadius: 12, padding: '12px',
              color: '#fff', fontWeight: 800, fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxSizing: 'border-box',
              boxShadow: '0 4px 16px rgba(233,30,140,0.3)',
            }}
          >
            🪙 Jeton Satın Al
          </motion.button>
        </div>
      </div>

      {/* ══════════════ HIZLI İŞLEMLER ══════════════ */}
      <div style={{ padding: '16px 16px 0' }}>
        <SectionLabel>İşlemler</SectionLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowHistory(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '16px 16px', background: '#FFFFFF',
              border: '1px solid rgba(0,0,0,0.06)',
              borderRadius: 16, cursor: 'pointer',
              WebkitTapHighlightColor: 'transparent',
              textAlign: 'left', width: '100%',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span style={{ fontSize: '1.4rem', lineHeight: 1, flexShrink: 0 }}>📋</span>
            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1C1A2E', flex: 1 }}>Jeton Geçmişi</span>
            <ChevronRight size={16} color="#AAAAAA" />
          </motion.button>
        </div>
      </div>

      <p style={{ textAlign: 'center', fontSize: '0.65rem', color: '#CCBBBB', margin: '20px 0 0' }}>
        Privora v1.0 • 🔐 Gizlilik Korumalı
      </p>

      {/* ══════════════ HAMBURGER MENU DRAWER ══════════════ */}
      <AnimatePresence>
        {showHamburger && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowHamburger(false)}
            style={{
              position: 'fixed', inset: 0, zIndex: 10000,
              background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)',
            }}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              onClick={e => e.stopPropagation()}
              style={{
                position: 'absolute', top: 0, right: 0, bottom: 0,
                width: '82%', maxWidth: 340,
                background: '#F5EFE8',
                borderLeft: '1px solid rgba(0,0,0,0.08)',
                display: 'flex', flexDirection: 'column',
                overflowY: 'auto',
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '52px 20px 20px', borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
                <h3 style={{ margin: 0, color: '#1C1A2E', fontWeight: 900, fontSize: '1.1rem' }}>Menü</h3>
                <button
                  onClick={() => setShowHamburger(false)}
                  style={{ background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 10, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                >
                  <X size={16} color="#555577" />
                </button>
              </div>

              {/* Settings section */}
              <div style={{ padding: '20px 16px 0' }}>
                <p style={{ fontWeight: 700, fontSize: '0.72rem', color: '#9898B0', margin: '0 0 10px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Ayarlar</p>
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.06)', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
                  <SettingToggle
                    icon={<Lock size={16} color="#9b27af" />}
                    iconBg="rgba(155,39,175,0.15)"
                    label="Gizlilik"
                    sub={privateMode ? 'Profilin gizli görünüyor' : 'Profilin herkese açık'}
                    active={privateMode}
                    toggleColor="#9b27af"
                    onToggle={() => doToggle('privora_private', privateMode, setPrivateMode)}
                    divider
                  />
                  <SettingToggle
                    icon={<Bell size={16} color="#e91e8c" />}
                    iconBg="rgba(233,30,140,0.15)"
                    label="Bildirimler"
                    sub={notifEnabled ? 'Push bildirimler açık' : 'Push bildirimler kapalı'}
                    active={notifEnabled}
                    toggleColor="#e91e8c"
                    onToggle={() => doToggle('privora_notif', notifEnabled, setNotifEnabled)}
                    divider
                  />
                  <SettingToggle
                    icon={<ShieldCheck size={16} color="#3b82f6" />}
                    iconBg="rgba(59,130,246,0.15)"
                    label="Güvenlik"
                    sub={secureMode ? 'İki adımlı doğrulama açık' : 'İki adımlı doğrulama kapalı'}
                    active={secureMode}
                    toggleColor="#3b82f6"
                    onToggle={() => doToggle('privora_secure', secureMode, setSecureMode)}
                    divider
                  />
                  <SettingRow
                    icon={<HelpCircle size={16} color="#6b7280" />}
                    iconBg="rgba(107,114,128,0.14)"
                    label="Destek"
                    sub="SSS ve iletişim"
                    onClick={() => { setShowHamburger(false); setShowSupport(true); }}
                  />
                </div>
              </div>

              {/* Logout */}
              <div style={{ padding: '16px 16px 0' }}>
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <motion.div
                    whileTap={{ scale: 0.99 }}
                    onClick={handleLogout}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', cursor: 'pointer' }}
                  >
                    <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, background: 'rgba(239,68,68,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <LogOut size={18} color="#ef4444" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.9rem', color: '#ef4444', margin: 0 }}>Çıkış Yap</p>
                      <p style={{ fontSize: '0.7rem', color: 'rgba(239,68,68,0.55)', margin: '2px 0 0' }}>Hesabından güvenli çıkış yap</p>
                    </div>
                    <ChevronRight size={16} color="rgba(239,68,68,0.4)" />
                  </motion.div>
                </div>
              </div>

              {/* Delete Account */}
              <div style={{ padding: '10px 16px 0' }}>
                <div style={{ background: '#FFFFFF', border: '1px solid rgba(239,68,68,0.1)', borderRadius: 20, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <motion.div
                    whileTap={{ scale: 0.99 }}
                    onClick={() => { setShowHamburger(false); setDeleteConfirmText(''); setShowDeleteConfirm(true); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', cursor: 'pointer' }}
                  >
                    <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, background: 'rgba(127,29,29,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Trash2 size={18} color="#ef4444" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.9rem', color: '#ef4444', margin: 0 }}>Hesabı Sil</p>
                      <p style={{ fontSize: '0.7rem', color: 'rgba(239,68,68,0.45)', margin: '2px 0 0' }}>Tüm verilerin kalıcı olarak silinir</p>
                    </div>
                    <ChevronRight size={16} color="rgba(239,68,68,0.3)" />
                  </motion.div>
                </div>
              </div>

              <div style={{ flex: 1 }} />
              <p style={{ textAlign: 'center', fontSize: '0.63rem', color: '#CCBBBB', padding: '16px 0 32px' }}>
                Privora v1.0 • 🔐 Gizlilik Korumalı
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ══════════════ MODALS ══════════════ */}
      <AnimatePresence>
        {showCoinShop && (
          <CoinShopModal
            balance={balance}
            purchasedId={purchasedId}
            onBuy={handleBuy}
            onClose={() => { setShowCoinShop(false); refreshData(); }}
            username={username}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHistory && (
          <HistoryModal
            history={history}
            onClose={() => setShowHistory(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showUnlocked && (
          <UnlockedContentModal
            username={username}
            onClose={() => setShowUnlocked(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPreview && (
          <ProfilePreviewModal
            currentUser={currentUser}
            profilePhoto={profilePhotos[0] ?? null}
            balance={balance}
            stats={stats}
            matchCount={matchCount}
            messageCount={messageCount}
            unreadCount={unreadCount}
            privateMode={privateMode}
            onClose={() => setShowPreview(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSupport && <SupportModal onClose={() => setShowSupport(false)} />}
      </AnimatePresence>

      {/* ── Delete Account Confirmation Modal ── */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0, zIndex: 9000,
              background: 'rgba(0,0,0,0.85)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: '0 24px',
            }}
            onClick={(e) => { if (e.target === e.currentTarget) { setShowDeleteConfirm(false); } }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 30 }}
              style={{
                background: 'linear-gradient(180deg, #1a0010 0%, #120008 100%)',
                border: '1.5px solid rgba(239,68,68,0.25)',
                borderRadius: 24, padding: '28px 24px', width: '100%', maxWidth: 380,
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <div style={{
                  width: 56, height: 56, borderRadius: 18,
                  background: 'rgba(239,68,68,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 14px',
                }}>
                  <Trash2 size={26} color="#ef4444" />
                </div>
                <h3 style={{ margin: '0 0 8px', color: '#fff', fontSize: '1.1rem', fontWeight: 800 }}>
                  Hesabı Kalıcı Olarak Sil
                </h3>
                <p style={{ margin: 0, color: 'rgba(255,255,255,0.5)', fontSize: '0.82rem', lineHeight: 1.6 }}>
                  Bu işlem geri alınamaz. Tüm verileriniz, jetonlarınız ve içerikleriniz kalıcı olarak silinecektir.
                </p>
              </div>

              <div style={{
                background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.15)',
                borderRadius: 14, padding: '14px 16px', marginBottom: 18,
              }}>
                <p style={{ margin: '0 0 10px', color: 'rgba(255,255,255,0.55)', fontSize: '0.78rem' }}>
                  Onaylamak için aşağıya <strong style={{ color: '#ef4444' }}>hesabımı sil</strong> yazın:
                </p>
                <input
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  placeholder="hesabımı sil"
                  style={{
                    width: '100%', background: 'rgba(255,255,255,0.06)',
                    border: '1.5px solid rgba(239,68,68,0.2)',
                    borderRadius: 10, padding: '12px 14px',
                    color: '#fff', fontSize: '0.9rem',
                    outline: 'none', boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  style={{
                    flex: 1, background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 14, padding: '13px',
                    color: 'rgba(255,255,255,0.6)', fontWeight: 700,
                    fontSize: '0.88rem', cursor: 'pointer',
                  }}
                >
                  İptal
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleteConfirmText.toLowerCase() !== 'hesabımı sil'}
                  style={{
                    flex: 1,
                    background: deleteConfirmText.toLowerCase() === 'hesabımı sil'
                      ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                      : 'rgba(239,68,68,0.2)',
                    border: 'none',
                    borderRadius: 14, padding: '13px',
                    color: deleteConfirmText.toLowerCase() === 'hesabımı sil'
                      ? '#fff' : 'rgba(239,68,68,0.35)',
                    fontWeight: 800, fontSize: '0.88rem',
                    cursor: deleteConfirmText.toLowerCase() === 'hesabımı sil' ? 'pointer' : 'not-allowed',
                    transition: 'all 0.2s',
                  }}
                >
                  Hesabı Sil
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Sub-components
═══════════════════════════════════════════════ */

function SwipeableAvatar({
  photos, index, setIndex, initials, onAddPhoto, onDeletePhoto,
}: {
  photos: string[];
  index: number;
  setIndex: (i: number) => void;
  initials: string;
  onAddPhoto: () => void;
  onDeletePhoto: (idx: number) => void;
}) {
  const touchStartX = useRef<number | null>(null);
  const clampedIndex = photos.length > 0 ? Math.min(index, photos.length - 1) : 0;
  const currentPhoto = photos[clampedIndex] ?? null;

  const goNext = () => {
    if (photos.length > 1) setIndex((clampedIndex + 1) % photos.length);
  };
  const goPrev = () => {
    if (photos.length > 1) setIndex((clampedIndex - 1 + photos.length) % photos.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 20) {
      if (diff > 0) goNext(); else goPrev();
    }
    touchStartX.current = null;
  };

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <div
        style={{
          width: 78, height: 78, borderRadius: '50%',
          background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
          padding: 3,
          boxShadow: '0 0 0 5px rgba(233,30,140,0.14), 0 0 40px rgba(233,30,140,0.5)',
          position: 'relative', cursor: 'pointer',
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={() => {
          if (photos.length === 0) onAddPhoto();
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={clampedIndex}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            style={{
              width: '100%', height: '100%', borderRadius: '50%',
              background: currentPhoto ? 'transparent' : 'linear-gradient(135deg,#1a003a,#2d0060)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.8rem', fontWeight: 900, color: '#fff',
              border: '2.5px solid #080010',
              overflow: 'hidden',
            }}
          >
            {currentPhoto
              ? <img src={currentPhoto} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
              : initials}
          </motion.div>
        </AnimatePresence>

        {/* Left tap zone (navigate prev) */}
        {photos.length > 1 && (
          <div
            onClick={e => { e.stopPropagation(); goPrev(); }}
            style={{ position: 'absolute', left: 3, top: 3, bottom: 3, width: '45%', borderRadius: '50% 0 0 50%', zIndex: 2, cursor: 'pointer' }}
          />
        )}
        {/* Right tap zone (navigate next) */}
        {photos.length > 1 && (
          <div
            onClick={e => { e.stopPropagation(); goNext(); }}
            style={{ position: 'absolute', right: 3, top: 3, bottom: 3, width: '45%', borderRadius: '0 50% 50% 0', zIndex: 2, cursor: 'pointer' }}
          />
        )}

        {/* Online dot */}
        <div style={{
          position: 'absolute', bottom: 4, right: 4, zIndex: 3,
          width: 15, height: 15, borderRadius: '50%',
          background: '#22c55e', border: '2.5px solid #080010',
          boxShadow: '0 0 8px rgba(34,197,94,0.9)',
        }} />
      </div>

      {/* Camera add button — always visible, bottom-right of avatar ring */}
      <button
        onClick={e => { e.stopPropagation(); onAddPhoto(); }}
        style={{
          position: 'absolute', bottom: 2, right: -4,
          background: 'rgba(233,30,140,0.9)', border: '1.5px solid #080010',
          borderRadius: '50%', width: 22, height: 22,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', zIndex: 5, boxShadow: '0 2px 8px rgba(233,30,140,0.5)',
        }}
        title="Fotoğraf ekle"
      >
        <Camera size={11} color="#fff" />
      </button>

      {/* Delete current photo button — bottom-left of avatar ring, only when photo exists */}
      {photos.length > 0 && (
        <button
          onClick={e => { e.stopPropagation(); onDeletePhoto(clampedIndex); }}
          style={{
            position: 'absolute', bottom: 2, left: -4,
            background: 'rgba(239,68,68,0.9)', border: '1.5px solid #080010',
            borderRadius: '50%', width: 22, height: 22,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 5, boxShadow: '0 2px 8px rgba(239,68,68,0.5)',
          }}
          title="Fotoğrafı sil"
        >
          <Trash2 size={10} color="#fff" />
        </button>
      )}

      {/* Dot indicators */}
      {photos.length > 1 && (
        <div style={{
          position: 'absolute', bottom: -10, left: '50%', transform: 'translateX(-50%)',
          display: 'flex', gap: 3, alignItems: 'center',
        }}>
          {photos.map((_, i) => (
            <div
              key={i}
              onClick={() => setIndex(i)}
              style={{
                width: i === clampedIndex ? 6 : 4,
                height: i === clampedIndex ? 6 : 4,
                borderRadius: '50%',
                background: i === clampedIndex ? '#e91e8c' : 'rgba(255,255,255,0.35)',
                transition: 'all 0.2s',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            />
          ))}
        </div>
      )}

      {/* Photo counter badge */}
      {photos.length > 1 && (
        <div style={{
          position: 'absolute', top: -4, right: -4,
          background: 'rgba(233,30,140,0.9)', borderRadius: 8,
          padding: '1px 5px', fontSize: '0.58rem', fontWeight: 800, color: '#fff',
          border: '1.5px solid #080010', lineHeight: 1.4, zIndex: 4,
        }}>
          {clampedIndex + 1}/{photos.length}
        </div>
      )}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontWeight: 700, fontSize: '0.75rem',
      color: '#9898B0',
      margin: '0 0 10px',
      letterSpacing: '0.1em', textTransform: 'uppercase',
    }}>
      {children}
    </p>
  );
}

function SettingToggle({
  icon, iconBg, label, sub, active, toggleColor, onToggle, divider,
}: {
  icon: React.ReactNode; iconBg: string; label: string; sub: string;
  active: boolean; toggleColor: string; onToggle: () => void; divider?: boolean;
}) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px',
        borderBottom: divider ? '1px solid rgba(0,0,0,0.06)' : 'none',
        cursor: 'pointer',
      }}
    >
      <div style={{ width: 38, height: 38, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#1C1A2E', margin: 0 }}>{label}</p>
        <p style={{ fontSize: '0.7rem', color: '#9898B0', margin: '2px 0 0' }}>{sub}</p>
      </div>
      <Toggle active={active} color={toggleColor} />
    </div>
  );
}

function SettingRow({
  icon, iconBg, label, sub, onClick,
}: {
  icon: React.ReactNode; iconBg: string; label: string; sub: string; onClick?: () => void;
}) {
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '15px 16px', cursor: 'pointer' }}>
      <div style={{ width: 38, height: 38, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#1C1A2E', margin: 0 }}>{label}</p>
        <p style={{ fontSize: '0.7rem', color: '#9898B0', margin: '2px 0 0' }}>{sub}</p>
      </div>
      <ChevronRight size={16} color="#CCBBBB" />
    </div>
  );
}

function Toggle({ active, color }: { active: boolean; color: string }) {
  return (
    <div style={{
      width: 48, height: 27, borderRadius: 14,
      background: active ? color : 'rgba(0,0,0,0.08)',
      position: 'relative', flexShrink: 0,
      transition: 'background 0.25s ease',
      border: `1.5px solid ${active ? color : 'rgba(0,0,0,0.1)'}`,
    }}>
      <div style={{
        position: 'absolute', top: 2.5, left: active ? 21 : 2.5,
        width: 18, height: 18, borderRadius: '50%',
        background: '#fff',
        boxShadow: '0 1px 4px rgba(0,0,0,0.25)',
        transition: 'left 0.25s ease',
      }} />
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Coin Shop Modal
═══════════════════════════════════════════════ */

function CoinShopModal({ balance, purchasedId, onBuy, onClose, username }: {
  balance: number;
  purchasedId: string | null;
  onBuy: (pkg: typeof COIN_PACKAGES[number]) => void;
  onClose: () => void;
  username: string;
}) {
  const firstTime = isFirstPurchase(username);
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 60,
        background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)',
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: 320, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 320, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        style={{
          background: 'linear-gradient(160deg,#12001e,#1c0038)',
          borderTopLeftRadius: 30, borderTopRightRadius: 30,
          padding: '8px 20px 52px',
          border: '1px solid rgba(255,255,255,0.1)',
          maxHeight: '85vh', overflowY: 'auto',
        }}
      >
        <div style={{ width: 44, height: 5, borderRadius: 5, background: 'rgba(255,255,255,0.18)', margin: '12px auto 20px' }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <h3 style={{ fontWeight: 900, fontSize: '1.3rem', color: '#fff', margin: 0 }}>🪙 Jeton Satın Al</h3>
          <button
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 10, padding: '7px', cursor: 'pointer' }}
          >
            <X size={18} color="rgba(255,255,255,0.6)" />
          </button>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.82rem', marginBottom: firstTime ? 8 : 22 }}>
          Mevcut bakiye: <strong style={{ color: '#e91e8c' }}>{balance.toLocaleString()} 🪙</strong>
        </p>
        {firstTime && (
          <div style={{
            background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.35)',
            borderRadius: 14, padding: '10px 14px', marginBottom: 18,
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <span style={{ fontSize: '1.2rem' }}>🎁</span>
            <div>
              <p style={{ fontWeight: 800, fontSize: '0.82rem', color: '#22c55e', margin: 0 }}>İlk Alım Bonusu!</p>
              <p style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)', margin: '2px 0 0' }}>İlk satın alımında +%20 ücretsiz jeton</p>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {COIN_PACKAGES.map(pkg => {
            const isBought = purchasedId === pkg.id;
            const isPopular = (pkg as any).popular;
            const displayCoins = firstTime ? pkg.coins + Math.floor(pkg.coins * 0.2) : pkg.coins;
            return (
              <motion.button
                key={pkg.id}
                whileTap={{ scale: 0.97 }}
                onClick={() => !isBought && onBuy(pkg)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '16px 18px', borderRadius: 20, cursor: isBought ? 'default' : 'pointer',
                  background: isPopular
                    ? 'linear-gradient(135deg,rgba(233,30,140,0.18),rgba(155,39,175,0.18))'
                    : 'rgba(255,255,255,0.05)',
                  border: `2px solid ${isPopular ? 'rgba(233,30,140,0.6)' : 'rgba(255,255,255,0.08)'}`,
                  position: 'relative', overflow: 'hidden', boxSizing: 'border-box',
                }}
              >
                {isPopular && (
                  <div style={{
                    position: 'absolute', top: 0, right: 0,
                    background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
                    padding: '4px 14px', borderBottomLeftRadius: 12,
                    fontSize: '0.62rem', fontWeight: 800, color: '#fff',
                  }}>
                    POPÜLER
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 52, height: 52, borderRadius: 16,
                    background: `${pkg.color}20`, border: `1.5px solid ${pkg.color}50`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem',
                  }}>
                    🪙
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ fontWeight: 900, fontSize: '1.1rem', color: '#fff', margin: 0, lineHeight: 1.2 }}>
                      {displayCoins.toLocaleString()} Jeton
                      {firstTime && (
                        <span style={{ fontSize: '0.7rem', color: '#22c55e', fontWeight: 700, marginLeft: 7 }}>
                          +%20
                        </span>
                      )}
                    </p>
                    <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.74rem', margin: '3px 0 0' }}>{pkg.label} paketi</p>
                  </div>
                </div>
                <div>
                  {isBought ? (
                    <motion.div
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      style={{
                        width: 44, height: 44, borderRadius: '50%',
                        background: '#22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 0 20px rgba(34,197,94,0.6)',
                      }}
                    >
                      <Check size={22} color="#fff" />
                    </motion.div>
                  ) : (
                    <div style={{
                      background: pkg.color,
                      borderRadius: 14, padding: '9px 14px',
                      color: '#fff', fontWeight: 900, fontSize: '0.9rem',
                      boxShadow: `0 4px 14px ${pkg.color}60`,
                      textAlign: 'center', minWidth: 68,
                    }}>
                      ₺{pkg.price.toFixed(0)}
                    </div>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        <p style={{ textAlign: 'center', fontSize: '0.68rem', color: 'rgba(255,255,255,0.18)', marginTop: 18 }}>
          Jetonlar iade edilemez. Premium içerik platformu.
        </p>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   History Modal
═══════════════════════════════════════════════ */

function HistoryModal({ history, onClose }: { history: CoinTransaction[]; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 60,
        background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)',
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: 300, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 300, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        style={{
          background: 'linear-gradient(160deg,#12001e,#1c0038)',
          borderTopLeftRadius: 30, borderTopRightRadius: 30,
          padding: '8px 20px 52px',
          border: '1px solid rgba(255,255,255,0.1)',
          maxHeight: '75vh', display: 'flex', flexDirection: 'column',
        }}
      >
        <div style={{ width: 44, height: 5, borderRadius: 5, background: 'rgba(255,255,255,0.18)', margin: '12px auto 20px', flexShrink: 0 }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexShrink: 0 }}>
          <h3 style={{ fontWeight: 900, fontSize: '1.2rem', color: '#fff', margin: 0 }}>📋 Satın Alma Geçmişi</h3>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 10, padding: '7px', cursor: 'pointer' }}>
            <X size={18} color="rgba(255,255,255,0.6)" />
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1 }}>
          {history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.3)', fontSize: '0.88rem' }}>
              Henüz işlem yok
            </div>
          ) : (
            <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 18, overflow: 'hidden' }}>
              {history.map((tx, i) => (
                <div key={tx.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px',
                  borderBottom: i < history.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                    background: tx.type === 'earn' ? 'rgba(34,197,94,0.15)' : 'rgba(233,30,140,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1rem',
                  }}>
                    {tx.type === 'earn' ? '➕' : '➖'}
                  </div>
                  <span style={{ flex: 1, fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.4 }}>{tx.reason}</span>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: tx.type === 'earn' ? '#22c55e' : '#e91e8c', flexShrink: 0 }}>
                    {tx.type === 'earn' ? '+' : '-'}{tx.amount} 🪙
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   Unlocked Content Modal
═══════════════════════════════════════════════ */

function UnlockedContentModal({ username, onClose }: { username: string; onClose: () => void }) {
  const unlockedIds = getUnlockedPosts(username);
  const unlockedPosts = ALL_POSTS.filter(p => unlockedIds.includes(p.id) && p.imageUrl);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 60,
        background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(12px)',
        display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ y: 340, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 340, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        style={{
          background: 'linear-gradient(160deg,#0e001a,#180030)',
          borderTopLeftRadius: 28, borderTopRightRadius: 28,
          border: '1px solid rgba(255,255,255,0.08)',
          maxHeight: '88vh', display: 'flex', flexDirection: 'column',
        }}
      >
        {/* Handle */}
        <div style={{ width: 44, height: 5, borderRadius: 5, background: 'rgba(255,255,255,0.18)', margin: '12px auto 0', flexShrink: 0 }} />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px 12px', flexShrink: 0 }}>
          <div>
            <h3 style={{ fontWeight: 900, fontSize: '1.2rem', color: '#fff', margin: 0 }}>🔓 Açılan İçerikler</h3>
            <p style={{ fontSize: '0.74rem', color: 'rgba(255,255,255,0.35)', margin: '3px 0 0' }}>
              {unlockedPosts.length} içerik erişilebilir
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 10, padding: '7px', cursor: 'pointer' }}>
            <X size={18} color="rgba(255,255,255,0.6)" />
          </button>
        </div>

        {/* Content grid */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '0 16px 40px' }}>
          {unlockedPosts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '50px 20px', color: 'rgba(255,255,255,0.3)' }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>🔒</div>
              <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'rgba(255,255,255,0.5)', margin: '0 0 6px' }}>Henüz açılan içerik yok</p>
              <p style={{ fontSize: '0.78rem' }}>Keşfet sekmesinde içeriklerin kilidini açabilirsin</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 4 }}>
              {unlockedPosts.map(post => {
                const creator = CREATORS.find(c => c.id === post.creatorId);
                return (
                  <div
                    key={post.id}
                    data-protected="true"
                    style={{ borderRadius: 16, overflow: 'hidden', position: 'relative', background: '#1a0030' }}
                  >
                    {/* Protected image wrapper */}
                    <div
                      style={{ position: 'relative', paddingTop: '133%' }}
                      onContextMenu={e => e.preventDefault()}
                    >
                      <img
                        src={post.imageUrl}
                        alt=""
                        draggable={false}
                        style={{
                          position: 'absolute', inset: 0, width: '100%', height: '100%',
                          objectFit: 'cover',
                          WebkitUserSelect: 'none',
                          userSelect: 'none',
                          pointerEvents: 'none',
                        }}
                        onDragStart={e => e.preventDefault()}
                      />
                      {/* Watermark overlay */}
                      <div style={{
                        position: 'absolute', inset: 0,
                        background: 'linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.7) 100%)',
                        display: 'flex', alignItems: 'flex-end',
                        pointerEvents: 'none',
                      }}>
                        {/* Diagonal watermark */}
                        <div style={{
                          position: 'absolute', inset: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          overflow: 'hidden',
                          pointerEvents: 'none',
                        }}>
                          <span style={{
                            fontSize: '0.6rem', fontWeight: 700,
                            color: 'rgba(255,255,255,0.12)',
                            transform: 'rotate(-35deg)',
                            letterSpacing: '0.12em',
                            textTransform: 'uppercase',
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                          }}>
                            {username} • PRIVORA • {username} • PRIVORA
                          </span>
                        </div>
                        {/* Creator info */}
                        <div style={{ padding: '8px 10px', width: '100%' }}>
                          <p style={{ fontWeight: 700, fontSize: '0.72rem', color: '#fff', margin: 0, lineHeight: 1.2 }}>
                            {creator?.name ?? ''}
                          </p>
                          <p style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.55)', margin: '1px 0 0' }}>
                            {post.timeAgo}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* DRM notice */}
        <div style={{ padding: '10px 20px 20px', flexShrink: 0 }}>
          <p style={{ textAlign: 'center', fontSize: '0.65rem', color: 'rgba(255,255,255,0.2)', margin: 0 }}>
            🔐 Bu içerikler DRM koruması altındadır. İndirme, ekran görüntüsü ve kayıt yasaktır.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   Profile Preview Modal
═══════════════════════════════════════════════ */

interface PreviewProps {
  currentUser: { username: string; displayName?: string; email?: string } | null;
  profilePhoto: string | null;
  balance: number;
  stats: ReturnType<typeof getCoinStats> | null;
  matchCount: number;
  messageCount: number;
  unreadCount: number;
  privateMode: boolean;
  onClose: () => void;
}

function ProfilePreviewModal({
  currentUser, profilePhoto, stats, matchCount, privateMode, onClose,
}: PreviewProps) {
  const username = currentUser?.username ?? '';
  const displayName = currentUser?.displayName || username;
  const initials = username.slice(0, 2).toUpperCase();
  const memberYear = new Date().getFullYear();
  const score = (stats?.unlockCount ?? 0) * 10 + matchCount * 5;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 70,
        background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(18px)',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '0 20px',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* ── "Preview mode" badge top ── */}
      <motion.div
        initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        style={{
          position: 'absolute', top: 56, left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 20, padding: '6px 16px',
          display: 'flex', alignItems: 'center', gap: 6,
          zIndex: 10, whiteSpace: 'nowrap',
        }}
      >
        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          👁️ Profil Önizlemesi
        </span>
      </motion.div>

      {/* ── Swipe card ── */}
      <motion.div
        initial={{ scale: 0.82, opacity: 0, y: 40 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.88, opacity: 0, y: 30 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        style={{
          position: 'relative',
          width: '100%', maxWidth: 340,
          aspectRatio: '9/18',
          maxHeight: 'calc(100svh - 220px)',
          borderRadius: 28,
          overflow: 'hidden',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.08)',
        }}
      >
        {/* ── Full photo or gradient placeholder ── */}
        {profilePhoto ? (
          <img
            src={profilePhoto}
            alt=""
            draggable={false}
            style={{
              position: 'absolute', inset: 0, width: '100%', height: '100%',
              objectFit: 'cover', display: 'block', userSelect: 'none', pointerEvents: 'none',
            }}
          />
        ) : (
          /* Gradient avatar when no photo */
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(160deg,#3d0066 0%,#1a003a 40%,#0a001a 100%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
          }}>
            {/* Big initials circle */}
            <div style={{
              width: 110, height: 110, borderRadius: '50%',
              background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 60px rgba(233,30,140,0.5)',
            }}>
              <span style={{ fontSize: '2.8rem', fontWeight: 900, color: '#fff' }}>{initials}</span>
            </div>
            <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', fontWeight: 600 }}>
              Fotoğraf yüklenmedi
            </span>
          </div>
        )}

        {/* ── Bottom gradient ── */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to top, rgba(0,0,0,0.97) 0%, rgba(0,0,0,0.55) 38%, transparent 68%)',
          pointerEvents: 'none',
        }} />

        {/* ── Top badges ── */}
        <div style={{
          position: 'absolute', top: 16, left: 16, right: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          {/* Online */}
          <div style={{
            background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(34,197,94,0.4)',
            borderRadius: 20, padding: '4px 10px',
            display: 'flex', alignItems: 'center', gap: 5,
          }}>
            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e' }} />
            <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#22c55e' }}>Çevrimiçi</span>
          </div>
          {/* Privacy */}
          {privateMode && (
            <div style={{
              background: 'rgba(155,39,175,0.35)', backdropFilter: 'blur(8px)',
              border: '1px solid rgba(155,39,175,0.5)',
              borderRadius: 20, padding: '4px 10px',
            }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#e879f9' }}>🔒 Gizli</span>
            </div>
          )}
        </div>

        {/* ── Score badge (top right when not private) ── */}
        {!privateMode && (
          <div style={{
            position: 'absolute', top: 16, right: 16,
            background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,215,0,0.3)',
            borderRadius: 20, padding: '4px 10px',
          }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#fbbf24' }}>⭐ {score}</span>
          </div>
        )}

        {/* ── Creator info bottom ── */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '18px 20px 22px',
        }}>
          {/* Name row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontWeight: 900, fontSize: '1.45rem', color: '#fff' }}>{displayName}</span>
          </div>

          {/* Username + city */}
          <p style={{ color: 'rgba(255,255,255,0.52)', fontSize: '0.8rem', margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 5 }}>
            @{username}
            <span style={{ color: 'rgba(255,255,255,0.25)' }}>·</span>
            📍 Türkiye
          </p>

          {/* Bio */}
          <p style={{
            color: 'rgba(255,255,255,0.75)', fontSize: '0.82rem', margin: '0 0 12px', lineHeight: 1.45,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>
            Privora üyesiyim ✨ Harika içerikler keşfetmeye devam!
          </p>

          {/* Tags row */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            {[
              { label: `💘 ${matchCount} Eşleşme`, col: '#e91e8c' },
              { label: `🔓 ${stats?.unlockCount ?? 0} İçerik`, col: '#22c55e' },
              { label: `🗓️ ${memberYear}`, col: '#818cf8' },
            ].map(t => (
              <span key={t.label} style={{
                background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 20, padding: '4px 10px',
                fontSize: '0.7rem', fontWeight: 700, color: 'rgba(255,255,255,0.85)',
              }}>{t.label}</span>
            ))}
          </div>

          {/* Disabled action buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, opacity: 0.55 }}>
            <div style={{
              background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)',
              borderRadius: 14, padding: '11px 0', textAlign: 'center',
            }}>
              <span style={{ fontWeight: 800, fontSize: '0.8rem', color: '#fff' }}>❌ Geç</span>
            </div>
            <div style={{
              background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
              borderRadius: 14, padding: '11px 0', textAlign: 'center',
            }}>
              <span style={{ fontWeight: 800, fontSize: '0.8rem', color: '#fff' }}>💚 Beğen</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Close button & hint ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{ marginTop: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}
      >
        <button
          onClick={onClose}
          style={{
            background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: 16, padding: '10px 28px', cursor: 'pointer',
            fontWeight: 800, fontSize: '0.82rem', color: 'rgba(255,255,255,0.7)',
          }}
        >
          Kapat
        </button>
        <p style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.2)', margin: 0, textAlign: 'center' }}>
          Diğer kullanıcılar seni böyle görür
        </p>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   Badge helper
═══════════════════════════════════════════════ */

function badge(color: string, bg: string): React.CSSProperties {
  return {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    background: bg, border: `1px solid ${color}40`,
    borderRadius: 20, padding: '5px 12px',
    fontSize: '0.7rem', fontWeight: 700, color,
  };
}

/* ═══════════════════════════════════════════════
   Support Modal
═══════════════════════════════════════════════ */

const FAQ_ITEMS = [
  {
    q: 'Jeton (coin) sistemi nasıl çalışır?',
    a: 'Jetonları profil sayfasındaki "Jeton Al" butonundan satın alabilirsin. Her içerik kilidini açmak 20 jeton harcatır. Kayıt olduğunda hesabına 100 jeton hoş geldin bonusu yüklenur.',
  },
  {
    q: 'İçerik oluşturucuya nasıl abone olunur?',
    a: 'İlgilendiğin içerik oluşturucunun profiline git ve "Abone Ol" butonuna bas. Aylık abonelik jetonla değil, ayrı bir ücretle gerçekleşir. Abonelik dilediğin zaman iptal edilebilir.',
  },
  {
    q: 'Hesabım güvende mi?',
    a: 'Evet. Tüm veriler şifreli olarak saklanır. Ödeme işlemleri 256-bit SSL ile korunur. Profilini gizli moda alarak yalnızca abonelerinin görmesini sağlayabilirsin.',
  },
  {
    q: 'İçerik şikayeti nasıl bildiririm?',
    a: 'Her içerik veya profil sayfasında "Şikayet Et" seçeneği bulunur. Ekibimiz 24 saat içinde inceleyerek gerekli işlemi uygular.',
  },
  {
    q: 'Satın aldığım jetonlar iade edilir mi?',
    a: 'Kullanılmamış jetonlar satın alma tarihinden itibaren 7 gün içinde iade edilebilir. Kullanılmış jetonlar için iade yapılmaz. İade için destek@privora.com adresine yazabilirsin.',
  },
  {
    q: 'Hesabımı nasıl silebilirim?',
    a: 'Hesap silme işlemi için destek@privora.com adresine "HESAP SİL" başlığıyla e-posta gönder. İşlem 3 iş günü içinde tamamlanır ve tüm veriler kalıcı olarak silinir.',
  },
  {
    q: 'Eşleşme nasıl çalışır?',
    a: 'Eşleş bölümünde sağa kaydırarak beğeni, sola kaydırarak geç diyebilirsin. Karşılıklı beğeni olduğunda eşleşme gerçekleşir ve mesajlaşma başlar.',
  },
  {
    q: 'Profilimi kimler görebilir?',
    a: 'Varsayılan olarak tüm kullanıcılar profilini görebilir. Ayarlar > Gizlilik bölümünden "Gizli Mod"u açarsan profilini yalnızca abonelerin görebilir.',
  },
];

function SupportModal({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'faq' | 'contact'>('faq');
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [legalView, setLegalView] = useState<'privacy' | 'terms' | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
        display: 'flex', flexDirection: 'column',
      }}
    >
      <motion.div
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(180deg, #120020 0%, #0a0010 100%)',
          display: 'flex', flexDirection: 'column',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '18px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: 4 }}>
            <X size={22} />
          </button>
          <div>
            <h2 style={{ margin: 0, fontWeight: 900, fontSize: '1.1rem', color: '#fff' }}>Destek Merkezi</h2>
            <p style={{ margin: 0, fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)' }}>SSS ve iletişim</p>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', padding: '14px 20px 0', gap: 10, flexShrink: 0 }}>
          {(['faq', 'contact'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                flex: 1, padding: '10px', borderRadius: 12, border: 'none', fontWeight: 700,
                fontSize: '0.85rem', cursor: 'pointer',
                background: activeTab === tab ? 'rgba(233,30,140,0.2)' : 'rgba(255,255,255,0.06)',
                color: activeTab === tab ? '#f9a8d4' : 'rgba(255,255,255,0.4)',
                borderBottom: activeTab === tab ? '2px solid #e91e8c' : '2px solid transparent',
              }}
            >
              {tab === 'faq' ? '❓ Sık Sorulan Sorular' : '📬 İletişim'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 20px' }}>
          {activeTab === 'faq' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {FAQ_ITEMS.map((item, i) => (
                <div
                  key={i}
                  onClick={() => setOpenIdx(openIdx === i ? null : i)}
                  style={{
                    background: 'rgba(255,255,255,0.05)', border: openIdx === i ? '1px solid rgba(233,30,140,0.3)' : '1px solid rgba(255,255,255,0.07)',
                    borderRadius: 14, overflow: 'hidden', cursor: 'pointer',
                    transition: 'border-color 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px' }}>
                    <span style={{ flex: 1, fontWeight: 600, fontSize: '0.88rem', color: '#fff', lineHeight: 1.4 }}>{item.q}</span>
                    <motion.div animate={{ rotate: openIdx === i ? 180 : 0 }} transition={{ duration: 0.2 }}>
                      <ChevronDown size={16} color="rgba(255,255,255,0.35)" />
                    </motion.div>
                  </div>
                  <AnimatePresence>
                    {openIdx === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <p style={{ margin: 0, padding: '0 16px 14px', color: 'rgba(255,255,255,0.55)', fontSize: '0.82rem', lineHeight: 1.6 }}>
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* E-posta */}
              <div style={{ background: 'rgba(233,30,140,0.08)', border: '1px solid rgba(233,30,140,0.2)', borderRadius: 16, padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(233,30,140,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>📧</div>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>E-posta Desteği</p>
                    <p style={{ margin: '2px 0 0', color: 'rgba(255,255,255,0.4)', fontSize: '0.72rem' }}>Yanıt süresi: 24 saat içinde</p>
                  </div>
                </div>
                <a href="mailto:destek@privora.com" style={{ display: 'block', padding: '10px 14px', background: 'rgba(233,30,140,0.15)', borderRadius: 10, color: '#f9a8d4', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', textAlign: 'center' }}>
                  destek@privora.com
                </a>
              </div>

              {/* Discord */}
              <div style={{ background: 'rgba(88,101,242,0.08)', border: '1px solid rgba(88,101,242,0.2)', borderRadius: 16, padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(88,101,242,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem' }}>💬</div>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>Discord Topluluğu</p>
                    <p style={{ margin: '2px 0 0', color: 'rgba(255,255,255,0.4)', fontSize: '0.72rem' }}>Canlı destek ve duyurular</p>
                  </div>
                </div>
                <a href="https://discord.gg/privora" target="_blank" rel="noreferrer" style={{ display: 'block', padding: '10px 14px', background: 'rgba(88,101,242,0.15)', borderRadius: 10, color: '#818cf8', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', textAlign: 'center' }}>
                  discord.gg/privora
                </a>
              </div>

              {/* Twitter / X */}
              <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1rem', color: '#fff' }}>𝕏</div>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>Twitter / X</p>
                    <p style={{ margin: '2px 0 0', color: 'rgba(255,255,255,0.4)', fontSize: '0.72rem' }}>Güncel haberler ve duyurular</p>
                  </div>
                </div>
                <a href="https://x.com/PrivoraApp" target="_blank" rel="noreferrer" style={{ display: 'block', padding: '10px 14px', background: 'rgba(255,255,255,0.07)', borderRadius: 10, color: 'rgba(255,255,255,0.7)', fontWeight: 700, fontSize: '0.88rem', textDecoration: 'none', textAlign: 'center' }}>
                  @PrivoraApp
                </a>
              </div>

              {/* Çalışma saatleri */}
              <div style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.18)', borderRadius: 16, padding: '16px' }}>
                <p style={{ margin: '0 0 10px', fontWeight: 700, color: '#4ade80', fontSize: '0.85rem' }}>🕐 Destek Saatleri</p>
                {[
                  ['Pazartesi – Cuma', '09:00 – 22:00'],
                  ['Cumartesi', '10:00 – 18:00'],
                  ['Pazar', 'Kapalı'],
                ].map(([day, hours]) => (
                  <div key={day} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem' }}>{day}</span>
                    <span style={{ color: '#fff', fontWeight: 600, fontSize: '0.8rem' }}>{hours}</span>
                  </div>
                ))}
              </div>

              {/* Yasal */}
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setLegalView('privacy')} style={{ flex: 1, padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 10, color: 'rgba(255,255,255,0.55)', fontSize: '0.75rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', fontWeight: 600 }}>
                  🔒 Gizlilik Politikası
                </button>
                <button onClick={() => setLegalView('terms')} style={{ flex: 1, padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: 10, color: 'rgba(255,255,255,0.55)', fontSize: '0.75rem', textAlign: 'center', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', fontWeight: 600 }}>
                  📋 Kullanım Şartları
                </button>
              </div>

              <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: '0.7rem', margin: '4px 0 0' }}>
                Privora v1.0 · © 2025 Privora Inc.
              </p>
            </div>
          )}
        </div>

        {/* ── Legal sub-panel (slides in from right) ── */}
        <AnimatePresence>
          {legalView && (
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(180deg, #120020 0%, #0a0010 100%)',
                display: 'flex', flexDirection: 'column',
                zIndex: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '18px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
                <button onClick={() => setLegalView(null)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: 4, display: 'flex' }}>
                  <ChevronDown size={22} style={{ transform: 'rotate(90deg)' }} />
                </button>
                <div>
                  <h2 style={{ margin: 0, fontWeight: 900, fontSize: '1.05rem', color: '#fff' }}>
                    {legalView === 'privacy' ? '🔒 Gizlilik Politikası' : '📋 Kullanım Şartları'}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)' }}>Son güncelleme: 1 Ocak 2025</p>
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
                {legalView === 'privacy' ? <PrivacyPolicyContent /> : <TermsContent />}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════
   Privacy Policy Content
═══════════════════════════════════════════════ */
function PrivacyPolicyContent() {
  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div style={{ marginBottom: 22 }}>
      <h3 style={{ margin: '0 0 8px', color: '#f9a8d4', fontSize: '0.92rem', fontWeight: 800 }}>{title}</h3>
      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', lineHeight: 1.7 }}>{children}</div>
    </div>
  );
  const P = ({ children }: { children: React.ReactNode }) => <p style={{ margin: '0 0 8px' }}>{children}</p>;
  const Li = ({ children }: { children: React.ReactNode }) => <li style={{ marginBottom: 4 }}>{children}</li>;

  return (
    <div>
      <Section title="1. Giriş">
        <P>Privora ("biz", "şirket") olarak kişisel verilerinizin güvenliğini en yüksek önceliğimiz olarak görüyoruz. Bu Gizlilik Politikası, platformumuzu kullanırken hangi verilerin toplandığını, nasıl kullanıldığını ve haklarınızın neler olduğunu açıklamaktadır.</P>
        <P>Platformumuzu kullanarak bu politikayı kabul etmiş sayılırsınız.</P>
      </Section>

      <Section title="2. Toplanan Veriler">
        <P><strong style={{ color: '#fff' }}>Hesap Bilgileri:</strong></P>
        <ul style={{ paddingLeft: 18, margin: '0 0 8px' }}>
          <Li>Ad, kullanıcı adı ve e-posta adresi</Li>
          <Li>Profil fotoğrafı ve biyografi</Li>
          <Li>Google hesap kimliği (Google ile giriş yapılırsa)</Li>
        </ul>
        <P><strong style={{ color: '#fff' }}>Kullanım Verileri:</strong></P>
        <ul style={{ paddingLeft: 18, margin: '0 0 8px' }}>
          <Li>Uygulama içi hareketler ve tercihler</Li>
          <Li>Eşleşme ve beğeni geçmişi</Li>
          <Li>Satın alınan jeton ve kilit açılan içerikler</Li>
          <Li>IP adresi ve cihaz bilgisi</Li>
        </ul>
        <P><strong style={{ color: '#fff' }}>Ödeme Bilgileri:</strong></P>
        <ul style={{ paddingLeft: 18, margin: '0 0 8px' }}>
          <Li>Ödeme işlemleri üçüncü taraf güvenli ödeme sağlayıcıları aracılığıyla yapılır; kart bilgileriniz sunucularımızda saklanmaz.</Li>
        </ul>
      </Section>

      <Section title="3. Verilerin Kullanımı">
        <P>Topladığımız veriler şu amaçlarla kullanılır:</P>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Hesabınızı oluşturmak ve yönetmek</Li>
          <Li>Kişiselleştirilmiş içerik ve eşleşme önerileri sunmak</Li>
          <Li>Güvenlik ve dolandırıcılık önleme</Li>
          <Li>Yasal yükümlülükleri yerine getirmek</Li>
          <Li>Platform iyileştirme ve hata ayıklama</Li>
          <Li>Destek taleplerinizi yanıtlamak</Li>
        </ul>
      </Section>

      <Section title="4. Verilerin Paylaşımı">
        <P>Kişisel verileriniz hiçbir koşulda üçüncü taraflarla ticari amaçla satılmaz. Verileriniz yalnızca şu durumlarda paylaşılabilir:</P>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Yasal zorunluluk (mahkeme kararı, savcılık talebi vb.)</Li>
          <Li>Hizmet altyapısı sağlayıcıları (sunucu, ödeme, analitik — gizlilik sözleşmesi kapsamında)</Li>
          <Li>Açık rızanızın bulunduğu durumlar</Li>
        </ul>
      </Section>

      <Section title="5. Veri Güvenliği">
        <P>Verileriniz aşağıdaki güvenlik önlemleriyle korunmaktadır:</P>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Tüm veri aktarımları 256-bit SSL/TLS şifrelemesi ile korunur</Li>
          <Li>Veritabanı erişimi yalnızca yetkilendirilmiş personelle sınırlıdır</Li>
          <Li>Şifreler kriptografik hash ile saklanır; düz metin olarak tutulmaz</Li>
          <Li>Düzenli güvenlik denetimleri gerçekleştirilir</Li>
        </ul>
      </Section>

      <Section title="6. Çerezler ve Yerel Depolama">
        <P>Platform, oturum yönetimi ve kullanıcı tercihlerini saklamak amacıyla tarayıcı çerezleri ve yerel depolama kullanır. Bu teknolojiler üçüncü taraflarla paylaşılmaz. Tarayıcı ayarlarınızdan çerezleri devre dışı bırakabilirsiniz; ancak bu bazı özelliklerin çalışmamasına yol açabilir.</P>
      </Section>

      <Section title="7. Kullanıcı Hakları">
        <P>KVKK kapsamında aşağıdaki haklara sahipsiniz:</P>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li><strong style={{ color: '#fff' }}>Erişim:</strong> Sakladığımız verilerinizi talep edebilirsiniz</Li>
          <Li><strong style={{ color: '#fff' }}>Düzeltme:</strong> Yanlış verilerin güncellenmesini isteyebilirsiniz</Li>
          <Li><strong style={{ color: '#fff' }}>Silme:</strong> Hesabınızın ve verilerinizin silinmesini talep edebilirsiniz</Li>
          <Li><strong style={{ color: '#fff' }}>İtiraz:</strong> Belirli veri işleme faaliyetlerine itiraz edebilirsiniz</Li>
          <Li><strong style={{ color: '#fff' }}>Taşınabilirlik:</strong> Verilerinizin makine okunabilir formatta verilmesini isteyebilirsiniz</Li>
        </ul>
        <P style={{ marginTop: 8 }}>Haklarınızı kullanmak için: <span style={{ color: '#f9a8d4' }}>destek@privora.com</span></P>
      </Section>

      <Section title="8. Veri Saklama Süresi">
        <P>Hesabınız aktif olduğu sürece verileriniz saklanır. Hesap silme talebinden itibaren 30 gün içinde tüm kişisel verileriniz kalıcı olarak silinir. Yasal zorunluluklar gerektiriyorsa bazı veriler daha uzun süre saklanabilir.</P>
      </Section>

      <Section title="9. Politika Değişiklikleri">
        <P>Bu politikada yapılacak önemli değişiklikler, e-posta veya uygulama bildirimi aracılığıyla size duyurulacaktır. Değişiklikler yayınlandıktan sonra platformu kullanmaya devam etmeniz yeni politikayı kabul ettiğiniz anlamına gelir.</P>
      </Section>

      <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.72rem', textAlign: 'center', marginTop: 24 }}>
        Privora Inc. · destek@privora.com · Son güncelleme: 1 Ocak 2025
      </p>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   Terms of Service Content
═══════════════════════════════════════════════ */
function TermsContent() {
  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div style={{ marginBottom: 22 }}>
      <h3 style={{ margin: '0 0 8px', color: '#f9a8d4', fontSize: '0.92rem', fontWeight: 800 }}>{title}</h3>
      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.82rem', lineHeight: 1.7 }}>{children}</div>
    </div>
  );
  const P = ({ children }: { children: React.ReactNode }) => <p style={{ margin: '0 0 8px' }}>{children}</p>;
  const Li = ({ children }: { children: React.ReactNode }) => <li style={{ marginBottom: 4 }}>{children}</li>;

  return (
    <div>
      <Section title="1. Genel Koşullar">
        <P>Bu Kullanım Şartları, Privora platformuna erişim ve kullanım koşullarını düzenler. Platformu kullanarak bu şartları kabul etmiş sayılırsınız. Kabul etmiyorsanız platformu kullanmamanızı tavsiye ederiz.</P>
      </Section>

      <Section title="2. Yaş Sınırı">
        <P>Privora, sosyal içerik paylaşımı ve creator ekonomisi için tasarlanmış bir platformdur. Platformu kullanmak için en az <strong style={{ color: '#fff' }}>13 yaşında</strong> olmanız gerekmektedir. 13-17 yaş arasındaki kullanıcıların platformu ebeveyn veya vasi gözetiminde kullanması önerilir. Yaşınızı yanlış beyan ederek hesap açmanız tespit edildiğinde hesabınız kapatılabilir.</P>
      </Section>

      <Section title="3. Hesap Yükümlülükleri">
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Gerçek ve doğru bilgilerle kayıt olunmalıdır</Li>
          <Li>Hesap güvenliğinden kullanıcı sorumludur; şifrenizi kimseyle paylaşmayın</Li>
          <Li>Başkası adına hesap açılamaz</Li>
          <Li>Tek kişiye ait yalnızca bir hesap açılabilir</Li>
          <Li>Hesap başkasına devredilemez veya satılamaz</Li>
        </ul>
      </Section>

      <Section title="4. Kabul Edilebilir Kullanım">
        <P>Platformu kullanırken aşağıdaki kurallara uymakla yükümlüsünüz:</P>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Diğer kullanıcılara saygılı davranılması</Li>
          <Li>Doğru ve yanıltıcı olmayan içerik paylaşılması</Li>
          <Li>Gizlilik politikasına uyulması</Li>
          <Li>Ticari amaçlı spam içerik gönderilmemesi</Li>
          <Li>Platform güvenliğini tehdit eden eylemlerde bulunulmaması</Li>
        </ul>
      </Section>

      <Section title="5. Yasaklı İçerikler">
        <P>Aşağıdaki içerikler kesinlikle yasaktır:</P>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Küçükleri içeren her türlü içerik</Li>
          <Li>Şiddet, nefret söylemi veya taciz içeren paylaşımlar</Li>
          <Li>Başkasının rızası olmadan paylaşılan içerikler (rıza dışı müstehcen görüntü)</Li>
          <Li>Sahte kimlik, dolandırıcılık veya aldatmaya yönelik içerikler</Li>
          <Li>Telif hakkı ihlali içeren materyaller</Li>
          <Li>Kötü amaçlı yazılım veya bağlantı</Li>
        </ul>
        <P>İhlal tespit edildiğinde içerik kaldırılır, hesap askıya alınır ve gerekli hâllerde yetkili makamlara bildirim yapılır.</P>
      </Section>

      <Section title="6. Jeton ve Ödeme Koşulları">
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <Li>Satın alınan jetonların geçerlilik süresi yoktur</Li>
          <Li>Jetonlar nakit paraya çevrilemez</Li>
          <Li>Kullanılmamış jetonlar satın alma tarihinden itibaren 7 gün içinde iade edilebilir</Li>
          <Li>Kullanılmış jetonlar iade edilmez</Li>
          <Li>Abonelik iptalleri bir sonraki faturalandırma döneminde geçerli olur; mevcut dönem ücretleri iade edilmez</Li>
          <Li>Fiyatlar önceden bildirilerek değiştirilebilir</Li>
        </ul>
      </Section>

      <Section title="7. Fikri Mülkiyet">
        <P>Platforma yüklediğiniz içeriklerin fikri mülkiyet hakları size aittir. Ancak içeriği platforma yükleyerek Privora'ya dünya genelinde, telifsiz, alt lisanslanabilir bir lisans vermiş sayılırsınız.</P>
        <P>Privora logosu, arayüzü ve tüm özgün içerikleri Privora Inc.'e aittir. İzinsiz kopyalanamaz veya dağıtılamaz.</P>
      </Section>

      <Section title="8. Sorumluluk Reddi">
        <P>Privora, kullanıcıların birbirine karşı eylemlerinden, üçüncü taraf bağlantılarından veya platform kesintilerinden kaynaklanan doğrudan ya da dolaylı zararlardan sorumlu değildir. Platform "olduğu gibi" sunulmaktadır.</P>
      </Section>

      <Section title="9. Hesap Askıya Alma ve Fesih">
        <P>Kullanım şartlarını ihlal ettiğiniz tespit edildiğinde hesabınız önceden uyarı yapılmaksızın askıya alınabilir veya kalıcı olarak kapatılabilir. Ciddi ihlallerde (örn. küçüklere zarar verme) yasal mercilere bildirim yapılır.</P>
      </Section>

      <Section title="10. Uyuşmazlık Çözümü">
        <P>Bu şartlardan doğan uyuşmazlıklarda Türkiye Cumhuriyeti hukuku geçerlidir. Uyuşmazlıklar önce arabuluculuk yoluyla çözülmeye çalışılır; çözüme kavuşturulamazsa İstanbul mahkemeleri yetkilidir.</P>
      </Section>

      <Section title="11. Değişiklikler">
        <P>Bu şartlar zaman zaman güncellenebilir. Önemli değişiklikler 30 gün önceden bildirilir. Güncelleme sonrası platformu kullanmaya devam etmeniz yeni şartları kabul ettiğiniz anlamına gelir.</P>
      </Section>

      <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.72rem', textAlign: 'center', marginTop: 24 }}>
        Privora Inc. · destek@privora.com · Son güncelleme: 1 Ocak 2025
      </p>
    </div>
  );
}
