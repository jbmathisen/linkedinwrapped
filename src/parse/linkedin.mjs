// LinkedIn data export -> numbers for one year. Everything here runs locally; nothing is sent anywhere.
//
// Input: { 'relative/path.csv': Buffer } from a zip or a folder. Zips inside (LinkedIn sometimes
// splits the export in two) and Creator Analytics .xlsx files are opened too.
// Output: { facts, found } where facts is story-shaped (see examples/dummy-story.json) minus the arc.
import { unzip, csvObjects, readXlsx } from './files.mjs';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function expandFiles(files) {
  const out = {};
  for (const [path, buf] of Object.entries(files)) {
    if (/\.zip$/i.test(path)) for (const [p, b] of Object.entries(unzip(buf))) out[p] = b;
    else out[path] = buf;
  }
  return out;
}

const base = (p) => p.split(/[\\/]/).pop().toLowerCase();
const find = (files, ...names) => Object.keys(files).find((p) => names.includes(base(p)));
const text = (files, ...names) => { const p = find(files, ...names); return p ? files[p].toString('utf8') : null; };

// Dates come in many shapes, depending on the file:
//   "2026-03-14 07:41:22" and "2026/03/14 07:41:22 UTC" and "2026-03-14 07:41 UTC" (UTC)
//   "3/14/26, 9:41 AM" (Invitations, Recommendations)   "Thu Mar 14 07:41:22 UTC 2026" (Company Follows)
//   "Mar 14, 2026 7:00 PM - Mar 14, 2026 9:00 PM" (Events)   "15 Mar 2026"   "Mar 2026"   "3/14/2026"
//   a date inside a sentence (Rich Media), or an Excel serial number.
const MON3 = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const hour12 = (h, ap) => (Number(h) % 12) + (/p/i.test(ap ?? '') ? 12 : 0);
export function parseDate(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number' || /^\d{5}(\.\d+)?$/.test(v)) return new Date(Date.UTC(1899, 11, 30) + Number(v) * 864e5);
  let s = String(v).trim().split(' - ')[0].replace(/ (UTC|GMT)$/, '');
  let m;
  if ((m = s.match(/^(\d{4})[-/](\d{2})[-/](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/))) return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0)));
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}),? (\d{1,2}):(\d{2})\s*([AP]M)?$/i))) return new Date(Date.UTC(2000 + +m[3], m[1] - 1, +m[2], m[6] ? hour12(m[4], m[6]) : +m[4], +m[5]));
  if ((m = s.match(/^\w{3} (\w{3}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2}) \w{2,5} (\d{4})$/)) && m[1].toLowerCase() in MON3) return new Date(Date.UTC(+m[6], MON3[m[1].toLowerCase()], +m[2], +m[3], +m[4], +m[5]));
  if ((m = s.match(/^(\w{3})\w* (\d{1,2}), (\d{4})(?: (\d{1,2}):(\d{2})\s*([AP]M))?$/i)) && m[1].toLowerCase() in MON3) return new Date(Date.UTC(+m[3], MON3[m[1].toLowerCase()], +m[2], m[4] ? hour12(m[4], m[6]) : 12, +(m[5] ?? 0)));
  if (/^[A-Za-z]{3,} \d{4}$/.test(s)) s = '1 ' + s;
  const d = new Date(s);
  if (!isNaN(d)) return d;
  // Last resort: a date written inside a sentence ("... on March 14, 2026 at ...").
  if ((m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w* (\d{1,2}), (\d{4})/i))) return new Date(Date.UTC(+m[3], MON3[m[1].toLowerCase()], +m[2], 12));
  return null;
}

const inYear = (d, y) => d && d.getFullYear() === y;
const weekOf = (d) => Math.min(51, Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5 / 7));
const dayOf = (d) => Math.min(363, Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5));
const weekday = (d) => (d.getDay() + 6) % 7; // Monday = 0
const firstLine = (t, max = 140) => {
  const s = (t ?? '').replace(/\s+/g, ' ').trim();
  const cut = s.match(/^(.{20,}?[.!?])(\s|$)/)?.[1] ?? s;
  return cut.length > max ? cut.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : cut;
};
const tally = (arr) => arr.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
const top = (map, n) => [...map].sort((a, b) => b[1] - a[1]).slice(0, n);

