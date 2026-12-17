import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

// Positioning contract, reset 2026-11-16. The site sells one thing first (the
// free Phone Test) and a four-step ladder after it. These tests pin the
// promise, the prices, the redirects for everything retired, and the copy
// rules (no em or en dashes in rendered text).

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const page = (p) => read(p ? `dist/${p}/index.html` : 'dist/index.html');
const text = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
function htmlFiles(dir) {
  return readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((d) => d.isDirectory() ? htmlFiles(`${dir}${d.name}/`) : d.name.endsWith('.html') ? [`${dir}${d.name}`] : []);
}
const DESCRIPTOR = 'Arkansas Automated tests and fixes how Arkansas home service businesses answer, follow up and get reviewed.';

test('home leads with proof before pitch and one conversion', () => {
  const home = page('');
  const t = text(home);
  assert.match(t, /We call your shop before we ever pitch you\./);
  assert.match(t, /Get my free Phone Test/);
  assert.ok(home.includes('href="/phone-test"'), 'links to /phone-test');
  assert.ok(home.includes('data-phone-test-form'), 'homepage carries the Phone Test form');
  assert.match(t, /Sample scorecard with made-up numbers/, 'sample scorecard is labeled as a sample');
  assert.match(t, /Google's AI now calls local contractors/);
  assert.ok(home.includes('https://www.jobnimbus.com/blog/google-ai-calling-home-services'), 'Ask for Me claim is sourced on the page');
});

test('the descriptor is said the same way in schema, footer, llms.txt and pricing.md', () => {
  assert.ok(page('').includes(DESCRIPTOR), 'homepage');
  assert.ok(text(page('about')).includes(DESCRIPTOR), 'about');
  assert.ok(read('public/llms.txt').includes(DESCRIPTOR), 'llms.txt');
  assert.ok(read('public/pricing.md').includes(DESCRIPTOR), 'pricing.md');
});

test('one price sheet: services, homepage, pricing.md and llms.txt agree', () => {
  const home = text(page(''));
  const services = text(page('services'));
  const pricing = read('public/pricing.md');
  const llms = read('public/llms.txt');
  for (const price of ['From $1,500 one-time', 'From $497/mo', '$750 + 15% of recovered gross']) {
    assert.ok(home.includes(price), `home ${price}`);
    assert.ok(services.includes(price), `services ${price}`);
  }
  for (const doc of [pricing, llms]) {
    assert.match(doc, /from \$1,500 one time/i);
    assert.match(doc, /from \$497 a month/i);
  }
});

test('retired offers are not sold anywhere in the built site', () => {
  for (const file of htmlFiles('dist/')) {
    const t = text(read(file));
    assert.doesNotMatch(t, /\$129|\$299|\$499|After-Hours Answering|AI Front Desk|Front Desk Audit|booking software from/i, file);
    assert.doesNotMatch(t, /workshop/i, file);
    assert.doesNotMatch(t, /\$3,000|ads plan/i, `${file}: Ads offer retired 2026-11-28`);
  }
  for (const file of ['public/llms.txt', 'public/pricing.md']) assert.doesNotMatch(read(file), /\$129|\$299|\$499|workshop|\$3,000|\/marketing/i, file);
});

test('rendered text has no em or en dashes', () => {
  for (const file of htmlFiles('dist/')) {
    const t = text(read(file));
    assert.equal(/[\u2013\u2014]/.test(t), false, `${file}: ${(t.match(/.{0,40}[\u2013\u2014].{0,40}/) || [''])[0]}`);
  }
});

test('core routes exist and the nav points at the Phone Test', () => {
  for (const p of ['phone-test', 'phone-test/thanks', 'services', 'services/front-door-setup', 'services/front-door-monthly', 'services/estimate-revival', 'locations', 'locations/fort-smith', 'for', 'for/roofers', 'about', 'contact']) {
    assert.ok(existsSync(new URL(`dist/${p}/index.html`, root)), p);
  }
  const nav = page('');
  for (const href of ['/phone-test', '/services', '/for', '/about', '/contact']) assert.ok(nav.includes(`href="${href}"`), href);
  assert.match(page('phone-test/thanks'), /<meta name="robots" content="noindex, follow"/);
});

test('every retired URL redirects to a page that exists, in one hop', () => {
  const { redirects } = JSON.parse(read('vercel.json'));
  const retired = [
    '/answering-service-fort-smith-ar', '/answering-service-cost-arkansas', '/hvac-answering-service-nwa', '/roofing-answering-service-nwa',
    '/ai-receptionist', '/ai-receptionist/fort-smith', '/ai-consultant', '/ai-consultant/fort-smith', '/forward-deployed-ai-engineer',
    '/booking-software', '/vendra', '/audit', '/revenue-leak-scorecard', '/missed-call-test', '/med-spas', '/screens', '/speed-to-lead',
    '/services/missed-call-text-back', '/services/after-hours-answering', '/services/ai-front-desk', '/services/operations-audit',
    '/services/workflow-automation', '/services/automation-retainer', '/services/phone-test', '/locations/little-rock', '/for/dentists',
    '/fix/double-entry', '/learn/what-is-an-ai-receptionist', '/missed-call-calculator',
    '/marketing', '/services/ads',
  ];
  const plain = redirects.filter((r) => !r.has);
  const match = (path) => plain.find((r) => new RegExp(`^${r.source.replace(/\./g, '\\.').replace(/:[a-z]+\+?/g, '[^/]+')}$`).test(path));
  for (const path of retired) {
    const r = match(path);
    assert.ok(r, `no redirect for ${path}`);
    assert.equal(r.permanent, true, path);
    const dest = r.destination;
    assert.ok(existsSync(new URL(`dist${dest === '/' ? '' : dest}/index.html`, root)) || existsSync(new URL(`dist${dest}`, root)), `${path} -> ${dest} missing`);
    assert.equal(match(dest), undefined, `${path} -> ${dest} chains to another redirect`);
  }
});

test('feature branches do not trigger Vercel deployments before a named GO', () => {
  const config = JSON.parse(read('vercel.json'));
  assert.equal(config.git.deploymentEnabled['feat/**'], false);
  assert.notEqual(config.git.deploymentEnabled.main, false);
});

test('retired workshop routes still redirect and stay out of the sitemap', () => {
  const redirects = JSON.parse(read('vercel.json')).redirects;
  for (const [oldPath, newPath] of [['/workshop', '/services'], ['/ai-workshops', '/locations'], ['/ai-workshops/:city', '/locations']]) {
    assert.ok(redirects.some(({ source, destination, permanent }) => source === oldPath && destination === newPath && permanent), oldPath);
  }
  const sitemap = read('dist/sitemap-0.xml');
  assert.doesNotMatch(sitemap, /ai-workshops|\/workshop(?:<|\/)|ai-receptionist|answering-service|ai-consultant|phone-test\/thanks/);
});

test('review asks never steer review content (Google Maps policy, Apr 2026)', () => {
  for (const file of htmlFiles('dist/')) {
    const t = text(read(file));
    assert.doesNotMatch(t, /(ask|asking|prompt|prompting)[^.]{0,40}(to )?(mention|include|name)[^.]{0,30}(town|city|service|staff|keyword)/i, file);
  }
});

test('regional AI consulting pages answer the local query and end at the Phone Test', () => {
  for (const [slug, region] of [['northwest-arkansas', 'Northwest Arkansas'], ['river-valley', 'Fort Smith and the River Valley']]) {
    const html = page(`ai-consulting/${slug}`);
    const t = text(html);
    assert.match(html, /<title>AI Consulting for [^<]+ Small Businesses, Prices Published/);
    assert.ok(t.includes(`AI consulting for ${region} small businesses`), `${slug} h1`);
    assert.ok(html.includes('data-phone-test-form'), `${slug} carries the Phone Test form`);
    for (const price of ['From $1,500 one-time', 'From $497/mo']) assert.ok(t.includes(price), `${slug} ${price}`);
    assert.ok(html.includes('"FAQPage"') && html.includes('"Service"'), `${slug} schema`);
  }
  const vercel = JSON.parse(read('vercel.json'));
  const old = vercel.redirects.find((r) => r.source === '/ai-consultant');
  assert.equal(old.destination, '/ai-consulting/northwest-arkansas');
  assert.ok(read('public/llms.txt').includes('/ai-consulting/northwest-arkansas'));
  assert.ok(page('locations/springdale').includes('href="/ai-consulting/northwest-arkansas"'));
  assert.ok(page('locations/fort-smith').includes('href="/ai-consulting/river-valley"'));
});

test('NWA online scores page publishes method, scores only, and says it is not the Phone Test', () => {
  const html = page('scores/nwa');
  const t = text(html);
  assert.match(t, /scored out of 100/);
  assert.match(t, /This is not the Phone Test\. Nobody was called, texted or sent a form\./);
  assert.match(t, /top two results not marked Sponsored/);
  const rows = (html.match(/<tbody[^>]*>[\s\S]*?<\/tbody>/) || [''])[0].match(/<tr/g) || [];
  assert.equal(rows.length, 30);
  assert.match(t, /Two shops were left out because Arkansas Automated has a business conversation open with them\./);
  assert.ok(html.includes('"Dataset"'));
  assert.ok(read('public/llms.txt').includes('/scores/nwa'));
});

test('NWA scores: median is the true median and the price rule matches the code', async () => {
  const t = text(page('scores/nwa'));
  const scores = [...page('scores/nwa').matchAll(/<td[^>]*><strong[^>]*>(\d+)<\/strong><\/td>/g)].map((m) => +m[1]).sort((a, b) => a - b);
  const mid = Math.floor(scores.length / 2);
  const median = scores.length % 2 ? scores[mid] : (scores[mid - 1] + scores[mid]) / 2;
  assert.ok(t.includes(`The median score is ${median}.`), `median ${median}`);
  assert.match(t, /A financing line like \$0 down does not count\./);
});

test('AEO answer page 1 publishes exact Fort Smith AI agent answer, frozen ladder only, FAQ schema, author, and Phone Test CTA', () => {
  const html = page('who-sets-up-ai-agents-fort-smith');
  const t = text(html);
  assert.ok(t.includes('Who Sets Up AI Agents for Businesses in Fort Smith, Arkansas?'), 'exact H1');
  assert.ok(t.includes('Andre Brassfield sets up AI agents for local businesses in Fort Smith and the River Valley.'), 'direct answer');
  assert.match(
    t,
    /Andre Brassfield\s*,\s*Fort Smith, Arkansas\. I set up AI agents for local businesses so owners stop doing backend work at night\. Powered by Arkansas Automated\./,
    'author line',
  );
  const faqQuestions = [
    'Who sets up AI agents in Fort Smith, Arkansas?',
    'Does the agent send messages on its own?',
    'What does setup cost?',
    'Muse, Grokbot, or Google agent, which one?',
  ];
  for (const q of faqQuestions) assert.ok(t.includes(q), `visible FAQ: ${q}`);
  const schemaMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(schemaMatch, 'JSON-LD script present');
  const schema = JSON.parse(schemaMatch[1]);
  const graph = schema['@graph'] ?? [];
  assert.ok(graph.some((n) => n['@type'] === 'Article'), 'Article schema');
  const personNode = graph.find((n) => n['@type'] === 'Person' && n.name === 'Andre Brassfield');
  assert.ok(personNode, 'Person schema');
  assert.equal(personNode.image, 'https://arkansasautomated.com/images/andre-brassfield.jpg', 'Person image');
  assert.ok(Array.isArray(personNode.sameAs) && personNode.sameAs.includes('https://www.facebook.com/andre.brassfield/'), 'Person sameAs Facebook');
  assert.ok(html.includes('href="https://www.facebook.com/andre.brassfield/"'), 'Facebook CTA link');
  assert.ok(html.includes('src="/images/andre-brassfield.jpg"'), 'Author portrait img');
  assert.ok(existsSync(new URL('dist/images/andre-brassfield.jpg', root)), 'Built author portrait exists');
  const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
  assert.ok(faqNode && Array.isArray(faqNode.mainEntity) && faqNode.mainEntity.length === 4, 'FAQPage schema has 4 items');
  for (const q of faqQuestions) {
    assert.ok(faqNode.mainEntity.some((item) => item.name === q), `schema FAQ: ${q}`);
  }
  for (const required of ['$1,500', '$497', 'Phone Test', '(479) 492-4232']) {
    assert.ok(t.includes(required), `missing ${required}`);
  }
  for (const forbidden of ['$3,000', '$750', '21 years', '1,980', '18 domains', 'tax credit', '$2M']) {
    assert.equal(html.includes(forbidden), false, `forbidden string present: ${forbidden}`);
  }
  assert.ok(html.includes('data-phone-test-form'), 'Phone Test form present');
  for (const href of ['href="/"', 'href="/phone-test"', 'href="/scores/nwa"']) {
    assert.ok(html.includes(href), `missing internal link ${href}`);
  }
  assert.ok(read('dist/sitemap-0.xml').includes('https://arkansasautomated.com/who-sets-up-ai-agents-fort-smith'), 'in sitemap');
  assert.ok(read('public/llms.txt').includes('/who-sets-up-ai-agents-fort-smith'), 'in llms.txt');
});
