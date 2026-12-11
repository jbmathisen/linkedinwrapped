// Writes a synthetic LinkedIn export to examples/sample-export/ (CSV files + a Creator Analytics .xlsx).
// Fake person, fake numbers: safe to commit, and handy for testing the parser and the app.
//   node tools/make_sample_export.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { join } from 'node:path';
import { root } from '../src/core/deck.mjs';
import { rng } from '../src/core/util.mjs';

const out = join(root, 'examples/sample-export');
mkdirSync(out, { recursive: true });
const r = rng(11);
const pick = (a) => a[Math.floor(r() * a.length)];
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csv = (head, rows) => [head.map(q).join(','), ...rows.map((row) => row.map(q).join(','))].join('\n') + '\n';
const pad = (n) => String(n).padStart(2, '0');
const stamp = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const weekly = [0,1,0,2,1,1,2,0,1,3,2,2,1,0,2,3,4,2,1,2,3,1,2,2,0,1,2,3,2,2,1,2,3,4,2,1,0,2,2,3,1,2,2,3,1,2,1,0,1,2,3,1];
const hooks = [
  'I stopped taking meetings before 10am. Here is what happened to my output.',
  'We shipped a feature nobody asked for. It became our most used one.',
  'The best product feedback I got this year came from a support ticket.',
  'I built a prototype in an evening with AI. Then I threw it away on purpose.',
  'Three things I unlearned after switching from engineering to product.',
  'Hot take: roadmaps are a communication tool, not a plan.',
  'Our team deleted 40% of our backlog. Nothing broke.',
  'What a 6-year-old taught me about user onboarding.',
  'I asked 30 customers the same question. 28 gave the same answer.',
  'Small teams win by saying no more often. Here is our filter.',
  'Week 12 of building in public: the numbers, honestly.',
  'The doc template that cut our planning meetings in half.',
];
const shares = [];
const post = (d, text, id) => shares.push([stamp(d), `https://www.linkedin.com/feed/update/urn%3Ali%3Ashare%3A${id}`, text, '', '', 'MEMBER_NETWORK']);
let id = 7300000000000000000n;
post(new Date(Date.UTC(2025, 4, 12, 7, 2)), 'Starting something new soon. More later.', String(id++));
post(new Date(Date.UTC(2025, 10, 3, 18, 40)), 'Reflections on a quiet year.', String(id++));
weekly.forEach((n, w) => {
  for (let i = 0; i < n; i++) {
    const day = r() < 0.5 ? 1 : Math.floor(r() * 5);
    const hour = r() < 0.6 ? 6 : pick([11, 12, 19, 20]);
    const d = new Date(Date.UTC(2026, 0, 5 + w * 7 + day, hour, 25 + Math.floor(r() * 30)));
    const text = w === 16 && i === 0 ? hooks[0] : pick(hooks.slice(1)) + '\n\nMore in the comments.';
    post(d, text, String(id++));
  }
});
writeFileSync(join(out, 'Shares.csv'), csv(['Date', 'ShareLink', 'ShareCommentary', 'SharedUrl', 'MediaUrl', 'Visibility'], shares));

const first = ['Sam', 'Noor', 'Kai', 'Lena', 'Ravi', 'Mia', 'Tom', 'Ines', 'Jon', 'Aiko'];
const companies = ['Northwind Labs', 'Fable Studio', 'Bright Ledger', 'Kite AI', 'Pixel & Co', 'Atlas Health', 'Mono Design', 'Granite Bank'];
const conns = Array.from({ length: 1840 }, (_, i) => {
  const d = i < 312 ? new Date(Date.UTC(2026, Math.floor(r() * 12), 1 + Math.floor(r() * 27))) : new Date(Date.UTC(2014 + Math.floor(r() * 12), Math.floor(r() * 12), 1 + Math.floor(r() * 27)));
  return [pick(first), 'Example', '', '', pick(companies), pick(['Designer', 'Engineer', 'PM', 'Founder']), `${pad(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`];
});
writeFileSync(join(out, 'Connections.csv'), 'Notes:\n"When exporting your connection data, you may notice that some of the email addresses are missing."\n\n' +
  csv(['First Name', 'Last Name', 'URL', 'Email Address', 'Company', 'Position', 'Connected On'], conns));

