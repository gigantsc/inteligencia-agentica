/* Inteligência Agêntica — comportamento do shell compartilhado (header/footer).
   Carregado em todas as páginas via <script src="/static/site-shell.js" defer>. */
(function () {
  'use strict';

  var header = document.getElementById('iaSiteHeader');
  if (!header) return;

  var menu = document.getElementById('iaMobileMenu');
  var btn = document.getElementById('iaMenuBtn');
  var open = false;

  function setOpen(next) {
    open = !!next;
    if (menu) menu.classList.toggle('is-open', open);
    if (btn) {
      btn.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    }
    document.body.classList.toggle('ia-menu-open', open);
  }

  if (btn && menu) {
    btn.addEventListener('click', function (event) {
      event.preventDefault();
      setOpen(!open);
    });

    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setOpen(false);
    });

    document.addEventListener('click', function (event) {
      if (open && !header.contains(event.target)) setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && open) setOpen(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024 && open) setOpen(false);
    });
  }

  /* Dropdown de produtos (desktop). */
  var productsBtn = document.getElementById('iaProductsBtn');
  var productsMenu = document.getElementById('iaProductsMenu');
  if (productsBtn && productsMenu) {
    var dropdown = productsBtn.parentElement;

    var setProductsOpen = function (next) {
      dropdown.classList.toggle('is-open', next);
      productsBtn.setAttribute('aria-expanded', next ? 'true' : 'false');
    };

    productsBtn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      setProductsOpen(!dropdown.classList.contains('is-open'));
    });

    productsMenu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setProductsOpen(false);
    });

    document.addEventListener('click', function (event) {
      if (!dropdown.contains(event.target)) setProductsOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setProductsOpen(false);
    });
  }

  /* Link ativo conforme a rota. */
  var pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  var active = '';
  if (pathname === '/') active = 'home';
  else if (pathname.indexOf('/ferramentas-hermes-agent') === 0) active = 'tools';
  else if (pathname.indexOf('/comandos') === 0) active = 'commands';
  else if (pathname.indexOf('/cases') === 0) active = 'cases';
  else if (pathname.indexOf('/blog') === 0 || pathname.indexOf('/tags/') === 0) active = 'blog';
  else if (pathname.indexOf('/curso-hermes-agent') === 0) active = 'course';
  else if (pathname.indexOf('/mediaflowmz') === 0 || pathname.indexOf('/cinemaker') === 0) active = 'products';
  else if (pathname.indexOf('/ao-vivo') === 0) active = 'live';

  if (active) {
    document.querySelectorAll('[data-ia-nav]').forEach(function (link) {
      if (link.getAttribute('data-ia-nav') === active) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  /* Tracking único de CTA do shell (evita duplicar com os scripts antigos). */
  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-ia-cta]');
    if (!el) return;
    var href = el.getAttribute('href') || '';
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'cta_click',
      event_category: 'CTA',
      event_action: 'Click CTA',
      event_label: (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60) || 'CTA',
      cta_name: 'site_shell_' + (el.getAttribute('data-ia-cta') || 'link'),
      cta_location: el.closest('.ia-footer') ? 'footer' : 'header',
      destination_url: href,
      page_path: window.location.pathname
    });
    event.stopPropagation();
  }, true);
})();
