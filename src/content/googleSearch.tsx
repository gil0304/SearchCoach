import { createRoot, type Root } from 'react-dom/client';
import { extractQueryFromUrl } from '../lib/extractQuery';
import { getSettings } from '../lib/storage';
import contentCss from './content.css?inline';
import { Panel } from './Panel';

const HOST_ID = 'search-coach-host';

let lastUrl = location.href;
let lastQuery: string | null = null;
let root: Root | null = null;

async function mount() {
  const query = extractQueryFromUrl(location.href);
  if (!query) {
    unmount();
    return;
  }

  const settings = await getSettings();
  if (!settings.showPanel) {
    unmount();
    return;
  }

  if (query === lastQuery && document.getElementById(HOST_ID)) {
    return;
  }
  lastQuery = query;

  let host = document.getElementById(HOST_ID) as HTMLElement | null;
  if (!host) {
    host = document.createElement('div');
    host.id = HOST_ID;
    document.documentElement.appendChild(host);

    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = contentCss;
    shadow.appendChild(style);

    const mountPoint = document.createElement('div');
    mountPoint.className = 'sc-root';
    shadow.appendChild(mountPoint);

    root = createRoot(mountPoint);
  }

  root?.render(<Panel query={query} mode={settings.mode} />);
}

function unmount() {
  const host = document.getElementById(HOST_ID);
  if (host) {
    root?.unmount();
    root = null;
    host.remove();
  }
  lastQuery = null;
}

function watchUrl() {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    void mount();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void mount());
} else {
  void mount();
}

setInterval(watchUrl, 800);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) {
    lastQuery = null;
    void mount();
  }
});
