(() => {
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const themeButton = document.querySelector('.theme-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.primary-nav');
  const layerTabs = [...document.querySelectorAll('.flow-node[role="tab"]')];
  const layerPanel = document.querySelector('#layer-detail');
  const layerName = document.querySelector('#layer-name');
  const layerDescription = document.querySelector('#layer-description');
  const layerDetails = {
    client: {
      title: 'Browser / client',
      description: 'Displays the interface, gathers user actions, sends HTTP requests and renders the response.'
    },
    server: {
      title: 'Server / API',
      description: 'Routes requests, checks access, validates input and returns a status with response data.'
    },
    database: {
      title: 'Database',
      description: 'Persists application records. The API reads or writes them; the browser does not connect directly.'
    }
  };

  // Prefer the visitor's saved theme, then fall back to the system preference.
  let savedTheme = '';
  try {
    savedTheme = localStorage.getItem('dipul-portfolio-theme') || '';
  } catch {
    savedTheme = '';
  }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeMeta?.setAttribute('content', theme === 'dark' ? '#181a17' : '#f5f4ef');
    if (themeButton) {
      const next = theme === 'dark' ? 'light' : 'dark';
      themeButton.setAttribute('aria-label', `Switch to ${next} theme`);
      const label = themeButton.querySelector('.theme-label');
      if (label) label.textContent = `${next === 'dark' ? 'Dark' : 'Light'} mode`;
    }
  }

  applyTheme(initialTheme);
  themeButton?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem('dipul-portfolio-theme', next);
    } catch {
      // The selected theme still applies for this page view when storage is unavailable.
    }
  });

  // Keep the mobile menu's visual state and accessible expanded state together.
  menuButton?.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    navigation?.classList.toggle('is-open', !isOpen);
  });

  navigation?.addEventListener('click', (event) => {
    if (event.target instanceof HTMLAnchorElement && menuButton) {
      menuButton.setAttribute('aria-expanded', 'false');
      navigation.classList.remove('is-open');
    }
  });

  // Update the inspector panel and maintain roving keyboard focus across tabs.
  function activateLayer(tab, moveFocus = false) {
    const detail = layerDetails[tab.dataset.layer];
    if (!detail || !layerPanel || !layerName || !layerDescription) return;

    layerTabs.forEach((item) => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.setAttribute('tabindex', selected ? '0' : '-1');
      item.classList.toggle('is-selected', selected);
    });
    layerPanel.setAttribute('aria-labelledby', tab.id);
    layerName.textContent = detail.title;
    layerDescription.textContent = detail.description;
    if (moveFocus) tab.focus();
  }

  layerTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateLayer(tab));
    tab.addEventListener('keydown', (event) => {
      let nextIndex = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % layerTabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + layerTabs.length) % layerTabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = layerTabs.length - 1;
      else return;
      event.preventDefault();
      activateLayer(layerTabs[nextIndex], true);
    });
  });
})();
