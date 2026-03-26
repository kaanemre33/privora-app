import { CREATORS, Creator } from './creators';

export interface Message {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  creatorUsername: string;
  text: string;
  timestamp: number;
  read: boolean;
}

const INBOX_KEY = (username: string) => `cp_inbox_${username}`;
const SEEDED_KEY = (username: string) => `cp_inbox_seeded_${username}`;

const MARKETING_MESSAGES = [
  'Merhaba! 👋 Profilime göz atabilirsin, her gün yeni içerik yüklüyorum.',
  'Selam! Bu hafta yeni içeriklerim hazır, kaçırma 📸',
  'Hey! Abone olursan ilk haberdar olan sen olursun 🔔',
  'Merhaba! Yeni videolarım yüklendi, izlemek ister misin? 🎬',
  'Selam! Yeni içerik serim başladı, takipte kal ✨',
  'Merhaba! Soru veya öneriler için buradan yazabilirsin 🙂',
  'Hey! Yeni sezon içeriklerimi yükledim, kontrol et 🌟',
  'Merhaba! İçeriklerimi beğendiysen destek olmayı unutma 💙',
  'Selam! Bu ay çok özel içerikler hazırladım 🎯',
  'Merhaba! Profilimi ziyaret ettiğin için teşekkürler 🙏',
  'Hey! Haftalık yeni içerik planım hazır, takipte kal 📅',
  'Selam! Canlı yayınlarımı kaçırmak istemezsin 🎙️',
  'Merhaba! Premium üyelikle çok daha fazlasına ulaşabilirsin 💎',
  'Selam! Yeni bir proje üzerinde çalışıyorum, haberi olur musun? 🚀',
  'Hey! Bu hafta sonu yeni içerik yüklüyorum, hazır mısın? 🎉',
];

function seededRand(seed: number, max: number): number {
  const x = Math.sin(seed + 99) * 10000;
  return Math.floor((x - Math.floor(x)) * max);
}

export function seedInboxForUser(username: string): void {
  const key = SEEDED_KEY(username);
  if (localStorage.getItem(key)) return;

  const shuffled = [...CREATORS].sort(() => Math.random() - 0.5);
  const senders = shuffled.slice(0, 7 + Math.floor(Math.random() * 4));
  const now = Date.now();

  const messages: Message[] = senders.map((creator, i) => ({
    id: `msg_${creator.id}_${i}`,
    creatorId: creator.id,
    creatorName: creator.name,
    creatorAvatar: creator.avatar,
    creatorUsername: creator.username,
    text: MARKETING_MESSAGES[seededRand(i * 37 + username.charCodeAt(0), MARKETING_MESSAGES.length)],
    timestamp: now - (i * 4 + Math.floor(Math.random() * 8)) * 60 * 1000,
    read: false,
  }));

  localStorage.setItem(INBOX_KEY(username), JSON.stringify(messages));
  localStorage.setItem(key, '1');
}

export function getInbox(username: string): Message[] {
  const stored = localStorage.getItem(INBOX_KEY(username));
  if (!stored) return [];
  const msgs: Message[] = JSON.parse(stored);
  return msgs.sort((a, b) => b.timestamp - a.timestamp);
}

export function markRead(username: string, messageId: string): void {
  const msgs = getInbox(username);
  const updated = msgs.map(m => m.id === messageId ? { ...m, read: true } : m);
  localStorage.setItem(INBOX_KEY(username), JSON.stringify(updated));
}

export function markAllRead(username: string): void {
  const msgs = getInbox(username);
  const updated = msgs.map(m => ({ ...m, read: true }));
  localStorage.setItem(INBOX_KEY(username), JSON.stringify(updated));
}

export function getUnreadCount(username: string): number {
  return getInbox(username).filter(m => !m.read).length;
}

export function addAutoMessage(
  username: string,
  creatorId: string,
  text: string,
): void {
  if (!username) return;
  const creator = CREATORS.find(c => c.id === creatorId);
  if (!creator) return;

  const msgs = getInbox(username);
  const newMsg: Message = {
    id: `auto_${Date.now()}_${Math.random()}`,
    creatorId: creator.id,
    creatorName: creator.name,
    creatorAvatar: creator.avatar,
    creatorUsername: creator.username,
    text,
    timestamp: Date.now(),
    read: false,
  };
  msgs.push(newMsg);
  localStorage.setItem(INBOX_KEY(username), JSON.stringify(msgs));
}

export function formatMessageTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Az önce';
  if (mins < 60) return `${mins} dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} sa önce`;
  return `${Math.floor(hours / 24)} gün önce`;
}