export function parseExport(rawFiles, { year } = {}) {
  const files = expandFiles(rawFiles);
  const found = [];
  const use = (label, rows) => { if (rows?.length) found.push(`${label} (${rows.length})`); return rows ?? []; };

  const csv = (hint, ...names) => { const t = text(files, ...names); return t ? csvObjects(t, hint) : null; };
  const shares = use('Posts', csv('ShareCommentary', 'shares.csv'))
    .map((r) => ({ date: parseDate(r.Date), text: r.ShareCommentary ?? '', link: r.ShareLink })).filter((r) => r.date);
  const comments = use('Comments', csv('Message', 'comments.csv')).map((r) => parseDate(r.Date)).filter(Boolean);
  const reactions = use('Reactions', csv('Type', 'reactions.csv')).map((r) => parseDate(r.Date)).filter(Boolean);
  const connections = use('Connections', csv('Connected On', 'connections.csv'))
    .map((r) => ({ date: parseDate(r['Connected On']), company: r.Company })).filter((r) => r.date);
  const positions = use('Positions', csv('Company Name', 'positions.csv'));
  const certs = use('Certifications', csv('Authority', 'certifications.csv'));
  const endorsements = use('Endorsements', csv('Skill Name', 'endorsement_received_info.csv'));
  const skills = use('Skills', csv('Name', 'skills.csv'));
  const profile = csv('Headline', 'profile.csv')?.[0];
  if (profile) found.push('Profile');
  // One-year signals. Only date, type, direction and status columns are read: never names, notes or message text.
  const dates = (label, hint, file, col, keep = () => true) => use(label, (csv(hint, file) ?? []).filter(keep)).map((r) => parseDate(r[col])).filter(Boolean);
  const src = {
    reposts: dates('Reposts', 'Link', 'instantreposts.csv', 'Date'),
    pollVotes: dates('Poll votes', 'OptionText', 'votes.csv', 'Date'),
    invitationsSent: dates('Invitations sent', 'Direction', 'invitations.csv', 'Sent At', (r) => /^out/i.test(r.Direction ?? '')),
    invitationsReceived: dates('Invitations received', 'Direction', 'invitations.csv', 'Sent At', (r) => /^in/i.test(r.Direction ?? '')),
    endorsementsGiven: dates('Endorsements given', 'Skill Name', 'endorsement_given_info.csv', 'Endorsement Date'),
    endorsementsReceived: endorsements.map((e) => parseDate(e['Endorsement Date'])).filter(Boolean),
    recommendationsReceived: dates('Recommendations received', 'Creation Date', 'recommendations_received.csv', 'Creation Date', (r) => !/hidden|pending/i.test(r.Status ?? '')),
    recommendationsGiven: dates('Recommendations given', 'Creation Date', 'recommendations_given.csv', 'Creation Date'),
    events: dates('Events', 'Event Time', 'events.csv', 'Event Time', (r) => !/relinquish|declin/i.test(r.Status ?? '')),
    coursesWatched: dates('Learning', 'Content Title', 'learning.csv', 'Content Last Watched Date (if viewed)'),
    coursesCompleted: csv('Content Title', 'learning.csv')?.map((r) => parseDate(r['Content Completed At (if completed)'])).filter(Boolean) ?? [],
    itemsSaved: dates('Saved items', 'savedItem', 'saved_items.csv', 'CreatedTime'),
    companiesFollowed: dates('Company follows', 'Followed On', 'company follows.csv', 'Followed On'),
    peopleFollowed: dates('People followed', 'Status', 'member_follows.csv', 'Date', (r) => !/unfollow/i.test(r.Status ?? '')),
    mediaUploads: dates('Media uploads', 'Date/Time', 'rich_media.csv', 'Date/Time'),
  };
  const reactionTypes = (csv('Type', 'reactions.csv') ?? []).map((r) => ({ d: parseDate(r.Date), type: r.Type })).filter((r) => r.d);
  const articles = Object.keys(files).filter((p) => /(^|[\\/])articles[\\/].+\.html$/i.test(p));

  // Default year: the latest year with any activity.
  const allDates = [...shares.map((s) => s.date), ...comments, ...reactions, ...connections.map((c) => c.date)];
  const y = Number(year) || Math.max(...allDates.map((d) => d.getFullYear()), 0) || new Date().getFullYear();

  const posts = shares.filter((s) => inYear(s.date, y));
  const weekly = new Array(52).fill(0), daily = new Array(364).fill(0);
  const hourWeek = Array.from({ length: 7 }, () => new Array(24).fill(0));
  for (const p of posts) { weekly[weekOf(p.date)]++; daily[dayOf(p.date)]++; hourWeek[weekday(p.date)][p.date.getHours()]++; }
  let streak = 0, run = 0;
  for (const w of weekly) { run = w ? run + 1 : 0; streak = Math.max(streak, run); }
  const byDay = top(tally(posts.map((p) => weekday(p.date))), 1)[0];
  const byHour = top(tally(posts.map((p) => p.date.getHours())), 1)[0];
  const mins = byHour ? posts.filter((p) => p.date.getHours() === byHour[0]).map((p) => p.date.getMinutes()) : [];
  const avgMin = mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length / 5) * 5 % 60 : 0;

  const newConn = connections.filter((c) => inYear(c.date, y));
  const endorsedBy = top(tally(endorsements.filter((e) => inYear(parseDate(e['Endorsement Date']), y)).map((e) => e['Skill Name']).filter(Boolean)), 5);

  const career = [
    ...positions.map((p) => ({ d: parseDate(p['Started On']), what: `New role: ${p.Title} at ${p['Company Name']}` })),
    ...certs.map((c) => ({ d: parseDate(c['Started On']), what: `Certified: ${c.Name}` })),
  ].filter((e) => inYear(e.d, y)).sort((a, b) => a.d - b.d).map((e) => ({ when: `${MONTHS[e.d.getMonth()]} ${y}`, what: e.what }));

  const facts = {
    year: y,
    person: { name: [profile?.['First Name'], profile?.['Last Name']].filter(Boolean).join(' ') || undefined, headline: profile?.Headline || undefined },
    stats: {
      posts: posts.length,
      postsPrevYear: shares.filter((s) => inYear(s.date, y - 1)).length,
      articles: articles.length || undefined,
      comments: comments.filter((d) => inYear(d, y)).length,
      reactionsGiven: reactions.filter((d) => inYear(d, y)).length,
      newConnections: newConn.length || undefined,
      totalConnections: connections.length || undefined,
      busiestWeekday: byDay ? DAYS[byDay[0]] : undefined,
      busiestHour: byHour ? `${String(byHour[0]).padStart(2, '0')}:${String(avgMin).padStart(2, '0')}` : undefined,
      longestStreakWeeks: streak,
      topSkill: endorsedBy[0]?.[0] ?? skills[0]?.Name,
      topSkillEndorsements: endorsedBy[0]?.[1],
    },
    weekly, daily, hourWeek: posts.length ? hourWeek : undefined,
    career,
    networkTopCompanies: top(tally(newConn.map((c) => c.company).filter(Boolean)), 3).map(([c]) => c),
    // Kept for the LLM brief; not used by slides directly.
    _posts: posts.map((p) => ({ date: p.date.toISOString().slice(0, 10), hook: firstLine(p.text), link: p.link })),
    _skills: endorsedBy.map(([name, n]) => ({ name, endorsements: n })),
    _companies: top(tally(newConn.map((c) => c.company).filter(Boolean)), 8).map(([name, n]) => ({ name, n })),
  };
  if (!posts.length) { delete facts.stats.busiestWeekday; delete facts.stats.busiestHour; }
  facts.signals = yearSignals({ y, shares, comments, reactions, reactionTypes, connections, src, weekly });

  // Creator Analytics export (separate download): impressions, reach, followers, top post.
  for (const p of Object.keys(files).filter((f) => /\.xlsx$/i.test(f))) {
    try { if (applyAnalytics(facts, readXlsx(files[p]), y, posts)) found.push('Creator analytics'); } catch (e) { found.push(`Could not read ${base(p)}: ${e.message}`); }
  }
  facts.highlights = highlights(facts);
  return { facts, found, year: y, years: [...new Set(allDates.map((d) => d.getFullYear()))].sort((a, b) => b - a) };
}

