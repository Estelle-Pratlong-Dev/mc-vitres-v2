const { test } = require('node:test');
const assert = require('node:assert/strict');

// À lancer sur le serveur Apache local, jamais sur des données de production.
const siteUrl = process.env.MCVITRES_TEST_URL;
const base = siteUrl ? new URL(siteUrl) : null;

function get(url, options = {}) {
  const target = new URL(url, base);
  assert.equal(target.origin, base.origin);
  return fetch(target, { redirect: 'manual', signal: AbortSignal.timeout(10000), ...options });
}

test('HTTP : pages publiques et ressources statiques', { skip: !base }, async () => {
  for (const url of ['/', '/pages/mentions-legales.html', '/pages/politique-confidentialite.html',
    '/assets/css/styles.css', '/assets/js/script.js', '/assets/js/site.js',
    '/assets/img/favicon.svg', '/assets/img/apple-touch-icon.png', '/assets/img/og-image.png', '/robots.txt', '/sitemap.xml']) {
    const response = await get(url);
    assert.equal(response.status, 200, url);
  }

  const css = await get('/assets/css/styles.css');
  assert.match(css.headers.get('cache-control') || '', /no-cache/);
  const home = await get('/');
  assert.match(home.headers.get('content-security-policy') || '', /default-src 'self'/);
  if (base.hostname !== 'mc-vitres.fr') {
    assert.match(home.headers.get('x-robots-tag') || '', /noindex/);
  }
});

test('HTTP : vraies 404, même avec une URL imbriquée', { skip: !base }, async () => {
  for (const url of ['/introuvable-test', '/introuvable-test/sous-page', '/introuvable-test.php', '/404.html']) {
    const response = await get(url);
    assert.equal(response.status, 404, url);
    const html = await response.text();
    assert.match(html, /Page introuvable/);
    assert.match(html, /href="\/assets\/css\/styles\.css"/);
    assert.match(html, /href="\/"[^>]*>Retour à l'accueil/);
    for (const [, ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (ref.startsWith('/')) {
        const resource = await get(new URL(ref, response.url));
        assert.equal(resource.status, 200, ref);
      }
    }
  }
});

test('HTTP : redirection de l’ancien lien et protection des fichiers de travail', { skip: !base }, async () => {
  const old = await get('/mentions-legales.html');
  assert.equal(old.status, 301);
  assert.equal(new URL(old.headers.get('location'), base).pathname, '/pages/mentions-legales.html');

  for (const url of ['/docs/audit-prepublication.md', '/tests/site.test.cjs', '/.git/HEAD', '/README.md', '/LICENSE']) {
    const response = await get(url);
    assert.ok([403, 404].includes(response.status), url + ' : ' + response.status);
  }
});
