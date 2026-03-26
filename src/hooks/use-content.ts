import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export type ContentType = 'photo' | 'text' | 'video';

export interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  isFree: boolean;
  url?: string;
  text?: string;
  likes: number;
  comments: number;
  price: number;
  timeAgo: string;
  isVideo?: boolean;
}

const BASE = import.meta.env.BASE_URL;

export const CONTENT_DATA: ContentItem[] = [
  {
    id: '1',
    type: 'photo',
    title: 'Bugünkü selfie 📸',
    isFree: true,
    url: 'https://picsum.photos/seed/prv-selfie1/720/900',
    text: 'Günaydın bebişler 🌸 bugün nasılsınız? Yeni çekim gününü sabırsızlıkla bekliyorum...',
    likes: 2847,
    comments: 134,
    price: 0,
    timeAgo: '2 saat önce',
  },
  {
    id: '2',
    type: 'text',
    title: '',
    isFree: true,
    text: 'Herkese merhaba! Bugün çok özel bir gün çünkü 10.000 takipçiye ulaştık 🎉 Hepinize sonsuz teşekkürler, sizler olmadan hiçbir şey ifade etmezdi. Yarın çok özel bir içerik geliyor, hazır mısınız? 💋',
    likes: 1203,
    comments: 89,
    price: 0,
    timeAgo: '5 saat önce',
  },
  {
    id: '3',
    type: 'photo',
    title: 'Sahil günlüğü 🌊',
    isFree: true,
    url: 'https://picsum.photos/seed/prv-beach2/720/900',
    text: 'Deniz, güneş ve ben... En sevdiğim üçlü 🌅',
    likes: 4521,
    comments: 267,
    price: 0,
    timeAgo: '1 gün önce',
  },
  {
    id: '4',
    type: 'photo',
    title: 'Özel Çekim 🔒',
    isFree: false,
    url: 'https://picsum.photos/seed/prv-studio3/720/900',
    text: 'Bu hafta stüdyo çekimlerinden bazı kareler paylaşıyorum 📷✨',
    likes: 8903,
    comments: 512,
    price: 29.99,
    timeAgo: '1 gün önce',
  },
  {
    id: '5',
    type: 'text',
    title: '',
    isFree: false,
    text: 'Size sadece özel bir mesajım var... Bu mesajı sadece abone olanlar okuyabilir. Çok kişisel, çok samimi, çok özel 💌',
    likes: 3201,
    comments: 198,
    price: 19.99,
    timeAgo: '2 gün önce',
  },
  {
    id: '6',
    type: 'photo',
    title: 'Fitness günlüğüm 💪',
    isFree: true,
    url: 'https://picsum.photos/seed/prv-fitness4/720/900',
    text: 'Sabah antrenmanından taze taze 💦 Her gün biraz daha güçleniyorum!',
    likes: 2156,
    comments: 143,
    price: 0,
    timeAgo: '3 gün önce',
  },
  {
    id: '7',
    type: 'photo',
    title: 'Gece çekimi 🌙',
    isFree: false,
    url: 'https://picsum.photos/seed/prv-night3/720/900',
    text: 'Geceleri bambaşka bir enerji oluyor... 🌙✨',
    likes: 6742,
    comments: 389,
    price: 39.99,
    timeAgo: '3 gün önce',
  },
  {
    id: '8',
    type: 'photo',
    title: 'VIP Galeri 💎',
    isFree: false,
    url: 'https://picsum.photos/seed/prv-vip5/720/900',
    text: 'VIP üyelerime özel bu ay... En iyi çekimlerim bu galeride 👑',
    likes: 11204,
    comments: 673,
    price: 49.99,
    timeAgo: '4 gün önce',
  },
  {
    id: '9',
    type: 'text',
    title: '',
    isFree: false,
    text: 'Cilt bakım sırlarım, günlük rutinum ve asla paylaşmadığım kişisel ipuçlarım... Sadece en yakınlarım için 💆‍♀️',
    likes: 2890,
    comments: 156,
    price: 14.99,
    timeAgo: '5 gün önce',
  },
  {
    id: '10',
    type: 'photo',
    title: 'Backstage 🎬',
    isFree: false,
    url: 'https://picsum.photos/seed/prv-back7/720/900',
    text: 'Kamera arkası hiç böyle görmemiştiniz beni 🎭',
    likes: 5432,
    comments: 321,
    price: 29.99,
    timeAgo: '6 gün önce',
  },
];

const getUnlockedKey = (username: string) => `cp_unlocked_${username}`;

export function useUnlockedContent(username: string | null | undefined) {
  return useQuery({
    queryKey: ['unlocked-content', username],
    queryFn: () => {
      if (!username) return [];
      const stored = localStorage.getItem(getUnlockedKey(username));
      return stored ? JSON.parse(stored) as string[] : [];
    },
    enabled: !!username,
  });
}

export function useUnlockContent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ username, contentId }: { username: string; contentId: string }) => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      const key = getUnlockedKey(username);
      const stored = localStorage.getItem(key);
      const unlocked: string[] = stored ? JSON.parse(stored) : [];
      if (!unlocked.includes(contentId)) {
        unlocked.push(contentId);
        localStorage.setItem(key, JSON.stringify(unlocked));
      }
      return unlocked;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['unlocked-content', variables.username] });
    },
  });
}

export function useContent() {
  return useQuery({
    queryKey: ['content-list'],
    queryFn: () => CONTENT_DATA,
  });
}