// Counts for the chosen year and, as a single baseline, the year before. Nothing older.
function yearSignals({ y, shares, comments, reactions, reactionTypes, connections, src, weekly }) {
  const metrics = {
    posts: shares.map((s) => s.date), comments, reactionsGiven: reactions, newConnections: connections.map((c) => c.date), ...src,
  };
  const count = (ds, yy) => ds.filter((d) => inYear(d, yy)).length;
  const thisYear = {}, lastYear = {};
  for (const [k, ds] of Object.entries(metrics)) {
    const a = count(ds, y), b = count(ds, y - 1);
    if (a) thisYear[k] = a;
    if (a && b) lastYear[k] = b;
  }
  const out = { thisYear, lastYear };
  if (thisYear.posts) out.commentsPerPost = Math.round((thisYear.comments ?? 0) / thisYear.posts * 10) / 10;
  const types = reactionTypes.filter((r) => inYear(r.d, y));
  if (types.length >= 20) {
    const NAMES = { LIKE: 'Like', PRAISE: 'Celebrate', EMPATHY: 'Love', INTEREST: 'Insightful', ENTERTAINMENT: 'Funny', APPRECIATION: 'Support', MAYBE: 'Curious' };
    out.reactionMixPercent = Object.fromEntries(top(tally(types.map((r) => NAMES[r.type] ?? r.type)), 7).map(([t, n]) => [t, Math.round(n / types.length * 100)]));
  }
  const sent = thisYear.invitationsSent ?? 0, got = thisYear.invitationsReceived ?? 0;
  if (sent + got >= 10) out.invitationsYouSentPercent = Math.round(sent / (sent + got) * 100);
  const postMonths = new Array(12).fill(0);
  for (const d of shares.map((s) => s.date).filter((d) => inYear(d, y))) postMonths[d.getMonth()]++;
  if (thisYear.posts >= 6) {
    out.busiestMonth = MONTHS[postMonths.indexOf(Math.max(...postMonths))];
    out.quietestMonth = MONTHS[postMonths.indexOf(Math.min(...postMonths))];
    const sorted = shares.map((s) => s.date).filter((d) => inYear(d, y)).sort((a, b) => a - b);
    out.firstPost = `${sorted[0].getDate()} ${MONTHS[sorted[0].getMonth()]}`;
    out.longestGapDays = Math.max(...sorted.slice(1).map((d, i) => Math.round((d - sorted[i]) / 864e5)));
  }
  // A round number of connections crossed during the year.
  const byDate = connections.map((c) => c.date).sort((a, b) => a - b);
  const before = byDate.filter((d) => d.getFullYear() < y).length, after = before + count(byDate, y);
  const mark = [500, 1000, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 15000, 20000, 30000].filter((m) => before < m && after >= m).pop();
  if (mark) out.connectionsMilestone = { crossed: mark, month: MONTHS[byDate[mark - 1].getMonth()] };
  return out;
}

