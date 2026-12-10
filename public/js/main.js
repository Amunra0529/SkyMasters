/**
 * ===================================================
 * Script Global: SkyMaster Aviation System
 * Selector dinámico de idioma, cotizadores y hangares
 * ===================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  console.log('✈️ [SkyMaster] Frontend interactivo de referencia inicializado.');

  // ========================================================
  // 1. Selector dinámico de idioma con localStorage
  // ========================================================
  let currentLang = localStorage.getItem('skymaster_lang') || 'es';
  const langToggleBtn = document.getElementById('lang-toggle-btn');

  function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('skymaster_lang', lang);

    // Actualizar todos los elementos traducibles
    const translatableEls = document.querySelectorAll('[data-es][data-en]');
    translatableEls.forEach(el => {
      const targetText = el.getAttribute(`data-${lang}`);
      if (targetText) {
        if (targetText.includes('<') && targetText.includes('>')) {
          el.innerHTML = targetText;
        } else {
          el.textContent = targetText;
        }
      }
    });

    // Actualizar banderas del botón
    if (langToggleBtn) {
      const flagUs = langToggleBtn.querySelector('.flag-us');
      const flagVe = langToggleBtn.querySelector('.flag-ve');

      if (lang === 'es') {
        if (flagVe) flagVe.style.display = 'block';
        if (flagUs) flagUs.style.display = 'none';
        langToggleBtn.setAttribute('data-lang', 'es');
        langToggleBtn.setAttribute('title', 'Idioma actual: Español (VE) - Clic para cambiar a English (US)');
      } else {
        if (flagVe) flagVe.style.display = 'none';
        if (flagUs) flagUs.style.display = 'block';
        langToggleBtn.setAttribute('data-lang', 'en');
        langToggleBtn.setAttribute('title', 'Current language: English (US) - Click to switch to Español (VE)');
      }
    }
  }

  if (langToggleBtn) {
    langToggleBtn.addEventListener('click', () => {
      const newLang = currentLang === 'es' ? 'en' : 'es';
      applyLanguage(newLang);
    });
  }

  // Aplicar idioma guardado al cargar
  applyLanguage(currentLang);

  // ========================================================
  // 2. Control del Menú Hamburguesa Móvil
  // ========================================================
  const hamburgerButtons = document.querySelectorAll('.nav-hamburger');
  hamburgerButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const header = btn.closest('.skymaster-navbar');
      if (!header) return;
      const navLinks = header.querySelector('.nav-links');
      const iconMenu = btn.querySelector('.icon-menu');
      const iconClose = btn.querySelector('.icon-close');

      if (navLinks) {
        navLinks.classList.toggle('nav-open');
        const isOpen = navLinks.classList.contains('nav-open');

        if (iconMenu && iconClose) {
          iconMenu.style.display = isOpen ? 'none' : 'block';
          iconClose.style.display = isOpen ? 'block' : 'none';
        }
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      }
    });
  });

  document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => closeAllMobileMenus());
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.skymaster-navbar')) {
      closeAllMobileMenus();
    }
  });

  function closeAllMobileMenus() {
    document.querySelectorAll('.nav-links.nav-open').forEach(menu => {
      menu.classList.remove('nav-open');
    });
    document.querySelectorAll('.nav-hamburger').forEach(btn => {
      const iconMenu = btn.querySelector('.icon-menu');
      const iconClose = btn.querySelector('.icon-close');
      if (iconMenu && iconClose) {
        iconMenu.style.display = 'block';
        iconClose.style.display = 'none';
      }
      btn.setAttribute('aria-expanded', 'false');
    });
  }

  // ========================================================
  // 3. Navbar Transparente para Index, About y Contact (como en Imagen 1)
  // ========================================================
  const needsTransparentNavbar = document.body.classList.contains('index-white-bg') || 
                                 document.body.classList.contains('is-index-page') ||
                                 document.body.classList.contains('about-page-body') ||
                                 document.body.classList.contains('contact-page-body');
  const publicNavbar = document.querySelector('.skymaster-navbar');

  if (needsTransparentNavbar && publicNavbar) {
    const onScrollNavbar = () => {
      if (window.scrollY > 35) {
        publicNavbar.classList.add('navbar-scrolled');
      } else {
        publicNavbar.classList.remove('navbar-scrolled');
      }
    };
    window.addEventListener('scroll', onScrollNavbar, { passive: true });
    onScrollNavbar();
  }

  // ========================================================
  // 4. ANIMACIÓN SUAVE DE DESPLAZAMIENTO / PARALAJE PARA LA FOTO DEL JEFE
  // ========================================================
  const bossBgLayer = document.getElementById('boss-hero-parallax-layer') || document.getElementById('president-boss-img');
  if (bossBgLayer) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          if (scrollY < 1400) {
            // Desplazamiento suave con factor de paralaje 0.22 al bajar
            bossBgLayer.style.transform = `translate3d(0, ${scrollY * 0.22}px, 0)`;
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }
});