const dated = (n, y) => Array.from({ length: n }, () => stamp(new Date(Date.UTC(y, Math.floor(r() * 12), 1 + Math.floor(r() * 27), 8 + Math.floor(r() * 12)))));
writeFileSync(join(out, 'Comments.csv'), csv(['Date', 'Link', 'Message'], [...dated(412, 2026), ...dated(130, 2025)].map((d) => [d, 'https://www.linkedin.com/feed/update/urn:li:activity:1', 'Great point.'])));
writeFileSync(join(out, 'Reactions.csv'), csv(['Date', 'Type', 'Link'], [...dated(1240, 2026), ...dated(640, 2025)].map((d) => [d, pick(['LIKE', 'PRAISE', 'PRAISE', 'INTEREST', 'EMPATHY']), 'https://www.linkedin.com/feed/update/urn:li:activity:1'])));
writeFileSync(join(out, 'Profile.csv'), csv(['First Name', 'Last Name', 'Maiden Name', 'Address', 'Birth Date', 'Headline', 'Summary', 'Industry', 'Zip Code', 'Geo Location', 'Twitter Handles', 'Websites', 'Instant Messengers'],
  [['Alex', 'Rivera', '', '', '', 'Product lead, builder, occasional writer', '', 'Software Development', '', 'Oslo, Norway', '', '', '']]));
writeFileSync(join(out, 'Positions.csv'), csv(['Company Name', 'Title', 'Description', 'Location', 'Started On', 'Finished On'],
  [['Northwind Labs', 'Head of Product', '', 'Oslo', 'Mar 2026', ''], ['Bright Ledger', 'Senior Product Manager', '', 'Oslo', 'Aug 2021', 'Feb 2026']]));
writeFileSync(join(out, 'Certifications.csv'), csv(['Name', 'Url', 'Authority', 'Started On', 'Finished On', 'License Number'], [['AI Product Management', '', 'Example Institute', 'Oct 2026', '', '']]));
writeFileSync(join(out, 'Skills.csv'), csv(['Name'], [['Product strategy'], ['User research'], ['Prototyping']]));
writeFileSync(join(out, 'Endorsement_Received_Info.csv'), csv(['Endorsement Date', 'Skill Name', 'Endorser First Name', 'Endorser Last Name', 'Endorser Public Url', 'Endorsement Status'],
  [...Array(38).fill('Product strategy'), ...Array(17).fill('User research'), ...Array(6).fill('Prototyping')].map((s) => ['2026/04/02 10:00:00 UTC', s, pick(first), 'Example', '', 'ACCEPTED'])));