// Facts ranked by how surprising they are, written out so the model quotes rather than calculates.
const LABEL = {
  posts: 'posts', comments: 'comments written', reactionsGiven: 'reactions given', newConnections: 'new connections',
  reposts: 'reposts', pollVotes: 'poll votes', invitationsSent: 'invitations sent', invitationsReceived: 'invitations received',
  endorsementsGiven: 'endorsements given', endorsementsReceived: 'endorsements received', recommendationsReceived: 'recommendations received',
  recommendationsGiven: 'recommendations written', events: 'events', coursesWatched: 'courses watched', coursesCompleted: 'courses completed',
  itemsSaved: 'posts saved', companiesFollowed: 'companies followed', peopleFollowed: 'people followed', mediaUploads: 'images and media uploaded',
};
const times = (r) => (r >= 10 ? Math.round(r) : Math.round(r * 10) / 10).toLocaleString('en-US') + '×';
export function highlights(facts) {
  const g = facts.signals ?? {}, now = g.thisYear ?? {}, then = g.lastYear ?? {}, y = facts.year, out = [];
  const add = (score, fact, source) => out.push({ fact, source, score });
  const n = (v) => v.toLocaleString('en-US');
  for (const [k, a] of Object.entries(now)) {
    const b = then[k], label = LABEL[k];
    if (!label) continue;
    if (b && a >= 5 && a / b >= 1.5) add(Math.log2(a / b) + 1, `${times(a / b)} more ${label} than in ${y - 1} (${n(a)}, up from ${n(b)})`, k);
    else if (b && b >= 5 && a / b <= 0.6) add(0.8, `${n(a)} ${label}, down from ${n(b)} in ${y - 1}`, k);
    else if (a >= 3) add(0.4 + Math.log10(a) / 4, `${n(a)} ${label} in ${y}`, k);
  }
  if (g.commentsPerPost >= 2) add(1.5 + g.commentsPerPost / 10, `${g.commentsPerPost} comments for every post`, 'comments');
  const mix = g.reactionMixPercent ?? {};
  const [topType, topPct] = Object.entries(mix).find(([t]) => t !== 'Like') ?? [];
  if (topPct >= 20) add(1 + topPct / 50, `${topPct}% of your reactions were ${topType}`, 'reactionsGiven');
  if (g.invitationsYouSentPercent >= 70) add(1.3, `You sent ${g.invitationsYouSentPercent}% of your connection invitations yourself`, 'invitationsSent');
  if (g.connectionsMilestone) add(1.6, `Crossed ${n(g.connectionsMilestone.crossed)} connections in ${g.connectionsMilestone.month}`, 'newConnections');
  if (facts.stats?.longestStreakWeeks >= 4) add(1 + facts.stats.longestStreakWeeks / 20, `Longest posting streak: ${facts.stats.longestStreakWeeks} weeks in a row`, 'posts');
  if (g.busiestMonth && now.posts >= 12) add(0.6, `Busiest month: ${g.busiestMonth}. Quietest: ${g.quietestMonth}`, 'posts');
  if (facts.topPost?.impressions && facts.stats?.impressions) add(1.4, `Your top post drew ${Math.round(facts.topPost.impressions / facts.stats.impressions * 100)}% of all your impressions`, 'topPost');
  for (const c of facts.career ?? []) add(1.1, `${c.when}: ${c.what}`, 'career');
  return out.sort((a, b) => b.score - a.score).slice(0, 14).map(({ fact, source }) => ({ fact, source }));
}

