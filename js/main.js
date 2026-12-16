/**
 * Módulo único de JavaScript do cliente (VanillaJS puro, sem dependências).
 * Responsabilidades:
 *   1. Menu mobile acessível (ARIA + tecla Escape + clique externo)
 *   2. Scroll-spy do sumário (TOC) com IntersectionObserver
 *   3. Banner inferior de aviso +18 / cookies dismissível em localStorage (não bloqueante)
 *   4. CTA fixo no mobile para a marca #1 após passar da tabela comparativa
 *   5. Rastreamento leve de cliques de saída via atributos data-track
 */

const NOTICE_STORAGE_KEY = 'mx_notice_dismissed_v1';

/**
 * 1) Menu mobile acessível.
 */
function initMobileNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.querySelector('[data-nav-menu]');
  if (!toggle || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute(
      'aria-label',
      open ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'
    );
  };

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  // Fecha ao pressionar Escape e devolve o foco ao botão
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  // Fecha ao clicar fora do menu
  document.addEventListener('click', (event) => {
    if (!menu.classList.contains('is-open')) return;
    if (!menu.contains(event.target) && !toggle.contains(event.target)) {
      setOpen(false);
    }
  });

  // Fecha ao navegar por um link do menu
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      setOpen(false);
    }
  });
}

/**
 * 2) Scroll-spy do sumário (TOC) usando IntersectionObserver.
 */
function initTocScrollSpy() {
  const tocNav = document.querySelector('[data-toc]');
  if (!tocNav || !('IntersectionObserver' in window)) return;

  const links = Array.from(tocNav.querySelectorAll('[data-toc-link]'));
  if (links.length === 0) return;

  const linkMap = new Map();
  const headings = [];

  for (const link of links) {
    const id = link.getAttribute('data-toc-link');
    if (!id) continue;
    const heading = document.getElementById(id);
    if (heading) {
      linkMap.set(id, link);
      headings.push(heading);
    }
  }

  if (headings.length === 0) return;

  let activeId = headings[0].id;

  const setActiveLink = (id) => {
    if (!id || !linkMap.has(id)) return;
    activeId = id;
    for (const [key, link] of linkMap.entries()) {
      const isCurrent = key === id;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  setActiveLink(activeId);

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

      if (visible.length > 0) {
        setActiveLink(visible[0].target.id);
      }
    },
    {
      rootMargin: '-80px 0px -65% 0px',
      threshold: 0,
    }
  );

  for (const heading of headings) {
    observer.observe(heading);
  }
}

/**
 * 3) Banner inferior +18 / cookies dismissível em localStorage (não bloqueante).
 * Retorna função auxiliar informando se o banner ainda está visível.
 */
function initNoticeBanner(onDismiss) {
  const banner = document.querySelector('[data-notice-banner]');
  const dismissBtn = document.querySelector('[data-notice-dismiss]');
  if (!banner || !dismissBtn) {
    return { isVisible: () => false };
  }

  let dismissed = false;
  try {
    dismissed = window.localStorage.getItem(NOTICE_STORAGE_KEY) === '1';
  } catch {
    dismissed = false;
  }

  if (!dismissed) {
    banner.hidden = false;
  }

  dismissBtn.addEventListener('click', () => {
    banner.hidden = true;
    try {
      window.localStorage.setItem(NOTICE_STORAGE_KEY, '1');
    } catch {
      // Ignora em navegadores com armazenamento bloqueado
    }
    if (typeof onDismiss === 'function') {
      onDismiss();
    }
  });

  return {
    isVisible: () => !banner.hidden,
  };
}

/**
 * 4) CTA fixo no mobile para a marca #1 após o usuário passar da tabela comparativa.
 */
function initStickyMobileCta(isNoticeBannerVisible) {
  const stickyEl = document.querySelector('[data-sticky-cta]');
  if (!stickyEl) return () => {};

  const anchorEl =
    document.querySelector('[data-comparison-table]') ||
    document.querySelector('.brand-card');

  let passedAnchor = false;

  const syncVisibility = () => {
    const shouldShow = passedAnchor && !isNoticeBannerVisible();
    stickyEl.classList.toggle('is-visible', shouldShow);
    stickyEl.setAttribute('aria-hidden', String(!shouldShow));
  };

  if (anchorEl && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        // Exibe somente depois que a tabela/card saiu pelo topo da tela
        passedAnchor = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
        syncVisibility();
      },
      { threshold: 0 }
    );
    observer.observe(anchorEl);
  } else {
    // Fallback para páginas sem tabela comparativa
    const onScroll = () => {
      passedAnchor = window.scrollY > 480;
      syncVisibility();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  return syncVisibility;
}

/**
 * 5) Captura padronizada de cliques de saída com atributos data-track
 * (preparado para telemetria leve e Cloudflare Web Analytics).
 */
function initOutboundTracking() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-track]');
    if (!target) return;

    const payload = {
      event: target.getAttribute('data-track') || 'outbound_click',
      brand: target.getAttribute('data-brand') || '',
      href: target.getAttribute('href') || '',
      pagePath: window.location.pathname,
      timestamp: Date.now(),
    };

    // Dispara evento DOM customizado para eventual integração sem acoplamento
    window.dispatchEvent(new CustomEvent('outbound:track', { detail: payload }));
  });
}

// Inicialização segura do módulo
function bootstrap() {
  initMobileNav();
  initTocScrollSpy();

  let syncSticky = () => {};
  const bannerControl = initNoticeBanner(() => syncSticky());
  syncSticky = initStickyMobileCta(bannerControl.isVisible);

  initOutboundTracking();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}