/* JJMMC ERP — Mobile sidebar drawer */
(function () {
  function decodeMojibakeText(input) {
    let out = String(input ?? '');
    const suspicious = /[ÃÂâð]|�|â€¦|â€”|â€|Â·/;
    if (!suspicious.test(out)) return out;

    // Try UTF-8 recovery from mojibake ("Ã", "â€¦", "ðŸ...", etc.).
    for (let i = 0; i < 2; i++) {
      try {
        const decoded = decodeURIComponent(escape(out));
        if (decoded === out) break;
        out = decoded;
      } catch {
        break;
      }
    }

    // Final cleanup for common display artifacts.
    out = out
      .replace(/Â·/g, '·')
      .replace(/â€¦/g, '…')
      .replace(/â€”/g, '—')
      .replace(/â€“/g, '–')
      .replace(/â€˜/g, "'")
      .replace(/â€™/g, "'")
      .replace(/â€œ|â€/g, '"')
      .replace(/�/g, '');

    return out;
  }

  function sanitizeDisplayText(input) {
    const fixed = decodeMojibakeText(input);
    return fixed
      .replace(/\bundefined\b/g, '-')
      .replace(/\bNaN\b/g, '-');
  }

  function normalizeNodeText(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const original = node.nodeValue;
      if (!original || !original.trim()) continue;
      const next = sanitizeDisplayText(original);
      if (next !== original) node.nodeValue = next;
    }
  }

  function normalizeAttributes(root) {
    if (!(root instanceof Element)) return;
    const attrs = ['title', 'placeholder', 'aria-label'];
    const nodes = [root, ...root.querySelectorAll('*')];
    nodes.forEach((el) => {
      attrs.forEach((name) => {
        const val = el.getAttribute(name);
        if (!val) return;
        const next = sanitizeDisplayText(val);
        if (next !== val) el.setAttribute(name, next);
      });
    });
  }

  function installTextNormalizer() {
    const run = (root) => {
      normalizeNodeText(root);
      normalizeAttributes(root);
    };

    run(document.body);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target?.nodeValue) {
          const next = sanitizeDisplayText(m.target.nodeValue);
          if (next !== m.target.nodeValue) m.target.nodeValue = next;
          continue;
        }
        m.addedNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const next = sanitizeDisplayText(node.nodeValue);
            if (next !== node.nodeValue) node.nodeValue = next;
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            run(node);
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function init() {
    installTextNormalizer();

    const sidebar = document.querySelector('.sidebar');
    const topbar  = document.querySelector('.topbar');
    if (!sidebar || !topbar) return;

    // Overlay
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    // Hamburger button
    const toggle = document.createElement('button');
    toggle.className = 'menu-toggle';
    toggle.setAttribute('aria-label', 'Toggle menu');
    toggle.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <line x1="3" y1="6"  x2="21" y2="6"/>
      <line x1="3" y1="12" x2="21" y2="12"/>
      <line x1="3" y1="18" x2="21" y2="18"/>
    </svg>`;

    // Insert hamburger as first child of topbar
    topbar.insertBefore(toggle, topbar.firstChild);

    function openSidebar() {
      sidebar.classList.add('open');
      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function closeSidebar() {
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
      document.body.style.overflow = '';
    }

    toggle.addEventListener('click', () => {
      sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
    });
    overlay.addEventListener('click', closeSidebar);

    // Close on nav link click (single-page portals)
    sidebar.querySelectorAll('a[data-sec]').forEach((a) => {
      a.addEventListener('click', () => {
        if (window.innerWidth <= 900) closeSidebar();
      });
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSidebar();
    });

    // Resize: close drawer if resized to desktop
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) closeSidebar();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