// Creator Analytics workbooks have sheets like DISCOVERY, ENGAGEMENT, TOP POSTS, FOLLOWERS. Column
// names have changed over time, so look for labels instead of fixed positions.
function applyAnalytics(facts, sheets, y, posts) {
  let hit = false;
  const all = Object.values(sheets).flat();
  const label = (re) => all.find((r) => re.test(String(r[0]).trim()) && typeof r[1] === 'number')?.[1];
  const imp = label(/^impressions$/i), reach = label(/^members reached$/i);
  if (imp) { facts.stats.impressions = imp; hit = true; }
  if (reach) facts.stats.membersReached = reach;

  const table = (want) => {
    for (const rows of Object.values(sheets)) {
      const h = rows.findIndex((r) => want.every((w) => r.some((c) => w.test(String(c)))));
      if (h >= 0) return { head: rows[h].map(String), rows: rows.slice(h + 1) };
    }
  };
  const eng = table([/^date$/i, /^impressions$/i]);
  if (eng) {
    const di = eng.head.findIndex((c) => /^date$/i.test(c)), ii = eng.head.findIndex((c) => /^impressions$/i.test(c));
    const weeks = new Array(52).fill(0);
    let sum = 0;
    for (const r of eng.rows) { const d = parseDate(r[di]); if (inYear(d, y) && typeof r[ii] === 'number') { weeks[weekOf(d)] += r[ii]; sum += r[ii]; } }
    if (sum) { facts.weeklyImpressions = weeks; facts.stats.impressions ??= sum; hit = true; }
  }
  const fol = table([/^date$/i, /new followers/i]);
  if (fol) {
    const di = fol.head.findIndex((c) => /^date$/i.test(c)), fi = fol.head.findIndex((c) => /new followers/i.test(c));
    const sum = fol.rows.filter((r) => inYear(parseDate(r[di]), y)).reduce((a, r) => a + (Number(r[fi]) || 0), 0);
    if (sum) { facts.stats.followersGained = sum; hit = true; }
  }
  const tp = table([/post url/i, /impressions/i]);
  if (tp) {
    const ii = tp.head.findIndex((c) => /^impressions$/i.test(c));
    const ui = tp.head.lastIndexOf(tp.head.slice(0, ii).reverse().find((c) => /post url/i.test(c)));
    const dateI = tp.head.findIndex((c, i) => i > ui && /publish date/i.test(c));
    const engI = tp.head.findIndex((c) => /^engagements$/i.test(c));
    const best = tp.rows.filter((r) => typeof r[ii] === 'number').sort((a, b) => b[ii] - a[ii])[0];
    if (best) {
      const d = parseDate(best[dateI]);
      const ymd = (x) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
      const sameDay = d && posts.filter((p) => ymd(p.date) === ymd(d));
      const match = posts.find((p) => p.link && String(best[ui]).includes(p.link.match(/(\d{15,})/)?.[1] ?? '∅')) ?? sameDay?.[0];
      const engRow = engI >= 0 ? tp.rows.find((r) => r[engI - 2 >= 0 ? engI - 2 : 0] === best[ui]) : null;
      facts.topPost = {
        hook: match ? match.text.split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim().replace(/^(.{0,120}).*$/s, (m, a) => m.length > 120 ? a.replace(/\s+\S*$/, '') + '…' : m) : undefined,
        impressions: best[ii],
        reactions: engRow ? Number(engRow[engI]) || undefined : undefined,
        week: d ? weekOf(d) + 1 : undefined,
        url: String(best[ui]),
      };
      hit = true;
    }
  }
  return hit;
}

