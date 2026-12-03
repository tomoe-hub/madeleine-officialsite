'use strict';

(() => {
  const root = new URL('../', document.currentScript.src);
  const pageLocation = new URL(window.location.href);
  if (root.protocol !== 'file:' && pageLocation.pathname.endsWith('/index.html')) {
    pageLocation.pathname = pageLocation.pathname.slice(0, -'index.html'.length);
    history.replaceState(history.state, '', pageLocation);
  }

  const currentPage = document.body.dataset.page;
  // File previews need the document name. A web server resolves directory indexes.
  const pageUrl = (path) => new URL(root.protocol === 'file:' ? `${path}index.html` : path, root);
  const pages = { home: pageUrl(''), concept: pageUrl('concept/'), service: pageUrl('service/') };
  const { home, concept } = pages;
  const image = (name) => new URL(`assets/images/top/${name}`, root);
  const homeSection = (hash) => currentPage === 'home' ? hash : new URL(hash, home);
  const current = (page) => currentPage === page ? ' aria-current="page"' : '';

  document.querySelector('[data-site-header]').outerHTML = `
    <header class="site-header">
      <a class="wordmark" href="${home}" aria-label="MADELEINE TOP"${current('home')}>
        MADELEINE<span>Private Photo Essay</span>
      </a>
      <button class="menu-button" type="button" aria-label="メニューを開く" aria-controls="site-menu" aria-expanded="false">
        <span aria-hidden="true"></span>
      </button>
    </header>
    <dialog class="site-menu" id="site-menu" aria-label="サイトメニュー">
      <button class="menu-button menu-button--close" type="button" aria-label="メニューを閉じる" autofocus>
        <span aria-hidden="true"></span>
      </button>
      <div class="site-menu__layout">
        <div class="site-menu__visual">
          <img class="site-menu__phone" src="${image('fv-spimage1.webp')}" width="1142" height="1804" alt="フォトエッセイのアプリ画面と特別製の鍵">
          <p>出版社監修の問いを手掛かりに、<br>選りすぐりの10枚とあなたの言葉で編むデジタル・フォトエッセイ</p>
          <div class="store-badges">
            <img src="${image('fv-btn-appstore.webp')}" width="654" height="240" alt="App Store">
            <img src="${image('fv-btn-googleplay.webp')}" width="810" height="240" alt="Google Play">
          </div>
        </div>
        <div class="site-menu__links">
          <img class="site-menu__logo" src="${image('madeleine-logo.svg')}" width="170" height="300" alt="">
          <nav aria-label="メインナビゲーション">
            <a class="site-menu__title" href="${home}" lang="en">MADELEINE</a>
            <ul lang="en">
              <li><a href="${concept}"${current('concept')}>Concept</a></li>
              <li><a href="${homeSection('#line-up')}">Products</a></li>
              <li><a href="${homeSection('#stories')}">User Voices</a></li>
              <li><a href="${homeSection('#how-to-use')}">Shopping Guide</a></li>
              <li><span>Help</span></li>
            </ul>
          </nav>
        </div>
      </div>
    </dialog>`;

  document.querySelector('[data-site-footer]').outerHTML = `
    <footer class="site-footer">
      <div class="site-footer__main">
        <a href="#" aria-label="MADELEINE ページ先頭">
          <img class="site-footer__logo" src="${image('madeleine-logo.svg')}" width="170" height="300" alt="" loading="lazy">
        </a>
        <nav class="site-footer__sections" aria-label="フッターナビゲーション" lang="en">
          <a href="${concept}"${current('concept')}>Concept</a>
          <a href="${homeSection('#how-to-use')}">How to use</a>
          <a href="${homeSection('#line-up')}">Products</a>
          <a href="${homeSection('#how-to-make-it')}">Flow</a>
          <a href="${homeSection('#stories')}">Scene</a>
          <span>Production Period</span>
        </nav>
        <ul class="site-footer__info">
          <li>運営会社</li>
          <li>お問い合わせ</li>
          <li>利用規約</li>
          <li>プライバシーポリシー</li>
        </ul>
      </div>
      <div class="site-footer__credits" lang="en">
        <small>© 22nd Century Art Co.,Ltd</small>
        <small>Produced by <img src="${image('22nd-century-art-logo.svg')}" width="150" height="43" alt="22世紀アート" loading="lazy"></small>
      </div>
    </footer>`;

  for (const link of document.querySelectorAll('[data-site-route]')) {
    const route = link.dataset.siteRoute;
    if (Object.hasOwn(pages, route)) link.href = pages[route];
  }

  const menu = document.querySelector('.site-menu');
  const menuButton = document.querySelector('.site-header .menu-button');

  menuButton.addEventListener('click', () => {
    menu.showModal();
    menuButton.setAttribute('aria-expanded', 'true');
  });

  menu.querySelector('.menu-button--close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => menuButton.setAttribute('aria-expanded', String(menu.open)));
  menu.querySelector('nav').addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;

    menu.close();
    if (link.getAttribute('href').startsWith('#')) {
      const target = document.getElementById(link.hash.slice(1));
      target?.setAttribute('tabindex', '-1');
      target?.focus({ preventScroll: true });
    }
  });
})();
