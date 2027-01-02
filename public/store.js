/* Salma Designs — Chennai Storefront Controller */
(() => {
  'use strict';

  const PAIR_DAY_IMG = '/images/allah-muhammad-day.jpg';
  const PAIR_NIGHT_IMG = '/images/allah-muhammad-night.jpg';
  const BAG_STORAGE_KEY = 'salma_bag_v1';

  const ROOM_SCENES = {
    living: {
      label: 'Living Room',
      img: '/images/room-blank-living.jpg',
      alt: 'Sunlit living room wall above a cream sofa',
      anchorX: 50,
      anchorY: 34
    },
    door: {
      label: 'Main Door',
      img: '/images/room-blank-door.jpg',
      alt: 'Clean corridor wall beside a tall teak apartment door',
      anchorX: 29,
      anchorY: 40
    },
    painted: {
      label: 'Painted Wall',
      img: '',
      alt: '',
      anchorX: 50,
      anchorY: 40
    },
    upload: {
      label: 'Your Room Photo',
      img: '',
      alt: 'Your uploaded room photo',
      anchorX: 50,
      anchorY: 46
    }
  };

  const FALLBACK_SETTINGS = {
    brand_name: 'Salma Designs',
    hero_headline: 'Allah & Muhammad Wall Frames',
    hero_subline: 'Starts at ₹499 · Teak wood, dark felt & warm LED.',
    announcement: 'Most Frames Under ₹1,199 · Free Chennai Delivery · 50% UPI',
    whatsapp_number: '919840000000',
    instagram_handle: '@salmadesigns.chennai',
    facebook_page: 'SalmaDesignsChennai',
    default_currency: 'INR'
  };

  /* 19-Design Volume Catalog (unified with db.py & static-api.js) */
  const FALLBACK_PRODUCTS = [
    {
      id: 1,
      slug: 'allah-muhammad-compact-999',
      template_id: 'allah_muhammad_pair',
      title: 'Allah & Muhammad · Compact Pair',
      category: 'Pairs',
      size: '2× 8"×8"',
      w_mm: 203,
      h_mm: 203,
      price_inr: 999,
      price_led_inr: 1299,
      price_myr: 99,
      price_led_myr: 129,
      image: '/images/allah-muhammad-compact-999.jpg',
      badge: '₹999 Bestseller',
      active: 1
    },
    {
      id: 2,
      slug: 'allah-muhammad-pair',
      template_id: 'allah_muhammad_pair',
      title: 'Allah & Muhammad · Teak & Gold',
      category: 'Pairs',
      size: '2× 10"×10"',
      w_mm: 254,
      h_mm: 254,
      price_inr: 1099,
      price_led_inr: 1499,
      price_myr: 109,
      price_led_myr: 149,
      image: '/images/allah-muhammad-pair.jpg',
      badge: 'Most Loved',
      active: 1
    },
    {
      id: 3,
      slug: 'allah-muhammad-white-black',
      template_id: 'allah_muhammad_pair',
      title: 'Allah & Muhammad · White & Black',
      category: 'Pairs',
      size: '2× 10"×10"',
      w_mm: 254,
      h_mm: 254,
      price_inr: 1099,
      price_led_inr: 1499,
      price_myr: 109,
      price_led_myr: 149,
      image: '/images/allah-muhammad-white-black.jpg',
      badge: 'White & Black',
      active: 1
    },
    {
      id: 4,
      slug: 'allah-muhammad-black-white',
      template_id: 'allah_muhammad_pair',
      title: 'Allah & Muhammad · Black & White',
      category: 'Pairs',
      size: '2× 10"×10"',
      w_mm: 254,
      h_mm: 254,
      price_inr: 1099,
      price_led_inr: 1499,
      price_myr: 109,
      price_led_myr: 149,
      image: '/images/allah-muhammad-black-white.jpg',
      badge: 'Black & White',
      active: 1
    },
    {
      id: 5,
      slug: 'allah-muhammad-arch-white',
      template_id: 'allah_muhammad_arch',
      title: 'Allah & Muhammad · Arched Cream',
      category: 'Pairs',
      size: '2× 10"×14"',
      w_mm: 254,
      h_mm: 355,
      price_inr: 1199,
      price_led_inr: 1599,
      price_myr: 119,
      price_led_myr: 159,
      image: '/images/allah-muhammad-arch-white.jpg',
      badge: 'Arch Style',
      active: 1
    },
    {
      id: 6,
      slug: 'allah-muhammad-round-minimal',
      template_id: 'allah_muhammad_round',
      title: 'Allah & Muhammad · Round Frame',
      category: 'Pairs',
      size: '2× 12" Round',
      w_mm: 305,
      h_mm: 305,
      price_inr: 1299,
      price_led_inr: 1699,
      price_myr: 129,
      price_led_myr: 169,
      image: '/images/allah-muhammad-round-minimal.jpg',
      badge: 'Round',
      active: 1
    },
    {
      id: 7,
      slug: 'makkah-kaaba-single-999',
      template_id: 'makkah_madinah_pair',
      title: 'Makkah Kaaba · White & Black',
      category: 'Makkah & Madinah',
      size: '10"×14"',
      w_mm: 254,
      h_mm: 355,
      price_inr: 899,
      price_led_inr: 1199,
      price_myr: 89,
      price_led_myr: 119,
      image: '/images/makkah-kaaba-single-999.jpg',
      badge: 'Under ₹999',
      active: 1
    },
    {
      id: 8,
      slug: 'madinah-dome-single-999',
      template_id: 'makkah_madinah_pair',
      title: 'Madinah Dome · White & Black',
      category: 'Makkah & Madinah',
      size: '10"×14"',
      w_mm: 254,
      h_mm: 355,
      price_inr: 899,
      price_led_inr: 1199,
      price_myr: 89,
      price_led_myr: 119,
      image: '/images/madinah-dome-single-999.jpg',
      badge: 'Under ₹999',
      active: 1
    },
    {
      id: 9,
      slug: 'makkah-madinah-white-black',
      template_id: 'makkah_madinah_pair',
      title: 'Makkah & Madinah · White & Black Pair',
      category: 'Makkah & Madinah',
      size: '2× 10"×14"',
      w_mm: 254,
      h_mm: 355,
      price_inr: 1299,
      price_led_inr: 1699,
      price_myr: 129,
      price_led_myr: 169,
      image: '/images/makkah-madinah-white-black.jpg',
      badge: '2-Piece Set',
      active: 1
    },
    {
      id: 10,
      slug: 'makkah-madinah-teak-gold',
      template_id: 'makkah_madinah_pair',
      title: 'Makkah & Madinah · Teak & Gold Pair',
      category: 'Makkah & Madinah',
      size: '2× 10"×14"',
      w_mm: 254,
      h_mm: 355,
      price_inr: 1399,
      price_led_inr: 1799,
      price_myr: 139,
      price_led_myr: 179,
      image: '/images/makkah-madinah-teak-gold.jpg',
      badge: 'Bestseller',
      active: 1
    },
    {
      id: 11,
      slug: 'bismillah-door-strip',
      template_id: 'bismillah_foyer',
      title: 'Bismillah Doorway Frame',
      category: 'Main Door',
      size: '12"×6"',
      w_mm: 305,
      h_mm: 152,
      price_inr: 699,
      price_led_inr: 999,
      price_myr: 69,
      price_led_myr: 99,
      image: '/images/bismillah-door-strip.jpg',
      badge: 'Above Door',
      active: 1
    },
    {
      id: 12,
      slug: 'subhanallah-compact-white',
      template_id: 'bismillah_foyer',
      title: 'SubhanAllah · White & Black',
      category: 'Frames',
      size: '12"×8"',
      w_mm: 305,
      h_mm: 203,
      price_inr: 799,
      price_led_inr: 1099,
      price_myr: 79,
      price_led_myr: 109,
      image: '/images/subhanallah-compact-white.jpg',
      badge: 'Under ₹999',
      active: 1
    },
    {
      id: 13,
      slug: 'allahu-akbar-black-gold',
      template_id: 'bismillah_foyer',
      title: 'Allahu Akbar · Black & Gold',
      category: 'Frames',
      size: '12"×8"',
      w_mm: 305,
      h_mm: 203,
      price_inr: 799,
      price_led_inr: 1099,
      price_myr: 79,
      price_led_myr: 109,
      image: '/images/allahu-akbar-black-gold.jpg',
      badge: 'Under ₹999',
      active: 1
    },
    {
      id: 14,
      slug: 'alhamdulillah-minimal-white',
      template_id: 'bismillah_foyer',
      title: 'Alhamdulillah · White & Black',
      category: 'Frames',
      size: '16"×8"',
      w_mm: 406,
      h_mm: 203,
      price_inr: 899,
      price_led_inr: 1199,
      price_myr: 89,
      price_led_myr: 119,
      image: '/images/alhamdulillah-minimal-white.jpg',
      badge: 'Under ₹999',
      active: 1
    },
    {
      id: 15,
      slug: 'bismillah-foyer-frame',
      template_id: 'bismillah_foyer',
      title: 'Bismillah Hall Frame',
      category: 'Frames',
      size: '16"×8"',
      w_mm: 406,
      h_mm: 203,
      price_inr: 899,
      price_led_inr: 1199,
      price_myr: 89,
      price_led_myr: 119,
      image: '/images/bismillah-foyer-frame.jpg',
      badge: 'Popular',
      active: 1
    },
    {
      id: 16,
      slug: 'masyaallah-entrance-plaque',
      template_id: 'custom_nameplate',
      title: 'MasyaAllah Flat Nameplate',
      category: 'Main Door',
      size: '14"×8"',
      w_mm: 355,
      h_mm: 203,
      price_inr: 899,
      price_led_inr: 1199,
      price_myr: 89,
      price_led_myr: 119,
      image: '/images/entrance-nameplate-led.jpg',
      badge: 'Main Door',
      active: 1
    },
    {
      id: 17,
      slug: 'nikah-eid-gift-stand',
      template_id: 'nikah_gift_stand',
      title: 'Nikah & Eid Gift Stand',
      category: 'Gifts',
      size: '6"×6"',
      w_mm: 152,
      h_mm: 152,
      price_inr: 499,
      price_led_inr: 749,
      price_myr: 49,
      price_led_myr: 74,
      image: '/images/nikah-gift-stand.jpg',
      badge: '₹499 Gift',
      active: 1
    },
    {
      id: 18,
      slug: 'zikr-3pc-triptych-white',
      template_id: 'bismillah_foyer',
      title: 'SubhanAllah · Alhamdulillah · Allahu Akbar (3-Pc)',
      category: 'Frames',
      size: '3× 10"×14"',
      w_mm: 254,
      h_mm: 355,
      price_inr: 1999,
      price_led_inr: 2599,
      price_myr: 199,
      price_led_myr: 259,
      image: '/images/subhanallah-triptych-white.jpg',
      badge: '3-Piece Set',
      active: 1
    },
    {
      id: 19,
      slug: 'mihrab-wall-feature',
      template_id: 'bismillah_foyer',
      title: 'Mihrab Prayer Corner Wall',
      category: 'Frames',
      size: '24"×36"',
      w_mm: 610,
      h_mm: 914,
      price_inr: 4999,
      price_led_inr: 6499,
      price_myr: 499,
      price_led_myr: 649,
      image: '/images/mihrab-wall-concept.jpg',
      badge: 'Full Wall',
      active: 1
    }
  ];

  /* Nameplate 6 Color Presets */
  const NAMEPLATE_PRESETS = {
    'teak-gold': {
      label: 'Teak & Gold',
      bg: '#242120',
      fg: '#E5BC70',
      border: '#8A5B2F',
      bandA: '#8E5A2B',
      bandB: '#B47B43',
      bandC: '#6B411C',
      crestBg: 'rgba(20, 15, 11, 0.48)',
      chain: '#D9AF67'
    },
    'white-black': {
      label: 'White & Black',
      bg: '#F6F4EF',
      fg: '#181615',
      border: '#1D1B1A',
      bandA: '#1D1B1A',
      bandB: '#312E2C',
      bandC: '#111010',
      crestBg: 'rgba(255, 255, 255, 0.10)',
      chain: '#3A3632'
    },
    'black-white': {
      label: 'Black & White',
      bg: '#171615',
      fg: '#F8F6F1',
      border: '#3D3935',
      bandA: '#151413',
      bandB: '#292725',
      bandC: '#0C0B0B',
      crestBg: 'rgba(255, 255, 255, 0.08)',
      chain: '#DFDBD3'
    },
    'emerald-gold': {
      label: 'Emerald & Gold',
      bg: '#0F3D2E',
      fg: '#E0B865',
      border: '#C89E4A',
      bandA: '#0B2E22',
      bandB: '#16523E',
      bandC: '#072018',
      crestBg: 'rgba(7, 28, 20, 0.50)',
      chain: '#E0B865'
    },
    'navy-gold': {
      label: 'Royal Navy & Gold',
      bg: '#12243A',
      fg: '#E0B865',
      border: '#C89E4A',
      bandA: '#0C1A2B',
      bandB: '#1B3452',
      bandC: '#08111D',
      crestBg: 'rgba(8, 17, 29, 0.52)',
      chain: '#E0B865'
    },
    'cream-walnut': {
      label: 'Cream & Walnut',
      bg: '#F5EFE4',
      fg: '#4A2E1B',
      border: '#5E3B23',
      bandA: '#5B3A24',
      bandB: '#774E32',
      bandC: '#3F2616',
      crestBg: 'rgba(245, 239, 228, 0.16)',
      chain: '#7D5538'
    }
  };

  const NAMEPLATE_SHAPES = {
    'wood-star': 'Wood & Star',
    'arch': 'Arch Door Plate',
    'modern-bar': 'Modern Clean Bar',
    'hanging-2part': 'Hanging 2-Part'
  };

  const NAMEPLATE_FONTS = {
    'bold-clean': 'Bold Clean',
    'classic-serif': 'Classic Serif',
    'royal-caps': 'Royal Caps'
  };

  const NAMEPLATE_SIZES = {
    '12x7': { label: '12"×7"', w_mm: 305, h_mm: 178, price_inr: 799, price_myr: 79 },
    '14x8': { label: '14"×8"', w_mm: 355, h_mm: 203, price_inr: 899, price_myr: 89 }
  };

  const ROOM_REFERENCES = {
    sofa: { label: 'Sofa · 7 ft', rule: 'Sofa · 7 ft (210 cm)' },
    console: { label: 'Hall Table · 4 ft', rule: 'Hall Table · 4 ft (120 cm)' },
    door: { label: 'Main Door · 3 ft', rule: 'Main Door · 3 ft (90 cm)' }
  };

  /* Bundle option metadata: crisp non-truncating short titles */
  const BUNDLE_MAIN_OPTIONS = [
    { slug: 'allah-muhammad-compact-999', shortTitle: 'Compact Pair (8"×8")' },
    { slug: 'allah-muhammad-pair', shortTitle: 'Teak & Gold Pair', image: '/images/allah-muhammad-night.jpg' },
    { slug: 'allah-muhammad-white-black', shortTitle: 'White & Black Pair' },
    { slug: 'allah-muhammad-black-white', shortTitle: 'Black & White Pair' },
    { slug: 'allah-muhammad-arch-white', shortTitle: 'Arched Cream Pair' },
    { slug: 'allah-muhammad-round-minimal', shortTitle: 'Round Frame Pair' }
  ];

  const BUNDLE_COMPANION_OPTIONS = [
    { slug: 'makkah-kaaba-single-999', shortTitle: 'Makkah Kaaba Single' },
    { slug: 'madinah-dome-single-999', shortTitle: 'Madinah Dome Single' },
    { slug: 'alhamdulillah-minimal-white', shortTitle: 'Alhamdulillah · White & Black' },
    { slug: 'bismillah-foyer-frame', shortTitle: 'Bismillah Hall Frame' },
    { slug: 'makkah-madinah-teak-gold', shortTitle: 'Makkah & Madinah Pair' },
    { slug: 'bismillah-door-strip', shortTitle: 'Bismillah Doorway Frame' }
  ];

  /* All 15 Wall Preview designs with pixel-verified tight frame crop coordinates (zero room clutter) */
  const WALL_PIECES = [
    {
      key: 'allah-muhammad-compact-999',
      shortLabel: 'Compact ₹999 Pair',
      label: 'Allah & Muhammad Compact Pair',
      dayImg: '/images/allah-muhammad-compact-999.jpg',
      nightImg: '/images/allah-muhammad-compact-999.jpg',
      matchSlug: 'allah-muhammad-compact-999',
      shape: 'rect',
      gapPct: 8,
      widthMult: 0.94,
      crop: { xPct: 29.8, yPct: 27.3, wPct: 40.2, hPct: 25.0, aspect: 2.14 },
      panels: [
        { xPct: 29.9, yPct: 27.4, wPct: 18.5, hPct: 24.8 },
        { xPct: 51.4, yPct: 27.4, wPct: 18.5, hPct: 24.8 }
      ]
    },
    {
      key: 'allah-muhammad-pair',
      shortLabel: 'Teak & Gold',
      label: 'Allah & Muhammad · Teak & Gold',
      dayImg: PAIR_DAY_IMG,
      nightImg: PAIR_NIGHT_IMG,
      matchSlug: 'allah-muhammad-pair',
      shape: 'rect',
      gapPct: 8,
      widthMult: 0.98,
      crop: { xPct: 13.1, yPct: 23.7, wPct: 73.8, hPct: 45.8, aspect: 2.15 },
      dayPanels: [
        { xPct: 16.4, yPct: 23.0, wPct: 31.5, hPct: 42.1 },
        { xPct: 51.9, yPct: 23.0, wPct: 31.5, hPct: 42.1 }
      ],
      nightPanels: [
        { xPct: 13.2, yPct: 23.8, wPct: 34.2, hPct: 45.6 },
        { xPct: 52.6, yPct: 23.8, wPct: 34.2, hPct: 45.6 }
      ]
    },
    {
      key: 'allah-muhammad-white-black',
      shortLabel: 'White & Black',
      label: 'Allah & Muhammad · White & Black',
      dayImg: '/images/allah-muhammad-white-black.jpg',
      nightImg: '/images/allah-muhammad-white-black.jpg',
      matchSlug: 'allah-muhammad-white-black',
      shape: 'rect',
      gapPct: 8,
      widthMult: 0.96,
      crop: { xPct: 18.1, yPct: 30.8, wPct: 63.6, hPct: 38.3, aspect: 2.21 },
      panels: [
        { xPct: 18.2, yPct: 30.9, wPct: 28.5, hPct: 38.1 },
        { xPct: 53.1, yPct: 30.9, wPct: 28.5, hPct: 38.1 }
      ]
    },
    {
      key: 'allah-muhammad-black-white',
      shortLabel: 'Black & White',
      label: 'Allah & Muhammad · Black & White',
      dayImg: '/images/allah-muhammad-black-white.jpg',
      nightImg: '/images/allah-muhammad-black-white.jpg',
      matchSlug: 'allah-muhammad-black-white',
      shape: 'rect',
      gapPct: 8,
      widthMult: 0.98,
      crop: { xPct: 13.0, yPct: 27.3, wPct: 73.9, hPct: 45.3, aspect: 2.17 },
      panels: [
        { xPct: 13.1, yPct: 27.4, wPct: 33.7, hPct: 45.1 },
        { xPct: 53.1, yPct: 27.4, wPct: 33.7, hPct: 45.1 }
      ]
    },
    {
      key: 'allah-muhammad-arch-white',
      shortLabel: 'Arched Pair',
      label: 'Allah & Muhammad · Arched Cream',
      dayImg: '/images/allah-muhammad-arch-white.jpg',
      nightImg: '/images/allah-muhammad-arch-white.jpg',
      matchSlug: 'allah-muhammad-arch-white',
      shape: 'arch',
      gapPct: 7,
      widthMult: 0.86,
      crop: { xPct: 21.0, yPct: 21.5, wPct: 57.7, hPct: 48.0, aspect: 1.60 },
      panels: [
        { xPct: 21.2, yPct: 21.7, wPct: 26.2, hPct: 47.6 },
        { xPct: 52.3, yPct: 21.7, wPct: 26.2, hPct: 47.6 }
      ]
    },
    {
      key: 'allah-muhammad-round-minimal',
      shortLabel: 'Round Pair',
      label: 'Allah & Muhammad · Round Frame',
      dayImg: '/images/allah-muhammad-round-minimal.jpg',
      nightImg: '/images/allah-muhammad-round-minimal.jpg',
      matchSlug: 'allah-muhammad-round-minimal',
      shape: 'circle',
      gapPct: 8,
      widthMult: 0.96,
      crop: { xPct: 14.5, yPct: 23.7, wPct: 70.9, hPct: 44.5, aspect: 2.12 },
      panels: [
        { xPct: 14.7, yPct: 23.9, wPct: 33.0, hPct: 44.0 },
        { xPct: 52.2, yPct: 23.9, wPct: 33.0, hPct: 44.0 }
      ]
    },
    {
      key: 'makkah-kaaba-single-999',
      shortLabel: 'Makkah Single',
      label: 'Makkah Kaaba Wall Frame',
      dayImg: '/images/makkah-kaaba-single-999.jpg',
      nightImg: '/images/makkah-kaaba-single-999.jpg',
      matchSlug: 'makkah-kaaba-single-999',
      shape: 'rect',
      gapPct: 0,
      widthMult: 0.48,
      crop: { xPct: 33.5, yPct: 15.4, wPct: 33.0, hPct: 57.2, aspect: 0.77 },
      panels: [
        { xPct: 33.5, yPct: 15.4, wPct: 33.0, hPct: 57.2 }
      ]
    },
    {
      key: 'madinah-dome-single-999',
      shortLabel: 'Madinah Single',
      label: 'Madinah Green Dome Frame',
      dayImg: '/images/madinah-dome-single-999.jpg',
      nightImg: '/images/madinah-dome-single-999.jpg',
      matchSlug: 'madinah-dome-single-999',
      shape: 'rect',
      gapPct: 0,
      widthMult: 0.46,
      crop: { xPct: 34.2, yPct: 17.5, wPct: 31.6, hPct: 57.9, aspect: 0.73 },
      panels: [
        { xPct: 34.2, yPct: 17.5, wPct: 31.6, hPct: 57.9 }
      ]
    },
    {
      key: 'makkah-madinah-white-black',
      shortLabel: 'Makkah & Madinah W/B',
      label: 'Makkah & Madinah · White & Black Pair',
      dayImg: '/images/makkah-madinah-white-black.jpg',
      nightImg: '/images/makkah-madinah-white-black.jpg',
      matchSlug: 'makkah-madinah-white-black',
      shape: 'rect',
      gapPct: 7,
      widthMult: 0.86,
      crop: { xPct: 21.5, yPct: 21.4, wPct: 57.0, hPct: 47.2, aspect: 1.61 },
      panels: [
        { xPct: 21.6, yPct: 21.5, wPct: 26.3, hPct: 47.0 },
        { xPct: 52.1, yPct: 21.5, wPct: 26.3, hPct: 47.0 }
      ]
    },
    {
      key: 'makkah-madinah-teak-gold',
      shortLabel: 'Makkah & Madinah',
      label: 'Makkah & Madinah · Teak & Gold Pair',
      dayImg: '/images/makkah-madinah-teak-gold.jpg',
      nightImg: '/images/makkah-madinah-teak-gold.jpg',
      matchSlug: 'makkah-madinah-teak-gold',
      shape: 'rect',
      gapPct: 7,
      widthMult: 0.88,
      crop: { xPct: 13.4, yPct: 18.8, wPct: 73.1, hPct: 59.8, aspect: 1.63 },
      panels: [
        { xPct: 13.5, yPct: 18.9, wPct: 33.9, hPct: 59.6 },
        { xPct: 52.5, yPct: 18.9, wPct: 33.9, hPct: 59.6 }
      ]
    },
    {
      key: 'subhanallah-compact-white',
      shortLabel: 'SubhanAllah',
      label: 'SubhanAllah · White & Black',
      dayImg: '/images/subhanallah-compact-white.jpg',
      nightImg: '/images/subhanallah-compact-white.jpg',
      matchSlug: 'subhanallah-compact-white',
      shape: 'rect',
      gapPct: 0,
      widthMult: 0.72,
      crop: { xPct: 29.5, yPct: 25.4, wPct: 41.0, hPct: 37.6, aspect: 1.45 },
      panels: [
        { xPct: 29.5, yPct: 25.4, wPct: 41.0, hPct: 37.6 }
      ]
    },
    {
      key: 'allahu-akbar-black-gold',
      shortLabel: 'Allahu Akbar',
      label: 'Allahu Akbar · Black & Gold',
      dayImg: '/images/allahu-akbar-black-gold.jpg',
      nightImg: '/images/allahu-akbar-black-gold.jpg',
      matchSlug: 'allahu-akbar-black-gold',
      shape: 'rect',
      gapPct: 0,
      widthMult: 0.74,
      crop: { xPct: 18.9, yPct: 18.7, wPct: 62.0, hPct: 57.6, aspect: 1.44 },
      panels: [
        { xPct: 18.9, yPct: 18.7, wPct: 62.0, hPct: 57.6 }
      ]
    },
    {
      key: 'alhamdulillah-minimal-white',
      shortLabel: 'Alhamdulillah',
      label: 'Alhamdulillah · White & Black',
      dayImg: '/images/alhamdulillah-minimal-white.jpg',
      nightImg: '/images/alhamdulillah-minimal-white.jpg',
      matchSlug: 'alhamdulillah-minimal-white',
      shape: 'rect',
      gapPct: 0,
      widthMult: 0.82,
      crop: { xPct: 19.9, yPct: 22.8, wPct: 60.3, hPct: 44.5, aspect: 1.81 },
      panels: [
        { xPct: 19.9, yPct: 22.8, wPct: 60.3, hPct: 44.5 }
      ]
    },
    {
      key: 'bismillah-door-strip',
      shortLabel: 'Bismillah Door',
      label: 'Bismillah Doorway Frame',
      dayImg: '/images/bismillah-door-strip.jpg',
      nightImg: '/images/bismillah-door-strip.jpg',
      matchSlug: 'bismillah-door-strip',
      shape: 'rect',
      gapPct: 0,
      widthMult: 0.84,
      crop: { xPct: 26.8, yPct: 28.6, wPct: 46.4, hPct: 31.1, aspect: 1.99 },
      panels: [
        { xPct: 26.8, yPct: 28.6, wPct: 46.4, hPct: 31.1 }
      ]
    },
    {
      key: 'zikr-3pc-triptych-white',
      shortLabel: 'Zikr 3-Pc Set',
      label: 'Zikr 3-Piece Wall Set',
      dayImg: '/images/subhanallah-triptych-white.jpg',
      nightImg: '/images/subhanallah-triptych-white.jpg',
      matchSlug: 'zikr-3pc-triptych-white',
      shape: 'rect',
      gapPct: 4.5,
      widthMult: 1.0,
      crop: { xPct: 17.1, yPct: 21.8, wPct: 65.8, hPct: 36.2, aspect: 2.42 },
      panels: [
        { xPct: 17.2, yPct: 21.9, wPct: 20.4, hPct: 36.0 },
        { xPct: 39.8, yPct: 21.9, wPct: 20.4, hPct: 36.0 },
        { xPct: 62.4, yPct: 21.9, wPct: 20.4, hPct: 36.0 }
      ]
    }
  ];

  const state = {
    settings: { ...FALLBACK_SETTINGS },
    products: [...FALLBACK_PRODUCTS],
    currency: 'INR',
    view: 'designs',
    category: 'Popular',
    curtainPct: 50,
    craftTab: 'front',
    lightbox: {
      product: null,
      night: false
    },
    nameplate: {
      shape: 'wood-star',
      blessing: 'مَا شَاءَ اللَّهُ',
      flatNo: 'B-402',
      familyName: 'BAITUL RAHMAN',
      subtitle: 'As Allah Wills · Bless This Home',
      showSubtitle: true,
      subtitleEdited: false,
      colorway: 'teak-gold',
      finishLabel: 'Teak & Gold',
      customBg: '#242120',
      customFg: '#E5BC70',
      font: 'bold-clean',
      sizeKey: '14x8',
      led: true
    },
    bundle: {
      mainSlug: 'allah-muhammad-compact-999',
      companionSlug: 'makkah-kaaba-single-999',
      ledOn: false,
      giftBox: false
    },
    wall: {
      scene: 'living',
      tone: '#F4EFE6',
      toneName: 'Cream Wall',
      userPhotoUrl: '',
      roomRef: 'sofa',
      pieceKey: 'allah-muhammad-compact-999',
      scale: 46,
      haloOn: true,
      dx: 0,
      dy: 0
    },
    drawer: {
      product: null,
      finish: 'Teak Wood & Gold',
      power: 'nonled',
      night: false
    },
    bag: [],
    booked: null
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(val) {
    return escapeHtml(val).replace(/'/g, '&#39;');
  }

  function showToast(message) {
    const el = $('storeToast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  function cleanPhone(raw) {
    return String(raw || '919840000000').replace(/[^\d]/g, '') || '919840000000';
  }

  function isStaticMode() {
    if (window.SALMA_STATIC_MODE === true) return true;
    if (window.__SALMA_STATIC_API__ && window.__SALMA_STATIC_API__.isStaticMode) return true;
    const host = String(window.location && window.location.hostname ? window.location.hostname : '').toLowerCase();
    const search = String(window.location && window.location.search ? window.location.search : '');
    if (/(?:^|[?&])static=1(?:&|$)/.test(search)) return true;
    if (host.endsWith('.github.io')) return true;
    return false;
  }

  function syncBuyerContactFields(nameVal, phoneVal) {
    const nameIds = ['cfgCustomer', 'npCustomerName', 'bundleCustomerName', 'bagCustomer'];
    const phoneIds = ['cfgPhone', 'npCustomerPhone', 'bundleCustomerPhone', 'bagPhone'];
    if (nameVal) {
      nameIds.forEach((id) => {
        const el = $(id);
        if (el && !el.value.trim()) el.value = nameVal;
      });
    }
    if (phoneVal) {
      phoneIds.forEach((id) => {
        const el = $(id);
        if (el && !el.value.trim()) el.value = phoneVal;
      });
    }
  }

  function validateBuyerContact(nameEl, phoneEl, fbEl) {
    const name = nameEl ? nameEl.value.trim() : '';
    const phone = phoneEl ? phoneEl.value.trim() : '';
    const digits = phone.replace(/\D/g, '');

    if (nameEl) nameEl.classList.remove('is-invalid');
    if (phoneEl) phoneEl.classList.remove('is-invalid');

    if (name.length < 2) {
      if (nameEl) {
        nameEl.classList.add('is-invalid');
        nameEl.focus();
        nameEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (fbEl) {
        fbEl.hidden = false;
        fbEl.className = 'cfg-feedback is-error';
        fbEl.textContent = 'Please enter your name and WhatsApp number (min 8 digits) to book.';
      }
      return null;
    }

    if (digits.length < 8) {
      if (phoneEl) {
        phoneEl.classList.add('is-invalid');
        phoneEl.focus();
        phoneEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (fbEl) {
        fbEl.hidden = false;
        fbEl.className = 'cfg-feedback is-error';
        fbEl.textContent = 'Please enter a valid WhatsApp number (at least 8 digits) so Salma can confirm your order.';
      }
      return null;
    }

    syncBuyerContactFields(name, phone);
    return { name, phone };
  }

  function buildWhatsAppUrl(text) {
    const phone = cleanPhone(state.settings.whatsapp_number || state.settings.whatsapp);
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  function formatMoney(amount, currency = state.currency) {
    const n = Math.round(Number(amount) || 0);
    if (currency === 'MYR') {
      return `RM ${n.toLocaleString('en-MY')}`;
    }
    return `₹${n.toLocaleString('en-IN')}`;
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#242120').replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function shadeHex(hex, delta) {
    const { r, g, b } = hexToRgb(hex);
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v + delta)));
    return '#' + [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('');
  }

  function hexWithAlpha(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function isLightColor(hex) {
    const { r, g, b } = hexToRgb(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 158;
  }

  function normalizeCategory(raw) {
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

  function isPairProduct(product) {
    if (!product) return false;
    const slug = String(product.slug || '').toLowerCase();
    const img = String(product.image || product.image_url || '').toLowerCase();
    return slug === 'allah-muhammad-pair' || img.includes('allah-muhammad-pair') || img.includes('allah-muhammad-night');
  }

  function getClassicPrice(product, currency = state.currency) {
    const inr = Number(product.price_inr ?? 999);
    const myr = Number(product.price_myr ?? Math.round(inr / 10));
    return currency === 'MYR' ? myr : inr;
  }

  function getLedPrice(product, currency = state.currency) {
    const classicInr = Number(product.price_inr ?? 999);
    const ledInr = Number(product.price_led_inr ?? (classicInr + 300));
    const classicMyr = Number(product.price_myr ?? Math.round(classicInr / 10));
    const ledMyr = Number(product.price_led_myr ?? (classicMyr + 30));
    return currency === 'MYR' ? ledMyr : ledInr;
  }

  function getPriceForPower(product, power, currency = state.currency) {
    const classic = getClassicPrice(product, currency);
    const led = getLedPrice(product, currency);
    const cordlessExtra = currency === 'MYR' ? 35 : 450;

    if (power === 'nonled') return classic;
    if (power === 'cordless') return led + cordlessExtra;
    return led;
  }

  function getPowerLabel(power) {
    if (power === 'cordless') return 'Cordless Battery LED';
    if (power === 'plug_in') return 'With Warm LED Light';
    return 'Without Light (Classic)';
  }

  function getAdvanceWord(currency = state.currency) {
    return currency === 'MYR' ? '50% DuitNow to Order' : '50% UPI to Order';
  }

  /* ========================================================================
     1. Settings & Currency Hydration
     ======================================================================== */

  function applySettings() {
    const s = state.settings;
    const announcement = String(s.announcement || '').trim() || FALLBACK_SETTINGS.announcement;
    const subline = String(s.hero_subline || '').trim() || FALLBACK_SETTINGS.hero_subline;

    $('announcementBar').textContent = state.currency === 'MYR'
      ? 'Most Frames Under RM 119 · Direct KL Shipping · 50% DuitNow'
      : announcement;

    $('heroHeadline').textContent = s.hero_headline || FALLBACK_SETTINGS.hero_headline;
    $('heroSubline').textContent = state.currency === 'MYR'
      ? 'Starts at RM 49 · Teak wood, dark felt & warm LED.'
      : subline;

    const specDelivery = $('heroSpecDelivery');
    if (specDelivery) {
      specDelivery.textContent = state.currency === 'MYR' ? '3 to 5 Day KL & MY Delivery' : '48 hr Chennai Delivery';
    }
    const mobileDelivery = $('heroMobileDelivery');
    if (mobileDelivery) {
      mobileDelivery.textContent = state.currency === 'MYR' ? '3 to 5 Day KL & MY Delivery' : '48 hr Chennai Delivery';
    }
    const mobileAdvance = $('heroMobileAdvance');
    if (mobileAdvance) {
      mobileAdvance.textContent = state.currency === 'MYR' ? '50% DuitNow' : '50% UPI';
    }
    const npEyebrow = $('npEyebrowText');
    if (npEyebrow) {
      npEyebrow.textContent = state.currency === 'MYR'
        ? 'Live Door Plate Studio · From RM 79'
        : 'Live Door Plate Studio · From ₹799';
    }

    document.querySelectorAll('.story-product-pill[data-story-inr]').forEach((el) => {
      el.textContent = state.currency === 'MYR' ? el.dataset.storyMyr : el.dataset.storyInr;
    });

    const underTab = $('tabUnder999');
    if (underTab) {
      underTab.textContent = state.currency === 'MYR' ? 'Under RM 99' : 'Under ₹999';
    }

    const wallMsg = 'Assalamu Alaikum Salma Designs! Please share frame sizes and prices for my home wall.';
    const waHref = buildWhatsAppUrl(wallMsg);
    $('headerWaBtn').href = waHref;
    $('heroWaBtn').href = waHref;
    $('mobileWaBtn').href = waHref;

    const workshopBtn = $('workshopWaBtn');
    if (workshopBtn) {
      workshopBtn.href = buildWhatsAppUrl(
        'Assalamu Alaikum Salma! I saw your Chennai workshop page and would like help picking a frame for my home.'
      );
    }

    const igRaw = String(s.instagram_handle || s.instagram || '@salmadesigns.chennai').replace(/^@/, '');
    const igLink = $('footerIgLink');
    igLink.href = `https://instagram.com/${encodeURIComponent(igRaw)}`;
    igLink.textContent = `Instagram @${igRaw}`;

    const fbRaw = String(s.facebook_page || s.facebook || 'SalmaDesignsChennai');
    const fbLink = $('footerFbLink');
    fbLink.href = fbRaw.startsWith('http') ? fbRaw : `https://facebook.com/search/top?q=${encodeURIComponent(fbRaw)}`;
    fbLink.textContent = 'Facebook';
  }

  function updateCurrencyUI() {
    document.querySelectorAll('.currency-switch button').forEach((btn) => {
      const active = btn.dataset.currency === state.currency;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    applySettings();
    renderProducts();
    renderNameplateStudio();
    renderBundleBuilder();
    renderBag();
    if (state.drawer.product) updateDrawerTotals();
  }

  /* ========================================================================
     2. Interactive Hero Daylight <-> Warm LED Drag Curtain
     ======================================================================== */

  function setCurtainSplit(pct, animate = false) {
    const clamped = Math.max(0, Math.min(100, pct));
    state.curtainPct = clamped;

    const stage = $('heroCurtain');
    const handle = $('curtainHandle');
    const badgeDay = $('curtainBadgeDay');
    const badgeNight = $('curtainBadgeNight');

    stage.classList.toggle('is-animating', animate);
    stage.style.setProperty('--split', `${clamped}%`);

    const rounded = Math.round(clamped);
    handle.setAttribute('aria-valuenow', String(rounded));
    handle.setAttribute(
      'aria-valuetext',
      rounded >= 95 ? 'Full daylight view' : rounded <= 5 ? 'Full warm LED view' : `${rounded}% split view`
    );

    badgeDay.style.opacity = clamped < 18 ? '0' : '1';
    badgeNight.style.opacity = clamped > 82 ? '0' : '1';

    document.querySelectorAll('.snap-btn').forEach((btn) => {
      const target = Number(btn.dataset.snap);
      btn.classList.toggle('is-active', Math.abs(target - clamped) < 6);
    });
  }

  function initHeroCurtain() {
    const stage = $('heroCurtain');
    const handle = $('curtainHandle');
    if (!stage || !handle) return;

    let dragging = false;
    let activePointerId = null;

    const updateFromClientX = (clientX, animate = false) => {
      const rect = stage.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setCurtainSplit(pct, animate);
    };

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      activePointerId = e.pointerId;
      stage.classList.add('is-dragging');
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (_) {}
      updateFromClientX(e.clientX, false);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      updateFromClientX(e.clientX, false);
    });

    const endDrag = (e) => {
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      dragging = false;
      activePointerId = null;
      stage.classList.remove('is-dragging');
    };

    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    handle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurtainSplit(state.curtainPct - 8, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurtainSplit(state.curtainPct + 8, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setCurtainSplit(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        setCurtainSplit(100, true);
      }
    });

    document.querySelectorAll('.snap-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        setCurtainSplit(Number(btn.dataset.snap), true);
      });
    });

    setCurtainSplit(50, false);
  }

  /* ========================================================================
     2B. Compact Workspace View Switcher (Zero-Endless-Scroll Navigation)
     ======================================================================== */

  function setWorkspaceView(view, shouldScroll = false) {
    const valid = ['designs', 'nameplate', 'wall', 'bundles', 'about'];
    const target = valid.includes(view) ? view : 'designs';
    state.view = target;

    document.querySelectorAll('[data-view-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.viewPanel !== target;
    });

    document.querySelectorAll('#workspaceBar .ws-tab').forEach((tab) => {
      const active = tab.dataset.view === target;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    document.querySelectorAll('.header-nav a[data-view-link]').forEach((link) => {
      link.classList.toggle('is-active', link.dataset.viewLink === target);
    });

    if (target === 'wall') {
      requestAnimationFrame(() => renderWallStudio());
    } else if (target === 'nameplate') {
      requestAnimationFrame(() => renderNameplateStudio());
    } else if (target === 'bundles') {
      requestAnimationFrame(() => renderBundleBuilder());
    }

    if (shouldScroll) {
      const bar = $('workspaceBar');
      if (bar) {
        const y = bar.getBoundingClientRect().top + window.scrollY - 68;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }
  }

  function setActiveCategory(cat) {
    state.category = cat || 'Popular';
    document.querySelectorAll('#categoryTabs .cat-tab').forEach((t) => {
      const active = t.dataset.cat === state.category;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderProducts();
  }

  /* ========================================================================
     3. 19-Design Volume Collection Grid
     ======================================================================== */

  function renderProducts() {
    const grid = $('productGrid');
    if (!grid) return;

    const activeAll = state.products.filter((p) => p.active !== 0 && p.active !== false);
    let visible;
    if (state.category === 'Popular') {
      visible = activeAll.slice(0, 6);
    } else if (state.category === 'All') {
      visible = activeAll;
    } else if (state.category === 'Under999') {
      visible = activeAll.filter((p) =>
        state.currency === 'MYR'
          ? getClassicPrice(p, 'MYR') <= 99
          : getClassicPrice(p, 'INR') <= 999
      );
    } else {
      visible = activeAll.filter((p) => normalizeCategory(p.category) === state.category);
    }

    const moreWrap = $('collectionMoreWrap');
    const moreBtn = $('btnShowAllDesigns');
    if (moreWrap && moreBtn) {
      const showMore = state.category === 'Popular' && activeAll.length > 6;
      moreWrap.hidden = !showMore;
      moreBtn.textContent = `Show all ${activeAll.length} designs`;
    }

    const allTab = document.querySelector('#categoryTabs .cat-tab[data-cat="All"]');
    if (allTab) allTab.textContent = `All (${activeAll.length})`;

    if (!visible.length) {
      grid.innerHTML = '<div class="empty-state">No frames in this section right now. Tap All to see every design.</div>';
      return;
    }

    grid.innerHTML = visible.map((p) => {
      const title = p.title || p.name || 'Wall Frame';
      const size = p.size || p.size_label || '';
      const basePrice = getClassicPrice(p);
      const ledPrice = getLedPrice(p);
      const ledExtra = Math.max(0, Math.round(ledPrice - basePrice));
      const badgeHtml = p.badge ? `<span class="product-badge">${escapeHtml(p.badge)}</span>` : '';
      const pair = isPairProduct(p);
      const baseImg = pair ? PAIR_DAY_IMG : (p.image || p.image_url || PAIR_NIGHT_IMG);
      const nightOverlay = pair
        ? `<img src="${PAIR_NIGHT_IMG}" alt="" class="img-night" width="1152" height="864" loading="lazy">`
        : '';

      return `
        <article class="product-card" data-product-id="${escapeAttr(p.id)}">
          <div class="product-media" data-open-id="${escapeAttr(p.id)}" role="button" tabindex="0" aria-label="View ${escapeAttr(title)}">
            <img src="${escapeAttr(baseImg)}" alt="${escapeAttr(title)}" width="1152" height="864" loading="lazy">
            ${nightOverlay}
            ${badgeHtml}
            <button type="button" class="product-zoom-btn" data-zoom-id="${escapeAttr(p.id)}" aria-label="Zoom ${escapeAttr(title)} full screen" title="View big photo">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
          <div class="product-meta">
            <div>
              <h3 class="product-title">${escapeHtml(title)}</h3>
              <div class="product-size">${escapeHtml(size)}</div>
            </div>
            <div class="product-foot">
              <div class="product-price-stack">
                <span class="product-price">${formatMoney(basePrice)}</span>
                ${ledExtra > 0 ? `<span class="product-led-note">+${formatMoney(ledExtra)} LED</span>` : ''}
              </div>
              <button type="button" class="configure-pill" data-open-id="${escapeAttr(p.id)}">View</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('.product-card[data-product-id]').forEach((card) => {
      const openHandler = () => {
        const prod = state.products.find((item) => String(item.id) === card.dataset.productId);
        if (prod) openDrawer(prod);
      };
      card.style.cursor = 'pointer';
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        openHandler();
      });
    });

    grid.querySelectorAll('button[data-zoom-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const prod = state.products.find((item) => String(item.id) === btn.dataset.zoomId);
        if (prod) openLightbox(prod, false);
      });
    });

    grid.querySelectorAll('button[data-open-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const prod = state.products.find((item) => String(item.id) === btn.dataset.openId);
        if (prod) openDrawer(prod);
      });
    });

    grid.querySelectorAll('.product-media[data-open-id]').forEach((el) => {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const prod = state.products.find((item) => String(item.id) === el.dataset.openId);
          if (prod) openDrawer(prod);
        }
      });
    });
  }

  /* ========================================================================
     4. Build Quality & Back-Side Switcher (#craft)
     ======================================================================== */

  function setCraftTab(tab) {
    state.craftTab = tab === 'backside' ? 'backside' : 'front';
    const isBack = state.craftTab === 'backside';
    const frame = $('craftFrame');
    if (frame) frame.dataset.view = state.craftTab;

    const frontPanel = $('craftPanelFront');
    const backPanel = $('craftPanelBack');
    if (frontPanel) frontPanel.hidden = isBack;
    if (backPanel) backPanel.hidden = !isBack;

    const caption = $('craftCaption');
    if (caption) {
      caption.textContent = isBack
        ? 'Back side · 2 keyhole hooks, battery pocket, foam corners & strong box'
        : 'Close-up · Fluted teak wood, dark felt & 3mm mirror gold acrylic';
    }

    document.querySelectorAll('.craft-tab').forEach((btn) => {
      const active = btn.dataset.craftTab === state.craftTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function initCraftSwitcher() {
    document.querySelectorAll('.craft-tab').forEach((btn) => {
      btn.addEventListener('click', () => setCraftTab(btn.dataset.craftTab));
    });
    setCraftTab('front');
  }

  /* ========================================================================
     5. SUPERCHARGED Custom Family Nameplate Studio (#nameplate-studio)
     ======================================================================== */

  function getActiveNameplatePalette() {
    const np = state.nameplate;
    if (np.colorway !== 'custom' && NAMEPLATE_PRESETS[np.colorway]) {
      return NAMEPLATE_PRESETS[np.colorway];
    }
    const bg = np.customBg || '#242120';
    const fg = np.customFg || '#E5BC70';
    const lightBg = isLightColor(bg);
    return {
      label: `Custom (${bg.toUpperCase()} / ${fg.toUpperCase()})`,
      bg,
      fg,
      border: lightBg ? fg : shadeHex(fg, -14),
      bandA: lightBg ? shadeHex(fg, -8) : shadeHex(bg, -14),
      bandB: lightBg ? shadeHex(fg, 16) : shadeHex(bg, 18),
      bandC: lightBg ? shadeHex(fg, -26) : shadeHex(bg, -28),
      crestBg: lightBg ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.34)',
      chain: fg
    };
  }

  function getNameplatePricing(currency = state.currency) {
    const sizeInfo = NAMEPLATE_SIZES[state.nameplate.sizeKey] || NAMEPLATE_SIZES['14x8'];
    const base = currency === 'MYR' ? sizeInfo.price_myr : sizeInfo.price_inr;
    const ledAdd = currency === 'MYR' ? 30 : 300;
    const total = state.nameplate.led ? base + ledAdd : base;
    return {
      sizeInfo,
      base,
      ledAdd,
      total,
      advance: Math.ceil(total * 0.5)
    };
  }

  function renderNameplateStudio() {
    const stage = $('npStage');
    if (!stage) return;

    const np = state.nameplate;
    const pal = getActiveNameplatePalette();
    const price = getNameplatePricing(state.currency);
    const advLabel = getAdvanceWord(state.currency);
    const shapeLabel = NAMEPLATE_SHAPES[np.shape] || 'Wood & Star';
    const fontLabel = NAMEPLATE_FONTS[np.font] || 'Bold Clean';

    stage.dataset.shape = np.shape;
    stage.dataset.colorway = np.colorway;
    stage.dataset.font = np.font;
    stage.classList.toggle('is-led-on', np.led);

    // Apply palette CSS variables (supports all 6 presets + any custom hex colors)
    stage.style.setProperty('--np-bg', pal.bg);
    stage.style.setProperty('--np-fg', pal.fg);
    stage.style.setProperty('--np-sub', hexWithAlpha(pal.fg, 0.84));
    stage.style.setProperty('--np-border', pal.border);
    stage.style.setProperty('--np-band-a', pal.bandA);
    stage.style.setProperty('--np-band-b', pal.bandB);
    stage.style.setProperty('--np-band-c', pal.bandC);
    stage.style.setProperty('--np-crest-bg', pal.crestBg);
    stage.style.setProperty('--np-rule', hexWithAlpha(pal.fg, 0.72));
    stage.style.setProperty('--np-inner-border', hexWithAlpha(pal.fg, 0.46));
    stage.style.setProperty('--np-chain', pal.chain);

    const blessingEl = $('npPreviewBlessing');
    const ruleEl = $('npPreviewRule');
    const hasBlessing = Boolean(np.blessing);
    blessingEl.hidden = !hasBlessing;
    ruleEl.hidden = !hasBlessing;
    if (hasBlessing) blessingEl.textContent = np.blessing;

    const flatText = (np.flatNo || '').trim() || 'B-402';
    const familyText = (np.familyName || '').trim() || 'BAITUL RAHMAN';
    const subText = (np.subtitle || '').trim();

    $('npPreviewFlat').textContent = flatText;
    $('npPreviewLowerFlat').textContent = flatText;
    $('npHangingLower').hidden = np.shape !== 'hanging-2part';

    const famEl = $('npPreviewFamily');
    famEl.textContent = familyText;
    famEl.classList.toggle('is-long', familyText.length > 16);

    const subEl = $('npPreviewSubtitle');
    const showSub = np.showSubtitle && Boolean(subText);
    subEl.hidden = !showSub;
    if (showSub) subEl.textContent = subText;

    $('npStageTag').textContent = `${price.sizeInfo.label} · ${shapeLabel} · ${pal.label} · ${np.led ? 'Warm LED' : 'Without Light'}`;
    const glowBtn = $('npPreviewGlowBtn');
    glowBtn.classList.toggle('is-on', np.led);
    glowBtn.setAttribute('aria-pressed', np.led ? 'true' : 'false');
    $('npPreviewGlowLabel').textContent = np.led ? 'Warm LED ON' : 'Daylight View';

    // Sync color pickers + hex labels (without fighting active color picker dialog)
    const bgInput = $('npCustomBgInput');
    const fgInput = $('npCustomFgInput');
    if (bgInput && bgInput.value.toLowerCase() !== pal.bg.toLowerCase()) bgInput.value = pal.bg;
    if (fgInput && fgInput.value.toLowerCase() !== pal.fg.toLowerCase()) fgInput.value = pal.fg;
    $('npCustomBgHex').textContent = pal.bg.toUpperCase();
    $('npCustomFgHex').textContent = pal.fg.toUpperCase();
    document.querySelectorAll('.np-color-picker-pill').forEach((pill) => {
      pill.classList.toggle('is-custom-active', np.colorway === 'custom');
    });

    // Prices
    const smallP = state.currency === 'MYR' ? NAMEPLATE_SIZES['12x7'].price_myr : NAMEPLATE_SIZES['12x7'].price_inr;
    const largeP = state.currency === 'MYR' ? NAMEPLATE_SIZES['14x8'].price_myr : NAMEPLATE_SIZES['14x8'].price_inr;
    $('npSizeSmallPrice').textContent = formatMoney(smallP);
    $('npSizeLargePrice').textContent = formatMoney(largeP);
    $('npLedDeltaTag').textContent = `+${formatMoney(price.ledAdd)}`;

    const ledBar = $('btnNpLedToggle');
    ledBar.classList.toggle('is-on', np.led);
    ledBar.setAttribute('aria-checked', np.led ? 'true' : 'false');
    $('npLedSwitch').classList.toggle('is-on', np.led);

    $('npSummaryLabel').textContent = `Custom ${price.sizeInfo.label} Nameplate (${np.led ? 'Warm LED' : 'Without Light'})`;
    $('npTotal').textContent = formatMoney(price.total);
    $('npAdvanceLabel').textContent = advLabel;
    $('npAdvance').textContent = formatMoney(price.advance);
    $('btnNpSave').textContent = state.currency === 'MYR' ? 'Book Order (50% DuitNow)' : 'Book Order (50% UPI)';

    // Active button states
    document.querySelectorAll('#npShapeGroup .np-shape-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.shape === np.shape);
    });
    document.querySelectorAll('#npBlessingGroup .np-pill').forEach((btn) => {
      btn.classList.toggle('is-active', (btn.dataset.blessing || '') === np.blessing);
    });
    document.querySelectorAll('#npColorGroup .np-color-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.colorway === np.colorway);
    });
    document.querySelectorAll('#npFontGroup .np-font-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.font === np.font);
    });
    document.querySelectorAll('#npSizeGroup .np-light-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.size === np.sizeKey);
    });

    const buyerName = $('npCustomerName') ? $('npCustomerName').value.trim() : '';
    const buyerPhone = $('npCustomerPhone') ? $('npCustomerPhone').value.trim() : '';
    const waLines = [
      `Assalamu Alaikum Salma Designs! I designed my Custom Family Nameplate (${price.sizeInfo.label}):`,
      `• Style: ${shapeLabel}`,
      `• Blessing: ${np.blessing || 'Name Only'}`,
      `• Flat / Door No.: ${flatText}`,
      `• Family Name: ${familyText}`,
      showSub ? `• Small Line: ${subText}` : null,
      `• Colors: ${pal.label}`,
      `• Font: ${fontLabel}`,
      `• Lighting: ${np.led ? 'Warm Yellow LED' : 'Without Light'}`,
      `• Total: ${formatMoney(price.total)} (${advLabel}: ${formatMoney(price.advance)})`,
      buyerName ? `• Name: ${buyerName}` : null,
      buyerPhone ? `• WhatsApp: ${buyerPhone}` : null
    ].filter(Boolean).join('\n');
    $('btnNpWhatsApp').href = buildWhatsAppUrl(waLines);

    syncWallCustomNameplate();
  }

  /* Canvas helper: rounded rectangle path */
  function traceRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  /* Canvas helper: Mihrab Arch door plate path */
  function traceArchPath(ctx, x, y, w, h, bottomRadius = 18) {
    const archR = w / 2;
    const archCenterY = y + archR * 0.86;
    ctx.beginPath();
    ctx.moveTo(x, y + h - bottomRadius);
    ctx.lineTo(x, archCenterY);
    ctx.ellipse(x + w / 2, archCenterY, w / 2, archR * 0.86, 0, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h - bottomRadius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - bottomRadius, y + h);
    ctx.lineTo(x + bottomRadius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - bottomRadius);
    ctx.closePath();
  }

  /* Canvas helper: draw text auto-fitted inside maxWidth */
  function drawFittedText(ctx, text, x, y, maxWidth, fontWeight, baseSize, fontFamily, letterSpacing = 0) {
    let size = baseSize;
    while (size > 16) {
      ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
      const rawW = ctx.measureText(text).width + Math.max(0, text.length - 1) * letterSpacing;
      if (rawW <= maxWidth) break;
      size -= 2;
    }
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (!letterSpacing) {
      ctx.fillText(text, x, y);
      return;
    }
    const chars = Array.from(text);
    const totalW = chars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0) + (chars.length - 1) * letterSpacing;
    let cursor = x - totalW / 2;
    const prevAlign = ctx.textAlign;
    ctx.textAlign = 'left';
    chars.forEach((ch) => {
      ctx.fillText(ch, cursor, y);
      cursor += ctx.measureText(ch).width + letterSpacing;
    });
    ctx.textAlign = prevAlign;
  }

  /* Reusable vector renderer for the buyer's custom nameplate (used in Nameplate PNG & Wall Preview PNG) */
  function drawCustomNameplateVector(ctx, cx, cy, targetW, np, pal, withLed) {
    const flatText = ((np.flatNo || '').trim() || 'B-402').toUpperCase();
    const familyText = ((np.familyName || '').trim() || 'BAITUL RAHMAN').toUpperCase();
    const subText = (np.subtitle || '').trim();
    const showSub = np.showSubtitle && Boolean(subText);
    const hasBlessing = Boolean(np.blessing);

    const primaryFont = np.font === 'classic-serif'
      ? '"Cormorant Garamond", Georgia, serif'
      : '"Plus Jakarta Sans", -apple-system, sans-serif';
    const flatFont = np.font === 'classic-serif' || np.font === 'royal-caps'
      ? '"Cormorant Garamond", Georgia, serif'
      : '"JetBrains Mono", monospace';
    const famSpacing = np.font === 'royal-caps' ? 9 : (np.font === 'classic-serif' ? 3 : 5);
    const flatSpacing = np.font === 'royal-caps' ? 10 : 6;

    const baseWidth = np.shape === 'arch' ? 540 : (np.shape === 'modern-bar' ? 880 : (np.shape === 'hanging-2part' ? 820 : 840));
    const scaleFactor = targetW / baseWidth;

    const drawTextStack = (tx, topY, boxH, maxW, includeFlat) => {
      const items = [];
      if (hasBlessing) items.push({ kind: 'blessing' });
      if (hasBlessing) items.push({ kind: 'rule' });
      if (includeFlat) items.push({ kind: 'flat' });
      items.push({ kind: 'family' });
      if (showSub) items.push({ kind: 'sub' });

      const heights = {
        blessing: np.shape === 'hanging-2part' ? 68 : 74,
        rule: 22,
        flat: 58,
        family: 52,
        sub: 32
      };
      const totalH = items.reduce((s, it) => s + heights[it.kind], 0);
      let y = topY + (boxH - totalH) / 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      items.forEach((it) => {
        const h = heights[it.kind];
        const midY = y + h / 2;
        if (it.kind === 'blessing') {
          ctx.fillStyle = pal.fg;
          ctx.font = '700 58px "Amiri", Georgia, serif';
          ctx.fillText(np.blessing, tx, midY);
        } else if (it.kind === 'rule') {
          const rGrad = ctx.createLinearGradient(tx - 75, midY, tx + 75, midY);
          rGrad.addColorStop(0, 'rgba(0,0,0,0)');
          rGrad.addColorStop(0.5, hexWithAlpha(pal.fg, 0.80));
          rGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rGrad;
          ctx.fillRect(tx - 75, midY - 1, 150, 2);
        } else if (it.kind === 'flat') {
          ctx.fillStyle = pal.fg;
          drawFittedText(ctx, flatText, tx, midY, maxW, '700', 50, flatFont, flatSpacing);
        } else if (it.kind === 'family') {
          ctx.fillStyle = pal.fg;
          const famSize = np.font === 'classic-serif' ? 44 : 38;
          drawFittedText(ctx, familyText, tx, midY, maxW, '700', famSize, primaryFont, famSpacing);
        } else if (it.kind === 'sub') {
          ctx.fillStyle = hexWithAlpha(pal.fg, 0.84);
          const subDisp = np.font === 'royal-caps' ? subText.toUpperCase() : subText;
          const subFont = np.font === 'classic-serif'
            ? 'italic 600 24px "Cormorant Garamond", Georgia, serif'
            : '500 19px "Plus Jakarta Sans", sans-serif';
          ctx.font = subFont;
          ctx.fillText(subDisp, tx, midY, maxW);
        }
        y += h;
      });
    };

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scaleFactor, scaleFactor);

    if (withLed) {
      const halo = ctx.createRadialGradient(0, 0, 80, 0, 0, baseWidth * 0.72);
      halo.addColorStop(0, 'rgba(246, 194, 102, 0.62)');
      halo.addColorStop(0.55, 'rgba(226, 156, 62, 0.25)');
      halo.addColorStop(1, 'rgba(226, 156, 62, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(-baseWidth, -baseWidth * 0.8, baseWidth * 2, baseWidth * 1.6);
    }

    ctx.save();
    ctx.shadowColor = withLed ? 'rgba(244, 189, 98, 0.48)' : 'rgba(18, 12, 6, 0.38)';
    ctx.shadowBlur = withLed ? 42 : 34;
    ctx.shadowOffsetY = withLed ? 12 : 16;

    if (np.shape === 'wood-star') {
      const pw = 840;
      const ph = 480;
      const px = -pw / 2;
      const py = -ph / 2;
      const bandW = Math.round(pw * 0.24);

      traceRoundRect(ctx, px, py, pw, ph, 22);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.restore();

      ctx.save();
      traceRoundRect(ctx, px, py, pw, ph, 22);
      ctx.clip();

      const stripeW = 14;
      for (let sx = px; sx < px + bandW; sx += stripeW) {
        const g = ctx.createLinearGradient(sx, py, sx + stripeW, py);
        g.addColorStop(0, pal.bandA);
        g.addColorStop(0.45, pal.bandB);
        g.addColorStop(0.75, pal.bandC);
        g.addColorStop(1, pal.bandA);
        ctx.fillStyle = g;
        ctx.fillRect(sx, py, stripeW, ph);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(px + bandW - 2, py, 2, ph);

      const scx = px + bandW / 2;
      const scy = 0;
      ctx.beginPath();
      ctx.arc(scx, scy, 44, 0, Math.PI * 2);
      ctx.fillStyle = pal.crestBg;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = pal.fg;
      ctx.stroke();

      ctx.save();
      ctx.translate(scx, scy);
      ctx.strokeStyle = pal.fg;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(-20, -20, 40, 40);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-20, -20, 40, 40);
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.fg;
      ctx.fill();
      ctx.restore();
      ctx.restore();

      traceRoundRect(ctx, px, py, pw, ph, 22);
      ctx.lineWidth = 5;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      drawTextStack(px + bandW + (pw - bandW) / 2, py + 24, ph - 48, pw - bandW - 76, true);
    } else if (np.shape === 'arch') {
      const pw = 540;
      const ph = 496;
      const px = -pw / 2;
      const py = -ph / 2;

      traceArchPath(ctx, px, py, pw, ph, 20);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.restore();

      traceArchPath(ctx, px, py, pw, ph, 20);
      ctx.lineWidth = 5;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      traceArchPath(ctx, px + 18, py + 18, pw - 36, ph - 36, 12);
      ctx.lineWidth = 2;
      ctx.strokeStyle = hexWithAlpha(pal.fg, 0.50);
      ctx.stroke();

      drawTextStack(0, py + 74, ph - 104, pw - 96, true);
    } else if (np.shape === 'modern-bar') {
      const pw = 880;
      const ph = 436;
      const px = -pw / 2;
      const py = -ph / 2;

      traceRoundRect(ctx, px, py, pw, ph, 16);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.restore();

      traceRoundRect(ctx, px, py, pw, ph, 16);
      ctx.lineWidth = 5;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      traceRoundRect(ctx, px + 16, py + 16, pw - 32, ph - 32, 9);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = hexWithAlpha(pal.fg, 0.56);
      ctx.stroke();

      traceRoundRect(ctx, px + 24, py + 24, pw - 48, ph - 48, 6);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = hexWithAlpha(pal.fg, 0.36);
      ctx.stroke();

      drawTextStack(0, py + 34, ph - 68, pw - 110, true);
    } else {
      const pw = 820;
      const ph = 330;
      const px = -pw / 2;
      const py = -235;

      traceRoundRect(ctx, px, py, pw, ph, 18);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.restore();

      traceRoundRect(ctx, px, py, pw, ph, 18);
      ctx.lineWidth = 5;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      traceRoundRect(ctx, px + 16, py + 16, pw - 32, ph - 32, 10);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = hexWithAlpha(pal.fg, 0.45);
      ctx.stroke();

      drawTextStack(0, py + 24, ph - 48, pw - 96, false);

      [-190, 190].forEach((chainX) => {
        ctx.strokeStyle = pal.chain;
        ctx.lineWidth = 4;
        traceRoundRect(ctx, chainX - 6, py + ph - 4, 12, 32, 6);
        ctx.stroke();
        traceRoundRect(ctx, chainX - 6, py + ph + 20, 12, 32, 6);
        ctx.stroke();
      });

      const lw = 540;
      const lh = 94;
      const lx = -lw / 2;
      const ly = py + ph + 46;

      ctx.save();
      ctx.shadowColor = withLed ? 'rgba(244, 189, 98, 0.36)' : 'rgba(18, 12, 6, 0.30)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
      traceRoundRect(ctx, lx, ly, lw, lh, 16);
      ctx.fillStyle = pal.bg;
      ctx.fill();
      ctx.restore();

      traceRoundRect(ctx, lx, ly, lw, lh, 16);
      ctx.lineWidth = 4;
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawFittedText(ctx, flatText, 0, ly + lh / 2 + 1, lw - 60, '700', 42, flatFont, flatSpacing + 2);
    }

    ctx.restore();
  }

  /* Export crisp 1200x720 Nameplate Preview PNG for WhatsApp sharing */
  async function downloadNameplatePng() {
    const btn = $('btnNpDownloadPng');
    if (btn) btn.disabled = true;

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const np = state.nameplate;
      const pal = getActiveNameplatePalette();
      const sizeInfo = NAMEPLATE_SIZES[np.sizeKey] || NAMEPLATE_SIZES['14x8'];
      const shapeLabel = NAMEPLATE_SHAPES[np.shape] || 'Wood & Star';
      const flatText = ((np.flatNo || '').trim() || 'B-402').toUpperCase();

      const W = 1200;
      const H = 720;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      if (np.led) {
        const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.46, 60, W * 0.5, H * 0.5, W * 0.68);
        bgGrad.addColorStop(0, '#2C231C');
        bgGrad.addColorStop(1, '#14100D');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, '#F3EDE3');
        bgGrad.addColorStop(1, '#E3D9C9');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      const targetW = np.shape === 'arch' ? 540 : (np.shape === 'modern-bar' ? 880 : (np.shape === 'hanging-2part' ? 820 : 840));
      drawCustomNameplateVector(ctx, W / 2, H / 2 - 16, targetW, np, pal, np.led);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillStyle = np.led ? 'rgba(245, 239, 230, 0.65)' : 'rgba(27, 23, 20, 0.56)';
      ctx.fillText(
        `Salma Designs · Chennai · ${sizeInfo.label} · ${shapeLabel} · ${pal.label}`,
        W / 2,
        H - 36
      );

      const safeFlat = flatText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'door-plate';
      const link = document.createElement('a');
      link.download = `salma-nameplate-${safeFlat}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Nameplate PNG saved. Ready to share on WhatsApp!');
    } catch (_) {
      showToast('Could not export PNG in this browser.');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function saveCustomNameplateRequest() {
    const btn = $('btnNpSave');
    const fb = $('npFeedback');
    const contact = validateBuyerContact($('npCustomerName'), $('npCustomerPhone'), fb);
    if (!contact) return;

    const np = state.nameplate;
    const pal = getActiveNameplatePalette();
    const shapeLabel = NAMEPLATE_SHAPES[np.shape] || 'Wood & Star';
    const fontLabel = NAMEPLATE_FONTS[np.font] || 'Bold Clean';
    const flatText = (np.flatNo || '').trim() || 'B-402';
    const familyText = (np.familyName || '').trim() || 'BAITUL RAHMAN';
    const subText = np.showSubtitle ? (np.subtitle || '').trim() : '';

    const currPrice = getNameplatePricing(state.currency);
    const inrPrice = getNameplatePricing('INR');
    const plaqueProd = state.products.find((p) => p.slug === 'masyaallah-entrance-plaque');

    const inscription = [np.blessing, flatText, familyText, subText].filter(Boolean).join(' · ');
    const colorwayValue = np.colorway === 'custom'
      ? `custom:${pal.bg}/${pal.fg}`
      : np.colorway;

    const payload = {
      customer_name: contact.name,
      phone: contact.phone,
      city: state.currency === 'MYR' ? 'Kuala Lumpur' : 'Chennai',
      product_id: plaqueProd && typeof plaqueProd.id === 'number' ? plaqueProd.id : null,
      product_name: `Custom Nameplate (${shapeLabel}) · ${flatText}`,
      template_id: 'custom_nameplate',
      flat_no: flatText,
      family_name: familyText,
      blessing: np.blessing || '',
      colorway: colorwayValue,
      w_mm: currPrice.sizeInfo.w_mm,
      h_mm: currPrice.sizeInfo.h_mm,
      size: currPrice.sizeInfo.label,
      finish: pal.label,
      power_mode: np.led ? 'With Warm LED Light' : 'Without Light (Classic)',
      total_amount: currPrice.total,
      total_inr: inrPrice.total,
      currency: state.currency,
      inscription,
      led_enabled: np.led ? 1 : 0,
      led_power: np.led ? 'plug_in' : 'none',
      stage: 'Inquiry',
      notes: `Style: ${shapeLabel} | Blessing: ${np.blessing || 'Name Only'} | Flat: ${flatText} | Family: ${familyText}${subText ? ` | Line: ${subText}` : ''} | Colors: ${pal.label} | Font: ${fontLabel}`,
      cad_params_json: {
        template_id: 'custom_nameplate',
        w_mm: currPrice.sizeInfo.w_mm,
        h_mm: currPrice.sizeInfo.h_mm,
        qty: 1,
        include_led: np.led,
        led_power: np.led ? 'plug_in' : 'none',
        flat_no: flatText,
        family_name: familyText,
        blessing: np.blessing || '',
        colorway: colorwayValue,
        shape: np.shape,
        font: np.font,
        subtitle: subText,
        bg_hex: pal.bg,
        fg_hex: pal.fg
      }
    };

    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Booking...';

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      const orderId = created.id || 'NEW';
      fb.hidden = false;
      fb.className = 'cfg-feedback is-pass';
      fb.textContent = `Order #${orderId} booked for ${contact.name} (${flatText} · ${familyText}).`;
      openOrderBookedModal({
        orderId,
        summary: `Custom ${currPrice.sizeInfo.label} Nameplate (${shapeLabel}) · ${flatText} · ${familyText}`,
        total: currPrice.total,
        currency: state.currency,
        customerName: contact.name,
        customerPhone: contact.phone,
        itemsDetail: `Custom Nameplate (${shapeLabel}, ${currPrice.sizeInfo.label}, ${pal.label}, ${np.led ? 'Warm LED' : 'Without Light'}): ${flatText} · ${familyText}`
      });
    } catch (_) {
      fb.hidden = false;
      fb.className = 'cfg-feedback is-error';
      fb.textContent = 'Could not reach server right now. Tap Order on WhatsApp to send directly.';
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function initNameplateStudio() {
    if (!$('npStage')) return;

    document.querySelectorAll('#npShapeGroup .np-shape-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.nameplate.shape = btn.dataset.shape;
        renderNameplateStudio();
      });
    });

    document.querySelectorAll('#npBlessingGroup .np-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.nameplate.blessing = btn.dataset.blessing || '';
        const suggestion = btn.dataset.suggest || '';
        if (!state.nameplate.subtitleEdited && suggestion) {
          state.nameplate.subtitle = suggestion;
          $('npSubtitleInput').value = suggestion;
        }
        renderNameplateStudio();
      });
    });

    $('npShowSubCheck').addEventListener('change', (e) => {
      state.nameplate.showSubtitle = Boolean(e.target.checked);
      renderNameplateStudio();
    });

    $('npFlatInput').addEventListener('input', (e) => {
      state.nameplate.flatNo = e.target.value;
      renderNameplateStudio();
    });

    $('npFamilyInput').addEventListener('input', (e) => {
      state.nameplate.familyName = e.target.value;
      renderNameplateStudio();
    });

    $('npSubtitleInput').addEventListener('input', (e) => {
      state.nameplate.subtitle = e.target.value;
      state.nameplate.subtitleEdited = true;
      renderNameplateStudio();
    });

    document.querySelectorAll('#npColorGroup .np-color-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.colorway;
        const pal = NAMEPLATE_PRESETS[key];
        state.nameplate.colorway = key;
        state.nameplate.finishLabel = btn.dataset.finish;
        if (pal) {
          state.nameplate.customBg = pal.bg;
          state.nameplate.customFg = pal.fg;
        }
        renderNameplateStudio();
      });
    });

    $('npCustomBgInput').addEventListener('input', (e) => {
      state.nameplate.colorway = 'custom';
      state.nameplate.customBg = e.target.value;
      renderNameplateStudio();
    });

    $('npCustomFgInput').addEventListener('input', (e) => {
      state.nameplate.colorway = 'custom';
      state.nameplate.customFg = e.target.value;
      renderNameplateStudio();
    });

    document.querySelectorAll('#npFontGroup .np-font-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.nameplate.font = btn.dataset.font;
        renderNameplateStudio();
      });
    });

    document.querySelectorAll('#npSizeGroup .np-light-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.nameplate.sizeKey = btn.dataset.size;
        renderNameplateStudio();
      });
    });

    const toggleLed = () => {
      state.nameplate.led = !state.nameplate.led;
      renderNameplateStudio();
    };
    $('btnNpLedToggle').addEventListener('click', toggleLed);
    $('npPreviewGlowBtn').addEventListener('click', toggleLed);

    $('btnNpDownloadPng').addEventListener('click', downloadNameplatePng);
    $('btnNpTryOnDoor').addEventListener('click', tryNameplateOnRealDoor);
    $('btnNpAddBag').addEventListener('click', addNameplateToBag);
    $('btnNpSave').addEventListener('click', saveCustomNameplateRequest);
    ['npCustomerName', 'npCustomerPhone'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        el.classList.remove('is-invalid');
        renderNameplateStudio();
      });
    });

    renderNameplateStudio();
  }

  /* ========================================================================
     6. Combo Sets — Save 12% (#bundle-builder)
     ======================================================================== */

  function resolveBundleItem(opt, currency = state.currency) {
    const live =
      state.products.find((p) => p.slug === opt.slug) ||
      FALLBACK_PRODUCTS.find((p) => p.slug === opt.slug) ||
      {};
    const classicInr = Number(live.price_inr ?? 999);
    const ledInr = Number(live.price_led_inr ?? (classicInr + 300));
    const classicMyr = Number(live.price_myr ?? Math.round(classicInr / 10));
    const ledMyr = Number(live.price_led_myr ?? (classicMyr + 30));
    const activeInr = state.bundle.ledOn ? ledInr : classicInr;
    const activeMyr = state.bundle.ledOn ? ledMyr : classicMyr;

    return {
      ...opt,
      shortTitle: opt.shortTitle || live.title || live.name || 'Wall Frame',
      size: live.size || live.size_label || '10"×10"',
      image: opt.image || live.image || live.image_url || PAIR_NIGHT_IMG,
      product_id: typeof live.id === 'number' ? live.id : null,
      template_id: live.template_id || 'allah_muhammad_pair',
      w_mm: Number(live.w_mm) || 254,
      h_mm: Number(live.h_mm) || 254,
      classicPrice: currency === 'MYR' ? classicMyr : classicInr,
      ledPrice: currency === 'MYR' ? ledMyr : ledInr,
      price: currency === 'MYR' ? activeMyr : activeInr
    };
  }

  function computeBundlePricing(currency = state.currency) {
    const mainOpt = BUNDLE_MAIN_OPTIONS.find((o) => o.slug === state.bundle.mainSlug) || BUNDLE_MAIN_OPTIONS[0];
    const compOpt = BUNDLE_COMPANION_OPTIONS.find((o) => o.slug === state.bundle.companionSlug) || BUNDLE_COMPANION_OPTIONS[0];
    const main = resolveBundleItem(mainOpt, currency);
    const comp = resolveBundleItem(compOpt, currency);
    const regular = main.price + comp.price;
    const savings = Math.round(regular * 0.12);
    const ledDeltaBoth = Math.max(0, (main.ledPrice - main.classicPrice) + (comp.ledPrice - comp.classicPrice));
    const giftUnit = currency === 'MYR' ? 20 : 250;
    const giftCost = state.bundle.giftBox ? giftUnit : 0;
    const total = regular - savings + giftCost;
    const advance = Math.ceil(total * 0.5);
    return { main, comp, regular, savings, ledDeltaBoth, giftUnit, giftCost, total, advance };
  }

  function renderBundleBuilder() {
    const mainList = $('bundleMainList');
    const compList = $('bundleCompanionList');
    if (!mainList || !compList) return;

    mainList.innerHTML = BUNDLE_MAIN_OPTIONS.map((opt) => {
      const item = resolveBundleItem(opt);
      const active = opt.slug === state.bundle.mainSlug;
      return `
        <button type="button" class="bundle-option${active ? ' is-active' : ''}" role="radio" aria-checked="${active}" data-bundle-main="${escapeAttr(opt.slug)}">
          <span class="bundle-option-thumb">
            <img src="${escapeAttr(item.image)}" alt="" width="112" height="84" loading="lazy">
          </span>
          <span class="bundle-option-info">
            <strong>${escapeHtml(item.shortTitle)}</strong>
            <small>${escapeHtml(item.size)}</small>
          </span>
          <span class="bundle-option-price">${formatMoney(item.price)}</span>
        </button>
      `;
    }).join('');

    compList.innerHTML = BUNDLE_COMPANION_OPTIONS.map((opt) => {
      const item = resolveBundleItem(opt);
      const active = opt.slug === state.bundle.companionSlug;
      return `
        <button type="button" class="bundle-option${active ? ' is-active' : ''}" role="radio" aria-checked="${active}" data-bundle-comp="${escapeAttr(opt.slug)}">
          <span class="bundle-option-thumb">
            <img src="${escapeAttr(item.image)}" alt="" width="112" height="84" loading="lazy">
          </span>
          <span class="bundle-option-info">
            <strong>${escapeHtml(item.shortTitle)}</strong>
            <small>${escapeHtml(item.size)}</small>
          </span>
          <span class="bundle-option-price">${formatMoney(item.price)}</span>
        </button>
      `;
    }).join('');

    mainList.querySelectorAll('[data-bundle-main]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bundle.mainSlug = btn.dataset.bundleMain;
        renderBundleBuilder();
      });
    });

    compList.querySelectorAll('[data-bundle-comp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bundle.companionSlug = btn.dataset.bundleComp;
        renderBundleBuilder();
      });
    });

    const calc = computeBundlePricing(state.currency);
    const advLabel = getAdvanceWord(state.currency);

    $('bundleMainImg').src = calc.main.image;
    $('bundleMainImg').alt = calc.main.shortTitle;
    $('bundleMainTitle').textContent = calc.main.shortTitle;
    $('bundleMainMeta').textContent = calc.main.size;

    $('bundleCompImg').src = calc.comp.image;
    $('bundleCompImg').alt = calc.comp.shortTitle;
    $('bundleCompTitle').textContent = calc.comp.shortTitle;
    $('bundleCompMeta').textContent = calc.comp.size;

    const ledBtn = $('btnBundleLed');
    ledBtn.classList.toggle('is-on', state.bundle.ledOn);
    ledBtn.setAttribute('aria-checked', state.bundle.ledOn ? 'true' : 'false');
    $('bundleLedSwitch').classList.toggle('is-on', state.bundle.ledOn);
    $('bundleLedDelta').textContent = `+${formatMoney(calc.ledDeltaBoth)}`;

    const giftBtn = $('btnBundleGift');
    giftBtn.classList.toggle('is-on', state.bundle.giftBox);
    giftBtn.setAttribute('aria-checked', state.bundle.giftBox ? 'true' : 'false');
    $('bundleGiftSwitch').classList.toggle('is-on', state.bundle.giftBox);
    $('bundleGiftDelta').textContent = `+${formatMoney(calc.giftUnit)}`;
    $('bundleGiftPill').hidden = !state.bundle.giftBox;

    $('bundleRegularTotal').textContent = formatMoney(calc.regular);
    $('bundleSavings').textContent = `-${formatMoney(calc.savings)}`;
    $('bundleGiftRow').hidden = !state.bundle.giftBox;
    $('bundleGiftCost').textContent = `+${formatMoney(calc.giftUnit)}`;
    $('bundleTotalLabel').textContent = state.bundle.ledOn
      ? 'Combo Total (With Warm LED)'
      : 'Combo Total (Without Light)';
    $('bundleFinalTotal').textContent = formatMoney(calc.total);
    $('bundleAdvanceLabel').textContent = advLabel;
    $('bundleAdvance').textContent = formatMoney(calc.advance);
    $('btnBundleLock').textContent = state.currency === 'MYR' ? 'Book Combo (50% DuitNow)' : 'Book Combo (50% UPI)';

    const buyerName = $('bundleCustomerName') ? $('bundleCustomerName').value.trim() : '';
    const buyerPhone = $('bundleCustomerPhone') ? $('bundleCustomerPhone').value.trim() : '';
    const waLines = [
      'Assalamu Alaikum Salma Designs! I want to order a Combo Set (Save 12%):',
      `• Main Pair: ${calc.main.shortTitle} (${calc.main.size})`,
      `• Second Piece: ${calc.comp.shortTitle} (${calc.comp.size})`,
      `• Lighting: ${state.bundle.ledOn ? 'Warm Yellow LED on both' : 'Without Light (Classic)'}`,
      state.bundle.giftBox ? `• Add-on: Nikah / Housewarming Gift Box + Dua Card (+${formatMoney(calc.giftUnit)})` : null,
      `• Regular Total: ${formatMoney(calc.regular)}`,
      `• 12% Combo Savings: -${formatMoney(calc.savings)}`,
      `• Combo Total: ${formatMoney(calc.total)} (${advLabel}: ${formatMoney(calc.advance)})`,
      buyerName ? `• Name: ${buyerName}` : null,
      buyerPhone ? `• WhatsApp: ${buyerPhone}` : null
    ].filter(Boolean).join('\n');
    $('btnBundleWhatsApp').href = buildWhatsAppUrl(waLines);
  }

  async function lockBundleOrder() {
    const btn = $('btnBundleLock');
    const fb = $('bundleFeedback');
    const contact = validateBuyerContact($('bundleCustomerName'), $('bundleCustomerPhone'), fb);
    if (!contact) return;

    const calcCurr = computeBundlePricing(state.currency);
    const calcInr = computeBundlePricing('INR');

    const giftNote = state.bundle.giftBox ? ' + Nikah/Housewarming Gift Box & Card' : '';
    const payload = {
      customer_name: contact.name,
      phone: contact.phone,
      city: state.currency === 'MYR' ? 'Kuala Lumpur' : 'Chennai',
      product_id: calcCurr.main.product_id,
      product_name: `Combo (12% Off): ${calcCurr.main.shortTitle} + ${calcCurr.comp.shortTitle}`,
      template_id: calcCurr.main.template_id,
      w_mm: calcCurr.main.w_mm,
      h_mm: calcCurr.main.h_mm,
      qty: 2,
      size: `${calcCurr.main.size} + ${calcCurr.comp.size}`,
      finish: 'Matched Combo Set',
      power_mode: state.bundle.ledOn ? 'With Warm LED Light' : 'Without Light (Classic)',
      total_amount: calcCurr.total,
      total_inr: calcInr.total,
      currency: state.currency,
      led_enabled: state.bundle.ledOn ? 1 : 0,
      led_power: state.bundle.ledOn ? 'plug_in' : 'none',
      stage: 'Inquiry',
      notes: `Combo Set (Save 12%: -${formatMoney(calcCurr.savings)}) | Main: ${calcCurr.main.shortTitle} | Second: ${calcCurr.comp.shortTitle}${giftNote}`
    };

    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Booking...';

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      const orderId = created.id || 'NEW';
      fb.hidden = false;
      fb.className = 'cfg-feedback is-pass';
      fb.textContent = `Combo order #${orderId} booked for ${contact.name} (12% off applied).`;
      openOrderBookedModal({
        orderId,
        summary: `Combo Set (12% Off): ${calcCurr.main.shortTitle} + ${calcCurr.comp.shortTitle}`,
        total: calcCurr.total,
        currency: state.currency,
        customerName: contact.name,
        customerPhone: contact.phone,
        itemsDetail: `Combo Set (12% Off): ${calcCurr.main.shortTitle} + ${calcCurr.comp.shortTitle} (${state.bundle.ledOn ? 'With Warm LED' : 'Without Light'}${giftNote})`
      });
    } catch (_) {
      fb.hidden = false;
      fb.className = 'cfg-feedback is-error';
      fb.textContent = 'Could not reach server right now. Tap Order on WhatsApp to send directly.';
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function initBundleBuilder() {
    if (!$('bundleMainList')) return;
    $('btnBundleLed').addEventListener('click', () => {
      state.bundle.ledOn = !state.bundle.ledOn;
      renderBundleBuilder();
    });
    $('btnBundleGift').addEventListener('click', () => {
      state.bundle.giftBox = !state.bundle.giftBox;
      renderBundleBuilder();
    });
    $('btnBundleAddBag').addEventListener('click', addBundleToBag);
    $('btnBundleLock').addEventListener('click', lockBundleOrder);
    ['bundleCustomerName', 'bundleCustomerPhone'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        el.classList.remove('is-invalid');
        renderBundleBuilder();
      });
    });
    renderBundleBuilder();
  }

  /* ========================================================================
     7. UPGRADED "See It On Your Wall" Real-Room Photo Preview 2.0 (#wall-preview)
     ======================================================================== */

  function getWallPieceMeta(key) {
    if (key === 'custom-nameplate') {
      const flat = (state.nameplate.flatNo || '').trim() || 'B-402';
      const fam = (state.nameplate.familyName || '').trim() || 'BAITUL RAHMAN';
      return {
        key: 'custom-nameplate',
        shortLabel: 'My Custom Nameplate',
        label: `Custom Nameplate (${flat} · ${fam})`,
        dayImg: '/images/entrance-nameplate-led.jpg',
        nightImg: '/images/entrance-nameplate-led.jpg',
        matchSlug: 'masyaallah-entrance-plaque',
        isCustomNameplate: true
      };
    }
    return WALL_PIECES.find((p) => p.key === key) || WALL_PIECES[0];
  }

  function getWallScaleDescriptor(val) {
    if (val < 34) return { code: 'Small', label: 'Small · Compact Wall' };
    if (val > 66) return { code: 'Large', label: 'Large · Wide Hall Wall' };
    return { code: 'Medium', label: 'Medium · Living Hall' };
  }

  function syncWallCustomNameplate() {
    const unit = $('wallNameplateUnit');
    if (!unit) return;

    const np = state.nameplate;
    const pal = getActiveNameplatePalette();
    const flatText = (np.flatNo || '').trim() || 'B-402';
    const familyText = (np.familyName || '').trim() || 'BAITUL RAHMAN';
    const subText = (np.subtitle || '').trim();
    const hasBlessing = Boolean(np.blessing);
    const showSub = np.showSubtitle && Boolean(subText);

    unit.dataset.shape = np.shape;
    unit.dataset.font = np.font;
    unit.style.setProperty('--np-bg', pal.bg);
    unit.style.setProperty('--np-fg', pal.fg);
    unit.style.setProperty('--np-sub', hexWithAlpha(pal.fg, 0.84));
    unit.style.setProperty('--np-border', pal.border);
    unit.style.setProperty('--np-band-a', pal.bandA);
    unit.style.setProperty('--np-band-b', pal.bandB);
    unit.style.setProperty('--np-band-c', pal.bandC);
    unit.style.setProperty('--np-crest-bg', pal.crestBg);
    unit.style.setProperty('--np-rule', hexWithAlpha(pal.fg, 0.72));
    unit.style.setProperty('--np-inner-border', hexWithAlpha(pal.fg, 0.46));
    unit.style.setProperty('--np-chain', pal.chain);

    const blessEl = $('wallNpBlessing');
    const ruleEl = $('wallNpRule');
    blessEl.hidden = !hasBlessing;
    ruleEl.hidden = !hasBlessing;
    if (hasBlessing) blessEl.textContent = np.blessing;

    $('wallNpFlat').textContent = flatText;
    $('wallNpLowerFlat').textContent = flatText;
    $('wallNpLower').hidden = np.shape !== 'hanging-2part';

    const famEl = $('wallNpFamily');
    famEl.textContent = familyText;
    famEl.classList.toggle('is-long', familyText.length > 16);

    const subEl = $('wallNpSubtitle');
    subEl.hidden = !showSub;
    if (showSub) subEl.textContent = subText;

    // Also update live custom-nameplate mini-swatch in thumbnail strip if rendered
    const thumbSwatch = $('wallCustomNpSwatch');
    if (thumbSwatch) {
      thumbSwatch.style.background = pal.bg;
      thumbSwatch.style.color = pal.fg;
      thumbSwatch.style.borderColor = pal.border;
      const flatMini = thumbSwatch.querySelector('small');
      const famMini = thumbSwatch.querySelector('strong');
      if (flatMini) flatMini.textContent = flatText;
      if (famMini) famMini.textContent = familyText;
    }

    if (state.wall.pieceKey === 'custom-nameplate') {
      const pickedEl = $('wallPickedName');
      if (pickedEl) pickedEl.textContent = `Custom: ${flatText} · ${familyText}`;
    }
  }

  function tryNameplateOnRealDoor() {
    state.wall.scene = 'door';
    state.wall.pieceKey = 'custom-nameplate';
    state.wall.haloOn = state.nameplate.led;
    state.wall.scale = 44;
    state.wall.dx = 0;
    state.wall.dy = 0;
    const range = $('wallScaleRange');
    if (range) range.value = '44';
    renderWallStudio();
    const section = $('wall-preview');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast('Showing your custom family nameplate beside a real teak door!');
  }

  function getWallPiecePanels(piece, haloOn) {
    if (piece.dayPanels && piece.nightPanels) {
      return haloOn ? piece.nightPanels : piece.dayPanels;
    }
    if (Array.isArray(piece.panels) && piece.panels.length) {
      return piece.panels;
    }
    if (piece.crop) {
      return [piece.crop];
    }
    return [{ xPct: 0, yPct: 0, wPct: 100, hPct: 100 }];
  }

  function renderWallThumbStrip() {
    const strip = $('wallPiecePicker');
    if (!strip) return;

    const pal = getActiveNameplatePalette();
    const blessText = (state.nameplate.blessing || '').trim();
    const flatText = (state.nameplate.flatNo || '').trim() || 'B-402';
    const familyText = (state.nameplate.familyName || '').trim() || 'BAITUL RAHMAN';
    const customActive = state.wall.pieceKey === 'custom-nameplate';

    const customTileHtml = `
      <button type="button" class="wall-thumb-btn is-custom-np${customActive ? ' is-active' : ''}" data-piece="custom-nameplate">
        <span class="wall-thumb-custom-swatch" id="wallCustomNpSwatch" style="background:${escapeAttr(pal.bg)};color:${escapeAttr(pal.fg)};border-color:${escapeAttr(pal.border)};">
          ${blessText ? `<em dir="rtl" lang="ar">${escapeHtml(blessText)}</em>` : ''}
          <small>${escapeHtml(flatText)}</small>
          <strong>${escapeHtml(familyText)}</strong>
        </span>
        <span>My Nameplate</span>
      </button>
    `;

    strip.innerHTML = customTileHtml + WALL_PIECES.map((item) => {
      const active = item.key === state.wall.pieceKey;
      return `
        <button type="button" class="wall-thumb-btn${active ? ' is-active' : ''}" data-piece="${escapeAttr(item.key)}">
          <img src="${escapeAttr(item.nightImg)}" alt="${escapeAttr(item.shortLabel)}" width="160" height="120" loading="lazy">
          <span>${escapeHtml(item.shortLabel)}</span>
        </button>
      `;
    }).join('');

    strip.querySelectorAll('.wall-thumb-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wall.pieceKey = btn.dataset.piece;
        if (
          (state.wall.pieceKey === 'custom-nameplate' || state.wall.pieceKey === 'bismillah-door-strip') &&
          !(state.wall.scene === 'upload' && state.wall.userPhotoUrl)
        ) {
          state.wall.scene = 'door';
          state.wall.dx = 0;
          state.wall.dy = 0;
          state.wall.scale = Math.min(state.wall.scale, 48);
          const range = $('wallScaleRange');
          if (range) range.value = String(state.wall.scale);
        }
        renderWallStudio();
      });
    });
  }

  function renderWallFramesStage(piece, haloOn) {
    const stage = $('wallFramesStage');
    if (!stage) return;

    const imgSrc = haloOn ? piece.nightImg : piece.dayImg;
    const renderKey = `${piece.key}|${haloOn ? '1' : '0'}`;
    if (stage.dataset.renderKey === renderKey) return;
    stage.dataset.renderKey = renderKey;

    const panels = getWallPiecePanels(piece, haloOn);
    const shape = piece.shape || 'rect';
    const gapPct = Number(piece.gapPct || 0);
    const groupW = Math.round((piece.widthMult || 0.85) * 100);

    stage.style.setProperty('--wall-cols', String(panels.length));
    stage.style.setProperty('--wall-gap', `${gapPct}%`);
    stage.style.setProperty('--wall-group-w', `${groupW}%`);

    stage.innerHTML = panels.map((p, idx) => {
      const aspect = ((p.wPct * 4) / (p.hPct * 3)).toFixed(4);
      const imgW = (10000 / p.wPct).toFixed(3);
      const imgH = (10000 / p.hPct).toFixed(3);
      const imgLeft = (-((p.xPct / p.wPct) * 100)).toFixed(3);
      const imgTop = (-((p.yPct / p.hPct) * 100)).toFixed(3);
      const panelAlt = panels.length > 1
        ? `${piece.label} panel ${idx + 1}`
        : `${piece.label} on wall`;

      return `
        <div class="wall-frame-unit" data-shape="${escapeAttr(shape)}">
          <div class="wall-halo" aria-hidden="true"></div>
          <div class="wall-piece-frame" style="aspect-ratio:${aspect};">
            <img
              src="${escapeAttr(imgSrc)}"
              alt="${escapeAttr(panelAlt)}"
              class="wall-crop-img"
              style="width:${imgW}%;height:${imgH}%;left:${imgLeft}%;top:${imgTop}%;"
              draggable="false"
            >
          </div>
        </div>
      `;
    }).join('');
  }

  function renderWallStudio() {
    const w = state.wall;
    const piece = getWallPieceMeta(w.pieceKey);
    const sceneMeta = ROOM_SCENES[w.scene] || ROOM_SCENES.living;
    const canvas = $('wallCanvas');
    const pieceEl = $('wallPiece');
    const userBg = $('wallUserBg');
    const scaleDesc = getWallScaleDescriptor(w.scale);

    const isPhotoScene = w.scene === 'living' || w.scene === 'door' || (w.scene === 'upload' && Boolean(w.userPhotoUrl));
    const widthPct = w.scene === 'door'
      ? (18 + (w.scale / 100) * 20)   // 18% to 38% on left corridor wall beside teak door
      : (34 + (w.scale / 100) * 38);  // 34% to 72% above living sofa or painted wall

    const refMeta = ROOM_REFERENCES[w.roomRef] || ROOM_REFERENCES.sofa;
    canvas.dataset.scene = w.scene;
    canvas.style.setProperty('--wall-color', w.tone);
    canvas.style.setProperty('--piece-scale', `${widthPct.toFixed(1)}%`);
    canvas.style.setProperty('--anchor-x', `${sceneMeta.anchorX}%`);
    canvas.style.setProperty('--anchor-y', `${sceneMeta.anchorY}%`);
    canvas.classList.toggle('is-halo-on', w.haloOn);
    canvas.classList.toggle('is-dark-wall', w.scene === 'painted' && w.tone.toLowerCase() === '#2b2520');
    canvas.classList.toggle('is-photo-scene', isPhotoScene);
    canvas.classList.toggle('has-user-photo', w.scene === 'upload' && Boolean(w.userPhotoUrl));

    // Backdrop image management
    if (w.scene === 'living' || w.scene === 'door') {
      if (userBg.getAttribute('src') !== sceneMeta.img) {
        userBg.src = sceneMeta.img;
      }
      userBg.alt = sceneMeta.alt;
      userBg.hidden = false;
      $('btnResetWallPhoto').hidden = true;
    } else if (w.scene === 'upload' && w.userPhotoUrl) {
      if (userBg.getAttribute('src') !== w.userPhotoUrl) {
        userBg.src = w.userPhotoUrl;
      }
      userBg.alt = 'Your uploaded room photo';
      userBg.hidden = false;
      $('btnResetWallPhoto').hidden = false;
    } else {
      userBg.hidden = true;
      userBg.removeAttribute('src');
      $('btnResetWallPhoto').hidden = true;
    }

    // Toggle painted-wall / upload helper panels
    const paintedPanel = $('wallPaintedPanel');
    if (paintedPanel) paintedPanel.hidden = w.scene !== 'painted';
    const uploadRow = $('wallUploadRow');
    if (uploadRow) uploadRow.hidden = w.scene !== 'upload';

    const sceneLabelEl = $('wallSceneLabel');
    if (sceneLabelEl) {
      sceneLabelEl.textContent = w.scene === 'painted' ? `${sceneMeta.label} · ${w.toneName}` : sceneMeta.label;
    }
    document.querySelectorAll('#wallSceneGroup .wall-scene-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.scene === w.scene);
    });

    const roomRefEl = $('wallRoomRef');
    if (roomRefEl) {
      roomRefEl.dataset.ref = w.roomRef;
      const sofaSvg = roomRefEl.querySelector('.room-svg-sofa');
      const consoleSvg = roomRefEl.querySelector('.room-svg-console');
      const doorSvg = roomRefEl.querySelector('.room-svg-door');
      if (sofaSvg) sofaSvg.toggleAttribute('hidden', w.roomRef !== 'sofa');
      if (consoleSvg) consoleSvg.toggleAttribute('hidden', w.roomRef !== 'console');
      if (doorSvg) doorSvg.toggleAttribute('hidden', w.roomRef !== 'door');
      $('wallRoomScaleText').textContent = refMeta.label;
    }
    const roomRefLabel = $('wallRoomRefLabel');
    if (roomRefLabel) roomRefLabel.textContent = refMeta.label;
    document.querySelectorAll('#wallRoomRefGroup .room-ref-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.ref === w.roomRef);
    });

    pieceEl.style.setProperty('--dx', `${w.dx}px`);
    pieceEl.style.setProperty('--dy', `${w.dy}px`);

    const isCustomNp = w.pieceKey === 'custom-nameplate';
    $('wallNameplateUnit').hidden = !isCustomNp;
    if ($('wallPairFrames')) $('wallPairFrames').hidden = true;
    $('wallSingleUnit').hidden = isCustomNp;

    if (isCustomNp) {
      syncWallCustomNameplate();
    } else {
      renderWallFramesStage(piece, w.haloOn);
    }

    const toneNameEl = $('wallToneName');
    if (toneNameEl) toneNameEl.textContent = w.toneName;

    const pickedEl = $('wallPickedName');
    if (pickedEl) {
      pickedEl.textContent = isCustomNp
        ? `Custom: ${(state.nameplate.flatNo || 'B-402').trim()} · ${(state.nameplate.familyName || 'BAITUL RAHMAN').trim()}`
        : piece.shortLabel;
    }
    $('wallScaleLabel').textContent = w.scene === 'door' ? `${scaleDesc.code} · Beside Door` : scaleDesc.label;
    $('wallReadout').textContent = `${sceneMeta.label} · ${piece.shortLabel} · Warm LED ${w.haloOn ? 'ON' : 'OFF'}`;

    const configBtn = $('btnWallConfigure');
    if (configBtn) {
      configBtn.textContent = isCustomNp ? 'Edit & Book Custom Nameplate ↑' : 'Order This Design →';
    }

    const haloBtn = $('btnWallHalo');
    haloBtn.classList.toggle('is-on', w.haloOn);
    haloBtn.setAttribute('aria-checked', w.haloOn ? 'true' : 'false');
    $('haloStateText').textContent = w.haloOn ? 'Evening wall glow ON' : 'Daylight view (LED OFF)';

    document.querySelectorAll('.tone-swatch').forEach((btn) => {
      btn.classList.toggle('is-active', w.scene === 'painted' && btn.dataset.tone === w.tone);
    });

    document.querySelectorAll('#wallPiecePicker .wall-thumb-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.piece === w.pieceKey);
    });

    document.querySelectorAll('.scale-marks button').forEach((btn) => {
      const target = Number(btn.dataset.scale);
      const isMatch =
        (target <= 25 && scaleDesc.code === 'Small') ||
        (target > 25 && target < 75 && scaleDesc.code === 'Medium') ||
        (target >= 75 && scaleDesc.code === 'Large');
      btn.classList.toggle('is-active', isMatch);
    });

    const surfaceDesc = w.scene === 'painted' ? `Painted Wall (${w.toneName})` : sceneMeta.label;
    const waLines = [
      'Assalamu Alaikum Salma Designs! I tried the Wall Preview:',
      `• Design: ${piece.label}`,
      `• Backdrop: ${surfaceDesc}`,
      `• Size: ${scaleDesc.code}`,
      `• Warm Yellow LED: ${w.haloOn ? 'Yes' : 'Without Light'}`,
      'Please share exact price and Chennai delivery time.'
    ].join('\n');
    $('btnWallSendWa').href = buildWhatsAppUrl(waLines);
  }

  function loadImageObj(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  /* Save crisp 1200x900 Real-Room Wall Preview PNG (supports real room photos + custom nameplate!) */
  async function downloadWallPreviewPng() {
    const btn = $('btnWallDownloadPng');
    if (btn) btn.disabled = true;

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const w = state.wall;
      const piece = getWallPieceMeta(w.pieceKey);
      const sceneMeta = ROOM_SCENES[w.scene] || ROOM_SCENES.living;
      const refMeta = ROOM_REFERENCES[w.roomRef] || ROOM_REFERENCES.sofa;
      const W = 1200;
      const H = 900;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      const bgPhotoSrc = (w.scene === 'living' || w.scene === 'door')
        ? sceneMeta.img
        : (w.scene === 'upload' && w.userPhotoUrl ? w.userPhotoUrl : '');

      // 1. Background (Real room photo with warm evening grading, user room photo, or painted wall + furniture)
      if (bgPhotoSrc) {
        const bgImg = await loadImageObj(bgPhotoSrc);
        const scale = Math.max(W / bgImg.width, H / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.save();
        if (w.haloOn) {
          ctx.filter = 'brightness(0.76) contrast(1.06) saturate(0.95)';
        }
        ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.restore();
      } else {
        ctx.fillStyle = w.tone;
        ctx.fillRect(0, 0, W, H);

        const sun = ctx.createLinearGradient(0, 0, W * 0.72, H * 0.65);
        sun.addColorStop(0, 'rgba(255, 250, 238, 0.36)');
        sun.addColorStop(0.5, 'rgba(255, 250, 238, 0.10)');
        sun.addColorStop(1, 'rgba(255, 250, 238, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = w.haloOn || w.tone.toLowerCase() === '#2b2520'
          ? 'rgba(0, 0, 0, 0.28)'
          : 'rgba(27, 23, 20, 0.08)';
        ctx.fillRect(0, H - 36, W, 36);
        ctx.fillStyle = w.haloOn || w.tone.toLowerCase() === '#2b2520'
          ? 'rgba(245, 239, 230, 0.15)'
          : 'rgba(27, 23, 20, 0.14)';
        ctx.fillRect(0, H - 36, W, 2);
      }

      // Compute anchor point + drag offset
      const stageRect = $('wallCanvas').getBoundingClientRect();
      const dxNorm = stageRect.width ? (w.dx / stageRect.width) * W : 0;
      const dyNorm = stageRect.height ? (w.dy / stageRect.height) * H : 0;
      const cx = (sceneMeta.anchorX / 100) * W + dxNorm;
      const cy = (sceneMeta.anchorY / 100) * H + dyNorm;

      // Dim ambient room only on painted wall (real photos use warm evening grading filter)
      if (w.haloOn && !bgPhotoSrc) {
        const dim = ctx.createRadialGradient(cx, cy, 110, cx, cy, W * 0.68);
        dim.addColorStop(0, 'rgba(28, 19, 10, 0.08)');
        dim.addColorStop(1, 'rgba(16, 12, 9, 0.44)');
        ctx.fillStyle = dim;
        ctx.fillRect(0, 0, W, H);
      }

      // Minimalist furniture scale guide in Painted Wall mode
      if (!bgPhotoSrc) {
        const strokeClr = (w.haloOn || w.tone.toLowerCase() === '#2b2520')
          ? 'rgba(245, 239, 230, 0.46)'
          : 'rgba(27, 23, 20, 0.36)';
        const fillClr = (w.haloOn || w.tone.toLowerCase() === '#2b2520')
          ? 'rgba(245, 239, 230, 0.07)'
          : 'rgba(27, 23, 20, 0.06)';
        ctx.strokeStyle = strokeClr;
        ctx.fillStyle = fillClr;
        ctx.lineWidth = 2.2;

        if (w.roomRef === 'sofa') {
          traceRoundRect(ctx, 210, H - 185, 780, 122, 18);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(470, H - 185);
          ctx.lineTo(470, H - 96);
          ctx.moveTo(730, H - 185);
          ctx.lineTo(730, H - 96);
          ctx.moveTo(210, H - 96);
          ctx.lineTo(990, H - 96);
          ctx.stroke();
        } else if (w.roomRef === 'console') {
          traceRoundRect(ctx, 350, H - 175, 500, 42, 6);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(395, H - 133);
          ctx.lineTo(395, H - 62);
          ctx.moveTo(805, H - 133);
          ctx.lineTo(805, H - 62);
          ctx.stroke();
        } else {
          traceRoundRect(ctx, 410, H - 196, 380, 160, 8);
          ctx.fill();
          ctx.stroke();
          traceRoundRect(ctx, 444, H - 168, 312, 132, 4);
          ctx.stroke();
        }

        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.fillStyle = strokeClr;
        ctx.textAlign = 'center';
        ctx.fillText(refMeta.rule, W / 2, H - 44);
      }

      // 2. Positioned Tight-Cropped Artwork or Live Custom Nameplate
      const widthFrac = w.scene === 'door'
        ? (24 + (w.scale / 100) * 26) / 100
        : (34 + (w.scale / 100) * 38) / 100;

      if (w.pieceKey === 'custom-nameplate') {
        const pal = getActiveNameplatePalette();
        const targetW = W * widthFrac * (state.nameplate.shape === 'arch' ? 0.78 : 1.0);
        drawCustomNameplateVector(ctx, cx, cy, targetW, state.nameplate, pal, w.haloOn);
      } else {
        const artImg = await loadImageObj(w.haloOn ? piece.nightImg : piece.dayImg);
        const srcW = artImg.naturalWidth || artImg.width || 1152;
        const srcH = artImg.naturalHeight || artImg.height || 864;
        const panels = getWallPiecePanels(piece, w.haloOn);
        const shape = piece.shape || 'rect';
        const groupW = W * widthFrac * (piece.widthMult || 0.85);
        const gapPx = panels.length > 1 ? groupW * ((piece.gapPct || 7) / 100) : 0;
        const panelW = (groupW - gapPx * (panels.length - 1)) / panels.length;
        const p0 = panels[0];
        const panelAspect = (p0.wPct * srcW) / (p0.hPct * srcH);
        const panelH = panelW / panelAspect;
        const startX = cx - groupW / 2;
        const topY = cy - panelH / 2;

        const tracePanelShape = (px, py, pw, ph) => {
          if (shape === 'circle') {
            ctx.beginPath();
            ctx.arc(px + pw / 2, py + ph / 2, Math.min(pw, ph) / 2, 0, Math.PI * 2);
            ctx.closePath();
          } else if (shape === 'arch') {
            const r = pw / 2;
            ctx.beginPath();
            ctx.moveTo(px, py + ph - 3);
            ctx.lineTo(px, py + r);
            ctx.arc(px + r, py + r, r, Math.PI, 0, false);
            ctx.lineTo(px + pw, py + ph - 3);
            ctx.quadraticCurveTo(px + pw, py + ph, px + pw - 3, py + ph);
            ctx.lineTo(px + 3, py + ph);
            ctx.quadraticCurveTo(px, py + ph, px, py + ph - 3);
            ctx.closePath();
          } else {
            traceRoundRect(ctx, px, py, pw, ph, 4);
          }
        };

        panels.forEach((p, idx) => {
          const px = startX + idx * (panelW + gapPx);
          const py = topY;
          const pcx = px + panelW / 2;
          const pcy = py + panelH / 2;

          if (w.haloOn) {
            const glowR = Math.max(panelW, panelH) * 0.78;
            const glow = ctx.createRadialGradient(pcx, pcy, glowR * 0.22, pcx, pcy, glowR);
            glow.addColorStop(0, 'rgba(248, 198, 108, 0.70)');
            glow.addColorStop(0.58, 'rgba(235, 165, 68, 0.26)');
            glow.addColorStop(1, 'rgba(235, 165, 68, 0)');
            ctx.fillStyle = glow;
            ctx.fillRect(px - glowR, py - glowR, panelW + glowR * 2, panelH + glowR * 2);
          }

          // Realistic directional window drop shadow
          ctx.save();
          ctx.shadowColor = w.haloOn ? 'rgba(12, 8, 4, 0.56)' : 'rgba(20, 14, 8, 0.42)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetX = -8;
          ctx.shadowOffsetY = 18;
          tracePanelShape(px, py, panelW, panelH);
          ctx.fillStyle = '#1B1714';
          ctx.fill();
          ctx.restore();

          // Tight source-cropped panel draw
          const sx = (p.xPct / 100) * srcW;
          const sy = (p.yPct / 100) * srcH;
          const sw = (p.wPct / 100) * srcW;
          const sh = (p.hPct / 100) * srcH;

          ctx.save();
          tracePanelShape(px, py, panelW, panelH);
          ctx.clip();
          ctx.drawImage(artImg, sx, sy, sw, sh, px, py, panelW, panelH);
          ctx.restore();
        });
      }

      // Top corner badge watermark
      ctx.fillStyle = 'rgba(22, 18, 15, 0.76)';
      traceRoundRect(ctx, 28, 26, 540, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#F5EFE6';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Salma Designs · ${sceneMeta.label} · ${piece.shortLabel}`, 48, 48);

      const link = document.createElement('a');
      link.download = `salma-wall-preview-${w.scene}-${piece.key}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Room preview PNG saved!');
    } catch (_) {
      showToast('Could not save wall preview PNG.');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function initWallStudio() {
    if (!$('wallCanvas')) return;
    renderWallThumbStrip();

    document.querySelectorAll('#wallSceneGroup .wall-scene-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextScene = btn.dataset.scene;
        if (nextScene === 'upload' && !state.wall.userPhotoUrl) {
          $('wallUploadInput').click();
          return;
        }
        state.wall.scene = nextScene;
        state.wall.dx = 0;
        state.wall.dy = 0;
        renderWallStudio();
      });
    });

    document.querySelectorAll('#wallRoomRefGroup .room-ref-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wall.roomRef = btn.dataset.ref;
        renderWallStudio();
      });
    });

    document.querySelectorAll('.tone-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wall.scene = 'painted';
        state.wall.tone = btn.dataset.tone;
        state.wall.toneName = btn.dataset.name;
        state.wall.dx = 0;
        state.wall.dy = 0;
        renderWallStudio();
      });
    });

    $('wallUploadInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (state.wall.userPhotoUrl) URL.revokeObjectURL(state.wall.userPhotoUrl);
      state.wall.userPhotoUrl = URL.createObjectURL(file);
      state.wall.scene = 'upload';
      state.wall.dx = 0;
      state.wall.dy = 0;
      renderWallStudio();
      showToast('Room photo added. Drag the frame to place it.');
      e.target.value = '';
    });

    $('btnResetWallPhoto').addEventListener('click', () => {
      if (state.wall.userPhotoUrl) {
        URL.revokeObjectURL(state.wall.userPhotoUrl);
        state.wall.userPhotoUrl = '';
      }
      state.wall.scene = 'living';
      state.wall.dx = 0;
      state.wall.dy = 0;
      renderWallStudio();
    });

    $('wallScaleRange').addEventListener('input', (e) => {
      state.wall.scale = Number(e.target.value);
      renderWallStudio();
    });

    document.querySelectorAll('.scale-marks button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.scale);
        state.wall.scale = val;
        $('wallScaleRange').value = String(val);
        renderWallStudio();
      });
    });

    $('btnWallHalo').addEventListener('click', () => {
      state.wall.haloOn = !state.wall.haloOn;
      renderWallStudio();
    });

    $('btnWallDownloadPng').addEventListener('click', downloadWallPreviewPng);

    $('btnWallConfigure').addEventListener('click', () => {
      if (state.wall.pieceKey === 'custom-nameplate') {
        const npSection = $('nameplate-studio');
        if (npSection) npSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast('Your custom nameplate is ready to book!');
        return;
      }
      const piece = getWallPieceMeta(state.wall.pieceKey);
      const match =
        state.products.find((p) => p.slug === piece.matchSlug) ||
        state.products.find((p) => (p.title || p.name || '').toLowerCase().includes(piece.shortLabel.split(' ')[0].toLowerCase())) ||
        state.products[0];
      if (match) {
        openDrawer(match, {
          power: state.wall.haloOn ? 'plug_in' : 'nonled',
          night: state.wall.haloOn
        });
      }
    });

    // Drag repositioning of artwork on the wall
    const pieceEl = $('wallPiece');
    const canvasEl = $('wallCanvas');
    let moving = false;
    let startX = 0;
    let startY = 0;
    let originDx = 0;
    let originDy = 0;

    pieceEl.addEventListener('pointerdown', (e) => {
      moving = true;
      startX = e.clientX;
      startY = e.clientY;
      originDx = state.wall.dx;
      originDy = state.wall.dy;
      try {
        pieceEl.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    pieceEl.addEventListener('pointermove', (e) => {
      if (!moving) return;
      const rect = canvasEl.getBoundingClientRect();
      const maxX = rect.width * 0.24;
      const maxY = rect.height * 0.22;
      state.wall.dx = Math.max(-maxX, Math.min(maxX, originDx + (e.clientX - startX)));
      state.wall.dy = Math.max(-maxY, Math.min(maxY, originDy + (e.clientY - startY)));
      pieceEl.style.setProperty('--dx', `${state.wall.dx}px`);
      pieceEl.style.setProperty('--dy', `${state.wall.dy}px`);
    });

    const stopMove = () => {
      moving = false;
    };
    pieceEl.addEventListener('pointerup', stopMove);
    pieceEl.addEventListener('pointercancel', stopMove);

    const range = $('wallScaleRange');
    if (range) range.value = String(state.wall.scale);
    renderWallStudio();
  }

  /* ========================================================================
     8. Slide-Over 100dvh Order Drawer
     ======================================================================== */

  function inferProductDefaultFinish(product) {
    const hay = `${product.slug || ''} ${product.title || product.name || ''} ${product.badge || ''}`.toLowerCase();
    if (hay.includes('white-black') || hay.includes('white & black') || hay.includes('compact-white') || hay.includes('minimal-white') || hay.includes('triptych-white') || hay.includes('single-999')) {
      return 'White & Black';
    }
    if (hay.includes('black-white') || hay.includes('black & white')) {
      return 'Black & White';
    }
    if (hay.includes('black-gold') || hay.includes('black & gold')) {
      return 'Matte Black';
    }
    if (hay.includes('arch-white') || hay.includes('arched cream') || hay.includes('compact-999')) {
      return 'Cream & Wood';
    }
    if (hay.includes('round')) {
      return 'Dark Walnut';
    }
    return 'Teak Wood & Gold';
  }

  function openDrawer(product, preset = {}) {
    closeBagDrawer();
    state.drawer.product = product;
    state.drawer.finish = preset.finish || inferProductDefaultFinish(product);
    state.drawer.power = preset.power || 'nonled';
    state.drawer.night = typeof preset.night === 'boolean' ? preset.night : state.drawer.power !== 'nonled';

    $('drawerTitle').textContent = product.title || product.name || 'Order Frame';
    $('drawerSize').textContent = product.size || product.size_label || '';
    $('cfgInscription').value = '';
    const extraToggle = $('cfgExtraToggle');
    if (extraToggle) extraToggle.open = false;
    const fb = $('cfgFeedback');
    fb.hidden = true;
    fb.className = 'cfg-feedback';
    fb.textContent = '';

    syncDrawerUI();
    updateDrawerTotals();

    $('drawerBackdrop').classList.add('is-open');
    $('drawerBackdrop').setAttribute('aria-hidden', 'false');
    $('configDrawer').classList.add('is-open');
    $('configDrawer').setAttribute('aria-hidden', 'false');
    const scroller = document.querySelector('#configDrawer .drawer-scroll');
    if (scroller) scroller.scrollTop = 0;
    syncBodyScrollLock();
  }

  function openLightbox(product, night = false) {
    if (!product) return;
    state.lightbox.product = product;
    state.lightbox.night = Boolean(night);
    if ($('lightboxStage')) $('lightboxStage').classList.remove('is-zoomed');
    syncLightboxUI();
    const lb = $('photoLightbox');
    if (lb) {
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
    }
    syncBodyScrollLock();
  }

  function closeLightbox() {
    if ($('lightboxStage')) $('lightboxStage').classList.remove('is-zoomed');
    const lb = $('photoLightbox');
    if (lb) {
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
    }
    syncBodyScrollLock();
  }

  function syncLightboxUI() {
    const p = state.lightbox.product;
    if (!p) return;
    const pair = isPairProduct(p);
    const img = $('lightboxImg');
    const stage = $('lightboxStage');
    if (img) {
      img.src = pair ? (state.lightbox.night ? PAIR_NIGHT_IMG : PAIR_DAY_IMG) : (p.image || p.image_url || PAIR_NIGHT_IMG);
      img.alt = p.title || p.name || '';
    }
    if (stage) {
      stage.classList.toggle('is-evening', state.lightbox.night);
      stage.classList.toggle('is-simulated', !pair);
    }
    if ($('lightboxTitle')) $('lightboxTitle').textContent = p.title || p.name || 'Wall Frame';
    const price = state.lightbox.night ? getLedPrice(p) : getClassicPrice(p);
    const sz = p.size || p.size_label || '';
    if ($('lightboxMeta')) $('lightboxMeta').textContent = [sz, formatMoney(price)].filter(Boolean).join(' · ');
    if ($('btnLightboxDay')) $('btnLightboxDay').classList.toggle('is-active', !state.lightbox.night);
    if ($('btnLightboxNight')) $('btnLightboxNight').classList.toggle('is-active', state.lightbox.night);
  }

  function closeDrawer() {
    $('drawerBackdrop').classList.remove('is-open');
    $('drawerBackdrop').setAttribute('aria-hidden', 'true');
    $('configDrawer').classList.remove('is-open');
    $('configDrawer').setAttribute('aria-hidden', 'true');
    syncBodyScrollLock();
  }

  function syncDrawerUI() {
    const p = state.drawer.product;
    if (!p) return;

    const pair = isPairProduct(p);
    const photo = $('drawerPhoto');
    const preview = $('drawerPreview');

    if (pair) {
      photo.src = state.drawer.night ? PAIR_NIGHT_IMG : PAIR_DAY_IMG;
      preview.classList.remove('is-simulated');
    } else {
      photo.src = p.image || p.image_url || PAIR_NIGHT_IMG;
      preview.classList.add('is-simulated');
    }
    photo.alt = p.title || p.name || '';

    preview.classList.toggle('is-evening', state.drawer.night);
    $('btnDrawerDay').classList.toggle('is-active', !state.drawer.night);
    $('btnDrawerNight').classList.toggle('is-active', state.drawer.night);

    document.querySelectorAll('#finishOptions .finish-card').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.finish === state.drawer.finish);
    });
    if ($('drawerFinishLabel')) {
      $('drawerFinishLabel').textContent = state.drawer.finish;
    }

    document.querySelectorAll('#powerOptions .power-row').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.power === state.drawer.power);
    });
    if ($('drawerPowerHint')) {
      const hints = {
        nonled: 'Raised 3D gold Arabic lettering on wood & dark felt.',
        plug_in: 'Soft warm yellow wall glow with slim plug-in adapter.',
        cordless: 'USB-C rechargeable battery · zero wall wire needed.'
      };
      $('drawerPowerHint').textContent = hints[state.drawer.power] || hints.nonled;
    }
  }

  function updateDrawerTotals() {
    const p = state.drawer.product;
    if (!p) return;

    const classicPrice = getPriceForPower(p, 'nonled');
    const ledPrice = getPriceForPower(p, 'plug_in');
    const cordlessPrice = getPriceForPower(p, 'cordless');

    const deltaNonLed = document.querySelector('[data-power-delta="nonled"]');
    const deltaPlug = document.querySelector('[data-power-delta="plug_in"]');
    const deltaCordless = document.querySelector('[data-power-delta="cordless"]');
    if (deltaNonLed) deltaNonLed.textContent = formatMoney(classicPrice);
    if (deltaPlug) deltaPlug.textContent = `+${formatMoney(Math.max(0, ledPrice - classicPrice))}`;
    if (deltaCordless) deltaCordless.textContent = `+${formatMoney(Math.max(0, cordlessPrice - classicPrice))}`;

    const total = getPriceForPower(p, state.drawer.power);
    const advance = Math.ceil(total * 0.5);
    const advLabel = getAdvanceWord(state.currency);

    $('cfgTotal').textContent = formatMoney(total);
    $('cfgAdvanceLabel').textContent = advLabel;
    $('cfgAdvance').textContent = formatMoney(advance);
    $('drawerHeaderPrice').textContent = formatMoney(total);
    $('drawerHeaderAdvance').textContent = `${advLabel} · ${formatMoney(advance)}`;
    $('btnSaveRequest').textContent = state.currency === 'MYR' ? 'Book Order (50% DuitNow)' : 'Book Order (50% UPI)';

    const title = p.title || p.name;
    const size = p.size || p.size_label || 'Standard';
    const inscription = $('cfgInscription').value.trim();
    const customer = $('cfgCustomer') ? $('cfgCustomer').value.trim() : '';
    const phone = $('cfgPhone') ? $('cfgPhone').value.trim() : '';
    const city = $('cfgArea').value.trim() || (state.currency === 'MYR' ? 'Kuala Lumpur' : 'Chennai');

    const waText = [
      'Assalamu Alaikum Salma Designs! I would like to order:',
      `• Design: ${title} (${size})`,
      `• Color / Finish: ${state.drawer.finish}`,
      `• Lighting: ${getPowerLabel(state.drawer.power)}`,
      inscription ? `• Custom Name / Door No.: ${inscription}` : null,
      customer ? `• Name: ${customer}` : null,
      phone ? `• WhatsApp: ${phone}` : null,
      `• City / Area: ${city}`,
      `• Total: ${formatMoney(total)} (${advLabel}: ${formatMoney(advance)})`
    ].filter(Boolean).join('\n');

    $('btnOrderWa').href = buildWhatsAppUrl(waText);
  }

  async function saveOrderRequest() {
    const p = state.drawer.product;
    if (!p) return;

    const btn = $('btnSaveRequest');
    const fb = $('cfgFeedback');
    const contact = validateBuyerContact($('cfgCustomer'), $('cfgPhone'), fb);
    if (!contact) return;

    const customerName = contact.name;
    const city = $('cfgArea').value.trim() || (state.currency === 'MYR' ? 'Kuala Lumpur' : 'Chennai');
    const phone = contact.phone;
    const inscription = $('cfgInscription').value.trim();

    const totalInr = getPriceForPower(p, state.drawer.power, 'INR');
    const totalMyr = getPriceForPower(p, state.drawer.power, 'MYR');
    const totalAmount = state.currency === 'MYR' ? totalMyr : totalInr;
    const ledEnabled = state.drawer.power !== 'nonled';
    const ledPower = state.drawer.power === 'cordless' ? 'cordless' : (ledEnabled ? 'plug_in' : 'none');

    const payload = {
      customer_name: customerName,
      phone,
      city,
      product_id: typeof p.id === 'number' ? p.id : null,
      product_name: p.title || p.name,
      template_id: p.template_id || 'allah_muhammad_pair',
      w_mm: Number(p.w_mm) || 254,
      h_mm: Number(p.h_mm) || 254,
      size: p.size || p.size_label || '10"×10"',
      finish: state.drawer.finish,
      power_mode: getPowerLabel(state.drawer.power),
      total_amount: totalAmount,
      total_inr: totalInr,
      currency: state.currency,
      inscription,
      led_enabled: ledEnabled ? 1 : 0,
      led_power: ledPower,
      stage: 'Inquiry',
      notes: inscription ? `Custom text: ${inscription}` : 'Booked from Salma Designs storefront'
    };

    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Booking...';

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      const orderId = created.id || 'NEW';
      fb.hidden = false;
      fb.className = 'cfg-feedback is-pass';
      fb.textContent = `Order #${orderId} booked for ${customerName}!`;
      openOrderBookedModal({
        orderId,
        summary: `${p.title || p.name} (${p.size || p.size_label || 'Standard'}) · ${state.drawer.finish}`,
        total: totalAmount,
        currency: state.currency,
        customerName,
        customerPhone: phone,
        itemsDetail: `${p.title || p.name} (${p.size || p.size_label || 'Standard'}, ${state.drawer.finish}, ${getPowerLabel(state.drawer.power)})${inscription ? `: ${inscription}` : ''}`
      });
    } catch (_) {
      fb.hidden = false;
      fb.className = 'cfg-feedback is-error';
      fb.textContent = 'Could not reach server right now. Tap Order on WhatsApp to send directly.';
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  /* ========================================================================
     9. Multi-Item Shopping Bag (#bagDrawer) + Instant Order Confirmation (#orderBookedModal)
     ======================================================================== */

  function syncBodyScrollLock() {
    const anyOpen =
      ($('photoLightbox') && $('photoLightbox').classList.contains('is-open')) ||
      ($('configDrawer') && $('configDrawer').classList.contains('is-open')) ||
      ($('bagDrawer') && $('bagDrawer').classList.contains('is-open')) ||
      ($('orderBookedModal') && $('orderBookedModal').classList.contains('is-open'));
    document.body.style.overflow = anyOpen ? 'hidden' : '';
    document.body.classList.toggle('has-open-sheet', anyOpen);
  }

  function loadBagFromStorage() {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.bag = parsed.filter((it) => it && typeof it === 'object' && it.uid && it.title);
      }
    } catch (_) {
      state.bag = [];
    }
  }

  function saveBagToStorage() {
    try {
      localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(state.bag));
    } catch (_) {}
  }

  function computeBagTotals(currency = state.currency) {
    const totalQty = state.bag.reduce((sum, it) => sum + Math.max(1, Number(it.qty) || 1), 0);
    const totalFrames = state.bag.reduce((sum, it) => {
      const qty = Math.max(1, Number(it.qty) || 1);
      const isCombo = Boolean(it.isCombo || it.type === 'combo');
      const fc = Math.max(1, Number(it.frameCount) || (isCombo ? 2 : 1));
      return sum + qty * fc;
    }, 0);
    const hasCombo = state.bag.some((it) => Boolean(it.isCombo || it.type === 'combo'));
    const nonComboFrames = state.bag.reduce((sum, it) => {
      const isCombo = Boolean(it.isCombo || it.type === 'combo');
      if (isCombo) return sum;
      const qty = Math.max(1, Number(it.qty) || 1);
      const fc = Math.max(1, Number(it.frameCount) || 1);
      return sum + qty * fc;
    }, 0);
    const subtotal = state.bag.reduce((sum, it) => {
      const unit = currency === 'MYR' ? Number(it.unit_myr || 0) : Number(it.unit_inr || 0);
      return sum + unit * Math.max(1, Number(it.qty) || 1);
    }, 0);
    const freeThreshold = currency === 'MYR' ? 149 : 1499;
    const freeDelivery = subtotal >= freeThreshold;
    const remainingForFree = Math.max(0, freeThreshold - subtotal);
    const progressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));
    // Avoid double-discounting combos (which already include 12% off); apply multi-frame ₹200 off only on 2+ non-combo frames
    const rawDiscount = nonComboFrames >= 2 ? (currency === 'MYR' ? 20 : 200) : 0;
    const discount = Math.min(rawDiscount, subtotal);
    const finalTotal = Math.max(0, subtotal - discount);
    const advance = Math.ceil(finalTotal * 0.5);
    return {
      totalQty,
      totalFrames,
      nonComboFrames,
      hasCombo,
      subtotal,
      freeThreshold,
      freeDelivery,
      remainingForFree,
      progressPct,
      discount,
      finalTotal,
      advance
    };
  }

  function openBagDrawer() {
    closeDrawer();
    renderBag();
    $('bagBackdrop').classList.add('is-open');
    $('bagBackdrop').setAttribute('aria-hidden', 'false');
    $('bagDrawer').classList.add('is-open');
    $('bagDrawer').setAttribute('aria-hidden', 'false');
    syncBodyScrollLock();
  }

  function closeBagDrawer() {
    $('bagBackdrop').classList.remove('is-open');
    $('bagBackdrop').setAttribute('aria-hidden', 'true');
    $('bagDrawer').classList.remove('is-open');
    $('bagDrawer').setAttribute('aria-hidden', 'true');
    syncBodyScrollLock();
  }

  function addItemToBag(item, openAfter = true) {
    const existing = state.bag.find((it) => it.uid === item.uid);
    if (existing) {
      existing.qty = Math.min(25, (Number(existing.qty) || 1) + (Number(item.qty) || 1));
    } else {
      state.bag.push({ ...item, qty: Math.max(1, Number(item.qty) || 1) });
    }
    saveBagToStorage();
    renderBag();
    showToast(`Added ${item.title} to your bag`);
    if (openAfter) {
      openBagDrawer();
    }
  }

  function updateBagItemQty(uid, delta) {
    const idx = state.bag.findIndex((it) => it.uid === uid);
    if (idx === -1) return;
    const nextQty = (Number(state.bag[idx].qty) || 1) + delta;
    if (nextQty <= 0) {
      state.bag.splice(idx, 1);
    } else {
      state.bag[idx].qty = Math.min(25, nextQty);
    }
    saveBagToStorage();
    renderBag();
  }

  function removeBagItem(uid) {
    state.bag = state.bag.filter((it) => it.uid !== uid);
    saveBagToStorage();
    renderBag();
  }

  function addDrawerProductToBag() {
    const p = state.drawer.product;
    if (!p) return;
    const inscription = $('cfgInscription').value.trim();
    const powerLabel = getPowerLabel(state.drawer.power);
    const ledEnabled = state.drawer.power !== 'nonled' ? 1 : 0;
    const ledPower = state.drawer.power === 'cordless' ? 'cordless' : (ledEnabled ? 'plug_in' : 'none');
    const unitInr = getPriceForPower(p, state.drawer.power, 'INR');
    const unitMyr = getPriceForPower(p, state.drawer.power, 'MYR');
    const summaryParts = [p.size || p.size_label, state.drawer.finish, powerLabel];
    if (inscription) summaryParts.push(`"${inscription}"`);

    addItemToBag({
      uid: `prod::${p.slug || p.id}::${state.drawer.finish}::${state.drawer.power}::${inscription}`,
      type: 'product',
      product_id: typeof p.id === 'number' ? p.id : null,
      title: p.title || p.name || 'Wall Frame',
      size: p.size || p.size_label || '12"×12"',
      image: p.image || p.image_url || PAIR_NIGHT_IMG,
      summary: summaryParts.filter(Boolean).join(' · '),
      finish: state.drawer.finish,
      power_mode: powerLabel,
      led_enabled: ledEnabled,
      led_power: ledPower,
      inscription,
      template_id: p.template_id || 'allah_muhammad_pair',
      w_mm: Number(p.w_mm) || 305,
      h_mm: Number(p.h_mm) || 305,
      unit_inr: unitInr,
      unit_myr: unitMyr,
      isCombo: false,
      frameCount: 1,
      qty: 1
    }, true);
  }

  function addNameplateToBag() {
    const np = state.nameplate;
    const pal = getActiveNameplatePalette();
    const shapeLabel = NAMEPLATE_SHAPES[np.shape] || 'Wood & Star';
    const fontLabel = NAMEPLATE_FONTS[np.font] || 'Bold Clean';
    const flatText = (np.flatNo || '').trim() || 'B-402';
    const familyText = (np.familyName || '').trim() || 'BAITUL RAHMAN';
    const subText = np.showSubtitle ? (np.subtitle || '').trim() : '';
    const inrPrice = getNameplatePricing('INR');
    const myrPrice = getNameplatePricing('MYR');
    const plaqueProd = state.products.find((p) => p.slug === 'masyaallah-entrance-plaque');
    const inscription = [np.blessing, flatText, familyText, subText].filter(Boolean).join(' · ');
    const colorwayValue = np.colorway === 'custom' ? `custom:${pal.bg}/${pal.fg}` : np.colorway;

    addItemToBag({
      uid: `np::${np.shape}::${np.sizeKey}::${colorwayValue}::${np.font}::${np.led ? 'led' : 'off'}::${flatText}::${familyText}::${np.blessing}`,
      type: 'nameplate',
      product_id: plaqueProd && typeof plaqueProd.id === 'number' ? plaqueProd.id : null,
      title: `Custom Nameplate · ${flatText} (${familyText})`,
      size: inrPrice.sizeInfo.label,
      image: '/images/entrance-nameplate-led.jpg',
      summary: `${shapeLabel} · ${inrPrice.sizeInfo.label} · ${pal.label} · ${np.led ? 'Warm LED' : 'Without Light'}`,
      finish: pal.label,
      power_mode: np.led ? 'With Warm LED Light' : 'Without Light (Classic)',
      led_enabled: np.led ? 1 : 0,
      led_power: np.led ? 'plug_in' : 'none',
      inscription,
      template_id: 'custom_nameplate',
      w_mm: inrPrice.sizeInfo.w_mm,
      h_mm: inrPrice.sizeInfo.h_mm,
      unit_inr: inrPrice.total,
      unit_myr: myrPrice.total,
      isCombo: false,
      frameCount: 1,
      qty: 1,
      cad_params_json: {
        template_id: 'custom_nameplate',
        w_mm: inrPrice.sizeInfo.w_mm,
        h_mm: inrPrice.sizeInfo.h_mm,
        qty: 1,
        include_led: np.led,
        led_power: np.led ? 'plug_in' : 'none',
        flat_no: flatText,
        family_name: familyText,
        blessing: np.blessing || '',
        colorway: colorwayValue,
        shape: np.shape,
        font: np.font,
        font_label: fontLabel,
        subtitle: subText,
        bg_hex: pal.bg,
        fg_hex: pal.fg
      }
    }, true);
  }

  function addBundleToBag() {
    const calcInr = computeBundlePricing('INR');
    const calcMyr = computeBundlePricing('MYR');
    const giftSuffix = state.bundle.giftBox ? ' + Gift Box' : '';
    const ledText = state.bundle.ledOn ? 'With Warm LED' : 'Without Light';

    addItemToBag({
      uid: `combo::${calcInr.main.slug}::${calcInr.comp.slug}::${state.bundle.ledOn ? 'led' : 'off'}::${state.bundle.giftBox ? 'gift' : 'std'}`,
      type: 'combo',
      product_id: calcInr.main.product_id,
      title: `Combo (12% Off): ${calcInr.main.shortTitle} + ${calcInr.comp.shortTitle}`,
      size: `${calcInr.main.size} + ${calcInr.comp.size}`,
      image: calcInr.main.image,
      summary: `${ledText}${giftSuffix} · 12% Combo Savings included`,
      finish: 'Matched Combo Set',
      power_mode: state.bundle.ledOn ? 'With Warm LED Light' : 'Without Light (Classic)',
      led_enabled: state.bundle.ledOn ? 1 : 0,
      led_power: state.bundle.ledOn ? 'plug_in' : 'none',
      inscription: '',
      template_id: calcInr.main.template_id,
      w_mm: calcInr.main.w_mm,
      h_mm: calcInr.main.h_mm,
      unit_inr: calcInr.total,
      unit_myr: calcMyr.total,
      isCombo: true,
      frameCount: 2,
      qty: 1
    }, true);
  }

  function renderBag() {
    const calc = computeBagTotals(state.currency);
    const saveTag = formatMoney(state.currency === 'MYR' ? 20 : 200);
    const deliveryArea = state.currency === 'MYR' ? 'KL & MY' : 'Chennai';

    const headerCount = $('headerBagCount');
    const mobileCount = $('mobileBagCount');
    if (headerCount) headerCount.textContent = String(calc.totalFrames);
    if (mobileCount) mobileCount.textContent = String(calc.totalFrames);

    const headerBtn = $('headerBagBtn');
    const mobileBtn = $('mobileBagBtn');
    if (headerBtn) headerBtn.classList.toggle('has-items', calc.totalFrames > 0);
    if (mobileBtn) mobileBtn.classList.toggle('has-items', calc.totalFrames > 0);

    const metaEl = $('bagHeaderMeta');
    if (metaEl) {
      if (calc.hasCombo && calc.discount > 0) {
        metaEl.textContent = `${calc.totalFrames} frames · Combo 12% + -${formatMoney(calc.discount)} applied`;
      } else if (calc.hasCombo) {
        metaEl.textContent = `${calc.totalFrames} frames · Combo 12% Savings applied`;
      } else if (calc.discount > 0) {
        metaEl.textContent = `${calc.totalFrames} frames · -${formatMoney(calc.discount)} Multi-Frame Savings applied`;
      } else {
        metaEl.textContent = `${calc.totalFrames} ${calc.totalFrames === 1 ? 'frame' : 'frames'} · Add 2+ frames to save ${saveTag}`;
      }
    }

    // Delivery progress bar
    const progressBand = $('bagProgressBand');
    const deliveryText = $('bagDeliveryText');
    const deliveryPct = $('bagDeliveryPct');
    const deliveryFill = $('bagDeliveryFill');
    if (progressBand && deliveryText && deliveryPct && deliveryFill) {
      progressBand.classList.toggle('is-free-unlocked', calc.freeDelivery);
      if (calc.freeDelivery) {
        deliveryText.textContent = `Free ${deliveryArea} Delivery ✓`;
        deliveryPct.textContent = '100%';
        deliveryFill.style.width = '100%';
      } else {
        deliveryText.textContent = `Add ${formatMoney(calc.remainingForFree)} more for Free ${deliveryArea} Delivery`;
        deliveryPct.textContent = `${calc.progressPct}%`;
        deliveryFill.style.width = `${calc.progressPct}%`;
      }
    }

    const delLabel = $('bagDeliveryLabel');
    if (delLabel) {
      delLabel.textContent = `${deliveryArea} Delivery`;
    }

    // Auto multi-frame / combo savings banner (zero double-discount clash)
    const savingsBanner = $('bagSavingsBanner');
    if (savingsBanner) {
      savingsBanner.classList.toggle('is-unlocked', calc.discount > 0 || calc.hasCombo);
      if (calc.hasCombo && calc.discount > 0) {
        savingsBanner.textContent = `Combo 12% + -${formatMoney(calc.discount)} Multi-Frame Savings Applied ✓`;
      } else if (calc.hasCombo) {
        savingsBanner.textContent = 'Combo 12% Savings Already Applied ✓';
      } else if (calc.discount > 0) {
        savingsBanner.textContent = `Multi-Frame Savings Applied: -${formatMoney(calc.discount)} OFF ✓`;
      } else if (calc.totalFrames === 1) {
        savingsBanner.textContent = `Add 1 more frame to get -${saveTag} OFF automatically`;
      } else {
        savingsBanner.textContent = `Add 2+ frames to get -${saveTag} Multi-Frame Savings automatically`;
      }
    }

    const isEmpty = state.bag.length === 0;
    const emptyEl = $('bagEmpty');
    const itemsEl = $('bagItems');
    const formEl = $('bagCheckoutForm');
    const footerEl = $('bagFooter');

    if (emptyEl) emptyEl.hidden = !isEmpty;
    if (itemsEl) itemsEl.hidden = isEmpty;
    if (formEl) formEl.hidden = isEmpty;
    if (footerEl) footerEl.hidden = isEmpty;

    if (isEmpty) return;

    itemsEl.innerHTML = state.bag.map((it) => {
      const unit = state.currency === 'MYR' ? Number(it.unit_myr || 0) : Number(it.unit_inr || 0);
      const lineTotal = unit * (Number(it.qty) || 1);
      return `
        <div class="bag-item" data-uid="${escapeAttr(it.uid)}">
          <div class="bag-item-thumb">
            <img src="${escapeAttr(it.image || PAIR_NIGHT_IMG)}" alt="${escapeAttr(it.title)}" width="140" height="112" loading="lazy">
          </div>
          <div class="bag-item-body">
            <div class="bag-item-top">
              <h3 class="bag-item-title">${escapeHtml(it.title)}</h3>
              <button type="button" class="bag-item-remove" data-bag-remove="${escapeAttr(it.uid)}" aria-label="Remove ${escapeAttr(it.title)}">&times;</button>
            </div>
            <div class="bag-item-meta">${escapeHtml(it.summary || '')}</div>
            <div class="bag-item-foot">
              <div class="bag-stepper" role="group" aria-label="Quantity">
                <button type="button" data-bag-dec="${escapeAttr(it.uid)}" aria-label="Decrease quantity">&minus;</button>
                <span>${Number(it.qty) || 1}</span>
                <button type="button" data-bag-inc="${escapeAttr(it.uid)}" aria-label="Increase quantity">+</button>
              </div>
              <span class="bag-item-price">${formatMoney(lineTotal)}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    itemsEl.querySelectorAll('[data-bag-dec]').forEach((btn) => {
      btn.addEventListener('click', () => updateBagItemQty(btn.dataset.bagDec, -1));
    });
    itemsEl.querySelectorAll('[data-bag-inc]').forEach((btn) => {
      btn.addEventListener('click', () => updateBagItemQty(btn.dataset.bagInc, 1));
    });
    itemsEl.querySelectorAll('[data-bag-remove]').forEach((btn) => {
      btn.addEventListener('click', () => removeBagItem(btn.dataset.bagRemove));
    });

    $('bagSubtotal').textContent = formatMoney(calc.subtotal);
    const discRow = $('bagDiscountRow');
    if (discRow) discRow.hidden = calc.discount <= 0;
    $('bagDiscount').textContent = `-${formatMoney(calc.discount)}`;

    const delStatus = $('bagDeliveryStatus');
    if (delStatus) {
      delStatus.textContent = calc.freeDelivery ? 'FREE ✓' : 'Standard';
      delStatus.style.color = calc.freeDelivery ? 'var(--brass)' : '';
    }

    $('bagFinalTotal').textContent = formatMoney(calc.finalTotal);
    const advLabel = state.currency === 'MYR' ? '50% DuitNow Advance' : '50% UPI Advance';
    $('bagAdvanceLabel').textContent = advLabel;
    $('bagAdvance').textContent = formatMoney(calc.advance);
    $('btnBagBook').textContent = state.currency === 'MYR'
      ? 'Book Bag & Pay 50% DuitNow →'
      : 'Book Bag & Pay 50% UPI →';

    updateBagWhatsAppHref();
  }

  function updateBagWhatsAppHref() {
    const waBtn = $('btnBagWhatsApp');
    if (!waBtn || !state.bag.length) return;
    const calc = computeBagTotals(state.currency);
    const customer = $('bagCustomer') ? $('bagCustomer').value.trim() : '';
    const city = ($('bagArea') ? $('bagArea').value.trim() : '') || (state.currency === 'MYR' ? 'Kuala Lumpur' : 'Chennai');
    const advLabel = state.currency === 'MYR' ? '50% DuitNow Advance' : '50% UPI Advance';

    const lines = [
      'Assalamu Alaikum Salma Designs! Here is my Shopping Bag order:',
      ...state.bag.map((it, idx) => {
        const unit = state.currency === 'MYR' ? Number(it.unit_myr || 0) : Number(it.unit_inr || 0);
        return `${idx + 1}. ${it.title} ×${it.qty} (${it.summary}): ${formatMoney(unit * it.qty)}`;
      }),
      `• Subtotal: ${formatMoney(calc.subtotal)}`,
      calc.discount > 0 ? `• Multi-Frame Savings: -${formatMoney(calc.discount)}` : null,
      calc.freeDelivery ? (state.currency === 'MYR' ? '• Delivery: Free KL / MY Delivery ✓' : '• Delivery: Free Chennai Delivery ✓') : null,
      `• Final Total: ${formatMoney(calc.finalTotal)} (${advLabel}: ${formatMoney(calc.advance)})`,
      customer ? `• Name: ${customer}` : null,
      `• Area / City: ${city}`
    ].filter(Boolean).join('\n');

    waBtn.href = buildWhatsAppUrl(lines);
  }

  async function bookBagOrder() {
    if (!state.bag.length) return;
    const btn = $('btnBagBook');
    const fb = $('bagFeedback');
    const contact = validateBuyerContact($('bagCustomer'), $('bagPhone'), fb);
    if (!contact) return;

    const calcCurr = computeBagTotals(state.currency);
    const calcInr = computeBagTotals('INR');

    const customerName = contact.name;
    const city = ($('bagArea') ? $('bagArea').value.trim() : '') || (state.currency === 'MYR' ? 'Kuala Lumpur' : 'Chennai');
    const phone = contact.phone;

    const first = state.bag[0];
    const itemLines = state.bag.map((it) => `${it.title} ×${it.qty} (${it.summary})`);
    const productName = state.bag.length === 1
      ? `${first.title}${first.qty > 1 ? ` ×${first.qty}` : ''}`
      : `Multi-Frame Bag (${calcCurr.totalFrames} frames): ${first.title} + ${state.bag.length - 1} more`;

    const hasLed = state.bag.some((it) => Number(it.led_enabled) === 1);
    const firstLedItem = state.bag.find((it) => Number(it.led_enabled) === 1);

    const payload = {
      customer_name: customerName,
      phone,
      city,
      product_id: typeof first.product_id === 'number' ? first.product_id : null,
      product_name: productName,
      template_id: first.template_id || 'allah_muhammad_pair',
      w_mm: Number(first.w_mm) || 254,
      h_mm: Number(first.h_mm) || 254,
      qty: calcCurr.totalFrames,
      size: state.bag.length === 1 ? first.size : `${calcCurr.totalFrames} frames`,
      finish: state.bag.length === 1 ? first.finish : 'Multi-Frame Bag',
      power_mode: hasLed ? (firstLedItem.power_mode || 'With Warm LED Light') : 'Without Light (Classic)',
      total_amount: calcCurr.finalTotal,
      total_inr: calcInr.finalTotal,
      currency: state.currency,
      inscription: state.bag.map((it) => it.inscription).filter(Boolean).join(' | '),
      led_enabled: hasLed ? 1 : 0,
      led_power: hasLed ? (firstLedItem.led_power || 'plug_in') : 'none',
      stage: 'Inquiry',
      notes: [
        `Bag Items (${calcCurr.totalFrames} frames): ${itemLines.join(' ; ')}`,
        calcCurr.discount > 0 ? `Multi-Frame Savings: -${formatMoney(calcCurr.discount)}` : null,
        calcCurr.freeDelivery ? 'Free delivery unlocked' : null
      ].filter(Boolean).join(' | '),
      cad_params_json: {
        ...(first.cad_params_json || {}),
        template_id: first.template_id || 'allah_muhammad_pair',
        w_mm: Number(first.w_mm) || 254,
        h_mm: Number(first.h_mm) || 254,
        qty: calcCurr.totalFrames,
        include_led: hasLed,
        led_power: hasLed ? (firstLedItem.led_power || 'plug_in') : 'none',
        bag_items: state.bag.map((it) => ({
          title: it.title,
          qty: it.qty,
          size: it.size,
          finish: it.finish,
          power_mode: it.power_mode,
          inscription: it.inscription,
          unit_inr: it.unit_inr,
          unit_myr: it.unit_myr
        })),
        multi_frame_discount: calcCurr.discount,
        free_chennai_delivery: calcCurr.freeDelivery
      }
    };

    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Booking Bag...';
    if (fb) fb.hidden = true;

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      const orderId = created.id || 'NEW';

      const summaryText = itemLines.join(' + ');
      state.bag = [];
      saveBagToStorage();
      renderBag();
      closeBagDrawer();

      openOrderBookedModal({
        orderId,
        summary: productName,
        total: calcCurr.finalTotal,
        currency: state.currency,
        customerName,
        customerPhone: phone,
        itemsDetail: `${summaryText}${calcCurr.discount > 0 ? ` (includes -${formatMoney(calcCurr.discount)} Multi-Frame Savings)` : ''}`
      });
    } catch (_) {
      if (fb) {
        fb.hidden = false;
        fb.className = 'cfg-feedback is-error';
        fb.textContent = 'Could not reach server right now. Tap Send Bag on WhatsApp instead.';
      }
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  function openOrderBookedModal({ orderId, summary, total, currency = state.currency, itemsDetail = '', customerName = '', customerPhone = '' }) {
    const cleanId = String(orderId || 'NEW').replace(/^#/, '');
    const adv = Math.ceil(Number(total || 0) * 0.5);
    const proofPath = `/proof?id=${encodeURIComponent(cleanId)}`;
    const proofFullUrl = `${window.location.origin}${proofPath}`;
    const advLabel = currency === 'MYR' ? '50% DuitNow Advance' : '50% Advance';
    const staticMode = isStaticMode();

    state.booked = { orderId: cleanId, summary, total, currency };

    closeDrawer();
    closeBagDrawer();

    $('bookedTitle').textContent = `Order #${cleanId} Booked!`;
    $('bookedSummary').textContent = summary || 'Salma Designs Frame Order';
    $('bookedTotal').textContent = formatMoney(total, currency);
    $('bookedAdvanceLabel').textContent = advLabel;
    $('bookedAdvance').textContent = formatMoney(adv, currency);

    const subEl = $('bookedSub');
    const actionsEl = $('bookedActions');
    const payBtn = $('btnBookedPayUpi');
    const waBtn = $('btnBookedWhatsApp');
    const closeBtn = $('btnBookedClose');

    payBtn.href = proofPath;

    const waLines = [
      `Assalamu Alaikum Salma Designs! I just booked Order #${cleanId}:`,
      customerName ? `• Name: ${customerName}` : null,
      customerPhone ? `• WhatsApp: ${customerPhone}` : null,
      `• Order: ${itemsDetail || summary}`,
      `• Total: ${formatMoney(total, currency)} (${advLabel}: ${formatMoney(adv, currency)})`,
      `• Live Proof & UPI QR Link: ${proofFullUrl}`
    ].filter(Boolean).join('\n');
    waBtn.href = buildWhatsAppUrl(waLines);

    if (staticMode) {
      if (subEl) {
        subEl.textContent = currency === 'MYR'
          ? 'Step 1: Send your order to Salma on WhatsApp. Step 2: Open your live 50% DuitNow QR.'
          : 'Step 1: Send your order to Salma on WhatsApp. Step 2: Open your live 50% UPI QR.';
      }
      waBtn.className = 'btn btn-pine btn-block booked-primary-btn';
      waBtn.textContent = 'Step 1: Send Order on WhatsApp →';
      payBtn.className = 'btn btn-outline-espresso btn-block';
      payBtn.textContent = currency === 'MYR'
        ? 'Step 2: Open Live 50% DuitNow QR →'
        : 'Step 2: Open Live 50% UPI QR →';
      if (actionsEl && closeBtn) {
        actionsEl.insertBefore(waBtn, closeBtn);
        actionsEl.insertBefore(payBtn, closeBtn);
      }
    } else {
      if (subEl) {
        subEl.textContent = currency === 'MYR'
          ? 'Scan the live DuitNow QR on the next screen to start workshop cutting.'
          : 'Scan the live UPI QR on the next screen to start workshop cutting.';
      }
      payBtn.className = 'btn btn-pine btn-block booked-primary-btn';
      payBtn.textContent = currency === 'MYR'
        ? 'Pay 50% DuitNow Advance Now (Scan QR) →'
        : 'Pay 50% UPI Advance Now (Scan QR) →';
      waBtn.className = 'btn btn-outline-espresso btn-block';
      waBtn.textContent = 'Send Order on WhatsApp';
      if (actionsEl && closeBtn) {
        actionsEl.insertBefore(payBtn, closeBtn);
        actionsEl.insertBefore(waBtn, closeBtn);
      }
    }

    $('orderBookedBackdrop').classList.add('is-open');
    $('orderBookedBackdrop').setAttribute('aria-hidden', 'false');
    $('orderBookedModal').classList.add('is-open');
    $('orderBookedModal').setAttribute('aria-hidden', 'false');
    syncBodyScrollLock();
  }

  function closeOrderBookedModal() {
    $('orderBookedBackdrop').classList.remove('is-open');
    $('orderBookedBackdrop').setAttribute('aria-hidden', 'true');
    $('orderBookedModal').classList.remove('is-open');
    $('orderBookedModal').setAttribute('aria-hidden', 'true');
    syncBodyScrollLock();
  }

  /* ========================================================================
     10. Global Bindings & Bootstrap
     ======================================================================== */

  function bindGlobalEvents() {
    document.querySelectorAll('.currency-switch button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.currency = btn.dataset.currency;
        updateCurrencyUI();
      });
    });

    // Workspace mode tabs (zero-endless-scroll switcher)
    document.querySelectorAll('#workspaceBar .ws-tab').forEach((tab) => {
      tab.addEventListener('click', () => setWorkspaceView(tab.dataset.view, true));
    });
    document.querySelectorAll('[data-view-link]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        setWorkspaceView(link.dataset.viewLink, true);
      });
    });
    document.querySelectorAll('[data-view-jump]').forEach((btn) => {
      btn.addEventListener('click', () => setWorkspaceView(btn.dataset.viewJump, true));
    });
    if ($('btnShowAllDesigns')) {
      $('btnShowAllDesigns').addEventListener('click', () => setActiveCategory('All'));
    }

    document.querySelectorAll('#categoryTabs .cat-tab').forEach((tab) => {
      tab.addEventListener('click', () => setActiveCategory(tab.dataset.cat));
    });

    // Full-screen photo lightbox bindings
    if ($('btnDrawerZoom')) {
      $('btnDrawerZoom').addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.drawer.product) openLightbox(state.drawer.product, state.drawer.night);
      });
    }
    if ($('drawerPreview')) {
      $('drawerPreview').addEventListener('click', (e) => {
        if (e.target.closest('.drawer-light-toggle') || e.target.closest('#btnDrawerZoom')) return;
        if (state.drawer.product) openLightbox(state.drawer.product, state.drawer.night);
      });
      $('drawerPreview').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (state.drawer.product) openLightbox(state.drawer.product, state.drawer.night);
        }
      });
    }
    if ($('lightboxClose')) $('lightboxClose').addEventListener('click', closeLightbox);
    if ($('lightboxStage')) {
      $('lightboxStage').addEventListener('click', (e) => {
        if (e.target === $('lightboxStage')) {
          closeLightbox();
        } else if (e.target === $('lightboxImg')) {
          $('lightboxStage').classList.toggle('is-zoomed');
        }
      });
    }
    if ($('btnLightboxDay')) {
      $('btnLightboxDay').addEventListener('click', () => {
        state.lightbox.night = false;
        syncLightboxUI();
      });
    }
    if ($('btnLightboxNight')) {
      $('btnLightboxNight').addEventListener('click', () => {
        state.lightbox.night = true;
        syncLightboxUI();
      });
    }
    if ($('btnLightboxOrder')) {
      $('btnLightboxOrder').addEventListener('click', () => {
        const prod = state.lightbox.product;
        const night = state.lightbox.night;
        closeLightbox();
        if (prod) {
          openDrawer(prod, { power: night ? 'plug_in' : 'nonled', night });
        }
      });
    }

    $('drawerBackdrop').addEventListener('click', closeDrawer);
    $('drawerClose').addEventListener('click', closeDrawer);
    $('btnDrawerAddBag').addEventListener('click', addDrawerProductToBag);

    $('headerBagBtn').addEventListener('click', openBagDrawer);
    $('mobileBagBtn').addEventListener('click', openBagDrawer);
    $('bagBackdrop').addEventListener('click', closeBagDrawer);
    $('bagClose').addEventListener('click', closeBagDrawer);
    $('btnBagBrowse').addEventListener('click', () => {
      closeBagDrawer();
      setWorkspaceView('designs', true);
    });
    ['bagCustomer', 'bagArea', 'bagPhone'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.addEventListener('input', () => {
          el.classList.remove('is-invalid');
          updateBagWhatsAppHref();
        });
      }
    });
    $('btnBagBook').addEventListener('click', bookBagOrder);

    $('orderBookedBackdrop').addEventListener('click', closeOrderBookedModal);
    $('bookedCloseX').addEventListener('click', closeOrderBookedModal);
    $('btnBookedClose').addEventListener('click', closeOrderBookedModal);

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if ($('photoLightbox') && $('photoLightbox').classList.contains('is-open')) {
        closeLightbox();
      } else if ($('orderBookedModal').classList.contains('is-open')) {
        closeOrderBookedModal();
      } else if ($('bagDrawer').classList.contains('is-open')) {
        closeBagDrawer();
      } else if ($('configDrawer').classList.contains('is-open')) {
        closeDrawer();
      }
    });

    $('btnDrawerDay').addEventListener('click', (e) => {
      e.stopPropagation();
      state.drawer.night = false;
      syncDrawerUI();
    });

    $('btnDrawerNight').addEventListener('click', (e) => {
      e.stopPropagation();
      state.drawer.night = true;
      syncDrawerUI();
    });

    document.querySelectorAll('#finishOptions .finish-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.drawer.finish = btn.dataset.finish;
        syncDrawerUI();
        updateDrawerTotals();
      });
    });

    document.querySelectorAll('#powerOptions .power-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.drawer.power = btn.dataset.power;
        state.drawer.night = state.drawer.power !== 'nonled';
        syncDrawerUI();
        updateDrawerTotals();
      });
    });

    ['cfgInscription', 'cfgArea', 'cfgCustomer', 'cfgPhone'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.addEventListener('input', () => {
          el.classList.remove('is-invalid');
          updateDrawerTotals();
        });
      }
    });

    $('btnSaveRequest').addEventListener('click', saveOrderRequest);
  }

  async function init() {
    loadBagFromStorage();
    initHeroCurtain();
    initCraftSwitcher();
    initNameplateStudio();
    initBundleBuilder();
    initWallStudio();
    bindGlobalEvents();
    setWorkspaceView('designs', false);
    renderBag();

    try {
      let res = await fetch('/api/store/bootstrap');
      if (!res.ok) res = await fetch('/api/bootstrap');
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          state.settings = { ...FALLBACK_SETTINGS, ...data.settings };
          const defCurr = String(data.settings.default_currency || data.settings.currency || 'INR').toUpperCase();
          if (defCurr === 'MYR' || defCurr === 'INR') {
            state.currency = defCurr;
          }
        }
        if (Array.isArray(data.products) && data.products.length) {
          state.products = data.products;
        }
      }
    } catch (_) {
      // Fallback 19-design catalog & settings remain active
    }

    updateCurrencyUI();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
