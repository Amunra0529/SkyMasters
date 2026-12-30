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
  // 1. Selector dinámico de idioma: España (ES) y Reino Unido (EN)
  //    Botones separados [data-set-lang] + compatibilidad con .lang-toggle
  // ========================================================
  const langToggleButtons = document.querySelectorAll('.lang-toggle');
  const langSeparateButtons = document.querySelectorAll('.lang-btn[data-set-lang]');
  let currentLang = localStorage.getItem('skymaster_lang') || 'es';

  function applyLanguage(lang) {
    const isEn = lang === 'en';
    currentLang = isEn ? 'en' : 'es';
    localStorage.setItem('skymaster_lang', currentLang);
    document.documentElement.lang = currentLang;

    // Traducir toda la página de forma reversible (España -> ES, Reino Unido -> EN)
    if (window.SkyMasterI18n && typeof window.SkyMasterI18n.apply === 'function') {
      window.SkyMasterI18n.apply(currentLang);
    } else {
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
    }

    // Marcar botón activo en botones separados (ES / EN)
    langSeparateButtons.forEach(btn => {
      const btnLang = btn.getAttribute('data-set-lang');
      const isActive = btnLang === currentLang;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    // Compatibilidad con cualquier botón toggle único heredado
    langToggleButtons.forEach(btn => {
      const flagEn = btn.querySelector('.flag-en, .flag-us');
      const flagEs = btn.querySelector('.flag-es, .flag-ve');
      if (flagEn) flagEn.style.display = isEn ? 'block' : 'none';
      if (flagEs) flagEs.style.display = isEn ? 'none' : 'block';
      btn.setAttribute('data-lang', currentLang);
      btn.setAttribute(
        'title',
        isEn
          ? 'Current language: English (UK) - Click to switch to Español (España)'
          : 'Idioma actual: Español (España) - Clic para cambiar a English (UK)'
      );
    });

    // Notificar a módulos con traducciones dinámicas (ej. Dashboard / Gráficas)
    window.dispatchEvent(new CustomEvent('skymaster:langchange', { detail: { lang: currentLang } }));
  }

  langSeparateButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetLang = btn.getAttribute('data-set-lang');
      if (targetLang && targetLang !== currentLang) {
        applyLanguage(targetLang);
      }
    });
  });

  langToggleButtons.forEach(btn => {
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
      e.preventDefault();
      e.stopPropagation();
      const header = btn.closest('.skymaster-navbar');
      const navEl = header ? header.querySelector('nav') : null;
      const navLinks = header ? header.querySelector('.nav-links') : null;
      const iconMenu = btn.querySelector('.icon-menu');
      const iconClose = btn.querySelector('.icon-close');

      if (navEl || navLinks) {
        const isOpen = navEl ? navEl.classList.toggle('nav-open') : false;
        if (navLinks) navLinks.classList.toggle('nav-open', isOpen);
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

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllMobileMenus();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 990) closeAllMobileMenus();
  });

  function closeAllMobileMenus() {
    document.querySelectorAll('.skymaster-navbar').forEach(header => {
      const nav = header.querySelector('nav');
      const links = header.querySelector('.nav-links');
      if (nav) nav.classList.remove('nav-open');
      if (links) links.classList.remove('nav-open');
      const btn = header.querySelector('.nav-hamburger');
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
  // 3. Animación suave de paralaje en Hero de Sobre Nosotros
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
