/**
 * ===================================================
 * Script Global: SkyMaster Aviation System
 * Selector dinámico de idioma (ES/EN), alertas, menú móvil,
 * navbar transparente y paralaje corporativo
 * ===================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  console.log('✈️ [SkyMaster] Frontend interactivo inicializado.');

  // ========================================================
  // 0. Auto-cierre de alertas flash o notificaciones
  // ========================================================
  const alertBanners = document.querySelectorAll('.alert-banner');
  alertBanners.forEach(banner => {
    setTimeout(() => {
      banner.style.opacity = '0';
      banner.style.transition = 'opacity 0.5s ease';
      setTimeout(() => banner.remove(), 500);
    }, 5000);
  });

  // ========================================================
  // 1. Selector dinámico de idioma (ES/EN) con persistencia
  //    Compatible con [data-es][data-en] y evento skymaster:langchange
  // ========================================================
  const langButtons = document.querySelectorAll('.lang-toggle');
  let currentLang = localStorage.getItem('skymaster_lang') || 'es';

  function applyLanguage(lang) {
    const isEn = lang === 'en';
    currentLang = isEn ? 'en' : 'es';
    localStorage.setItem('skymaster_lang', currentLang);
    document.documentElement.lang = currentLang;

    // Actualizar todos los elementos traducibles declarativos ([data-es][data-en])
    const translatableEls = document.querySelectorAll('[data-es][data-en]');
    translatableEls.forEach(el => {
      const targetText = el.getAttribute(`data-${currentLang}`);
      if (targetText) {
        if (targetText.includes('<') && targetText.includes('>')) {
          el.innerHTML = targetText;
        } else {
          el.textContent = targetText;
        }
      }
    });

    // Sincronizar todos los botones de idioma (navbar pública y administrativa)
    langButtons.forEach(btn => {
      const flagUs = btn.querySelector('.flag-us');
      const flagVe = btn.querySelector('.flag-ve');
      if (flagUs) flagUs.style.display = isEn ? 'block' : 'none';
      if (flagVe) flagVe.style.display = isEn ? 'none' : 'block';
      btn.setAttribute('data-lang', currentLang);
      btn.setAttribute(
        'title',
        isEn
          ? 'Current language: English (US) - Click to switch to Español (VE)'
          : 'Idioma actual: Español (VE) - Clic para cambiar a English (US)'
      );
    });

    // Notificar a módulos con traducciones dinámicas (ej. Dashboard / Gráficas)
    window.dispatchEvent(new CustomEvent('skymaster:langchange', { detail: { lang: currentLang } }));
  }

  langButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const nextLang = currentLang === 'es' ? 'en' : 'es';
      applyLanguage(nextLang);
    });
  });

  // Aplicar idioma guardado al cargar
  applyLanguage(currentLang);

  // ========================================================
  // 2. Control del Menú Hamburguesa Móvil Responsivo
  // ========================================================
  const hamburgerButtons = document.querySelectorAll('.nav-hamburger');
  hamburgerButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const header = btn.closest('.skymaster-navbar');
      const navEl = header ? header.querySelector('nav') : null;
      const iconMenu = btn.querySelector('.icon-menu');
      const iconClose = btn.querySelector('.icon-close');

      if (navEl) {
        const isOpen = navEl.classList.toggle('nav-open');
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
    document.querySelectorAll('.skymaster-navbar nav.nav-open').forEach(nav => {
      nav.classList.remove('nav-open');
      const header = nav.closest('.skymaster-navbar');
      const btn = header ? header.querySelector('.nav-hamburger') : null;
      if (btn) {
        const iconMenu = btn.querySelector('.icon-menu');
        const iconClose = btn.querySelector('.icon-close');
        if (iconMenu && iconClose) {
          iconMenu.style.display = 'block';
          iconClose.style.display = 'none';
        }
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ========================================================
  // 3. Navbar Transparente para Index, About y Contact
  // ========================================================
  const needsTransparentNavbar =
    document.body.classList.contains('index-white-bg') ||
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
  // 4. Animación suave de paralaje en Hero de Sobre Nosotros
  // ========================================================
  const bossBgLayer =
    document.getElementById('boss-hero-parallax-layer') ||
    document.getElementById('president-boss-img');
  if (bossBgLayer) {
    let ticking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(() => {
            const scrollY = window.scrollY;
            if (scrollY < 1400) {
              bossBgLayer.style.transform = `translate3d(0, ${scrollY * 0.22}px, 0)`;
            }
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );
  }
});