// The rest of a typical export: activity the story engine counts (dates only), with fake names and text.
const when = (y) => new Date(Date.UTC(y, Math.floor(r() * 12), 1 + Math.floor(r() * 27), 8 + Math.floor(r() * 10), Math.floor(r() * 60)));
const mdy = (d) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${String(d.getUTCFullYear()).slice(2)}, ${(d.getUTCHours() % 12) || 12}:${pad(d.getUTCMinutes())} ${d.getUTCHours() < 12 ? 'AM' : 'PM'}`;
const many = (n, y, row) => Array.from({ length: n }, () => row(when(y)));
const feed = 'https://www.linkedin.com/feed/update/urn:li:activity:1';
writeFileSync(join(out, 'InstantReposts.csv'), csv(['Date', 'Link'], [...many(9, 2026, (d) => [stamp(d), feed]), ...many(3, 2025, (d) => [stamp(d), feed])]));
writeFileSync(join(out, 'Votes.csv'), csv(['Date', 'Link', 'OptionText'], many(5, 2026, (d) => [stamp(d), feed, 'Option A'])));
writeFileSync(join(out, 'Invitations.csv'), csv(['From', 'To', 'Sent At', 'Message', 'Direction', 'inviterProfileUrl', 'inviteeProfileUrl'],
  [...many(180, 2026, (d) => ['Alex Rivera', `${pick(first)} Example`, mdy(d), '', 'OUTGOING', '', '']), ...many(140, 2026, (d) => [`${pick(first)} Example`, 'Alex Rivera', mdy(d), 'Hi Alex, great talk!', 'INCOMING', '', ''])]));
writeFileSync(join(out, 'Endorsement_Given_Info.csv'), csv(['Endorsement Date', 'Skill Name', 'Endorsee First Name', 'Endorsee Last Name', 'Endorsee Public Url', 'Endorsement Status'],
  [...many(40, 2026, (d) => [stamp(d) + ' UTC', pick(['Design', 'Leadership', 'Python']), pick(first), 'Example', '', 'ACCEPTED']), ...many(15, 2025, (d) => [stamp(d) + ' UTC', 'Design', pick(first), 'Example', '', 'ACCEPTED'])]));
writeFileSync(join(out, 'Recommendations_Received.csv'), csv(['First Name', 'Last Name', 'Company', 'Job Title', 'Text', 'Creation Date', 'Status'],
  [...many(3, 2026, (d) => [pick(first), 'Example', pick(companies), 'Engineer', 'Alex is a great colleague.', mdy(d), 'VISIBLE']), ...many(1, 2025, (d) => [pick(first), 'Example', pick(companies), 'PM', 'Recommended.', mdy(d), 'VISIBLE'])]));
writeFileSync(join(out, 'Recommendations_Given.csv'), csv(['First Name', 'Last Name', 'Company', 'Job Title', 'Text', 'Creation Date', 'Status'], many(2, 2026, (d) => [pick(first), 'Example', pick(companies), 'Designer', 'A pleasure to work with.', mdy(d), 'VISIBLE'])));
const evTime = (d) => `${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()} 6:00 PM - ${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()} 8:00 PM`;
writeFileSync(join(out, 'Events.csv'), csv(['Event Name', 'Event Time', 'Status', 'External Url'], [...many(7, 2026, (d) => ['Product meetup', evTime(d), 'APPROVED', '']), ...many(1, 2026, (d) => ['Webinar', evTime(d), 'RELINQUISHED', ''])]));
const watched = (d) => `${stamp(d).slice(0, 16)} UTC`;
writeFileSync(join(out, 'Learning.csv'), csv(['Content Title', 'Content Description', 'Content Type', 'Content Last Watched Date (if viewed)', 'Content Completed At (if completed)', 'Content Saved', 'Notes taken on videos (if taken)'],
  [...many(25, 2026, (d) => ['A course', '', 'COURSE', watched(d), r() < 0.08 ? watched(d) : 'N/A', 'false', '']), ...many(8, 2025, (d) => ['A course', '', 'COURSE', watched(d), 'N/A', 'false', ''])]));
writeFileSync(join(out, 'Saved_Items.csv'), csv(['savedItem', 'CreatedTime'], [...many(80, 2026, (d) => [feed, stamp(d)]), ...many(30, 2025, (d) => [feed, stamp(d)])]));
const java = (d) => `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00 UTC ${d.getUTCFullYear()}`;
writeFileSync(join(out, 'Company Follows.csv'), csv(['Organization', 'Followed On'], many(22, 2026, (d) => [pick(companies), java(d)])));
writeFileSync(join(out, 'Member_Follows.csv'), csv(['Date', 'Status', 'FullName'], [...many(30, 2026, (d) => [stamp(d), 'Active', `${pick(first)} Example`]), ...many(3, 2026, (d) => [stamp(d), 'Unfollow', `${pick(first)} Example`])]));
writeFileSync(join(out, 'Rich_Media.csv'), csv(['Date/Time', 'Media Description', 'Media Link'], many(12, 2026, (d) => [`You uploaded a photo on ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()} at 10:00 AM`, '', ''])));

// Creator Analytics workbook, built by hand: a zip of a few XML parts with inline strings.
const weeklyImp = [0,900,0,2100,800,1200,3100,0,1500,6200,2900,3400,1100,0,2800,5100,48210,4100,1700,3300,6900,1300,3000,3600,0,1100,2600,9100,3100,2900,1200,3300,7700,12400,3800,1400,0,2700,3100,8200,1300,2900,3400,6100,1500,3200,1200,0,1100,2600,5400,900];
const days = [];
weeklyImp.forEach((w, i) => { for (let d = 0; d < 7; d++) days.push([`${i * 7 + d < 365 ? new Date(Date.UTC(2026, 0, 1 + i * 7 + d)).toLocaleDateString('en-US', { timeZone: 'UTC' }) : ''}`, Math.round(w / 7), Math.round(w / 70)]); });
const topPostDate = shares.find((s) => s[2] === hooks[0])[0].slice(0, 10);
const [ty, tm, td] = topPostDate.split('-').map(Number);
const us = `${tm}/${td}/${ty}`;
const sheets = {
  DISCOVERY: [['Overall Performance', '1/1/2026 - 12/31/2026'], ['Impressions', weeklyImp.reduce((a, b) => a + b, 0)], ['Members reached', 96210]],
  ENGAGEMENT: [['Date', 'Impressions', 'Engagements'], ...days],
  'TOP POSTS': [['Maximum of 50 posts available to include in this list'], [], ['Post URL', 'Post publish date', 'Engagements', '', 'Post URL', 'Post publish date', 'Impressions'],
    ['https://www.linkedin.com/feed/update/urn:li:activity:7311111111111111111', us, 1291, '', 'https://www.linkedin.com/feed/update/urn:li:activity:7311111111111111111', us, 48210],
    ['https://www.linkedin.com/feed/update/urn:li:activity:7322222222222222222', '10/14/2026', 402, '', 'https://www.linkedin.com/feed/update/urn:li:activity:7322222222222222222', '10/14/2026', 12400]],
  FOLLOWERS: [['Total followers on 12/31/2026:', 4120], [], ['Date', 'New followers'], ...days.map((d) => [d[0], Math.round(d[2] / 3) + 3])],
};
const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const col = (i) => String.fromCharCode(65 + i);
const sheetXml = (rows) => `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((row, ri) =>
  `<row r="${ri + 1}">${row.map((v, ci) => v === '' ? '' : typeof v === 'number' ? `<c r="${col(ci)}${ri + 1}"><v>${v}</v></c>` : `<c r="${col(ci)}${ri + 1}" t="inlineStr"><is><t>${x(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
const names = Object.keys(sheets);
const parts = {
  '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
  '_rels/.rels': `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
  'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`,
  ...Object.fromEntries(names.map((n, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sheets[n])])),
};
const local = [], central = [];
let offset = 0;
for (const [name, body] of Object.entries(parts)) {
  const data = Buffer.from(body), nm = Buffer.from(name), c = crc32(data);
  const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(c, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt32LE(c, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nm.length, 28); ch.writeUInt32LE(offset, 42);
  local.push(h, nm, data); central.push(ch, nm); offset += 30 + nm.length + data.length;
}
const cd = Buffer.concat(central), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(names.length + 4, 8); end.writeUInt16LE(names.length + 4, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
writeFileSync(join(out, 'Content_2026-01-01_2026-12-31_AlexRivera.xlsx'), Buffer.concat([...local, cd, end]));
writeFileSync(join(out, 'README.md'), '# Sample export\n\nSynthetic LinkedIn export for a fake person (Alex Rivera), generated by `tools/make_sample_export.mjs`. Same file names and columns as a real export, so you can try the app without your own data.\n');
console.log('wrote', out);
