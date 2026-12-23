<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { getAnimeList, getUserProfileInfo } from '../api/shikimori'; // проверьте путь

const DEFAULT_NICKNAME = 'Diana Rozova'; // <-- впишите ваш ник сюда
const LIMIT = 20;

// Порядок и названия секций на странице
const CATEGORIES = [
  { status: 'watching', title: 'Сейчас смотрю' },
  { status: 'planned', title: 'Аниме на стрим в будущем' },
  { status: 'completed', title: 'Просмотрено' },
];

const listsByStatus = ref({
  watching: [],
  planned: [],
  completed: [],
});

const totalCounts = ref({});
const loading = ref(false);
const error = ref('');

const currentCatIndex = ref(0);
const page = ref(1);
const hasMore = ref(true);

const sentinel = ref(null);
let observer = null;

// Отображаем только те секции, в которых уже есть хотя бы 1 загруженный тайтл
const visibleSections = computed(() => {
  return CATEGORIES.map((cat) => {
    const items = listsByStatus.value[cat.status] || [];
    return {
      ...cat,
      items,
      total: totalCounts.value[cat.status] ?? items.length,
    };
  }).filter((section) => section.items.length > 0);
});

// Переключаемся на следующую непустую категорию
const moveToNextCategory = () => {
  while (currentCatIndex.value + 1 < CATEGORIES.length) {
    currentCatIndex.value += 1;
    page.value = 1;
    const nextStatus = CATEGORIES[currentCatIndex.value].status;
    // Если в следующей категории > 0 тайтлов (или статистика не пришла), останавливаемся на ней
    if ((totalCounts.value[nextStatus] ?? 1) > 0) {
      return true;
    }
  }
  hasMore.value = false;
  return false;
};

const loadMore = async () => {
  if (loading.value || !hasMore.value) return;

  const currentCat = CATEGORIES[currentCatIndex.value];
  const expectedTotal = totalCounts.value[currentCat.status];

  // Если текущая категория пуста (0 в статистике), сразу перескакиваем дальше без запроса
  if (expectedTotal === 0) {
    if (moveToNextCategory()) {
      await loadMore();
    }
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    const items = await getAnimeList({
      nickname: DEFAULT_NICKNAME,
      status: currentCat.status,
      page: page.value,
      limit: LIMIT,
    });

    listsByStatus.value[currentCat.status].push(...items);
    const loadedCount = listsByStatus.value[currentCat.status].length;

    // Проверяем, закончилась ли текущая категория (по лимиту или по известному total)
    const isCategoryFinished =
      items.length < LIMIT || (expectedTotal !== undefined && loadedCount >= expectedTotal);

    if (isCategoryFinished) {
      moveToNextCategory();
    } else {
      page.value += 1;
    }
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  try {
    loading.value = true;
    const profile = await getUserProfileInfo(DEFAULT_NICKNAME);
    totalCounts.value = profile.counts;
  } catch (err) {
    error.value = err.message;
    loading.value = false;
    return;
  } finally {
    loading.value = false;
  }

  // Первая загрузка карточек
  await loadMore();

  // Наблюдатель за скроллом вниз
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        loadMore();
      }
    },
    { rootMargin: '250px' }
  );

  if (sentinel.value) {
    observer.observe(sentinel.value);
  }
});

onUnmounted(() => {
  if (observer) observer.disconnect();
});
</script>

<template>
  <div class="shiki-container">
    <section
      v-for="section in visibleSections"
      :key="section.status"
      class="category-section"
    >
      <h2 class="category-title">
        {{ section.title }}
        <span class="category-count">({{ section.total }})</span>
      </h2>

      <div class="anime-grid">
        <div v-for="anime in section.items" :key="anime.id" class="anime-card">
          <a
            :href="anime.url"
            :title="anime.title"
            target="_blank"
            rel="noopener noreferrer"
            class="anime-poster"
          >
            <img :src="anime.poster" :alt="anime.title" />
          </a>

          <div class="anime-info">
            <a
              :href="anime.url"
              target="_blank"
              rel="noopener noreferrer"
              class="anime-title"
            >
              {{ anime.title }}
            </a>
            <div class="anime-progress">
              Прогресс: {{ anime.watchedEpisodes }} / {{ anime.totalEpisodes }} эп.
            </div>
            <div v-if="anime.shikiScore > 0" class="anime-score">
              Рейтинг: {{ anime.shikiScore }}
            </div>
            <div v-if="anime.myScore > 0" class="anime-score my-anime-score">
              Моя оценка: ★{{ anime.myScore }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <p v-if="error" class="error-msg">{{ error }}</p>
    <p v-if="loading" class="status-msg">Загружаем аниме...</p>

    <!-- Невидимый маячок для ленивой дозагрузки -->
    <div ref="sentinel" style="height: 1px;"></div>
  </div>
</template>

<style scoped>
.shiki-container {
  padding: 20px;
}

.category-section {
  margin-bottom: 40px;
}

.category-title {
  font-size: 22px;
  margin-bottom: 16px;
  padding-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.category-count {
  font-size: 16px;
  opacity: 0.6;
  font-weight: normal;
}

.anime-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 16px;
}

.anime-card {
  background: var(--base-background-color);
  border: 1px solid var(--base-text-color);
  border-radius: 8px;
  display: grid;
  grid-template-columns: 170px 1fr;
  gap: 12px;
  padding: 10px;
  overflow: hidden;
  box-sizing: border-box;
}

.anime-poster {
  display: block;
  width: 170px;
  height: 240px;
  border-radius: 8px;
  overflow: hidden;
}

.anime-poster img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.anime-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.anime-title {
  display: block;
  font-weight: bold;
  color: inherit;
  text-decoration: none;
  word-break: break-word;
}

.anime-title:hover {
  text-decoration: underline;
}

.anime-progress {
  font-size: 14px;
  opacity: 0.8;
}

.anime-score {
  font-size: 14px;
  font-weight: 500;
  color: #6b9103;
}

.my-anime-score {
  color: #15d36a;
}

.status-msg {
  text-align: center;
  opacity: 0.7;
  padding: 16px 0;
}

.error-msg {
  color: #ff4d4f;
  padding: 12px 0;
}
</style>
