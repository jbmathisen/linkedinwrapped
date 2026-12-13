// What LinkedIn doesn't know: GitHub, AI chats, and a short summary from the person's own AI.
// Saved in data/extras.json, so the chat and the web page share it. Only counts and short texts are kept:
// never repository names, chat titles or chat content.
import { execFile } from 'node:child_process';
import { unzip } from './parse/files.mjs';

const NUMBERS = ['githubRepos', 'githubCommits', 'websitesShipped', 'aiConversations'];
const TEXTS = ['githubTopLanguage', 'aiTopTheme'];

// Whatever an agent or the page sends, keep the fields we know and drop the rest.
export function cleanExtras({ extra = {}, notes = '' } = {}) {
  const out = {};
  for (const k of NUMBERS) { const n = Number(extra?.[k]); if (Number.isInteger(n) && n > 0) out[k] = n; }
  for (const k of TEXTS) { const t = String(extra?.[k] ?? '').trim().slice(0, 120); if (t) out[k] = t; }
  return { extra: out, notes: String(notes ?? '').trim().slice(0, 2000) };
}

// The question to ask an AI that knows the person (ChatGPT, Claude, …). Its answer is pasted back as the notes.
export const askYourAi = (year) => `I'm making a "LinkedIn Wrapped" about my ${year}. From your memory and our past chats, write at most 6 short lines about my ${year}:
- what I worked on and built or shipped
- what I mostly used AI for
- what changed for me during the year
Only include what you actually know from our chats. If you don't know, say so and skip it. Do not guess numbers. Leave out other people's names, client names, anything confidential, and health or family matters. This may end up in a public post.`;

const gh = (args) => new Promise((ok, no) => execFile('gh', args, { timeout: 20000, windowsHide: true }, (e, out) => (e ? no(e) : ok(out))));
const most = (list) => { const n = {}; for (const x of list.filter(Boolean)) n[x] = (n[x] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0]; };
const count = (repos, commits) => ({ githubRepos: repos.length, ...(commits ? { githubCommits: commits } : {}), githubTopLanguage: most(repos.map((r) => r.language)) });

// Counts for one year. With a username: public repositories, straight from GitHub's public API.
// Without: the GitHub account already signed in to the `gh` tool on this computer, private work included, as counts.
export async function githubYear(year, user) {
  if (user) {
    if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(user)) throw new Error('That does not look like a GitHub username.');
    const all = [];
    for (let page = 1; page <= 10; page++) {
      const res = await fetch(`https://api.github.com/users/${user}/repos?type=owner&sort=created&per_page=100&page=${page}`, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'linkedinwrapped' }, signal: AbortSignal.timeout(15000) });
      if (res.status === 404) throw new Error(`GitHub has no user called ${user}.`);
      if (!res.ok) throw new Error(res.status === 403 || res.status === 429 ? 'GitHub is limiting requests right now. Try again in an hour.' : `GitHub answered ${res.status}.`);
      const part = await res.json();
      all.push(...part);
      if (part.length < 100 || new Date(part.at(-1).created_at).getUTCFullYear() < year) break;
    }
    return { source: 'public repositories', extra: count(all.filter((r) => !r.fork && r.created_at.startsWith(String(year)))) };
  }
  const query = `query($from:DateTime!,$to:DateTime!,$after:String){viewer{contributionsCollection(from:$from,to:$to){totalCommitContributions}repositories(first:100,after:$after,ownerAffiliations:OWNER,isFork:false,orderBy:{field:CREATED_AT,direction:DESC}){pageInfo{hasNextPage endCursor}nodes{createdAt primaryLanguage{name}}}}}`;
  const repos = []; let after = null, commits = 0;
  for (let page = 0; page < 10; page++) {
    let out;
    try { out = await gh(['api', 'graphql', '-f', `query=${query}`, '-f', `from=${year}-01-01T00:00:00Z`, '-f', `to=${year}-12-31T23:59:59Z`, ...(after ? ['-f', `after=${after}`] : [])]); }
    catch { throw new Error('No signed-in GitHub tool (gh) found here. Give a GitHub username instead.'); }
    const v = JSON.parse(out).data.viewer, r = v.repositories;
    commits = v.contributionsCollection.totalCommitContributions;
    repos.push(...r.nodes.map((n) => ({ created: n.createdAt, language: n.primaryLanguage?.name })));
    if (!r.pageInfo.hasNextPage || repos.at(-1).created < String(year)) break;
    after = r.pageInfo.endCursor;
  }
  return { source: 'your signed-in GitHub account', extra: count(repos.filter((r) => r.created.startsWith(String(year))), commits) };
}

// Nobody knows how many AI chats they had, but ChatGPT's and Claude's own data exports do.
// Only each conversation's start date is looked at.
export function countAiChats(name, buf, year) {
  const files = /\.zip$/i.test(name) ? Object.entries(unzip(buf)).filter(([f]) => /(^|\/)conversations[^/]*\.json$/i.test(f)).map(([, b]) => b) : [buf];
  if (!files.length) throw new Error('No conversations.json in there. Use the data export from ChatGPT or Claude.');
  let n = 0;
  for (const f of files) {
    const list = JSON.parse(f.toString('utf8'));
    if (!Array.isArray(list)) throw new Error('That file is not a list of conversations.');
    for (const c of list) {
      const d = typeof c?.create_time === 'number' ? new Date(c.create_time * 1000) : new Date(c?.created_at ?? NaN);
      if (d.getFullYear() === year) n++;
    }
  }
  return n;
}
