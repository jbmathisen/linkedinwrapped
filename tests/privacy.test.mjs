// The brief is the only thing that leaves the machine (and only when the user sends it to an LLM).
// These tests plant secrets everywhere a real export keeps private data and check none reach the brief.
//   npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseExport, buildBrief, parseDate } from '../src/parse/linkedin.mjs';

const dir = join(dirname(fileURLToPath(import.meta.url)), '../examples/sample-export');
const sample = () => Object.fromEntries(readdirSync(dir).filter((f) => /\.(csv|xlsx)$/.test(f)).map((f) => [f, readFileSync(join(dir, f))]));
const csv = (head, rows) => Buffer.from([head, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n'));
const D = '2026-05-05 10:00:00', MDY = '5/5/26, 10:00 AM';

// One secret per place private data lives. If any of these strings shows up in a brief, the test fails.
const planted = {
  'messages.csv': csv(['CONVERSATION ID', 'FROM', 'TO', 'DATE', 'CONTENT'], [['1', 'SECRET_MSG_FROM', 'Alex', D, 'SECRET_MSG_BODY']]),
  'guide_messages.csv': csv(['DATE', 'CONTENT'], [[D, 'SECRET_GUIDE']]),
  'learning_coach_messages.csv': csv(['DATE', 'CONTENT'], [[D, 'SECRET_COACH']]),
  'Email Addresses.csv': csv(['Email Address', 'Confirmed'], [['secret_email@example.com', 'Yes']]),
  'PhoneNumbers.csv': csv(['Extension', 'Number', 'Type'], [['', 'SECRET_PHONE_555', 'Mobile']]),
  'Whatsapp Phone Numbers.csv': csv(['Number'], [['SECRET_WHATSAPP']]),
  'Logins.csv': csv(['Login Date', 'IP Address', 'User Agent'], [[D, 'SECRET_IP_10.0.0.1', 'x']]),
  'Security Challenges.csv': csv(['Challenge Date', 'IP Address'], [[D, 'SECRET_CHALLENGE']]),
  'SearchQueries.csv': csv(['Time', 'Search Query'], [[D, 'SECRET_SEARCH']]),
  'Receipts_v2.csv': csv(['Transaction Made At', 'Description'], [[D, 'SECRET_RECEIPT']]),
  'Registration.csv': csv(['Registered At', 'Registration Ip'], [[D, 'SECRET_REGISTRATION']]),
  'Ad_Targeting.csv': csv(['Member Age', 'Buyer Groups'], [['SECRET_AGE', 'SECRET_BUYER']]),
  'Ads Clicked.csv': csv(['Ad clicked Date', 'Ad Title/Id'], [[D, 'SECRET_AD']]),
  'Inferences_about_you.csv': csv(['Category', 'Type of inference', 'Description', 'Inference'], [['x', 'x', 'x', 'SECRET_INFERENCE']]),
  'Topical_profile_inferences_alpha.csv': csv(['ScoreType', 'Topic', 'Value', 'Type'], [['x', 'SECRET_TOPIC', '1', 'x']]),
  'Jobs/Job Applications.csv': csv(['Application Date', 'Company Name', 'Job Title'], [[MDY, 'SECRET_EMPLOYER', 'SECRET_JOB']]),
  'Jobs/Saved Jobs.csv': csv(['Saved Date', 'Job Title', 'Company Name'], [[MDY, 'SECRET_SAVED_JOB', 'x']]),
  'SavedJobAlerts.csv': csv(['ALERT_PARAMETERS', 'QUERY_CONTEXT', 'SAVED_SEARCH_ID'], [['SECRET_ALERT', 'x', '1']]),
  // Files the story engine does read: only dates and types may come out, never names or text.
  'Invitations.csv': csv(['From', 'To', 'Sent At', 'Message', 'Direction', 'inviterProfileUrl', 'inviteeProfileUrl'],
    [['SECRET_INVITER', 'Alex', MDY, 'SECRET_INVITE_NOTE', 'INCOMING', 'https://x/SECRET_URL', '']]),
  'Recommendations_Received.csv': csv(['First Name', 'Last Name', 'Company', 'Job Title', 'Text', 'Creation Date', 'Status'],
    [['SECRET_RECOMMENDER', 'SECRET_LAST', 'SECRET_CO', 'x', 'SECRET_RECOMMENDATION_TEXT', MDY, 'VISIBLE']]),
  'Endorsement_Given_Info.csv': csv(['Endorsement Date', 'Skill Name', 'Endorsee First Name', 'Endorsee Last Name', 'Endorsee Public Url', 'Endorsement Status'],
    [[D + ' UTC', 'Design', 'SECRET_ENDORSEE', 'x', 'x', 'ACCEPTED']]),
  'Member_Follows.csv': csv(['Date', 'Status', 'FullName'], [[D, 'Active', 'SECRET_FOLLOWED_PERSON']]),
  'Events.csv': csv(['Event Name', 'Event Time', 'Status', 'External Url'], [['SECRET_EVENT_NAME', 'May 5, 2026 6:00 PM - May 5, 2026 8:00 PM', 'APPROVED', 'x']]),
  'Saved_Items.csv': csv(['savedItem', 'CreatedTime'], [['https://SECRET_SAVED', D]]),
  'Learning.csv': csv(['Content Title', 'Content Description', 'Content Type', 'Content Last Watched Date (if viewed)', 'Content Completed At (if completed)', 'Content Saved', 'Notes taken on videos (if taken)'],
    [['SECRET_COURSE', 'x', 'COURSE', '2026-05-05 10:00 UTC', 'N/A', 'false', 'SECRET_NOTE']]),
};

const brief = (opts) => {
  const { facts } = parseExport({ ...sample(), ...planted });
  return JSON.stringify(buildBrief(facts, { includePosts: true, includeCompanies: true, includeName: true, ...opts }));
};

test('no planted secret reaches the brief, with every opt-in switched on', () => {
  const text = brief();
  const leaks = text.match(/SECRET_\w+|secret_email/g);
  assert.equal(leaks, null, `leaked: ${leaks}`);
});

test('no connection, endorser or invitation names reach the brief', () => {
  const text = brief();
  // Every fake person in the sample export is "<first name> Example".
  assert.doesNotMatch(text, /\bExample\b/);
});

test('switching opt-ins off removes post text, companies and the name', () => {
  const text = brief({ includePosts: false, includeCompanies: false, includeName: false });
  assert.doesNotMatch(text, /postOpenings|newConnectionsByCompany|Alex/);
});

test('the brief covers one year, with only the year before as a baseline', () => {
  const b = JSON.parse(brief());
  assert.equal(b.year, 2026);
  for (const h of b.highlights) assert.doesNotMatch(h, /20(1\d|2[0-4])/, h);
});

test('parseDate reads every format in a LinkedIn export', () => {
  const cases = {
    '2026-03-14 07:41:22': '2026-03-14T07:41:22', '2026/03/14 07:41:22 UTC': '2026-03-14T07:41:22', '2026-03-14 07:41 UTC': '2026-03-14T07:41:00',
    '3/14/26, 9:41 PM': '2026-03-14T21:41:00', '12/1/25, 10:05 AM': '2025-12-01T10:05:00', 'Thu Mar 14 07:41:22 UTC 2026': '2026-03-14T07:41:22',
    'Mar 14, 2026 7:00 PM - Mar 14, 2026 9:00 PM': '2026-03-14T19:00:00', 'You uploaded a photo on March 14, 2026 at 10:00 AM': '2026-03-14T12:00:00',
  };
  for (const [v, iso] of Object.entries(cases)) assert.equal(parseDate(v)?.toISOString().slice(0, 19), iso, v);
  assert.equal(parseDate('N/A'), null);
  assert.equal(parseDate('Mar 2026').getMonth(), 2);
});
