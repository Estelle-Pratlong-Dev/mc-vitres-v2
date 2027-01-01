// Navigation de la page d'accueil : menu mobile, accessibilité et section active.
document.addEventListener('DOMContentLoaded', function () {
  const navLinks = document.querySelectorAll('#navMain .nav-link');
  const sections = document.querySelectorAll('#accueil, main section[id]');
  const navToggle = document.getElementById('navToggle');
  const navMain = document.getElementById('navMain');
  const mainNav = document.getElementById('mainNav');

  if (!navToggle || !navMain || !mainNav || !sections.length) {
    return;
  }

  // Le menu reste accessible sans JavaScript ; seule la version enrichie le replie.
  mainNav.classList.add('nav-enhanced');

  function setMenuOpen(open) {
    navMain.classList.toggle('show', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }

  navToggle.addEventListener('click', function () {
    setMenuOpen(!navMain.classList.contains('show'));
  });

  // Referme le menu après une navigation ou via Échap et restaure le focus.
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      setMenuOpen(false);
    });
  });

  mainNav.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navMain.classList.contains('show')) {
      setMenuOpen(false);
      navToggle.focus();
    }
  });

  // La dernière section est active en bas de page, même si sa hauteur
  // ne permet pas de la faire défiler jusqu'au haut de la fenêtre.
  function activateNav() {
    let currentId = sections[0].id;
    const navHeight = mainNav.getBoundingClientRect().height + 12;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const atBottom = maxScroll > 0 && window.scrollY >= maxScroll - 2;

    if (atBottom) {
      currentId = sections[sections.length - 1].id;
    } else {
      sections.forEach(function (section) {
        if (section.getBoundingClientRect().top <= navHeight) {
          currentId = section.id;
        }
      });
    }

    navLinks.forEach(function (link) {
      const active = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('active', active);

      // Les liens sont des ancres dans une page unique, d'où aria-current="location".
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // Actualise les états de la navigation pendant le défilement et au redimensionnement.
  function updateNav() {
    activateNav();
    mainNav.classList.toggle('scrolled', window.scrollY > 20);
  }

  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', function () {
    if (window.innerWidth >= 992) {
      setMenuOpen(false);
    }
    updateNav();
  });

  updateNav();
});
