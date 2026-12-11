// Story -> ordered list of scenes. A scene is one slide's worth of meaning, independent of style.
// Scenes whose data is missing are skipped, so the same deck works with only the main LinkedIn
// export, with the analytics export too, or with extra sources like GitHub.
import { num, k, rng } from './util.mjs';

export const PRESETS = {
  short: ['cover', 'reach', 'posts', 'topPost', 'closing'],
  full: ['cover', 'reach', 'posts', 'rhythm', 'topPost', 'network', 'builder', 'closing'],
  builder: ['cover', 'posts', 'builder', 'network', 'closing'],
  noAnalytics: ['cover', 'posts', 'rhythm', 'network', 'builder', 'closing'],
};

const has = (v) => v !== undefined && v !== null && !(Array.isArray(v) && !v.length);

const SCENES = {
  cover: (s) => ({ year: s.year, name: s.person?.name, title: s.arc?.title }),
  reach: (s) => has(s.stats?.impressions) && has(s.stats?.membersReached) && {
    impressions: s.stats.impressions, membersReached: s.stats.membersReached, followersGained: s.stats.followersGained,
    weekly: s.weeklyImpressions,
    fallback: { value: k(s.stats.impressions), label: 'impressions', sub: `${num(s.stats.membersReached ?? 0)} members reached` },
  },
  posts: (s) => has(s.stats?.posts) && {
    posts: s.stats.posts, prev: s.stats.postsPrevYear ?? 0, weekly: s.weekly, weekday: s.stats.busiestWeekday,
    hour: s.stats.busiestHour ?? '—', streak: s.stats.longestStreakWeeks ?? 0,
    fallback: { value: s.stats.posts, label: 'posts', sub: `up from ${s.stats.postsPrevYear}` },
  },
  rhythm: (s, d) => has(d.hourWeek) && has(s.stats?.busiestHour) && {
    hourWeek: d.hourWeek, weekday: s.stats.busiestWeekday, hour: s.stats.busiestHour,
    fallback: { value: s.stats.busiestHour, label: `on ${s.stats.busiestWeekday}s`, sub: 'your favorite time to post' },
  },
  topPost: (s) => has(s.topPost?.hook) && has(s.topPost?.impressions) && {
    ...s.topPost,
    fallback: { value: k(s.topPost.impressions), label: 'views on your top post', sub: s.topPost.hook },
  },
  network: (s) => has(s.stats?.newConnections) && {
    added: s.stats.newConnections, total: s.stats.totalConnections, sectors: s.networkTopCompanies ?? [],
    topSkill: s.stats.topSkill ?? 'your work', endorsements: s.stats.topSkillEndorsements ?? 0,
    fallback: { value: '+' + s.stats.newConnections, label: 'new connections', sub: `${num(s.stats.totalConnections)} in total` },
  },
  builder: (s) => (has(s.career) || has(s.extra)) && {
    career: s.career ?? [], extra: s.extra ?? {},
    fallback: { value: s.extra?.githubRepos ?? s.career?.length, label: s.extra?.githubRepos ? 'repositories' : 'milestones', sub: '' },
  },
  closing: (s) => ({ title: s.arc?.title, chapters: s.arc?.chapters ?? [] }),
};

// Derived series every theme can use. Real data comes from the parser; the dummy story is synthetic.
export function derive(story) {
  const days = story.daily ?? spreadWeekly(story.weekly ?? []);
  const hourWeek = story.hourWeek ?? (story._synthetic ? synthHourWeek() : null);
  return { days, hourWeek };
}

export function buildScenes(story, order = PRESETS.short) {
  const derived = derive(story);
  const scenes = order
    .map((type) => {
      const data = SCENES[type]?.(story, derived);
      return data ? { type, ...data } : null;
    })
    .filter(Boolean);
  // n / count = slide position, kept apart from scene data fields like network.total.
  scenes.forEach((sc, i) => Object.assign(sc, { n: i + 1, count: scenes.length }));
  return { scenes, derived };
}

// Weekly counts -> 7 values per week, biased toward the busiest weekday (stand-in for real dates).
function spreadWeekly(weekly, seed = 3) {
  const r = rng(seed);
  return weekly.flatMap((count) => {
    const wk = new Array(7).fill(0);
    for (let i = 0; i < count; i++) wk[r() < 0.45 ? 1 : Math.floor(r() * 7)]++;
    return wk;
  });
}

// 7 weekdays x 24 hours of activity, only for synthetic example data.
function synthHourWeek(seed = 5) {
  const r = rng(seed);
  return Array.from({ length: 7 }, (_, d) =>
    Array.from({ length: 24 }, (_, h) => {
      const work = d < 5 ? 1 : 0.35;
      const morning = Math.exp(-((h - 7.6) ** 2) / 2.2) * (d === 1 ? 2.4 : 1);
      const lunch = Math.exp(-((h - 12.5) ** 2) / 1.5) * 0.6;
      const evening = Math.exp(-((h - 20.5) ** 2) / 3) * 0.7;
      return Math.round((morning + lunch + evening) * work * 10 + r() * 1.5);
    })
  );
}