const pick = (o, keys) => (o ? Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]])) : undefined);

// What the LLM gets: aggregated numbers plus the first line of your own posts. Never connection names,
// messages, emails or contact details. The app shows this exact object before anything is sent.
export function buildBrief(facts, { includePosts = true, includeCompanies = true, includeName = true, extra = {}, notes = '' } = {}) {
  const monthly = new Array(12).fill(0);
  for (const p of facts._posts ?? []) monthly[Number(p.date.slice(5, 7)) - 1]++;
  const posts = facts._posts ?? [];
  const sample = posts.length > 60 ? posts.filter((_, i) => i % Math.ceil(posts.length / 60) === 0) : posts;
  const clean = (o) => JSON.parse(JSON.stringify(o));
  return clean({
    year: facts.year,
    person: includeName ? { name: facts.person?.name?.split(' ')[0], headline: facts.person?.headline } : undefined,
    highlights: facts.highlights?.map((h) => h.fact),
    numbers: facts.stats,
    thisYear: facts.signals?.thisYear,
    lastYearForComparison: facts.signals?.lastYear,
    patterns: pick(facts.signals, ['commentsPerPost', 'reactionMixPercent', 'invitationsYouSentPercent', 'busiestMonth', 'quietestMonth', 'firstPost', 'longestGapDays', 'connectionsMilestone']),
    postsPerMonth: monthly,
    topPost: facts.topPost ? { hook: includePosts ? facts.topPost.hook : undefined, impressions: facts.topPost.impressions, week: facts.topPost.week } : undefined,
    postOpenings: includePosts ? sample.map(({ date, hook }) => ({ date, hook })) : undefined,
    careerEvents: facts.career,
    topEndorsedSkills: facts._skills,
    newConnectionsByCompany: includeCompanies ? facts._companies : undefined,
    extraSources: Object.keys(extra).length ? extra : undefined,
    notesFromYou: notes || undefined,
  });
}
