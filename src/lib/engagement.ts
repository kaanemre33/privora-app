// ─── Engagement / Notification Engine ────────────────────────────────────────
// Drives fake notifications, auto-messages, and coin pressure events.

import { CREATORS } from '@/data/creators';

export type NotifType = 'message' | 'content' | 'like' | 'match' | 'coin' | 'bonus';

export interface AppNotification {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  avatar?: string;
  creatorId?: string;
  action?: 'messages' | 'explore' | 'match' | 'profile';
  ts: number;
}

// ── Event bus (CustomEvent on window) ─────────────────────────────────────────
export const NOTIF_EVENT = 'privora:notification';
export const INBOX_UPDATE_EVENT = 'privora:inbox_update';

export function pushNotification(n: Omit<AppNotification, 'id' | 'ts'>) {
  const notif: AppNotification = { ...n, id: `n_${Date.now()}_${Math.random()}`, ts: Date.now() };
  window.dispatchEvent(new CustomEvent(NOTIF_EVENT, { detail: notif }));
  // Also persist
  saveNotification(notif);
}

// ── Persistent store ──────────────────────────────────────────────────────────
const NOTIFS_KEY = (u: string) => `privora_notifs_${u}`;

export function saveNotification(n: AppNotification, username = '') {
  const key = NOTIFS_KEY(username || '_global');
  try {
    const existing: AppNotification[] = JSON.parse(localStorage.getItem(key) || '[]');
    existing.unshift(n);
    localStorage.setItem(key, JSON.stringify(existing.slice(0, 50)));
  } catch {}
}

export function getNotifications(username: string): AppNotification[] {
  try {
    return JSON.parse(localStorage.getItem(NOTIFS_KEY(username)) || '[]');
  } catch { return []; }
}

export function clearNotifications(username: string) {
  localStorage.removeItem(NOTIFS_KEY(username));
}

// ── Auto-message templates ────────────────────────────────────────────────────
const AUTO_MESSAGES_REGULAR = [
  'Seni düşünüyordum 💭 Nasılsın?',
  'Bu gece ne yapıyorsun? 🌙',
  'Seninle daha çok konuşmak istiyorum 🥰',
  'Beni özledin mi? 😘',
  'Yeni fotoğraflar yükledim, görmek ister misin? 📸',
  'Bugün çok güzel bir gün geçirdim, seninle paylaşmak istedim ✨',
  'Sana düşündüğümü söylemeden edemedim 💕',
  'Hey! Az önce seni düşündüm 👀',
  'Nasıl gidiyor? Seni merak ettim 🌸',
  'Bu akşam yeni bir şeyler hazırladım 🎁',
];

const AUTO_MESSAGES_COIN_PRESSURE = [
  '🔒 Sana özel bir içerik hazırladım... Görmek ister misin?',
  '🔥 Dün çektiğim fotoğraflara bak, ama kilitli — açmak ister misin?',
  '💋 Sadece sana özel bir video var, ama kilidi açman gerekiyor...',
  '🎁 Sürpriz içerik seni bekliyor! Kilit aç ve gör 🔓',
  '👀 Bugünkü özel çekim kilitli... 20 jetonla görebilirsin',
  '✨ Premium içeriklerime bakabilirsin, sadece biraz jeton lazım 😉',
];

const NOTIFICATION_TEMPLATES: Array<() => Omit<AppNotification, 'id' | 'ts'>> = [
  () => {
    const c = randomCreator();
    return { type: 'message', title: `${c.name} sana yazdı 💬`, body: 'Mesajını görmek için tıkla', avatar: c.avatar, creatorId: c.id, action: 'messages' };
  },
  () => {
    const c = randomCreator();
    return { type: 'content', title: `${c.name} yeni içerik yükledi 🔥`, body: 'Kaçırmadan keşfet!', avatar: c.avatar, creatorId: c.id, action: 'explore' };
  },
  () => ({ type: 'like', title: 'Biri seni beğendi ❤️', body: 'Eşleşme sayfasına git ve kim olduğunu öğren!', action: 'match' }),
  () => ({ type: 'match', title: 'Yeni eşleşmen var! 💘', body: 'Ona şimdi mesaj at, bekliyor...', action: 'match' }),
  () => {
    const c = randomCreator();
    return { type: 'coin', title: `${c.name}: "Kilidi açar mısın?" 🔒`, body: 'Özel içeriği görmek için jeton harca', avatar: c.avatar, creatorId: c.id, action: 'messages' };
  },
  () => ({ type: 'bonus', title: 'Günlük bonus hazır! 🎁', body: 'Bugün uygulamaya girdiğin için +10 jeton kazandın', action: 'profile' }),
  () => {
    const c = randomCreator();
    return { type: 'message', title: `${c.name} seni özledi 🥺`, body: '"Neredesin?" diye soruyor...', avatar: c.avatar, creatorId: c.id, action: 'messages' };
  },
];

