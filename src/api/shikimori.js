const SHIKI_DOMAIN = 'https://shikimori.one';
const userCache = new Map();

// Получаем и кэшируем ID пользователя + точное количество аниме по всем статусам
export async function getUserProfileInfo(nickname) {
  const cleanNick = nickname.trim();
  if (!cleanNick) throw new Error('Введите никнейм пользователя');

  if (userCache.has(cleanNick)) {
    return userCache.get(cleanNick);
  }

  const userRes = await fetch(`/shiki-api/users/${encodeURIComponent(cleanNick)}`);
  if (!userRes.ok) {
    throw new Error('Пользователь не найден или профиль недоступен');
  }

  const userData = await userRes.json();
  const animeStats = userData.stats?.statuses?.anime || [];

  // Собираем статистику в объект { watching: 8, planned: 142, completed: 315, ... }
  const counts = {};
  for (const item of animeStats) {
    counts[item.name] = item.size;
  }

  const profileInfo = {
    userId: String(userData.id),
    counts,
  };

  userCache.set(cleanNick, profileInfo);
  return profileInfo;
}

// Загружаем порцию аниме для конкретного статуса и страницы
export async function getAnimeList({ nickname, status = 'watching', page = 1, limit = 20 }) {
  const { userId } = await getUserProfileInfo(nickname);

  const graphqlQuery = {
    query: `
      query ($userId: ID!, $status: UserRateStatusEnum!, $page: Int!, $limit: Int!) {
        userRates(userId: $userId, status: $status, targetType: Anime, page: $page, limit: $limit, order: { field: updated_at, order: desc }) {
          id
          episodes
          score
          anime {
            id
            name
            russian
            url
            episodes
            score
            poster {
              mainUrl
              originalUrl
            }
          }
        }
      }
    `,
    variables: { userId, status, page, limit },
  };

  const ratesRes = await fetch('/shiki-api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(graphqlQuery),
  });

  if (!ratesRes.ok) {
    throw new Error('Ошибка при загрузке списка аниме');
  }

  const { data, errors } = await ratesRes.json();
  console.log('Ответ userRates:', data?.userRates?.[0]);
  if (errors) {
    throw new Error(errors[0].message);
  }

  return (data?.userRates || []).map((rate) => {
    const rawPoster = rate.anime?.poster?.originalUrl || rate.anime?.poster?.mainUrl || '';
    const posterUrl = rawPoster.startsWith('http')
        ? rawPoster
        : `${SHIKI_DOMAIN}${rawPoster}`;

    const rawUrl = rate.anime?.url || `/animes/${rate.anime.id}`;
    const shikiUrl = rawUrl.startsWith('http')
        ? rawUrl
        : `${SHIKI_DOMAIN}${rawUrl}`;

    return {
      id: rate.anime.id,
      title: rate.anime.russian || rate.anime.name,
      url: shikiUrl,
      watchedEpisodes: rate.episodes,
      totalEpisodes: rate.anime.episodes || '?',
      shikiScore: rate.anime.score,
      myScore: rate.score,
      poster: posterUrl,
    };
  });
}
