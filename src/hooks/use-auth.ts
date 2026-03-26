import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, AuthUser } from "@/lib/api";
import { seedInboxForUser } from "@/data/messages";

export type User = AuthUser;

export function useAuth() {
  const queryClient = useQueryClient();

  const { data: currentUser, isLoading } = useQuery({
    queryKey: ["current-user"],
    queryFn: () => api.auth.me(),
    staleTime: Infinity,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const user = await api.auth.login(username, password);
      await seedMessagesFromCreators(user.username);
      return user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["current-user"], user);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const user = await api.auth.register(username, password);
      await seedMessagesFromCreators(user.username);
      return user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["current-user"], user);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.auth.logout();
    },
    onSuccess: () => {
      queryClient.setQueryData(["current-user"], null);
    },
  });

  const setupProfileMutation = useMutation({
    mutationFn: async ({ handle, displayName, bio }: { handle: string; displayName: string; bio?: string }) => {
      return api.auth.setupProfile(handle, displayName, bio);
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["current-user"], user);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (fields: { displayName?: string; bio?: string; avatarUrl?: string }) => {
      return api.auth.updateProfile(fields);
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["current-user"], user);
    },
  });

  return {
    currentUser: currentUser ?? null,
    isLoading,
    loginMutation,
    registerMutation,
    logoutMutation,
    setupProfileMutation,
    updateProfileMutation,
  };
}

async function seedMessagesFromCreators(username: string) {
  try {
    const { CREATORS } = await import('@/data/creators');
    const { seedInboxForUser } = await import('@/data/messages');
    seedInboxForUser(username);

    const MARKETING = [
      'Selam aşkım, ne yapıyorsun? 💋 Seni daha iyi tanımak istiyorum...',
      'Merhaba 😍 Yeni üye olduğunu gördüm, seni özel bir teklifle karşılamak istedim 🎁',
      'Evde yalnızım bu akşam, seninle konuşabilir miyim? 🌙✨',
      'Hey! Tanışalım mı? Seninle çok eğlenebiliriz 🎉',
      'Özel içeriklerime hiç baktın mı? Seni çok şaşırtacağım 🔥',
      'Seninle yüz yüze görüşmek ister misin? 💕 İçeriklerime göz at...',
      'Bu gece beni düşünüyor musun? 😏 Özel içeriklerim sadece seni bekliyor',
      'Profilime abone olursan sana çok özel şeyler paylaşacağım 😘',
      'Merhaba tatlım! 💖 Bugün yeni içerik yükledim, görmek ister misin?',
    ];

    const shuffled = [...CREATORS].sort(() => Math.random() - 0.5).slice(0, 9);
    const messages = shuffled.map((c, i) => ({
      creator_id: c.id,
      creator_name: c.name,
      text: MARKETING[i % MARKETING.length],
    }));

    await api.messages.seedAuto(messages);
  } catch (err) {
    console.warn('Seed messages failed:', err);
  }
}