function randomCreator() {
  return CREATORS[Math.floor(Math.random() * CREATORS.length)];
}

// ── Engagement Engine ─────────────────────────────────────────────────────────

interface EngagementOptions {
  username: string;
  onInboxUpdate: () => void;
  addAutoMessage: (creatorId: string, text: string, isCoinPressure: boolean) => void;
  addDailyBonus: () => void;
}

export function startEngagementEngine(opts: EngagementOptions): () => void {
  const { username, onInboxUpdate, addAutoMessage, addDailyBonus } = opts;
  const timers: ReturnType<typeof setTimeout>[] = [];

  // ── Daily bonus (once per day) ──
  const bonusKey = `privora_daily_bonus_${username}`;
  const lastBonus = localStorage.getItem(bonusKey);
  const today = new Date().toDateString();
  if (lastBonus !== today) {
    localStorage.setItem(bonusKey, today);
    timers.push(setTimeout(() => {
      addDailyBonus();
      pushNotification({
        type: 'bonus',
        title: 'Günlük bonus geldi! 🎁',
        body: 'Bugün uygulamaya girdiğin için +10 jeton kazandın',
        action: 'profile',
      });
    }, 8000));
  }

  // ── First notification: 25–45 seconds ──
  timers.push(setTimeout(() => {
    const template = NOTIFICATION_TEMPLATES[Math.floor(Math.random() * NOTIFICATION_TEMPLATES.length)];
    pushNotification(template());
  }, 25000 + Math.random() * 20000));

  // ── Recurring notifications every 2.5–5 minutes ──
  let notifIdx = 1;
  const scheduleNextNotif = () => {
    const delay = 150000 + Math.random() * 150000; // 2.5–5 min
    const timer = setTimeout(() => {
      const template = NOTIFICATION_TEMPLATES[notifIdx % NOTIFICATION_TEMPLATES.length];
      pushNotification(template());
      notifIdx++;
      scheduleNextNotif();
    }, delay);
    timers.push(timer);
  };
  scheduleNextNotif();

  // ── Auto messages in inbox every 4–8 minutes ──
  const scheduleNextMessage = (depth = 0) => {
    if (depth > 20) return;
    const delay = 240000 + Math.random() * 240000; // 4–8 min
    const timer = setTimeout(() => {
      const c = randomCreator();
      const isCoin = Math.random() < 0.35; // 35% chance of coin pressure
      const pool = isCoin ? AUTO_MESSAGES_COIN_PRESSURE : AUTO_MESSAGES_REGULAR;
      const text = pool[Math.floor(Math.random() * pool.length)];
      addAutoMessage(c.id, text, isCoin);
      onInboxUpdate();

      // Also push notification
      pushNotification({
        type: isCoin ? 'coin' : 'message',
        title: isCoin ? `${c.name}: "Kilidi açar mısın?" 🔒` : `${c.name} sana yazdı 💬`,
        body: text.slice(0, 50) + (text.length > 50 ? '...' : ''),
        avatar: c.avatar,
        creatorId: c.id,
        action: 'messages',
      });

      scheduleNextMessage(depth + 1);
    }, delay);
    timers.push(timer);
  };
  scheduleNextMessage();

  // ── Cleanup ──
  return () => timers.forEach(clearTimeout);
}

// ── Online status rotation ─────────────────────────────────────────────────────
// Returns a set of online creator IDs that changes every ~3 minutes
const ONLINE_KEY = 'privora_online_set';
const ONLINE_TS_KEY = 'privora_online_ts';

export function getOnlineCreatorIds(): Set<string> {
  const ts = parseInt(localStorage.getItem(ONLINE_TS_KEY) || '0', 10);
  const now = Date.now();
  if (now - ts < 3 * 60 * 1000) {
    // Use cached
    try {
      const ids: string[] = JSON.parse(localStorage.getItem(ONLINE_KEY) || '[]');
      return new Set(ids);
    } catch {}
  }
  // Regenerate: 30-40% of creators online
  const count = 15 + Math.floor(Math.random() * 10);
  const shuffled = [...CREATORS].sort(() => Math.random() - 0.5).slice(0, count);
  const ids = shuffled.map(c => c.id);
  localStorage.setItem(ONLINE_KEY, JSON.stringify(ids));
  localStorage.setItem(ONLINE_TS_KEY, String(now));
  return new Set(ids);
}
