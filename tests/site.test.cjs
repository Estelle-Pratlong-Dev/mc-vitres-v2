const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const pages = [
  'index.html',
  'pages/mentions-legales.html',
  'pages/politique-confidentialite.html',
  'pages/404.html'
];
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

// Contrôle les liens internes, l'identité et les titres sans dépendance de test externe.
for (const page of pages) {
  test(page + ' : liens, ressources et structure', () => {
    const html = read(page);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'Identifiants HTML uniques');
    assert.equal((html.match(/<h1(?:\s|>)/gi) || []).length, 1);
    assert.match(html, /rel="apple-touch-icon".*\/assets\/img\/apple-touch-icon\.png/);
    const footer = html.match(/<footer>[\s\S]*?<\/footer>/)[0];
    assert.match(footer, /href="\/pages\/mentions-legales\.html"/);
    assert.match(footer, /href="\/pages\/politique-confidentialite\.html"/);
    assert.match(footer, /href="https:\/\/dev\.estelle-pratlong\.fr\//);

    for (const [, ref] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (ref.startsWith('#')) {
        assert.ok(ids.includes(ref.slice(1)), 'Ancre existante : ' + ref);
      } else if (ref.startsWith('/')) {
        const target = ref.split(/[?#]/)[0].slice(1) || 'index.html';
        assert.ok(fs.existsSync(path.join(root, target)), 'Ressource existante : ' + ref);
      } else {
        assert.match(ref, /^(https?:|mailto:|tel:)/, 'Pas de chemin local relatif : ' + ref);
      }
    }
  });
}

test('SEO : domaine, aperçu et sitemap cohérents', () => {
  const home = read('index.html');
  const data = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const canonical = home.match(/rel="canonical" href="([^"]+)"/)[1];
  const image = home.match(/property="og:image" content="([^"]+)"/)[1];
  assert.equal(data.url, canonical);
  assert.equal(data.image, image);
  assert.equal(home.match(/property="og:url" content="([^"]+)"/)[1], canonical);
  const sitemap = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(sitemap, [canonical]);
  assert.ok(read('robots.txt').includes('Sitemap: ' + new URL('sitemap.xml', canonical).href));
  assert.ok(fs.existsSync(path.join(root, new URL(image).pathname.slice(1))));
  const icon = fs.readFileSync(path.join(root, 'assets/img/apple-touch-icon.png'));
  assert.equal(icon.readUInt32BE(16), 180);
  assert.equal(icon.readUInt32BE(20), 180);
});

// DOM minimal isolé : fait exécuter le vrai script avec des états et des événements contrôlés.
function element(id, top = 0, href = '') {
  const classes = new Set();
  const attrs = new Map([['href', href]]);
  const handlers = new Map();
  return {
    id,
    top,
    focused: false,
    classList: {
      add: value => classes.add(value),
      contains: value => classes.has(value),
      toggle(value, force = !classes.has(value)) {
        force ? classes.add(value) : classes.delete(value);
        return force;
      }
    },
    setAttribute: (name, value) => attrs.set(name, value),
    getAttribute: name => attrs.get(name),
    removeAttribute: name => attrs.delete(name),
    addEventListener: (name, cb) => handlers.set(name, cb),
    fire: (name, event = {}) => handlers.get(name)?.(event),
    getBoundingClientRect() { return { top: this.top, height: 70 }; },
    focus() { this.focused = true; }
  };
}

function fixture() {
  const ids = ['accueil', 'apropos', 'services', 'zone', 'contact'];
  const sections = ids.map((id, i) => element(id, i * 400));
  const links = ids.map(id => element('', 0, '#' + id));
  const navToggle = element('navToggle');
  const navMain = element('navMain');
  const mainNav = element('mainNav');
  const events = {};
  const window = {
    innerWidth: 375,
    innerHeight: 700,
    scrollY: 0,
    addEventListener: (name, callback) => { events[name] = callback; }
  };
  const doc = {
    documentElement: { scrollHeight: 2000 },
    getElementById: id => ({ navToggle, navMain, mainNav })[id],
    querySelectorAll: selector => selector === '#navMain .nav-link' ? links : sections,
    addEventListener: (_, callback) => callback()
  };
  vm.runInNewContext(read('assets/js/script.js'), { document: doc, window });
  return { sections, links, navToggle, navMain, mainNav, events, window };
}

test('menu mobile : ouvrir, fermer avec Échap et préserver les états ARIA', () => {
  const { navToggle, navMain, mainNav } = fixture();
  navToggle.fire('click');
  assert.ok(navMain.classList.contains('show'));
  assert.equal(navToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(navToggle.getAttribute('aria-label'), 'Fermer le menu');
  mainNav.fire('keydown', { key: 'Escape' });
  assert.equal(navMain.classList.contains('show'), false);
  assert.equal(navToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(navToggle.focused, true);
});

test('menu mobile : fermeture sur un lien et au passage en mode bureau', () => {
  const { navToggle, navMain, links, window, events } = fixture();
  navToggle.fire('click');
  links[1].fire('click');
  assert.equal(navMain.classList.contains('show'), false);
  navToggle.fire('click');
  window.innerWidth = 1200;
  events.resize();
  assert.equal(navMain.classList.contains('show'), false);
  assert.equal(navToggle.getAttribute('aria-expanded'), 'false');
});

test('section active : une seule ancre, y compris au bas de page', () => {
  const { links, sections, window, events } = fixture();
  const active = () => links.filter(link => link.classList.contains('active'));
  assert.equal(active()[0].getAttribute('href'), '#accueil');
  window.scrollY = 800;
  sections.forEach((section, i) => { section.top = i * 400 - 800; });
  events.scroll();
  assert.equal(active().length, 1);
  assert.equal(active()[0].getAttribute('href'), '#services');
  assert.equal(active()[0].getAttribute('aria-current'), 'location');

  // Le haut de Contact est encore sous la barre à la position de défilement maximale.
  window.scrollY = 1300;
  sections.forEach((section, i) => { section.top = i * 400 - 1300; });
  events.scroll();
  assert.equal(active().length, 1);
  assert.equal(active()[0].getAttribute('href'), '#contact');
  assert.equal(links[2].getAttribute('aria-current'), undefined);
});
