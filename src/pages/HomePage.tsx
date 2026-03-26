import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, MapPin, Calendar, Heart, Image, Lock } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useContent, useUnlockedContent, useUnlockContent, ContentItem, CONTENT_DATA } from '@/hooks/use-content';
import { ContentCard } from '@/components/ContentCard';
import { BottomNav } from '@/components/BottomNav';
import { PaymentModal } from '@/components/PaymentModal';
import { useToast } from '@/hooks/use-toast';

const BASE = import.meta.env.BASE_URL;

const TABS = ['Gönderiler', 'Medya', 'Kilitli'];

export function HomePage() {
  const { currentUser, logoutMutation } = useAuth();
  const { data: contentList = [] } = useContent();
  const { data: unlockedIds = [] } = useUnlockedContent(currentUser?.username);
  const unlockMutation = useUnlockContent();
  const { toast } = useToast();

  const [navTab, setNavTab] = useState('home');
  const [contentTab, setContentTab] = useState(0);
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);
  const [subscribed, setSubscribed] = useState(false);

  const handleUnlockClick = (item: ContentItem) => setSelectedItem(item);

  const handlePaymentConfirm = async () => {
    if (!selectedItem || !currentUser) return;
    try {
      await unlockMutation.mutateAsync({
        username: currentUser.username,
        contentId: selectedItem.id,
      });
      toast({ title: 'Ödeme Başarılı! 🎉', description: 'İçerik başarıyla açıldı.' });
      setSelectedItem(null);
    } catch {
      toast({ title: 'Hata', description: 'Ödeme işlemi başarısız oldu.', variant: 'destructive' });
    }
  };

  const filteredContent = contentList.filter(item => {
    if (contentTab === 0) return true;
    if (contentTab === 1) return item.url;
    if (contentTab === 2) return !item.isFree;
    return true;
  });

  const totalLikes = CONTENT_DATA.reduce((s, c) => s + c.likes, 0);
  const mediaCount = CONTENT_DATA.filter(c => c.url).length;
  const lockedCount = CONTENT_DATA.filter(c => !c.isFree).length;

  if (navTab !== 'home') {
    return (
      <div style={{ minHeight: '100vh', background: 'hsl(240 10% 5%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 80 }}>
        <Lock size={48} color="rgba(255,255,255,0.15)" />
        <p style={{ color: 'rgba(255,255,255,0.4)', marginTop: 16, fontSize: '0.9rem' }}>Çok Yakında</p>
        <button onClick={() => setNavTab('home')} style={{ marginTop: 16, background: '#e91e8c', border: 'none', borderRadius: 20, padding: '8px 20px', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>
          Ana Sayfaya Dön
        </button>
        <BottomNav activeTab={navTab} onChange={setNavTab} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(240 10% 5%)', paddingBottom: 90 }}>

      {/* BANNER */}
      <div style={{ position: 'relative', height: 180, width: '100%' }}>
        <img
          src={`${BASE}images/banner.png`}
          alt="banner"
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(10,10,20,0.85) 100%)' }} />

        {/* Logout */}
        <button
          onClick={() => logoutMutation.mutate()}
          style={{
            position: 'absolute', top: 14, right: 14, zIndex: 10,
            width: 36, height: 36, borderRadius: '50%',
            background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', color: '#fff',
          }}
        >
          <LogOut size={16} />
        </button>
      </div>

      {/* AVATAR + ACTION BUTTONS */}
      <div style={{ padding: '0 16px', marginTop: -50, position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 }}>
          {/* Avatar */}
          <div style={{
            width: 90, height: 90, borderRadius: '50%',
            border: '3px solid hsl(240 10% 5%)',
            overflow: 'hidden', background: '#222', flexShrink: 0,
          }}>
            <img
              src={`${BASE}images/avatar.png`}
              alt="Luna"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => { (e.target as HTMLImageElement).src = 'https://picsum.photos/seed/prv-avatar1/200/200'; }}
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: 8, paddingBottom: 4 }}>
            <button style={{
              background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 20, padding: '7px 16px', color: '#fff',
              fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
            }}>
              💬 Mesaj
            </button>
            <button style={{
              background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 20, padding: '7px 16px', color: '#fff',
              fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
            }}>
              💸 Bahşiş
            </button>
          </div>
        </div>

        {/* Name + Username */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <h1 style={{ fontWeight: 800, fontSize: '1.3rem', color: '#fff', margin: 0 }}>Luna ✨</h1>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <circle cx="9" cy="9" r="9" fill="#1d9bf0" />
              <path d="M5 9l3 3 5-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.85rem', margin: '2px 0 0' }}>@lunastar</p>
        </div>

        {/* Bio */}
        <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: 10 }}>
          İçerik üreticisi • Model • Sanatçı 🎨<br />
          Günlük hayatım ve özel çekimlerim burada 💖<br />
          Abonelerime her gün yeni içerik!
        </p>

        {/* Location & Date */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem' }}>
            <MapPin size={13} /> İstanbul, Türkiye
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem' }}>
            <Calendar size={13} /> Ocak 2024'ten beri
          </span>
        </div>

        {/* Stats */}
        <div style={{
          display: 'flex', gap: 0,
          background: 'hsl(240 10% 8%)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 14, overflow: 'hidden', marginBottom: 14,
        }}>
          {[
            { label: 'Gönderi', value: CONTENT_DATA.length },
            { label: 'Medya', value: mediaCount, icon: <Image size={13} /> },
            { label: 'Kilitli', value: lockedCount, icon: <Lock size={13} /> },
            { label: 'Beğeni', value: Math.round(totalLikes / 1000) + 'K', icon: <Heart size={13} /> },
          ].map((stat, i, arr) => (
            <div key={stat.label} style={{
              flex: 1, textAlign: 'center', padding: '12px 4px',
              borderRight: i < arr.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
            }}>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff' }}>{stat.value}</div>
              <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)', marginTop: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                {stat.icon}{stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* SUBSCRIBE BUTTON */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => setSubscribed(!subscribed)}
          style={{
            width: '100%',
            background: subscribed
              ? 'rgba(255,255,255,0.07)'
              : 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
            border: subscribed ? '1px solid rgba(255,255,255,0.15)' : 'none',
            borderRadius: 14, padding: '15px',
            color: '#fff', fontWeight: 800, fontSize: '1rem',
            cursor: 'pointer', marginBottom: 6,
            boxShadow: subscribed ? 'none' : '0 8px 30px rgba(233,30,140,0.4)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
          }}
        >
          {subscribed ? (
            <span>✅ Abone oldunuz</span>
          ) : (
            <>
              <span>Abone Ol</span>
              <span style={{ fontSize: '0.78rem', fontWeight: 500, opacity: 0.85 }}>
                🪙 500 jeton · İlk ay 250 jeton
              </span>
            </>
          )}
        </motion.button>

        {!subscribed && (
          <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', marginBottom: 18 }}>
            İstediğin zaman iptal edebilirsin
          </p>
        )}
      </div>

      {/* CONTENT TABS */}
      <div style={{
        display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.07)',
        marginBottom: 8, padding: '0 16px',
      }}>
        {TABS.map((tab, i) => (
          <button
            key={tab}
            onClick={() => setContentTab(i)}
            style={{
              flex: 1, background: 'none', border: 'none', cursor: 'pointer',
              padding: '12px 0', fontSize: '0.85rem', fontWeight: contentTab === i ? 700 : 400,
              color: contentTab === i ? '#fff' : 'rgba(255,255,255,0.4)',
              borderBottom: contentTab === i ? '2px solid #e91e8c' : '2px solid transparent',
              transition: 'all 0.2s',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* CONTENT FEED */}
      <div style={{ padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={contentTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {filteredContent.map((item) => {
              const isUnlocked = item.isFree || unlockedIds.includes(item.id);
              return (
                <ContentCard
                  key={item.id}
                  item={item}
                  isUnlocked={isUnlocked}
                  onUnlockClick={handleUnlockClick}
                />
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <BottomNav activeTab={navTab} onChange={setNavTab} />

      <PaymentModal
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        onConfirm={handlePaymentConfirm}
        item={selectedItem}
        isLoading={unlockMutation.isPending}
      />
    </div>
  );
}
