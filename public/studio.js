/* Salma Studio OS — Workshop Controller, Precision CAD Viewport & Visual Engine */
(() => {
  'use strict';

  const STAGES = ['Inquiry', 'Proof Sent', 'Advance Paid', 'Cutting', 'LED & Glue', 'Dispatched'];
  const STAGE_LABELS = {
    'Inquiry': '1. New Message',
    'Proof Sent': '2. Proof Sent',
    'Advance Paid': '3. Advance Paid',
    'Cutting': '4. Cutting',
    'LED & Glue': '5. LED & Packing',
    'Dispatched': '6. Sent!'
  };
  const STAGE_SHORT_LABELS = {
    'Inquiry': 'New Message',
    'Proof Sent': 'Proof Sent',
    'Advance Paid': 'Advance Paid',
    'Cutting': 'Cutting',
    'LED & Glue': 'LED & Packing',
    'Dispatched': 'Sent!'
  };
  const STAGE_COLORS = {
    'Inquiry': '#8C857B',
    'Proof Sent': '#C69749',
    'Advance Paid': '#2563EB',
    'Cutting': '#EA580C',
    'LED & Glue': '#9333EA',
    'Dispatched': '#15803D'
  };
  const SOCIAL_STATUSES = ['Ready', 'Filmed', 'Posted'];

  const TAB_META = {
    overview: { label: "Today's Work", key: '1' },
    cnc: { label: 'Cut Files (CNC)', key: '2' },
    visuals: { label: 'Make Insta Post', key: '3' },
    website: { label: 'My Website', key: '4' },
    orders: { label: 'Customer Orders', key: '5' },
    social: { label: 'Daily Post Ideas', key: '6' }
  };

  const TEMPLATE_DEFAULTS = {
    allah_muhammad_pair: { w: 305, h: 305 },
    allah_muhammad_arch: { w: 305, h: 406 },
    allah_muhammad_round: { w: 355, h: 355 },
    makkah_madinah_pair: { w: 305, h: 406 },
    bismillah_foyer: { w: 406, h: 203 },
    masyaallah_entrance: { w: 355, h: 203 },
    nikah_gift_stand: { w: 152, h: 152 },
    custom_nameplate: { w: 355, h: 203 }
  };

  const TEMPLATE_IMAGES = {
    allah_muhammad_pair: '/images/allah-muhammad-night.jpg',
    allah_muhammad_arch: '/images/allah-muhammad-arch-white.jpg',
    allah_muhammad_round: '/images/allah-muhammad-round-minimal.jpg',
    makkah_madinah_pair: '/images/makkah-madinah-teak-gold.jpg',
    bismillah_foyer: '/images/bismillah-foyer-frame.jpg',
    masyaallah_entrance: '/images/entrance-nameplate-led.jpg',
    nikah_gift_stand: '/images/nikah-gift-stand.jpg',
    custom_nameplate: '/images/entrance-nameplate-led.jpg'
  };

  const SIM_LAYER_ORDER = [
    '07_REG_PINS',
    '01_POCKET_ALIGN',
    '06_FLUTE_GROOVES',
    '02_LED_CHANNEL',
    '03_INNER_CUT',
    '04_OUTER_PROFILE',
    '05_GLUE_JIG'
  ];

  const SIM_LAYER_COLORS = {
    '07_REG_PINS': '#22D3EE',
    '01_POCKET_ALIGN': '#3B82F6',
    '06_FLUTE_GROOVES': '#EAB308',
    '02_LED_CHANNEL': '#22C55E',
    '03_INNER_CUT': '#F97316',
    '04_OUTER_PROFILE': '#EF4444',
    '05_GLUE_JIG': '#D946EF'
  };

  const BATCH_NEST_PALETTE = [
    { fill: 'rgba(198,151,73,0.26)', stroke: '#DFB76B', text: '#FAF4E8' },
    { fill: 'rgba(56,189,248,0.22)', stroke: '#38BDF8', text: '#E0F2FE' },
    { fill: 'rgba(52,211,153,0.22)', stroke: '#34D399', text: '#D1FAE5' },
    { fill: 'rgba(192,132,252,0.22)', stroke: '#C084FC', text: '#F3E8FF' },
    { fill: 'rgba(251,146,60,0.24)', stroke: '#FB923C', text: '#FFEDD5' },
    { fill: 'rgba(244,114,182,0.22)', stroke: '#F472B6', text: '#FCE7F3' }
  ];

  const VISUAL_TEMPLATES = {
    day_night_split: 'Day vs Night Split',
    editorial_poster: 'Simple Poster',
    nikah_gift: 'Nikah Gift Card',
    whatsapp_proof: 'WhatsApp Price Card',
    reel_cover: 'Insta Reel Cover'
  };

  const HOOK_TEMPLATES = [
    {
      title: 'Lights-Off Warm Glow Reveal',
      platform: 'IG Reel + FB Ad',
      hook: 'Wait until the room lights turn off on this Chennai teak pair.',
      caption: 'Handcrafted teak wood, soft dark felt, and warm yellow wall glow. Made in our Chennai workshop. Send your wall photo on WhatsApp for free size help.',
      hashtags: '#SalmaDesigns #ChennaiHomes #IslamicWallArt #TeakDecor #WarmLED'
    },
    {
      title: 'Nikah Gift Under ₹999',
      platform: 'IG Reel + Status',
      hook: 'A Nikah gift they keep on their shelf for ten years.',
      caption: 'Shiny mirror-gold Arabic calligraphy on fluted wood with a solid stand. Custom couple names and date added neatly. Starts at ₹499 with Chennai delivery.',
      hashtags: '#NikahGift #ChennaiWeddings #IslamicGifts #SalmaDesigns'
    },
    {
      title: 'Main Door Upgrade (Cordless)',
      platform: 'FB Click-to-WhatsApp',
      hook: 'No socket near your flat door? Go cordless with soft warm light.',
      caption: 'MasyaAllah family door nameplate in mirror gold on moisture-proof wood. Rechargeable USB-C battery hidden inside. DM your door photo for a free preview.',
      hashtags: '#ChennaiApartments #HousewarmingGift #NameplateChennai #OMR #AnnaNagar'
    },
    {
      title: 'Mirror Gold Peel Reveal',
      platform: 'IG Reel (12s)',
      hook: 'Sound on: peeling fresh protective film off shiny mirror-gold letters.',
      caption: 'Clean scratch-free finish. Every Arabic letter and dot sits neatly in its recessed groove and is checked by hand before packing.',
      hashtags: '#ASMRPeel #MadeInChennai #IslamicDecor #SalmaDesigns'
    }
  ];

  const state = {
    tab: 'overview',
    currency: 'INR',
    settings: {},
    analytics: null,
    radar: null,
    festiveRush: false,
    bqMode: 'mygate',
    products: [],
    orders: [],
    inventory: [],
    remnants: [],
    social_posts: [],
    socialFilter: 'All',
    ordersView: 'board',
    customerSearch: '',
    waReplyLang: 'en',
    pinBuffer: '',
    cncProMode: false,
    cncOrderId: null,
    cncOrderCustomer: '',
    cncMode: 'mockup',
    cncZoom: 100,
    cncData: null,
    cncBatchNest: null,
    cncRemnantMatch: null,
    cncLayers: {
      '01_POCKET_ALIGN': true,
      '02_LED_CHANNEL': true,
      '03_INNER_CUT': true,
      '04_OUTER_PROFILE': true,
      '05_GLUE_JIG': true,
      '06_FLUTE_GROOVES': true
    },
    sim: {
      playing: false,
      speed: 3,
      progress: 0,
      rafId: null,
      lastTs: 0,
      model: null
    },
    stack3d: {
      explode: 68,
      rotated: false
    },
    customSvg: '',
    visTemplate: 'day_night_split',
    visCarouselSlide: 0,
    visCustomDataUrl: '',
    prodCustomDataUrl: '',
    visImgCache: {},
    pendingProofGate: null,
    pendingBalanceGate: null,
    cmdIndex: 0,
    cmdMatches: []
  };

  const $ = (id) => document.getElementById(id);

  function showToast(msg, variant = '') {
    const el = $('studioToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-emerald', variant === 'emerald');
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.classList.remove('show');
      el.classList.remove('is-emerald');
    }, 2200);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  function formatMoney(inr, myr) {
    if (state.currency === 'MYR') {
      const v = myr != null ? Number(myr) : Math.round((Number(inr) || 0) / 10);
      return `RM ${Math.round(v).toLocaleString('en-MY')}`;
    }
    return `₹${Math.round(Number(inr) || 0).toLocaleString('en-IN')}`;
  }

  function cleanPhone(num) {
    return String(num || '').replace(/[^\d]/g, '');
  }

  function copyToClipboard(text, toastMsg = 'Copied to clipboard') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(toastMsg));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(toastMsg);
    }
  }

  function buildOrderProofUrl(order) {
    return `${window.location.origin}/proof?id=${encodeURIComponent(order.id)}`;
  }

  function copyProofLink(order) {
    if (!order || !order.id) return;
    copyToClipboard(buildOrderProofUrl(order), `Proof & UPI link copied for ${order.id}!`);
  }

  function triggerCsvExport() {
    const a = document.createElement('a');
    a.href = '/api/orders/export.csv';
    a.download = 'salma-orders.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('Exporting salma-orders.csv...');
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadEndpointOrFallback(url, fallbackFilename, fallbackBuilder, label) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const disp = res.headers.get('Content-Disposition') || '';
        const match = disp.match(/filename="?([^"]+)"?/i);
        const fname = (match && match[1]) ? match[1] : fallbackFilename;
        const blob = await res.blob();
        triggerBlobDownload(blob, fname);
        showToast(`Downloaded ${fname}`, 'emerald');
        return;
      }
    } catch (_) {
      // Fall through to graceful local export fallback
    }

    if (typeof fallbackBuilder === 'function') {
      const result = fallbackBuilder();
      if (result && result.blob) {
        triggerBlobDownload(result.blob, result.filename || fallbackFilename);
        showToast(`Exported ${result.filename || fallbackFilename}`, 'emerald');
        return;
      }
    }
    showToast(`${label || 'Export'} ready once server v2 endpoint is active`);
  }

  function downloadBackupDb() {
    downloadEndpointOrFallback(
      '/api/backup/download',
      `salma-studio-backup-${new Date().toISOString().slice(0, 10)}.db`,
      () => ({
        filename: `salma-studio-backup-${new Date().toISOString().slice(0, 10)}.json`,
        blob: new Blob([JSON.stringify({
          exported_at: new Date().toISOString(),
          source: 'salma-studio-client-snapshot',
          settings: state.settings,
          products: state.products,
          orders: state.orders,
          inventory: state.inventory,
          remnants: state.remnants,
          social_posts: state.social_posts
        }, null, 2)], { type: 'application/json' })
      }),
      'Backup Copy'
    );
  }

  function downloadBackupJson() {
    downloadEndpointOrFallback(
      '/api/backup/json',
      `salma-studio-snapshot-${new Date().toISOString().slice(0, 10)}.json`,
      () => ({
        filename: `salma-studio-snapshot-${new Date().toISOString().slice(0, 10)}.json`,
        blob: new Blob([JSON.stringify({
          exported_at: new Date().toISOString(),
          settings: state.settings,
          products: state.products,
          orders: state.orders,
          inventory: state.inventory,
          remnants: state.remnants,
          social_posts: state.social_posts
        }, null, 2)], { type: 'application/json' })
      }),
      'Data Copy'
    );
  }

  function csvCell(v) {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function downloadMetaCatalogCsv() {
    downloadEndpointOrFallback(
      '/api/catalog/meta.csv',
      'salma-meta-whatsapp-catalog.csv',
      () => {
        const origin = window.location.origin;
        const rows = [['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand']];
        (state.products || []).forEach((p) => {
          if (p.active === 0 || p.active === false) return;
          const inr = Number(p.price_inr ?? 0);
          const imgPath = p.image || p.image_url || '/images/allah-muhammad-night.jpg';
          const imgUrl = imgPath.startsWith('http') ? imgPath : `${origin}${imgPath}`;
          rows.push([
            `SLM-P-${p.id}`,
            p.title || p.name || 'Wall Frame',
            `${p.category || 'Islamic Wall Art'} · ${p.size || p.size_label || '12"x12"'} · Made in Chennai`,
            'in stock',
            'new',
            `${inr.toFixed(2)} INR`,
            `${origin}/#catalog`,
            imgUrl,
            'Salma Designs Chennai'
          ]);
        });
        const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
        return {
          filename: 'salma-meta-whatsapp-catalog.csv',
          blob: new Blob([csv], { type: 'text/csv;charset=utf-8' })
        };
      },
      'WhatsApp Catalog'
    );
  }

  /* ------------------------------------------------------------------------
     0. STUDIO PIN LOCK GATE
     ------------------------------------------------------------------------ */
  function isDefaultStudioPin() {
    const s = state.settings || {};
    if (s.pin_is_custom === true || s.studio_pin_custom === true || s.has_custom_pin === true) return false;
    if (s.studio_pin_is_default === false || s.is_default_pin === false) return false;
    const raw = String(s.studio_pin || '').trim();
    if (raw && raw !== '1234') return false;
    return true;
  }

  function updatePinUiStatus() {
    const isDef = isDefaultStudioPin();
    const demoBtn = $('btnPinDemoUnlock');
    if (demoBtn) demoBtn.classList.toggle('hidden', !isDef);
    const pill = $('studioPinStatusPill');
    if (pill) {
      pill.textContent = isDef ? 'Default 1234' : 'Custom PIN ✓';
      pill.className = `status-pill mono ${isDef ? 'status-neutral' : 'status-pass'}`;
    }
  }

  function renderPinDots(isError = false) {
    const wrap = $('pinDots');
    if (!wrap) return;
    wrap.classList.toggle('is-error', isError);
    wrap.querySelectorAll('.pin-dot').forEach((dot, idx) => {
      dot.classList.toggle('is-filled', idx < state.pinBuffer.length);
    });
  }

  function openPinOverlay() {
    const overlay = $('studioPinOverlay');
    if (!overlay) return;
    state.pinBuffer = '';
    if ($('pinErrorMsg')) $('pinErrorMsg').textContent = '';
    renderPinDots(false);
    updatePinUiStatus();
    overlay.classList.add('open');
    document.body.classList.add('is-pin-locked');
  }

  function unlockStudio(silent = false) {
    try {
      sessionStorage.setItem('salma_studio_unlocked', '1');
    } catch (_) {
      // Ignore restricted sessionStorage contexts
    }
    const overlay = $('studioPinOverlay');
    if (overlay) overlay.classList.remove('open');
    document.body.classList.remove('is-pin-locked');
    state.pinBuffer = '';
    renderPinDots(false);
    if (!state.dataLoaded) {
      loadStudioData();
    }
    if (!silent) showToast('Studio unlocked', 'emerald');
  }

  function lockStudio() {
    try {
      sessionStorage.removeItem('salma_studio_unlocked');
    } catch (_) {
      // Ignore restricted storage
    }
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    openPinOverlay();
    showToast('Studio locked');
  }

  async function verifyStudioPin(pin) {
    const cleaned = String(pin || '').trim();
    if (!cleaned) return;
    const errEl = $('pinErrorMsg');
    if (errEl) errEl.textContent = 'Checking PIN...';

    let verified = false;
    let decided = false;

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleaned })
      });
      if (res.status === 200) {
        const data = await res.json().catch(() => ({}));
        verified = Boolean(data.ok ?? data.valid ?? data.verified ?? data.authenticated ?? true);
        decided = true;
      } else if (res.status === 401 || res.status === 403) {
        verified = false;
        decided = true;
      }
    } catch (_) {
      // Network or offline fallback below
    }

    if (!decided) {
      const expected = String(state.settings.studio_pin || '1234').trim() || '1234';
      verified = cleaned === expected;
    }

    if (verified) {
      if (errEl) errEl.textContent = '';
      unlockStudio(false);
    } else {
      if (errEl) errEl.textContent = 'Incorrect PIN. Please try again.';
      renderPinDots(true);
      setTimeout(() => {
        state.pinBuffer = '';
        renderPinDots(false);
      }, 420);
    }
  }

  function pushPinDigit(digit) {
    if (state.pinBuffer.length >= 6) return;
    state.pinBuffer += String(digit);
    if ($('pinErrorMsg')) $('pinErrorMsg').textContent = '';
    renderPinDots(false);
    const targetLen = Math.max(4, Number(state.settings.studio_pin_len) || String(state.settings.studio_pin || '1234').length || 4);
    if (state.pinBuffer.length >= targetLen) {
      verifyStudioPin(state.pinBuffer);
    }
  }

  function initPinGate() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('unlocked') === '1') {
      unlockStudio(true);
      return;
    }
    let unlocked = false;
    try {
      unlocked = sessionStorage.getItem('salma_studio_unlocked') === '1';
    } catch (_) {
      unlocked = false;
    }
    if (!unlocked) {
      openPinOverlay();
    }
  }

  function getOrderThumbnail(order) {
    if (order.image) return order.image;
    const match = state.products.find(
      (p) =>
        (order.product_id && String(p.id) === String(order.product_id)) ||
        (order.product_title && p.title === order.product_title) ||
        (order.template_id && p.template_id === order.template_id)
    );
    if (match && (match.image || match.image_url)) return match.image || match.image_url;
    if (order.template_id && TEMPLATE_IMAGES[order.template_id]) return TEMPLATE_IMAGES[order.template_id];
    const title = String(order.product_title || order.product_name || '').toLowerCase();
    if (title.includes('compact') && title.includes('allah')) return '/images/allah-muhammad-compact-999.jpg';
    if (title.includes('kaaba') && !title.includes('madinah')) return '/images/makkah-kaaba-single-999.jpg';
    if (title.includes('dome') || (title.includes('madinah') && !title.includes('makkah'))) return '/images/madinah-dome-single-999.jpg';
    if (title.includes('allahu akbar')) return '/images/allahu-akbar-black-gold.jpg';
    if (title.includes('door strip')) return '/images/bismillah-door-strip.jpg';
    if (title.includes('compact') && title.includes('subhan')) return '/images/subhanallah-compact-white.jpg';
    if (title.includes('makkah') || title.includes('madinah')) return '/images/makkah-madinah-teak-gold.jpg';
    if (title.includes('arch')) return '/images/allah-muhammad-arch-white.jpg';
    if (title.includes('round')) return '/images/allah-muhammad-round-minimal.jpg';
    if (title.includes('subhan') || title.includes('triptych')) return '/images/subhanallah-triptych-white.jpg';
    if (title.includes('bismillah')) return '/images/bismillah-foyer-frame.jpg';
    if (title.includes('masya') || title.includes('entrance')) return '/images/entrance-nameplate-led.jpg';
    if (title.includes('nikah') || title.includes('stand')) return '/images/nikah-gift-stand.jpg';
    if (title.includes('mihrab')) return '/images/mihrab-wall-concept.jpg';
    return '/images/allah-muhammad-night.jpg';
  }

  function stageBadgeClass(stage) {
    if (stage === 'Dispatched') return 'status-pass';
    if (stage === 'Cutting' || stage === 'LED & Glue') return 'status-brass';
    if (stage === 'Proof Sent') return 'status-warn';
    return 'status-neutral';
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(errText || `HTTP ${res.status}`);
    }
    if (res.status === 204) return {};
    return res.json();
  }

  /* ------------------------------------------------------------------------
     NAVIGATION, CURRENCY & RAIL COUNTERS
     ------------------------------------------------------------------------ */
  function switchTab(tabName) {
    if (!TAB_META[tabName]) tabName = 'overview';
    state.tab = tabName;

    document.querySelectorAll('.studio-tab').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `tab-${tabName}`);
    });
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      if (btn.classList.contains('rail-item') || btn.classList.contains('dock-item')) {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      }
    });

    const crumb = $('topBreadcrumb');
    if (crumb) crumb.textContent = TAB_META[tabName].label;

    if (window.location.hash !== `#${tabName}`) {
      history.replaceState(null, '', `#${tabName}`);
    }

    if (tabName === 'cnc' && !state.cncData) {
      refreshCncPreview();
    }
    if (tabName === 'visuals') {
      renderVisualCanvas(false);
    }
  }

  function setCurrency(cur) {
    state.currency = cur;
    document.querySelectorAll('.currency-toggle button').forEach((b) => {
      b.classList.toggle('active', b.dataset.currency === cur);
    });
    renderOverview();
    renderCmsProducts();
    renderKanban();
    renderCustomerList();
    if (state.cncData) renderCncBom(state.cncData.bom);
  }

  function updateRailCounters() {
    const activeOrders = state.orders.filter((o) => (o.stage || o.status) !== 'Dispatched');
    const orderBadge = $('navOrderBadge');
    if (orderBadge) orderBadge.textContent = String(activeOrders.length);

    const socialBadge = $('navSocialBadge');
    if (socialBadge) socialBadge.textContent = String(state.social_posts.length);

    const ticketLink = $('railPrintTicketLink');
    if (ticketLink) {
      const targetOrder = activeOrders[0] || state.orders[0];
      ticketLink.href = targetOrder ? `/ticket?id=${encodeURIComponent(targetOrder.id)}` : '/ticket';
      ticketLink.title = targetOrder
        ? `Open Latest Job Sheet (${targetOrder.id})`
        : 'Open Latest Job Sheet';
    }
  }

  /* ------------------------------------------------------------------------
     ⌘K COMMAND PALETTE
     ------------------------------------------------------------------------ */
  function buildCommandItems() {
    const items = [];

    items.push({
      group: 'Help & Guide',
      title: 'How to Use Salma Studio (4 Easy Steps)',
      sub: 'Open the step-by-step plain-English starter guide',
      badge: 'Guide',
      keywords: 'help guide how to use steps tutorial beginner',
      run: () => openEasyGuideModal()
    });

    Object.entries(TAB_META).forEach(([id, meta]) => {
      items.push({
        group: 'Go to Section',
        title: meta.label,
        sub: `Open ${meta.label}`,
        badge: 'Open',
        keywords: `${meta.label} tab page ${id}`,
        run: () => switchTab(id)
      });
    });

    const topOrder = state.orders.find((o) => (o.stage || o.status) !== 'Dispatched') || state.orders[0];

    items.push(
      {
        group: 'Quick Tasks',
        title: 'Open WhatsApp Quick Replies (English & Tanglish)',
        sub: '6 instant Chennai replies with your live website & UPI ID',
        badge: 'Replies',
        keywords: 'whatsapp replies tanglish english copy price list proof balance',
        run: () => openWaRepliesModal()
      },
      {
        group: 'Quick Tasks',
        title: 'Download Shop QR Standee (PNG)',
        sub: 'Printable A5/A4 counter QR poster for pop-ups & shop desk',
        badge: 'QR PNG',
        keywords: 'qr standee poster print counter shop link share png',
        run: () => downloadShopQrStandeePng()
      },
      {
        group: 'Quick Tasks',
        title: 'Open Customer List & Repeat Buyers',
        sub: 'See every customer, total spent & repeat buyer offers',
        badge: 'Buyers',
        keywords: 'customer list repeat buyers history whatsapp offer',
        run: () => {
          switchTab('orders');
          setOrdersView('customers');
        }
      },
      {
        group: 'Quick Tasks',
        title: 'Take a New Customer Order',
        sub: 'Add a WhatsApp customer to your orders board',
        badge: '+ Order',
        keywords: 'new order create customer whatsapp',
        run: () => openNewOrderModal()
      },
      {
        group: 'Quick Tasks',
        title: 'Copy Proof & UPI Link for Latest Order',
        sub: topOrder
          ? `Copy link for ${topOrder.id} (${topOrder.customer || topOrder.customer_name || 'Customer'})`
          : 'Copy live Proof & 50% UPI link',
        badge: 'Proof',
        keywords: 'copy proof upi link qr top order approve',
        run: () => {
          if (topOrder) copyProofLink(topOrder);
          else showToast('No orders logged yet');
        }
      },
      {
        group: 'Quick Tasks',
        title: 'Download Orders as Excel (CSV)',
        sub: 'Save all customer orders as a spreadsheet',
        badge: 'Excel',
        keywords: 'export orders csv excel accounting money download',
        run: () => triggerCsvExport()
      },
      {
        group: 'Quick Tasks',
        title: 'Download Allah & Muhammad Cut File (.DXF)',
        sub: 'Save ready CNC cut file for the 12"×12" pair',
        badge: '.DXF',
        keywords: 'export dxf cut file allah muhammad cnc',
        run: async () => {
          $('cncTemplate').value = 'allah_muhammad_pair';
          $('cncW').value = 305;
          $('cncH').value = 305;
          switchTab('cnc');
          await refreshCncPreview();
          downloadCadFile('/api/cad/export/dxf', 'dxf');
        }
      },
      {
        group: 'Quick Tasks',
        title: 'Make Day vs Night Instagram Post',
        sub: 'Open Make Insta Post with the warm LED split style',
        badge: 'Post',
        keywords: 'visual day night split instagram reel poster photo',
        run: () => {
          selectVisualTemplate('day_night_split');
          switchTab('visuals');
        }
      },
      {
        group: 'Quick Tasks',
        title: 'Download Full Cut Pack (.ZIP)',
        sub: 'Wood cut file + gold acrylic file + glue guide',
        badge: '.ZIP',
        keywords: 'cut pack zip cnc download',
        run: () => downloadCadFile('/api/cad/export/pack', 'zip')
      },
      {
        group: 'Quick Tasks',
        title: 'Apartment & Wedding Bulk Quote',
        sub: 'Calculate discounts for 5+ flats or 25 to 100 Nikah gifts',
        badge: 'Quote',
        keywords: 'bulk quoter apartment wedding nikah group buy favors quote',
        run: () => openBulkQuoterModal()
      },
      {
        group: 'Quick Tasks',
        title: 'Nest All Paid Orders Together (Pro CNC)',
        sub: 'Arrange all Advance Paid orders on one 4×8 ft wood sheet',
        badge: 'Sheet',
        keywords: 'nest batch multi order paid sheet wood',
        run: () => {
          switchTab('cnc');
          setCncUiMode('pro');
          setCncMode('nesting');
          runBatchNestPaidOrders();
        }
      },
      {
        group: 'Quick Tasks',
        title: 'Download G-Code (.NC)',
        sub: 'Save machine toolpath file (Pro CNC)',
        badge: '.NC',
        keywords: 'gcode nc toolpath cnc router download',
        run: () => downloadGcodeFile()
      },
      {
        group: 'Quick Tasks',
        title: 'Make 6-Sec Reel Video',
        sub: 'Save a daylight-to-glow vertical video for Instagram Reels',
        badge: 'Reel',
        keywords: 'reel video webm instagram animation',
        run: () => {
          switchTab('visuals');
          exportReelVideoWebm();
        }
      },
      {
        group: 'Quick Tasks',
        title: 'Download WhatsApp Catalog',
        sub: 'Product list file for WhatsApp Business & Facebook Shop',
        badge: 'Catalog',
        keywords: 'meta whatsapp catalog csv shop',
        run: () => downloadMetaCatalogCsv()
      },
      {
        group: 'Quick Tasks',
        title: 'Save Backup Copy (.db)',
        sub: 'Safe backup of all your orders, stock & website prices',
        badge: 'Backup',
        keywords: 'backup database download save copy',
        run: () => downloadBackupDb()
      },
      {
        group: 'Quick Tasks',
        title: 'Lock Salma Studio',
        sub: 'Show the 4-digit PIN lock screen',
        badge: 'Lock',
        keywords: 'lock pin security logout',
        run: () => lockStudio()
      },
      {
        group: 'Quick Tasks',
        title: 'View My Website',
        sub: 'Open your live customer shop in a new tab',
        badge: '↗',
        keywords: 'live storefront website shop preview',
        run: () => window.open('/', '_blank', 'noopener')
      }
    );

    state.orders.forEach((o) => {
      const cust = o.customer || o.customer_name || 'Customer';
      const prod = o.product_title || o.product || 'Order';
      const stLabel = STAGE_SHORT_LABELS[o.stage || o.status || 'Inquiry'] || (o.stage || 'New Message');
      items.push({
        group: 'Orders · Open Cut File',
        title: `${o.id} · ${cust}`,
        sub: `${prod} · ${stLabel} · Open directly in Cut Files (CNC)`,
        badge: 'Cut File',
        keywords: `${o.id} ${cust} ${prod} cnc load cut file ${o.area || ''}`,
        run: () => loadOrderInCnc(o)
      });
      items.push({
        group: 'Print Job Sheets & Packing Slips',
        title: `${o.id} · ${cust} (Job Sheet)`,
        sub: `${prod} · ${stLabel} · ${o.area || 'Chennai'}`,
        badge: 'Job Sheet',
        keywords: `${o.id} ${cust} ${prod} ticket job sheet print ${o.area || ''}`,
        run: () => window.open(`/ticket?id=${encodeURIComponent(o.id)}`, '_blank', 'noopener')
      });
      items.push({
        group: 'Print Job Sheets & Packing Slips',
        title: `${o.id} · ${cust} (Gift & Packing Slip)`,
        sub: `${prod} · Print delivery & gift box slip`,
        badge: 'Slip',
        keywords: `${o.id} ${cust} ${prod} slip packing gift delivery`,
        run: () => window.open(`/slip?id=${encodeURIComponent(o.id)}`, '_blank', 'noopener')
      });
    });

    return items;
  }

  function renderCommandList(query = '') {
    const q = query.trim().toLowerCase();
    const all = buildCommandItems();
    const filtered = !q
      ? all
      : all.filter((it) => {
          const hay = `${it.title} ${it.sub} ${it.keywords}`.toLowerCase();
          return q.split(/\s+/).every((tok) => hay.includes(tok));
        });

    state.cmdMatches = filtered;
    if (state.cmdIndex >= filtered.length) state.cmdIndex = 0;

    const list = $('cmdResultsList');
    if (!filtered.length) {
      list.innerHTML = '<div class="kanban-empty">No matching command or order.</div>';
      return;
    }

    let lastGroup = '';
    list.innerHTML = filtered
      .map((it, idx) => {
        const groupHeader =
          it.group !== lastGroup
            ? `<div class="cmd-group-title">${escapeHtml(it.group)}</div>`
            : '';
        lastGroup = it.group;
        return `
          ${groupHeader}
          <button type="button" class="cmd-item ${idx === state.cmdIndex ? 'is-selected' : ''}" data-cmd-idx="${idx}" role="option">
            <span class="cmd-item-left">
              <span>
                <div class="cmd-item-title">${escapeHtml(it.title)}</div>
                <div class="cmd-item-sub">${escapeHtml(it.sub)}</div>
              </span>
            </span>
            <kbd class="kbd-chip kbd-light">${escapeHtml(it.badge)}</kbd>
          </button>
        `;
      })
      .join('');

    list.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.cmdIdx);
        executeCommand(idx);
      });
      btn.addEventListener('mouseenter', () => {
        state.cmdIndex = Number(btn.dataset.cmdIdx);
        list.querySelectorAll('.cmd-item').forEach((el, i) => {
          el.classList.toggle('is-selected', i === state.cmdIndex);
        });
      });
    });
  }

  function openCommandPalette() {
    const modal = $('cmdModal');
    modal.classList.add('open');
    state.cmdIndex = 0;
    const input = $('cmdSearchInput');
    input.value = '';
    renderCommandList('');
    setTimeout(() => input.focus(), 20);
  }

  function closeCommandPalette() {
    $('cmdModal').classList.remove('open');
  }

  function executeCommand(idx) {
    const item = state.cmdMatches[idx];
    if (!item) return;
    closeCommandPalette();
    item.run();
  }

  /* ------------------------------------------------------------------------
     EASY 4-STEP GUIDE (#salmaQuickGuide & #easyGuideModal)
     ------------------------------------------------------------------------ */
  function initQuickGuide() {
    const card = $('salmaQuickGuide');
    if (!card) return;
    let hidden = false;
    try {
      hidden = localStorage.getItem('salma_guide_hidden') === '1';
    } catch (_) {
      hidden = false;
    }
    card.classList.toggle('hidden', hidden);
  }

  function hideQuickGuide() {
    const card = $('salmaQuickGuide');
    if (card) card.classList.add('hidden');
    try {
      localStorage.setItem('salma_guide_hidden', '1');
    } catch (_) {
      // Ignore private browsing storage limits
    }
    showToast('Guide hidden. Open anytime with ? Easy Guide.');
  }

  function showQuickGuide() {
    const card = $('salmaQuickGuide');
    if (card) card.classList.remove('hidden');
    try {
      localStorage.removeItem('salma_guide_hidden');
    } catch (_) {
      // Ignore private browsing storage limits
    }
    closeEasyGuideModal();
    switchTab('overview');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('4-Step Guide pinned to Today\'s Work', 'emerald');
  }

  function openEasyGuideModal() {
    const modal = $('easyGuideModal');
    if (!modal) return;
    const cardHidden = $('salmaQuickGuide')?.classList.contains('hidden');
    if ($('btnPinQuickGuide')) {
      $('btnPinQuickGuide').textContent = cardHidden
        ? "Show 4-Step Guide on Today's Work"
        : "Guide is Visible on Today's Work ✓";
    }
    modal.classList.add('open');
  }

  function closeEasyGuideModal() {
    if ($('easyGuideModal')) $('easyGuideModal').classList.remove('open');
  }

  function handleGuideAction(action) {
    closeEasyGuideModal();
    if (action === 'new-order') openNewOrderModal();
    else if (action === 'jump-cnc') switchTab('cnc');
    else if (action === 'jump-orders') switchTab('orders');
    else if (action === 'jump-visuals') switchTab('visuals');
  }

  /* ------------------------------------------------------------------------
     1. TODAY'S WORK — RADAR, MACHINE LOAD, FESTIVAL RUSH & BULK QUOTE
     ------------------------------------------------------------------------ */
  function getEffectiveReorderLevel(item) {
    const base = Number(item.reorder_level ?? item.min_qty ?? item.reorder_at ?? 2);
    return state.festiveRush ? Math.max(base * 2, base + 2) : base;
  }

  function buildSupplierReorderWhatsApp(item) {
    const qty = Number(item.qty ?? 0);
    const minLvl = getEffectiveReorderLevel(item);
    const orderQty = Math.max(minLvl * 2 - qty, 5);
    const skuPart = item.sku ? ` (SKU: ${item.sku})` : '';
    const supplierName = item.supplier || 'Parrys Corner Chennai Supplier';
    const rushNote = state.festiveRush ? ' [Festive Rush Priority]' : '';
    const msg = `Assalamu Alaikum ${supplierName}! Reorder from Salma Designs Chennai${rushNote}:\n• Item: ${item.name}${skuPart}\n• Current Stock: ${qty} ${item.unit || 'pcs'}\n• Order Qty: ${orderQty} ${item.unit || 'pcs'}\nPlease confirm same-day rate & dispatch to our workshop.`;
    const phone = cleanPhone(item.supplier_phone || state.settings.supplier_whatsapp || state.settings.whatsapp_number || '919840000000');
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  function computeLocalRadar() {
    const orders = state.orders || [];
    const inventory = state.inventory || [];
    const alerts = [];

    orders.forEach((o) => {
      const stage = o.stage || o.status || 'Inquiry';
      const cust = o.customer || o.customer_name || 'Buyer';
      const total = Number(o.total_inr ?? o.price_inr ?? 0);
      const adv = (typeof o.advance_paid === 'number' && o.advance_paid > 1)
        ? o.advance_paid
        : (o.advance_paid ? Math.round(total * 0.5) : 0);
      const bal = o.balance_paid ? 0 : Math.max(0, total - adv);

      if (!o.proof_approved && (stage === 'Inquiry' || stage === 'Proof Sent')) {
        alerts.push({
          type: 'unapproved_proof',
          severity: 'warn',
          title: `Waiting for Approval · ${o.id}`,
          detail: `${cust} · ${o.product_title || o.product || 'Order'}`,
          order_id: o.id,
          action_label: 'Send WhatsApp'
        });
      }
      if (bal > 0 && ['LED & Glue', 'Cutting'].includes(stage)) {
        alerts.push({
          type: 'unpaid_balance',
          severity: 'danger',
          title: `Unpaid Balance ₹${Math.round(bal).toLocaleString('en-IN')} · ${o.id}`,
          detail: `${cust} · Collect before delivery`,
          order_id: o.id,
          action_label: 'Send WhatsApp'
        });
      }
    });

    inventory.forEach((item) => {
      const qty = Number(item.qty ?? 0);
      const threshold = getEffectiveReorderLevel(item);
      if (qty <= threshold) {
        alerts.push({
          type: 'low_stock',
          severity: qty === 0 ? 'danger' : 'warn',
          title: `Low Stock · ${item.name}`,
          detail: `${qty} ${item.unit || 'pcs'} left (min ${threshold}${state.festiveRush ? ' Rush' : ''})`,
          item_id: item.id,
          action_label: 'Order from Supplier'
        });
      }
    });

    const activeSlots = orders
      .filter((o) => (o.stage || o.status) !== 'Dispatched')
      .reduce((s, o) => s + Math.max(1, Number(o.qty || 1)), 0);
    const weeklyLimit = Number(state.settings.weekly_cnc_capacity || 30);

    return {
      alerts: alerts.slice(0, 8),
      weekly_capacity: {
        used: activeSlots,
        limit: weeklyLimit,
        pct: Math.min(100, Math.round((activeSlots / Math.max(1, weeklyLimit)) * 100)),
        spindle_hours: Number((activeSlots * 0.35).toFixed(1))
      },
      festive_rush: state.festiveRush,
      backup: { healthy: true, label: 'Backup Ready' }
    };
  }

  async function refreshRadar() {
    try {
      const res = await fetch('/api/radar');
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          state.radar = data;
          if (typeof data.festive_rush === 'boolean') {
            state.festiveRush = data.festive_rush;
          }
          renderRadar();
          return;
        }
      }
    } catch (_) {
      // Fallback to local live computation
    }
    state.radar = computeLocalRadar();
    renderRadar();
  }

  function renderRadar() {
    const data = state.radar || computeLocalRadar();
    const alerts = Array.isArray(data.alerts) ? data.alerts : [];
    const rushToggle = $('toggleFestiveRush');
    if (rushToggle) {
      rushToggle.checked = Boolean(state.festiveRush);
      const wrap = rushToggle.closest('.rush-pill-toggle');
      if (wrap) wrap.classList.toggle('is-rush', state.festiveRush);
    }

    const countEl = $('radarAlertCount');
    const pulseEl = $('radarPulseDot');
    const hasDanger = alerts.some((a) => ['danger', 'critical', 'high', 'error'].includes(String(a.severity || a.level || '').toLowerCase()));
    const hasWarn = alerts.some((a) => ['warn', 'warning', 'medium'].includes(String(a.severity || a.level || '').toLowerCase()));

    if (countEl) {
      countEl.textContent = alerts.length ? `${alerts.length} action${alerts.length === 1 ? '' : 's'}` : 'All clear';
      countEl.className = `status-pill mono ${hasDanger ? 'status-danger' : (hasWarn ? 'status-warn' : 'status-pass')}`;
    }
    if (pulseEl) {
      pulseEl.className = `radar-pulse ${hasDanger ? 'is-danger' : (hasWarn ? 'is-warn' : '')}`;
    }

    const row = $('radarAlertsRow');
    if (row) {
      if (!alerts.length) {
        row.innerHTML = '<div class="radar-pill radar-pill-pass">✓ All caught up: customer approvals, payments &amp; workshop stock look great today.</div>';
      } else {
        row.innerHTML = alerts.slice(0, 6).map((al, idx) => {
          const sevRaw = String(al.severity || al.level || 'warn').toLowerCase();
          const sevCls = (sevRaw.includes('crit') || sevRaw.includes('dang') || sevRaw.includes('high') || sevRaw.includes('err'))
            ? 'radar-pill-danger'
            : (sevRaw.includes('info') || sevRaw.includes('brass') ? 'radar-pill-brass' : 'radar-pill-warn');
          const type = String(al.type || al.kind || '').toLowerCase();
          const btnLabel = al.action_label || (
            type.includes('stock') ? 'Order from Supplier'
              : (type.includes('proof') || type.includes('balance') || type.includes('pay') ? 'Send WhatsApp' : 'View Order')
          );
          const btnCls = btnLabel.includes('WhatsApp') || btnLabel.includes('Order from') || btnLabel.includes('Reorder') ? 'btn-whatsapp' : 'btn-obsidian';
          return `
            <div class="radar-pill ${sevCls}">
              <div class="radar-pill-copy">
                <span class="radar-pill-title">${escapeHtml(al.title || al.message || 'To-do item')}</span>
                ${al.detail ? `<span class="radar-pill-detail">${escapeHtml(al.detail)}</span>` : ''}
              </div>
              <button type="button" class="btn ${btnCls} btn-xs" data-radar-idx="${idx}">${escapeHtml(btnLabel)}</button>
            </div>
          `;
        }).join('');

        row.querySelectorAll('[data-radar-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const al = alerts[Number(btn.dataset.radarIdx)];
            if (!al) return;
            handleRadarAction(al);
          });
        });
      }
    }

    // This Week's Machine Load Bar
    const cap = data.weekly_capacity || data.capacity || computeLocalRadar().weekly_capacity;
    const used = Number(cap.used ?? cap.used_slots ?? cap.active_slots ?? 0);
    const limit = Math.max(1, Number(cap.limit ?? cap.max_slots ?? cap.weekly_limit ?? 30));
    const pct = Math.min(100, Math.round(cap.pct ?? (used / limit) * 100));
    const hrs = cap.spindle_hours != null ? ` · ~${cap.spindle_hours} hrs` : '';

    if ($('radarCapacityText')) {
      $('radarCapacityText').textContent = `${used} / ${limit} frames${hrs}`;
    }
    const capBar = $('radarCapacityBar');
    if (capBar) {
      capBar.style.width = `${pct}%`;
      capBar.className = `radar-cap-fill ${pct >= 85 ? 'is-danger' : (pct >= 65 ? 'is-warn' : '')}`;
    }

    const lastBk = data.last_backup_at || data.backup?.last_backup || '';
    const bkBadge = $('radarBackupBadge');
    if (bkBadge) {
      if (lastBk) {
        bkBadge.textContent = `Backup Saved · ${String(lastBk).slice(5, 16)}`;
        bkBadge.className = 'status-pill mono status-pass';
      } else {
        bkBadge.textContent = 'Save Backup Soon';
        bkBadge.className = 'status-pill status-warn';
      }
    }
  }

  function handleRadarAction(al) {
    if (al.whatsapp_url) {
      window.open(al.whatsapp_url, '_blank', 'noopener');
      return;
    }
    const type = String(al.type || al.kind || '').toLowerCase();
    const label = String(al.action_label || '').toLowerCase();

    if (type === 'backup_needed' || label.includes('backup')) {
      downloadBackupDb();
      setTimeout(refreshRadar, 700);
      return;
    }
    if (type === 'ready_to_cut' || label.includes('batch nest')) {
      switchTab('cnc');
      setCncUiMode('pro');
      setCncMode('nesting');
      runBatchNestPaidOrders();
      return;
    }
    if (type.includes('stock') || al.item_id != null) {
      const item = state.inventory.find((i) => String(i.id) === String(al.item_id)) ||
        state.inventory.find((i) => Number(i.qty ?? 0) <= getEffectiveReorderLevel(i));
      if (item) {
        window.open(buildSupplierReorderWhatsApp(item), '_blank', 'noopener');
        return;
      }
      switchTab('orders');
      return;
    }
    const order = state.orders.find((o) => String(o.id) === String(al.order_id));
    if (order) {
      if (type === 'balance_pending' || label.includes('balance')) {
        const cust = order.customer || order.customer_name || 'Customer';
        const balTxt = String(order.currency || 'INR').toUpperCase() === 'MYR'
          ? `RM ${Math.round(Number(order.balance_due || order.total_myr * 0.5))}`
          : `₹${Math.round(Number(order.balance_due || order.total_inr * 0.5)).toLocaleString('en-IN')}`;
        const msg = `Assalamu Alaikum ${cust}! Your Salma Designs order ${order.id} is ready for dispatch. Balance due before handover: ${balTxt}. Quick UPI / proof link: ${buildOrderProofUrl(order)}`;
        const phone = cleanPhone(order.phone || state.settings.whatsapp_number || '919840000000');
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
        return;
      }
      if (type.includes('proof') || type.includes('pay') || label.includes('whatsapp') || label.includes('send proof')) {
        window.open(buildOrderWhatsApp(order), '_blank', 'noopener');
      } else {
        jumpToOrderOnKanban(order.id);
      }
      return;
    }
    switchTab('orders');
  }

  function jumpToOrderOnKanban(orderId) {
    switchTab('orders');
    setTimeout(() => {
      const card = document.querySelector(`[data-order-card="${CSS.escape(String(orderId))}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        card.classList.add('is-flash');
        setTimeout(() => card.classList.remove('is-flash'), 1800);
      }
    }, 80);
  }

  async function toggleFestiveRushMode(enabled) {
    state.festiveRush = Boolean(enabled);
    renderInventory();
    renderOverview();
    state.radar = computeLocalRadar();
    renderRadar();
    try {
      await apiJson('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({ festive_rush: state.festiveRush ? '1' : '0' })
      });
      await refreshRadar();
    } catch (_) {
      // Local state already synced cleanly
    }
    showToast(
      state.festiveRush
        ? 'Eid / Festival Rush Mode ON: low-stock alerts doubled for busy weeks'
        : 'Eid / Festival Rush Mode OFF: normal stock alerts active',
      state.festiveRush ? 'emerald' : ''
    );
  }

  /* Demo Setup Warning Banner (Only when placeholder WA or UPI is active) */
  function updateDemoSetupBanner() {
    const banner = $('demoSetupBanner');
    if (!banner) return;
    const s = state.settings || {};
    const waDigits = cleanPhone(s.whatsapp_number || s.whatsapp || '');
    const upi = String(s.upi_id || '').trim().toLowerCase();
    const isDemoWa = !waDigits || waDigits === '919840000000';
    const isDemoUpi = !upi || upi === 'salmadesigns@okhdfcbank';
    banner.classList.toggle('hidden', !(isDemoWa || isDemoUpi));
  }

  function jumpToShopSetupSettings() {
    switchTab('website');
    const waInput = $('setWhatsapp');
    const upiInput = $('setUpiId');
    const waDigits = cleanPhone(state.settings.whatsapp_number || state.settings.whatsapp || '');
    const targetInput = (!waDigits || waDigits === '919840000000') ? waInput : upiInput;
    const form = $('settingsForm');
    if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (targetInput) {
      flashAutoFilledField(targetInput);
      setTimeout(() => targetInput.focus(), 220);
    }
  }

  /* MyGate / Nikah Bulk & Group-Buy Quick Quoter Modal */
  function openBulkQuoterModal() {
    renderBulkQuoter();
    if ($('bulkQuoterModal')) $('bulkQuoterModal').classList.add('open');
  }

  function closeBulkQuoterModal() {
    if ($('bulkQuoterModal')) $('bulkQuoterModal').classList.remove('open');
  }

  function computeBulkQuote() {
    const sel = $('bqPiece');
    const opt = sel && sel.options[sel.selectedIndex];
    const templateId = opt?.dataset.template || (sel ? sel.value : 'custom_nameplate');
    const pieceLabel = opt ? opt.textContent : 'MasyaAllah Custom Flat Nameplate';
    const baseInr = Number(opt?.dataset.inr || 899);
    const minsPerUnit = Number(opt?.dataset.mins || 14);
    const customW = Number(opt?.dataset.w || 0);
    const customH = Number(opt?.dataset.h || 0);
    const qty = Math.max(1, Number($('bqQty')?.value || 10));
    const withLed = Boolean($('bqLed')?.checked);
    const finish = $('bqFinish')?.value || 'Burmese Teak';
    const community = $('bqCommunity')?.value.trim() || '';

    const ledAdd = withLed ? (templateId === 'nikah_gift_stand' ? 250 : 300) : 0;
    const rawUnit = baseInr + ledAdd;
    let unitInr = rawUnit;
    let tierText = 'Standard Rate';

    if (state.bqMode === 'mygate') {
      if (qty >= 20) {
        unitInr = Math.max(349, Math.round(rawUnit * 0.8));
        tierText = '20+ Flats · 20% Off';
      } else if (qty >= 10) {
        unitInr = Math.max(379, Math.round(rawUnit * 0.85));
        tierText = '10+ Flats · 15% Off';
      } else if (qty >= 5) {
        unitInr = Math.max(399, Math.round(rawUnit * 0.9));
        tierText = '5+ Flats · 10% Off';
      } else {
        tierText = 'Add 5+ flats for 10% off';
      }
    } else {
      if (qty >= 100) {
        unitInr = Math.max(349, Math.round(rawUnit * 0.75));
        tierText = '100+ Wedding Gifts · 25% Off';
      } else if (qty >= 50) {
        unitInr = Math.max(379, Math.round(rawUnit * 0.82));
        tierText = '50+ Wedding Gifts · 18% Off';
      } else if (qty >= 25) {
        unitInr = Math.max(399, Math.round(rawUnit * 0.88));
        tierText = '25+ Wedding Gifts · 12% Off';
      } else {
        tierText = 'Add 25+ pieces for wedding discount';
      }
    }

    const totalInr = unitInr * qty;
    const advanceInr = Math.ceil(totalInr * 0.5);
    const spindleHours = Number(((qty * minsPerUnit) / 60).toFixed(1));
    const weeklyCap = (state.radar && state.radar.weekly_capacity) || computeLocalRadar().weekly_capacity;
    const slotsLeft = Math.max(0, Number(weeklyCap.limit || 30) - Number(weeklyCap.used || 0));
    const fitsWeek = qty <= slotsLeft || spindleHours <= 14;

    return {
      templateId,
      pieceLabel,
      customW,
      customH,
      qty,
      withLed,
      finish,
      community,
      unitInr,
      totalInr,
      advanceInr,
      spindleHours,
      tierText,
      fitsWeek,
      slotsLeft
    };
  }

  function renderBulkQuoter() {
    if (!$('bulkQuoterCard')) return;
    const q = computeBulkQuote();
    if ($('bqTierBadge')) $('bqTierBadge').textContent = q.tierText;
    if ($('bqUnitPrice')) $('bqUnitPrice').textContent = formatMoney(q.unitInr, Math.round(q.unitInr / 10));
    if ($('bqTotalPrice')) $('bqTotalPrice').textContent = formatMoney(q.totalInr, Math.round(q.totalInr / 10));
    if ($('bqAdvancePrice')) $('bqAdvancePrice').textContent = formatMoney(q.advanceInr, Math.round(q.advanceInr / 10));
    if ($('bqSpindleHours')) {
      $('bqSpindleHours').textContent = `${q.spindleHours} hrs · ${q.fitsWeek ? 'Ready This Week' : 'Ready Next Week'}`;
    }
    document.querySelectorAll('[data-bq-qty]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.bqQty) === q.qty);
    });
  }

  function copyBulkQuoteWhatsApp() {
    const q = computeBulkQuote();
    const header = state.bqMode === 'mygate'
      ? `Apartment Neighbour Group Quote${q.community ? ` (${q.community})` : ''}`
      : `Wedding & Nikah Return Gift Quote${q.community ? ` (${q.community})` : ''}`;
    const msg =
      `Assalamu Alaikum! ${header} (Salma Designs Chennai):\n` +
      `• Frame: ${q.pieceLabel}\n` +
      `• Color: ${q.finish}${q.withLed ? ' + Warm LED Light' : ' (Classic without LED)'}\n` +
      `• Quantity: ${q.qty} pieces (${q.tierText})\n` +
      `• Special Price: ${formatMoney(q.unitInr, Math.round(q.unitInr / 10))} per piece\n` +
      `• Total Amount: ${formatMoney(q.totalInr, Math.round(q.totalInr / 10))}\n` +
      `• 50% UPI Advance to begin making: ${formatMoney(q.advanceInr, Math.round(q.advanceInr / 10))}\n` +
      `• Delivery Time: ${q.fitsWeek ? 'Ready in 3 to 5 days' : 'Ready in 7 to 10 days'}\n` +
      `Reply here to book your group order & receive free digital proofs!`;
    copyToClipboard(msg, 'WhatsApp bulk quote copied!');
  }

  function loadBulkQuoteInCnc() {
    const q = computeBulkQuote();
    closeBulkQuoterModal();
    state.cncOrderId = null;
    state.cncOrderCustomer = '';
    updateLinkedOrderBadge();
    if ($('cncTemplate')) $('cncTemplate').value = q.templateId;
    const def = TEMPLATE_DEFAULTS[q.templateId] || { w: 355, h: 203 };
    if ($('cncW')) $('cncW').value = q.customW || def.w;
    if ($('cncH')) $('cncH').value = q.customH || def.h;
    if ($('cncQty')) $('cncQty').value = Math.min(60, q.qty);
    if ($('cncFinish')) selectBestOption($('cncFinish'), q.finish);
    if ($('cncLed')) $('cncLed').checked = q.withLed;
    syncNameplateDeckVisibility();
    switchTab('cnc');
    refreshCncPreview();
    showToast(`Opened ${q.qty}× quote in Cut Files (CNC)`, 'emerald');
  }

  async function refreshAnalytics() {
    try {
      state.analytics = await apiJson('/api/analytics');
    } catch (_) {
      // Keep local fallback calculation if offline
    }
    renderFinancialStrip();
  }

  function renderFinancialStrip() {
    const orders = state.orders || [];
    const a = state.analytics;

    let advanceInr = 0;
    let balanceDueInr = 0;
    let materialSpendInr = 0;
    let netProfitInr = 0;
    let avgOrderInr = 0;
    let proofApproved = 0;
    let totalOrders = orders.length;
    let topName = 'None yet';
    let topMeta = '0 sold';

    if (a && typeof a === 'object') {
      advanceInr = Number(a.advance_collected_inr ?? 0);
      balanceDueInr = Number(a.balance_due_inr ?? 0);
      materialSpendInr = Number(a.est_material_cost_inr ?? 0);
      netProfitInr = Number(a.est_net_profit_inr ?? 0);
      avgOrderInr = Number(a.avg_order_value_inr ?? 0);
      proofApproved = Number(a.proof_approved_count ?? 0);
      totalOrders = Number(a.total_orders ?? orders.length);
      if (Array.isArray(a.top_products) && a.top_products.length) {
        const top = a.top_products[0];
        topName = top.name || 'None yet';
        topMeta = `${Number(top.count || 0)} sold`;
      }
    } else {
      const pipeline = orders.reduce((s, o) => s + Number(o.total_inr ?? o.price_inr ?? 0), 0);
      advanceInr = orders.reduce((s, o) => {
        const tot = Number(o.total_inr ?? o.price_inr ?? 0);
        if (typeof o.advance_paid === 'number' && o.advance_paid > 1) return s + o.advance_paid;
        return s + (o.advance_paid ? Math.round(tot * 0.5) : 0);
      }, 0);
      balanceDueInr = Math.max(0, pipeline - advanceInr);
      materialSpendInr = pipeline * 0.32;
      netProfitInr = Math.max(0, pipeline - materialSpendInr);
      avgOrderInr = orders.length ? pipeline / orders.length : 0;
      proofApproved = orders.filter((o) => Boolean(o.proof_approved)).length;
      if (orders.length) {
        const counts = {};
        orders.forEach((o) => {
          const name = o.product_title || o.product || 'Custom Piece';
          counts[name] = (counts[name] || 0) + Number(o.qty || 1);
        });
        const sorted = Object.entries(counts).sort((x, y) => y[1] - x[1]);
        if (sorted[0]) {
          topName = sorted[0][0];
          topMeta = `${sorted[0][1]} sold`;
        }
      }
    }

    if ($('pnlAdvance')) $('pnlAdvance').textContent = formatMoney(advanceInr, Math.round(advanceInr / 10));
    if ($('pnlBalanceDue')) $('pnlBalanceDue').textContent = formatMoney(balanceDueInr, Math.round(balanceDueInr / 10));
    if ($('pnlMaterialSpend')) $('pnlMaterialSpend').textContent = formatMoney(materialSpendInr, Math.round(materialSpendInr / 10));
    if ($('pnlNetProfit')) $('pnlNetProfit').textContent = formatMoney(netProfitInr, Math.round(netProfitInr / 10));
    if ($('pnlAvgOrder')) $('pnlAvgOrder').textContent = formatMoney(avgOrderInr, Math.round(avgOrderInr / 10));
    if ($('pnlTopBestseller')) $('pnlTopBestseller').textContent = topName;
    if ($('pnlTopBestsellerMeta')) $('pnlTopBestsellerMeta').textContent = topMeta;
    if ($('pnlProofCount')) $('pnlProofCount').textContent = `${proofApproved} / ${totalOrders} designs approved`;
  }

  function renderOverview() {
    renderFinancialStrip();

    const orders = state.orders || [];
    const activeOrders = orders.filter((o) => (o.stage || o.status) !== 'Dispatched');
    const cuttingCount = activeOrders.filter((o) => ['Cutting', 'LED & Glue'].includes(o.stage || o.status)).length;
    const totalInr = orders.reduce((sum, o) => sum + Number(o.total_inr ?? o.price_inr ?? 0), 0);
    const totalMyr = orders.reduce(
      (sum, o) => sum + Number(o.total_myr ?? Math.round((Number(o.total_inr ?? o.price_inr ?? 0)) / 10)),
      0
    );

    const paidBuyers = orders.filter((o) => {
      const st = o.stage || o.status || 'Inquiry';
      return Number(o.advance_paid || 0) > 0 || ['Advance Paid', 'Cutting', 'LED & Glue', 'Dispatched'].includes(st);
    }).length;
    const goalTarget = Number(state.settings.launch_goal_target || 10);
    const goalCount = Math.max(paidBuyers, Number(state.settings.launch_goal_current || 0));
    const goalPct = Math.min(100, Math.round((goalCount / Math.max(1, goalTarget)) * 100));

    const lowStock = (state.inventory || []).filter(
      (i) => Number(i.qty ?? 0) <= getEffectiveReorderLevel(i)
    );

    $('kpiActiveOrders').textContent = String(activeOrders.length);
    $('kpiActiveNote').textContent = `${orders.length} total · ${cuttingCount} being made`;
    $('kpiRevenue').textContent = formatMoney(totalInr, totalMyr);
    $('kpiRevenueNote').textContent = `50% advance: ${formatMoney(totalInr * 0.5, totalMyr * 0.5)}`;
    $('kpiGoalValue').textContent = `${goalCount} / ${goalTarget}`;
    $('kpiGoalPct').textContent = `${goalPct}%`;
    $('kpiGoalBar').style.width = `${goalPct}%`;
    $('kpiLowStock').textContent = String(lowStock.length);
    $('kpiLowStockNote').textContent = lowStock.length
      ? lowStock.map((i) => i.name).slice(0, 2).join(', ')
      : 'All wood, acrylic & LED stocked';

    const lowDot = $('kpiLowDot');
    if (lowDot) {
      lowDot.className = `kpi-dot ${lowStock.length ? 'kpi-dot-danger' : 'kpi-dot-emerald'}`;
    }

    $('overviewQueueCount').textContent = String(activeOrders.length);
    $('overviewRemnantCount').textContent = String(state.remnants.length);

    const ordersList = $('overviewOrdersList');
    if (!activeOrders.length) {
      ordersList.innerHTML = '<div class="kanban-empty">No orders in progress. Tap + New Order to add one.</div>';
    } else {
      ordersList.innerHTML = activeOrders.slice(0, 6).map((o) => {
        const stage = o.stage || o.status || 'Inquiry';
        const stageShort = STAGE_SHORT_LABELS[stage] || stage;
        const cust = o.customer || o.customer_name || 'Customer';
        const prod = o.product_title || o.product || 'Custom Frame';
        const inr = Number(o.total_inr ?? o.price_inr ?? 0);
        const myr = o.total_myr ?? Math.round(inr / 10);
        const thumb = getOrderThumbnail(o);

        return `
          <div class="queue-row">
            <img class="queue-thumb" src="${escapeAttr(thumb)}" alt="${escapeAttr(prod)}" loading="lazy">
            <div class="queue-main">
              <div class="queue-top-line">
                <span class="order-id-pill">${escapeHtml(o.id)}</span>
                <span class="queue-customer">${escapeHtml(cust)}</span>
              </div>
              <div class="queue-sub">${escapeHtml(prod)} · ${escapeHtml(o.area || o.city || 'Chennai')}</div>
            </div>
            <span class="status-pill ${stageBadgeClass(stage)}">${escapeHtml(stageShort)}</span>
            <div class="queue-amount mono">${formatMoney(inr, myr)}</div>
            <div class="queue-actions">
              <button type="button" class="icon-btn icon-btn-cnc" data-load-cnc="${escapeAttr(o.id)}" title="Open this order in Cut Files (CNC)">
                <span>Open Cut File</span>
              </button>
              <a href="${escapeAttr(buildOrderWhatsApp(o))}" target="_blank" rel="noopener" class="icon-btn icon-btn-wa" title="Message Customer on WhatsApp">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>
                <span>WhatsApp</span>
              </a>
              <a href="/proof?id=${encodeURIComponent(o.id)}" target="_blank" rel="noopener" class="icon-btn icon-btn-proof" title="Open Customer Proof &amp; UPI Page">
                <span>Proof &#8599;</span>
              </a>
            </div>
          </div>
        `;
      }).join('');

      ordersList.querySelectorAll('[data-load-cnc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const order = state.orders.find((x) => String(x.id) === btn.dataset.loadCnc);
          if (order) loadOrderInCnc(order);
        });
      });
    }

    const remList = $('overviewRemnantsList');
    if (!state.remnants.length) {
      remList.innerHTML = '<div class="kanban-empty">No leftover wood pieces saved yet.</div>';
    } else {
      remList.innerHTML = state.remnants.slice(0, 5).map((r) => `
        <div class="remnant-row">
          <div>
            <div class="remnant-title">${escapeHtml(r.material || 'Leftover Wood Board')}</div>
            <div class="remnant-sub">${escapeHtml(r.notes || r.location || 'Workshop shelf')}</div>
          </div>
          <span class="status-pill status-brass mono">${Math.round(Number(r.w_mm || 0))} × ${Math.round(Number(r.h_mm || 0))} mm</span>
        </div>
      `).join('');
    }

    updateRailCounters();
    renderBulkQuoter();
    renderShopShareCard();
  }

  /* ------------------------------------------------------------------------
     TRACK 2 TOOLS:
     A. SHARE SHOP LINK & PRINTABLE COUNTER QR STANDEE (#shopShareCard)
     B. TANGLISH + ENGLISH WHATSAPP QUICK-REPLY CENTER (#waRepliesModal)
     C. WHATSAPP SMART-PASTE ORDER IMPORTER (#ordWaPaste)
     D. CUSTOMER LIST & REPEAT-BUYER TRACKER (#customerListPanel)
     ------------------------------------------------------------------------ */
  function buildQrSvg(text, darkColor = '#171512', bgColor = '#FFFFFF') {
    const qr = generateQrMatrix(text);
    const n = qr.size;
    const quiet = 2;
    const total = n + quiet * 2;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.modules[r][c] === 1) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="Scannable QR code for Salma Designs shop"><rect width="${total}" height="${total}" fill="${bgColor}"/><path d="${d}" fill="${darkColor}"/></svg>`;
  }

  function formatDisplayWhatsapp(rawNum) {
    const d = cleanPhone(rawNum || '919840000000');
    if (d.startsWith('91') && d.length === 12) {
      return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
    }
    if (d.startsWith('60') && d.length >= 11) {
      return `+60 ${d.slice(2, 4)}-${d.slice(4, 8)} ${d.slice(8)}`;
    }
    return d ? `+${d}` : '+91 98400 00000';
  }

  function getPublicShopUrl() {
    const host = String(window.location.hostname || '').toLowerCase();
    const proto = String(window.location.protocol || '').toLowerCase();
    if (proto === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return 'https://salmadesigns.whynt.co';
    }
    return window.location.origin;
  }

  function renderShopShareCard() {
    const publicUrl = getPublicShopUrl();
    const urlText = $('shopLiveUrlText');
    if (urlText) urlText.textContent = publicUrl;

    const shareWa = $('btnShareShopWa');
    if (shareWa) {
      const msg = `Assalamu Alaikum! Browse all 19 Salma Designs Chennai frames (Allah & Muhammad pairs from ₹999, custom door nameplates & warm LED frames) here: ${publicUrl}`;
      shareWa.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }

    const qrWrap = $('shopMiniQrWrap');
    if (qrWrap) {
      qrWrap.innerHTML = buildQrSvg(`${publicUrl}/`, '#171512', '#FFFFFF');
    }
  }

  async function downloadShopQrStandeePng() {
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const W = 1080;
      const H = 1520;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const origin = getPublicShopUrl();
      const qr = generateQrMatrix(`${origin}/`);
      const waPretty = formatDisplayWhatsapp(state.settings.whatsapp_number || state.settings.whatsapp || '919840000000');
      const igHandle = (state.settings.instagram_handle || state.settings.instagram || '@salmadesigns.chennai').trim() || '@salmadesigns.chennai';

      // 1. Warm Cream Paper Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#FCF8F0');
      bgGrad.addColorStop(1, '#F5ECE0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Double brushed-brass poster border
      ctx.strokeStyle = '#C69749';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      ctx.strokeStyle = 'rgba(198, 151, 73, 0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 42, W - 84, H - 84);

      // 2. Deep Espresso Top Arch Header
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(44, 44);
      ctx.lineTo(W - 44, 44);
      ctx.lineTo(W - 44, 330);
      ctx.quadraticCurveTo(W / 2, 448, 44, 330);
      ctx.closePath();
      const archGrad = ctx.createLinearGradient(0, 44, 0, 420);
      archGrad.addColorStop(0, '#1B1713');
      archGrad.addColorStop(1, '#110E0B');
      ctx.fillStyle = archGrad;
      ctx.fill();
      ctx.strokeStyle = '#C69749';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // Subtle inner gold mihrab arch motif in header
      ctx.save();
      ctx.strokeStyle = 'rgba(223, 183, 107, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 42, 134);
      ctx.lineTo(W / 2 - 42, 104);
      ctx.arc(W / 2, 104, 42, Math.PI, 0, false);
      ctx.lineTo(W / 2 + 42, 134);
      ctx.stroke();
      ctx.strokeStyle = '#DFB76B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 22, 134);
      ctx.lineTo(W / 2 - 22, 108);
      ctx.arc(W / 2, 108, 22, Math.PI, 0, false);
      ctx.lineTo(W / 2 + 22, 134);
      ctx.stroke();
      ctx.restore();

      // Brand title
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FAF6EE';
      ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Salma Designs · Chennai', W / 2, 152);

      // Gold hairline rule
      ctx.fillStyle = '#DFB76B';
      ctx.fillRect(W / 2 - 110, 232, 220, 3);

      // Subtitle ribbon
      ctx.fillStyle = '#F2D296';
      ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText('Allah & Muhammad Wall Frames · Starts at ₹499', W / 2, 254);

      // 3. Center Raised Scannable QR Plaque
      const cardSize = 576;
      const cardX = Math.round((W - cardSize) / 2);
      const cardY = 442;

      ctx.save();
      ctx.shadowColor = 'rgba(20, 15, 10, 0.16)';
      ctx.shadowBlur = 44;
      ctx.shadowOffsetY = 18;
      drawRoundedRect(ctx, cardX, cardY, cardSize, cardSize, 32);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, cardX, cardY, cardSize, cardSize, 32);
      ctx.strokeStyle = '#C69749';
      ctx.lineWidth = 4;
      ctx.stroke();

      // High-contrast integer-snapped QR modules with clean quiet zone
      const qrPad = 48;
      const avail = cardSize - qrPad * 2;
      const modPx = Math.floor(avail / qr.size);
      const drawnSize = modPx * qr.size;
      const qrOriginX = cardX + Math.floor((cardSize - drawnSize) / 2);
      const qrOriginY = cardY + Math.floor((cardSize - drawnSize) / 2);

      ctx.fillStyle = '#14110E';
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (qr.modules[r][c] === 1) {
            ctx.fillRect(qrOriginX + c * modPx, qrOriginY + r * modPx, modPx, modPx);
          }
        }
      }

      // 4. Crisp Callout Below QR
      drawBrassPricePill(ctx, 'POINT PHONE CAMERA HERE', W / 2, cardY + cardSize + 34, 21, true);

      ctx.fillStyle = '#171512';
      ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
      drawWrappedText(
        ctx,
        'Scan to See All 19 Designs & Make Your Custom Door Nameplate',
        W / 2,
        cardY + cardSize + 106,
        W - 180,
        52,
        'center'
      );

      ctx.fillStyle = '#6A6258';
      ctx.font = '600 21px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Handcrafted Wood · Mirror Gold Acrylic · Warm LED · Chennai', W / 2, cardY + cardSize + 234);

      // 5. Deep Espresso Footer Contact Band
      const footH = 190;
      const footY = H - 44 - footH;
      drawRoundedRect(ctx, 68, footY, W - 136, footH, 22);
      ctx.fillStyle = '#171512';
      ctx.fill();
      ctx.strokeStyle = 'rgba(223, 183, 107, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#C69749';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText('WHATSAPP ORDERS & FREE WALL SIZING', W / 2, footY + 26);

      ctx.fillStyle = '#FAF6EE';
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText(`${waPretty}   ·   ${igHandle}`, W / 2, footY + 66, W - 190);

      ctx.fillStyle = '#B8AFA3';
      ctx.font = '500 21px "JetBrains Mono", monospace';
      ctx.fillText(origin, W / 2, footY + 126, W - 190);

      ctx.textAlign = 'left';
      downloadCanvasPng(canvas, 'salma-shop-qr-standee.png');
      showToast('Downloaded salma-shop-qr-standee.png. Ready to print!', 'emerald');
    } catch (err) {
      showToast(`QR Standee export failed: ${err.message}`);
    }
  }

  /* --- B. Tanglish + English WhatsApp Quick-Reply Center --- */
  function getWaReplyTemplates() {
    const origin = window.location.origin;
    const upiId = (state.settings.upi_id || 'salmadesigns@okhdfcbank').trim();
    const waPretty = formatDisplayWhatsapp(state.settings.whatsapp_number || state.settings.whatsapp || '919840000000');

    return [
      {
        id: 'welcome',
        title: 'Price List & Welcome',
        en: `Assalamu Alaikum! Welcome to Salma Designs Chennai. Frames start at ₹499 (Allah & Muhammad pairs from ₹999). See all 19 designs here: ${origin}`,
        tanglish: `Assalamu Alaikum! Salma Designs Chennai la irundhu. Frames ₹499 la start aagudhu (Allah & Muhammad pair ₹999). Ella 19 designs inga paarunga: ${origin}`
      },
      {
        id: 'wall_photo',
        title: 'Ask for Wall Photo',
        en: 'Send a quick photo of your wall or door, and Salma will suggest the best size & color for free!',
        tanglish: 'Unga wall illa main door oda oru chinna photo anuppunga, best size & color free ah suggest panren!'
      },
      {
        id: 'proof_upi',
        title: 'Send Proof & 50% UPI',
        en: `Your design preview is ready! Please check the Arabic spelling & scan the 50% UPI QR (${upiId}) to start cutting: ${origin}/proof`,
        tanglish: `Unga frame design ready aayiduchu! Arabic spelling check pannitu, 50% UPI QR (${upiId}) scan panni confirm pannunga: ${origin}/proof`
      },
      {
        id: 'ready_balance',
        title: 'Frame Ready: Pay Balance',
        en: `Alhamdulillah, your frame is ready and tested! Here is your photo. Please send the remaining 50% balance (UPI: ${upiId}) so we can book Porter today.`,
        tanglish: `Alhamdulillah, unga frame super ah ready aayiduchu! Photo anuppirukken. Balance 50% UPI (${upiId}) pannunga, innaikke Porter book panniduvom.`
      },
      {
        id: 'dispatched',
        title: 'Dispatched + 360° Unboxing Tip',
        en: 'Your Salma Designs frame is on the way! Tip: please take a quick 360° video while opening the sealed box for our free breakage guarantee.',
        tanglish: 'Unga frame dispatch aayiduchu! Box open pannumbodhu oru chinna video eduthukkonga — damage irundha free replacement kuduppom.'
      },
      {
        id: 'review_gift',
        title: 'Thank You + ₹250 Review Gift',
        en: `Hope your family loves it! Share a 10-second evening LED video on WhatsApp (${waPretty}) and get ₹250 off your next frame or Nikah gift.`,
        tanglish: `Frame unga veetla super ah irukkum nu nenaikiren! Evening light pottu oru 10-sec video WhatsApp (${waPretty}) la anuppunga — next order ku ₹250 OFF!`
      }
    ];
  }

  function populateWaReplyCustomers() {
    const sel = $('waReplyCustomerSelect');
    if (!sel) return;
    const prevVal = sel.value;
    const seen = new Set();
    const opts = ['<option value="">Any Customer (Pick in WhatsApp)</option>'];
    (state.orders || []).forEach((o) => {
      const digits = cleanPhone(o.phone);
      if (!digits || digits.length < 7 || seen.has(digits)) return;
      seen.add(digits);
      const cust = o.customer || o.customer_name || 'Customer';
      opts.push(`<option value="${escapeAttr(digits)}">${escapeHtml(cust)} · ${escapeHtml(o.phone)}</option>`);
    });
    sel.innerHTML = opts.join('');
    if (prevVal && Array.from(sel.options).some((o) => o.value === prevVal)) {
      sel.value = prevVal;
    }
  }

  function renderWaRepliesList() {
    const list = $('waRepliesList');
    if (!list) return;
    const lang = state.waReplyLang === 'tanglish' ? 'tanglish' : 'en';
    const targetPhone = $('waReplyCustomerSelect') ? cleanPhone($('waReplyCustomerSelect').value) : '';
    const origin = window.location.origin;
    const upiId = (state.settings.upi_id || 'salmadesigns@okhdfcbank').trim();
    const waPretty = formatDisplayWhatsapp(state.settings.whatsapp_number || state.settings.whatsapp || '919840000000');

    const metaBar = $('waRepliesMetaBar');
    if (metaBar) {
      metaBar.innerHTML = `
        <span><strong>Shop:</strong> <span class="mono">${escapeHtml(origin)}</span></span>
        <span>·</span>
        <span><strong>UPI:</strong> <span class="mono">${escapeHtml(upiId)}</span></span>
        <span>·</span>
        <span><strong>WhatsApp:</strong> <span class="mono">${escapeHtml(waPretty)}</span></span>
      `;
    }

    const items = getWaReplyTemplates();
    list.innerHTML = items.map((item, idx) => {
      const text = item[lang];
      const waHref = targetPhone
        ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      return `
        <article class="wa-reply-card">
          <div class="wa-reply-head">
            <span class="wa-reply-num">${idx + 1}</span>
            <span class="wa-reply-title">${escapeHtml(item.title)}</span>
          </div>
          <div class="wa-reply-bubble">${escapeHtml(text)}</div>
          <div class="wa-reply-actions">
            <button type="button" class="btn btn-outline btn-sm" data-wa-reply-copy="${idx}">Copy Message</button>
            <a href="${escapeAttr(waHref)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">Open WhatsApp</a>
          </div>
        </article>
      `;
    }).join('');

    list.querySelectorAll('[data-wa-reply-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const it = items[Number(btn.dataset.waReplyCopy)];
        if (!it) return;
        copyToClipboard(it[lang], `Copied "${it.title}" reply!`);
      });
    });
  }

  function openWaRepliesModal() {
    populateWaReplyCustomers();
    renderWaRepliesList();
    if ($('waRepliesModal')) $('waRepliesModal').classList.add('open');
  }

  /* --- C. WhatsApp Smart-Paste Order Importer --- */
  const KNOWN_AREAS = [
    'Anna Nagar', 'Besant Nagar', 'Kuala Lumpur', 'Petaling Jaya', 'Subang Jaya',
    'Johor Bahru', 'Mont Kiara', 'Shah Alam', 'Sholinganallur', 'Thiruvanmiyur',
    'Thoraipakkam', 'Nungambakkam', 'Kodambakkam', 'Royapettah', 'Vadapalani',
    'Velachery', 'Triplicane', 'Mogappair', 'Chromepet', 'Pallavaram',
    'Damansara', 'Tambaram', 'Perambur', 'Alwarpet', 'Mylapore', 'Kilpauk',
    'T. Nagar', 'T Nagar', 'Chennai', 'Adyar', 'Porur', 'Guindy', 'Egmore',
    'Bangsar', 'Selangor', 'Penang', 'Ampang', 'Cheras', 'Malaysia',
    'Bengaluru', 'Bangalore', 'Hyderabad', 'Coimbatore', 'Madurai', 'Trichy',
    'Mumbai', 'Delhi', 'OMR', 'ECR'
  ];

  function toCleanTitleCase(str) {
    return String(str || '')
      .trim()
      .replace(/\s+/g, ' ')
      .split(' ')
      .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : (w.charAt(0).toUpperCase() + w.slice(1))))
      .join(' ');
  }

  function parseWhatsAppOrderText(rawText) {
    const text = String(rawText || '').trim();
    const out = {
      phone: '',
      price_inr: null,
      currency: 'INR',
      customer: '',
      area: '',
      product_id: '',
      product_title: '',
      size: '',
      finish: '',
      lighting: '',
      lighting_explicit: false,
      inscription: ''
    };
    if (!text) return out;

    // 1. Phone (10-13 digit Indian/Malaysian numbers)
    const phonePatterns = [
      /\+91[\s\-]?[6-9]\d{4}[\s\-]?\d{5}\b/,
      /\+60[\s\-]?1\d[\s\-]?\d{3,4}[\s\-]?\d{4}\b/,
      /\b91[\s\-]?[6-9]\d{9}\b/,
      /\b60[\s\-]?1\d{8,9}\b/,
      /\b01\d[\s\-]?\d{3,4}[\s\-]?\d{4}\b/,
      /\b[6-9]\d{4}[\s\-]?\d{5}\b/,
      /\+?\d[\d\s\-]{8,14}\d/
    ];
    let matchedPhoneRaw = '';
    for (let i = 0; i < phonePatterns.length; i++) {
      const m = text.match(phonePatterns[i]);
      if (m) {
        const digits = m[0].replace(/[^\d]/g, '');
        if (digits.length >= 10 && digits.length <= 13) {
          matchedPhoneRaw = m[0].trim();
          out.phone = matchedPhoneRaw.replace(/\s+/g, ' ');
          break;
        }
      }
    }

    // Remove matched phone so its digits never pollute price extraction
    const textNoPhone = matchedPhoneRaw ? text.replace(matchedPhoneRaw, ' ') : text;

    // 2. Price (₹1,499, Rs 999, RM 129, Total: ₹1,199)
    const pricePatterns = [
      { re: /(?:total|price|amount|quote|cost|rate|budget)\s*[:=\-]?\s*(RM|MYR)\s*([\d,]+(?:\.\d{1,2})?)/i, cur: 'MYR', idx: 2 },
      { re: /(?:total|price|amount|quote|cost|rate|budget)\s*[:=\-]?\s*(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)/i, cur: 'INR', idx: 1 },
      { re: /(RM|MYR)\s*([\d,]+(?:\.\d{1,2})?)/i, cur: 'MYR', idx: 2 },
      { re: /(?:₹|Rs\.?|INR)\s*([\d,]+(?:\.\d{1,2})?)/i, cur: 'INR', idx: 1 },
      { re: /\b([\d,]+(?:\.\d{1,2})?)\s*(RM|MYR)\b/i, cur: 'MYR', idx: 1 },
      { re: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:₹|Rs\.?|INR)\b/i, cur: 'INR', idx: 1 }
    ];
    for (let i = 0; i < pricePatterns.length; i++) {
      const spec = pricePatterns[i];
      const m = textNoPhone.match(spec.re);
      if (m) {
        const num = Number(String(m[spec.idx] || '').replace(/,/g, ''));
        if (Number.isFinite(num) && ((spec.cur === 'MYR' && num >= 15 && num <= 50000) || (spec.cur === 'INR' && num >= 100 && num <= 500000))) {
          out.currency = spec.cur;
          out.price_inr = spec.cur === 'MYR' ? Math.round(num * 10) : Math.round(num);
          break;
        }
      }
    }

    // 3. Customer Name
    const nameLabeled = text.match(/(?:^|[\n,|•])\s*(?:customer\s*name|customer|name|buyer|client)\s*[:\-]\s*([^\n,|•]+)/i);
    const nameIntro = text.match(/(?:\bI['’]?m|\bI am|\bthis is|\bmy name is|\bmyself)\s+([A-Za-z][A-Za-z.'’]*(?:\s+[A-Za-z][A-Za-z.'’]*){0,2})/i);
    const nameFrom = text.match(/(?:^|[,!\n])\s*(?:(?:hi|hello|hey|salam|assalamu\s*alaikum)\s+(?:salma(?:\s+designs)?|sister|team)[,!.\s]+)?([A-Za-z][A-Za-z.'’]*(?:\s+[A-Za-z][A-Za-z.'’]*)?)\s+from\b/i);
    let rawName = nameLabeled ? nameLabeled[1] : (nameIntro ? nameIntro[1] : (nameFrom ? nameFrom[1] : ''));
    if (rawName) {
      rawName = rawName
        .replace(/^(?:hi|hello|hey|salam|assalamu\s*alaikum|salma)\s+/i, '')
        .split(/\b(?:from|in|at|near|phone|mobile|whatsapp|contact|area|city|ordering|looking|want|need|here)\b|[.!?;\-\d+]/i)[0]
        .trim();
      if (rawName.length >= 2 && rawName.length <= 42 && !/^(salma|hi|hello|want|need|order)$/i.test(rawName)) {
        out.customer = toCleanTitleCase(rawName);
      }
    }

    // 4. Area / City
    const areaLabeled = text.match(/(?:^|[\n,|•])\s*(?:delivery\s*area|area|city|location|address|place)\s*[:\-]\s*([^\n|•]+)/i);
    if (areaLabeled && areaLabeled[1]) {
      const cleanedArea = areaLabeled[1].split(/\b(?:phone|frame|piece|price|total|finish|led|flat|family)\b/i)[0].replace(/[.,;\s]+$/, '').trim();
      if (cleanedArea.length >= 2) out.area = cleanedArea;
    }
    if (!out.area) {
      const lower = text.toLowerCase();
      for (let i = 0; i < KNOWN_AREAS.length; i++) {
        const candidate = KNOWN_AREAS[i];
        const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower)) {
          out.area = candidate;
          break;
        }
      }
    }
    if (!out.area) {
      const prepArea = text.match(/(?:\bfrom|\bin|\bdeliver(?:y)?\s+to)\s+([A-Z][a-zA-Z.]+(?:\s+[A-Z][a-zA-Z.]+){0,2})/);
      const nonAreaWords = /^(white|black|teak|walnut|ivory|cream|oak|emerald|navy|gold|warm|led|cordless|classic|india|salma)$/i;
      if (prepArea && prepArea[1] && !nonAreaWords.test(prepArea[1].trim())) {
        out.area = prepArea[1].trim();
      }
    }

    // 5. Finish (detected first so colorway boosts product disambiguation)
    if (/\bwhite\s*(?:&|and|\/|\+|\s)\s*black\b/i.test(text)) out.finish = 'White & Black';
    else if (/\bblack\s*(?:&|and|\/|\+|\s)\s*white\b/i.test(text)) out.finish = 'Black & White';
    else if (/\b(?:burmese\s*)?teak\b/i.test(text)) out.finish = 'Burmese Teak';
    else if (/\b(?:smoked\s*|dark\s*)?walnut\b/i.test(text)) out.finish = 'Smoked Walnut';
    else if (/\b(?:ivory|cream|oak)\b/i.test(text)) out.finish = 'Ivory & Oak';
    else if (/\bemerald\b/i.test(text)) out.finish = 'Emerald & Gold';
    else if (/\bnavy\b/i.test(text)) out.finish = 'Navy & Gold';
    else if (/\b(?:matte\s*black|obsidian)\b/i.test(text)) out.finish = 'Matte Obsidian';

    // 6. Piece / Product matching against state.products
    const low = text.toLowerCase();
    const productKeywords = [
      'allah', 'muhammad', 'makkah', 'madinah', 'kaaba', 'dome', 'nameplate',
      'masyaallah', 'mashaallah', 'bismillah', 'subhanallah', 'allahu akbar',
      'alhamdulillah', 'nikah', 'mihrab', 'triptych', 'arch', 'round',
      'compact', 'door strip', 'foyer', 'plaque', 'stand', 'pair'
    ];
    const hitKeys = productKeywords.filter((kw) => low.includes(kw));
    if (state.products && state.products.length) {
      let bestProd = null;
      let bestScore = 0;
      state.products.forEach((p) => {
        const titleLow = String(p.title || p.name || '').toLowerCase();
        const catLow = String(p.category || '').toLowerCase();
        const tplLow = String(p.template_id || '').toLowerCase();
        const haystack = `${titleLow} ${catLow} ${tplLow}`;
        let score = 0;
        if (titleLow && low.includes(titleLow)) score += 12;
        hitKeys.forEach((kw) => {
          const normKw = kw === 'mashaallah' ? 'masyaallah' : kw;
          if (haystack.includes(normKw)) {
            score += (normKw.length >= 6 ? 3 : 2);
          }
        });
        // Disambiguate pairs, colorways & shapes
        if (low.includes('allah') && low.includes('muhammad') && titleLow.includes('allah') && titleLow.includes('muhammad')) score += 4;
        if (low.includes('makkah') && low.includes('madinah') && titleLow.includes('makkah') && titleLow.includes('madinah')) score += 4;
        if (low.includes('nameplate') && (titleLow.includes('nameplate') || titleLow.includes('entrance') || titleLow.includes('plaque'))) score += 4;
        if (out.finish && titleLow.includes(out.finish.toLowerCase())) score += 5;
        if (out.finish === 'Burmese Teak' && titleLow.includes('teak')) score += 4;
        if (low.includes('compact') && titleLow.includes('compact')) score += 3;
        if (low.includes('arch') && titleLow.includes('arch')) score += 3;
        if (low.includes('round') && titleLow.includes('round')) score += 3;
        if (low.includes('triptych') && titleLow.includes('triptych')) score += 4;
        if (score > bestScore) {
          bestScore = score;
          bestProd = p;
        }
      });
      if (bestProd && bestScore >= 2) {
        out.product_id = String(bestProd.id);
        out.product_title = bestProd.title || bestProd.name || '';
        out.size = bestProd.size || bestProd.size_label || '';
      }
    }

    // Optional explicit inch size in message (e.g., 14x8 or 12"×16")
    const sizeMatch = textNoPhone.match(/\b(\d{1,2})\s*(?:"|in)?\s*[x×]\s*(\d{1,2})\s*(?:"|in)?\b/i);
    if (sizeMatch) {
      out.size = `${sizeMatch[1]}"×${sizeMatch[2]}"`;
    }

    // 7. Lighting
    if (/\bcordless\b|\bbattery\b|\brechargeable\b|\busb[\s-]?c\b/i.test(text)) {
      out.lighting = 'Cordless Battery Pack';
      out.lighting_explicit = true;
    } else if (/\bno\s*led\b|\bnon[\s-]*led\b|\bwithout\s*(?:led|light)\b|\bclassic\b/i.test(text)) {
      out.lighting = 'Classic Non-LED';
      out.lighting_explicit = true;
    } else {
      out.lighting = 'Warm 3000K Plug-In LED';
      out.lighting_explicit = /\b(?:warm\s*)?led\b|\b3000k\b|\bbacklit\b|\bwith\s*light\b|\bplug[\s-]?in\b/i.test(text);
    }

    // 8. Custom Text / Flat No. / Family Name
    const notesParts = [];
    const inscMatch = text.match(/(?:inscription|custom\s*text|text|engrav(?:e|ing)|custom\s*name|special\s*note|note)\s*[:\-]\s*([^\n|•]{2,90})/i);
    const inscVal = inscMatch && inscMatch[1] ? inscMatch[1].trim() : '';
    const inscLow = inscVal.toLowerCase();

    const flatMatch = text.match(/(?:flat(?:\s*no\.?)?|door(?:\s*no\.?)?|house(?:\s*no\.?)?|apt(?:\s*no\.?)?)\s*[:#\-]?\s*([A-Za-z0-9][A-Za-z0-9\-\/ ]{0,22}?)(?=[.,;\n|•]|$|\s+(?:family|area|city|phone|price|total|with|in|from))/i);
    if (flatMatch && flatMatch[1] && flatMatch[1].trim()) {
      const fVal = flatMatch[1].trim();
      if (!inscLow.includes(fVal.toLowerCase())) {
        notesParts.push(`Flat: ${fVal}`);
      }
    }
    const familyMatch = text.match(/(?:family(?:\s*name)?)\s*[:\-]\s*([^\n,|•]+?)(?=[.;\n|•]|$)/i);
    if (familyMatch && familyMatch[1] && familyMatch[1].trim()) {
      const famVal = familyMatch[1].trim();
      if (!inscLow.includes(famVal.toLowerCase())) {
        notesParts.push(`Family: ${famVal}`);
      }
    }
    if (inscVal && !notesParts.some((pt) => pt.toLowerCase().includes(inscLow))) {
      notesParts.push(inscVal);
    }
    if (notesParts.length) {
      out.inscription = notesParts.join(' · ');
    }

    return out;
  }

  function flashAutoFilledField(el) {
    if (!el) return;
    el.classList.add('is-autofilled');
    clearTimeout(el._afTimer);
    el._afTimer = setTimeout(() => el.classList.remove('is-autofilled'), 1800);
  }

  function applyWhatsAppOrderPaste() {
    const input = $('ordWaPaste');
    const statusEl = $('waPasteStatus');
    const raw = input ? input.value.trim() : '';
    if (!raw) {
      showToast('Paste a customer WhatsApp message first!');
      if (input) input.focus();
      return;
    }

    const parsed = parseWhatsAppOrderText(raw);
    let filled = 0;

    if (parsed.customer && $('ordCustomer')) {
      $('ordCustomer').value = parsed.customer;
      flashAutoFilledField($('ordCustomer'));
      filled++;
    }
    if (parsed.phone && $('ordPhone')) {
      $('ordPhone').value = parsed.phone;
      flashAutoFilledField($('ordPhone'));
      filled++;
    }
    if (parsed.area && $('ordArea')) {
      $('ordArea').value = parsed.area;
      flashAutoFilledField($('ordArea'));
      filled++;
    }
    if (parsed.product_id && $('ordProduct')) {
      $('ordProduct').value = parsed.product_id;
      flashAutoFilledField($('ordProduct'));
      const opt = $('ordProduct').options[$('ordProduct').selectedIndex];
      if ($('ordSize')) {
        $('ordSize').value = parsed.size || (opt && opt.dataset.size) || $('ordSize').value;
        flashAutoFilledField($('ordSize'));
      }
      if (!parsed.price_inr && opt && opt.dataset.inr && $('ordTotalInr')) {
        $('ordTotalInr').value = opt.dataset.inr;
      }
      filled++;
    } else if (parsed.size && $('ordSize')) {
      $('ordSize').value = parsed.size;
      flashAutoFilledField($('ordSize'));
      filled++;
    }
    if (parsed.finish && $('ordFinish')) {
      selectBestOption($('ordFinish'), parsed.finish);
      flashAutoFilledField($('ordFinish'));
      filled++;
    }
    if (parsed.lighting && $('ordPower')) {
      selectBestOption($('ordPower'), parsed.lighting);
      if (parsed.lighting_explicit || filled > 0) {
        flashAutoFilledField($('ordPower'));
        filled++;
      }
    }
    if (parsed.price_inr && $('ordTotalInr')) {
      $('ordTotalInr').value = parsed.price_inr;
      flashAutoFilledField($('ordTotalInr'));
      filled++;
    }
    if (parsed.inscription && $('ordInscription')) {
      $('ordInscription').value = parsed.inscription;
      flashAutoFilledField($('ordInscription'));
      filled++;
    }

    if (filled > 0) {
      const msg = `Filled ${filled} detail${filled === 1 ? '' : 's'} from WhatsApp message!`;
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.classList.add('is-filled');
      }
      showToast(msg, 'emerald');
    } else {
      if (statusEl) {
        statusEl.textContent = 'No recognizable fields found. Try including phone, frame, or price.';
        statusEl.classList.remove('is-filled');
      }
      showToast('Could not detect order details in that text');
    }
  }

  /* --- D. Customer List & Repeat-Buyer Tracker inside #tab-orders --- */
  function buildCustomerSummaries() {
    const groups = new Map();
    const nameIndex = new Map();

    (state.orders || []).forEach((o) => {
      const custName = String(o.customer || o.customer_name || 'Customer').trim() || 'Customer';
      const normName = custName.toLowerCase();
      const digits = cleanPhone(o.phone);
      const phoneKey = digits.length >= 7 ? `p:${digits.slice(-10)}` : '';
      let key = phoneKey;
      if (!key) {
        key = nameIndex.get(normName) || `n:${normName}`;
      } else if (nameIndex.has(normName) && !groups.has(key)) {
        const existingKey = nameIndex.get(normName);
        if (existingKey && existingKey.startsWith('n:')) {
          const existing = groups.get(existingKey);
          if (existing) {
            groups.delete(existingKey);
            existing.key = key;
            groups.set(key, existing);
            nameIndex.set(normName, key);
          }
        }
      }

      if (!nameIndex.has(normName)) nameIndex.set(normName, key);

      const inr = Number(o.total_inr ?? o.price_inr ?? 0);
      const myr = Number(o.total_myr ?? Math.round(inr / 10));
      const frame = o.product_title || o.product || 'Custom Frame';
      const area = o.area || o.city || 'Chennai';
      const thumb = getOrderThumbnail(o);

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          name: custName,
          area,
          phone: o.phone || '',
          cleanDigits: digits,
          orderCount: 0,
          totalInr: 0,
          totalMyr: 0,
          lastFrame: frame,
          lastOrderId: o.id,
          lastThumb: thumb
        });
      }

      const rec = groups.get(key);
      rec.orderCount += 1;
      rec.totalInr += inr;
      rec.totalMyr += myr;
      if (!rec.phone && o.phone) {
        rec.phone = o.phone;
        rec.cleanDigits = digits;
      }
      if ((!rec.area || rec.area === 'Chennai') && area) rec.area = area;
    });

    return Array.from(groups.values())
      .map((c) => ({ ...c, isRepeat: c.orderCount >= 2 }))
      .sort((a, b) => (b.orderCount - a.orderCount) || (b.totalInr - a.totalInr));
  }

  function buildRepeatOfferWhatsApp(customer) {
    const origin = window.location.origin;
    const offerAmt = state.currency === 'MYR' ? 'RM 25 OFF' : '₹250 OFF';
    const msg = `Assalamu Alaikum ${customer.name}! Thank you for choosing Salma Designs Chennai for your ${customer.lastFrame}. Enjoy a special ${offerAmt} repeat-buyer & festive offer on your next frame, nameplate, or Nikah gift! Browse all 19 designs here: ${origin}`;
    const digits = cleanPhone(customer.cleanDigits || customer.phone);
    return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  function setOrdersView(view) {
    const next = view === 'customers' ? 'customers' : 'board';
    state.ordersView = next;
    document.querySelectorAll('#ordersViewSwitch [data-orders-view]').forEach((btn) => {
      const isAct = btn.dataset.ordersView === next;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    if ($('ordersKanbanWrap')) $('ordersKanbanWrap').classList.toggle('hidden', next !== 'board');
    if ($('customerListPanel')) $('customerListPanel').classList.toggle('hidden', next !== 'customers');
    if (next === 'customers') renderCustomerList();
  }

  function renderCustomerList() {
    const all = buildCustomerSummaries();
    const repeatCount = all.filter((c) => c.isRepeat).length;

    if ($('customerListCount')) $('customerListCount').textContent = String(all.length);
    if ($('customerRepeatPill')) {
      $('customerRepeatPill').textContent = `${repeatCount} Repeat Buyer${repeatCount === 1 ? '' : 's'}`;
    }
    if ($('ordersRepeatSummary')) {
      $('ordersRepeatSummary').textContent = `${all.length} customer${all.length === 1 ? '' : 's'} · ${repeatCount} repeat buyer${repeatCount === 1 ? '' : 's'}`;
    }

    const grid = $('customerListGrid');
    if (!grid) return;

    const q = (state.customerSearch || '').trim().toLowerCase();
    const filtered = !q
      ? all
      : all.filter((c) => `${c.name} ${c.phone} ${c.area} ${c.lastFrame}`.toLowerCase().includes(q));

    if (!filtered.length) {
      grid.innerHTML = '<div class="kanban-empty">No matching customers found yet.</div>';
      return;
    }

    grid.innerHTML = filtered.map((c) => `
      <article class="customer-card ${c.isRepeat ? 'is-repeat' : ''}">
        <div class="customer-card-top">
          <img class="customer-thumb" src="${escapeAttr(c.lastThumb)}" alt="${escapeAttr(c.lastFrame)}" loading="lazy">
          <div class="customer-identity">
            <div class="customer-name-row">
              <span class="customer-name">${escapeHtml(c.name)}</span>
              ${c.isRepeat ? '<span class="repeat-buyer-pill">★ Repeat Buyer</span>' : ''}
            </div>
            <div class="customer-meta">${escapeHtml(c.area || 'Chennai')}${c.phone ? ` · <span class="mono">${escapeHtml(c.phone)}</span>` : ''}</div>
          </div>
        </div>

        <div class="customer-stats-row">
          <div class="customer-stat-cell">
            <span class="customer-stat-label">Orders</span>
            <strong class="customer-stat-val mono">${c.orderCount} order${c.orderCount === 1 ? '' : 's'}</strong>
          </div>
          <div class="customer-stat-cell">
            <span class="customer-stat-label">Total Spent</span>
            <strong class="customer-stat-val mono">${formatMoney(c.totalInr, c.totalMyr)}</strong>
          </div>
        </div>

        <div class="customer-last-frame">
          Last Frame: <strong>${escapeHtml(c.lastFrame)}</strong>
        </div>

        <a href="${escapeAttr(buildRepeatOfferWhatsApp(c))}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm btn-block">
          Send Festive / Repeat Offer (WhatsApp)
        </a>
      </article>
    `).join('');
  }

  /* ------------------------------------------------------------------------
     2. CNC & NESTING LAB MODULE v2.0
     8 Templates + Order Bridge + Cut Simulator + 3D Stack + Batch Nest + G-Code
     ------------------------------------------------------------------------ */
  function selectBestOption(selectEl, value) {
    if (!selectEl || !value) return;
    const raw = String(value).trim().toLowerCase();
    const opts = Array.from(selectEl.options);
    const exact = opts.find((o) => o.value.toLowerCase() === raw);
    if (exact) {
      selectEl.value = exact.value;
      return;
    }
    const partial = opts.find((o) => o.value.toLowerCase().includes(raw) || raw.includes(o.value.toLowerCase()) || o.text.toLowerCase().includes(raw));
    if (partial) selectEl.value = partial.value;
  }

  function inferOrderTemplateId(order) {
    if (order.template_id && TEMPLATE_DEFAULTS[order.template_id]) return order.template_id;
    const match = state.products.find(
      (p) =>
        (order.product_id && String(p.id) === String(order.product_id)) ||
        (order.product_title && p.title === order.product_title)
    );
    if (match && match.template_id && TEMPLATE_DEFAULTS[match.template_id]) return match.template_id;
    const title = String(order.product_title || order.product_name || order.product || '').toLowerCase();
    if (title.includes('nameplate') || title.includes('apartment') || title.includes('flat')) return 'custom_nameplate';
    if (title.includes('makkah') || title.includes('madinah') || title.includes('kaaba')) return 'makkah_madinah_pair';
    if (title.includes('arch')) return 'allah_muhammad_arch';
    if (title.includes('round')) return 'allah_muhammad_round';
    if (title.includes('bismillah')) return 'bismillah_foyer';
    if (title.includes('masya') || title.includes('entrance') || title.includes('plaque')) return 'masyaallah_entrance';
    if (title.includes('nikah') || title.includes('stand') || title.includes('gift')) return 'nikah_gift_stand';
    return 'allah_muhammad_pair';
  }

  function parseOrderDims(order, templateId) {
    if (Number(order.w_mm) >= 100 && Number(order.h_mm) >= 100) {
      return { w: Math.round(Number(order.w_mm)), h: Math.round(Number(order.h_mm)) };
    }
    const sz = String(order.size || '');
    const m = sz.match(/(\d+(?:\.\d+)?)\s*"?\s*[x×]\s*(\d+(?:\.\d+)?)\s*"?/i);
    if (m) {
      let w = Number(m[1]);
      let h = Number(m[2]);
      if (w < 60 && h < 60) {
        w = Math.round(w * 25.4);
        h = Math.round(h * 25.4);
      }
      return { w: Math.max(100, w), h: Math.max(100, h) };
    }
    const r = sz.match(/(\d+(?:\.\d+)?)\s*"?\s*round/i);
    if (r) {
      const d = Math.round(Number(r[1]) * 25.4);
      return { w: d, h: d };
    }
    return TEMPLATE_DEFAULTS[templateId] || { w: 305, h: 305 };
  }

  function syncNameplateDeckVisibility() {
    const deck = $('cncNameplateDeck');
    if (!deck) return;
    deck.classList.toggle('hidden', $('cncTemplate').value !== 'custom_nameplate');
  }

  function setCncUiMode(mode) {
    const isPro = mode === 'pro';
    state.cncProMode = isPro;
    const tabEl = $('tab-cnc');
    if (tabEl) tabEl.classList.toggle('is-pro-mode', isPro);
    document.querySelectorAll('#cncSkillSwitch [data-cnc-ui]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cncUi === (isPro ? 'pro' : 'simple'));
    });
    if (!isPro && !['mockup', 'machine'].includes(state.cncMode)) {
      setCncMode('mockup');
    } else if (state.cncData) {
      renderCncViewport();
    }
  }

  function updateLinkedOrderBadge() {
    const bar = $('cncLinkedOrderBar');
    const txt = $('cncLinkedOrderText');
    if (!bar || !txt) return;
    if (state.cncOrderId) {
      txt.textContent = `Order: ${state.cncOrderId}${state.cncOrderCustomer ? ` · ${state.cncOrderCustomer}` : ''}`;
      bar.classList.remove('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  function loadOrderInCnc(order) {
    if (!order) return;
    const tid = inferOrderTemplateId(order);
    const dims = parseOrderDims(order, tid);
    const isPair = ['allah_muhammad_pair', 'allah_muhammad_arch', 'allah_muhammad_round', 'makkah_madinah_pair'].includes(tid);
    const qty = Number(order.qty || (isPair ? 2 : 1));
    const powerMode = String(order.power_mode || '').toLowerCase();
    const ledOn = order.led_enabled != null ? Boolean(order.led_enabled) : !powerMode.includes('non-led');
    const cordlessOn = String(order.led_power || '').toLowerCase() === 'cordless' || powerMode.includes('cordless');

    state.cncOrderId = order.id;
    state.cncOrderCustomer = order.customer || order.customer_name || '';
    state.cncOrderProductName = order.product_title || order.product_name || order.product || '';
    updateLinkedOrderBadge();

    $('cncTemplate').value = tid;
    $('cncW').value = dims.w;
    $('cncH').value = dims.h;
    $('cncQty').value = Math.max(1, qty);
    selectBestOption($('cncFinish'), order.finish || 'Burmese Teak');
    $('cncLed').checked = ledOn;
    $('cncCordless').checked = cordlessOn;

    if (tid === 'custom_nameplate') {
      let cad = {};
      try {
        cad = typeof order.cad_params_json === 'string' ? JSON.parse(order.cad_params_json || '{}') : (order.cad_params || {});
      } catch (_) {
        cad = {};
      }
      const rawNote = String(order.inscription || order.notes || '');
      const parts = rawNote.split('|').map((s) => s.trim()).filter(Boolean);
      if ($('cncNpArabic')) $('cncNpArabic').value = order.nameplate_arabic || cad.nameplate_arabic || cad.arabic_text || 'ما شاء الله';
      if ($('cncNpFlat')) $('cncNpFlat').value = order.nameplate_flat || cad.nameplate_flat || cad.flat_no || parts[0] || 'FLAT 4B';
      if ($('cncNpFamily')) $('cncNpFamily').value = order.nameplate_family || cad.nameplate_family || cad.family_name || parts[1] || (order.customer || 'THE FAMILY').toUpperCase();
    }

    syncNameplateDeckVisibility();
    state.cncBatchNest = null;
    switchTab('cnc');
    refreshCncPreview();
    showToast(`Opened ${order.id} in Cut Files (CNC)`, 'emerald');
  }

  function getCncPayload() {
    const led = $('cncLed').checked;
    const cordless = $('cncCordless').checked;
    const alignPocket = $('cncAlignPocket').checked;
    const glueJig = $('cncGlueJig').checked;
    const mirrorAcrylic = $('cncMirrorAcrylic').checked;
    const dogbone = $('cncDogbone').checked;
    const bed = $('cncBed').value;
    const templateId = $('cncTemplate').value;

    const payload = {
      order_id: state.cncOrderId || 'SLM-STUDIO',
      template_id: templateId,
      w_mm: Number($('cncW').value) || 305,
      h_mm: Number($('cncH').value) || 305,
      bit_mm: Number($('cncBit').value) || 3.175,
      sheet_size: bed,
      bed,
      qty: Math.max(1, Number($('cncQty').value) || 1),
      include_led: led,
      led,
      led_power: cordless ? 'cordless' : 'plug_in',
      cordless,
      include_align_pocket: alignPocket,
      align_pocket: alignPocket,
      include_glue_jig: glueJig,
      glue_jig: glueJig,
      mirror_acrylic: mirrorAcrylic,
      dogbone,
      finish: $('cncFinish').value,
      custom_svg: state.customSvg || '',
      product_name: state.cncOrderProductName || ''
    };

    if (templateId === 'custom_nameplate') {
      const arabic = $('cncNpArabic')?.value.trim() || 'ما شاء الله';
      const flatNo = $('cncNpFlat')?.value.trim() || 'FLAT 4B';
      const familyName = $('cncNpFamily')?.value.trim() || 'THE RAHMAN FAMILY';
      payload.nameplate_arabic = arabic;
      payload.nameplate_flat = flatNo;
      payload.nameplate_family = familyName;
      payload.arabic_text = arabic;
      payload.flat_no = flatNo;
      payload.family_name = familyName;
      payload.blessing = arabic;
      payload.inscription = `${arabic} | ${flatNo} | ${familyName}`;
    }

    return payload;
  }

  function syncPresetHighlight() {
    const w = String(Math.round(Number($('cncW').value) || 0));
    const h = String(Math.round(Number($('cncH').value) || 0));
    document.querySelectorAll('.preset-chip[data-w]').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.w === w && chip.dataset.h === h);
    });
  }

  function sizeRenderedSvg() {
    const vp = $('cncViewport');
    const readout = $('cncZoomReadout');
    if (readout) readout.textContent = `${state.cncZoom}%`;
    if (!vp) return;
    const svg = vp.querySelector('svg');
    if (!svg) return;
    const vbAttr = svg.getAttribute('viewBox');
    let ratio = 1;
    if (vbAttr) {
      const nums = vbAttr.trim().split(/[\s,]+/).map(Number);
      if (nums.length === 4 && nums[2] > 0 && nums[3] > 0) {
        ratio = nums[2] / nums[3];
      }
    }
    const stage = $('cncStageScroll');
    const availW = Math.max(260, (stage ? stage.clientWidth : 720) - 56);
    const maxBaseH = 460;
    let baseW = Math.min(availW, maxBaseH * ratio);
    let baseH = baseW / ratio;
    if (baseH > maxBaseH) {
      baseH = maxBaseH;
      baseW = baseH * ratio;
    }
    const scale = state.cncZoom / 100;
    svg.removeAttribute('style');
    svg.style.display = 'block';
    svg.style.width = `${Math.round(baseW * scale)}px`;
    svg.style.height = `${Math.round(baseH * scale)}px`;
    svg.style.maxWidth = 'none';
    svg.style.maxHeight = 'none';
  }

  function applyZoom() {
    sizeRenderedSvg();
  }

  function applyLayerVisibility() {
    const vp = $('cncViewport');
    if (!vp) return;
    Object.entries(state.cncLayers).forEach(([layer, visible]) => {
      const targets = vp.querySelectorAll(`[id="${layer}"], [data-layer="${layer}"], .layer-${layer}, g[id*="${layer}"]`);
      targets.forEach((el) => {
        el.style.display = visible ? '' : 'none';
      });
    });
  }

  function buildNestingSvg(nesting) {
    if (!nesting) return '';
    if (nesting.svg || nesting.svg_nesting) return nesting.svg || nesting.svg_nesting;
    const sw = Number(nesting.sheet_w_mm) || 1220;
    const sh = Number(nesting.sheet_h_mm) || 2440;
    const placements = Array.isArray(nesting.placements)
      ? nesting.placements.filter((p) => (p.sheet || 0) === 0)
      : [];
    const pad = 72;
    const vw = sw + pad * 2;
    const vh = sh + pad * 2 + 86;

    const rects = placements.map((p) => {
      const fs = Math.max(24, Math.min(44, Math.min(p.w, p.h) * 0.16));
      return `
        <g>
          <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="8"
            fill="rgba(198,151,73,0.22)" stroke="#DDB164" stroke-width="5"/>
          <text x="${p.x + p.w / 2}" y="${p.y + p.h / 2 - 12}" fill="#FAF4E8"
            font-size="${fs}" font-family="JetBrains Mono, ui-monospace, monospace"
            font-weight="600" text-anchor="middle" dominant-baseline="middle">${escapeHtml(p.label || 'Part')}</text>
          <text x="${p.x + p.w / 2}" y="${p.y + p.h / 2 + fs * 0.95}" fill="#DFC38C"
            font-size="${Math.max(18, fs * 0.65)}" font-family="JetBrains Mono, ui-monospace, monospace"
            text-anchor="middle" dominant-baseline="middle">${Math.round(p.w)}×${Math.round(p.h)}mm${p.rotated ? ' ↻' : ''}</text>
        </g>
      `;
    }).join('');

    const rem = nesting.remnant;
    let remHtml = '';
    if (rem && rem.w_mm > 40 && rem.h_mm > 40) {
      const rw = Math.min(rem.w_mm, sw - 20);
      const rh = Math.min(rem.h_mm, sh - 20);
      const rx = 10;
      const ry = Math.max(10, sh - rh - 10);
      remHtml = `
        <g>
          <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="8"
            fill="rgba(16,185,129,0.14)" stroke="#34D399" stroke-width="4.5" stroke-dasharray="22 14"/>
          <text x="${rx + rw / 2}" y="${ry + rh / 2 - 16}" fill="#A7F3D0"
            font-size="34" font-family="JetBrains Mono, ui-monospace, monospace"
            font-weight="600" text-anchor="middle" dominant-baseline="middle">USABLE REMNANT · ${Math.round(rem.w_mm)}×${Math.round(rem.h_mm)}mm</text>
          <text x="${rx + rw / 2}" y="${ry + rh / 2 + 28}" fill="#6EE7B7"
            font-size="24" font-family="Plus Jakarta Sans, sans-serif"
            text-anchor="middle" dominant-baseline="middle">${escapeHtml(rem.suggested_use || 'Save to Remnant Rack')}</text>
        </g>
      `;
    }

    return `
      <svg viewBox="${-pad} ${-pad} ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${sw}" height="${sh}" rx="10" fill="#181512" stroke="#5A4F44" stroke-width="6"/>
        ${remHtml}
        ${rects}
        <text x="0" y="${sh + 52}" fill="#DFD6C9" font-size="34" font-family="JetBrains Mono, ui-monospace, monospace" font-weight="600">
          Sheet ${escapeHtml(nesting.sheet_size || '1325')} (${Math.round(sw)}×${Math.round(sh)}mm) · ${placements.length} pcs on Sheet 1 · ${nesting.utilization_pct ?? 0}% Yield
        </text>
      </svg>
    `;
  }

  /* --- Cut Simulator ▶ (LightBurn Alt+P Live Toolpath Player) --- */
  function stopCutSimulator() {
    state.sim.playing = false;
    if (state.sim.rafId) {
      cancelAnimationFrame(state.sim.rafId);
      state.sim.rafId = null;
    }
    const btn = $('btnSimPlayPause');
    if (btn) btn.innerHTML = '&#9654; Play';
  }

  function extractEntityPoints(ent) {
    if (!ent || typeof ent !== 'object') return [];
    const t = String(ent.type || '').toLowerCase();
    if (t === 'line' && ent.x1 != null) {
      return [[Number(ent.x1), Number(ent.y1)], [Number(ent.x2), Number(ent.y2)]];
    }
    if ((t === 'polyline' || t === 'lwpolyline' || t === 'polygon') && Array.isArray(ent.points) && ent.points.length >= 2) {
      const pts = ent.points.map((pt) => (Array.isArray(pt) ? [Number(pt[0]), Number(pt[1])] : [Number(pt.x), Number(pt.y)]));
      if (ent.closed && pts.length >= 2) {
        const first = pts[0];
        const last = pts[pts.length - 1];
        if (Math.hypot(first[0] - last[0], first[1] - last[1]) > 0.01) pts.push([first[0], first[1]]);
      }
      return pts;
    }
    if (t === 'circle' && ent.r > 0) {
      const cx = Number(ent.cx ?? ent.x ?? 0);
      const cy = Number(ent.cy ?? ent.y ?? 0);
      const r = Number(ent.r);
      const pts = [];
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      return pts;
    }
    if (t === 'rect' && ent.w > 0 && ent.h > 0) {
      const x = Number(ent.x || 0);
      const y = Number(ent.y || 0);
      const w = Number(ent.w);
      const h = Number(ent.h);
      return [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
    }
    if (t === 'arc' && ent.r > 0) {
      const cx = Number(ent.cx ?? 0);
      const cy = Number(ent.cy ?? 0);
      const r = Number(ent.r);
      const a0 = (Number(ent.start_deg ?? 0) * Math.PI) / 180;
      let a1 = (Number(ent.end_deg ?? 180) * Math.PI) / 180;
      if (a1 < a0) a1 += Math.PI * 2;
      const pts = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const a = a0 + ((a1 - a0) * i) / steps;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      return pts;
    }
    return [];
  }

  function buildToolpathModel(data) {
    const segments = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const bumpBounds = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    };

    const tp = data && data.toolpath;
    const isYDown = Boolean(tp && tp.bounds && tp.bounds.viewBox);
    let totalCutMm = 0;
    let lastPt = [0, 0];

    const pushPolyline = (pts, layer, isRapid = false, opLabel = '', color = '') => {
      if (!pts || pts.length < 2) return;
      for (let i = 0; i < pts.length; i++) bumpBounds(pts[i][0], pts[i][1]);
      if (!isRapid && !isYDown) {
        const hopDist = Math.hypot(pts[0][0] - lastPt[0], pts[0][1] - lastPt[1]);
        if (hopDist > 1.5 && segments.length > 0) {
          segments.push({
            rapid: true,
            layer,
            opLabel: `Rapid → ${layer}`,
            color: '#38BDF8',
            x1: lastPt[0],
            y1: lastPt[1],
            x2: pts[0][0],
            y2: pts[0][1],
            len: hopDist,
            simWeight: hopDist * 0.25
          });
        }
      }
      for (let i = 1; i < pts.length; i++) {
        const x1 = pts[i - 1][0];
        const y1 = pts[i - 1][1];
        const x2 = pts[i][0];
        const y2 = pts[i][1];
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 0.05) continue;
        segments.push({
          rapid: isRapid,
          layer,
          opLabel: opLabel || layer,
          color: color || SIM_LAYER_COLORS[layer] || '#DFB76B',
          x1,
          y1,
          x2,
          y2,
          len,
          simWeight: isRapid ? len * 0.25 : len
        });
        if (!isRapid) totalCutMm += len;
      }
      lastPt = pts[pts.length - 1];
    };

    // 1) Prefer server-supplied data.toolpath (steps / moves / segments)
    const rawSteps = tp && (Array.isArray(tp.steps) ? tp.steps : (Array.isArray(tp.segments) ? tp.segments : (Array.isArray(tp.moves) ? tp.moves : (Array.isArray(tp) ? tp : null))));
    if (rawSteps && rawSteps.length) {
      rawSteps.forEach((st) => {
        const layer = st.layer || st.op || st.operation || '04_OUTER_PROFILE';
        const opLabel = st.op_label || layer;
        const color = st.color || '';
        const isRapid = Boolean(st.rapid || st.is_rapid || String(st.type || st.mode || '').toLowerCase() === 'rapid' || String(st.gcode || '').toUpperCase() === 'G0');
        if (Array.isArray(st.points) && st.points.length >= 2) {
          const pts = st.points.map((pt) => (Array.isArray(pt) ? [Number(pt[0]), Number(pt[1])] : [Number(pt.x), Number(pt.y)]));
          pushPolyline(pts, layer, isRapid, opLabel, color);
        } else if (st.x1 != null && st.x2 != null) {
          pushPolyline([[Number(st.x1), Number(st.y1)], [Number(st.x2), Number(st.y2)]], layer, isRapid, opLabel, color);
        } else if (st.from && st.to) {
          pushPolyline([
            [Number(st.from[0] ?? st.from.x), Number(st.from[1] ?? st.from.y)],
            [Number(st.to[0] ?? st.to.x), Number(st.to[1] ?? st.to.y)]
          ], layer, isRapid, opLabel, color);
        }
      });
    }

    // 2) Fallback: derive real ordered machining toolpath from data.geometry.entities
    if (!segments.length && data && data.geometry) {
      const ents = Array.isArray(data.geometry.entities)
        ? data.geometry.entities
        : (Array.isArray(data.geometry) ? data.geometry : []);
      const byLayer = {};
      ents.forEach((ent) => {
        const lyr = String(ent.layer || '04_OUTER_PROFILE');
        if (!byLayer[lyr]) byLayer[lyr] = [];
        byLayer[lyr].push(ent);
      });
      const orderedLayers = [...SIM_LAYER_ORDER, ...Object.keys(byLayer).filter((k) => !SIM_LAYER_ORDER.includes(k))];
      orderedLayers.forEach((lyr) => {
        const list = byLayer[lyr];
        if (!list || !list.length) return;
        list.forEach((ent) => {
          const pts = extractEntityPoints(ent);
          if (pts.length >= 2) pushPolyline(pts, lyr, false);
        });
      });
    }

    // 3) Synthetic parametric preview path if geometry is minimal
    if (!segments.length) {
      const p = getCncPayload();
      const w = p.w_mm || 305;
      const h = p.h_mm || 305;
      pushPolyline([[14, 14], [18, 14], [18, 18], [14, 18], [14, 14]], '07_REG_PINS', false);
      pushPolyline([[w - 18, 14], [w - 14, 14], [w - 14, 18], [w - 18, 18], [w - 18, 14]], '07_REG_PINS', false);
      for (let x = 22; x <= w - 22; x += 22) {
        pushPolyline([[x, 16], [x, h - 16]], '06_FLUTE_GROOVES', false);
      }
      pushPolyline([[28, 28], [w - 28, 28], [w - 28, h - 28], [28, h - 28], [28, 28]], '02_LED_CHANNEL', false);
      pushPolyline([[0, 0], [w, 0], [w, h], [0, h], [0, 0]], '04_OUTER_PROFILE', false);
    }

    let totalWeight = 0;
    segments.forEach((seg) => {
      seg.startW = totalWeight;
      totalWeight += Math.max(0.5, seg.simWeight);
      seg.endW = totalWeight;
    });

    if (!Number.isFinite(minX)) {
      minX = 0; minY = 0; maxX = 305; maxY = 305;
    }

    const totalCutM = Number(tp?.total_cut_m ?? (totalCutMm / 1000)).toFixed(2);
    const estMins = Math.max(1, Math.round(Number(tp?.est_minutes ?? data?.bom?.machine_minutes_per_unit ?? (totalCutMm / 650 + 4))));

    return {
      segments,
      totalWeight: Math.max(1, totalWeight),
      bounds: { minX, minY, maxX, maxY },
      isYDown,
      totalCutM,
      estMins
    };
  }

  function drawCutSimulatorFrame(progress) {
    const canvas = $('cncSimCanvas');
    const model = state.sim.model;
    if (!canvas || !model) return;
    const ctx = canvas.getContext('2d');
    const cw = canvas.width;
    const ch = canvas.height;
    const { minX, minY, maxX, maxY } = model.bounds;
    const spanX = Math.max(20, maxX - minX);
    const spanY = Math.max(20, maxY - minY);
    const pad = 42;
    const scale = Math.min((cw - pad * 2) / spanX, (ch - pad * 2) / spanY);
    const ox = (cw - spanX * scale) / 2 - minX * scale;
    const oyDown = (ch - spanY * scale) / 2 - minY * scale;
    const oyUp = (ch - spanY * scale) / 2 + maxY * scale;

    const sx = (x) => ox + x * scale;
    const sy = (y) => (model.isYDown ? oyDown + y * scale : oyUp - y * scale);

    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#0F0D0B';
    ctx.fillRect(0, 0, cw, ch);

    // Subtle engineering coordinate grid
    ctx.strokeStyle = 'rgba(242, 230, 208, 0.05)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < cw; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, ch); ctx.stroke();
    }
    for (let gy = 0; gy < ch; gy += 32) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cw, gy); ctx.stroke();
    }

    // 1) Faint base blueprint of all cut paths
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    model.segments.forEach((seg) => {
      if (seg.rapid) return;
      ctx.beginPath();
      ctx.moveTo(sx(seg.x1), sy(seg.y1));
      ctx.lineTo(sx(seg.x2), sy(seg.y2));
      ctx.strokeStyle = 'rgba(235, 224, 204, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    // 2) Active progress toolpath + dashed rapid hops
    const targetW = Math.max(0, Math.min(1, progress)) * model.totalWeight;
    let headX = model.segments[0] ? model.segments[0].x1 : minX;
    let headY = model.segments[0] ? model.segments[0].y1 : minY;
    let activeOp = model.segments[0] ? (model.segments[0].opLabel || model.segments[0].layer) : '07_REG_PINS';
    let headRapid = false;

    for (let i = 0; i < model.segments.length; i++) {
      const seg = model.segments[i];
      if (seg.startW > targetW) break;
      const frac = seg.endW <= targetW ? 1 : (targetW - seg.startW) / Math.max(0.001, seg.endW - seg.startW);
      const ex = seg.x1 + (seg.x2 - seg.x1) * frac;
      const ey = seg.y1 + (seg.y2 - seg.y1) * frac;

      ctx.beginPath();
      ctx.moveTo(sx(seg.x1), sy(seg.y1));
      ctx.lineTo(sx(ex), sy(ey));
      if (seg.rapid) {
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.3;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = seg.color || SIM_LAYER_COLORS[seg.layer] || '#DFB76B';
        ctx.lineWidth = 2.6;
      }
      ctx.stroke();
      ctx.setLineDash([]);

      headX = ex;
      headY = ey;
      activeOp = seg.opLabel || seg.layer;
      headRapid = seg.rapid;
    }

    // 3) Glowing brass virtual spindle head
    const hx = sx(headX);
    const hy = sy(headY);
    const halo = ctx.createRadialGradient(hx, hy, 2, hx, hy, 24);
    halo.addColorStop(0, headRapid ? 'rgba(56, 189, 248, 0.92)' : 'rgba(246, 205, 118, 0.95)');
    halo.addColorStop(0.45, headRapid ? 'rgba(56, 189, 248, 0.25)' : 'rgba(198, 151, 73, 0.35)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(hx, hy, 24, 0, Math.PI * 2);
    ctx.fill();

    // Spindle collet crosshair
    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
    ctx.moveTo(hx - 12, hy); ctx.lineTo(hx - 6.5, hy);
    ctx.moveTo(hx + 6.5, hy); ctx.lineTo(hx + 12, hy);
    ctx.moveTo(hx, hy - 12); ctx.lineTo(hx, hy - 6.5);
    ctx.moveTo(hx, hy + 6.5); ctx.lineTo(hx, hy + 12);
    ctx.stroke();

    ctx.fillStyle = headRapid ? '#38BDF8' : '#DFB76B';
    ctx.beginPath();
    ctx.arc(hx, hy, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Live XY spindle coordinate readout HUD
    ctx.fillStyle = 'rgba(17, 16, 14, 0.84)';
    drawRoundedRect(ctx, 14, 14, 218, 30, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(223, 183, 107, 0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#F2D296';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`X ${headX.toFixed(1)}  Y ${headY.toFixed(1)} mm · ${headRapid ? 'G0' : 'G1'}`, 24, 29);

    if ($('simCurrentOp')) {
      $('simCurrentOp').textContent = activeOp;
    }
    if ($('simMetrics')) {
      $('simMetrics').textContent = `Total Cut: ${model.totalCutM} m · Est: ${model.estMins} min`;
    }
    if ($('simScrubber')) {
      $('simScrubber').value = String(Math.round(progress * 1000));
    }
  }

  function stepCutSimulator(ts) {
    if (!state.sim.playing) return;
    if (!state.sim.lastTs) state.sim.lastTs = ts;
    const dt = Math.min(0.08, (ts - state.sim.lastTs) / 1000);
    state.sim.lastTs = ts;
    // Base pass takes ~18 seconds at 1x, 6s at 3x, 2.25s at 8x
    state.sim.progress += (dt * state.sim.speed) / 18;
    if (state.sim.progress >= 1) {
      state.sim.progress = 1;
      drawCutSimulatorFrame(1);
      stopCutSimulator();
      return;
    }
    drawCutSimulatorFrame(state.sim.progress);
    state.sim.rafId = requestAnimationFrame(stepCutSimulator);
  }

  function playCutSimulator() {
    if (!state.sim.model) return;
    if (state.sim.progress >= 0.995) state.sim.progress = 0;
    state.sim.playing = true;
    state.sim.lastTs = 0;
    const btn = $('btnSimPlayPause');
    if (btn) btn.innerHTML = '&#10074;&#10074; Pause';
    state.sim.rafId = requestAnimationFrame(stepCutSimulator);
  }

  function renderCutSimulator(autoPlay = true) {
    const vp = $('cncViewport');
    if (!vp) return;
    stopCutSimulator();
    state.sim.model = buildToolpathModel(state.cncData);
    state.sim.progress = 0;
    const stageW = Math.max(320, Math.min(760, ($('cncStageScroll')?.clientWidth || 700) - 48));
    const stageH = Math.round(Math.min(430, Math.max(310, stageW * 0.62)));
    vp.innerHTML = `<canvas id="cncSimCanvas" width="${stageW}" height="${stageH}"></canvas>`;
    drawCutSimulatorFrame(0);
    if (autoPlay) playCutSimulator();
  }

  /* --- 3D Exploded Layer Stack (CSS-3D Isometric Viewer) --- */
  function render3dLayerStack() {
    const vp = $('cncViewport');
    if (!vp) return;
    const p = getCncPayload();
    const finish = String(p.finish || 'Burmese Teak').toLowerCase();
    const isWhiteBlack = finish.includes('white & black');
    const isBlackWhite = finish.includes('black & white');
    const isWalnut = finish.includes('walnut');
    const isObsidian = finish.includes('obsidian') || isBlackWhite;

    const acrylicCls = isWhiteBlack ? 'is-dark-acrylic' : (isBlackWhite ? 'is-white-acrylic' : '');
    const acrylicLabel = isWhiteBlack ? '3mm Matte Black Cast Acrylic' : (isBlackWhite ? '3mm Gloss White Cast Acrylic' : '3mm Mirror Gold Cast Acrylic');
    const feltCls = (isWhiteBlack || finish.includes('ivory')) ? 'is-light-panel' : '';
    const feltLabel = (isWhiteBlack || finish.includes('ivory')) ? '9mm Architectural White Panel' : '9mm Charcoal PET Acoustic Felt';
    const woodCls = isObsidian ? 'is-obsidian' : (isWalnut ? 'is-walnut' : '');
    const woodLabel = `18mm Green HDHMR Fluted (${p.finish})`;
    const ledLabel = p.led ? (p.cordless ? '3000K COB LED + USB-C Battery' : '3000K Dotless Rear COB LED') : 'Non-LED Classic Backing';
    const jigLabel = p.glue_jig ? '3mm MDF Drop-In Glue Jig' : 'Glue Jig Disabled';

    vp.innerHTML = `
      <div class="stack3d-wrap">
        <div class="stack3d-scene">
          <div class="stack3d-pivot" id="stack3dPivot">
            <div class="stack3d-plate stack3d-layer-jig ${p.glue_jig ? '' : 'is-off'}" data-layer-idx="0">
              <span class="stack3d-plate-title">L5 · 3mm MDF Jig</span>
              <span class="stack3d-plate-sub">05_GLUE_JIG · Reg Pins</span>
            </div>
            <div class="stack3d-plate stack3d-layer-led ${p.led ? '' : 'is-off'}" data-layer-idx="1">
              <span class="stack3d-plate-title">L4 · 3000K COB LED</span>
              <span class="stack3d-plate-sub">${p.led ? '02_LED_CHANNEL · Warm Halo' : 'Non-LED Mode'}</span>
            </div>
            <div class="stack3d-plate stack3d-layer-wood ${woodCls}" data-layer-idx="2">
              <span class="stack3d-plate-title">L3 · 18mm HDHMR Fluted</span>
              <span class="stack3d-plate-sub">${p.w_mm}×${p.h_mm}mm · 0.4mm Pocket</span>
            </div>
            <div class="stack3d-plate stack3d-layer-felt ${feltCls}" data-layer-idx="3">
              <span class="stack3d-plate-title">L2 · 9mm Acoustic Felt</span>
              <span class="stack3d-plate-sub">${feltCls ? 'White Architectural Panel' : 'Charcoal PET Backing'}</span>
            </div>
            <div class="stack3d-plate stack3d-layer-acrylic ${acrylicCls}" data-layer-idx="4">
              <span class="stack3d-plate-title">L1 · 3mm Cast Acrylic</span>
              <span class="stack3d-plate-sub">${escapeHtml(p.template_id.replace(/_/g, ' '))}</span>
            </div>
          </div>
        </div>
        <div class="stack3d-callouts">
          <div class="stack3d-callout-item">
            <span class="stack3d-swatch" style="background:${isWhiteBlack ? '#22201E' : (isBlackWhite ? '#FAF8F4' : '#DFB76B')};"></span>
            <div><div class="stack3d-callout-name">1. ${escapeHtml(acrylicLabel)}</div><div class="stack3d-callout-spec">Face-down O-flute · Zero burn edge</div></div>
          </div>
          <div class="stack3d-callout-item">
            <span class="stack3d-swatch" style="background:${feltCls ? '#EAE4DA' : '#32302E'};"></span>
            <div><div class="stack3d-callout-name">2. ${escapeHtml(feltLabel)}</div><div class="stack3d-callout-spec">High-contrast shadow relief layer</div></div>
          </div>
          <div class="stack3d-callout-item">
            <span class="stack3d-swatch" style="background:#7C5330;"></span>
            <div><div class="stack3d-callout-name">3. ${escapeHtml(woodLabel)}</div><div class="stack3d-callout-spec">Moisture-safe CNC flutes + keyholes</div></div>
          </div>
          <div class="stack3d-callout-item">
            <span class="stack3d-swatch" style="background:${p.led ? '#FBBF24' : '#57534E'};"></span>
            <div><div class="stack3d-callout-name">4. ${escapeHtml(ledLabel)}</div><div class="stack3d-callout-spec">8×6mm rear recessed channel</div></div>
          </div>
          <div class="stack3d-callout-item">
            <span class="stack3d-swatch" style="background:#E879F9;"></span>
            <div><div class="stack3d-callout-name">5. ${escapeHtml(jigLabel)}</div><div class="stack3d-callout-spec">Dead-straight Arabic letter drop-in</div></div>
          </div>
        </div>
      </div>
    `;
    update3dStackTransform();
  }

  function update3dStackTransform() {
    const pivot = $('stack3dPivot');
    if (!pivot) return;
    const depthPct = Number(state.stack3d.explode ?? 68);
    const stepPx = 10 + (depthPct / 100) * 44;
    const rotZ = state.stack3d.rotated ? 142 : -36;
    const rotX = state.stack3d.rotated ? 62 : 58;
    pivot.style.transform = `rotateX(${rotX}deg) rotateZ(${rotZ}deg)`;
    pivot.querySelectorAll('.stack3d-plate').forEach((plate) => {
      const idx = Number(plate.dataset.layerIdx || 0);
      const z = (idx - 2) * stepPx;
      plate.style.transform = `translateZ(${z.toFixed(1)}px)`;
    });
    if ($('stackExplodeVal')) $('stackExplodeVal').textContent = `${Math.round(depthPct)}%`;
    if ($('stackViewLabel')) $('stackViewLabel').textContent = state.stack3d.rotated ? 'Rear LED & Keyholes' : 'Front Isometric';
  }

  /* --- Multi-Order Batch Nesting (Nest All Paid Orders) --- */
  function computeClientBatchNesting() {
    const p = getCncPayload();
    const sw = p.bed === '6090' ? 600 : 1220;
    const sh = p.bed === '6090' ? 900 : 2440;
    const margin = 18;
    const gap = Math.max(10, Math.round((p.bit_mm || 3.175) * 3));

    const paidOrders = state.orders.filter((o) => {
      const st = o.stage || o.status || '';
      return st === 'Advance Paid' || (Number(o.advance_paid || 0) > 0 && st !== 'Dispatched');
    });
    const sourceOrders = paidOrders.length ? paidOrders : state.orders.slice(0, 4);

    const parts = [];
    sourceOrders.forEach((o) => {
      const tid = inferOrderTemplateId(o);
      const dims = parseOrderDims(o, tid);
      const isPair = ['allah_muhammad_pair', 'allah_muhammad_arch', 'allah_muhammad_round', 'makkah_madinah_pair'].includes(tid);
      const count = Math.max(1, Number(o.qty || 1)) * (isPair ? 2 : 1);
      for (let i = 0; i < count; i++) {
        parts.push({
          order_id: o.id,
          label: `${o.id} #${i + 1}`,
          w: dims.w,
          h: dims.h
        });
      }
    });

    parts.sort((a, b) => b.h - a.h);
    let curX = margin;
    let curY = margin;
    let rowH = 0;
    let sheetIdx = 0;
    const placements = [];
    let usedArea = 0;

    parts.forEach((pt) => {
      let pw = pt.w;
      let ph = pt.h;
      let rotated = false;
      if (curX + pw + margin > sw && curX + ph + margin <= sw) {
        [pw, ph] = [ph, pw];
        rotated = true;
      }
      if (curX + pw + margin > sw) {
        curX = margin;
        curY += rowH + gap;
        rowH = 0;
      }
      if (curY + ph + margin > sh) {
        sheetIdx += 1;
        curX = margin;
        curY = margin;
        rowH = 0;
      }
      placements.push({
        order_id: pt.order_id,
        label: pt.label,
        x: curX,
        y: curY,
        w: pw,
        h: ph,
        rotated,
        sheet: sheetIdx
      });
      if (sheetIdx === 0) usedArea += pw * ph;
      curX += pw + gap;
      rowH = Math.max(rowH, ph);
    });

    const utilPct = Math.min(98, Math.round((usedArea / (sw * sh)) * 1000) / 10);
    return {
      sheet_size: p.bed,
      sheet_w_mm: sw,
      sheet_h_mm: sh,
      sheets_needed: sheetIdx + 1,
      utilization_pct: utilPct,
      orders_count: sourceOrders.length,
      placements
    };
  }

  function buildBatchNestingSvg(batch) {
    if (!batch) return '';
    if (batch.svg || batch.svg_nesting) return batch.svg || batch.svg_nesting;
    const sw = Number(batch.sheet_w_mm) || 1220;
    const sh = Number(batch.sheet_h_mm) || 2440;
    const placements = Array.isArray(batch.placements)
      ? batch.placements.filter((pt) => (pt.sheet || 0) === 0)
      : [];
    const orderColors = {};
    let colorCursor = 0;
    placements.forEach((pt) => {
      const oid = String(pt.order_id || pt.label || 'ORDER');
      if (!orderColors[oid]) {
        orderColors[oid] = BATCH_NEST_PALETTE[colorCursor % BATCH_NEST_PALETTE.length];
        colorCursor++;
      }
    });

    const pad = 72;
    const vw = sw + pad * 2;
    const vh = sh + pad * 2 + 86;

    const rects = placements.map((pt) => {
      const oid = String(pt.order_id || pt.label || 'ORDER');
      const pal = orderColors[oid] || BATCH_NEST_PALETTE[0];
      const fs = Math.max(22, Math.min(40, Math.min(pt.w, pt.h) * 0.15));
      return `
        <g>
          <rect x="${pt.x}" y="${pt.y}" width="${pt.w}" height="${pt.h}" rx="8"
            fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="5"/>
          <text x="${pt.x + pt.w / 2}" y="${pt.y + pt.h / 2 - 12}" fill="${pal.text}"
            font-size="${fs}" font-family="JetBrains Mono, ui-monospace, monospace"
            font-weight="700" text-anchor="middle" dominant-baseline="middle">${escapeHtml(pt.order_id || pt.label)}</text>
          <text x="${pt.x + pt.w / 2}" y="${pt.y + pt.h / 2 + fs * 0.92}" fill="${pal.text}" opacity="0.86"
            font-size="${Math.max(17, fs * 0.62)}" font-family="JetBrains Mono, ui-monospace, monospace"
            text-anchor="middle" dominant-baseline="middle">${Math.round(pt.w)}×${Math.round(pt.h)}mm${pt.rotated ? ' ↻' : ''}</text>
        </g>
      `;
    }).join('');

    // Render order color legend pills in subbar
    const legendEl = $('cncNestLegend');
    if (legendEl) {
      legendEl.innerHTML = Object.entries(orderColors).map(([oid, pal]) => `
        <span class="nest-legend-chip">
          <span class="nest-legend-dot" style="background:${pal.stroke};"></span>
          <span>${escapeHtml(oid)}</span>
        </span>
      `).join('');
    }

    return `
      <svg viewBox="${-pad} ${-pad} ${vw} ${vh}" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="${sw}" height="${sh}" rx="10" fill="#181512" stroke="#5A4F44" stroke-width="6"/>
        ${rects}
        <text x="0" y="${sh + 52}" fill="#DFD6C9" font-size="33" font-family="JetBrains Mono, ui-monospace, monospace" font-weight="600">
          Multi-Order Batch (${Object.keys(orderColors).length} orders · ${placements.length} pcs on Sheet 1) · ${batch.utilization_pct ?? 0}% Total Yield
        </text>
      </svg>
    `;
  }

  async function runBatchNestPaidOrders() {
    const p = getCncPayload();
    const paidIds = state.orders
      .filter((o) => (o.stage || o.status) === 'Advance Paid')
      .map((o) => o.id);
    showToast('Packing paid orders onto 4×8 ft sheet...');

    let batch = null;
    try {
      const res = await fetch('/api/cad/nest-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheet_size: p.bed,
          bed: p.bed,
          bit_mm: p.bit_mm,
          order_ids: paidIds
        })
      });
      if (res.ok) {
        const data = await res.json();
        batch = data.nesting || data;
      }
    } catch (_) {
      // Client-side batch nester fallback below
    }

    if (!batch || (!batch.svg && !Array.isArray(batch.placements))) {
      batch = computeClientBatchNesting();
    }

    state.cncBatchNest = batch;
    setCncMode('nesting');
    showToast(`Packed ${batch.placements?.length || 0} pieces · ${batch.utilization_pct ?? 0}% sheet yield!`, 'emerald');
  }

  /* --- Remnant-First ₹0-Wood Auto-Match Banner --- */
  function evaluateRemnantMatch(data) {
    const bar = $('cncRemnantMatchBar');
    const txt = $('cncRemnantMatchText');
    if (!bar || !txt) return;

    let match = null;
    if (data && data.remnant_match && data.remnant_match.matched) {
      const best = data.remnant_match.best || data.remnant_match;
      match = {
        matched: true,
        remnant_id: best.id ?? best.remnant_id ?? data.remnant_match.id,
        id: best.id ?? best.remnant_id ?? data.remnant_match.id,
        w_mm: best.w_mm ?? data.remnant_match.w_mm,
        h_mm: best.h_mm ?? data.remnant_match.h_mm,
        material: best.material ?? data.remnant_match.material,
        savings_inr: best.wood_savings_inr ?? data.remnant_match.wood_savings_inr ?? best.savings_inr ?? 180,
        savings_myr: best.wood_savings_myr ?? data.remnant_match.wood_savings_myr
      };
    } else if (state.remnants && state.remnants.length) {
      const p = getCncPayload();
      const reqW = (p.w_mm || 305) + 20;
      const reqH = (p.h_mm || 305) + 20;
      const candidate = state.remnants
        .filter((r) => {
          const rw = Number(r.w_mm || 0);
          const rh = Number(r.h_mm || 0);
          return (rw >= reqW && rh >= reqH) || (rw >= reqH && rh >= reqW);
        })
        .sort((a, b) => (Number(a.w_mm) * Number(a.h_mm)) - (Number(b.w_mm) * Number(b.h_mm)))[0];
      if (candidate) {
        const woodItem = (data?.bom?.items || []).find((it) => String(it.name || '').toLowerCase().includes('hdhmr') || String(it.name || '').toLowerCase().includes('wood'));
        const saveInr = Math.max(95, Math.round(Number(woodItem?.cost_inr || ((p.w_mm * p.h_mm) / 1000000) * 1450)));
        match = {
          matched: true,
          remnant_id: candidate.id,
          id: candidate.id,
          w_mm: candidate.w_mm,
          h_mm: candidate.h_mm,
          material: candidate.material,
          savings_inr: saveInr
        };
      }
    }

    state.cncRemnantMatch = match;
    if (!match) {
      bar.classList.add('hidden');
      return;
    }

    const rid = match.remnant_id ?? match.id ?? 1;
    const rw = Math.round(Number(match.w_mm || 0));
    const rh = Math.round(Number(match.h_mm || 0));
    const saveInr = Math.round(Number(match.savings_inr ?? match.wood_savings_inr ?? match.saved_inr ?? 180));
    const saveMyr = match.savings_myr != null ? Math.round(Number(match.savings_myr)) : Math.round(saveInr / 10);
    txt.textContent = `Uses Leftover Wood #${rid} (${rw}×${rh} mm): Save ${formatMoney(saveInr, saveMyr)}!`;
    bar.classList.remove('hidden');
  }

  async function consumeMatchedRemnant() {
    const m = state.cncRemnantMatch;
    if (!m) return;
    const rid = m.remnant_id ?? m.id;
    if (rid == null) return;
    try {
      let ok = false;
      const res = await fetch(`/api/remnants/${encodeURIComponent(rid)}/consume`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: state.cncOrderId || '' })
      });
      if (res.ok) {
        ok = true;
      } else if (res.status === 404 || res.status === 405) {
        const delRes = await fetch(`/api/remnants/${encodeURIComponent(rid)}`, { method: 'DELETE' });
        ok = delRes.ok;
      }
      if (!ok) throw new Error(`HTTP ${res.status}`);
      state.remnants = state.remnants.filter((r) => String(r.id) !== String(rid));
      state.cncRemnantMatch = null;
      $('cncRemnantMatchBar').classList.add('hidden');
      renderRemnants();
      renderOverview();
      refreshCncPreview();
      showToast(`Used Leftover Wood #${rid}. Wood cost saved!`, 'emerald');
    } catch (err) {
      showToast(`Could not update leftover wood: ${err.message}`);
    }
  }

  function setCncMode(mode) {
    state.cncMode = mode;
    document.querySelectorAll('#cncViewModes button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    if (mode !== 'simulator') stopCutSimulator();
    renderCncViewport();
  }

  function renderCncViewport() {
    const vp = $('cncViewport');
    const data = state.cncData;
    const p = getCncPayload();
    const wIn = Math.round((p.w_mm / 25.4) * 2) / 2;
    const hIn = Math.round((p.h_mm / 25.4) * 2) / 2;
    $('cncDimBadge').textContent = state.cncProMode
      ? `${p.w_mm} × ${p.h_mm} mm · ${p.bit_mm}mm bit`
      : `${wIn}" × ${hIn}"`;

    const isSim = state.cncMode === 'simulator';
    const isStack = state.cncMode === 'stack3d';
    const isNest = state.cncMode === 'nesting';
    if ($('cncSimControls')) $('cncSimControls').classList.toggle('hidden', !isSim);
    if ($('cncStackControls')) $('cncStackControls').classList.toggle('hidden', !isStack);
    if ($('cncNestingControls')) $('cncNestingControls').classList.toggle('hidden', !isNest);
    if ($('cncLayerToggles')) $('cncLayerToggles').classList.toggle('hidden', isStack || isNest);

    if (isStack) {
      stopCutSimulator();
      render3dLayerStack();
      return;
    }

    if (!data && !isNest) return;

    if (isSim) {
      renderCutSimulator(true);
      return;
    }

    stopCutSimulator();
    let svgMarkup = '';
    if (state.cncMode === 'mockup') {
      svgMarkup = data.svg_mockup || data.svg_machine || data.svg_preview || '';
    } else if (state.cncMode === 'machine') {
      svgMarkup = data.svg_machine || data.svg_preview || data.svg_mockup || '';
    } else if (isNest) {
      const hasBatch = Boolean(state.cncBatchNest);
      if ($('btnNestSingle')) $('btnNestSingle').classList.toggle('hidden', !hasBatch);
      if (hasBatch) {
        svgMarkup = buildBatchNestingSvg(state.cncBatchNest);
        if ($('cncNestBatchSummary')) {
          $('cncNestBatchSummary').textContent = `Batch: ${state.cncBatchNest.placements?.length || 0} pcs · ${state.cncBatchNest.utilization_pct ?? 0}% yield`;
        }
      } else {
        if ($('cncNestLegend')) $('cncNestLegend').innerHTML = '';
        if ($('cncNestBatchSummary')) $('cncNestBatchSummary').textContent = 'Single-job sheet layout';
        svgMarkup = buildNestingSvg(data?.nesting) || data?.svg_nesting || data?.svg_machine || '';
      }
    }

    vp.innerHTML = svgMarkup || '<div class="stage-loading">Preview unavailable for this configuration.</div>';
    applyLayerVisibility();
    applyZoom();
  }

  function dfmIconSvg(level) {
    if (level === 'danger') {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>';
    }
    if (level === 'warn') {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>';
    }
    return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m5 12 5 5L20 7"/></svg>';
  }

  function renderCncDfm(dfm, nesting) {
    const strip = $('cncDfmStrip');
    const nestSummary = $('cncNestSummary');
    const overall = $('cncDfmOverall');

    if (nesting) {
      const pcs = nesting.piece_count ?? nesting.parts_per_sheet ?? '-';
      const sheets = nesting.sheet_count ?? nesting.sheets_needed ?? 1;
      const util = nesting.utilization_pct ?? nesting.yield_pct ?? 0;
      nestSummary.textContent = `${pcs} pcs · ${sheets} wood sheet${sheets === 1 ? '' : 's'} · ${Math.round(util)}% used`;
    }

    let checks = [];
    if (Array.isArray(dfm)) checks = dfm;
    else if (dfm && Array.isArray(dfm.checks)) checks = dfm.checks;
    else if (dfm && Array.isArray(dfm.items)) checks = dfm.items;

    let hasFail = false;
    let hasWarn = false;

    if (!checks.length) {
      strip.innerHTML = `<span class="dfm-pill dfm-pill-pass">${dfmIconSvg('pass')} All machine checks passed</span>`;
    } else {
      strip.innerHTML = checks.map((c) => {
        const raw = String(c.level || c.status || 'pass').toLowerCase();
        let kind = 'pass';
        if (raw.includes('fail') || raw.includes('err') || raw.includes('block')) {
          kind = 'danger';
          hasFail = true;
        } else if (raw.includes('warn') || raw.includes('amber')) {
          kind = 'warn';
          hasWarn = true;
        }
        const label = c.title || c.label || c.name || 'Check';
        const detail = c.detail || c.message || label;
        return `<span class="dfm-pill dfm-pill-${kind}" data-tip="${escapeAttr(detail)}" title="${escapeAttr(detail)}">${dfmIconSvg(kind)}<span>${escapeHtml(label)}</span></span>`;
      }).join('');
    }

    if (overall) {
      if (hasFail) {
        overall.className = 'status-pill status-danger';
        overall.textContent = 'Needs Fix';
      } else if (hasWarn) {
        overall.className = 'status-pill status-warn';
        overall.textContent = 'Check Warnings';
      } else {
        overall.className = 'status-pill status-pass';
        overall.textContent = 'Ready to Cut ✓';
      }
    }
  }

  function renderCncBom(bom) {
    const grid = $('cncBomGrid');
    if (!bom) {
      grid.innerHTML = '';
      return;
    }

    const mins = $('cncMachineMins');
    if (mins && bom.machine_minutes_per_unit != null) {
      mins.textContent = `~${Math.round(bom.machine_minutes_per_unit)} min to cut`;
    }

    const items = Array.isArray(bom.items) ? bom.items : [];
    grid.innerHTML = items.map((it) => `
      <div class="bom-item">
        <div>
          <div class="bom-item-name">${escapeHtml(it.name)}</div>
          ${it.qty_label ? `<div class="bom-item-qty mono">${escapeHtml(it.qty_label)}</div>` : ''}
        </div>
        <span class="bom-item-cost mono">${escapeHtml(formatMoney(it.cost_inr, it.cost_myr))}</span>
      </div>
    `).join('');

    const unitCostInr = Number(bom.unit_cost_inr ?? 0);
    const unitCostMyr = bom.unit_cost_myr ?? Math.round(unitCostInr / 10);
    const retailInr = Number(bom.suggested_sell_inr ?? 0);
    const retailMyr = bom.suggested_sell_myr ?? Math.round(retailInr / 10);
    const profitInr = Number(bom.gross_profit_inr ?? Math.max(0, retailInr - unitCostInr));
    const profitMyr = bom.gross_profit_myr ?? Math.max(0, retailMyr - unitCostMyr);
    const marginPct = state.currency === 'MYR'
      ? Number(bom.margin_pct_myr ?? bom.margin_pct ?? 0)
      : Number(bom.margin_pct ?? 0);

    $('bomUnitCost').textContent = formatMoney(unitCostInr, unitCostMyr);
    $('bomRetail').textContent = formatMoney(retailInr, retailMyr);
    $('bomProfitMargin').textContent = `${formatMoney(profitInr, profitMyr)} · ${Math.round(marginPct)}%`;
  }

  let cncTimer = null;
  function scheduleCncPreview() {
    clearTimeout(cncTimer);
    cncTimer = setTimeout(refreshCncPreview, 160);
  }

  async function refreshCncPreview() {
    const payload = getCncPayload();
    syncPresetHighlight();
    syncNameplateDeckVisibility();
    try {
      const data = await apiJson('/api/cad/preview', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      state.cncData = data;
      renderCncViewport();
      renderCncDfm(data.dfm, data.nesting);
      renderCncBom(data.bom);
      evaluateRemnantMatch(data);
    } catch (err) {
      $('cncViewport').innerHTML = `<div class="stage-loading" style="color:#F87171;">CNC preview error: ${escapeHtml(err.message)}</div>`;
    }
  }

  function cadDownloadFilename(payload, ext) {
    const prefix = state.cncOrderId ? `${state.cncOrderId}_` : 'salma-';
    return `${prefix}${payload.template_id}-${payload.w_mm}x${payload.h_mm}.${ext}`;
  }

  async function downloadCadFile(endpoint, ext) {
    const payload = getCncPayload();
    showToast(`Building .${ext.toUpperCase()}...`);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      triggerBlobDownload(blob, cadDownloadFilename(payload, ext));
      showToast(`Downloaded ${cadDownloadFilename(payload, ext)}`, 'emerald');
    } catch (err) {
      showToast(`Export error: ${err.message}`);
    }
  }

  function buildFallbackGcode(payload) {
    const model = buildToolpathModel(state.cncData);
    const lines = [
      `; Salma Studio OS — GRBL / Mach3 Metric G-Code`,
      `; Order: ${payload.order_id || 'STUDIO'} · Template: ${payload.template_id}`,
      `; Size: ${payload.w_mm}x${payload.h_mm} mm · Bit: ${payload.bit_mm} mm`,
      'G21 ; Millimeters',
      'G90 ; Absolute coordinates',
      'G17 ; XY plane',
      'G0 Z5.000',
      'M3 S18000 ; Spindle ON'
    ];
    let curLayer = '';
    let zDown = false;
    const depthMap = {
      '07_REG_PINS': -6.0,
      '01_POCKET_ALIGN': -0.4,
      '06_FLUTE_GROOVES': -2.5,
      '02_LED_CHANNEL': -6.0,
      '03_INNER_CUT': -18.2,
      '04_OUTER_PROFILE': -18.2,
      '05_GLUE_JIG': -3.2
    };
    model.segments.forEach((seg) => {
      if (seg.layer !== curLayer) {
        curLayer = seg.layer;
        if (zDown) { lines.push('G0 Z5.000'); zDown = false; }
        lines.push(`; === OPERATION: ${curLayer} ===`);
      }
      if (seg.rapid) {
        if (zDown) { lines.push('G0 Z5.000'); zDown = false; }
        lines.push(`G0 X${seg.x2.toFixed(2)} Y${seg.y2.toFixed(2)}`);
      } else {
        if (!zDown) {
          const zDepth = depthMap[seg.layer] ?? -3.0;
          lines.push(`G0 X${seg.x1.toFixed(2)} Y${seg.y1.toFixed(2)}`);
          lines.push(`G1 Z${zDepth.toFixed(2)} F450`);
          zDown = true;
        }
        lines.push(`G1 X${seg.x2.toFixed(2)} Y${seg.y2.toFixed(2)} F1600`);
      }
    });
    lines.push('G0 Z15.000', 'M5 ; Spindle OFF', 'G0 X0.00 Y0.00', 'M30 ; Program End', '');
    return lines.join('\n');
  }

  async function downloadGcodeFile() {
    const payload = getCncPayload();
    const fname = cadDownloadFilename(payload, 'nc');
    showToast('Building G-Code (.nc)...');
    try {
      const res = await fetch('/api/cad/export/gcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const blob = await res.blob();
        triggerBlobDownload(blob, fname);
        showToast(`Downloaded ${fname}`, 'emerald');
        return;
      }
    } catch (_) {
      // Fallback to client metric GRBL G-code builder
    }
    const gcode = buildFallbackGcode(payload);
    triggerBlobDownload(new Blob([gcode], { type: 'text/plain;charset=utf-8' }), fname);
    showToast(`Downloaded ${fname}`, 'emerald');
  }

  async function saveOffcutFromCnc() {
    const p = getCncPayload();
    const nest = state.cncData?.nesting || {};
    const offcut = nest.remnant || {};
    const bedW = p.bed === '6090' ? 600 : 1220;
    const bedH = p.bed === '6090' ? 900 : 2440;
    const wMm = Number(offcut.w_mm || Math.max(220, bedW - p.w_mm - 30));
    const hMm = Number(offcut.h_mm || Math.max(200, Math.min(bedH, p.h_mm)));

    try {
      const created = await apiJson('/api/remnants', {
        method: 'POST',
        body: JSON.stringify({
          material: `18mm HDHMR (${p.finish})`,
          w_mm: Math.round(wMm),
          h_mm: Math.round(hMm),
          thickness_mm: 18,
          notes: offcut.suggested_use || `Offcut from ${p.template_id} (${p.bed} bed)`
        })
      });
      state.remnants.unshift(created.remnant || created);
      renderOverview();
      renderRemnants();
      showToast('Saved to Leftover Wood Pieces!', 'emerald');
    } catch (err) {
      showToast(`Save failed: ${err.message}`);
    }
  }

  function handleCncSvgFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.customSvg = String(reader.result || '');
      $('cncSvgFileName').textContent = file.name;
      $('cncSvgFilePill').classList.remove('hidden');
      showToast(`Loaded ${file.name}`);
      refreshCncPreview();
    };
    reader.readAsText(file);
  }

  /* ------------------------------------------------------------------------
     3. VISUAL STUDIO MODULE (5 PRO EDITORIAL TEMPLATES)
     ------------------------------------------------------------------------ */
  function loadImage(src) {
    if (state.visImgCache[src]) return Promise.resolve(state.visImgCache[src]);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        state.visImgCache[src] = img;
        resolve(img);
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawCoverImage(ctx, img, x, y, w, h, filterStr = 'none') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = x;
    let dy = y;
    if (imgRatio > boxRatio) {
      dw = h * imgRatio;
      dx = x - (dw - w) / 2;
    } else {
      dh = w / imgRatio;
      dy = y - (dh - h) / 2;
    }
    ctx.filter = filterStr;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  }

  function measureWrappedLines(ctx, text, maxW) {
    const words = String(text || '').split(/\s+/);
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? `${cur} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxW, lineH, align = 'left') {
    const lines = measureWrappedLines(ctx, text, maxW);
    ctx.textAlign = align;
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, x, y + idx * lineH);
    });
    ctx.textAlign = 'left';
    return lines.length * lineH;
  }

  function drawCornerPill(ctx, label, x, y, fontSize, isDark = true, alignMode = 'left') {
    ctx.save();
    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    const tw = ctx.measureText(label).width;
    const px = Math.round(fontSize * 0.85);
    const ph = Math.round(fontSize * 2.1);
    const pw = tw + px * 2;
    let bx = x;
    if (alignMode === 'right' || alignMode === true) bx = x - pw;
    else if (alignMode === 'center') bx = x - pw / 2;

    drawRoundedRect(ctx, bx, y, pw, ph, ph / 2);
    ctx.fillStyle = isDark ? 'rgba(17, 16, 14, 0.78)' : 'rgba(250, 249, 246, 0.9)';
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(223, 183, 107, 0.52)' : 'rgba(23, 21, 18, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = isDark ? '#F3D79E' : '#171512';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + px, y + ph / 2 + 1);
    ctx.restore();
  }

  function drawBrassPricePill(ctx, label, x, y, fontSize, centered = false) {
    ctx.save();
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", -apple-system, sans-serif`;
    const tw = ctx.measureText(label).width;
    const px = Math.round(fontSize * 0.95);
    const ph = Math.round(fontSize * 2.2);
    const pw = tw + px * 2;
    const bx = centered ? x - pw / 2 : x;

    drawRoundedRect(ctx, bx, y, pw, ph, ph / 2);
    const grad = ctx.createLinearGradient(bx, y, bx, y + ph);
    grad.addColorStop(0, '#DFB76B');
    grad.addColorStop(1, '#BC8C3C');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.fillStyle = '#16120B';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + px, y + ph / 2 + 1);
    ctx.restore();
    return ph;
  }

  function drawSafeZoneOverlay(ctx, cw, ch) {
    ctx.save();
    const isReel = ch > cw;
    const topDead = isReel ? Math.round(ch * 0.13) : Math.round(ch * 0.08);
    const botDead = isReel ? Math.round(ch * 0.2) : Math.round(ch * 0.12);
    const sideDead = Math.round(cw * 0.07);

    // Translucent danger zones
    ctx.fillStyle = 'rgba(185, 28, 28, 0.14)';
    ctx.fillRect(0, 0, cw, topDead);
    ctx.fillRect(0, ch - botDead, cw, botDead);

    // Safe boundary dashed frame
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.82)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(sideDead, topDead, cw - sideDead * 2, ch - topDead - botDead);

    // Center 4:5 profile grid crop guide on 9:16
    if (isReel) {
      const gridH = Math.round(cw * 1.25);
      const gridY = Math.round((ch - gridH) / 2);
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.82)';
      ctx.strokeRect(2, gridY, cw - 4, gridH);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(17, 16, 14, 0.8)';
      ctx.fillRect(sideDead + 10, gridY + 10, 270, 38);
      ctx.fillStyle = '#A7F3D0';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText('IG GRID 4:5 SAFE CROP', sideDead + 24, gridY + 29);
    }

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(17, 16, 14, 0.82)';
    ctx.fillRect(sideDead, topDead - 42, 310, 34);
    ctx.fillStyle = '#F3D79E';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('IG SAFE-ZONE (PREVIEW ONLY)', sideDead + 14, topDead - 25);
    ctx.restore();
  }

  function extractInrNumber(text) {
    const m = String(text || '').replace(/,/g, '').match(/₹\s*(\d+)/);
    return m ? Number(m[1]) : 999;
  }

  function drawClippedSplitImage(ctx, img, clipX, clipY, clipW, clipH, fullW, fullH, filterStr) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(clipX, clipY, clipW, clipH);
    ctx.clip();
    drawCoverImage(ctx, img, 0, 0, fullW, fullH, filterStr);
    ctx.restore();
  }

  function syncVisualPriceForPhoto(photoPath) {
    const cleanPath = String(photoPath || '').split('?')[0];
    const matched = (state.products || []).find((p) => String(p.image_url || p.image || '').split('?')[0] === cleanPath);
    const pillEl = $('visPricePill');
    const specEl = $('visSpecNote');
    if (matched && pillEl) {
      const priceStr = state.currency === 'MYR'
        ? `RM ${Math.round(Number(matched.price_myr || 99))}`
        : `₹${Math.round(Number(matched.price_inr || 999)).toLocaleString('en-IN')}`;
      pillEl.value = `${priceStr} · Made in Chennai`;
    }
    if (matched && specEl && (matched.size_label || matched.size)) {
      specEl.value = `${matched.size_label || matched.size} · Handcrafted Wood`;
    }
  }

  async function renderVisualCanvas(forExport = false) {
    const canvas = $('visualCanvas');
    if (!canvas) return;
    const [cw, ch] = $('visFormat').value.split('x').map(Number);
    canvas.width = cw;
    canvas.height = ch;

    const tpl = state.visTemplate;
    $('visTemplateBadge').textContent = VISUAL_TEMPLATES[tpl] || 'Insta Post';
    $('visCanvasMeta').textContent = `${cw} × ${ch} · Ready to Save`;

    const ctx = canvas.getContext('2d');
    const warmth = Number($('visWarmth').value) || 0;
    const contrast = Number($('visContrast').value) || 100;
    const showSafe = !forExport && $('visSafeZone').checked;

    const headline = $('visHeadline').value.trim() || 'Warm Light. Sacred Wood.';
    const pricePill = $('visPricePill').value.trim() || '₹1,099 · Made in Chennai';
    const handle = $('visHandle').value.trim() || '@salmadesigns.chennai';
    const specNote = $('visSpecNote').value.trim() || '10"×10" · Teak Wood';

    const selectedSrc = state.visCustomDataUrl || $('visPhoto').value;
    const baseFilter = `contrast(${contrast}%) saturate(${Math.round(100 + warmth * 0.25)}%) sepia(${Math.round(warmth * 0.16)}%)`;

    ctx.clearRect(0, 0, cw, ch);
    ctx.textBaseline = 'top';

    try {
      if (tpl === 'day_night_split') {
        const curPhoto = $('visPhoto').value;
        const usePairedPhotos =
          !state.visCustomDataUrl &&
          (curPhoto.endsWith('allah-muhammad-night.jpg') || curPhoto.endsWith('allah-muhammad-day.jpg'));
        const daySrc = usePairedPhotos ? '/images/allah-muhammad-day.jpg' : selectedSrc;
        const nightSrc = usePairedPhotos ? '/images/allah-muhammad-night.jpg' : selectedSrc;
        const [imgDay, imgNight] = await Promise.all([loadImage(daySrc), loadImage(nightSrc)]);

        const isTall = ch > cw;
        const dayFilter = `contrast(${contrast}%) brightness(1.04) saturate(1.02)`;
        const nightFilter = `contrast(${Math.min(145, contrast + 10)}%) brightness(${usePairedPhotos ? 1.0 : 0.78}) saturate(${Math.round(112 + warmth * 0.3)}%) sepia(${Math.round(10 + warmth * 0.2)}%)`;

        if (isTall) {
          const midY = Math.round(ch * 0.5);
          drawClippedSplitImage(ctx, imgDay, 0, 0, cw, midY, cw, ch, dayFilter);
          drawClippedSplitImage(ctx, imgNight, 0, midY, cw, ch - midY, cw, ch, nightFilter);

          // Warm evening halo wash
          if (warmth > 5) {
            const g = ctx.createRadialGradient(cw * 0.5, midY + (ch - midY) * 0.45, cw * 0.05, cw * 0.5, midY + (ch - midY) * 0.45, cw * 0.65);
            g.addColorStop(0, `rgba(255, 190, 92, ${warmth * 0.0028})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, midY, cw, ch - midY);
          }

          // Brass horizontal divider
          ctx.fillStyle = '#DFB76B';
          ctx.fillRect(0, midY - 3, cw, 6);

          drawCornerPill(ctx, 'DAYLIGHT', 44, 52, 24, false, false);
          drawCornerPill(ctx, 'WARM LED', cw - 44, midY + 28, 24, true, true);
        } else {
          const midX = Math.round(cw * 0.5);
          // Clip left half (Daylight) & right half (Warm LED) over one unified full-canvas draw so both frames stay 100% intact
          drawClippedSplitImage(ctx, imgDay, 0, 0, midX, ch, cw, ch, dayFilter);
          drawClippedSplitImage(ctx, imgNight, midX, 0, cw - midX, ch, cw, ch, nightFilter);

          if (warmth > 5) {
            const g = ctx.createRadialGradient(midX + (cw - midX) * 0.5, ch * 0.45, cw * 0.04, midX + (cw - midX) * 0.5, ch * 0.45, cw * 0.45);
            g.addColorStop(0, `rgba(255, 188, 88, ${warmth * 0.003})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(midX, 0, cw - midX, ch);
          }

          // Brushed brass centerline
          ctx.save();
          ctx.shadowColor = 'rgba(255, 198, 108, 0.7)';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#DFB76B';
          ctx.fillRect(midX - 2, 0, 4, ch);
          ctx.restore();

          const pillSize = cw > 1100 ? 18 : 20;
          drawCornerPill(ctx, 'DAYLIGHT', 34, 34, pillSize, false, false);
          drawCornerPill(ctx, 'WARM LED', cw - 34, 34, pillSize, true, true);
        }

        // Bottom dark editorial gradient scrim
        const scrimH = Math.round(ch * 0.34);
        const scrim = ctx.createLinearGradient(0, ch - scrimH, 0, ch);
        scrim.addColorStop(0, 'rgba(14, 12, 10, 0)');
        scrim.addColorStop(0.5, 'rgba(14, 12, 10, 0.72)');
        scrim.addColorStop(1, 'rgba(14, 12, 10, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, ch - scrimH, cw, scrimH);

        const pad = Math.round(cw * 0.055);
        const hSize = ch > cw ? 78 : (cw > ch ? 54 : 66);
        ctx.fillStyle = '#FAF6EE';
        ctx.font = `600 ${hSize}px "Cormorant Garamond", Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText(headline, cw / 2, ch - Math.round(scrimH * 0.62));
        ctx.textAlign = 'left';

        const pSize = cw > ch ? 20 : 22;
        drawBrassPricePill(ctx, pricePill, cw / 2, ch - Math.round(scrimH * 0.28), pSize, true);

        ctx.fillStyle = 'rgba(250, 246, 238, 0.76)';
        ctx.font = `500 ${Math.round(pSize * 0.85)}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'right';
        ctx.fillText(handle, cw - pad, ch - pad - 4);
        ctx.textAlign = 'left';
      } else if (tpl === 'editorial_poster') {
        const img = await loadImage(selectedSrc);
        drawCoverImage(ctx, img, 0, 0, cw, ch, baseFilter);

        if (warmth > 0) {
          const halo = ctx.createRadialGradient(cw * 0.5, ch * 0.42, cw * 0.06, cw * 0.5, ch * 0.42, Math.max(cw, ch) * 0.65);
          halo.addColorStop(0, `rgba(255, 192, 92, ${warmth * 0.0028})`);
          halo.addColorStop(1, 'rgba(14, 12, 10, 0.18)');
          ctx.fillStyle = halo;
          ctx.fillRect(0, 0, cw, ch);
        }

        const scrimH = Math.round(ch * 0.46);
        const scrim = ctx.createLinearGradient(0, ch - scrimH, 0, ch);
        scrim.addColorStop(0, 'rgba(14, 12, 10, 0)');
        scrim.addColorStop(0.45, 'rgba(14, 12, 10, 0.68)');
        scrim.addColorStop(1, 'rgba(14, 12, 10, 0.94)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, ch - scrimH, cw, scrimH);

        const pad = Math.round(Math.min(cw, ch) * 0.075);
        ctx.fillStyle = '#E5C686';
        ctx.font = `600 ${Math.round(Math.min(cw, ch) * 0.022)}px "JetBrains Mono", monospace`;
        ctx.fillText('SALMA DESIGNS · CHENNAI', pad, pad);

        const titleSize = ch > cw ? 92 : (cw > ch ? 62 : 76);
        const lineH = Math.round(titleSize * 1.04);
        ctx.fillStyle = '#FAF6EE';
        ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
        const ruleY = ch - pad - Math.round(Math.min(cw, ch) * 0.095);
        const wrappedCount = measureWrappedLines(ctx, headline, cw - pad * 2).length;
        const textTop = ruleY - 24 - wrappedCount * lineH;
        drawWrappedText(ctx, headline, pad, textTop, cw - pad * 2, lineH);

        // Brushed brass hairline rule
        ctx.fillStyle = '#DFB76B';
        ctx.fillRect(pad, ruleY, Math.round(cw * 0.18), 3);

        const pillFs = Math.round(Math.min(cw, ch) * 0.024);
        drawBrassPricePill(ctx, pricePill, pad, ruleY + 24, pillFs, false);

        ctx.fillStyle = 'rgba(250, 246, 238, 0.8)';
        ctx.font = `500 ${Math.round(pillFs * 0.92)}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(handle, cw - pad, ruleY + 38);
        ctx.textAlign = 'left';
      } else if (tpl === 'nikah_gift') {
        const img = await loadImage(selectedSrc);
        // Warm gallery cream mat
        ctx.fillStyle = '#F4EFE6';
        ctx.fillRect(0, 0, cw, ch);

        const outerPad = Math.round(Math.min(cw, ch) * 0.05);
        // Fine hairline inner brass frame
        ctx.strokeStyle = 'rgba(198, 151, 73, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(outerPad, outerPad, cw - outerPad * 2, ch - outerPad * 2);
        ctx.strokeStyle = 'rgba(198, 151, 73, 0.28)';
        ctx.strokeRect(outerPad + 10, outerPad + 10, cw - (outerPad + 10) * 2, ch - (outerPad + 10) * 2);

        const innerPad = outerPad + Math.round(Math.min(cw, ch) * 0.055);
        const isLandscape = cw > ch;

        if (isLandscape) {
          const imgW = Math.round((cw - innerPad * 2) * 0.48);
          const imgH = ch - innerPad * 2;
          ctx.save();
          ctx.shadowColor = 'rgba(23, 21, 18, 0.16)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 12;
          ctx.fillStyle = '#1E1915';
          ctx.fillRect(innerPad, innerPad, imgW, imgH);
          ctx.restore();
          drawCoverImage(ctx, img, innerPad, innerPad, imgW, imgH, baseFilter);

          const rx = innerPad + imgW + 46;
          const rw = cw - rx - innerPad;
          ctx.fillStyle = '#966B26';
          ctx.font = '600 18px "JetBrains Mono", monospace';
          ctx.fillText('NIKAH & HOUSEWARMING GIFT', rx, innerPad + 22);

          ctx.fillStyle = '#171512';
          ctx.font = 'italic 600 58px "Cormorant Garamond", Georgia, serif';
          drawWrappedText(ctx, headline, rx, innerPad + 70, rw, 62);

          ctx.fillStyle = '#C69749';
          ctx.fillRect(rx, ch - innerPad - 135, 84, 2);

          drawBrassPricePill(ctx, pricePill, rx, ch - innerPad - 108, 20, false);
          ctx.fillStyle = '#6A6258';
          ctx.font = '500 18px "JetBrains Mono", monospace';
          ctx.fillText(handle, rx, ch - innerPad - 32);
        } else {
          ctx.fillStyle = '#966B26';
          ctx.font = `600 ${Math.round(cw * 0.02)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText('SALMA DESIGNS · NIKAH & GIFT EDITION', cw / 2, innerPad - 6);

          const photoTop = innerPad + Math.round(ch * 0.042);
          const photoH = Math.round(ch * (ch > cw ? 0.48 : 0.52));
          const photoW = cw - innerPad * 2;

          ctx.save();
          ctx.shadowColor = 'rgba(23, 21, 18, 0.16)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = '#1E1915';
          ctx.fillRect(innerPad, photoTop, photoW, photoH);
          ctx.restore();
          drawCoverImage(ctx, img, innerPad, photoTop, photoW, photoH, baseFilter);

          ctx.strokeStyle = 'rgba(198, 151, 73, 0.6)';
          ctx.lineWidth = 2;
          ctx.strokeRect(innerPad, photoTop, photoW, photoH);

          const copyY = photoTop + photoH + Math.round(ch * 0.045);
          const hFs = ch > cw ? 76 : 62;
          ctx.fillStyle = '#171512';
          ctx.font = `italic 600 ${hFs}px "Cormorant Garamond", Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.fillText(headline, cw / 2, copyY);

          ctx.fillStyle = '#C69749';
          ctx.fillRect(cw / 2 - 48, copyY + hFs + 14, 96, 2);

          const pFs = ch > cw ? 26 : 22;
          drawBrassPricePill(ctx, pricePill, cw / 2, copyY + hFs + 38, pFs, true);

          ctx.fillStyle = '#6A6258';
          ctx.font = `500 ${Math.round(cw * 0.02)}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(handle, cw / 2, ch - innerPad - 12);
          ctx.textAlign = 'left';
        }
      } else if (tpl === 'whatsapp_proof') {
        const img = await loadImage(selectedSrc);
        ctx.fillStyle = '#FAF9F6';
        ctx.fillRect(0, 0, cw, ch);

        const pad = Math.round(Math.min(cw, ch) * 0.055);
        // Header strip
        ctx.fillStyle = '#171512';
        ctx.fillRect(0, 0, cw, Math.round(ch * 0.11));

        const headerMid = Math.round(ch * 0.055);
        ctx.fillStyle = '#F3D79E';
        ctx.font = `600 ${Math.round(Math.min(cw, ch) * 0.024)}px "JetBrains Mono", monospace`;
        ctx.textBaseline = 'middle';
        ctx.fillText('SALMA DESIGNS · CLIENT PROOF & QUOTE', pad, headerMid);

        drawCornerPill(ctx, 'WARM LED', cw - pad, headerMid - 20, Math.round(Math.min(cw, ch) * 0.018), true, true);
        ctx.textBaseline = 'top';

        const contentY = Math.round(ch * 0.145);
        const totalInr = extractInrNumber(pricePill);
        const advanceInr = Math.ceil(totalInr * 0.5);
        const isLandscape = cw > ch;

        if (isLandscape) {
          const photoW = Math.round(cw * 0.44);
          const photoH = ch - contentY - pad;
          ctx.save();
          drawRoundedRect(ctx, pad, contentY, photoW, photoH, 16);
          ctx.clip();
          drawCoverImage(ctx, img, pad, contentY, photoW, photoH, baseFilter);
          ctx.restore();

          const sx = pad + photoW + 36;
          const sw = cw - sx - pad;
          ctx.fillStyle = '#171512';
          ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
          ctx.fillText(headline, sx, contentY + 4);

          const specs = [
            ['SIZE & FINISH', specNote],
            ['LIGHTING', 'Soft Warm Yellow LED (Plug-In or Cordless)'],
            ['TURNAROUND', '48 hrs Chennai Workshop · Ready to Hang']
          ];
          specs.forEach(([k, v], i) => {
            const ry = contentY + 76 + i * 68;
            ctx.fillStyle = '#877F74';
            ctx.font = '600 15px "JetBrains Mono", monospace';
            ctx.fillText(k, sx, ry);
            ctx.fillStyle = '#171512';
            ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
            ctx.fillText(v, sx, ry + 22);
          });

          // Quote box
          const qy = ch - pad - 122;
          drawRoundedRect(ctx, sx, qy, sw, 118, 14);
          ctx.fillStyle = '#171512';
          ctx.fill();

          ctx.fillStyle = '#A89F92';
          ctx.font = '600 15px "JetBrains Mono", monospace';
          ctx.fillText('TOTAL QUOTE', sx + 22, qy + 20);
          ctx.fillText('50% UPI ADVANCE TO CUT', sx + sw / 2, qy + 20);

          ctx.fillStyle = '#FAF6EE';
          ctx.font = '600 34px "JetBrains Mono", monospace';
          ctx.fillText(`₹${totalInr.toLocaleString('en-IN')}`, sx + 22, qy + 52);
          ctx.fillStyle = '#E5C073';
          ctx.fillText(`₹${advanceInr.toLocaleString('en-IN')}`, sx + sw / 2, qy + 52);
        } else {
          const photoH = Math.round(ch * 0.44);
          const photoW = cw - pad * 2;
          ctx.save();
          drawRoundedRect(ctx, pad, contentY, photoW, photoH, 20);
          ctx.clip();
          drawCoverImage(ctx, img, pad, contentY, photoW, photoH, baseFilter);
          ctx.restore();

          const infoY = contentY + photoH + 34;
          ctx.fillStyle = '#171512';
          ctx.font = `600 ${Math.round(cw * 0.052)}px "Cormorant Garamond", Georgia, serif`;
          ctx.fillText(headline, pad, infoY);

          const specY = infoY + Math.round(cw * 0.072);
          const colW = (cw - pad * 2 - 20) / 2;
          const cells = [
            ['DIMENSIONS & WOOD', specNote],
            ['LIGHTING', 'Warm Yellow LED (Plug-In or Cordless)']
          ];
          cells.forEach(([k, v], i) => {
            const cx = pad + i * (colW + 20);
            drawRoundedRect(ctx, cx, specY, colW, 96, 14);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = 'rgba(23, 21, 18, 0.1)';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#877F74';
            ctx.font = '600 17px "JetBrains Mono", monospace';
            ctx.fillText(k, cx + 20, specY + 18);
            ctx.fillStyle = '#171512';
            ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
            ctx.fillText(v, cx + 20, specY + 48);
          });

          const qy = ch - pad - 146;
          drawRoundedRect(ctx, pad, qy, cw - pad * 2, 138, 16);
          ctx.fillStyle = '#171512';
          ctx.fill();

          ctx.fillStyle = '#A89F92';
          ctx.font = '600 18px "JetBrains Mono", monospace';
          ctx.fillText('TOTAL QUOTE (INR / MYR)', pad + 28, qy + 24);
          ctx.fillText('50% UPI ADVANCE', cw / 2 + 20, qy + 24);

          ctx.fillStyle = '#FAF6EE';
          ctx.font = '600 40px "JetBrains Mono", monospace';
          ctx.fillText(`₹${totalInr.toLocaleString('en-IN')} / RM ${Math.round(totalInr / 10)}`, pad + 28, qy + 62);
          ctx.fillStyle = '#E5C073';
          ctx.fillText(`₹${advanceInr.toLocaleString('en-IN')}`, cw / 2 + 20, qy + 62);
        }
      } else {
        // 5. 9:16 IG Reel Cover
        const img = await loadImage(selectedSrc);
        drawCoverImage(ctx, img, 0, 0, cw, ch, baseFilter);

        // Cinema vignette for centered cover text legibility
        const topGrad = ctx.createLinearGradient(0, 0, 0, ch * 0.35);
        topGrad.addColorStop(0, 'rgba(14, 12, 10, 0.72)');
        topGrad.addColorStop(1, 'rgba(14, 12, 10, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, cw, ch * 0.35);

        const botGrad = ctx.createLinearGradient(0, ch * 0.54, 0, ch);
        botGrad.addColorStop(0, 'rgba(14, 12, 10, 0)');
        botGrad.addColorStop(0.55, 'rgba(14, 12, 10, 0.76)');
        botGrad.addColorStop(1, 'rgba(14, 12, 10, 0.94)');
        ctx.fillStyle = botGrad;
        ctx.fillRect(0, ch * 0.54, cw, ch * 0.46);

        // Center-safe Reels cover typography (visible cleanly inside 4:5 IG grid!)
        const safeTop = Math.round(ch * 0.2);
        drawCornerPill(ctx, 'SALMA DESIGNS · CHENNAI', cw / 2, safeTop, 22, true, 'center');

        const titleY = Math.round(ch * 0.62);
        ctx.fillStyle = '#FAF6EE';
        ctx.font = `600 ${Math.round(cw * 0.086)}px "Cormorant Garamond", Georgia, serif`;
        drawWrappedText(ctx, headline, cw / 2, titleY, cw * 0.82, Math.round(cw * 0.092), 'center');

        drawBrassPricePill(ctx, pricePill, cw / 2, Math.round(ch * 0.76), 26, true);

        ctx.fillStyle = 'rgba(250, 246, 238, 0.8)';
        ctx.font = '500 22px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(handle, cw / 2, Math.round(ch * 0.83));
        ctx.textAlign = 'left';
      }
    } catch (_) {
      ctx.fillStyle = '#191613';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#C69749';
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Loading studio photograph...', 48, 48);
    }

    if (showSafe) {
      drawSafeZoneOverlay(ctx, cw, ch);
    }

    if ($('visQrSticker') && $('visQrSticker').checked) {
      drawStorefrontQrSticker(ctx, cw, ch);
    }

    if (!forExport) {
      scheduleCarouselThumbnails();
    }
  }

  /* ========================================================================
     PURE-JS ISO/IEC 18004 QR CODE MATRIX (Version 1-10, Byte, ECC M)
     Zero external libraries — renders scannable Storefront QR Stickers on Canvas
     ======================================================================== */
  const QR_V_M = [
    null,
    [10, 1, 16, 0, 0],
    [16, 1, 28, 0, 0],
    [26, 1, 44, 0, 0],
    [18, 2, 32, 0, 0],
    [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0],
    [18, 4, 31, 0, 0],
    [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37],
    [26, 4, 43, 1, 44]
  ];
  const QR_ALIGN = [
    null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
  ];
  const QR_GF_EXP = new Uint8Array(512);
  const QR_GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      QR_GF_EXP[i] = x;
      QR_GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  })();

  function qrGfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
  }

  function qrRsRemainder(dataBytes, ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const root = QR_GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= qrGfMul(poly[j], root);
      }
      poly = next;
    }
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < dataBytes.length; i++) {
      const factor = dataBytes[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) rem[j] = rem[j + 1] ^ qrGfMul(poly[j + 1], factor);
      rem[ecCount - 1] = qrGfMul(poly[ecCount], factor);
    }
    return rem;
  }

  const qrMatrixCache = {};
  function generateQrMatrix(text) {
    const str = String(text || 'https://salmadesigns.whynt.co').slice(0, 180);
    if (qrMatrixCache[str]) return qrMatrixCache[str];
    const bytes = typeof TextEncoder !== 'undefined'
      ? Array.from(new TextEncoder().encode(str))
      : Array.from(str).map((ch) => ch.charCodeAt(0) & 0xFF);
    let version = 1;
    for (let v = 1; v <= 10; v++) {
      const sp = QR_V_M[v];
      const dataCw = sp[1] * sp[2] + sp[3] * sp[4];
      const maxB = Math.floor((dataCw * 8 - (4 + (v <= 9 ? 8 : 16))) / 8);
      if (bytes.length <= maxB) { version = v; break; }
      version = v;
    }
    const sp = QR_V_M[version];
    const totalDataCw = sp[1] * sp[2] + sp[3] * sp[4];
    const n = 17 + version * 4;
    const bits = [];
    const pushB = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    pushB(0b0100, 4);
    pushB(bytes.length, version <= 9 ? 8 : 16);
    bytes.forEach((b) => pushB(b, 8));
    for (let i = 0; i < Math.min(4, totalDataCw * 8 - bits.length); i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
      dataCw.push(b);
    }
    let pt = 0;
    while (dataCw.length < totalDataCw) { dataCw.push(pt === 0 ? 0xEC : 0x11); pt ^= 1; }

    const [ecPer, g1C, g1D, g2C, g2D] = sp;
    const blocks = [];
    let off = 0;
    for (let i = 0; i < g1C; i++) { const sl = dataCw.slice(off, off + g1D); off += g1D; blocks.push({ d: sl, e: qrRsRemainder(sl, ecPer) }); }
    for (let i = 0; i < g2C; i++) { const sl = dataCw.slice(off, off + g2D); off += g2D; blocks.push({ d: sl, e: qrRsRemainder(sl, ecPer) }); }
    const stream = [];
    for (let i = 0; i < Math.max(g1D, g2D); i++) blocks.forEach((bl) => { if (i < bl.d.length) stream.push(bl.d[i]); });
    for (let i = 0; i < ecPer; i++) blocks.forEach((bl) => stream.push(bl.e[i]));

    const base = Array.from({ length: n }, () => new Uint8Array(n));
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));
    const setF = (r, c, v) => { if (r >= 0 && r < n && c >= 0 && c < n) { base[r][c] = v ? 1 : 0; isFunc[r][c] = 1; } };
    const drawFinder = (top, left) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inB = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dk = inB && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setF(top + dr, left + dc, dk ? 1 : 0);
        }
      }
    };
    drawFinder(0, 0); drawFinder(0, n - 7); drawFinder(n - 7, 0);
    for (let i = 8; i < n - 8; i++) { setF(6, i, i % 2 === 0 ? 1 : 0); setF(i, 6, i % 2 === 0 ? 1 : 0); }
    const ctrs = QR_ALIGN[version];
    for (let i = 0; i < ctrs.length; i++) {
      for (let j = 0; j < ctrs.length; j++) {
        const cy = ctrs[i]; const cx = ctrs[j];
        if ((cy <= 8 && cx <= 8) || (cy <= 8 && cx >= n - 9) || (cy >= n - 9 && cx <= 8)) continue;
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setF(cy + dr, cx + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
      }
    }
    for (let i = 0; i <= 8; i++) if (i !== 6) { isFunc[8][i] = 1; isFunc[i][8] = 1; }
    for (let i = 0; i < 8; i++) { isFunc[8][n - 1 - i] = 1; isFunc[n - 1 - i][8] = 1; }
    setF(n - 8, 8, 1);
    if (version >= 7) {
      let rem = version & 0x3F;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const vb = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const b = (vb >>> i) & 1;
        setF(n - 11 + (i % 3), Math.floor(i / 3), b);
        setF(Math.floor(i / 3), n - 11 + (i % 3), b);
      }
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < n; step++) {
        const r = upward ? (n - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (isFunc[r][c]) continue;
          const bitVal = bitIdx < stream.length * 8 ? ((stream[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) : 0;
          bitIdx++;
          base[r][c] = bitVal;
        }
      }
      upward = !upward;
    }

    // Apply Mask 0 ((r + c) % 2 === 0) + BCH format info (EC M = 00, mask 000)
    const grid = Array.from({ length: n }, (_, r) => {
      const row = new Uint8Array(n);
      for (let c = 0; c < n; c++) row[c] = (!isFunc[r][c] && ((r + c) % 2 === 0)) ? (base[r][c] ^ 1) : base[r][c];
      return row;
    });
    const fmt = 0x5412;
    const fbit = (idx) => (fmt >>> idx) & 1;
    for (let i = 0; i <= 5; i++) grid[8][i] = fbit(14 - i);
    grid[8][7] = fbit(8); grid[8][8] = fbit(7); grid[7][8] = fbit(6);
    for (let i = 0; i <= 5; i++) grid[5 - i][8] = fbit(5 - i);
    for (let i = 0; i < 7; i++) grid[n - 1 - i][8] = fbit(14 - i);
    for (let i = 0; i < 8; i++) grid[8][n - 8 + i] = fbit(7 - i);
    grid[n - 8][8] = 1;

    const result = { size: n, modules: grid };
    qrMatrixCache[str] = result;
    return result;
  }

  function drawStorefrontQrSticker(ctx, cw, ch) {
    try {
      const qrUrl = `${window.location.origin}/`;
      const qr = generateQrMatrix(qrUrl);
      const scaleRef = Math.min(cw, ch);
      const boxW = Math.round(scaleRef * 0.165);
      const pad = Math.round(boxW * 0.09);
      const labelH = Math.round(boxW * 0.22);
      const boxH = boxW + labelH;
      const margin = Math.round(scaleRef * 0.036);
      const bx = cw - boxW - margin;
      const by = ch - boxH - margin;

      ctx.save();
      ctx.shadowColor = 'rgba(10, 8, 6, 0.42)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      drawRoundedRect(ctx, bx, by, boxW, boxH, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, bx, by, boxW, boxH, 14);
      ctx.strokeStyle = '#C69749';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const innerSize = boxW - pad * 2;
      const cell = innerSize / qr.size;
      ctx.fillStyle = '#16120F';
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (qr.modules[r][c] === 1) {
            ctx.fillRect(bx + pad + c * cell, by + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }

      // Bottom "SCAN TO ORDER" brass pill bar
      const barY = by + boxW - 2;
      drawRoundedRect(ctx, bx + 6, barY, boxW - 12, labelH - 4, 8);
      ctx.fillStyle = '#171512';
      ctx.fill();
      ctx.fillStyle = '#F2D296';
      ctx.font = `700 ${Math.max(10, Math.round(boxW * 0.088))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SCAN TO ORDER', bx + boxW / 2, barY + (labelH - 4) / 2 + 1);
      ctx.restore();
    } catch (_) {
      // Never block canvas render if QR fails
    }
  }

  function getVisualRenderOpts() {
    const warmth = Number($('visWarmth').value) || 35;
    const contrast = Number($('visContrast').value) || 104;
    return {
      selectedSrc: state.visCustomDataUrl || $('visPhoto').value,
      headline: $('visHeadline').value.trim() || 'Warm Light. Sacred Wood.',
      pricePill: $('visPricePill').value.trim() || '₹999 · Made in Chennai',
      handle: $('visHandle').value.trim() || '@salmadesigns.chennai',
      specNote: $('visSpecNote').value.trim() || '12"×12" · Burmese Teak',
      warmth,
      contrast,
      baseFilter: `contrast(${contrast}%) saturate(${Math.round(100 + warmth * 0.25)}%) sepia(${Math.round(warmth * 0.16)}%)`,
      upiId: state.settings.upi_id || 'salmadesigns@okhdfcbank',
      whatsapp: cleanPhone(state.settings.whatsapp_number || state.settings.whatsapp || '919840000000')
    };
  }

  function getCarouselSlideFns() {
    return [
      { id: 1, title: 'Slide 1 · Cover', fn: renderCarouselSlide1Cover },
      { id: 2, title: 'Slide 2 · Day/Night', fn: renderCarouselSlide2DayNight },
      { id: 3, title: 'Slide 3 · Back-Side', fn: renderCarouselSlide3Engineering },
      { id: 4, title: 'Slide 4 · WhatsApp UPI', fn: renderCarouselSlide4Order }
    ];
  }

  async function inspectCarouselSlide(slideNum) {
    state.visCarouselSlide = slideNum;
    const slides = getCarouselSlideFns();
    const target = slides.find((s) => s.id === slideNum);
    document.querySelectorAll('#visCarouselStrip .carousel-thumb-btn').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.carouselSlide) === slideNum);
    });
    if ($('btnVisExitCarousel')) $('btnVisExitCarousel').classList.toggle('hidden', slideNum === 0);

    if (!target) {
      await renderVisualCanvas(false);
      return;
    }

    const canvas = $('visualCanvas');
    if (!canvas) return;
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    const opts = getVisualRenderOpts();
    $('visTemplateBadge').textContent = `Carousel ${target.title}`;
    $('visCanvasMeta').textContent = '1080 × 1080 px · IG Carousel Slide';
    ctx.clearRect(0, 0, 1080, 1080);
    await target.fn(ctx, 1080, 1080, opts);
    if ($('visQrSticker') && $('visQrSticker').checked) {
      drawStorefrontQrSticker(ctx, 1080, 1080);
    }
  }

  function scheduleCarouselThumbnails() {
    clearTimeout(state.visCarouselThumbTimer);
    state.visCarouselThumbTimer = setTimeout(renderCarouselThumbnails, 140);
  }

  async function renderCarouselThumbnails() {
    if (!$('visCarouselStrip')) return;
    const opts = getVisualRenderOpts();
    const slides = getCarouselSlideFns();
    const off = document.createElement('canvas');
    off.width = 1080;
    off.height = 1080;
    const octx = off.getContext('2d');
    const showQr = Boolean($('visQrSticker') && $('visQrSticker').checked);

    for (let i = 0; i < slides.length; i++) {
      const thumb = $(`carouselThumb${slides[i].id}`);
      if (!thumb) continue;
      try {
        octx.clearRect(0, 0, 1080, 1080);
        await slides[i].fn(octx, 1080, 1080, opts);
        if (showQr) drawStorefrontQrSticker(octx, 1080, 1080);
        const tctx = thumb.getContext('2d');
        tctx.clearRect(0, 0, thumb.width, thumb.height);
        tctx.drawImage(off, 0, 0, thumb.width, thumb.height);
      } catch (_) {
        // Skip thumbnail if offline photo missing
      }
    }
  }

  async function exportReelVideoWebm() {
    if (exportReelVideoWebm._busy) return;
    const off = document.createElement('canvas');
    off.width = 1080;
    off.height = 1920;

    if (typeof off.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showToast('Reel video export needs a modern Chromium/Firefox browser');
      return;
    }

    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    if (!mimeType) {
      showToast('WebM recording is not supported in this browser');
      return;
    }

    exportReelVideoWebm._busy = true;
    const btns = [$('btnExportReel'), $('btnExportReelTop')].filter(Boolean);
    btns.forEach((b) => { b.disabled = true; });
    const progWrap = $('visReelProgress');
    const progText = $('visReelProgressText');
    const progPct = $('visReelProgressPct');
    const progFill = $('visReelProgressFill');
    if (progWrap) progWrap.classList.remove('hidden');

    try {
      const opts = getVisualRenderOpts();
      const curPhoto = $('visPhoto').value;
      const usePaired = !state.visCustomDataUrl &&
        (curPhoto.endsWith('allah-muhammad-night.jpg') || curPhoto.endsWith('allah-muhammad-day.jpg'));
      const daySrc = usePaired ? '/images/allah-muhammad-day.jpg' : opts.selectedSrc;
      const nightSrc = usePaired ? '/images/allah-muhammad-night.jpg' : opts.selectedSrc;
      const [imgDay, imgNight] = await Promise.all([loadImage(daySrc), loadImage(nightSrc)]);

      const ctx = off.getContext('2d');
      const stream = off.captureStream(30);
      const chunks = [];
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5500000 });
      recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

      const donePromise = new Promise((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      });

      const showQr = Boolean($('visQrSticker') && $('visQrSticker').checked);
      const durationMs = 6000;
      const startTime = performance.now();
      recorder.start(200);

      await new Promise((resolve) => {
        const renderFrame = (now) => {
          const elapsed = now - startTime;
          const t = Math.min(1, elapsed / durationMs);
          const pct = Math.round(t * 100);
          if (progText) progText.textContent = `Making your 6-sec Reel video... ${t < 0.38 ? 'Daylight Look' : (t < 0.7 ? 'Warm LED Glow' : 'Finishing Text')}`;
          if (progPct) progPct.textContent = `${pct}%`;
          if (progFill) progFill.style.width = `${pct}%`;

          const cw = 1080;
          const ch = 1920;
          const zoom = 1 + t * 0.065;
          const dw = cw * zoom;
          const dh = ch * zoom;
          const dx = -(dw - cw) / 2;
          const dy = -(dh - ch) / 2;

          ctx.clearRect(0, 0, cw, ch);
          drawCoverImage(ctx, imgDay, dx, dy, dw, dh, `contrast(${opts.contrast}%) brightness(1.04)`);

          // Smooth crossfade to warm 3000K evening glow from t = 0.32 -> 0.68
          const glowT = Math.max(0, Math.min(1, (t - 0.32) / 0.36));
          if (glowT > 0) {
            ctx.save();
            ctx.globalAlpha = glowT;
            drawCoverImage(
              ctx,
              imgNight,
              dx,
              dy,
              dw,
              dh,
              `contrast(${Math.min(145, opts.contrast + 10)}%) brightness(${usePaired ? 1.0 : 0.78}) saturate(126%) sepia(22%)`
            );
            ctx.restore();

            const rad = ctx.createRadialGradient(cw * 0.5, ch * 0.44, 40, cw * 0.5, ch * 0.44, cw * 0.78);
            rad.addColorStop(0, `rgba(255, 192, 92, ${(glowT * 0.34).toFixed(3)})`);
            rad.addColorStop(1, 'rgba(14, 12, 10, 0.16)');
            ctx.fillStyle = rad;
            ctx.fillRect(0, 0, cw, ch);
          }

          // Top & bottom cinema scrims
          const topG = ctx.createLinearGradient(0, 0, 0, 420);
          topG.addColorStop(0, 'rgba(14, 12, 10, 0.76)');
          topG.addColorStop(1, 'rgba(14, 12, 10, 0)');
          ctx.fillStyle = topG;
          ctx.fillRect(0, 0, cw, 420);

          const botG = ctx.createLinearGradient(0, ch * 0.52, 0, ch);
          botG.addColorStop(0, 'rgba(14, 12, 10, 0)');
          botG.addColorStop(0.5, 'rgba(14, 12, 10, 0.78)');
          botG.addColorStop(1, 'rgba(14, 12, 10, 0.96)');
          ctx.fillStyle = botG;
          ctx.fillRect(0, ch * 0.52, cw, ch * 0.48);

          // Top mode pill transitioning Daylight -> 3000K Warm LED
          const kickerAlpha = Math.min(1, t / 0.18);
          ctx.save();
          ctx.globalAlpha = kickerAlpha;
          drawCornerPill(ctx, glowT > 0.5 ? 'WARM LED GLOW · CHENNAI' : 'DAYLIGHT WOOD · CHENNAI', cw / 2, 260, 24, glowT > 0.5, 'center');
          ctx.restore();

          // Clean editorial headline slide-fade-in
          const textT = Math.max(0, Math.min(1, (t - 0.15) / 0.28));
          const slideY = (1 - textT) * 34;
          ctx.save();
          ctx.globalAlpha = textT;
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#FAF6EE';
          ctx.font = '600 94px "Cormorant Garamond", Georgia, serif';
          drawWrappedText(ctx, opts.headline, cw / 2, 1180 + slideY, cw * 0.84, 100, 'center');

          ctx.fillStyle = '#DFB76B';
          ctx.fillRect(cw / 2 - 90, 1410 + slideY, 180, 4);

          drawBrassPricePill(ctx, opts.pricePill, cw / 2, 1452 + slideY, 27, true);

          ctx.fillStyle = 'rgba(250, 246, 238, 0.86)';
          ctx.font = '500 24px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(opts.handle, cw / 2, 1554 + slideY);
          ctx.restore();

          if (showQr) drawStorefrontQrSticker(ctx, cw, ch);

          if (elapsed < durationMs) {
            requestAnimationFrame(renderFrame);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(renderFrame);
      });

      recorder.stop();
      const webmBlob = await donePromise;
      triggerBlobDownload(webmBlob, 'salma-reel-1080x1920.webm');
      showToast('6-sec Reel Video saved!', 'emerald');
    } catch (err) {
      showToast(`Reel export error: ${err.message}`);
    } finally {
      exportReelVideoWebm._busy = false;
      btns.forEach((b) => { b.disabled = false; });
      if (progWrap) setTimeout(() => progWrap.classList.add('hidden'), 1200);
    }
  }

  function selectVisualTemplate(tplId) {
    state.visTemplate = tplId;
    state.visCarouselSlide = 0;
    document.querySelectorAll('#visCarouselStrip .carousel-thumb-btn').forEach((btn) => btn.classList.remove('is-active'));
    if ($('btnVisExitCarousel')) $('btnVisExitCarousel').classList.add('hidden');
    document.querySelectorAll('#visTemplateCards .tpl-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.tpl === tplId);
    });
    if (tplId === 'reel_cover') {
      $('visFormat').value = '1080x1920';
      $('visSafeZone').checked = true;
    } else if ($('visFormat').value === '1080x1920' && tplId === 'whatsapp_proof') {
      $('visFormat').value = '1080x1080';
      $('visSafeZone').checked = false;
    }
    renderVisualCanvas(false);
  }

  async function exportVisualPng() {
    if (state.visCarouselSlide > 0) {
      await inspectCarouselSlide(state.visCarouselSlide);
      const canvas = $('visualCanvas');
      downloadCanvasPng(canvas, `salma-carousel-slide-${state.visCarouselSlide}.png`);
      showToast(`Exported Carousel Slide ${state.visCarouselSlide} PNG`, 'emerald');
      return;
    }
    await renderVisualCanvas(true);
    const canvas = $('visualCanvas');
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `salma-${state.visTemplate}-${$('visFormat').value}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    await renderVisualCanvas(false);
    showToast('Image saved (PNG)!', 'emerald');
  }

  function downloadCanvasPng(canvas, filename) {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function renderCarouselSlide1Cover(ctx, cw, ch, opts) {
    const img = await loadImage(opts.selectedSrc);
    drawCoverImage(ctx, img, 0, 0, cw, ch, opts.baseFilter);

    if (opts.warmth > 0) {
      const halo = ctx.createRadialGradient(cw * 0.5, ch * 0.42, cw * 0.06, cw * 0.5, ch * 0.42, cw * 0.65);
      halo.addColorStop(0, `rgba(255, 192, 92, ${opts.warmth * 0.0028})`);
      halo.addColorStop(1, 'rgba(14, 12, 10, 0.2)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, cw, ch);
    }

    const topScrim = ctx.createLinearGradient(0, 0, 0, 200);
    topScrim.addColorStop(0, 'rgba(14, 12, 10, 0.68)');
    topScrim.addColorStop(1, 'rgba(14, 12, 10, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, cw, 200);

    const scrimH = Math.round(ch * 0.46);
    const scrim = ctx.createLinearGradient(0, ch - scrimH, 0, ch);
    scrim.addColorStop(0, 'rgba(14, 12, 10, 0)');
    scrim.addColorStop(0.45, 'rgba(14, 12, 10, 0.72)');
    scrim.addColorStop(1, 'rgba(14, 12, 10, 0.95)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, ch - scrimH, cw, scrimH);

    const pad = 74;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#E5C686';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('SALMA DESIGNS · CHENNAI', pad, pad);

    drawCornerPill(ctx, '01 / 04 · SWIPE →', cw - pad, pad - 8, 19, true, 'right');

    const titleSize = 78;
    const lineH = 82;
    ctx.fillStyle = '#FAF6EE';
    ctx.font = `600 ${titleSize}px "Cormorant Garamond", Georgia, serif`;
    const ruleY = ch - pad - 102;
    const wrappedCount = measureWrappedLines(ctx, opts.headline, cw - pad * 2).length;
    drawWrappedText(ctx, opts.headline, pad, ruleY - 26 - wrappedCount * lineH, cw - pad * 2, lineH);

    ctx.fillStyle = '#DFB76B';
    ctx.fillRect(pad, ruleY, 180, 3);

    drawBrassPricePill(ctx, opts.pricePill, pad, ruleY + 24, 24, false);

    ctx.fillStyle = 'rgba(250, 246, 238, 0.82)';
    ctx.font = '500 21px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(opts.handle, cw - pad, ruleY + 38);
    ctx.textAlign = 'left';
  }

  async function renderCarouselSlide2DayNight(ctx, cw, ch, opts) {
    const curPhoto = $('visPhoto').value;
    const usePaired =
      !state.visCustomDataUrl &&
      (curPhoto.endsWith('allah-muhammad-night.jpg') || curPhoto.endsWith('allah-muhammad-day.jpg'));
    const daySrc = usePaired ? '/images/allah-muhammad-day.jpg' : opts.selectedSrc;
    const nightSrc = usePaired ? '/images/allah-muhammad-night.jpg' : opts.selectedSrc;
    const [imgDay, imgNight] = await Promise.all([loadImage(daySrc), loadImage(nightSrc)]);

    const midX = Math.round(cw * 0.5);
    const dayFilter = `contrast(${opts.contrast}%) brightness(1.05) saturate(1.02)`;
    const nightFilter = `contrast(${Math.min(145, opts.contrast + 10)}%) brightness(${usePaired ? 1.0 : 0.76}) saturate(${Math.round(115 + opts.warmth * 0.3)}%) sepia(${Math.round(10 + opts.warmth * 0.22)}%)`;

    drawClippedSplitImage(ctx, imgDay, 0, 0, midX, ch, cw, ch, dayFilter);
    drawClippedSplitImage(ctx, imgNight, midX, 0, cw - midX, ch, cw, ch, nightFilter);

    const g = ctx.createRadialGradient(midX + cw * 0.25, ch * 0.44, 40, midX + cw * 0.25, ch * 0.44, cw * 0.48);
    g.addColorStop(0, `rgba(255, 188, 88, ${Math.max(0.12, opts.warmth * 0.0032)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(midX, 0, cw - midX, ch);

    ctx.save();
    ctx.shadowColor = 'rgba(255, 198, 108, 0.8)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#DFB76B';
    ctx.fillRect(midX - 2, 0, 4, ch);
    ctx.restore();

    drawCornerPill(ctx, 'DAYLIGHT', 40, 40, 20, false, 'left');
    drawCornerPill(ctx, 'WARM LED · 02/04', cw - 40, 40, 20, true, 'right');

    const scrimH = Math.round(ch * 0.34);
    const scrim = ctx.createLinearGradient(0, ch - scrimH, 0, ch);
    scrim.addColorStop(0, 'rgba(14, 12, 10, 0)');
    scrim.addColorStop(0.5, 'rgba(14, 12, 10, 0.78)');
    scrim.addColorStop(1, 'rgba(14, 12, 10, 0.96)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, ch - scrimH, cw, scrimH);

    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FAF6EE';
    ctx.font = '600 66px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Daylight Wood. Evening Glow.', cw / 2, ch - 230);
    ctx.textAlign = 'left';

    drawBrassPricePill(ctx, 'Warm Yellow LED · Cordless Optional', cw / 2, ch - 134, 21, true);

    ctx.fillStyle = 'rgba(250, 246, 238, 0.78)';
    ctx.font = '500 19px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${opts.handle}  ·  SWIPE →`, cw - 52, ch - 50);
    ctx.textAlign = 'left';
  }

  async function renderCarouselSlide3Engineering(ctx, cw, ch, opts) {
    const img = await loadImage('/images/backside-engineering-craft.jpg').catch(() => loadImage(opts.selectedSrc));
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(0, 0, cw, ch);

    const pad = 54;
    const headerH = 92;
    ctx.fillStyle = '#171512';
    ctx.fillRect(0, 0, cw, headerH);

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F3D79E';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('BACK-SIDE ENGINEERING & SAFE PACK', pad, headerH / 2);
    drawCornerPill(ctx, '03 / 04 · SWIPE →', cw - pad, headerH / 2 - 20, 18, true, 'right');

    const photoY = headerH + 34;
    const photoW = cw - pad * 2;
    const photoH = 510;
    ctx.save();
    drawRoundedRect(ctx, pad, photoY, photoW, photoH, 20);
    ctx.clip();
    drawCoverImage(ctx, img, pad, photoY, photoW, photoH, opts.baseFilter);
    ctx.restore();

    ctx.strokeStyle = 'rgba(198, 151, 73, 0.65)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, pad, photoY, photoW, photoH, 20);
    ctx.stroke();

    ctx.textBaseline = 'top';
    drawBrassPricePill(ctx, '2 Screws · Cordless Option · Safe Box', cw / 2, photoY + photoH - 28, 22, true);

    const cardsY = photoY + photoH + 46;
    const colGap = 18;
    const colW = (photoW - colGap * 2) / 3;
    const pillars = [
      ['2 SCREWS', 'Flush Keyholes', 'Hangs straight in 2 mins'],
      ['CORDLESS', 'USB-C Battery', 'Zero visible wall wire'],
      ['SAFE BOX', 'Foam Ship Pack', 'Double-wall Chennai box']
    ];
    pillars.forEach(([kicker, title, note], i) => {
      const cx = pad + i * (colW + colGap);
      drawRoundedRect(ctx, cx, cardsY, colW, 186, 16);
      ctx.fillStyle = '#171512';
      ctx.fill();
      ctx.strokeStyle = 'rgba(223, 183, 107, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#E5C073';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText(kicker, cx + 22, cardsY + 24);

      ctx.fillStyle = '#FAF6EE';
      ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(title, cx + 22, cardsY + 60);

      ctx.fillStyle = '#B8B0A4';
      ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
      drawWrappedText(ctx, note, cx + 22, cardsY + 106, colW - 44, 25);
    });

    ctx.fillStyle = '#6A6258';
    ctx.font = '500 19px "JetBrains Mono", monospace';
    ctx.fillText('CNC-Milled 18mm HDHMR · 0.4mm Precision Groove', pad, ch - 44);
    ctx.textAlign = 'right';
    ctx.fillText(opts.handle, cw - pad, ch - 44);
    ctx.textAlign = 'left';
  }

  async function renderCarouselSlide4Order(ctx, cw, ch, opts) {
    const img = await loadImage(opts.selectedSrc);
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(0, 0, cw, ch);

    const pad = 56;
    const headerH = 104;
    ctx.fillStyle = '#171512';
    ctx.fillRect(0, 0, cw, headerH);

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F3D79E';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('WHATSAPP PROOF & 50% UPI ORDER', pad, headerH / 2);
    drawCornerPill(ctx, '04 / 04', cw - pad, headerH / 2 - 20, 18, true, 'right');
    ctx.textBaseline = 'top';

    const topY = headerH + 40;
    const thumbSize = 230;
    ctx.save();
    drawRoundedRect(ctx, pad, topY, thumbSize, thumbSize, 18);
    ctx.clip();
    drawCoverImage(ctx, img, pad, topY, thumbSize, thumbSize, opts.baseFilter);
    ctx.restore();

    const rx = pad + thumbSize + 34;
    const rw = cw - rx - pad;
    ctx.fillStyle = '#966B26';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('ORDER IN 3 EASY STEPS', rx, topY + 6);

    ctx.fillStyle = '#171512';
    ctx.font = '600 50px "Cormorant Garamond", Georgia, serif';
    const headlineH = drawWrappedText(ctx, opts.headline, rx, topY + 42, rw, 54);

    ctx.fillStyle = '#524C44';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.specNote, rx, Math.min(topY + thumbSize - 26, topY + 52 + headlineH), rw);

    const stepsY = topY + thumbSize + 38;
    const steps = [
      ['01', 'WhatsApp Your Wall Photo', 'Free sizing & colorway mockups on your exact wall'],
      ['02', 'Approve Your Live Proof Link', 'Check Arabic calligraphy, size & finish before we start'],
      ['03', 'Pay 50% UPI Advance to Cut', 'CNC cut in Chennai · Ships in 48 hrs · Balance on delivery']
    ];
    steps.forEach(([num, title, desc], i) => {
      const sy = stepsY + i * 116;
      drawRoundedRect(ctx, pad, sy, cw - pad * 2, 100, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = 'rgba(23, 21, 18, 0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();

      drawRoundedRect(ctx, pad + 18, sy + 20, 60, 60, 12);
      ctx.fillStyle = '#171512';
      ctx.fill();
      ctx.fillStyle = '#E5C073';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(num, pad + 48, sy + 51);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      ctx.fillStyle = '#171512';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(title, pad + 98, sy + 20);

      ctx.fillStyle = '#6A6258';
      ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(desc, pad + 98, sy + 56);
    });

    const totalInr = extractInrNumber(opts.pricePill);
    const advInr = Math.ceil(totalInr * 0.5);
    const qy = ch - pad - 168;
    drawRoundedRect(ctx, pad, qy, cw - pad * 2, 168, 18);
    ctx.fillStyle = '#171512';
    ctx.fill();

    ctx.fillStyle = '#A89F92';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText('TOTAL QUOTE', pad + 30, qy + 24);
    ctx.fillText('50% UPI ADVANCE', pad + 340, qy + 24);
    ctx.fillText('UPI ID (LIVE QR)', pad + 625, qy + 24);

    ctx.fillStyle = '#FAF6EE';
    ctx.font = '600 38px "JetBrains Mono", monospace';
    ctx.fillText(`₹${totalInr.toLocaleString('en-IN')}`, pad + 30, qy + 56, 285);
    ctx.fillStyle = '#E5C073';
    ctx.fillText(`₹${advInr.toLocaleString('en-IN')}`, pad + 340, qy + 56, 260);
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText(opts.upiId, pad + 625, qy + 66, cw - pad * 2 - 645);

    ctx.fillStyle = 'rgba(250, 246, 238, 0.78)';
    ctx.font = '500 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`DM ${opts.handle} · WhatsApp +${opts.whatsapp} · Chennai & Malaysia Delivery`, pad + 30, qy + 122, cw - pad * 2 - 60);
  }

  async function exportCarouselPack() {
    if (exportCarouselPack._busy) return;
    exportCarouselPack._busy = true;
    const btns = [$('btnExportCarousel'), $('btnExportCarouselTop')].filter(Boolean);
    btns.forEach((b) => { b.disabled = true; });

    try {
      const off = document.createElement('canvas');
      off.width = 1080;
      off.height = 1080;
      const ctx = off.getContext('2d');

      const warmth = Number($('visWarmth').value) || 35;
      const contrast = Number($('visContrast').value) || 104;
      const opts = {
        selectedSrc: state.visCustomDataUrl || $('visPhoto').value,
        headline: $('visHeadline').value.trim() || 'Warm Light. Sacred Wood.',
        pricePill: $('visPricePill').value.trim() || '₹999 · Made in Chennai',
        handle: $('visHandle').value.trim() || '@salmadesigns.chennai',
        specNote: $('visSpecNote').value.trim() || '12"×12" · Burmese Teak',
        warmth,
        contrast,
        baseFilter: `contrast(${contrast}%) saturate(${Math.round(100 + warmth * 0.25)}%) sepia(${Math.round(warmth * 0.16)}%)`,
        upiId: state.settings.upi_id || 'salmadesigns@okhdfcbank',
        whatsapp: cleanPhone(state.settings.whatsapp_number || state.settings.whatsapp || '919840000000')
      };

      const slides = [
        { name: 'slide-1-cover.png', label: '1/4 Cover', fn: renderCarouselSlide1Cover },
        { name: 'slide-2-day-night.png', label: '2/4 Day / Night Split', fn: renderCarouselSlide2DayNight },
        { name: 'slide-3-engineering.png', label: '3/4 Back-Side Engineering', fn: renderCarouselSlide3Engineering },
        { name: 'slide-4-order.png', label: '4/4 WhatsApp & UPI Order', fn: renderCarouselSlide4Order }
      ];

      for (let i = 0; i < slides.length; i++) {
        const s = slides[i];
        showToast(`Exporting Slide ${s.label}...`);
        ctx.clearRect(0, 0, 1080, 1080);
        await s.fn(ctx, 1080, 1080, opts);
        if ($('visQrSticker') && $('visQrSticker').checked) {
          drawStorefrontQrSticker(ctx, 1080, 1080);
        }
        downloadCanvasPng(off, s.name);
        if (i < slides.length - 1) await waitMs(300);
      }

      showToast('Saved all 4 Carousel slides!', 'emerald');
    } catch (err) {
      showToast(`Carousel export error: ${err.message}`);
    } finally {
      exportCarouselPack._busy = false;
      btns.forEach((b) => { b.disabled = false; });
    }
  }

  async function handleGenerateAiScene(e) {
    e.preventDefault();
    const btn = $('btnGenerateScene');
    const banner = $('aiSceneKeyBanner');
    const promptInput = $('aiScenePrompt');
    const prompt = promptInput.value.trim();
    const photoSel = $('visPhoto');
    const productLabel = photoSel.options[photoSel.selectedIndex]?.text || 'Allah & Muhammad Wall Frame Pair';

    if (banner) banner.classList.add('hidden');
    btn.disabled = true;
    const origText = btn.textContent;
    btn.textContent = 'Generating...';

    try {
      const res = await apiJson('/api/ai/generate-image', {
        method: 'POST',
        body: JSON.stringify({
          prompt,
          product: productLabel,
          finish: $('cncFinish')?.value || 'Burmese Teak'
        })
      });

      if (res.needs_key) {
        if ($('aiSceneKeyMsg') && res.message) $('aiSceneKeyMsg').textContent = res.message;
        if (banner) banner.classList.remove('hidden');
        showToast('Add your optional AI Room Photo Key inside My Website');
        return;
      }

      if (res.ok && res.image_url) {
        state.visCustomDataUrl = res.image_url;
        const fname = res.image_url.split('/').pop() || 'room-photo.png';
        $('visCustomPhotoName').textContent = fname;
        $('visCustomPhotoPill').classList.remove('hidden');
        delete state.visImgCache[res.image_url];
        await renderVisualCanvas(false);
        showToast('New room background loaded onto your post!', 'emerald');
        return;
      }

      showToast(res.message || 'Scene generation failed');
    } catch (err) {
      showToast(`AI scene error: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function jumpToGeminiSettings() {
    switchTab('website');
    const box = $('cmsPaymentsAiBox');
    const keyInput = $('setGeminiKey');
    if (box) {
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.classList.add('is-highlight');
      setTimeout(() => box.classList.remove('is-highlight'), 2400);
    }
    if (keyInput) {
      setTimeout(() => keyInput.focus(), 260);
    }
  }

  async function saveVisualToSocialQueue() {
    const headline = $('visHeadline').value.trim() || 'Warm Light. Sacred Wood.';
    const price = $('visPricePill').value.trim();
    const fmt = $('visFormat').options[$('visFormat').selectedIndex].text;
    const tplLabel = VISUAL_TEMPLATES[state.visTemplate] || 'Visual';
    try {
      const res = await apiJson('/api/social', {
        method: 'POST',
        body: JSON.stringify({
          title: `${headline} (${tplLabel})`,
          platform: fmt.includes('Facebook') ? 'Facebook' : 'Instagram',
          post_type: fmt.includes('9:16') ? 'Reel' : 'Post',
          hook: headline,
          caption: `${headline} (${price}). Warm teak wood, soft dark felt, and gentle warm LED made in Chennai. Send your wall photo on WhatsApp for free size help.`,
          hashtags: '#SalmaDesigns #ChennaiHomes #IslamicWallArt #TeakDecor',
          status: 'Ready'
        })
      });
      const rec = res.post || res;
      rec.day = state.social_posts.length + 1;
      state.social_posts.push(rec);
      renderSocial();
      updateRailCounters();
      showToast('Saved to Daily Post Ideas!', 'emerald');
    } catch (err) {
      showToast(`Save error: ${err.message}`);
    }
  }

  function handleCustomVisPhoto(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.visCustomDataUrl = String(reader.result || '');
      $('visCustomPhotoName').textContent = file.name;
      $('visCustomPhotoPill').classList.remove('hidden');
      showToast(`Photo loaded: ${file.name}`);
      renderVisualCanvas(false);
    };
    reader.readAsDataURL(file);
  }

  /* ------------------------------------------------------------------------
     4. WEBSITE MANAGER (CMS) MODULE
     ------------------------------------------------------------------------ */
  function syncGeminiBadges() {
    const configured = Boolean(state.settings && state.settings.gemini_configured);
    const cmsPill = $('geminiStatusPill');
    if (cmsPill) cmsPill.classList.toggle('hidden', !configured);

    const visBadge = $('aiSceneKeyBadge');
    if (visBadge) {
      visBadge.className = `status-pill ${configured ? 'status-pass' : 'status-neutral'}`;
      visBadge.textContent = configured ? 'Ready ✓' : 'Optional AI Key';
    }

    if (configured && $('aiSceneKeyBanner')) {
      $('aiSceneKeyBanner').classList.add('hidden');
    }
  }

  function hydrateSettingsForm() {
    const s = state.settings || {};
    $('setHeroHeadline').value = s.hero_headline || 'Warm Light. Sacred Wood.';
    $('setHeroSubline').value = s.hero_subline || 'Fluted teak, acoustic felt, and warm LED. Made in Chennai.';
    $('setAnnouncement').value = s.announcement || s.announcement_strip || '';
    $('setWhatsapp').value = s.whatsapp_number || s.whatsapp || '919840000000';
    $('setCurrency').value = s.default_currency || s.currency || 'INR';
    $('setInstagram').value = s.instagram_handle || s.instagram || '@salmadesigns.chennai';
    $('setFacebook').value = s.facebook_page || s.facebook || 'SalmaDesignsChennai';
    if ($('setUpiId')) $('setUpiId').value = s.upi_id || 'salmadesigns@okhdfcbank';
    if ($('setUpiName')) $('setUpiName').value = s.upi_name || 'Salma Designs Chennai';
    if ($('setDuitnowNote')) $('setDuitnowNote').value = s.duitnow_note || 'Maybank / DuitNow QR available on WhatsApp';
    if ($('setGeminiKey')) $('setGeminiKey').value = '';
    if ($('setStudioPin')) $('setStudioPin').value = '';
    if (typeof s.festive_rush !== 'undefined') {
      state.festiveRush = s.festive_rush === true || s.festive_rush === '1' || s.festive_rush === 'true';
    }
    syncGeminiBadges();
    updatePinUiStatus();
    updateDemoSetupBanner();
  }

  async function saveSettings(e) {
    e.preventDefault();
    const payload = {
      hero_headline: $('setHeroHeadline').value.trim(),
      hero_subline: $('setHeroSubline').value.trim(),
      announcement: $('setAnnouncement').value.trim(),
      whatsapp_number: $('setWhatsapp').value.trim(),
      default_currency: $('setCurrency').value,
      instagram_handle: $('setInstagram').value.trim(),
      facebook_page: $('setFacebook').value.trim(),
      upi_id: $('setUpiId') ? $('setUpiId').value.trim() : '',
      upi_name: $('setUpiName') ? $('setUpiName').value.trim() : '',
      duitnow_note: $('setDuitnowNote') ? $('setDuitnowNote').value.trim() : ''
    };
    const newGeminiKey = $('setGeminiKey') ? $('setGeminiKey').value.trim() : '';
    if (newGeminiKey) {
      payload.gemini_api_key = newGeminiKey;
    }
    const newStudioPin = $('setStudioPin') ? $('setStudioPin').value.trim() : '';
    if (newStudioPin) {
      if (!/^\d{4,6}$/.test(newStudioPin)) {
        showToast('Studio PIN must be 4 to 6 digits');
        return;
      }
      payload.studio_pin = newStudioPin;
    }
    try {
      const updated = await apiJson('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      state.settings = { ...state.settings, ...payload, ...(updated.settings || updated || {}) };
      if (newStudioPin) state.settings.studio_pin = newStudioPin;
      if ($('setGeminiKey')) $('setGeminiKey').value = '';
      if ($('setStudioPin')) $('setStudioPin').value = '';
      syncGeminiBadges();
      updatePinUiStatus();
      updateDemoSetupBanner();
      renderShopShareCard();
      showToast(newStudioPin ? 'Website settings & Studio PIN updated!' : 'Your website is updated live!', 'emerald');
    } catch (err) {
      showToast(`Save failed: ${err.message}`);
    }
  }

  async function saveSecuritySettings(e) {
    e.preventDefault();
    const payload = {};
    const newGeminiKey = $('setGeminiKey') ? $('setGeminiKey').value.trim() : '';
    const newStudioPin = $('setStudioPin') ? $('setStudioPin').value.trim() : '';
    if (!newGeminiKey && !newStudioPin) {
      showToast('Type a new 4-digit PIN or AI key first');
      return;
    }
    if (newGeminiKey) payload.gemini_api_key = newGeminiKey;
    if (newStudioPin) {
      if (!/^\d{4,6}$/.test(newStudioPin)) {
        showToast('Studio PIN must be 4 to 6 numbers');
        return;
      }
      payload.studio_pin = newStudioPin;
    }
    try {
      const updated = await apiJson('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      state.settings = { ...state.settings, ...payload, ...(updated.settings || updated || {}) };
      if (newStudioPin) state.settings.studio_pin = newStudioPin;
      if ($('setGeminiKey')) $('setGeminiKey').value = '';
      if ($('setStudioPin')) $('setStudioPin').value = '';
      syncGeminiBadges();
      updatePinUiStatus();
      showToast(newStudioPin ? 'New Studio PIN saved!' : 'AI Room Photo Key saved!', 'emerald');
    } catch (err) {
      showToast(`Save failed: ${err.message}`);
    }
  }

  function normalizeStudioCategory(raw) {
    const v = String(raw || '').trim().toLowerCase();
    if (v.includes('makkah') || v.includes('mecca') || v.includes('madinah') || v.includes('medina') || v.includes('kaaba')) {
      return 'Makkah & Madinah';
    }
    if (v.includes('pair') || v.includes('allah')) return 'Pairs';
    if (v.includes('door') || v.includes('plaque') || v.includes('nameplate') || v.includes('entrance')) {
      return 'Main Door';
    }
    if (v.includes('gift') || v.includes('stand') || v.includes('nikah') || v.includes('eid')) return 'Gifts';
    return 'Frames';
  }

  function compressImageFileToDataUrl(file, maxDim = 900, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read photo file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File is not a valid photo'));
        img.onload = () => {
          let w = img.naturalWidth || img.width || 900;
          let h = img.naturalHeight || img.height || 900;
          const longest = Math.max(w, h);
          if (longest > maxDim) {
            const scale = maxDim / longest;
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve({ dataUrl, width: w, height: h, kb: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)) });
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleProdPhotoUpload(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      showToast('Please pick a JPG, PNG, or WebP photo');
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file, 900, 0.82);
      state.prodCustomDataUrl = compressed.dataUrl;
      if ($('prodImagePreview')) $('prodImagePreview').src = compressed.dataUrl;
      if ($('prodPhotoFileName')) {
        $('prodPhotoFileName').textContent = `${file.name} (${compressed.width}×${compressed.height} · ${compressed.kb} KB)`;
      }
      if ($('prodPhotoFilePill')) $('prodPhotoFilePill').classList.remove('hidden');
      showToast(`Phone photo ready (${compressed.kb} KB). Tap Save Frame!`, 'emerald');
    } catch (err) {
      showToast(`Photo upload failed: ${err.message}`);
    }
  }

  async function reloadStudioData() {
    const [bootRes, analyticsRes, radarRes] = await Promise.allSettled([
      apiJson('/api/bootstrap'),
      apiJson('/api/analytics'),
      fetch('/api/radar').then((r) => (r.ok ? r.json() : null)).catch(() => null)
    ]);
    if (bootRes.status === 'fulfilled') {
      const data = bootRes.value || {};
      state.settings = data.settings || {};
      state.products = data.products || [];
      state.orders = data.orders || [];
      state.inventory = data.inventory || [];
      state.remnants = data.remnants || [];
      state.social_posts = data.social_posts || [];
      if (state.settings.instagram_handle && $('visHandle')) $('visHandle').value = state.settings.instagram_handle;
    }
    if (analyticsRes.status === 'fulfilled') state.analytics = analyticsRes.value;
    if (radarRes.status === 'fulfilled' && radarRes.value) {
      state.radar = radarRes.value;
      if (typeof radarRes.value.festive_rush === 'boolean') {
        state.festiveRush = radarRes.value.festive_rush;
      }
    }
    hydrateSettingsForm();
    populateOrderProductSelect();
    renderOverview();
    renderCmsProducts();
    renderKanban();
    renderInventory();
    renderRemnants();
    renderSocial();
    renderRadar();
    renderBulkQuoter();
    updateRailCounters();
    updatePinUiStatus();
    updateDemoSetupBanner();
  }

  function handleBackupRestoreFile(file) {
    if (!file) return;
    const inputEl = $('backupRestoreInput');
    const reader = new FileReader();
    reader.onerror = () => {
      if (inputEl) inputEl.value = '';
      showToast('Could not read that backup file');
    };
    reader.onload = async () => {
      let parsed = null;
      try {
        parsed = JSON.parse(String(reader.result || ''));
      } catch (_) {
        if (inputEl) inputEl.value = '';
        showToast('Invalid .json backup file');
        return;
      }
      const validKeys = ['settings', 'products', 'orders', 'inventory', 'remnants', 'social_posts'];
      if (!parsed || typeof parsed !== 'object' || !validKeys.some((k) => parsed[k] !== undefined)) {
        if (inputEl) inputEl.value = '';
        showToast('This file is not a Salma Studio backup snapshot');
        return;
      }
      const prodCount = Array.isArray(parsed.products) ? parsed.products.length : 0;
      const ordCount = Array.isArray(parsed.orders) ? parsed.orders.length : 0;
      const ok = confirm(
        `Restore backup from "${file.name}"?\n\nFound ${prodCount} frames and ${ordCount} orders. Current studio data will be replaced.`
      );
      if (!ok) {
        if (inputEl) inputEl.value = '';
        return;
      }
      try {
        await apiJson('/api/backup/restore', {
          method: 'POST',
          body: JSON.stringify(parsed)
        });
        await reloadStudioData();
        showToast('Backup restored! All frames, orders & settings loaded.', 'emerald');
      } catch (err) {
        showToast(`Restore failed: ${err.message}`);
      } finally {
        if (inputEl) inputEl.value = '';
      }
    };
    reader.readAsText(file);
  }

  function renderCmsProducts() {
    const list = $('cmsProductsList');
    $('cmsProductCount').textContent = String(state.products.length);
    if ($('cmsProductsHeading') && state.products.length) {
      $('cmsProductsHeading').textContent = `2. Your ${state.products.length} Frames & Prices`;
    }

    if (!state.products.length) {
      list.innerHTML = '<div class="kanban-empty">No frames added yet. Tap + Add New Frame above.</div>';
      return;
    }

    list.innerHTML = state.products.map((p) => {
      const isActive = Boolean(p.active !== 0 && p.active !== false && p.is_active !== false);
      const inr = Number(p.price_inr ?? p.inr_price ?? 0);
      const ledInr = Number(p.price_led_inr ?? (inr + 300));
      const myr = Number(p.price_myr ?? p.myr_price ?? Math.round(inr / 10));
      const ledMyr = Number(p.price_led_myr ?? Math.round(ledInr / 10));
      const thumb = p.image || p.image_url || '/images/allah-muhammad-night.jpg';
      const displayCat = normalizeStudioCategory(p.category || 'Frames');
      const classicLabel = state.currency === 'MYR' ? `RM ${Math.round(myr)}` : `₹${Math.round(inr).toLocaleString('en-IN')}`;
      const ledLabel = state.currency === 'MYR' ? `RM ${Math.round(ledMyr)}` : `₹${Math.round(ledInr).toLocaleString('en-IN')}`;

      return `
        <article class="cms-product-card">
          <img class="cms-prod-thumb" src="${escapeAttr(thumb)}" alt="${escapeAttr(p.title || p.name)}" loading="lazy">
          <div>
            <div class="cms-prod-title">
              <span>${escapeHtml(p.title || p.name)}</span>
              ${p.badge ? `<span class="status-pill status-brass">${escapeHtml(p.badge)}</span>` : ''}
            </div>
            <div class="cms-prod-meta">
              ${escapeHtml(displayCat)} · <span class="mono">${escapeHtml(p.size || p.size_label || '')}</span>
            </div>
            <div class="cms-price-tag">
              <span class="cms-price-chip">${classicLabel} (Classic)</span>
              <span class="cms-price-chip cms-price-chip-led">${ledLabel} (LED)</span>
            </div>
          </div>
          <div class="cms-prod-controls">
            <label class="cms-active-wrap" title="Show or hide this frame on your website">
              <span>Show on Site</span>
              <span class="toggle-switch toggle-sm">
                <input type="checkbox" data-prod-toggle="${escapeAttr(p.id)}" ${isActive ? 'checked' : ''}>
                <span class="toggle-track"><span class="toggle-thumb"></span></span>
              </span>
            </label>
            <button type="button" class="btn btn-outline btn-xs" data-prod-edit="${escapeAttr(p.id)}">Edit</button>
            <button type="button" class="btn btn-danger-ghost btn-xs" data-prod-del="${escapeAttr(p.id)}">Remove</button>
          </div>
        </article>
      `;
    }).join('');

    list.querySelectorAll('[data-prod-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prod = state.products.find((x) => String(x.id) === btn.dataset.prodEdit);
        if (prod) openProductModal(prod);
      });
    });

    list.querySelectorAll('[data-prod-toggle]').forEach((input) => {
      input.addEventListener('change', async () => {
        const prod = state.products.find((x) => String(x.id) === input.dataset.prodToggle);
        if (!prod) return;
        const nextActive = input.checked;
        try {
          await apiJson(`/api/products/${encodeURIComponent(prod.id)}`, {
            method: 'PUT',
            body: JSON.stringify({ ...prod, active: nextActive })
          });
          prod.active = nextActive ? 1 : 0;
          prod.is_active = nextActive;
          renderCmsProducts();
          showToast(nextActive ? 'Shown on your website' : 'Hidden from your website');
        } catch (err) {
          input.checked = !nextActive;
          showToast(`Update failed: ${err.message}`);
        }
      });
    });

    list.querySelectorAll('[data-prod-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.prodDel;
        if (!confirm('Remove this frame from your live website?')) return;
        try {
          await apiJson(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
          state.products = state.products.filter((x) => String(x.id) !== id);
          renderCmsProducts();
          populateOrderProductSelect();
          showToast('Frame removed from website');
        } catch (err) {
          showToast(`Remove failed: ${err.message}`);
        }
      });
    });
  }

  function openProductModal(prod = null) {
    $('productModalTitle').textContent = prod ? 'Edit Frame' : 'Add New Frame';
    $('prodId').value = prod ? prod.id : '';
    $('prodTitle').value = prod ? (prod.title || prod.name || '') : '';
    $('prodCategory').value = prod ? normalizeStudioCategory(prod.category || 'Frames') : 'Frames';
    $('prodSize').value = prod ? (prod.size || prod.size_label || '') : '10"×10"';
    const baseInr = prod ? Number(prod.price_inr ?? 999) : 999;
    const ledInr = prod ? Number(prod.price_led_inr ?? (baseInr + 300)) : 1299;
    const baseMyr = prod ? Number(prod.price_myr ?? Math.round(baseInr / 10)) : 99;
    const ledMyr = prod ? Number(prod.price_led_myr ?? Math.round(ledInr / 10)) : 129;
    $('prodInr').value = baseInr;
    if ($('prodLedInr')) $('prodLedInr').value = ledInr;
    $('prodMyr').value = baseMyr;
    if ($('prodLedMyr')) $('prodLedMyr').value = ledMyr;

    const imgSelect = $('prodImage');
    const rawImg = prod ? (prod.image || prod.image_url || '/images/allah-muhammad-night.jpg') : '/images/allah-muhammad-night.jpg';
    const isCustomData = String(rawImg).startsWith('data:image/');
    if ($('prodPhotoUpload')) $('prodPhotoUpload').value = '';

    if (isCustomData) {
      state.prodCustomDataUrl = rawImg;
      $('prodImagePreview').src = rawImg;
      if ($('prodPhotoFileName')) $('prodPhotoFileName').textContent = 'Custom uploaded photo';
      if ($('prodPhotoFilePill')) $('prodPhotoFilePill').classList.remove('hidden');
    } else {
      state.prodCustomDataUrl = '';
      if ($('prodPhotoFilePill')) $('prodPhotoFilePill').classList.add('hidden');
      const cleanImg = String(rawImg).split('?')[0];
      const hasOpt = Array.from(imgSelect.options).some((o) => o.value === cleanImg);
      imgSelect.value = hasOpt ? cleanImg : '/images/allah-muhammad-night.jpg';
      $('prodImagePreview').src = imgSelect.value;
    }

    $('prodBadge').value = prod ? (prod.badge || '') : '';
    $('prodActive').checked = prod ? Boolean(prod.active !== 0 && prod.active !== false) : true;
    $('productModal').classList.add('open');
  }

  async function submitProductForm(e) {
    e.preventDefault();
    const id = $('prodId').value.trim();
    const priceInr = Number($('prodInr').value) || 0;
    const priceLedInr = Number($('prodLedInr')?.value) || (priceInr + 300);
    const priceMyr = Number($('prodMyr').value) || Math.round(priceInr / 10);
    const priceLedMyr = Number($('prodLedMyr')?.value) || Math.round(priceLedInr / 10);
    const finalImage = state.prodCustomDataUrl || $('prodImage').value;
    const payload = {
      title: $('prodTitle').value.trim(),
      category: normalizeStudioCategory($('prodCategory').value),
      size: $('prodSize').value.trim(),
      price_inr: priceInr,
      price_led_inr: priceLedInr,
      price_myr: priceMyr,
      price_led_myr: priceLedMyr,
      image: finalImage,
      image_url: finalImage,
      badge: $('prodBadge').value.trim(),
      active: $('prodActive').checked
    };

    try {
      if (id) {
        const res = await apiJson(`/api/products/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        const updated = res.product || res;
        const idx = state.products.findIndex((p) => String(p.id) === id);
        if (idx >= 0) state.products[idx] = { ...state.products[idx], ...payload, ...updated };
      } else {
        const res = await apiJson('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        state.products.push(res.product || res);
      }
      state.prodCustomDataUrl = '';
      $('productModal').classList.remove('open');
      renderCmsProducts();
      populateOrderProductSelect();
      showToast('Frame saved to your website!', 'emerald');
    } catch (err) {
      showToast(`Could not save frame: ${err.message}`);
    }
  }

  /* ------------------------------------------------------------------------
     5. ORDERS KANBAN, MATERIAL STOCK & REMNANT RACK
     ------------------------------------------------------------------------ */
  function buildOrderWhatsApp(order) {
    const stage = order.stage || order.status || 'Inquiry';
    const cust = order.customer || order.customer_name || 'Customer';
    const prod = order.product_title || order.product || 'Wall Piece';
    const totalInr = Number(order.total_inr ?? order.price_inr ?? 0);
    const adv = Math.ceil(totalInr * 0.5);
    const proofUrl = buildOrderProofUrl(order);
    let body = '';

    if (stage === 'Inquiry' || stage === 'Proof Sent') {
      body = `Assalamu Alaikum ${cust}! Your layout proof for ${prod} (${order.size || 'Standard'}, ${order.finish || 'Burmese Teak'}) is ready. Review your dimensions, Arabic spelling & 50% UPI QR approval (₹${adv.toLocaleString('en-IN')}) here: ${proofUrl} — Once confirmed, we start CNC cutting!`;
    } else if (stage === 'Advance Paid' || stage === 'Cutting') {
      body = `Assalamu Alaikum ${cust}! JazakAllah Khair for the advance. Your order ${order.id} (${prod}) is now scheduled on our Chennai CNC router.`;
    } else if (stage === 'LED & Glue') {
      body = `Assalamu Alaikum ${cust}! Your frame for order ${order.id} is freshly cut. We are setting the mirror gold letters and testing your warm LED glow now.`;
    } else {
      body = `Assalamu Alaikum ${cust}! Your Salma Designs order ${order.id} (${prod}) is packed and out for delivery to ${order.area || 'Chennai'}. Balance due on delivery: ₹${(totalInr - adv).toLocaleString('en-IN')}.`;
    }

    const targetPhone = cleanPhone(order.phone || state.settings.whatsapp_number || '919840000000');
    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(body)}`;
  }

  /* --- Volumetric Box & Carrier Calculation + Modals --- */
  function computeOrderShipping(order) {
    const tid = inferOrderTemplateId(order);
    const dims = parseOrderDims(order, tid);
    const isPair = ['allah_muhammad_pair', 'allah_muhammad_arch', 'allah_muhammad_round', 'makkah_madinah_pair'].includes(tid);
    const qty = Math.max(1, Number(order.qty || 1));
    const panels = qty * (isPair ? 2 : 1);

    const boxL = Math.round((dims.w + 80) / 10);
    const boxW = Math.round((dims.h + 80) / 10);
    const boxH = Math.max(8, Math.round((panels * 32 + 55) / 10));
    const volKg = Number(((boxL * boxW * boxH) / 5000).toFixed(1));
    const deadKg = Number((panels * 0.85 + 0.45).toFixed(1));
    const computedKg = Math.max(volKg, deadKg);

    const area = String(order.area || order.city || 'Chennai').toLowerCase();
    const isMalaysia = area.includes('malaysia') || area.includes('kl') || area.includes('kuala') || area.includes('penang') || area.includes('selangor') || area.includes('johor');
    const isChennai = area.includes('chennai') || area.includes('anna nagar') || area.includes('omr') || area.includes('adyar') || area.includes('velachery') || area.includes('tnagar') || area.includes('t nagar') || area.includes('mylapore') || area.includes('besant') || area.includes('porur') || area.includes('nungambakkam') || area.includes('guindy');
    const defaultCarrier = isMalaysia ? 'DHL / Aramex MY' : (isChennai ? 'Porter 2W' : 'Shiprocket');

    const srv = order.shipping || {};
    const carrier = order.carrier || srv.carrier || defaultCarrier;
    const tracking = order.tracking_id || srv.tracking_id || '';
    const weightKg = Number(order.weight_kg ?? order.volumetric_kg ?? srv.chargeable_kg ?? srv.volumetric_kg ?? computedKg);
    const boxLabel = srv.box_cm || `${boxL}×${boxW}×${boxH} cm`;

    return { carrier, tracking, weightKg: Number(weightKg.toFixed(1)), boxLabel };
  }

  function openCarrierModal(order) {
    if (!order) return;
    const ship = computeOrderShipping(order);
    $('carrierOrderId').value = order.id;
    $('carrierBoxSummary').innerHTML = `<strong class="mono">${escapeHtml(order.id)} · ${escapeHtml(order.customer || 'Buyer')}</strong><p>Safe Foam Box: <span class="mono">${escapeHtml(ship.boxLabel)}</span> · Est. ${ship.weightKg} kg (${escapeHtml(order.area || 'Chennai')})</p>`;
    selectBestOption($('carrierName'), ship.carrier);
    $('carrierTrackingId').value = ship.tracking || '';
    $('carrierWeightKg').value = String(ship.weightKg);
    $('carrierModal').classList.add('open');
  }

  async function submitCarrierForm(e) {
    e.preventDefault();
    const oid = $('carrierOrderId').value;
    const order = state.orders.find((o) => String(o.id) === String(oid));
    if (!order) return;
    const patch = {
      carrier: $('carrierName').value,
      tracking_id: $('carrierTrackingId').value.trim(),
      weight_kg: Number($('carrierWeightKg').value) || 2.0
    };
    await updateOrder(order, patch, { bypassGates: true });
    $('carrierModal').classList.remove('open');
  }

  function copyCarrierTrackingWhatsApp() {
    const oid = $('carrierOrderId').value;
    const order = state.orders.find((o) => String(o.id) === String(oid));
    if (!order) return;
    const cust = order.customer || order.customer_name || 'Customer';
    const carrier = $('carrierName').value;
    const trk = $('carrierTrackingId').value.trim();
    const msg = `Assalamu Alaikum ${cust}! Your Salma Designs order ${order.id} (${order.product_title || order.product || 'Wall Frame'}) is scheduled via ${carrier}${trk ? ` (Tracking ID: ${trk})` : ''}. Safe double-wall foam box packed in Chennai!`;
    copyToClipboard(msg, 'Tracking WhatsApp message copied!');
  }

  function openProofGateModal(order, patch) {
    state.pendingProofGate = { order, patch };
    const cust = order.customer || order.customer_name || 'Customer';
    const prod = order.product_title || order.product || 'Frame';
    if ($('proofGateTitle')) $('proofGateTitle').textContent = "Wait — customer hasn't approved spelling yet!";
    $('proofGateOrderId').textContent = `${order.id} · ${cust}`;
    $('proofGateBody').textContent = `Wait — ${cust} hasn't approved the Arabic spelling & size for ${prod} yet! Send their Proof Link on WhatsApp before cutting wood?`;
    const waLink = $('btnProofGateWa');
    if (waLink) waLink.href = buildOrderWhatsApp(order);
    $('proofGateModal').classList.add('open');
  }

  function buildReviewRequestWhatsApp(order) {
    const cust = order.customer || order.customer_name || 'Customer';
    const prod = order.product_title || order.product || 'wall frame';
    const waPretty = formatDisplayWhatsapp(state.settings.whatsapp_number || state.settings.whatsapp || '919840000000');
    const body = `Assalamu Alaikum ${cust}! Hope your family loves the ${prod} (${order.id})! Share a quick photo or 10-sec evening LED video on WhatsApp (${waPretty}) and enjoy ₹250 OFF your next frame or Nikah gift.`;
    const targetPhone = cleanPhone(order.phone || state.settings.whatsapp_number || '919840000000');
    return `https://wa.me/${targetPhone}?text=${encodeURIComponent(body)}`;
  }

  function getStagePrimaryAction(stage) {
    switch (stage) {
      case 'Inquiry':
        return { label: 'Send Proof (WA)', cls: 'btn-whatsapp', action: 'send_proof' };
      case 'Proof Sent':
        return { label: 'Mark 50% Paid', cls: 'btn-brass', action: 'mark_advance' };
      case 'Advance Paid':
        return { label: 'Open Cut File', cls: 'btn-load-cnc', action: 'open_cnc' };
      case 'Cutting':
        return { label: 'Ready to Pack →', cls: 'btn-obsidian', action: 'ready_pack' };
      case 'LED & Glue':
        return { label: 'Pack & Send →', cls: 'btn-brass', action: 'slip_and_send' };
      case 'Dispatched':
      default:
        return { label: 'Ask for Review', cls: 'btn-whatsapp', action: 'review_wa' };
    }
  }

  function openBalanceGateModal(order, patch, balanceDue) {
    state.pendingBalanceGate = { order, patch, balanceDue };
    const cust = order.customer || order.customer_name || 'Customer';
    $('balGateOrderInfo').textContent = `${order.id} · ${cust}`;
    const isMyrOrder = String(order.currency || 'INR').toUpperCase() === 'MYR';
    const balDisplay = isMyrOrder
      ? `RM ${Math.round(balanceDue).toLocaleString('en-MY')}`
      : formatMoney(balanceDue, Math.round(balanceDue / 10));
    $('balGateAmount').textContent = balDisplay;
    if ($('balanceGateTitle')) {
      $('balanceGateTitle').textContent = `Wait — ${balDisplay} balance is still unpaid!`;
    }
    if ($('btnBalGateOpenSlip')) {
      $('btnBalGateOpenSlip').href = `/slip?id=${encodeURIComponent(order.id)}`;
    }
    $('balGateOverrideReason').value = 'Cash on Delivery (Porter)';
    $('balanceGateModal').classList.add('open');
  }

  function closeAllCardMoreMenus(exceptEl = null) {
    document.querySelectorAll('.card-more-menu[open]').forEach((menu) => {
      if (menu !== exceptEl) {
        menu.removeAttribute('open');
        menu.classList.remove('is-open-up');
      }
    });
  }

  function renderKanban() {
    const board = $('kanbanBoard');
    const isMobileView = window.innerWidth < 768;
    if (!state.kanbanStageFilter) {
      state.kanbanStageFilter = 'active';
    }
    const filterEl = $('kanbanStageFilter');
    const activeTotal = state.orders.filter((o) => (o.stage || o.status || 'Inquiry') !== 'Dispatched').length;
    if (filterEl) {
      const pills = [
        { key: 'all', label: 'All Stages', count: state.orders.length },
        { key: 'active', label: 'Active Orders', count: activeTotal },
        ...STAGES.map((st) => ({
          key: st,
          label: STAGE_LABELS[st] || st,
          count: state.orders.filter((o) => (o.stage || o.status || 'Inquiry') === st).length
        }))
      ];
      filterEl.innerHTML = pills.map((p) => `
        <button type="button" class="stage-filter-pill${state.kanbanStageFilter === p.key ? ' is-active' : ''}" data-sf="${escapeAttr(p.key)}">
          <span>${escapeHtml(p.label)}</span>
          <span class="sf-cnt">${p.count}</span>
        </button>
      `).join('');
      filterEl.querySelectorAll('[data-sf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.kanbanStageFilter = btn.dataset.sf;
          renderKanban();
        });
      });
    }

    const stagesToShow = STAGES.filter((stage) => {
      if (state.kanbanStageFilter === 'all') return true;
      if (state.kanbanStageFilter === 'active') {
        const count = state.orders.filter((o) => (o.stage || o.status || 'Inquiry') === stage).length;
        return stage !== 'Dispatched' && count > 0;
      }
      return state.kanbanStageFilter === stage;
    });

    const finalStages = stagesToShow.length ? stagesToShow : STAGES;
    board.classList.toggle('is-filtered-mobile', isMobileView);
    board.classList.toggle('is-single-col', !isMobileView && finalStages.length === 1);
    board.classList.toggle('is-all-cols', !isMobileView && finalStages.length >= 5);

    board.innerHTML = finalStages.map((stage) => {
      const stageIdx = STAGES.indexOf(stage);
      const items = state.orders.filter((o) => (o.stage || o.status || 'Inquiry') === stage);
      const colInr = items.reduce((s, o) => s + Number(o.total_inr ?? o.price_inr ?? 0), 0);
      const colMyr = items.reduce((s, o) => s + Number(o.total_myr ?? Math.round((Number(o.total_inr ?? 0)) / 10)), 0);
      const allMyrCol = items.length > 0 && items.every((o) => String(o.currency || '').toUpperCase() === 'MYR');
      const colTotalDisplay = allMyrCol
        ? `RM ${Math.round(items.reduce((s, o) => s + Number(o.total_amount ?? o.total_myr ?? 0), 0)).toLocaleString('en-MY')}`
        : formatMoney(colInr, colMyr);
      const colLabel = STAGE_LABELS[stage] || stage;
      const primarySpec = getStagePrimaryAction(stage);

      const cardsHtml = items.map((o) => {
        const cust = o.customer || o.customer_name || 'Customer';
        const area = o.area || o.city || 'Chennai';
        const prod = o.product_title || o.product || 'Custom Frame';
        const inr = Number(o.total_inr ?? o.price_inr ?? 0);
        const myr = o.total_myr ?? Math.round(inr / 10);
        const isMyrOrder = String(o.currency || '').toUpperCase() === 'MYR';
        const displayPrice = isMyrOrder
          ? `RM ${Math.round(Number(o.total_amount ?? myr)).toLocaleString('en-MY')}`
          : formatMoney(inr, myr);
        const advPaid = Number(o.advance_paid || 0) > 0 || o.advance_paid === true;
        const balPaid = Number(o.balance_paid || 0) > 0 || o.balance_paid === true;
        const proofOk = Boolean(o.proof_approved);
        const thumb = getOrderThumbnail(o);
        const ship = computeOrderShipping(o);
        const payPillText = balPaid ? 'Paid Full' : (advPaid ? '50% Paid' : '50% Due');
        const payPillCls = balPaid || advPaid ? 'status-pass' : 'status-warn';

        return `
          <article class="kanban-card" data-order-card="${escapeAttr(o.id)}">
            <div class="kanban-card-top">
              <img class="kanban-thumb" src="${escapeAttr(thumb)}" alt="${escapeAttr(prod)}" loading="lazy">
              <div class="kanban-head-meta">
                <div class="kanban-top-info">
                  <span class="order-id-pill">${escapeHtml(o.id)}</span>
                  <span class="status-pill ${payPillCls}">${payPillText}</span>
                </div>
                <div class="kanban-customer">${escapeHtml(cust)} <span class="kanban-area">· ${escapeHtml(area)}</span></div>
              </div>
            </div>

            <div class="kanban-prod-line">
              <div class="kanban-prod-copy">
                <div class="kanban-prod-title">${escapeHtml(prod)}</div>
                <div class="kanban-meta">${escapeHtml(o.finish || 'Teak Wood')}${o.size ? ` · <span class="mono">${escapeHtml(o.size)}</span>` : ''}</div>
              </div>
              <div class="kanban-price mono">${displayPrice}</div>
            </div>

            <div class="check-pills-row">
              <button type="button" class="check-pill ${proofOk ? 'is-checked' : ''}" data-ord-proof="${escapeAttr(o.id)}" aria-pressed="${proofOk}">
                <span>${proofOk ? '✓' : '○'}</span>
                <span>Spelling OK</span>
              </button>
              <button type="button" class="check-pill ${advPaid ? 'is-checked' : ''}" data-ord-adv="${escapeAttr(o.id)}" aria-pressed="${advPaid}">
                <span>${advPaid ? '✓' : '○'}</span>
                <span>50% Advance</span>
              </button>
            </div>

            <div class="kanban-next-row">
              <button type="button" class="btn ${primarySpec.cls} btn-xs btn-stage-primary" data-stage-primary="${escapeAttr(o.id)}" data-primary-action="${primarySpec.action}">
                ${escapeHtml(primarySpec.label)}
              </button>

              <details class="card-more-menu" data-more-order="${escapeAttr(o.id)}">
                <summary class="card-more-btn" aria-label="More actions for ${escapeAttr(o.id)}">More &#9662;</summary>
                <div class="card-more-dropdown" role="menu">
                  <a href="${escapeAttr(buildOrderWhatsApp(o))}" target="_blank" rel="noopener" class="card-more-item" role="menuitem">WhatsApp Customer</a>
                  <button type="button" class="card-more-item" data-copy-proof="${escapeAttr(o.id)}" role="menuitem">Copy Proof Link</button>
                  <a href="/proof?id=${encodeURIComponent(o.id)}" target="_blank" rel="noopener" class="card-more-item" role="menuitem">Open Proof &#8599;</a>
                  <div class="card-more-sep"></div>
                  <a href="/ticket?id=${encodeURIComponent(o.id)}" target="_blank" rel="noopener" class="card-more-item" role="menuitem">Job Sheet</a>
                  <a href="/slip?id=${encodeURIComponent(o.id)}" target="_blank" rel="noopener" class="card-more-item" role="menuitem">Packing &amp; Gift Slip</a>
                  <button type="button" class="card-more-item" data-load-cnc="${escapeAttr(o.id)}" role="menuitem">Open Cut File</button>
                  <button type="button" class="card-more-item" data-ord-carrier="${escapeAttr(o.id)}" role="menuitem">
                    <span>Carrier / Tracking</span>
                    <span class="card-more-sub mono">${escapeHtml(ship.carrier)}</span>
                  </button>
                  ${stageIdx > 0 || stageIdx < STAGES.length - 1 ? '<div class="card-more-sep"></div>' : ''}
                  ${stageIdx > 0 ? `<button type="button" class="card-more-item" data-ord-move="${escapeAttr(o.id)}" data-dir="-1" role="menuitem">&larr; Move Back</button>` : ''}
                  ${stageIdx < STAGES.length - 1 ? `<button type="button" class="card-more-item" data-ord-move="${escapeAttr(o.id)}" data-dir="1" role="menuitem">Move Next &rarr;</button>` : ''}
                </div>
              </details>
            </div>

            ${stage === 'Inquiry' ? `
              <div class="kanban-inline-confirm hidden" data-proof-prompt="${escapeAttr(o.id)}" role="status">
                <span>Sent on WhatsApp?</span>
                <div class="kanban-inline-confirm-btns">
                  <button type="button" class="btn btn-brass btn-xs" data-confirm-proof-sent="${escapeAttr(o.id)}">Move to Proof Sent &rarr;</button>
                  <button type="button" class="pill-clear-btn" data-dismiss-proof-sent="${escapeAttr(o.id)}" aria-label="Dismiss">&times;</button>
                </div>
              </div>
            ` : ''}
          </article>
        `;
      }).join('');

      return `
        <div class="kanban-col">
          <div class="kanban-col-head">
            <div class="kanban-stage-left">
              <span class="stage-dot" style="background:${STAGE_COLORS[stage] || '#8C857B'};"></span>
              <span>${escapeHtml(colLabel)}</span>
              <span class="count-chip mono">${items.length}</span>
            </div>
            <span class="kanban-col-sub mono">${colTotalDisplay}</span>
          </div>
          ${cardsHtml || '<div class="kanban-empty">No orders here</div>'}
        </div>
      `;
    }).join('');

    // Wire 1-Tap Context-Aware Primary Next-Step Button per Stage
    board.querySelectorAll('[data-stage-primary]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const order = state.orders.find((o) => String(o.id) === btn.dataset.stagePrimary);
        if (!order) return;
        const action = btn.dataset.primaryAction;

        if (action === 'send_proof') {
          window.open(buildOrderWhatsApp(order), '_blank', 'noopener');
          const promptBar = board.querySelector(`[data-proof-prompt="${CSS.escape(String(order.id))}"]`);
          if (promptBar) promptBar.classList.remove('hidden');
          showToast('WhatsApp opened. Tap "Move to Proof Sent" once sent!');
        } else if (action === 'mark_advance') {
          await updateOrder(order, { advance_paid: true, stage: 'Advance Paid', status: 'Advance Paid' });
        } else if (action === 'open_cnc') {
          loadOrderInCnc(order);
        } else if (action === 'ready_pack') {
          await updateOrder(order, { stage: 'LED & Glue', status: 'LED & Glue' });
        } else if (action === 'slip_and_send') {
          const balPaid = Number(order.balance_paid || 0) > 0 || order.balance_paid === true;
          if (balPaid) {
            window.open(`/slip?id=${encodeURIComponent(order.id)}`, '_blank', 'noopener');
            await updateOrder(order, { stage: 'Dispatched', status: 'Dispatched' });
          } else {
            await updateOrder(order, { stage: 'Dispatched', status: 'Dispatched' });
          }
        } else if (action === 'review_wa') {
          window.open(buildReviewRequestWhatsApp(order), '_blank', 'noopener');
          showToast(`Review request ready for ${order.customer || 'customer'}!`);
        }
      });
    });

    // Inline confirmation bar after Send Proof on WhatsApp
    board.querySelectorAll('[data-confirm-proof-sent]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const order = state.orders.find((o) => String(o.id) === btn.dataset.confirmProofSent);
        if (order) await updateOrder(order, { stage: 'Proof Sent', status: 'Proof Sent' });
      });
    });

    board.querySelectorAll('[data-dismiss-proof-sent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const promptBar = board.querySelector(`[data-proof-prompt="${CSS.escape(String(btn.dataset.dismissProofSent))}"]`);
        if (promptBar) promptBar.classList.add('hidden');
      });
    });

    // Single-open smart positioning for More ▾ menus
    board.querySelectorAll('.card-more-menu').forEach((menu) => {
      menu.addEventListener('toggle', () => {
        if (menu.open) {
          closeAllCardMoreMenus(menu);
          const rect = menu.getBoundingClientRect();
          menu.classList.toggle('is-open-up', rect.bottom + 270 > window.innerHeight && rect.top > 280);
        } else {
          menu.classList.remove('is-open-up');
        }
      });
    });

    board.querySelectorAll('[data-ord-move]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        closeAllCardMoreMenus();
        const order = state.orders.find((o) => String(o.id) === btn.dataset.ordMove);
        if (!order) return;
        const curStage = order.stage || order.status || 'Inquiry';
        const idx = STAGES.indexOf(curStage);
        const nextIdx = Math.max(0, Math.min(STAGES.length - 1, idx + Number(btn.dataset.dir)));
        const nextStage = STAGES[nextIdx];
        await updateOrder(order, { stage: nextStage, status: nextStage });
      });
    });

    board.querySelectorAll('[data-ord-proof]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const order = state.orders.find((o) => String(o.id) === btn.dataset.ordProof);
        if (order) await updateOrder(order, { proof_approved: !Boolean(order.proof_approved) }, { bypassGates: true });
      });
    });

    board.querySelectorAll('[data-ord-adv]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const order = state.orders.find((o) => String(o.id) === btn.dataset.ordAdv);
        if (!order) return;
        const currentlyPaid = Number(order.advance_paid || 0) > 0 || order.advance_paid === true;
        await updateOrder(order, { advance_paid: !currentlyPaid }, { bypassGates: true });
      });
    });

    board.querySelectorAll('[data-copy-proof]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAllCardMoreMenus();
        const order = state.orders.find((o) => String(o.id) === btn.dataset.copyProof);
        if (order) copyProofLink(order);
      });
    });

    board.querySelectorAll('[data-load-cnc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAllCardMoreMenus();
        const order = state.orders.find((o) => String(o.id) === btn.dataset.loadCnc);
        if (order) loadOrderInCnc(order);
      });
    });

    board.querySelectorAll('[data-ord-carrier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeAllCardMoreMenus();
        const order = state.orders.find((o) => String(o.id) === btn.dataset.ordCarrier);
        if (order) openCarrierModal(order);
      });
    });

    renderCustomerList();
  }

  async function updateOrder(order, patch, opts = {}) {
    const nextStage = patch.stage || patch.status;
    // Client-side Proof-Gate safety check before Cutting
    if (!opts.bypassGates && nextStage === 'Cutting' && !order.proof_approved) {
      openProofGateModal(order, patch);
      return;
    }

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...order, ...patch })
      });

      const data = await res.json().catch(() => ({}));

      // Hard Balance Collection Gate (HTTP 409 from v2 backend)
      if (res.status === 409 && (data.requires_balance_gate || nextStage === 'Dispatched')) {
        const total = Number(order.total_inr ?? order.price_inr ?? 0);
        const adv = (typeof order.advance_paid === 'number' && order.advance_paid > 1)
          ? order.advance_paid
          : (order.advance_paid ? Math.round(total * 0.5) : 0);
        const balDue = Number(data.balance_due_inr ?? data.balance_due ?? Math.max(0, total - adv));
        openBalanceGateModal(order, patch, balDue);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || data.message || `HTTP ${res.status}`);
      }

      Object.assign(order, patch, data.order || data);
      renderKanban();
      renderOverview();
      refreshAnalytics();
      refreshRadar();

      if (data.stock_deducted_now || (data.order && data.order.stock_deducted_now)) {
        try {
          state.inventory = await apiJson('/api/inventory');
          renderInventory();
          renderOverview();
          refreshRadar();
        } catch (_) {
          // Ignore offline refresh
        }
        showToast(`Stock auto-deducted for ${order.id}!`, 'emerald');
      } else {
        showToast(`Updated ${order.id}`, nextStage === 'Dispatched' ? 'emerald' : '');
      }
    } catch (err) {
      showToast(`Order update failed: ${err.message}`);
    }
  }

  function populateOrderProductSelect() {
    const sel = $('ordProduct');
    if (!sel) return;
    sel.innerHTML = state.products.map((p) => (
      `<option value="${escapeAttr(p.id)}" data-title="${escapeAttr(p.title || p.name)}" data-size="${escapeAttr(p.size || p.size_label || '')}" data-inr="${Number(p.price_led_inr ?? p.price_inr ?? 999)}">${escapeHtml(p.title || p.name)}</option>`
    )).join('');
  }

  function openNewOrderModal() {
    populateOrderProductSelect();
    const sel = $('ordProduct');
    if (sel.options[0]) {
      $('ordSize').value = sel.options[0].dataset.size || '2× 8"×8"';
      $('ordTotalInr').value = sel.options[0].dataset.inr || 999;
    }
    if ($('ordWaPaste')) $('ordWaPaste').value = '';
    if ($('waPasteStatus')) {
      $('waPasteStatus').textContent = 'Fills phone, price, area, frame, color & text';
      $('waPasteStatus').classList.remove('is-filled');
    }
    $('orderModal').classList.add('open');
  }

  async function submitNewOrder(e) {
    e.preventDefault();
    const sel = $('ordProduct');
    const opt = sel.options[sel.selectedIndex];
    const totalInr = Number($('ordTotalInr').value) || 999;
    const prodObj = state.products.find((p) => String(p.id) === sel.value);

    const payload = {
      customer: $('ordCustomer').value.trim(),
      customer_name: $('ordCustomer').value.trim(),
      phone: $('ordPhone').value.trim(),
      area: $('ordArea').value.trim() || 'Chennai',
      product_id: sel.value ? Number(sel.value) : null,
      product_title: opt ? opt.dataset.title : 'Custom Piece',
      template_id: prodObj?.template_id || 'allah_muhammad_pair',
      size: $('ordSize').value.trim() || '12"×12"',
      finish: $('ordFinish').value,
      power_mode: $('ordPower').value,
      led_enabled: $('ordPower').value !== 'Classic Non-LED',
      led_power: $('ordPower').value.includes('Cordless') ? 'cordless' : 'plug_in',
      total_inr: totalInr,
      total_myr: Math.round(totalInr / 10),
      inscription: $('ordInscription').value.trim(),
      advance_paid: false,
      proof_approved: false,
      stage: 'Inquiry'
    };

    try {
      const res = await apiJson('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      state.orders.unshift(res.order || res);
      $('orderModal').classList.remove('open');
      $('newOrderForm').reset();
      renderKanban();
      renderOverview();
      refreshAnalytics();
      showToast('New customer order saved!', 'emerald');
    } catch (err) {
      showToast(`Order failed: ${err.message}`);
    }
  }

  function renderInventory() {
    const list = $('inventoryList');
    if (!state.inventory.length) {
      list.innerHTML = '<div class="kanban-empty">No stock items logged.</div>';
      return;
    }

    list.innerHTML = state.inventory.map((item) => {
      const qty = Number(item.qty ?? 0);
      const minQty = getEffectiveReorderLevel(item);
      const low = qty <= minQty;
      const orderQty = Math.max(minQty * 2 - qty, 5);
      return `
        <article class="stock-card ${low ? 'is-low' : ''}">
          <div>
            <div class="stock-name">${escapeHtml(item.name)}</div>
            <div class="stock-meta">Min ${minQty}${state.festiveRush ? ' (Rush 2×)' : ''} ${escapeHtml(item.unit || 'pcs')}${item.supplier ? ` · ${escapeHtml(item.supplier)}` : ''}</div>
          </div>
          <div class="stock-foot">
            <span class="status-pill ${low ? 'status-danger' : 'status-pass'} mono">${qty} ${escapeHtml(item.unit || '')}</span>
            <div class="stepper-group">
              <button type="button" class="stepper-btn" data-inv-step="${escapeAttr(item.id)}" data-delta="-1" aria-label="Decrease quantity">&minus;</button>
              <button type="button" class="stepper-btn" data-inv-step="${escapeAttr(item.id)}" data-delta="1" aria-label="Increase quantity">+</button>
            </div>
          </div>
          ${low ? `
            <div class="stock-wa-row">
              <span class="stock-meta">Order +${orderQty} ${escapeHtml(item.unit || 'pcs')}</span>
              <a href="${escapeAttr(buildSupplierReorderWhatsApp(item))}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-xs">Order from Supplier (WhatsApp)</a>
            </div>
          ` : ''}
        </article>
      `;
    }).join('');

    list.querySelectorAll('[data-inv-step]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = state.inventory.find((i) => String(i.id) === btn.dataset.invStep);
        if (!item) return;
        const nextQty = Math.max(0, Number(item.qty ?? 0) + Number(btn.dataset.delta));
        try {
          await apiJson(`/api/inventory/${encodeURIComponent(item.id)}`, {
            method: 'PUT',
            body: JSON.stringify({ ...item, qty: nextQty })
          });
          item.qty = nextQty;
          renderInventory();
          renderOverview();
          refreshRadar();
        } catch (err) {
          showToast(`Stock update failed: ${err.message}`);
        }
      });
    });
  }

  function renderRemnants() {
    const list = $('remnantsList');
    if (!state.remnants.length) {
      list.innerHTML = '<div class="kanban-empty">No leftover wood pieces saved yet.</div>';
      return;
    }

    list.innerHTML = state.remnants.map((r) => `
      <div class="remnant-row">
        <div>
          <div class="remnant-title">${escapeHtml(r.material || 'Leftover Wood Board')}</div>
          <div class="remnant-sub mono">${Math.round(Number(r.w_mm || 0))} × ${Math.round(Number(r.h_mm || 0))} mm${r.notes ? ` · ${escapeHtml(r.notes)}` : ''}</div>
        </div>
        <button type="button" class="btn btn-danger-ghost btn-xs" data-rem-del="${escapeAttr(r.id)}">Remove</button>
      </div>
    `).join('');

    list.querySelectorAll('[data-rem-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.remDel;
        try {
          await apiJson(`/api/remnants/${encodeURIComponent(id)}`, { method: 'DELETE' });
          state.remnants = state.remnants.filter((r) => String(r.id) !== id);
          renderRemnants();
          renderOverview();
          showToast('Leftover piece removed');
        } catch (err) {
          showToast(`Remove failed: ${err.message}`);
        }
      });
    });
  }

  async function submitRemnantForm(e) {
    e.preventDefault();
    const payload = {
      material: $('remMaterial').value.trim(),
      w_mm: Number($('remW').value) || 300,
      h_mm: Number($('remH').value) || 200,
      notes: $('remNotes').value.trim()
    };
    try {
      const res = await apiJson('/api/remnants', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      state.remnants.unshift(res.remnant || res);
      $('remnantForm').reset();
      renderRemnants();
      renderOverview();
      showToast('Added to Leftover Wood Pieces', 'emerald');
    } catch (err) {
      showToast(`Add failed: ${err.message}`);
    }
  }

  /* ------------------------------------------------------------------------
     6. IG + FB LAUNCH KIT MODULE
     ------------------------------------------------------------------------ */
  function renderSocial() {
    const hooks = $('hookTemplates');
    hooks.innerHTML = HOOK_TEMPLATES.map((h, idx) => `
      <article class="hook-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="hook-card-title">${escapeHtml(h.title)}</span>
          <span class="status-pill status-brass">${escapeHtml(h.platform)}</span>
        </div>
        <div class="hook-quote">“${escapeHtml(h.hook)}”</div>
        <div class="hook-actions">
          <button type="button" class="btn btn-outline btn-xs" data-copy-hook="${idx}">Copy Caption</button>
          <button type="button" class="btn btn-obsidian btn-xs" data-queue-hook="${idx}">+ Add to Plan</button>
        </div>
      </article>
    `).join('');

    hooks.querySelectorAll('[data-copy-hook]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = HOOK_TEMPLATES[Number(btn.dataset.copyHook)];
        copyToClipboard(`${h.hook}\n\n${h.caption}\n\n${h.hashtags}`);
      });
    });

    hooks.querySelectorAll('[data-queue-hook]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const h = HOOK_TEMPLATES[Number(btn.dataset.queueHook)];
        try {
          const res = await apiJson('/api/social', {
            method: 'POST',
            body: JSON.stringify({
              title: h.title,
              platform: h.platform.includes('FB') && !h.platform.includes('IG') ? 'Facebook' : 'Instagram',
              post_type: 'Reel',
              hook: h.hook,
              caption: h.caption,
              hashtags: h.hashtags,
              status: 'Ready'
            })
          });
          const rec = res.post || res;
          rec.day = state.social_posts.length + 1;
          state.social_posts.push(rec);
          renderSocial();
          updateRailCounters();
          showToast('Added to your 10-Day Posting Plan', 'emerald');
        } catch (err) {
          showToast(`Queue failed: ${err.message}`);
        }
      });
    });

    const filtered = state.social_posts.filter((post) => {
      if (state.socialFilter === 'All') return true;
      return String(post.platform || '').toLowerCase().includes(state.socialFilter.toLowerCase());
    });

    $('socialVisibleCount').textContent = `${filtered.length} post${filtered.length === 1 ? '' : 's'}`;

    const sched = $('socialSchedule');
    if (!filtered.length) {
      sched.innerHTML = '<div class="surface-card"><div class="kanban-empty">No posts match this platform filter.</div></div>';
      return;
    }

    sched.innerHTML = filtered.map((post, idx) => {
      const st = post.status || 'Ready';
      const stCls = st === 'Posted' ? 'status-pass' : (st === 'Filmed' ? 'status-brass' : 'status-neutral');
      const dayNum = post.day ?? idx + 1;
      return `
        <article class="social-card">
          <div class="social-card-top">
            <span class="day-tag">DAY ${escapeHtml(dayNum)}</span>
            <div class="social-badges">
              <span class="status-pill status-neutral">${escapeHtml(post.platform || 'Instagram')}${post.post_type ? ` · ${escapeHtml(post.post_type)}` : ''}</span>
              <span class="status-pill ${stCls}">${escapeHtml(st)}</span>
            </div>
          </div>
          <div class="social-title">${escapeHtml(post.title || 'Launch Post')}</div>
          ${post.hook ? `<div class="social-hook">“${escapeHtml(post.hook)}”</div>` : ''}
          <div class="social-caption">${escapeHtml(post.caption || '')}</div>
          <div class="social-hashtags mono">${escapeHtml(post.hashtags || '')}</div>
          <div class="social-card-foot">
            <button type="button" class="btn btn-obsidian btn-xs" data-soc-cycle="${escapeAttr(post.id)}">${escapeHtml(st)} &rarr;</button>
            <button type="button" class="btn btn-outline btn-xs" data-soc-copy="${escapeAttr(post.id)}">Copy Caption</button>
            <button type="button" class="btn btn-danger-ghost btn-xs" data-soc-del="${escapeAttr(post.id)}">Remove</button>
          </div>
        </article>
      `;
    }).join('');

    sched.querySelectorAll('[data-soc-cycle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const post = state.social_posts.find((p) => String(p.id) === btn.dataset.socCycle);
        if (!post) return;
        const curIdx = SOCIAL_STATUSES.indexOf(post.status || 'Ready');
        const nextStatus = SOCIAL_STATUSES[(curIdx + 1) % SOCIAL_STATUSES.length];
        try {
          await apiJson(`/api/social/${encodeURIComponent(post.id)}`, {
            method: 'PUT',
            body: JSON.stringify({ ...post, status: nextStatus })
          });
          post.status = nextStatus;
          renderSocial();
          showToast(`Marked ${nextStatus}`);
        } catch (err) {
          showToast(`Update failed: ${err.message}`);
        }
      });
    });

    sched.querySelectorAll('[data-soc-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const post = state.social_posts.find((p) => String(p.id) === btn.dataset.socCopy);
        if (!post) return;
        copyToClipboard(`${post.hook ? post.hook + '\n\n' : ''}${post.caption || ''}\n\n${post.hashtags || ''}`.trim());
      });
    });

    sched.querySelectorAll('[data-soc-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.socDel;
        try {
          await apiJson(`/api/social/${encodeURIComponent(id)}`, { method: 'DELETE' });
          state.social_posts = state.social_posts.filter((p) => String(p.id) !== id);
          renderSocial();
          updateRailCounters();
          showToast('Post removed');
        } catch (err) {
          showToast(`Delete failed: ${err.message}`);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     DROPZONE HELPER
     ------------------------------------------------------------------------ */
  function bindDropzone(zoneEl, inputEl, onFile) {
    if (!zoneEl || !inputEl) return;
    inputEl.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) onFile(f);
    });
    ['dragenter', 'dragover'].forEach((ev) => {
      zoneEl.addEventListener(ev, (e) => {
        e.preventDefault();
        zoneEl.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      zoneEl.addEventListener(ev, (e) => {
        e.preventDefault();
        zoneEl.classList.remove('is-dragover');
      });
    });
    zoneEl.addEventListener('drop', (e) => {
      const f = e.dataTransfer?.files?.[0];
      if (f) onFile(f);
    });
  }

  /* ------------------------------------------------------------------------
     EVENT WIRING & KEYBOARD SHORTCUTS
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Module navigation
    document.querySelectorAll('[data-tab]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (el.tagName === 'A') e.preventDefault();
        switchTab(el.dataset.tab);
      });
    });
    document.querySelectorAll('[data-jump]').forEach((el) => {
      el.addEventListener('click', () => switchTab(el.dataset.jump));
    });

    // Currency switcher
    document.querySelectorAll('.currency-toggle button').forEach((btn) => {
      btn.addEventListener('click', () => setCurrency(btn.dataset.currency));
    });

    // Quick Find (Sidebar) + ? Easy Guide Modal + 4-Step Guide Strip
    if ($('btnSidebarCmd')) $('btnSidebarCmd').addEventListener('click', openCommandPalette);
    if ($('btnTopGuide')) $('btnTopGuide').addEventListener('click', openEasyGuideModal);
    if ($('btnHideQuickGuide')) $('btnHideQuickGuide').addEventListener('click', hideQuickGuide);
    if ($('closeEasyGuideModal')) $('closeEasyGuideModal').addEventListener('click', closeEasyGuideModal);
    if ($('btnCloseEasyGuideDone')) $('btnCloseEasyGuideDone').addEventListener('click', closeEasyGuideModal);
    if ($('btnPinQuickGuide')) $('btnPinQuickGuide').addEventListener('click', showQuickGuide);
    document.querySelectorAll('[data-guide-action]').forEach((btn) => {
      btn.addEventListener('click', () => handleGuideAction(btn.dataset.guideAction));
    });
    if ($('easyGuideModal')) {
      $('easyGuideModal').addEventListener('click', (e) => {
        if (e.target === $('easyGuideModal')) closeEasyGuideModal();
      });
    }
    $('cmdSearchInput').addEventListener('input', (e) => {
      state.cmdIndex = 0;
      renderCommandList(e.target.value);
    });
    $('cmdSearchInput').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.cmdIndex = (state.cmdIndex + 1) % Math.max(1, state.cmdMatches.length);
        renderCommandList(e.target.value);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.cmdIndex = (state.cmdIndex - 1 + Math.max(1, state.cmdMatches.length)) % Math.max(1, state.cmdMatches.length);
        renderCommandList(e.target.value);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeCommand(state.cmdIndex);
      }
    });
    $('cmdModal').addEventListener('click', (e) => {
      if (e.target === $('cmdModal')) closeCommandPalette();
    });

    // PIN Lock Keypad & Sidebar / Topbar Lock Controls
    document.querySelectorAll('#pinKeypad [data-pin-digit]').forEach((btn) => {
      btn.addEventListener('click', () => pushPinDigit(btn.dataset.pinDigit));
    });
    if ($('btnPinClear')) {
      $('btnPinClear').addEventListener('click', () => {
        state.pinBuffer = '';
        if ($('pinErrorMsg')) $('pinErrorMsg').textContent = '';
        renderPinDots(false);
      });
    }
    if ($('btnPinBackspace')) {
      $('btnPinBackspace').addEventListener('click', () => {
        state.pinBuffer = state.pinBuffer.slice(0, -1);
        renderPinDots(false);
      });
    }
    if ($('btnPinDemoUnlock')) {
      $('btnPinDemoUnlock').addEventListener('click', () => verifyStudioPin('1234'));
    }
    if ($('btnSidebarLock')) $('btnSidebarLock').addEventListener('click', lockStudio);
    if ($('btnTopLock')) $('btnTopLock').addEventListener('click', lockStudio);

    // Overview Demo Setup Jump, Radar, Festive Rush, Backup DB & Bulk Quote Modal Controls
    if ($('btnDemoSetupJump')) $('btnDemoSetupJump').addEventListener('click', jumpToShopSetupSettings);
    if ($('toggleFestiveRush')) {
      $('toggleFestiveRush').addEventListener('change', (e) => toggleFestiveRushMode(e.target.checked));
    }
    if ($('btnPnlBackupDb')) $('btnPnlBackupDb').addEventListener('click', downloadBackupDb);
    if ($('btnOpenBulkQuoter')) $('btnOpenBulkQuoter').addEventListener('click', openBulkQuoterModal);
    if ($('closeBulkQuoterModal')) $('closeBulkQuoterModal').addEventListener('click', closeBulkQuoterModal);
    document.querySelectorAll('#bulkQuoterMode [data-bq-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#bulkQuoterMode [data-bq-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.bqMode = btn.dataset.bqMode;
        if (state.bqMode === 'nikah') {
          if ($('bqPiece')) $('bqPiece').value = 'nikah_gift_stand';
          if ($('bqQty') && Number($('bqQty').value) < 25) $('bqQty').value = 50;
        } else {
          if ($('bqPiece')) $('bqPiece').value = 'custom_nameplate';
          if ($('bqQty') && Number($('bqQty').value) > 30) $('bqQty').value = 10;
        }
        renderBulkQuoter();
      });
    });
    document.querySelectorAll('[data-bq-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if ($('bqQty')) $('bqQty').value = btn.dataset.bqQty;
        renderBulkQuoter();
      });
    });
    ['bqPiece', 'bqQty', 'bqFinish', 'bqLed', 'bqCommunity'].forEach((id) => {
      if (!$(id)) return;
      $(id).addEventListener('input', renderBulkQuoter);
      $(id).addEventListener('change', renderBulkQuoter);
    });
    if ($('btnBqCopyWa')) $('btnBqCopyWa').addEventListener('click', copyBulkQuoteWhatsApp);
    if ($('btnBqLoadCnc')) $('btnBqLoadCnc').addEventListener('click', loadBulkQuoteInCnc);

    // Global Keyboard Shortcuts (PIN Gate + Cmd/Ctrl+K, 1-6, Esc)
    document.addEventListener('keydown', (e) => {
      const pinOverlay = $('studioPinOverlay');
      if (pinOverlay && pinOverlay.classList.contains('open')) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          pushPinDigit(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          state.pinBuffer = state.pinBuffer.slice(0, -1);
          renderPinDots(false);
        } else if (e.key === 'Escape') {
          state.pinBuffer = '';
          renderPinDots(false);
        } else if (e.key === 'Enter' && state.pinBuffer.length >= 4) {
          e.preventDefault();
          verifyStudioPin(state.pinBuffer);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if ($('cmdModal').classList.contains('open')) closeCommandPalette();
        else openCommandPalette();
        return;
      }

      if (e.key === 'Escape') {
        closeCommandPalette();
        closeEasyGuideModal();
        closeBulkQuoterModal();
        closeAllCardMoreMenus();
        ['orderModal', 'productModal', 'proofGateModal', 'balanceGateModal', 'carrierModal', 'waRepliesModal'].forEach((id) => {
          if ($(id)) $(id).classList.remove('open');
        });
        return;
      }

      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const isTyping = ['input', 'textarea', 'select'].includes(tag) || document.activeElement?.isContentEditable;
      const anyModalOpen = document.querySelector('.modal-backdrop.open');
      if (!isTyping && !anyModalOpen && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const keyMap = { '1': 'overview', '2': 'cnc', '3': 'visuals', '4': 'website', '5': 'orders', '6': 'social' };
        if (keyMap[e.key]) {
          e.preventDefault();
          switchTab(keyMap[e.key]);
        }
      }
    });

    // Simple Mode / Pro CNC Tools Switch + Simple Download Buttons
    document.querySelectorAll('#cncSkillSwitch [data-cnc-ui]').forEach((btn) => {
      btn.addEventListener('click', () => setCncUiMode(btn.dataset.cncUi));
    });
    if ($('btnJumpProCnc')) {
      $('btnJumpProCnc').addEventListener('click', () => setCncUiMode('pro'));
    }
    if ($('btnSimpleExportDxf')) {
      $('btnSimpleExportDxf').addEventListener('click', () => downloadCadFile('/api/cad/export/dxf', 'dxf'));
    }
    if ($('btnSimpleExportPack')) {
      $('btnSimpleExportPack').addEventListener('click', () => downloadCadFile('/api/cad/export/pack', 'zip'));
    }

    // CNC Controls
    $('cncTemplate').addEventListener('change', () => {
      const def = TEMPLATE_DEFAULTS[$('cncTemplate').value];
      if (def) {
        $('cncW').value = def.w;
        $('cncH').value = def.h;
      }
      syncNameplateDeckVisibility();
      refreshCncPreview();
    });

    if ($('btnUnlinkCncOrder')) {
      $('btnUnlinkCncOrder').addEventListener('click', () => {
        state.cncOrderId = null;
        state.cncOrderCustomer = '';
        updateLinkedOrderBadge();
        showToast('Cleared linked order from Cut Files');
      });
    }

    ['cncNpArabic', 'cncNpFlat', 'cncNpFamily'].forEach((id) => {
      if ($(id)) $(id).addEventListener('input', scheduleCncPreview);
    });
    document.querySelectorAll('.np-arabic-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        if ($('cncNpArabic')) $('cncNpArabic').value = chip.dataset.arabic;
        scheduleCncPreview();
      });
    });

    ['cncW', 'cncH', 'cncBit', 'cncBed', 'cncQty', 'cncFinish',
      'cncLed', 'cncCordless', 'cncAlignPocket', 'cncGlueJig', 'cncMirrorAcrylic', 'cncDogbone'
    ].forEach((id) => {
      $(id).addEventListener('change', scheduleCncPreview);
      if ($(id).type === 'number') $(id).addEventListener('input', scheduleCncPreview);
    });

    document.querySelectorAll('.preset-chip[data-w]').forEach((chip) => {
      chip.addEventListener('click', () => {
        $('cncW').value = chip.dataset.w;
        $('cncH').value = chip.dataset.h;
        refreshCncPreview();
      });
    });

    bindDropzone($('cncSvgDropzone'), $('cncSvgUpload'), handleCncSvgFile);
    $('btnClearCncSvg').addEventListener('click', () => {
      state.customSvg = '';
      $('cncSvgUpload').value = '';
      $('cncSvgFilePill').classList.add('hidden');
      refreshCncPreview();
    });

    document.querySelectorAll('#cncViewModes button').forEach((btn) => {
      btn.addEventListener('click', () => setCncMode(btn.dataset.mode));
    });

    // Cut Simulator Controls
    if ($('btnSimPlayPause')) {
      $('btnSimPlayPause').addEventListener('click', () => {
        if (state.sim.playing) stopCutSimulator();
        else playCutSimulator();
      });
    }
    document.querySelectorAll('#simSpeedGroup [data-sim-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#simSpeedGroup [data-sim-speed]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.sim.speed = Number(btn.dataset.simSpeed) || 3;
      });
    });
    if ($('simScrubber')) {
      $('simScrubber').addEventListener('input', (e) => {
        stopCutSimulator();
        state.sim.progress = Number(e.target.value) / 1000;
        drawCutSimulatorFrame(state.sim.progress);
      });
    }

    // 3D Stack Controls
    if ($('stackExplodeRange')) {
      $('stackExplodeRange').addEventListener('input', (e) => {
        state.stack3d.explode = Number(e.target.value);
        update3dStackTransform();
      });
    }
    if ($('btnStackRotate')) {
      $('btnStackRotate').addEventListener('click', () => {
        state.stack3d.rotated = !state.stack3d.rotated;
        update3dStackTransform();
      });
    }

    // Multi-Order Batch Nesting & Remnant Match Controls
    if ($('btnNestAllPaid')) $('btnNestAllPaid').addEventListener('click', runBatchNestPaidOrders);
    if ($('btnNestSingle')) {
      $('btnNestSingle').addEventListener('click', () => {
        state.cncBatchNest = null;
        renderCncViewport();
      });
    }
    if ($('btnConsumeRemnant')) $('btnConsumeRemnant').addEventListener('click', consumeMatchedRemnant);

    // Viewport Zoom Controls
    $('btnZoomIn').addEventListener('click', () => {
      state.cncZoom = Math.min(220, state.cncZoom + 15);
      applyZoom();
    });
    $('btnZoomOut').addEventListener('click', () => {
      state.cncZoom = Math.max(55, state.cncZoom - 15);
      applyZoom();
    });
    $('btnZoomFit').addEventListener('click', () => {
      state.cncZoom = 100;
      applyZoom();
    });

    // Interactive Color-Dot Layer Pills
    document.querySelectorAll('#cncLayerToggles .layer-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const layer = pill.dataset.layer;
        state.cncLayers[layer] = !state.cncLayers[layer];
        pill.classList.toggle('is-active', state.cncLayers[layer]);
        pill.setAttribute('aria-pressed', String(state.cncLayers[layer]));
        applyLayerVisibility();
      });
    });

    $('btnSaveOffcut').addEventListener('click', saveOffcutFromCnc);
    $('btnExportDxf').addEventListener('click', () => downloadCadFile('/api/cad/export/dxf', 'dxf'));
    $('btnHeadExportDxf').addEventListener('click', () => downloadCadFile('/api/cad/export/dxf', 'dxf'));
    $('btnExportSvg').addEventListener('click', () => downloadCadFile('/api/cad/export/svg', 'svg'));
    if ($('btnExportGcode')) $('btnExportGcode').addEventListener('click', downloadGcodeFile);
    if ($('btnHeadExportGcode')) $('btnHeadExportGcode').addEventListener('click', downloadGcodeFile);
    $('btnExportPack').addEventListener('click', () => downloadCadFile('/api/cad/export/pack', 'zip'));
    $('btnHeadExportPack').addEventListener('click', () => downloadCadFile('/api/cad/export/pack', 'zip'));

    // Visual Studio Controls
    document.querySelectorAll('#visTemplateCards .tpl-card').forEach((card) => {
      card.addEventListener('click', () => selectVisualTemplate(card.dataset.tpl));
    });

    document.querySelectorAll('#visCarouselStrip [data-carousel-slide]').forEach((btn) => {
      btn.addEventListener('click', () => inspectCarouselSlide(Number(btn.dataset.carouselSlide)));
    });
    if ($('btnVisExitCarousel')) {
      $('btnVisExitCarousel').addEventListener('click', () => inspectCarouselSlide(0));
    }

    bindDropzone($('visPhotoDropzone'), $('visCustomPhoto'), handleCustomVisPhoto);
    $('btnClearVisPhoto').addEventListener('click', () => {
      state.visCustomDataUrl = '';
      $('visCustomPhoto').value = '';
      $('visCustomPhotoPill').classList.add('hidden');
      if (state.visCarouselSlide > 0) inspectCarouselSlide(state.visCarouselSlide);
      renderVisualCanvas(false);
    });

    ['visPhoto', 'visFormat', 'visHeadline', 'visPricePill', 'visHandle', 'visSpecNote', 'visSafeZone', 'visQrSticker'].forEach((id) => {
      if (!$(id)) return;
      const onVisChange = () => {
        if (id === 'visPhoto') syncVisualPriceForPhoto($('visPhoto').value);
        if (state.visCarouselSlide > 0) {
          inspectCarouselSlide(state.visCarouselSlide);
          scheduleCarouselThumbnails();
        } else {
          renderVisualCanvas(false);
        }
      };
      $(id).addEventListener('input', onVisChange);
      $(id).addEventListener('change', onVisChange);
    });

    $('visWarmth').addEventListener('input', (e) => {
      $('visWarmthVal').textContent = `${e.target.value}%`;
      if (state.visCarouselSlide > 0) { inspectCarouselSlide(state.visCarouselSlide); scheduleCarouselThumbnails(); }
      else renderVisualCanvas(false);
    });
    $('visContrast').addEventListener('input', (e) => {
      $('visContrastVal').textContent = `${e.target.value}%`;
      if (state.visCarouselSlide > 0) { inspectCarouselSlide(state.visCarouselSlide); scheduleCarouselThumbnails(); }
      else renderVisualCanvas(false);
    });

    $('btnExportPng').addEventListener('click', exportVisualPng);
    $('btnExportPngTop').addEventListener('click', exportVisualPng);
    $('btnExportCarousel').addEventListener('click', exportCarouselPack);
    $('btnExportCarouselTop').addEventListener('click', exportCarouselPack);
    if ($('btnExportReel')) $('btnExportReel').addEventListener('click', exportReelVideoWebm);
    if ($('btnExportReelTop')) $('btnExportReelTop').addEventListener('click', exportReelVideoWebm);
    $('btnSaveSocialQueue').addEventListener('click', saveVisualToSocialQueue);
    $('btnSaveSocialQueueTop').addEventListener('click', saveVisualToSocialQueue);
    $('aiSceneForm').addEventListener('submit', handleGenerateAiScene);
    $('btnJumpGeminiSettings').addEventListener('click', jumpToGeminiSettings);

    // My Website Settings, PIN/AI Card + Backups & Restore + Phone Photo Upload
    $('settingsForm').addEventListener('submit', saveSettings);
    if ($('securityForm')) $('securityForm').addEventListener('submit', saveSecuritySettings);
    if ($('btnExportMetaCsv')) $('btnExportMetaCsv').addEventListener('click', downloadMetaCatalogCsv);
    if ($('btnDownloadSqliteDb')) $('btnDownloadSqliteDb').addEventListener('click', downloadBackupDb);
    if ($('btnDownloadJsonSnap')) $('btnDownloadJsonSnap').addEventListener('click', downloadBackupJson);
    bindDropzone($('backupRestoreDropzone'), $('backupRestoreInput'), handleBackupRestoreFile);
    $('btnAddProduct').addEventListener('click', () => openProductModal(null));
    $('btnAddProductTop').addEventListener('click', () => openProductModal(null));
    $('closeProductModal').addEventListener('click', () => $('productModal').classList.remove('open'));
    $('prodImage').addEventListener('change', (e) => {
      state.prodCustomDataUrl = '';
      if ($('prodPhotoUpload')) $('prodPhotoUpload').value = '';
      if ($('prodPhotoFilePill')) $('prodPhotoFilePill').classList.add('hidden');
      $('prodImagePreview').src = e.target.value;
    });
    bindDropzone($('prodPhotoDropzone'), $('prodPhotoUpload'), handleProdPhotoUpload);
    if ($('btnClearProdPhoto')) {
      $('btnClearProdPhoto').addEventListener('click', () => {
        state.prodCustomDataUrl = '';
        if ($('prodPhotoUpload')) $('prodPhotoUpload').value = '';
        if ($('prodPhotoFilePill')) $('prodPhotoFilePill').classList.add('hidden');
        if ($('prodImagePreview') && $('prodImage')) $('prodImagePreview').src = $('prodImage').value;
      });
    }
    $('productForm').addEventListener('submit', submitProductForm);

    // Close open Kanban More ▾ menus when clicking anywhere outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.card-more-menu')) {
        closeAllCardMoreMenus();
      }
    });

    // Proof-Gate, Balance-Gate & Carrier Modals
    if ($('closeProofGateModal')) $('closeProofGateModal').addEventListener('click', () => $('proofGateModal').classList.remove('open'));
    if ($('btnProofGateCancel')) $('btnProofGateCancel').addEventListener('click', () => $('proofGateModal').classList.remove('open'));
    if ($('btnProofGateCopy')) {
      $('btnProofGateCopy').addEventListener('click', () => {
        if (state.pendingProofGate?.order) copyProofLink(state.pendingProofGate.order);
      });
    }
    if ($('btnProofGateOverride')) {
      $('btnProofGateOverride').addEventListener('click', async () => {
        const pending = state.pendingProofGate;
        $('proofGateModal').classList.remove('open');
        state.pendingProofGate = null;
        if (pending) await updateOrder(pending.order, pending.patch, { bypassGates: true });
      });
    }

    if ($('closeBalanceGateModal')) $('closeBalanceGateModal').addEventListener('click', () => $('balanceGateModal').classList.remove('open'));
    if ($('btnBalGateCopyUpi')) {
      $('btnBalGateCopyUpi').addEventListener('click', () => {
        if (state.pendingBalanceGate?.order) copyProofLink(state.pendingBalanceGate.order);
      });
    }
    if ($('btnBalGateMarkPaid')) {
      $('btnBalGateMarkPaid').addEventListener('click', async () => {
        const pending = state.pendingBalanceGate;
        $('balanceGateModal').classList.remove('open');
        state.pendingBalanceGate = null;
        if (pending) {
          await updateOrder(pending.order, { ...pending.patch, balance_paid: true }, { bypassGates: true });
        }
      });
    }
    document.querySelectorAll('#balGateReasonChips [data-bal-reason]').forEach((chip) => {
      chip.addEventListener('click', () => {
        if ($('balGateOverrideReason')) $('balGateOverrideReason').value = chip.dataset.balReason;
      });
    });
    if ($('btnBalGateOverride')) {
      $('btnBalGateOverride').addEventListener('click', async () => {
        const pending = state.pendingBalanceGate;
        const reason = $('balGateOverrideReason')?.value.trim() || 'COD / Trusted Repeat';
        $('balanceGateModal').classList.remove('open');
        state.pendingBalanceGate = null;
        if (pending) {
          await updateOrder(pending.order, { ...pending.patch, dispatch_override_reason: reason }, { bypassGates: true });
        }
      });
    }

    if ($('closeCarrierModal')) $('closeCarrierModal').addEventListener('click', () => $('carrierModal').classList.remove('open'));
    if ($('carrierForm')) $('carrierForm').addEventListener('submit', submitCarrierForm);
    if ($('btnCarrierCopyWa')) $('btnCarrierCopyWa').addEventListener('click', copyCarrierTrackingWhatsApp);

    // Orders & Remnants
    $('btnTopNewOrder').addEventListener('click', openNewOrderModal);
    $('btnOrdersNew').addEventListener('click', openNewOrderModal);
    $('closeOrderModal').addEventListener('click', () => $('orderModal').classList.remove('open'));
    if ($('btnParseWaOrder')) $('btnParseWaOrder').addEventListener('click', applyWhatsAppOrderPaste);

    // Track 2: WhatsApp Quick Replies, Shop Share QR Standee & Customer List Switcher
    if ($('btnOverviewWaReplies')) $('btnOverviewWaReplies').addEventListener('click', openWaRepliesModal);
    if ($('btnOrdersWaReplies')) $('btnOrdersWaReplies').addEventListener('click', openWaRepliesModal);
    if ($('closeWaRepliesModal')) $('closeWaRepliesModal').addEventListener('click', () => $('waRepliesModal').classList.remove('open'));
    document.querySelectorAll('#waReplyLangSwitch [data-wa-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.waReplyLang = btn.dataset.waLang === 'tanglish' ? 'tanglish' : 'en';
        document.querySelectorAll('#waReplyLangSwitch [data-wa-lang]').forEach((b) => {
          const isAct = b.dataset.waLang === state.waReplyLang;
          b.classList.toggle('active', isAct);
          b.setAttribute('aria-selected', String(isAct));
        });
        renderWaRepliesList();
      });
    });
    if ($('waReplyCustomerSelect')) $('waReplyCustomerSelect').addEventListener('change', renderWaRepliesList);

    if ($('btnCopyShopLink')) {
      $('btnCopyShopLink').addEventListener('click', () => {
        copyToClipboard(getPublicShopUrl(), 'Website link copied! Paste in WhatsApp or Instagram.');
      });
    }
    if ($('btnDownloadShopQr')) $('btnDownloadShopQr').addEventListener('click', downloadShopQrStandeePng);

    document.querySelectorAll('#ordersViewSwitch [data-orders-view]').forEach((btn) => {
      btn.addEventListener('click', () => setOrdersView(btn.dataset.ordersView));
    });
    if ($('customerSearchInput')) {
      $('customerSearchInput').addEventListener('input', (e) => {
        state.customerSearch = e.target.value;
        renderCustomerList();
      });
    }
    $('ordProduct').addEventListener('change', () => {
      const opt = $('ordProduct').options[$('ordProduct').selectedIndex];
      if (opt) {
        if (opt.dataset.size) $('ordSize').value = opt.dataset.size;
        if (opt.dataset.inr) $('ordTotalInr').value = opt.dataset.inr;
      }
    });
    $('newOrderForm').addEventListener('submit', submitNewOrder);
    $('remnantForm').addEventListener('submit', submitRemnantForm);

    // Social platform filter
    document.querySelectorAll('#socialPlatformFilter button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#socialPlatformFilter button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.socialFilter = btn.dataset.platform;
        renderSocial();
      });
    });

    window.addEventListener('resize', () => {
      if (state.tab === 'cnc' && state.cncData) sizeRenderedSvg();
    });

    // Backdrop click close for modals
    ['orderModal', 'productModal', 'proofGateModal', 'balanceGateModal', 'carrierModal', 'waRepliesModal', 'bulkQuoterModal'].forEach((id) => {
      if (!$(id)) return;
      $(id).addEventListener('click', (e) => {
        if (e.target === $(id)) $(id).classList.remove('open');
      });
    });
  }

  async function loadStudioData() {
    if (state.loadingData) return;
    state.loadingData = true;
    try {
      const [bootRes, analyticsRes, radarRes] = await Promise.allSettled([
        apiJson('/api/bootstrap'),
        apiJson('/api/analytics'),
        fetch('/api/radar').then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      if (bootRes.status === 'fulfilled') {
        const data = bootRes.value || {};
        state.settings = data.settings || {};
        state.products = data.products || [];
        state.orders = data.orders || [];
        state.inventory = data.inventory || [];
        state.remnants = data.remnants || [];
        state.social_posts = data.social_posts || [];
        state.dataLoaded = true;
        if (state.settings.default_currency === 'MYR') state.currency = 'MYR';
        if (state.settings.instagram_handle && $('visHandle')) $('visHandle').value = state.settings.instagram_handle;
      } else {
        const msg = String(bootRes.reason?.message || '');
        if (/401|Studio PIN required/i.test(msg)) {
          openPinOverlay();
          return;
        }
        showToast(`Offline mode: ${msg || 'Bootstrap failed'}`);
      }
      if (analyticsRes.status === 'fulfilled') {
        state.analytics = analyticsRes.value;
      }
      if (radarRes.status === 'fulfilled' && radarRes.value) {
        state.radar = radarRes.value;
        if (typeof radarRes.value.festive_rush === 'boolean') {
          state.festiveRush = radarRes.value.festive_rush;
        }
      }
    } catch (err) {
      showToast(`Offline mode: ${err.message}`);
    } finally {
      state.loadingData = false;
    }

    hydrateSettingsForm();
    populateOrderProductSelect();
    setCurrency(state.currency);
    renderInventory();
    renderRemnants();
    renderSocial();
    renderRadar();
    renderBulkQuoter();
    updateRailCounters();
    updatePinUiStatus();

    const hashTab = window.location.hash.replace('#', '');
    switchTab(TAB_META[hashTab] ? hashTab : (state.tab || 'overview'));
  }

  async function init() {
    initPinGate();
    initQuickGuide();
    setCncUiMode('simple');
    bindEvents();

    let serverAuthed = true;
    try {
      const stRes = await fetch('/api/auth/status');
      if (stRes.ok) {
        const st = await stRes.json();
        if (st.studio_pin_len) state.settings.studio_pin_len = st.studio_pin_len;
        if (typeof st.studio_pin_is_default === 'boolean') {
          state.settings.studio_pin_is_default = st.studio_pin_is_default;
        }
        if (st.auth_required && !st.authenticated) {
          serverAuthed = false;
          try { sessionStorage.removeItem('salma_studio_unlocked'); } catch (_) {}
          openPinOverlay();
        } else if (st.auth_required && st.authenticated) {
          unlockStudio(true);
        }
      }
    } catch (_) {
      // Fallback to direct load on older/offline servers
    }

    if (serverAuthed) {
      await loadStudioData();
    } else {
      updatePinUiStatus();
    }

    // Honest static demo indicator when running on GitHub Pages / ?static=1
    if (window.SALMA_STATIC_MODE) {
      const railStatus = $('studioRailLiveStatus');
      if (railStatus) railStatus.textContent = 'Chennai Shop · Browser Demo';
      const siteBadge = $('websiteLiveBadge');
      if (siteBadge) {
        siteBadge.textContent = 'Saved on This Device';
        siteBadge.className = 'status-pill status-brass';
      }
    }

    if (document.fonts) {
      Promise.allSettled([
        document.fonts.load('700 48px Amiri'),
        document.fonts.ready
      ]).then(() => {
        if (state.tab === 'visuals') renderVisualCanvas(false);
        if (state.tab === 'cnc' && state.cncData) renderCncViewport();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
