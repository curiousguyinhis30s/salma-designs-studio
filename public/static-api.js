/* ==========================================================================
   Salma Designs & Salma Studio OS — Dual-Mode Static API + Parametric CAD
   Runs transparently on live Python backend (salmadesigns.whynt.co, localhost,
   127.0.0.1, *.onrender.com) and enables 100% live functionality on static
   GitHub Pages (*.github.io) or explicit ?static=1 preview.
   ========================================================================== */
(function (root) {
  'use strict';

  function detectStaticMode() {
    if (typeof window === 'undefined' || !window.location) return false;
    var loc = window.location;
    var host = String(loc.hostname || '').toLowerCase();
    var proto = String(loc.protocol || '').toLowerCase();
    var search = String(loc.search || '');
    if (/(?:^|[?&])static=1(?:&|$)/.test(search)) return true;
    if (proto === 'file:') return true;
    if (host.endsWith('.github.io')) {
      return true;
    }
    return false;
  }

  var IS_BROWSER = typeof window !== 'undefined' && typeof window.fetch === 'function';
  var STATIC_MODE = detectStaticMode();

  // On live Python backend (localhost / 127.0.0.1 without ?static=1 / *.onrender.com), stay 100% transparent.
  if (IS_BROWSER && !STATIC_MODE) {
    return;
  }
  if (IS_BROWSER) {
    window.SALMA_STATIC_MODE = true;
  }

  var STORAGE_KEY = 'salma_static_db_v2';
  var ORDER_STAGES = [
    'Inquiry',
    'Proof Sent',
    'Advance Paid',
    'Cutting',
    'LED & Glue',
    'Dispatched'
  ];

  // =========================================================================
  // 1. Utility Helpers (Time, Escape, UTF-8, Deterministic Hash, CSV, ZIP)
  // =========================================================================
  function nowIso() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return (
      d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
    );
  }

  function stampCompact() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return (
      d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
      pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds())
    );
  }

  function roundN(val, decimals) {
    var f = Math.pow(10, decimals || 0);
    return Math.round(Number(val || 0) * f) / f;
  }

  function roundPt(x, y) {
    return [roundN(x, 4), roundN(y, 4)];
  }

  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function utf8Encode(str) {
    var s = String(str == null ? '' : str);
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(s);
    }
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        var c2 = s.charCodeAt(++i);
        c = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
      }
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
      } else if (c < 0x10000) {
        out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
      } else {
        out.push(
          0xF0 | (c >> 18),
          0x80 | ((c >> 12) & 0x3F),
          0x80 | ((c >> 6) & 0x3F),
          0x80 | (c & 0x3F)
        );
      }
    }
    return new Uint8Array(out);
  }

  // Deterministic 12-char hex spec hash (dual 32-bit FNV-1a mix)
  function computeSpecHash(order) {
    var payload = {
      finish: String(order.finish || 'Burmese Teak').trim(),
      h_mm: roundN(Number(order.h_mm || 305), 2),
      inscription: String(order.inscription || '').trim(),
      led_enabled: Boolean(order.led_enabled === undefined ? true : order.led_enabled),
      led_power: String(order.led_power || 'plug_in').trim().toLowerCase(),
      product_name: String(order.product_name || '').trim(),
      qty: parseInt(order.qty || 1, 10) || 1,
      template_id: String(order.template_id || 'allah_muhammad_pair').trim(),
      w_mm: roundN(Number(order.w_mm || 305), 2)
    };
    var bytes = utf8Encode(JSON.stringify(payload));
    var h1 = 0x811c9dc5;
    var h2 = 0x01000193;
    for (var i = 0; i < bytes.length; i++) {
      h1 ^= bytes[i];
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (bytes[i] ^ (i & 0xff));
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    var hex = (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
    return hex.slice(0, 12);
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function toCsv(rows) {
    return rows.map(function (row) {
      return row.map(csvCell).join(',');
    }).join('\r\n') + '\r\n';
  }

  // Standard IEEE 802.3 CRC32 + Pure-JS Store-Mode ZIP Bundle Builder
  var CRC_TABLE = (function () {
    var tbl = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function buildStoreZip(files) {
    var now = new Date();
    var dosTime = ((now.getHours() & 0x1F) << 11) | ((now.getMinutes() & 0x3F) << 5) | ((now.getSeconds() >> 1) & 0x1F);
    var dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0x0F) << 5) | (now.getDate() & 0x1F);

    var localParts = [];
    var centralParts = [];
    var offset = 0;
    var centralSize = 0;

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var nameBytes = utf8Encode(f.name);
      var dataBytes = (f.data instanceof Uint8Array) ? f.data : utf8Encode(f.data);
      var crc = crc32(dataBytes);

      var lfh = new Uint8Array(30 + nameBytes.length);
      var ldv = new DataView(lfh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);         // version needed
      ldv.setUint16(6, 0x0800, true);     // UTF-8 filename flag
      ldv.setUint16(8, 0, true);          // method 0 = store
      ldv.setUint16(10, dosTime, true);
      ldv.setUint16(12, dosDate, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, dataBytes.length, true);
      ldv.setUint32(22, dataBytes.length, true);
      ldv.setUint16(26, nameBytes.length, true);
      ldv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      localParts.push(lfh, dataBytes);

      var cdh = new Uint8Array(46 + nameBytes.length);
      var cdv = new DataView(cdh.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);         // version made by
      cdv.setUint16(6, 20, true);         // version needed
      cdv.setUint16(8, 0x0800, true);     // UTF-8 flag
      cdv.setUint16(10, 0, true);         // method 0 = store
      cdv.setUint16(12, dosTime, true);
      cdv.setUint16(14, dosDate, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, dataBytes.length, true);
      cdv.setUint32(24, dataBytes.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);

      centralParts.push(cdh);
      offset += lfh.length + dataBytes.length;
      centralSize += cdh.length;
    }

    var eocd = new Uint8Array(22);
    var edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, files.length, true);
    edv.setUint16(10, files.length, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    var totalLen = offset + centralSize + eocd.length;
    var out = new Uint8Array(totalLen);
    var pos = 0;
    for (var j = 0; j < localParts.length; j++) {
      out.set(localParts[j], pos);
      pos += localParts[j].length;
    }
    for (var k = 0; k < centralParts.length; k++) {
      out.set(centralParts[k], pos);
      pos += centralParts[k].length;
    }
    out.set(eocd, pos);
    return out;
  }

  // =========================================================================
  // 2. Parametric CNC CAD Engine (All 8 Templates, All 6 Colorways)
  // =========================================================================
  var LAYERS = {
    '01_POCKET_ALIGN': { aci: 5, color: '#2563EB', label: 'Align Pockets (1.0mm)', depth_mm: 1.0 },
    '02_LED_CHANNEL': { aci: 3, color: '#16A34A', label: 'Rear COB LED Channel (10.5mm)', depth_mm: 6.5 },
    '03_INNER_CUT': { aci: 30, color: '#EA580C', label: '3mm Mirror Gold Acrylic Cut', depth_mm: 3.2 },
    '04_OUTER_PROFILE': { aci: 1, color: '#DC2626', label: 'Outer Profile & Keyholes', depth_mm: 18.2 },
    '05_GLUE_JIG': { aci: 6, color: '#C026D3', label: '3mm MDF Glue Jig (+0.25mm)', depth_mm: 3.2 },
    '06_FLUTE_GROOVES': { aci: 2, color: '#CA8A04', label: 'Vertical Wood Flutes', depth_mm: 3.5 },
    '07_REG_PINS': { aci: 4, color: '#0891B2', label: '3mm Reg Dowel Pins', depth_mm: 10.0 }
  };

  var LAYER_ORDER = [
    '01_POCKET_ALIGN',
    '02_LED_CHANNEL',
    '03_INNER_CUT',
    '04_OUTER_PROFILE',
    '05_GLUE_JIG',
    '06_FLUTE_GROOVES',
    '07_REG_PINS'
  ];

  var TEMPLATE_DEFAULTS = {
    allah_muhammad_pair: {
      name: 'Allah & Muhammad Pair',
      w_mm: 305.0,
      h_mm: 305.0,
      frame_border_mm: 22.0,
      corner_radius_mm: 8.0,
      flute_pitch_mm: 14.0,
      panels_per_unit: 2
    },
    bismillah_foyer: {
      name: 'Bismillah Foyer Frame',
      w_mm: 406.0,
      h_mm: 203.0,
      frame_border_mm: 20.0,
      corner_radius_mm: 8.0,
      flute_pitch_mm: 14.0,
      panels_per_unit: 1
    },
    masyaallah_entrance: {
      name: 'MasyaAllah Entrance Plaque',
      w_mm: 355.0,
      h_mm: 203.0,
      frame_border_mm: 18.0,
      corner_radius_mm: 8.0,
      flute_pitch_mm: 13.0,
      panels_per_unit: 1
    },
    nikah_gift_stand: {
      name: 'Nikah & Eid Gift Stand',
      w_mm: 152.0,
      h_mm: 152.0,
      frame_border_mm: 16.0,
      corner_radius_mm: 6.0,
      flute_pitch_mm: 11.0,
      panels_per_unit: 1
    },
    allah_muhammad_arch: {
      name: 'Allah & Muhammad Arch Pair',
      w_mm: 305.0,
      h_mm: 406.0,
      frame_border_mm: 22.0,
      corner_radius_mm: 6.0,
      flute_pitch_mm: 14.0,
      panels_per_unit: 2
    },
    allah_muhammad_round: {
      name: 'Allah & Muhammad Round Pair',
      w_mm: 355.0,
      h_mm: 355.0,
      frame_border_mm: 24.0,
      corner_radius_mm: 0.0,
      flute_pitch_mm: 14.0,
      panels_per_unit: 2
    },
    makkah_madinah_pair: {
      name: 'Makkah & Madinah Pair',
      w_mm: 305.0,
      h_mm: 406.0,
      frame_border_mm: 22.0,
      corner_radius_mm: 8.0,
      flute_pitch_mm: 14.0,
      panels_per_unit: 2
    },
    custom_nameplate: {
      name: 'Custom Apartment Nameplate',
      w_mm: 355.0,
      h_mm: 203.0,
      frame_border_mm: 18.0,
      corner_radius_mm: 8.0,
      flute_pitch_mm: 13.0,
      panels_per_unit: 1
    }
  };

  var SHEET_SIZES = {
    '1325': [1220.0, 2440.0],
    '6090': [600.0, 900.0]
  };

  var PAIR_TEMPLATES = {
    allah_muhammad_pair: true,
    allah_muhammad_arch: true,
    allah_muhammad_round: true,
    makkah_madinah_pair: true
  };

  var BATCH_ORDER_COLORS = [
    '#C27A3E', '#2563EB', '#16A34A', '#9333EA',
    '#DC2626', '#0891B2', '#CA8A04', '#DB2777'
  ];

  // Classic Orthogonal Square Kufic Grids (Right-to-Left Arabic)
  var KUFIC_ALLAH_GRID = [
    '....#.#.#',
    '....#.#.#',
    '....#.#.#',
    '###.#.#.#',
    '#.#.#.#.#',
    '#.#.#.#.#',
    '#.#.#.#.#',
    '#.#.#.#.#',
    '#######.#'
  ];

  var KUFIC_MUHAMMAD_GRID = [
    '........#####',
    '........#...#',
    '........#...#',
    '###.....#....',
    '..#.....#....',
    '..#.....#....',
    '..#.###.#.###',
    '..#.#.#.#.#.#',
    '#############'
  ];

  var KUFIC_BISMILLAH_CREST_GRID = [
    '#.#...###.#.#...#.#',
    '#.#...#.#.#.#...#.#',
    '#.#.###.#.#.###.#.#',
    '#.#.#...#.#...#.#.#',
    '#####.#######.#####'
  ];

  var KUFIC_MASYAALLAH_GRID = [
    '###.#.#.###.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.###.#.#.###',
    '#.#...#.#.#...#',
    '#######.#######'
  ];

  var CNC_FONT_5X7 = {
    'A': ['.###.', '##.##', '#...#', '#####', '#...#', '#...#', '#...#'],
    'B': ['####.', '#..##', '#..##', '####.', '#..##', '#..##', '####.'],
    'C': ['.####', '##...', '#....', '#....', '#....', '##...', '.####'],
    'D': ['####.', '#..##', '#..##', '#..##', '#..##', '#..##', '####.'],
    'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
    'G': ['.####', '##...', '#....', '#.###', '#..##', '##.##', '.####'],
    'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'I': ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
    'J': ['..###', '....#', '....#', '....#', '#...#', '##.##', '.###.'],
    'K': ['#...#', '#..##', '#.###', '###..', '#.###', '#..##', '#...#'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    'M': ['#...#', '##.##', '#####', '#.#.#', '#...#', '#...#', '#...#'],
    'N': ['#...#', '##..#', '###.#', '#.###', '#..##', '#...#', '#...#'],
    'O': ['.###.', '##.##', '#...#', '#...#', '#...#', '##.##', '.###.'],
    'P': ['####.', '#..##', '#..##', '####.', '#....', '#....', '#....'],
    'Q': ['.###.', '##.##', '#...#', '#...#', '#..##', '##.##', '.####'],
    'R': ['####.', '#..##', '#..##', '####.', '#.##.', '#..##', '#..##'],
    'S': ['.####', '##...', '##...', '.###.', '...##', '...##', '####.'],
    'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '##.##', '.###.'],
    'V': ['#...#', '#...#', '#...#', '#...#', '##.##', '.###.', '..#..'],
    'W': ['#...#', '#...#', '#...#', '#.#.#', '#####', '##.##', '#...#'],
    'X': ['#...#', '##.##', '.###.', '..#..', '.###.', '##.##', '#...#'],
    'Y': ['#...#', '#...#', '##.##', '.###.', '..#..', '..#..', '..#..'],
    'Z': ['#####', '...##', '..##.', '.###.', '.##..', '##...', '#####'],
    '0': ['.###.', '##.##', '#...#', '#...#', '#...#', '##.##', '.###.'],
    '1': ['##.', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
    '2': ['####.', '...##', '...##', '.###.', '##...', '##...', '#####'],
    '3': ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
    '4': ['#..#.', '#..#.', '#..#.', '#####', '...#.', '...#.', '...#.'],
    '5': ['#####', '#....', '####.', '...##', '...##', '...##', '####.'],
    '6': ['.####', '##...', '####.', '#..##', '#..##', '##.##', '.###.'],
    '7': ['#####', '...##', '..##.', '..#..', '..#..', '..#..', '..#..'],
    '8': ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
    '9': ['.###.', '##.##', '##..#', '.####', '...##', '...##', '####.'],
    '-': ['....', '....', '....', '####', '....', '....', '....'],
    '.': ['..', '..', '..', '..', '..', '##', '##'],
    '/': ['..##', '..##', '.##.', '.##.', '##..', '##..', '#...'],
    '&': ['.###.', '##.#.', '.###.', '##...', '##.##', '##.##', '.####'],
    '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
    ' ': ['..', '..', '..', '..', '..', '..', '..']
  };

  function polygonSignedArea(pts) {
    var n = pts.length;
    if (n < 3) return 0;
    var area = 0;
    for (var i = 0; i < n; i++) {
      var p1 = pts[i];
      var p2 = pts[(i + 1) % n];
      area += p1[0] * p2[1] - p2[0] * p1[1];
    }
    return 0.5 * area;
  }

  function dedupeConsecutive(pts, tol) {
    var t = tol == null ? 1e-4 : tol;
    if (!pts || !pts.length) return [];
    var out = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i];
      var last = out[out.length - 1];
      if (Math.abs(p[0] - last[0]) > t || Math.abs(p[1] - last[1]) > t) {
        out.push(p);
      }
    }
    if (
      out.length > 1 &&
      Math.abs(out[0][0] - out[out.length - 1][0]) <= t &&
      Math.abs(out[0][1] - out[out.length - 1][1]) <= t
    ) {
      out.pop();
    }
    return out;
  }

  function roundedRectPoints(x, y, w, h, r, arcSegs) {
    var segs = arcSegs || 8;
    var rad = Math.max(0, Math.min(r || 0, w * 0.45, h * 0.45));
    if (rad < 1e-4) {
      return [
        roundPt(x, y),
        roundPt(x + w, y),
        roundPt(x + w, y + h),
        roundPt(x, y + h)
      ];
    }
    var pts = [];
    var corners = [
      [x + w - rad, y + rad, -Math.PI / 2, 0],
      [x + w - rad, y + h - rad, 0, Math.PI / 2],
      [x + rad, y + h - rad, Math.PI / 2, Math.PI],
      [x + rad, y + rad, Math.PI, 1.5 * Math.PI]
    ];
    for (var c = 0; c < corners.length; c++) {
      var cx = corners[c][0], cy = corners[c][1], a0 = corners[c][2], a1 = corners[c][3];
      for (var i = 0; i <= segs; i++) {
        var ang = a0 + (a1 - a0) * (i / segs);
        pts.push(roundPt(cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)));
      }
    }
    return dedupeConsecutive(pts);
  }

  function rubElHizbStarPoints(cx, cy, outerR) {
    var s = outerR / Math.SQRT2;
    var rIn = s / Math.cos(Math.PI / 8);
    var pts = [];
    for (var k = 0; k < 16; k++) {
      var ang = k * (Math.PI / 8);
      var rad = (k % 2 === 0) ? outerR : rIn;
      pts.push(roundPt(cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)));
    }
    return pts;
  }

  function regularPolygonPoints(cx, cy, r, sides, phaseRad) {
    var ph = phaseRad || 0;
    var pts = [];
    for (var k = 0; k < sides; k++) {
      var ang = ph + (2 * Math.PI * k) / sides;
      pts.push(roundPt(cx + r * Math.cos(ang), cy + r * Math.sin(ang)));
    }
    return pts;
  }

  function archGeomParams(ox, oy, w, h, pointedRatio) {
    var pr = pointedRatio || 0;
    var cx = ox + w * 0.5;
    var rx = w * 0.5;
    var maxArchH = h * 0.62;
    if (pr > 1e-4) {
      var e = rx * pr;
      var ra = rx + e;
      var archH = Math.sqrt(Math.max(1, ra * ra - e * e));
      if (archH <= maxArchH) {
        return { mode: 'pointed', cx: cx, rx: rx, e: e, ra: ra, arch_h: archH, y_spring: oy + h - archH };
      }
    }
    var ry = Math.min(rx, h * 0.56);
    return { mode: 'ellipse', cx: cx, rx: rx, ry: ry, arch_h: ry, y_spring: oy + h - ry };
  }

  function archYAtX(x, ox, oy, w, h, inset, pointedRatio) {
    var ins = inset || 0;
    var g = archGeomParams(ox, oy, w, h, pointedRatio || 0);
    var cx = g.cx;
    var rxI = g.rx - ins;
    if (rxI <= 1e-4 || x < cx - rxI - 1e-6 || x > cx + rxI + 1e-6) return null;
    if (g.mode === 'pointed') {
      var ri = g.ra - ins;
      var e = g.e;
      if (ri <= e + 1e-4) return g.y_spring;
      var dx = x >= cx ? (x - (cx - e)) : ((cx + e) - x);
      return g.y_spring + Math.sqrt(Math.max(0, ri * ri - dx * dx));
    }
    var ryI = g.ry - ins;
    if (ryI <= 1e-4) return g.y_spring;
    var t = Math.max(-1, Math.min(1, (x - cx) / rxI));
    return g.y_spring + ryI * Math.sqrt(Math.max(0, 1 - t * t));
  }

  function archProfilePoints(ox, oy, w, h, inset, bottomR, pointedRatio, arcSegs) {
    var ins = inset || 0;
    var brIn = bottomR == null ? 4.0 : bottomR;
    var pr = pointedRatio || 0;
    var segs = arcSegs || 36;
    var g = archGeomParams(ox, oy, w, h, pr);
    var cx = g.cx;
    var ySpring = g.y_spring;
    var xLeft = ox + ins;
    var xRight = ox + w - ins;
    var yBot = oy + ins;
    if (xRight - xLeft < 2 || ySpring < yBot + 1) {
      return roundedRectPoints(xLeft, yBot, Math.max(2, xRight - xLeft), Math.max(2, h - 2 * ins), 0);
    }
    var br = Math.max(0, Math.min(brIn, (xRight - xLeft) * 0.25, (ySpring - yBot) * 0.45));
    var pts = [];
    var i, ang;

    if (br > 1e-3) {
      for (i = 0; i < 6; i++) {
        ang = -Math.PI * 0.5 + (Math.PI * 0.5) * (i / 5);
        pts.push(roundPt(xRight - br + br * Math.cos(ang), yBot + br + br * Math.sin(ang)));
      }
    } else {
      pts.push(roundPt(xRight, yBot));
    }

    if (g.mode === 'pointed') {
      var ri = g.ra - ins;
      var e = g.e;
      var halfSegs = Math.max(8, Math.floor(segs / 2));
      var angApex = Math.acos(Math.max(-1, Math.min(1, e / Math.max(ri, 1e-4))));
      for (i = 0; i <= halfSegs; i++) {
        ang = angApex * (i / halfSegs);
        pts.push(roundPt((cx - e) + ri * Math.cos(ang), ySpring + ri * Math.sin(ang)));
      }
      for (i = 1; i <= halfSegs; i++) {
        ang = (Math.PI - angApex) + angApex * (i / halfSegs);
        pts.push(roundPt((cx + e) + ri * Math.cos(ang), ySpring + ri * Math.sin(ang)));
      }
    } else {
      var rxI = g.rx - ins;
      var ryI = g.ry - ins;
      for (i = 0; i <= segs; i++) {
        ang = Math.PI * (i / segs);
        pts.push(roundPt(cx + rxI * Math.cos(ang), ySpring + ryI * Math.sin(ang)));
      }
    }

    if (br > 1e-3) {
      for (i = 0; i < 6; i++) {
        ang = Math.PI + (Math.PI * 0.5) * (i / 5);
        pts.push(roundPt(xLeft + br + br * Math.cos(ang), yBot + br + br * Math.sin(ang)));
      }
    } else {
      pts.push(roundPt(xLeft, yBot));
    }
    return dedupeConsecutive(pts);
  }

  function offsetPolygon(pts, delta) {
    var n = pts.length;
    if (n < 3 || Math.abs(delta) < 1e-6) {
      return pts.map(function (p) { return [p[0], p[1]]; });
    }
    var edges = [];
    for (var i = 0; i < n; i++) {
      var x1 = pts[i][0], y1 = pts[i][1];
      var x2 = pts[(i + 1) % n][0], y2 = pts[(i + 1) % n][1];
      var dx = x2 - x1, dy = y2 - y1;
      var len = Math.hypot(dx, dy);
      if (len < 1e-9) continue;
      var nx = dy / len, ny = -dx / len;
      edges.push([x1 + nx * delta, y1 + ny * delta, dx / len, dy / len]);
    }
    var m = edges.length;
    if (m < 3) return pts.map(function (p) { return [p[0], p[1]]; });
    var out = [];
    for (var j = 0; j < m; j++) {
      var e1 = edges[(j - 1 + m) % m];
      var e2 = edges[j];
      var denom = e1[2] * e2[3] - e1[3] * e2[2];
      if (Math.abs(denom) < 1e-7) {
        out.push(roundPt(e2[0], e2[1]));
      } else {
        var t = ((e2[0] - e1[0]) * e2[3] - (e2[1] - e1[1]) * e2[2]) / denom;
        var ix = e1[0] + t * e1[2];
        var iy = e1[1] + t * e1[3];
        if (Math.hypot(ix - e2[0], iy - e2[1]) > Math.abs(delta) * 5.0) {
          out.push(roundPt(e2[0], e2[1]));
        } else {
          out.push(roundPt(ix, iy));
        }
      }
    }
    return dedupeConsecutive(out);
  }

  function gridToClosedPolylines(gridRows, originX, originY, cellSize) {
    var rows = gridRows.length;
    var filled = {};
    for (var rTop = 0; rTop < rows; rTop++) {
      var line = gridRows[rTop];
      var rUp = rows - 1 - rTop;
      for (var c = 0; c < line.length; c++) {
        if (line[c] === '#') filled[c + ',' + rUp] = [c, rUp];
      }
    }
    var remaining = {};
    function addEdge(u, v) {
      var k = u[0] + ',' + u[1];
      if (!remaining[k]) remaining[k] = [];
      remaining[k].push(v);
    }
    var keys = Object.keys(filled);
    for (var ki = 0; ki < keys.length; ki++) {
      var cell = filled[keys[ki]];
      var cx = cell[0], cy = cell[1];
      if (!filled[cx + ',' + (cy - 1)]) addEdge([cx, cy], [cx + 1, cy]);
      if (!filled[(cx + 1) + ',' + cy]) addEdge([cx + 1, cy], [cx + 1, cy + 1]);
      if (!filled[cx + ',' + (cy + 1)]) addEdge([cx + 1, cy + 1], [cx, cy + 1]);
      if (!filled[(cx - 1) + ',' + cy]) addEdge([cx, cy + 1], [cx, cy]);
    }

    function popNextEdge(curr, prevDir) {
      var ck = curr[0] + ',' + curr[1];
      var cands = remaining[ck];
      if (!cands || !cands.length) return null;
      if (cands.length === 1 || !prevDir) {
        var nxt = cands.shift();
        if (!cands.length) delete remaining[ck];
        return nxt;
      }
      var px = prevDir[0], py = prevDir[1];
      var bestIdx = 0;
      var bestScore = -999;
      for (var i = 0; i < cands.length; i++) {
        var dx = cands[i][0] - curr[0];
        var dy = cands[i][1] - curr[1];
        var cross = px * dy - py * dx;
        var dot = px * dx + py * dy;
        var score = cross < 0 ? 3 : (cross === 0 && dot > 0 ? 2 : 1);
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      var chosen = cands.splice(bestIdx, 1)[0];
      if (!cands.length) delete remaining[ck];
      return chosen;
    }

    var loops = [];
    while (true) {
      var rKeys = Object.keys(remaining);
      if (!rKeys.length) break;
      var parts = rKeys[0].split(',');
      var start = [parseInt(parts[0], 10), parseInt(parts[1], 10)];
      var nxt = popNextEdge(start, null);
      if (!nxt) break;
      var loop = [start];
      var prev = start;
      var curr = nxt;
      var guard = 0;
      while ((curr[0] !== start[0] || curr[1] !== start[1]) && guard < 10000) {
        loop.push(curr);
        var pdir = [curr[0] - prev[0], curr[1] - prev[1]];
        var nn = popNextEdge(curr, pdir);
        if (!nn) break;
        prev = curr;
        curr = nn;
        guard++;
      }
      if (loop.length >= 4) loops.push(loop);
    }

    var polylines = [];
    for (var li = 0; li < loops.length; li++) {
      var lp = loops[li];
      var simplified = [];
      var n = lp.length;
      for (var vi = 0; vi < n; vi++) {
        var pPrev = lp[(vi - 1 + n) % n];
        var pCurr = lp[vi];
        var pNext = lp[(vi + 1) % n];
        var d1x = pCurr[0] - pPrev[0], d1y = pCurr[1] - pPrev[1];
        var d2x = pNext[0] - pCurr[0], d2y = pNext[1] - pCurr[1];
        if (d1x * d2y - d1y * d2x !== 0) {
          simplified.push(pCurr);
        }
      }
      if (simplified.length >= 3) {
        polylines.push(simplified.map(function (pt) {
          return roundPt(originX + pt[0] * cellSize, originY + pt[1] * cellSize);
        }));
      }
    }
    return polylines;
  }

  function renderCncTextPolylines(text, cx, cy, maxW, maxH, charGapCells, allowWrap) {
    var gapCells = charGapCells == null ? 1.2 : charGapCells;
    var cleaned = [];
    var up = String(text || '').toUpperCase();
    for (var i = 0; i < up.length; i++) {
      var ch = up[i];
      if (CNC_FONT_5X7[ch]) cleaned.push(ch);
      else if (ch === ',' || ch === "'" || ch === '`') cleaned.push(' ');
      else if (ch === '_' || ch === '–' || ch === '—') cleaned.push('-');
    }
    var norm = cleaned.join('').replace(/\s+/g, ' ').trim();
    if (!norm || maxW <= 2 || maxH <= 2) return { polylines: [], cell: 0 };

    function lineWidthCells(lineStr) {
      var total = 0;
      for (var idx = 0; idx < lineStr.length; idx++) {
        var g = CNC_FONT_5X7[lineStr[idx]] || CNC_FONT_5X7[' '];
        total += g[0].length;
        if (idx < lineStr.length - 1) total += gapCells;
      }
      return Math.max(1, total);
    }

    var lines = [norm];
    if (allowWrap && norm.length > 15 && norm.indexOf(' ') >= 0) {
      var singleCell = Math.min(maxW / lineWidthCells(norm), maxH / 7.0);
      var words = norm.split(' ');
      var bestSplit = null;
      var bestMaxW = 1e9;
      for (var wi = 1; wi < words.length; wi++) {
        var l1 = words.slice(0, wi).join(' ');
        var l2 = words.slice(wi).join(' ');
        var mw = Math.max(lineWidthCells(l1), lineWidthCells(l2));
        if (mw < bestMaxW) {
          bestMaxW = mw;
          bestSplit = [l1, l2];
        }
      }
      if (bestSplit) {
        var twoCell = Math.min(maxW / bestMaxW, maxH / 16.0);
        if (twoCell > singleCell * 1.05) lines = bestSplit;
      }
    }

    var lineGap = 2.0;
    var maxLineCells = 1;
    for (var li = 0; li < lines.length; li++) {
      maxLineCells = Math.max(maxLineCells, lineWidthCells(lines[li]));
    }
    var totalHCells = lines.length * 7.0 + (lines.length - 1) * lineGap;
    var cell = Math.min(maxW / maxLineCells, maxH / totalHCells);
    if (cell <= 0.15) return { polylines: [], cell: 0 };

    var blockH = totalHCells * cell;
    var topY = cy + blockH * 0.5;
    var allPolys = [];
    for (var lIdx = 0; lIdx < lines.length; lIdx++) {
      var lineStr = lines[lIdx];
      var lwMm = lineWidthCells(lineStr) * cell;
      var xCur = cx - lwMm * 0.5;
      var yBase = topY - (lIdx + 1) * (7.0 * cell) - lIdx * (lineGap * cell);
      for (var ci = 0; ci < lineStr.length; ci++) {
        var cCh = lineStr[ci];
        var grid = CNC_FONT_5X7[cCh] || CNC_FONT_5X7[' '];
        var gw = grid[0].length;
        if (cCh !== ' ') {
          var polys = gridToClosedPolylines(grid, xCur, yBase, cell);
          for (var pi = 0; pi < polys.length; pi++) allPolys.push(polys[pi]);
        }
        xCur += (gw + gapCells) * cell;
      }
    }
    return { polylines: allPolys, cell: roundN(cell, 3) };
  }

  function keyholeSlotEntities(cx, cy, layer) {
    var lyr = layer || '04_OUTER_PROFILE';
    var rBig = 5.0;
    var rSmall = 2.5;
    var neckH = 12.0;
    var pts = [];
    var aNeck = Math.asin(rSmall / rBig);
    var startA = Math.PI / 2 + aNeck;
    var endA = 2.5 * Math.PI - aNeck;
    var i, ang;
    for (i = 0; i <= 16; i++) {
      ang = startA + (endA - startA) * (i / 16);
      pts.push(roundPt(cx + rBig * Math.cos(ang), cy + rBig * Math.sin(ang)));
    }
    for (i = 0; i <= 8; i++) {
      ang = Math.PI * (i / 8);
      pts.push(roundPt(cx + rSmall * Math.cos(ang), cy + neckH + rSmall * Math.sin(ang)));
    }
    return [{
      type: 'polyline',
      layer: lyr,
      points: dedupeConsecutive(pts),
      closed: true,
      meta: { kind: 'keyhole' }
    }];
  }

  function dogboneSlotReliefs(x, y, w, h, bitMm, layer) {
    var lyr = layer || '04_OUTER_PROFILE';
    var r = Math.max(0.5, bitMm / 2.0);
    var d = r / Math.SQRT2;
    var corners = [
      [x + d, y + d],
      [x + w - d, y + d],
      [x + w - d, y + h - d],
      [x + d, y + h - d]
    ];
    return corners.map(function (c) {
      return {
        type: 'circle',
        layer: lyr,
        cx: roundN(c[0], 4),
        cy: roundN(c[1], 4),
        r: roundN(r, 4),
        meta: { kind: 'dogbone' }
      };
    });
  }

  function buildKaabaReliefGroups(fx, fy, fw, fh) {
    var pad = Math.max(10.0, Math.min(fw, fh) * 0.046);
    var archT = Math.max(5.8, Math.min(fw, fh) * 0.025);
    var pointed = 0.28;
    var archOuter = archProfilePoints(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, 0, 3.0, pointed, 28);
    var archInner = archProfilePoints(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, archT, 2.0, pointed, 28).slice().reverse();

    var ix = fx + pad + archT;
    var iy = fy + pad + archT;
    var iw = fw - 2 * (pad + archT);
    var ih = fh - 2 * (pad + archT);
    var cx = fx + fw * 0.5;
    var u = Math.min(iw, ih * 0.68);
    var gapY = Math.max(5.0, u * 0.026);

    var groups = [['makkah_arch', [archOuter, archInner]]];

    var plinthW = iw * 0.78;
    var plinthH = Math.max(5.5, u * 0.027);
    var plinthY = iy + ih * 0.055;
    groups.push(['makkah_plinth', [roundedRectPoints(cx - plinthW * 0.5, plinthY, plinthW, plinthH, 1.5)]]);

    var shY = plinthY + plinthH + gapY;
    var shH = Math.max(11.0, u * 0.062);
    var shWb = iw * 0.68;
    var shWt = iw * 0.58;
    groups.push(['makkah_shadherwan', [[
      roundPt(cx - shWb * 0.5, shY),
      roundPt(cx + shWb * 0.5, shY),
      roundPt(cx + shWt * 0.5, shY + shH),
      roundPt(cx - shWt * 0.5, shY + shH)
    ]]]);

    var kw = iw * 0.55;
    var kx0 = cx - kw * 0.5;
    var bodyY = shY + shH + gapY;
    var bodyH = u * 0.375;
    var bodyOuter = roundedRectPoints(kx0, bodyY, kw, bodyH, 1.5);
    var doorW = Math.max(16.0, kw * 0.21);
    var doorH = bodyH * 0.54;
    var doorCx = cx + kw * 0.13;
    var doorY = bodyY + bodyH * 0.17;
    var doorHole = archProfilePoints(doorCx - doorW * 0.5, doorY, doorW, doorH, 0, 0.5, 0, 14).slice().reverse();
    groups.push(['makkah_body', [bodyOuter, doorHole]]);

    var hizY = bodyY + bodyH + gapY;
    var hizH = Math.max(12.0, u * 0.072);
    groups.push(['makkah_hizam', [roundedRectPoints(kx0, hizY, kw, hizH, 1.5)]]);

    var topY = hizY + hizH + gapY;
    var topH = Math.max(13.0, u * 0.080);
    groups.push(['makkah_crown', [roundedRectPoints(kx0, topY, kw, topH, 1.5)]]);

    var starR = Math.min(iw * 0.12, u * 0.115);
    var starCy = Math.max(topY + topH + starR * 1.45, iy + ih * 0.76);
    var starOuter = rubElHizbStarPoints(cx, starCy, starR);
    var starInner = regularPolygonPoints(cx, starCy, starR * 0.42, 8, Math.PI / 8).slice().reverse();
    groups.push(['makkah_star', [starOuter, starInner]]);

    var minFeat = Math.min(archT, plinthH, gapY, Math.max(4.5, starR * 0.28));
    return { groups: groups, minFeat: minFeat };
  }

  function buildNabawiReliefGroups(fx, fy, fw, fh) {
    var pad = Math.max(10.0, Math.min(fw, fh) * 0.046);
    var archT = Math.max(5.8, Math.min(fw, fh) * 0.025);
    var pointed = 0.28;
    var archOuter = archProfilePoints(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, 0, 3.0, pointed, 28);
    var archInner = archProfilePoints(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, archT, 2.0, pointed, 28).slice().reverse();

    var ix = fx + pad + archT;
    var iy = fy + pad + archT;
    var iw = fw - 2 * (pad + archT);
    var ih = fh - 2 * (pad + archT);
    var cx = fx + fw * 0.5;
    var u = Math.min(iw, ih * 0.68);
    var gapY = Math.max(5.0, u * 0.026);

    var groups = [['madinah_arch', [archOuter, archInner]]];

    var plinthW = iw * 0.78;
    var plinthH = Math.max(5.5, u * 0.027);
    var plinthY = iy + ih * 0.055;
    groups.push(['madinah_plinth', [roundedRectPoints(cx - plinthW * 0.5, plinthY, plinthW, plinthH, 1.5)]]);

    var colY = plinthY + plinthH + gapY;
    var colW = iw * 0.70;
    var colH = u * 0.295;
    var colX0 = cx - colW * 0.5;
    var colOuter = roundedRectPoints(colX0, colY, colW, colH, 1.5);
    var bayW = colW * 0.175;
    var bayH = colH * 0.64;
    var bayY = colY + colH * 0.14;
    var colPolys = [colOuter];
    var offs = [-0.29, 0.0, 0.29];
    for (var bi = 0; bi < offs.length; bi++) {
      var bx = cx + colW * offs[bi] - bayW * 0.5;
      colPolys.push(archProfilePoints(bx, bayY, bayW, bayH, 0, 0.5, 0.15, 14).slice().reverse());
    }
    groups.push(['madinah_colonnade', colPolys]);

    var domeY0 = colY + colH + gapY;
    var drumW = iw * 0.36;
    var drumH = Math.max(10.0, u * 0.065);
    var domeR = drumW * 0.53;
    var domeH = u * 0.315;
    var finR = Math.max(2.6, u * 0.015);
    var finH = Math.max(14.0, u * 0.085);
    var domePts = [
      roundPt(cx - drumW * 0.5, domeY0),
      roundPt(cx + drumW * 0.5, domeY0),
      roundPt(cx + drumW * 0.5, domeY0 + drumH),
      roundPt(cx + domeR, domeY0 + drumH)
    ];
    var segs = 18;
    var i, t, xOff, yOff;
    for (i = 1; i <= segs; i++) {
      t = i / segs;
      xOff = finR + (domeR - finR) * Math.pow(Math.cos(t * Math.PI * 0.5), 0.76);
      yOff = domeH * Math.sin(t * Math.PI * 0.5);
      domePts.push(roundPt(cx + xOff, domeY0 + drumH + yOff));
    }
    var finBaseY = domeY0 + drumH + domeH;
    var bulbR = finR * 1.45;
    domePts.push(
      roundPt(cx + finR, finBaseY + finH * 0.45),
      roundPt(cx + bulbR, finBaseY + finH * 0.68),
      roundPt(cx + finR * 0.75, finBaseY + finH),
      roundPt(cx - finR * 0.75, finBaseY + finH),
      roundPt(cx - bulbR, finBaseY + finH * 0.68),
      roundPt(cx - finR, finBaseY + finH * 0.45)
    );
    for (i = segs; i >= 1; i--) {
      t = i / segs;
      xOff = finR + (domeR - finR) * Math.pow(Math.cos(t * Math.PI * 0.5), 0.76);
      yOff = domeH * Math.sin(t * Math.PI * 0.5);
      domePts.push(roundPt(cx - xOff, domeY0 + drumH + yOff));
    }
    domePts.push(roundPt(cx - domeR, domeY0 + drumH), roundPt(cx - drumW * 0.5, domeY0 + drumH));
    groups.push(['madinah_dome', [dedupeConsecutive(domePts)]]);

    var minY0 = colY + colH + gapY;
    var sh1W = Math.max(10.0, iw * 0.058);
    var bal1W = sh1W * 1.52;
    var sh2W = sh1W * 0.84;
    var bal2W = sh2W * 1.50;
    var tipW = Math.max(4.2, sh2W * 0.44);
    var h1 = u * 0.195;
    var hb1 = Math.max(5.5, u * 0.029);
    var h2 = u * 0.155;
    var hb2 = Math.max(5.2, u * 0.027);
    var hCap = u * 0.130;

    var sides = [['madinah_minaret_l', -1], ['madinah_minaret_r', 1]];
    for (var si = 0; si < sides.length; si++) {
      var sideTag = sides[si][0];
      var sign = sides[si][1];
      var mx = cx + sign * (colW * 0.425);
      var yA = minY0;
      var yB = yA + h1;
      var yC = yB + hb1;
      var yD = yC + h2;
      var yE = yD + hb2;
      var yTop = yE + hCap;
      groups.push([sideTag, [dedupeConsecutive([
        roundPt(mx - sh1W * 0.5, yA),
        roundPt(mx + sh1W * 0.5, yA),
        roundPt(mx + sh1W * 0.5, yB),
        roundPt(mx + bal1W * 0.5, yB),
        roundPt(mx + bal1W * 0.5, yC),
        roundPt(mx + sh2W * 0.5, yC),
        roundPt(mx + sh2W * 0.5, yD),
        roundPt(mx + bal2W * 0.5, yD),
        roundPt(mx + bal2W * 0.5, yE),
        roundPt(mx + sh2W * 0.46, yE),
        roundPt(mx + tipW * 0.5, yTop),
        roundPt(mx - tipW * 0.5, yTop),
        roundPt(mx - sh2W * 0.46, yE),
        roundPt(mx - bal2W * 0.5, yE),
        roundPt(mx - bal2W * 0.5, yD),
        roundPt(mx - sh2W * 0.5, yD),
        roundPt(mx - sh2W * 0.5, yC),
        roundPt(mx - bal1W * 0.5, yC),
        roundPt(mx - bal1W * 0.5, yB),
        roundPt(mx - sh1W * 0.5, yB)
      ])]]);
    }
    var minFeat = Math.min(archT, plinthH, gapY, hb1, hb2, finR * 2, tipW);
    return { groups: groups, minFeat: minFeat };
  }

  // Lightweight Custom SVG Parser (works in Browser & Headless JS runtimes)
  function parseSvgPathD(d) {
    var tokens = String(d || '').match(/[MmLlHhVvCcQqZz]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || [];
    var subpaths = [];
    var curr = [];
    var cx = 0, cy = 0, sx = 0, sy = 0;
    var idx = 0, cmd = '', n = tokens.length;
    var isCmd = function (tok) { return tok.length === 1 && /[A-Za-z]/.test(tok); };
    while (idx < n) {
      if (isCmd(tokens[idx])) { cmd = tokens[idx++]; }
      else if (!cmd) { idx++; continue; }
      if (cmd === 'M' || cmd === 'm') {
        if (curr.length) { subpaths.push(curr); curr = []; }
        if (idx + 1 >= n) break;
        var mx = parseFloat(tokens[idx++]), my = parseFloat(tokens[idx++]);
        if (cmd === 'm') { cx += mx; cy += my; } else { cx = mx; cy = my; }
        sx = cx; sy = cy;
        curr.push([cx, cy]);
        cmd = cmd === 'm' ? 'l' : 'L';
      } else if (cmd === 'L' || cmd === 'l') {
        if (idx + 1 >= n) break;
        var lx = parseFloat(tokens[idx++]), ly = parseFloat(tokens[idx++]);
        if (cmd === 'l') { cx += lx; cy += ly; } else { cx = lx; cy = ly; }
        curr.push([cx, cy]);
      } else if (cmd === 'H' || cmd === 'h') {
        var hx = parseFloat(tokens[idx++]);
        cx = cmd === 'h' ? cx + hx : hx;
        curr.push([cx, cy]);
      } else if (cmd === 'V' || cmd === 'v') {
        var vy = parseFloat(tokens[idx++]);
        cy = cmd === 'v' ? cy + vy : vy;
        curr.push([cx, cy]);
      } else if (cmd === 'Q' || cmd === 'q') {
        if (idx + 3 >= n) break;
        var qx = parseFloat(tokens[idx++]), qy = parseFloat(tokens[idx++]);
        var ex = parseFloat(tokens[idx++]), ey = parseFloat(tokens[idx++]);
        if (cmd === 'q') { qx += cx; qy += cy; ex += cx; ey += cy; }
        var x0 = cx, y0 = cy;
        for (var s = 1; s <= 8; s++) {
          var t = s / 8, mt = 1 - t;
          curr.push([mt * mt * x0 + 2 * mt * t * qx + t * t * ex, mt * mt * y0 + 2 * mt * t * qy + t * t * ey]);
        }
        cx = ex; cy = ey;
      } else if (cmd === 'C' || cmd === 'c') {
        if (idx + 5 >= n) break;
        var c1x = parseFloat(tokens[idx++]), c1y = parseFloat(tokens[idx++]);
        var c2x = parseFloat(tokens[idx++]), c2y = parseFloat(tokens[idx++]);
        var fx = parseFloat(tokens[idx++]), fy = parseFloat(tokens[idx++]);
        if (cmd === 'c') { c1x += cx; c1y += cy; c2x += cx; c2y += cy; fx += cx; fy += cy; }
        var bx0 = cx, by0 = cy;
        for (var bs = 1; bs <= 10; bs++) {
          var bt = bs / 10, bmt = 1 - bt;
          curr.push([
            bmt * bmt * bmt * bx0 + 3 * bmt * bmt * bt * c1x + 3 * bmt * bt * bt * c2x + bt * bt * bt * fx,
            bmt * bmt * bmt * by0 + 3 * bmt * bmt * bt * c1y + 3 * bmt * bt * bt * c2y + bt * bt * bt * fy
          ]);
        }
        cx = fx; cy = fy;
      } else if (cmd === 'Z' || cmd === 'z') {
        if (curr.length) { subpaths.push(curr); curr = []; }
        cx = sx; cy = sy; cmd = '';
      } else {
        idx++;
      }
    }
    if (curr.length) subpaths.push(curr);
    return subpaths;
  }

  function parseCustomSvg(svgText, targetBox) {
    var txt = String(svgText || '').trim();
    if (!txt) return { polylines: [], info: { shape_count: 0 } };
    var rawShapes = [];
    var attrVal = function (tagStr, name, def) {
      var m = tagStr.match(new RegExp('\\b' + name + '\\s*=\\s*["\']([^"\']*)["\']', 'i'));
      if (!m) return def;
      var num = parseFloat(m[1]);
      return Number.isFinite(num) ? num : def;
    };
    var attrStr = function (tagStr, name) {
      var m = tagStr.match(new RegExp('\\b' + name + '\\s*=\\s*["\']([^"\']*)["\']', 'i'));
      return m ? m[1] : '';
    };
    var tags = txt.match(/<(rect|polygon|polyline|circle|ellipse|line|path)\b[^>]*>/gi) || [];
    for (var ti = 0; ti < tags.length; ti++) {
      var tag = tags[ti];
      var tName = (tag.match(/^<(\w+)/i) || ['', ''])[1].toLowerCase();
      if (tName === 'rect') {
        var rw = attrVal(tag, 'width', 0), rh = attrVal(tag, 'height', 0);
        if (rw > 0 && rh > 0) {
          rawShapes.push(roundedRectPoints(attrVal(tag, 'x', 0), attrVal(tag, 'y', 0), rw, rh, attrVal(tag, 'rx', attrVal(tag, 'ry', 0)), 6));
        }
      } else if (tName === 'polygon' || tName === 'polyline') {
        var nums = (attrStr(tag, 'points').match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/g) || []).map(Number);
        var pts = [];
        for (var pi = 0; pi + 1 < nums.length; pi += 2) pts.push([nums[pi], nums[pi + 1]]);
        if (pts.length >= 3) rawShapes.push(pts);
      } else if (tName === 'circle') {
        var r = attrVal(tag, 'r', 0);
        if (r > 0) rawShapes.push(regularPolygonPoints(attrVal(tag, 'cx', 0), attrVal(tag, 'cy', 0), r, 32));
      } else if (tName === 'ellipse') {
        var rx = attrVal(tag, 'rx', 0), ry = attrVal(tag, 'ry', 0);
        if (rx > 0 && ry > 0) {
          var ecx = attrVal(tag, 'cx', 0), ecy = attrVal(tag, 'cy', 0);
          var ep = [];
          for (var ek = 0; ek < 32; ek++) ep.push([ecx + rx * Math.cos(2 * Math.PI * ek / 32), ecy + ry * Math.sin(2 * Math.PI * ek / 32)]);
          rawShapes.push(ep);
        }
      } else if (tName === 'path') {
        var sps = parseSvgPathD(attrStr(tag, 'd'));
        for (var si = 0; si < sps.length; si++) {
          if (sps[si].length >= 3) rawShapes.push(sps[si]);
        }
      }
    }
    if (!rawShapes.length) return { polylines: [], info: { shape_count: 0 } };
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var sIdx = 0; sIdx < rawShapes.length; sIdx++) {
      for (var pIdx = 0; pIdx < rawShapes[sIdx].length; pIdx++) {
        var pt = rawShapes[sIdx][pIdx];
        if (pt[0] < minX) minX = pt[0];
        if (pt[0] > maxX) maxX = pt[0];
        if (pt[1] < minY) minY = pt[1];
        if (pt[1] > maxY) maxY = pt[1];
      }
    }
    var srcW = Math.max(1e-4, maxX - minX);
    var srcH = Math.max(1e-4, maxY - minY);
    var tx = targetBox[0], ty = targetBox[1], tw = targetBox[2], th = targetBox[3];
    var scale = Math.min(tw / srcW, th / srcH);
    var offX = tx + (tw - srcW * scale) * 0.5;
    var offY = ty + (th - srcH * scale) * 0.5;

    var outPolys = [];
    var minDim = 9999;
    for (var j = 0; j < rawShapes.length; j++) {
      var mapped = dedupeConsecutive(rawShapes[j].map(function (p) {
        return roundPt(offX + (p[0] - minX) * scale, offY + (maxY - p[1]) * scale);
      }));
      if (mapped.length >= 3) {
        if (polygonSignedArea(mapped) < 0) mapped.reverse();
        var xs = mapped.map(function (p) { return p[0]; });
        var ys = mapped.map(function (p) { return p[1]; });
        minDim = Math.min(minDim, Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys));
        outPolys.push(mapped);
      }
    }
    return {
      polylines: outPolys,
      info: { shape_count: outPolys.length, scale_factor: roundN(scale, 4), min_feature_mm: minDim < 9999 ? roundN(minDim, 2) : 0 }
    };
  }

  function normalizeParams(raw) {
    var r = raw || {};
    var tid = String(r.template_id || 'allah_muhammad_pair');
    if (!TEMPLATE_DEFAULTS[tid]) tid = 'allah_muhammad_pair';
    var tdef = TEMPLATE_DEFAULTS[tid];
    var wMm = Math.max(80, Math.min(2400, Number(r.w_mm || tdef.w_mm)));
    var hMm = Math.max(80, Math.min(2400, Number(r.h_mm || tdef.h_mm)));
    var fbRaw = r.frame_border_mm != null ? Number(r.frame_border_mm) : tdef.frame_border_mm;
    var fb = Math.max(6, Math.min(Math.min(wMm, hMm) * 0.32, fbRaw));
    var bitMm = Number(r.bit_mm || 3.175);
    var clearance = r.clearance_mm != null ? Number(r.clearance_mm) : 0.2;
    var flutePitch = Math.max(6, Math.min(40, Number(r.flute_pitch_mm || tdef.flute_pitch_mm)));
    var cornerR = Math.max(0, Number(r.corner_radius_mm != null ? r.corner_radius_mm : tdef.corner_radius_mm));
    var sheetSize = String(r.sheet_size || r.bed || '1325');
    if (!SHEET_SIZES[sheetSize]) sheetSize = '1325';

    function toBool(v, defVal) {
      if (v === undefined || v === null) return defVal;
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0;
      var s = String(v).trim().toLowerCase();
      return s === '1' || s === 'true' || s === 'yes' || s === 'on';
    }

    var includeLed = toBool(r.include_led !== undefined ? r.include_led : r.led, true);
    var ledPower = (String(r.led_power || '').toLowerCase() === 'cordless' || r.cordless === true) ? 'cordless' : 'plug_in';
    var flatRaw = r.flat_no !== undefined ? r.flat_no : r.nameplate_flat;
    var famRaw = r.family_name !== undefined ? r.family_name : r.nameplate_family;
    var blessRaw = r.blessing !== undefined ? r.blessing : (r.nameplate_arabic !== undefined ? r.nameplate_arabic : r.arabic_text);

    return {
      template_id: tid,
      w_mm: roundN(wMm, 2),
      h_mm: roundN(hMm, 2),
      frame_border_mm: roundN(fb, 2),
      bit_mm: roundN(bitMm, 3),
      clearance_mm: roundN(Math.max(0, Math.min(1.5, clearance)), 3),
      flute_pitch_mm: roundN(flutePitch, 2),
      corner_radius_mm: roundN(cornerR, 2),
      include_led: includeLed,
      led_power: ledPower,
      include_align_pocket: toBool(r.include_align_pocket !== undefined ? r.include_align_pocket : r.align_pocket, true),
      include_glue_jig: toBool(r.include_glue_jig !== undefined ? r.include_glue_jig : r.glue_jig, true),
      mirror_acrylic: toBool(r.mirror_acrylic, true),
      dogbone: toBool(r.dogbone, true),
      custom_svg: String(r.custom_svg || '').trim(),
      qty: Math.max(1, Math.min(200, parseInt(r.qty || 1, 10) || 1)),
      sheet_size: sheetSize,
      kerf_mm: Math.max(4, Math.min(30, Number(r.kerf_mm || 10.0))),
      order_id: String(r.order_id || 'SLM-DRAFT').replace(/[^A-Za-z0-9_-]/g, '') || 'SLM-DRAFT',
      panel_gap_mm: Number(r.panel_gap_mm || 24.0),
      finish: String(r.finish || 'Burmese Teak').trim() || 'Burmese Teak',
      flat_no: flatRaw === undefined ? 'B-402' : String(flatRaw || '').trim().slice(0, 32),
      family_name: famRaw === undefined ? 'BAITUL RAHMAN' : String(famRaw || '').trim().slice(0, 40),
      blessing: blessRaw === undefined ? 'مَا شَاءَ اللَّهُ' : String(blessRaw || '').trim().slice(0, 40),
      arabic_text: String(r.arabic_text || '').trim().slice(0, 48),
      product_name: String(r.product_name || '').trim().slice(0, 80)
    };
  }

  function addAcrylicArtworkPolylines(entities, mockupAcrylic, polylines, params, mirrorAxisX, tag, group) {
    var clearance = params.clearance_mm;
    var doMirror = params.mirror_acrylic;
    var grpKey = group || tag;

    for (var i = 0; i < polylines.length; i++) {
      var poly = polylines[i];
      var isHole = polygonSignedArea(poly) < 0;
      mockupAcrylic.push({
        type: 'polyline',
        layer: '03_INNER_CUT',
        points: poly.map(function (p) { return [p[0], p[1]]; }),
        closed: true,
        meta: { kind: tag, group: grpKey, is_hole: isHole }
      });

      var mPts;
      if (doMirror) {
        mPts = poly.map(function (p) { return roundPt(2 * mirrorAxisX - p[0], p[1]); }).reverse();
      } else {
        mPts = poly.map(function (p) { return [p[0], p[1]]; });
      }
      entities.push({
        type: 'polyline',
        layer: '03_INNER_CUT',
        points: mPts,
        closed: true,
        meta: { kind: tag, group: grpKey, mirrored: doMirror, is_hole: isHole }
      });

      if (params.include_align_pocket) {
        entities.push({
          type: 'polyline',
          layer: '01_POCKET_ALIGN',
          points: offsetPolygon(poly, clearance),
          closed: true,
          meta: { kind: tag + '_pocket', group: grpKey, clearance_mm: clearance }
        });
      }

      if (params.include_glue_jig) {
        entities.push({
          type: 'polyline',
          layer: '05_GLUE_JIG',
          points: offsetPolygon(poly, 0.25),
          closed: true,
          meta: { kind: tag + '_jig', group: grpKey, clearance_mm: 0.25 }
        });
      }
    }
  }

  function addStandardPanelShell(entities, ox, oy, w, h, feltBox, fluteZones, params, addKeyholes) {
    var cr = params.corner_radius_mm;
    var fb = params.frame_border_mm;
    var pitch = params.flute_pitch_mm;
    var fx = feltBox[0], fy = feltBox[1], fw = feltBox[2], fh = feltBox[3];

    entities.push({
      type: 'polyline',
      layer: '04_OUTER_PROFILE',
      points: roundedRectPoints(ox, oy, w, h, cr),
      closed: true,
      meta: { kind: 'outer_profile' }
    });

    if (addKeyholes !== false) {
      var khInsetX = Math.max(24, Math.min(w * 0.18, 45));
      var khY = oy + h - Math.max(22, Math.min(h * 0.16, 36));
      if (w >= 180) {
        entities.push.apply(entities, keyholeSlotEntities(ox + khInsetX, khY));
        entities.push.apply(entities, keyholeSlotEntities(ox + w - khInsetX, khY));
      } else {
        entities.push.apply(entities, keyholeSlotEntities(ox + w * 0.5, khY));
      }
    }

    if (params.include_align_pocket) {
      entities.push({
        type: 'polyline',
        layer: '01_POCKET_ALIGN',
        points: roundedRectPoints(fx, fy, fw, fh, Math.max(2, cr * 0.4)),
        closed: true,
        meta: { kind: 'felt_recess' }
      });
    }

    var ledBridgeMm = 99.0;
    if (params.include_led) {
      var ledW = 10.5;
      var insetOuter = Math.max(6, Math.min(fb * 0.42, 11));
      var insetInner = insetOuter + ledW;
      if (w - 2 * insetInner > 30 && h - 2 * insetInner > 30) {
        entities.push({
          type: 'polyline',
          layer: '02_LED_CHANNEL',
          points: roundedRectPoints(ox + insetOuter, oy + insetOuter, w - 2 * insetOuter, h - 2 * insetOuter, Math.max(2, cr - 2)),
          closed: true,
          meta: { kind: 'led_channel_outer', width_mm: ledW }
        });
        entities.push({
          type: 'polyline',
          layer: '02_LED_CHANNEL',
          points: roundedRectPoints(ox + insetInner, oy + insetInner, w - 2 * insetInner, h - 2 * insetInner, Math.max(1, cr - 4)),
          closed: true,
          meta: { kind: 'led_channel_inner', width_mm: ledW }
        });
        entities.push({
          type: 'circle',
          layer: '02_LED_CHANNEL',
          cx: roundN(ox + w * 0.5, 4),
          cy: roundN(oy + insetOuter + ledW * 0.5, 4),
          r: 4.0,
          meta: { kind: 'led_wire_exit', diameter_mm: 8.0 }
        });
        ledBridgeMm = insetOuter;
      }
    }

    var fluteCount = 0;
    for (var zi = 0; zi < fluteZones.length; zi++) {
      var zx = fluteZones[zi][0], zy = fluteZones[zi][1], zw = fluteZones[zi][2], zh = fluteZones[zi][3];
      var xCur = zx + pitch * 0.5;
      while (xCur < zx + zw - 2) {
        if (fx + 1 < xCur && xCur < fx + fw - 1) {
          if (zy + zh > fy + fh + 2) {
            entities.push({
              type: 'line', layer: '06_FLUTE_GROOVES',
              x1: roundN(xCur, 4), y1: roundN(fy + fh + 1, 4),
              x2: roundN(xCur, 4), y2: roundN(zy + zh - 1, 4),
              meta: { kind: 'flute' }
            });
            fluteCount++;
          }
          if (fy - 2 > zy) {
            entities.push({
              type: 'line', layer: '06_FLUTE_GROOVES',
              x1: roundN(xCur, 4), y1: roundN(zy + 1, 4),
              x2: roundN(xCur, 4), y2: roundN(fy - 1, 4),
              meta: { kind: 'flute' }
            });
            fluteCount++;
          }
        } else {
          entities.push({
            type: 'line', layer: '06_FLUTE_GROOVES',
            x1: roundN(xCur, 4), y1: roundN(zy + 2, 4),
            x2: roundN(xCur, 4), y2: roundN(zy + zh - 2, 4),
            meta: { kind: 'flute' }
          });
          fluteCount++;
        }
        xCur += pitch;
      }
    }

    var pinIn = Math.max(7, Math.min(fb * 0.5, 11));
    var pins = [
      [ox + pinIn, oy + pinIn],
      [ox + w - pinIn, oy + pinIn],
      [ox + w - pinIn, oy + h - pinIn],
      [ox + pinIn, oy + h - pinIn]
    ];
    for (var pi = 0; pi < pins.length; pi++) {
      entities.push({
        type: 'circle', layer: '07_REG_PINS',
        cx: roundN(pins[pi][0], 4), cy: roundN(pins[pi][1], 4), r: 1.5,
        meta: { kind: 'reg_pin', diameter_mm: 3.0 }
      });
    }

    return {
      ox: ox, oy: oy, w_mm: w, h_mm: h, shape: 'rect',
      felt_box: { x: roundN(fx, 2), y: roundN(fy, 2), w: roundN(fw, 2), h: roundN(fh, 2) },
      flute_zones: fluteZones.map(function (z) { return { x: roundN(z[0], 2), y: roundN(z[1], 2), w: roundN(z[2], 2), h: roundN(z[3], 2) }; }),
      led_bridge_mm: roundN(ledBridgeMm, 2),
      flute_count: fluteCount
    };
  }

  function addArchPanelShell(entities, ox, oy, w, h, params, pointedRatio) {
    var pr = pointedRatio || 0;
    var cr = params.corner_radius_mm;
    var fb = params.frame_border_mm;
    var pitch = params.flute_pitch_mm;
    var ag = archGeomParams(ox, oy, w, h, pr);
    var ySpring = ag.y_spring;
    var cx = ox + w * 0.5;

    var outerPts = archProfilePoints(ox, oy, w, h, 0, cr, pr, 40);
    entities.push({
      type: 'polyline', layer: '04_OUTER_PROFILE', points: outerPts, closed: true,
      meta: { kind: 'outer_profile', shape: 'arch' }
    });

    if (w >= 180) {
      var khOff = Math.max(28, Math.min(w * 0.23, 72));
      var yArchKh = archYAtX(cx + khOff, ox, oy, w, h, fb + 12, pr);
      var khY = Math.min(ySpring + 36, yArchKh != null ? (yArchKh - 22) : (ySpring - 10));
      khY = Math.max(oy + h * 0.52, khY);
      entities.push.apply(entities, keyholeSlotEntities(cx - khOff, khY));
      entities.push.apply(entities, keyholeSlotEntities(cx + khOff, khY));
    } else {
      entities.push.apply(entities, keyholeSlotEntities(cx, oy + h * 0.65));
    }

    var feltPts = archProfilePoints(ox, oy, w, h, fb, Math.max(2, cr * 0.4), pr, 36);
    if (params.include_align_pocket) {
      entities.push({
        type: 'polyline', layer: '01_POCKET_ALIGN', points: feltPts, closed: true,
        meta: { kind: 'felt_recess', shape: 'arch' }
      });
    }

    var ledBridgeMm = 99.0;
    if (params.include_led) {
      var ledW = 10.5;
      var insetOuter = Math.max(6, Math.min(fb * 0.42, 11));
      var insetInner = insetOuter + ledW;
      if (w - 2 * insetInner > 30 && h - 2 * insetInner > 30) {
        entities.push({
          type: 'polyline', layer: '02_LED_CHANNEL',
          points: archProfilePoints(ox, oy, w, h, insetOuter, Math.max(2, cr - 2), pr, 36),
          closed: true, meta: { kind: 'led_channel_outer', width_mm: ledW, shape: 'arch' }
        });
        entities.push({
          type: 'polyline', layer: '02_LED_CHANNEL',
          points: archProfilePoints(ox, oy, w, h, insetInner, Math.max(1, cr - 4), pr, 36),
          closed: true, meta: { kind: 'led_channel_inner', width_mm: ledW, shape: 'arch' }
        });
        entities.push({
          type: 'circle', layer: '02_LED_CHANNEL',
          cx: roundN(cx, 4), cy: roundN(oy + insetOuter + ledW * 0.5, 4), r: 4.0,
          meta: { kind: 'led_wire_exit', diameter_mm: 8.0 }
        });
        ledBridgeMm = insetOuter;
      }
    }

    var fluteCount = 0;
    var edgePad = 2.0;
    var xCur = ox + edgePad + pitch * 0.5;
    while (xCur < ox + w - edgePad - 1.5) {
      var yOuterTop = archYAtX(xCur, ox, oy, w, h, edgePad, pr);
      if (yOuterTop != null) {
        var yBot = oy + edgePad;
        if (ox + fb + 1 < xCur && xCur < ox + w - fb - 1) {
          var yFeltTop = archYAtX(xCur, ox, oy, w, h, fb, pr);
          if (yFeltTop != null && yOuterTop - (yFeltTop + 1) >= 3) {
            entities.push({
              type: 'line', layer: '06_FLUTE_GROOVES',
              x1: roundN(xCur, 4), y1: roundN(yFeltTop + 1, 4),
              x2: roundN(xCur, 4), y2: roundN(yOuterTop - 1, 4),
              meta: { kind: 'flute' }
            });
            fluteCount++;
          }
          if ((oy + fb - 1) - yBot >= 3) {
            entities.push({
              type: 'line', layer: '06_FLUTE_GROOVES',
              x1: roundN(xCur, 4), y1: roundN(yBot, 4),
              x2: roundN(xCur, 4), y2: roundN(oy + fb - 1, 4),
              meta: { kind: 'flute' }
            });
            fluteCount++;
          }
        } else if (yOuterTop - yBot >= 4) {
          entities.push({
            type: 'line', layer: '06_FLUTE_GROOVES',
            x1: roundN(xCur, 4), y1: roundN(yBot, 4),
            x2: roundN(xCur, 4), y2: roundN(yOuterTop - 1, 4),
            meta: { kind: 'flute' }
          });
          fluteCount++;
        }
      }
      xCur += pitch;
    }

    var pinIn = Math.max(7, Math.min(fb * 0.5, 11));
    var pins = [
      [ox + pinIn, oy + pinIn],
      [ox + w - pinIn, oy + pinIn],
      [ox + pinIn, ySpring],
      [ox + w - pinIn, ySpring]
    ];
    for (var pi = 0; pi < pins.length; pi++) {
      entities.push({
        type: 'circle', layer: '07_REG_PINS',
        cx: roundN(pins[pi][0], 4), cy: roundN(pins[pi][1], 4), r: 1.5,
        meta: { kind: 'reg_pin', diameter_mm: 3.0 }
      });
    }

    var fx = ox + fb, fy = oy + fb, fw = w - 2 * fb, fh = h - 2 * fb;
    return {
      ox: ox, oy: oy, w_mm: w, h_mm: h, shape: 'arch', pointed_ratio: pr, y_spring: roundN(ySpring, 2),
      felt_box: { x: roundN(fx, 2), y: roundN(fy, 2), w: roundN(fw, 2), h: roundN(fh, 2) },
      felt_points: feltPts, flute_zones: [],
      led_bridge_mm: roundN(ledBridgeMm, 2), flute_count: fluteCount
    };
  }

  function addRoundPanelShell(entities, ox, oy, diameter, params) {
    var fb = params.frame_border_mm;
    var pitch = params.flute_pitch_mm;
    var rOut = diameter * 0.5;
    var rFelt = Math.max(20, rOut - fb);
    var cx = ox + rOut;
    var cy = oy + rOut;

    entities.push({
      type: 'polyline', layer: '04_OUTER_PROFILE',
      points: regularPolygonPoints(cx, cy, rOut, 64), closed: true,
      meta: { kind: 'outer_profile', shape: 'round' }
    });

    if (diameter >= 180) {
      var khDx = rOut * 0.40, khDy = rOut * 0.36;
      entities.push.apply(entities, keyholeSlotEntities(cx - khDx, cy + khDy));
      entities.push.apply(entities, keyholeSlotEntities(cx + khDx, cy + khDy));
    } else {
      entities.push.apply(entities, keyholeSlotEntities(cx, cy + rOut * 0.45));
    }

    var feltPts = regularPolygonPoints(cx, cy, rFelt, 64);
    if (params.include_align_pocket) {
      entities.push({
        type: 'polyline', layer: '01_POCKET_ALIGN', points: feltPts, closed: true,
        meta: { kind: 'felt_recess', shape: 'round' }
      });
    }

    var ledBridgeMm = 99.0;
    if (params.include_led) {
      var ledW = 10.5;
      var insetOuter = Math.max(6, Math.min(fb * 0.40, 10));
      var insetInner = insetOuter + ledW;
      if (rOut - insetInner > 25) {
        entities.push({
          type: 'polyline', layer: '02_LED_CHANNEL',
          points: regularPolygonPoints(cx, cy, rOut - insetOuter, 64), closed: true,
          meta: { kind: 'led_channel_outer', width_mm: ledW, shape: 'round' }
        });
        entities.push({
          type: 'polyline', layer: '02_LED_CHANNEL',
          points: regularPolygonPoints(cx, cy, rOut - insetInner, 64), closed: true,
          meta: { kind: 'led_channel_inner', width_mm: ledW, shape: 'round' }
        });
        var rWire = rOut - insetOuter - ledW * 0.5;
        entities.push({
          type: 'circle', layer: '02_LED_CHANNEL',
          cx: roundN(cx, 4), cy: roundN(cy - rWire, 4), r: 4.0,
          meta: { kind: 'led_wire_exit', diameter_mm: 8.0 }
        });
        ledBridgeMm = insetOuter;
      }
    }

    var fluteCount = 0;
    var rFluteIn = rFelt + 1.5;
    var rFluteOut = rOut - 2.0;
    if (rFluteOut - rFluteIn >= 3) {
      var midCirc = 2 * Math.PI * ((rFluteIn + rFluteOut) * 0.5);
      var nFlutes = Math.max(16, Math.round(midCirc / pitch));
      for (var k = 0; k < nFlutes; k++) {
        var ang = (2 * Math.PI * k) / nFlutes;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        entities.push({
          type: 'line', layer: '06_FLUTE_GROOVES',
          x1: roundN(cx + rFluteIn * ca, 4), y1: roundN(cy + rFluteIn * sa, 4),
          x2: roundN(cx + rFluteOut * ca, 4), y2: roundN(cy + rFluteOut * sa, 4),
          meta: { kind: 'flute' }
        });
        fluteCount++;
      }
    }

    var pinIn = Math.max(7, Math.min(fb * 0.5, 11));
    var rPin = rOut - pinIn;
    var degs = [45, 135, 225, 315];
    for (var di = 0; di < degs.length; di++) {
      var rad = (degs[di] * Math.PI) / 180;
      entities.push({
        type: 'circle', layer: '07_REG_PINS',
        cx: roundN(cx + rPin * Math.cos(rad), 4), cy: roundN(cy + rPin * Math.sin(rad), 4), r: 1.5,
        meta: { kind: 'reg_pin', diameter_mm: 3.0 }
      });
    }

    return {
      ox: ox, oy: oy, w_mm: diameter, h_mm: diameter,
      cx: roundN(cx, 2), cy: roundN(cy, 2), r_out: roundN(rOut, 2), r_felt: roundN(rFelt, 2),
      shape: 'round',
      felt_box: { x: roundN(cx - rFelt, 2), y: roundN(cy - rFelt, 2), w: roundN(2 * rFelt, 2), h: roundN(2 * rFelt, 2) },
      felt_points: feltPts, flute_zones: [],
      led_bridge_mm: roundN(ledBridgeMm, 2), flute_count: fluteCount
    };
  }

  function computeBounds(entities) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    var hasAny = false;
    function bump(x, y) {
      hasAny = true;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    for (var i = 0; i < entities.length; i++) {
      var e = entities[i];
      if (e.type === 'polyline') {
        for (var j = 0; j < e.points.length; j++) bump(e.points[j][0], e.points[j][1]);
      } else if (e.type === 'line') {
        bump(e.x1, e.y1); bump(e.x2, e.y2);
      } else if (e.type === 'circle') {
        bump(e.cx - e.r, e.cy - e.r); bump(e.cx + e.r, e.cy + e.r);
      }
    }
    if (!hasAny) {
      return { min_x: 0, min_y: 0, max_x: 100, max_y: 100, width_mm: 100, height_mm: 100 };
    }
    return {
      min_x: roundN(minX, 2), min_y: roundN(minY, 2),
      max_x: roundN(maxX, 2), max_y: roundN(maxY, 2),
      width_mm: roundN(maxX - minX, 2), height_mm: roundN(maxY - minY, 2)
    };
  }

  function runDfmCheck(params, geometry) {
    var checks = [];
    var bit = params.bit_mm;
    var metrics = geometry.metrics;
    var minStroke = metrics.min_stroke_mm;
    var minGap = metrics.min_gap_mm;
    var fb = params.frame_border_mm;
    var minBridge = metrics.min_bridge_mm;
    var pieceCount = metrics.acrylic_piece_count;
    var w = params.w_mm;
    var h = params.h_mm;

    if (minGap < bit) {
      checks.push({
        level: 'fail', code: 'BIT_TOO_WIDE',
        title: bit + 'mm bit exceeds ' + minGap.toFixed(1) + 'mm min gap',
        detail: 'Switch to a 1.59mm or 2.0mm O-flute bit, or scale panel width up so inner calligraphy gaps exceed ' + bit + 'mm.'
      });
    } else if (minGap < bit * 1.25 || minStroke < bit * 1.1) {
      checks.push({
        level: 'warn', code: 'BIT_TIGHT',
        title: 'Tight clearance for ' + bit + 'mm bit',
        detail: 'Min stroke ' + minStroke.toFixed(1) + 'mm / gap ' + minGap.toFixed(1) + 'mm is close to ' + bit + 'mm cutter. A 2.0mm bit gives crisper inner corners.'
      });
    } else {
      checks.push({
        level: 'pass', code: 'BIT_CLEAR',
        title: bit + 'mm endmill clears all vectors',
        detail: 'Min stroke ' + minStroke.toFixed(1) + 'mm and min gap ' + minGap.toFixed(1) + 'mm clear the ' + bit + 'mm bit with margin.'
      });
    }

    if (fb < 8) {
      checks.push({
        level: 'fail', code: 'WALL_TOO_THIN',
        title: 'HDHMR border ' + fb.toFixed(1) + 'mm is too fragile',
        detail: 'Increase frame border to at least 12mm to prevent chipping during flute profiling.'
      });
    } else if (fb < 12) {
      checks.push({
        level: 'warn', code: 'WALL_THIN',
        title: 'HDHMR border ' + fb.toFixed(1) + 'mm (< 12mm recommended)',
        detail: '12mm+ border prevents delamination along outer wood flutes.'
      });
    } else {
      checks.push({
        level: 'pass', code: 'WALL_OK',
        title: 'HDHMR frame wall ' + fb.toFixed(1) + 'mm is solid',
        detail: 'Exceeds 12mm safe minimum for 18mm green HDHMR routing.'
      });
    }

    if (minBridge < 4) {
      checks.push({
        level: 'fail', code: 'BRIDGE_THIN',
        title: 'Thin bridge ' + minBridge.toFixed(1) + 'mm (< 4mm min)',
        detail: 'Material wall between rear LED groove / slot and outer edge is under 4mm.'
      });
    } else if (minBridge < 6) {
      checks.push({
        level: 'warn', code: 'BRIDGE_TIGHT',
        title: 'Narrow bridge ' + minBridge.toFixed(1) + 'mm',
        detail: 'Keep climb-cut feed moderate near the rear LED channel.'
      });
    } else {
      checks.push({
        level: 'pass', code: 'BRIDGE_OK',
        title: 'Minimum bridge ' + minBridge.toFixed(1) + 'mm (>= 4mm)',
        detail: 'Safe web thickness around LED channel, keyholes, and slots.'
      });
    }

    var fits6090 = (w <= 580 && h <= 880) || (h <= 580 && w <= 880);
    var fits1325 = (w <= 1200 && h <= 2420) || (h <= 1200 && w <= 2420);
    if (!fits1325) {
      checks.push({
        level: 'fail', code: 'BED_EXCEEDED',
        title: Math.round(w) + '×' + Math.round(h) + 'mm exceeds 1325 (4×8 ft) bed',
        detail: 'Split into modular panels under 1200×2420mm.'
      });
    } else if (params.sheet_size === '6090' && !fits6090) {
      checks.push({
        level: 'fail', code: 'BED_6090_EXCEEDED',
        title: Math.round(w) + '×' + Math.round(h) + 'mm does not fit 6090 bed',
        detail: 'Switch sheet/router bed to 1325 (1220×2440mm) or scale down below 580×880mm.'
      });
    } else if (!fits6090) {
      checks.push({
        level: 'pass', code: 'BED_1325_OK',
        title: 'Fits 1325 router bed (exceeds 6090)',
        detail: 'Panel ' + Math.round(w) + '×' + Math.round(h) + 'mm nests on 1220×2440mm industrial bed.'
      });
    } else {
      checks.push({
        level: 'pass', code: 'BED_ALL_OK',
        title: 'Fits both 6090 & 1325 CNC beds',
        detail: 'Panel ' + Math.round(w) + '×' + Math.round(h) + 'mm clears 600×900mm and 1220×2440mm working envelopes.'
      });
    }

    if (pieceCount > 1 && !params.include_glue_jig && !params.include_align_pocket) {
      checks.push({
        level: 'warn', code: 'FLOATING_PIECES',
        title: pieceCount + ' separate acrylic pieces with no locating aid',
        detail: 'Enable 1.0mm Align Pocket or 3mm MDF Glue Jig so Alif/star elements align dead straight.'
      });
    } else {
      var aid = (params.include_align_pocket && params.include_glue_jig)
        ? 'Align Pocket + Glue Jig'
        : (params.include_align_pocket ? '1.0mm Align Pocket' : '3mm MDF Glue Jig');
      checks.push({
        level: 'pass', code: 'FLOATING_INDEXED',
        title: pieceCount + ' acrylic pieces indexed via ' + aid,
        detail: 'Drop-in alignment keeps spacing crisp during hand assembly.'
      });
    }

    if (params.mirror_acrylic) {
      checks.push({
        level: 'pass', code: 'ACRYLIC_MIRRORED',
        title: '03_INNER_CUT mirrored for face-down cutting',
        detail: 'Protects mirror gold backing from hold-down & chip scratches.'
      });
    } else {
      checks.push({
        level: 'warn', code: 'ACRYLIC_NOT_MIRRORED',
        title: 'Acrylic cut is face-up (not X-mirrored)',
        detail: 'Keep protective film intact or enable Mirror Acrylic for face-down O-flute cutting.'
      });
    }

    var failC = 0, warnC = 0, passC = 0;
    for (var i = 0; i < checks.length; i++) {
      if (checks[i].level === 'fail') failC++;
      else if (checks[i].level === 'warn') warnC++;
      else passC++;
    }
    return {
      status: failC ? 'fail' : (warnC ? 'warn' : 'pass'),
      pass_count: passC,
      warn_count: warnC,
      fail_count: failC,
      checks: checks
    };
  }

  function packShelf(pieces, sheetW, sheetH, kerf) {
    if (!pieces.length) {
      return {
        sheetCount: 0,
        placements: [],
        remnant: {
          w_mm: roundN(sheetW, 1),
          h_mm: roundN(sheetH, 1),
          area_sqft: roundN((sheetW * sheetH) / 92903.04, 2),
          suggested_use: 'Full sheet available'
        }
      };
    }
    var placements = [];
    var sheetIdx = 0;
    var cursorX = kerf;
    var cursorY = kerf;
    var rowH = 0;

    var ordered = pieces.slice().sort(function (a, b) {
      var ma = Math.max(a.w, a.h), mb = Math.max(b.w, b.h);
      if (mb !== ma) return mb - ma;
      return (b.w * b.h) - (a.w * a.h);
    });

    for (var i = 0; i < ordered.length; i++) {
      var p = ordered[i];
      var pw = p.w, ph = p.h;
      var chosen = null;
      var tries = [[false, pw, ph], [true, ph, pw]];
      var ti;
      for (ti = 0; ti < tries.length; ti++) {
        if (cursorX + tries[ti][1] + kerf <= sheetW + 1e-6 && cursorY + tries[ti][2] + kerf <= sheetH + 1e-6) {
          chosen = tries[ti];
          break;
        }
      }
      if (!chosen) {
        cursorX = kerf;
        cursorY += rowH + kerf;
        rowH = 0;
        for (ti = 0; ti < tries.length; ti++) {
          if (cursorX + tries[ti][1] + kerf <= sheetW + 1e-6 && cursorY + tries[ti][2] + kerf <= sheetH + 1e-6) {
            chosen = tries[ti];
            break;
          }
        }
      }
      if (!chosen) {
        sheetIdx++;
        cursorX = kerf;
        cursorY = kerf;
        rowH = 0;
        if (pw + 2 * kerf <= sheetW && ph + 2 * kerf <= sheetH) chosen = [false, pw, ph];
        else if (ph + 2 * kerf <= sheetW && pw + 2 * kerf <= sheetH) chosen = [true, ph, pw];
        else chosen = [false, Math.min(pw, sheetW - 2 * kerf), Math.min(ph, sheetH - 2 * kerf)];
      }
      var pl = {
        sheet: sheetIdx,
        x: roundN(cursorX, 2),
        y: roundN(cursorY, 2),
        w: roundN(chosen[1], 2),
        h: roundN(chosen[2], 2),
        rotated: chosen[0],
        label: p.label
      };
      if (p.order_id !== undefined) pl.order_id = p.order_id;
      if (p.finish !== undefined) pl.finish = p.finish;
      if (p.color !== undefined) pl.color = p.color;
      if (p.product_name !== undefined) pl.product_name = p.product_name;
      placements.push(pl);
      cursorX += chosen[1] + kerf;
      rowH = Math.max(rowH, chosen[2]);
    }

    var sheetCount = sheetIdx + 1;
    var usedHLast = cursorY + rowH + kerf;
    var remH = Math.max(0, sheetH - usedHLast);
    var remW = Math.max(0, sheetW - 2 * kerf);
    var remSqft = (remW * remH) / 92903.04;
    var rightRemW = Math.max(0, sheetW - cursorX);
    var rightRemSqft = (rightRemW * rowH) / 92903.04;
    if (rightRemSqft > remSqft) {
      remW = rightRemW; remH = rowH; remSqft = rightRemSqft;
    }
    var nikahFit = Math.floor(remW / 165) * Math.floor(remH / 240);
    var suggestion = nikahFit >= 1
      ? ('Fits ' + nikahFit + '× Nikah Gift Stands (zero waste)')
      : (remSqft >= 1.5 ? 'Save to Remnant Rack for 3mm/18mm small plaques' : 'Small trim strip (test cuts / glue blocks)');

    return {
      sheetCount: sheetCount,
      placements: placements,
      remnant: {
        w_mm: roundN(remW, 1),
        h_mm: roundN(remH, 1),
        area_sqft: roundN(remSqft, 2),
        suggested_use: suggestion
      }
    };
  }

  function computeNestingAndBom(params, geometry) {
    var sz = SHEET_SIZES[params.sheet_size] || SHEET_SIZES['1325'];
    var sheetW = sz[0], sheetH = sz[1];
    var kerf = params.kerf_mm;
    var qty = params.qty;
    var tid = params.template_id;
    var w = params.w_mm, h = params.h_mm;
    var pieces = [];

    for (var i = 1; i <= qty; i++) {
      if (tid === 'allah_muhammad_pair') {
        pieces.push({ w: w, h: h, label: 'Allah #' + i }, { w: w, h: h, label: 'Muhammad #' + i });
      } else if (tid === 'allah_muhammad_arch') {
        pieces.push({ w: w, h: h, label: 'Allah Arch #' + i }, { w: w, h: h, label: 'Muhammad Arch #' + i });
      } else if (tid === 'allah_muhammad_round') {
        var diam = Math.min(w, h);
        pieces.push({ w: diam, h: diam, label: 'Allah Round #' + i }, { w: diam, h: diam, label: 'Muhammad Round #' + i });
      } else if (tid === 'makkah_madinah_pair') {
        pieces.push({ w: w, h: h, label: 'Makkah #' + i }, { w: w, h: h, label: 'Madinah #' + i });
      } else if (tid === 'nikah_gift_stand') {
        pieces.push({ w: w, h: h, label: 'Stand #' + i }, { w: w, h: 56, label: 'Base #' + i });
      } else if (tid === 'bismillah_foyer') {
        pieces.push({ w: w, h: h, label: 'Bismillah #' + i });
      } else if (tid === 'custom_nameplate') {
        pieces.push({ w: w, h: h, label: (params.flat_no || 'Nameplate') + ' #' + i });
      } else {
        pieces.push({ w: w, h: h, label: 'MasyaAllah #' + i });
      }
    }

    var packed = packShelf(pieces, sheetW, sheetH, kerf);
    var usedArea = 0;
    for (var pi = 0; pi < packed.placements.length; pi++) {
      usedArea += packed.placements[pi].w * packed.placements[pi].h;
    }
    var totalArea = packed.sheetCount * sheetW * sheetH;
    var utilPct = totalArea > 0 ? roundN(Math.min(99.5, (usedArea / totalArea) * 100), 1) : 0;

    var nesting = {
      sheet_size: params.sheet_size,
      sheet_w_mm: sheetW,
      sheet_h_mm: sheetH,
      kerf_mm: kerf,
      qty_units: qty,
      piece_count: pieces.length,
      sheet_count: packed.sheetCount,
      utilization_pct: utilPct,
      placements: packed.placements,
      remnant: packed.remnant
    };

    var mm2PerSqft = 92903.04;
    var unitWoodMm2 = 0;
    var unitFeltMm2 = 0;
    var ledM = 0;
    var totalFlutes = 0;
    for (var k = 0; k < geometry.panels.length; k++) {
      var pan = geometry.panels[k];
      unitWoodMm2 += pan.w_mm * pan.h_mm;
      totalFlutes += pan.flute_count || 0;
      if (pan.felt_box) {
        unitFeltMm2 += pan.felt_box.w * pan.felt_box.h;
        if (params.include_led) {
          ledM += (2 * (pan.w_mm + pan.h_mm) - 80) / 1000;
        }
      }
    }

    var unitWoodSqft = (unitWoodMm2 / mm2PerSqft) * 1.12;
    var unitFeltSqft = (unitFeltMm2 / mm2PerSqft) * 1.10;
    var unitAcrylicSqft = Math.max(0.18, unitFeltSqft * 0.56);
    var machMins = roundN(5.0 + unitWoodSqft * 3.2 + totalFlutes * 0.12 + (params.include_led ? 2.5 : 0), 1);

    var cHdhmr = Math.round(unitWoodSqft * 78);
    var cFelt = Math.round(unitFeltSqft * 68);
    var cAcrylic = Math.round(unitAcrylicSqft * 155);
    var cLedStrip = params.include_led ? Math.round(ledM * 65) : 0;
    var cPower = params.include_led ? (params.led_power === 'cordless' ? 220 : 95) : 0;
    var powerLabel = params.include_led
      ? (params.led_power === 'cordless' ? 'Cordless USB-C Battery Pack' : '12V Slim Plug-In Adapter')
      : 'No LED Power Supply';
    var cGluePack = Math.round(55 + unitWoodSqft * 8);
    var cMachine = Math.round(machMins * 2.5);
    var rateMyr = 1 / 16.5;

    var items = [
      { name: '18mm Green HDHMR', qty_label: unitWoodSqft.toFixed(2) + ' sqft', cost_inr: cHdhmr, cost_myr: roundN(cHdhmr * rateMyr, 2) },
      { name: '9mm Charcoal PET Acoustic Felt', qty_label: unitFeltSqft.toFixed(2) + ' sqft', cost_inr: cFelt, cost_myr: roundN(cFelt * rateMyr, 2) },
      { name: '3mm Mirror Gold Cast Acrylic', qty_label: unitAcrylicSqft.toFixed(2) + ' sqft', cost_inr: cAcrylic, cost_myr: roundN(cAcrylic * rateMyr, 2) },
      { name: '3000K Dotless COB LED Strip', qty_label: params.include_led ? (ledM.toFixed(2) + ' m') : 'Off', cost_inr: cLedStrip, cost_myr: roundN(cLedStrip * rateMyr, 2) },
      { name: powerLabel, qty_label: params.include_led ? '1 pc' : 'Off', cost_inr: cPower, cost_myr: roundN(cPower * rateMyr, 2) },
      { name: 'Adhesive, Keyholes & Safe Pack', qty_label: '1 kit', cost_inr: cGluePack, cost_myr: roundN(cGluePack * rateMyr, 2) },
      { name: 'CNC Router & Finishing Time', qty_label: Math.round(machMins) + ' min', cost_inr: cMachine, cost_myr: roundN(cMachine * rateMyr, 2) }
    ];

    var unitCostInr = 0, unitCostMyr = 0;
    for (var ii = 0; ii < items.length; ii++) {
      unitCostInr += items[ii].cost_inr;
      unitCostMyr += items[ii].cost_myr;
    }
    unitCostInr = Math.round(unitCostInr);
    unitCostMyr = roundN(unitCostMyr, 2);

    var rawSellInr = unitCostInr * 2.15;
    var suggestedSellInr = Math.max(499, Math.round(rawSellInr / 100) * 100 - 1);
    var grossProfitInr = Math.round(suggestedSellInr - unitCostInr);
    var marginPct = suggestedSellInr ? roundN((grossProfitInr / suggestedSellInr) * 100, 1) : 0;

    var rawSellMyr = Math.max(unitCostMyr * 2.15, suggestedSellInr / 10);
    var suggestedSellMyr = Math.max(49, Math.round(rawSellMyr / 10) * 10 - 1);
    var grossProfitMyr = roundN(suggestedSellMyr - unitCostMyr, 2);
    var marginPctMyr = suggestedSellMyr ? roundN((grossProfitMyr / suggestedSellMyr) * 100, 1) : 0;

    var bom = {
      qty: qty,
      machine_minutes_per_unit: machMins,
      items: items,
      unit_cost_inr: unitCostInr,
      suggested_sell_inr: suggestedSellInr,
      gross_profit_inr: grossProfitInr,
      margin_pct: marginPct,
      batch_cost_inr: Math.round(unitCostInr * qty),
      batch_revenue_inr: Math.round(suggestedSellInr * qty),
      batch_profit_inr: Math.round(grossProfitInr * qty),
      unit_cost_myr: unitCostMyr,
      suggested_sell_myr: suggestedSellMyr,
      gross_profit_myr: grossProfitMyr,
      margin_pct_myr: marginPctMyr,
      batch_cost_myr: roundN(unitCostMyr * qty, 2),
      batch_revenue_myr: roundN(suggestedSellMyr * qty, 2)
    };
    return { nesting: nesting, bom: bom };
  }

  function exportSvg(geometry, params) {
    var b = geometry.bounds;
    var pad = 12.0;
    var vw = b.width_mm + 2 * pad;
    var vh = b.height_mm + 2 * pad;
    var ox = b.min_x - pad;
    var maxY = b.max_y + pad;
    var tx = function (x) { return roundN(x - ox, 3); };
    var ty = function (y) { return roundN(maxY - y, 3); };

    var byLayer = {};
    for (var i = 0; i < geometry.entities.length; i++) {
      var e = geometry.entities[i];
      if (!byLayer[e.layer]) byLayer[e.layer] = [];
      byLayer[e.layer].push(e);
    }

    var drawOrder = [
      '06_FLUTE_GROOVES', '02_LED_CHANNEL', '05_GLUE_JIG',
      '01_POCKET_ALIGN', '03_INNER_CUT', '07_REG_PINS', '04_OUTER_PROFILE'
    ];
    var strokeWidths = {
      '04_OUTER_PROFILE': 1.1, '03_INNER_CUT': 0.9, '01_POCKET_ALIGN': 0.7,
      '02_LED_CHANNEL': 0.85, '05_GLUE_JIG': 0.65, '06_FLUTE_GROOVES': 0.55, '07_REG_PINS': 0.8
    };
    var dashArrays = {
      '02_LED_CHANNEL': ' stroke-dasharray="4 2.5"',
      '05_GLUE_JIG': ' stroke-dasharray="3 2"'
    };

    var title = escapeXml('Salma Studio CNC Vector — ' + geometry.template_name + ' (' + params.order_id + ')');
    var parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + vw.toFixed(2) + 'mm" height="' + vh.toFixed(2) + 'mm" viewBox="0 0 ' + vw.toFixed(2) + ' ' + vh.toFixed(2) + '">',
      '  <title>' + title + '</title>',
      '  <rect x="0" y="0" width="100%" height="100%" fill="#FAF7F2"/>'
    ];

    for (var di = 0; di < drawOrder.length; di++) {
      var lname = drawOrder[di];
      var ents = byLayer[lname] || [];
      if (!ents.length) continue;
      parts.push(
        '  <g id="' + lname + '" fill="none" stroke="' + LAYERS[lname].color + '" stroke-width="' + (strokeWidths[lname] || 0.8) + '" stroke-linecap="round" stroke-linejoin="round"' + (dashArrays[lname] || '') + '>'
      );
      for (var ei = 0; ei < ents.length; ei++) {
        var ent = ents[ei];
        if (ent.type === 'polyline') {
          var ptsStr = ent.points.map(function (p) { return tx(p[0]) + ',' + ty(p[1]); }).join(' ');
          var tag = ent.closed !== false ? 'polygon' : 'polyline';
          parts.push('    <' + tag + ' points="' + ptsStr + '"/>');
        } else if (ent.type === 'line') {
          parts.push('    <line x1="' + tx(ent.x1) + '" y1="' + ty(ent.y1) + '" x2="' + tx(ent.x2) + '" y2="' + ty(ent.y2) + '"/>');
        } else if (ent.type === 'circle') {
          parts.push('    <circle cx="' + tx(ent.cx) + '" cy="' + ty(ent.cy) + '" r="' + ent.r.toFixed(3) + '"/>');
        }
      }
      parts.push('  </g>');
    }
    parts.push('</svg>');
    return parts.join('\n');
  }

  function resolveFinishPalette(finishRaw) {
    var fLow = String(finishRaw || 'Burmese Teak').trim().toLowerCase();
    if (fLow.indexOf('white') >= 0 && fLow.indexOf('black') >= 0) {
      if (fLow.indexOf('white') < fLow.indexOf('black')) {
        return {
          id: 'white_black', wood_base: '#1A1918', wood_dark: '#0D0C0B',
          panel_fill: '#F5F2EC', panel_stroke: '#D8D2C6',
          art_fill: '#181716', art_stroke: '#181716', hairline: '#181716',
          wall_led: '#2A2623', wall_off: '#E4DED4'
        };
      }
      return {
        id: 'black_white', wood_base: '#151414', wood_dark: '#090909',
        panel_fill: '#1D1C1C', panel_stroke: '#333131',
        art_fill: '#F7F5F0', art_stroke: '#FFFFFF', hairline: '#F7F5F0',
        wall_led: '#191614', wall_off: '#2C2825'
      };
    }
    if (fLow.indexOf('ivory') >= 0 || fLow.indexOf('oak') >= 0) {
      return {
        id: 'ivory_oak', wood_base: '#C9A87C', wood_dark: '#9E7C52',
        panel_fill: '#F4EFE6', panel_stroke: '#DDD3C2',
        art_fill: 'url(#champagneGrad)', art_stroke: '#C69F59', hairline: 'url(#champagneGrad)',
        wall_led: '#2B2621', wall_off: '#E9E3D9'
      };
    }
    if (fLow.indexOf('obsidian') >= 0 || fLow.indexOf('matte black') >= 0) {
      return {
        id: 'matte_obsidian', wood_base: '#262320', wood_dark: '#141210',
        panel_fill: '#1E1C1B', panel_stroke: '#36322F',
        art_fill: 'url(#goldGrad)', art_stroke: '#FCE8B2', hairline: 'url(#goldGrad)',
        wall_led: '#171310', wall_off: '#25201C'
      };
    }
    if (fLow.indexOf('walnut') >= 0) {
      return {
        id: 'smoked_walnut', wood_base: '#523522', wood_dark: '#321F13',
        panel_fill: '#22201F', panel_stroke: '#3D3834',
        art_fill: 'url(#goldGrad)', art_stroke: '#FCE8B2', hairline: 'url(#goldGrad)',
        wall_led: '#171310', wall_off: '#25201C'
      };
    }
    if (fLow.indexOf('white') >= 0) {
      return {
        id: 'white_black', wood_base: '#1A1918', wood_dark: '#0D0C0B',
        panel_fill: '#F5F2EC', panel_stroke: '#D8D2C6',
        art_fill: '#181716', art_stroke: '#181716', hairline: '#181716',
        wall_led: '#2A2623', wall_off: '#E4DED4'
      };
    }
    if (fLow.indexOf('black') >= 0) {
      return {
        id: 'black_white', wood_base: '#151414', wood_dark: '#090909',
        panel_fill: '#1D1C1C', panel_stroke: '#333131',
        art_fill: '#F7F5F0', art_stroke: '#FFFFFF', hairline: '#F7F5F0',
        wall_led: '#191614', wall_off: '#2C2825'
      };
    }
    return {
      id: 'burmese_teak', wood_base: '#7A4B2A', wood_dark: '#4A2B16',
      panel_fill: '#22201F', panel_stroke: '#3D3834',
      art_fill: 'url(#goldGrad)', art_stroke: '#FCE8B2', hairline: 'url(#goldGrad)',
      wall_led: '#171310', wall_off: '#25201C'
    };
  }

  function exportMockupSvg(geometry, params) {
    var b = geometry.bounds;
    var minX = b.min_x, minY = b.min_y, maxX = b.max_x, maxY = b.max_y;
    var pad = Math.max(28, (maxX - minX) * 0.09);
    var vw = (maxX - minX) + pad * 2;
    var vh = (maxY - minY) + pad * 2;
    var tx = function (x) { return (x - minX + pad).toFixed(2); };
    var ty = function (y) { return (maxY - y + pad).toFixed(2); };

    var pal = resolveFinishPalette(params.finish);
    var ledOn = Boolean((params.include_led !== false) && (params.led !== false));
    var wallBg = ledOn ? pal.wall_led : pal.wall_off;

    var byLayer = {};
    for (var i = 0; i < geometry.entities.length; i++) {
      var e = geometry.entities[i];
      if (!byLayer[e.layer]) byLayer[e.layer] = [];
      byLayer[e.layer].push(e);
    }

    var outerEnts = byLayer['04_OUTER_PROFILE'] || [];
    var frontOuters = outerEnts.filter(function (e) {
      var k = e.meta && e.meta.kind;
      return e.type === 'polyline' && k !== 'keyhole' && k !== 'stand_slot';
    });
    var standSlots = outerEnts.filter(function (e) {
      return e.type === 'polyline' && e.meta && e.meta.kind === 'stand_slot';
    });

    var parts = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vw.toFixed(2) + ' ' + vh.toFixed(2) + '" data-finish="' + pal.id + '" style="width:100%;height:auto;display:block;">',
      '  <defs>',
      '    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#FCE5A8"/>',
      '      <stop offset="50%" stop-color="#D7A74E"/>',
      '      <stop offset="100%" stop-color="#9A7127"/>',
      '    </linearGradient>',
      '    <linearGradient id="champagneGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#EBD5A3"/>',
      '      <stop offset="50%" stop-color="#C8A25A"/>',
      '      <stop offset="100%" stop-color="#9E7B3B"/>',
      '    </linearGradient>',
      '    <filter id="ledHalo" x="-30%" y="-30%" width="160%" height="160%">',
      '      <feGaussianBlur stdDeviation="12" result="blur"/>',
      '      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>',
      '    </filter>',
      '  </defs>',
      '  <rect x="0" y="0" width="100%" height="100%" fill="' + wallBg + '"/>'
    ];

    var ptsJoin = function (pts) {
      return pts.map(function (p) { return tx(p[0]) + ',' + ty(p[1]); }).join(' ');
    };

    if (ledOn) {
      parts.push('  <g filter="url(#ledHalo)" opacity="0.88">');
      for (var li = 0; li < frontOuters.length; li++) {
        if (frontOuters[li].meta && frontOuters[li].meta.kind === 'stand_base') continue;
        parts.push('    <polygon points="' + ptsJoin(frontOuters[li].points) + '" fill="none" stroke="#FFB95C" stroke-width="10"/>');
      }
      parts.push('  </g>');
    }

    parts.push('  <g id="04_OUTER_PROFILE">');
    for (var oi = 0; oi < frontOuters.length; oi++) {
      parts.push('    <polygon points="' + ptsJoin(frontOuters[oi].points) + '" fill="' + pal.wood_base + '" stroke="' + pal.wood_dark + '" stroke-width="2.2"/>');
    }
    for (var si = 0; si < standSlots.length; si++) {
      parts.push('    <polygon points="' + ptsJoin(standSlots[si].points) + '" fill="' + pal.wood_dark + '" stroke="' + pal.wood_dark + '" stroke-width="1.2"/>');
    }
    parts.push('  </g>');

    parts.push('  <g id="06_FLUTE_GROOVES">');
    var flutes = byLayer['06_FLUTE_GROOVES'] || [];
    for (var fi = 0; fi < flutes.length; fi++) {
      var fl = flutes[fi];
      if (fl.type === 'line') {
        parts.push('    <line x1="' + tx(fl.x1) + '" y1="' + ty(fl.y1) + '" x2="' + tx(fl.x2) + '" y2="' + ty(fl.y2) + '" stroke="' + pal.wood_dark + '" stroke-width="2.2" opacity="0.72"/>');
      }
    }
    parts.push('  </g>');

    var tid = String(params.template_id || geometry.template_id || 'allah_muhammad_pair');
    var borderMm = Number(params.frame_border_mm || (TEMPLATE_DEFAULTS[tid] && TEMPLATE_DEFAULTS[tid].frame_border_mm) || 22);
    var feltPanels = (geometry.panels || []).filter(function (p) { return Boolean(p.felt_box); });

    parts.push('  <g id="01_POCKET_ALIGN">');
    for (var fp = 0; fp < feltPanels.length; fp++) {
      var pm = feltPanels[fp];
      if (pm.shape === 'round' && pm.r_felt) {
        parts.push('    <circle cx="' + tx(pm.cx) + '" cy="' + ty(pm.cy) + '" r="' + pm.r_felt.toFixed(2) + '" fill="' + pal.panel_fill + '" stroke="' + pal.panel_stroke + '" stroke-width="1.4"/>');
      } else if (pm.shape === 'arch' && pm.felt_points) {
        parts.push('    <polygon points="' + ptsJoin(pm.felt_points) + '" fill="' + pal.panel_fill + '" stroke="' + pal.panel_stroke + '" stroke-width="1.4"/>');
      } else {
        var fbox = pm.felt_box;
        parts.push('    <rect x="' + tx(fbox.x) + '" y="' + ty(fbox.y + fbox.h) + '" width="' + fbox.w.toFixed(2) + '" height="' + fbox.h.toFixed(2) + '" rx="2" fill="' + pal.panel_fill + '" stroke="' + pal.panel_stroke + '" stroke-width="1.4"/>');
      }
    }
    parts.push('  </g>');

    function emitVectorArtwork() {
      var src = geometry.mockup_acrylic || byLayer['03_INNER_CUT'] || [];
      var grouped = {};
      var order = [];
      for (var ei = 0; ei < src.length; ei++) {
        var ent = src[ei];
        if (ent.type !== 'polyline' || ent.points.length < 3) continue;
        var gkey = String((ent.meta && ent.meta.group) || ('poly_' + ei));
        if (!grouped[gkey]) { grouped[gkey] = []; order.push(gkey); }
        grouped[gkey].push(ent.points);
      }
      for (var gi = 0; gi < order.length; gi++) {
        var subpaths = grouped[order[gi]].map(function (poly) {
          return poly.map(function (pt, idx) {
            return (idx === 0 ? 'M' : 'L') + tx(pt[0]) + ',' + ty(pt[1]);
          }).join(' ') + ' Z';
        });
        parts.push('    <path d="' + subpaths.join(' ') + '" fill="' + pal.art_fill + '" fill-rule="evenodd" stroke="' + pal.art_stroke + '" stroke-width="0.65" stroke-linejoin="round"/>');
      }
    }

    parts.push('  <g id="03_INNER_CUT">');
    var hasCustomSvg = Boolean(String(params.custom_svg || '').trim());
    var labels = ['الله', 'محمد'];

    if (hasCustomSvg || tid === 'makkah_madinah_pair') {
      emitVectorArtwork();
    } else if (tid === 'allah_muhammad_arch' && feltPanels.length >= 2) {
      for (var ai = 0; ai < 2; ai++) {
        var apm = feltPanels[ai];
        var afb = apm.felt_box;
        var hairInset = borderMm + Math.min(afb.w, afb.h) * 0.055;
        var hairPts = archProfilePoints(apm.ox, apm.oy, apm.w_mm, apm.h_mm, hairInset, 2.0, Number(apm.pointed_ratio || 0), 32);
        parts.push('    <polygon points="' + ptsJoin(hairPts) + '" fill="none" stroke="' + pal.hairline + '" stroke-width="2.2" opacity="0.90"/>');
        var acx = afb.x + afb.w * 0.5;
        var acy = afb.y + afb.h * 0.44;
        var afsize = Math.min(afb.w * 0.46, afb.h * 0.34);
        parts.push(
          '    <text x="' + tx(acx) + '" y="' + (parseFloat(ty(acy)) + afsize * 0.24).toFixed(2) + '" text-anchor="middle" direction="rtl" unicode-bidi="embed" font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" font-size="' + afsize.toFixed(1) + '" font-weight="700" fill="' + pal.art_fill + '" stroke="' + pal.art_stroke + '" stroke-width="0.2">' + labels[ai] + '</text>'
        );
      }
    } else if (tid === 'allah_muhammad_round' && feltPanels.length >= 2) {
      for (var ri = 0; ri < 2; ri++) {
        var rpm = feltPanels[ri];
        var rRing = rpm.r_felt * 0.87;
        var rfsize = rpm.r_felt * 0.72;
        parts.push('    <circle cx="' + tx(rpm.cx) + '" cy="' + ty(rpm.cy) + '" r="' + rRing.toFixed(2) + '" fill="none" stroke="' + pal.hairline + '" stroke-width="2.2" opacity="0.90"/>');
        parts.push(
          '    <text x="' + tx(rpm.cx) + '" y="' + (parseFloat(ty(rpm.cy)) + rfsize * 0.25).toFixed(2) + '" text-anchor="middle" direction="rtl" unicode-bidi="embed" font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" font-size="' + rfsize.toFixed(1) + '" font-weight="700" fill="' + pal.art_fill + '" stroke="' + pal.art_stroke + '" stroke-width="0.2">' + labels[ri] + '</text>'
        );
      }
    } else if (tid === 'allah_muhammad_pair' && feltPanels.length >= 2) {
      for (var pi = 0; pi < 2; pi++) {
        var pfb = feltPanels[pi].felt_box;
        var pcx = pfb.x + pfb.w * 0.5;
        var pcy = pfb.y + pfb.h * 0.5;
        var inset = Math.min(pfb.w, pfb.h) * 0.08;
        var pbx = parseFloat(tx(pfb.x + inset));
        var pby = parseFloat(ty(pfb.y + pfb.h - inset));
        var pbw = pfb.w - inset * 2;
        var pbh = pfb.h - inset * 2;
        var pfsize = Math.min(pfb.w, pfb.h) * 0.46;
        parts.push('    <rect x="' + pbx.toFixed(2) + '" y="' + pby.toFixed(2) + '" width="' + pbw.toFixed(2) + '" height="' + pbh.toFixed(2) + '" fill="none" stroke="' + pal.hairline + '" stroke-width="2.4" opacity="0.92"/>');
        parts.push(
          '    <text x="' + tx(pcx) + '" y="' + (parseFloat(ty(pcy)) + pfsize * 0.24).toFixed(2) + '" text-anchor="middle" direction="rtl" unicode-bidi="embed" font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" font-size="' + pfsize.toFixed(1) + '" font-weight="700" fill="' + pal.art_fill + '" stroke="' + pal.art_stroke + '" stroke-width="0.2">' + labels[pi] + '</text>'
        );
      }
    } else if (tid === 'custom_nameplate' && feltPanels.length) {
      var aSrc = geometry.mockup_acrylic || byLayer['03_INNER_CUT'] || [];
      var starPolys = aSrc.filter(function (e) {
        return e.type === 'polyline' && e.meta && e.meta.kind === 'entrance_star' && e.points.length >= 3;
      });
      if (starPolys.length) {
        var sp = starPolys.map(function (ent) {
          return ent.points.map(function (pt, idx) {
            return (idx === 0 ? 'M' : 'L') + tx(pt[0]) + ',' + ty(pt[1]);
          }).join(' ') + ' Z';
        });
        parts.push('    <path d="' + sp.join(' ') + '" fill="' + pal.art_fill + '" fill-rule="evenodd" stroke="' + pal.art_stroke + '" stroke-width="0.65" stroke-linejoin="round"/>');
      }
      var nfb = feltPanels[0].felt_box;
      var ncx = nfb.x + nfb.w * 0.5;
      var nIns = Math.min(nfb.w, nfb.h) * 0.065;
      var nbx = parseFloat(tx(nfb.x + nIns));
      var nby = parseFloat(ty(nfb.y + nfb.h - nIns));
      var nbw = Math.max(10, nfb.w - nIns * 2);
      var nbh = Math.max(10, nfb.h - nIns * 2);
      parts.push('    <rect x="' + nbx.toFixed(2) + '" y="' + nby.toFixed(2) + '" width="' + nbw.toFixed(2) + '" height="' + nbh.toFixed(2) + '" rx="2.5" fill="none" stroke="' + pal.hairline + '" stroke-width="2.0" opacity="0.90"/>');

      var blessTxt = String(params.blessing != null ? params.blessing : 'ما شاء الله').trim();
      var flatTxt = String(params.flat_no != null ? params.flat_no : 'B-402').trim();
      var famTxt = String(params.family_name != null ? params.family_name : 'BAITUL RAHMAN').trim();

      if (blessTxt) {
        var bSize = Math.min(nbw * 0.14, nbh * 0.20);
        var bY = parseFloat(ty(nfb.y + nfb.h - nIns - nbh * 0.19)) + bSize * 0.28;
        parts.push('    <text x="' + tx(ncx) + '" y="' + bY.toFixed(2) + '" text-anchor="middle" direction="rtl" unicode-bidi="embed" font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" font-size="' + bSize.toFixed(1) + '" font-weight="700" fill="' + pal.art_fill + '" stroke="' + pal.art_stroke + '" stroke-width="0.25">' + escapeXml(blessTxt) + '</text>');
      }
      if (flatTxt) {
        var fSize = Math.max(8, Math.min(nbh * (blessTxt ? 0.31 : 0.38), (nbw * 0.86) / (Math.max(1, flatTxt.length) * 0.62)));
        var fYFrac = blessTxt ? 0.54 : (famTxt ? 0.44 : 0.54);
        var fY = parseFloat(ty(nfb.y + nfb.h - nIns - nbh * fYFrac)) + fSize * 0.34;
        parts.push('    <text x="' + tx(ncx) + '" y="' + fY.toFixed(2) + '" text-anchor="middle" letter-spacing="1.4" font-family="\'Plus Jakarta Sans\', \'Inter\', \'Helvetica Neue\', Arial, sans-serif" font-size="' + fSize.toFixed(1) + '" font-weight="800" fill="' + pal.art_fill + '" stroke="' + pal.art_stroke + '" stroke-width="0.25">' + escapeXml(flatTxt) + '</text>');
      }
      if (flatTxt && famTxt) {
        var divY = parseFloat(ty(nfb.y + nfb.h - nIns - nbh * (blessTxt ? 0.70 : 0.62)));
        var divW = nbw * 0.52;
        var divX1 = parseFloat(tx(ncx)) - divW * 0.5;
        parts.push('    <line x1="' + divX1.toFixed(2) + '" y1="' + divY.toFixed(2) + '" x2="' + (divX1 + divW).toFixed(2) + '" y2="' + divY.toFixed(2) + '" stroke="' + pal.hairline + '" stroke-width="1.2" opacity="0.65"/>');
      }
      if (famTxt) {
        var nmSize = Math.max(6.5, Math.min(nbh * 0.145, (nbw * 0.88) / (Math.max(1, famTxt.length) * 0.64)));
        var nmYFrac = blessTxt ? 0.84 : (flatTxt ? 0.78 : 0.54);
        var nmY = parseFloat(ty(nfb.y + nfb.h - nIns - nbh * nmYFrac)) + nmSize * 0.34;
        parts.push('    <text x="' + tx(ncx) + '" y="' + nmY.toFixed(2) + '" text-anchor="middle" letter-spacing="1.6" font-family="\'Plus Jakarta Sans\', \'Inter\', \'Helvetica Neue\', Arial, sans-serif" font-size="' + nmSize.toFixed(1) + '" font-weight="600" fill="' + pal.art_fill + '" opacity="0.94">' + escapeXml(famTxt.toUpperCase()) + '</text>');
      }
    } else if ((tid === 'bismillah_foyer' || tid === 'masyaallah_entrance' || tid === 'nikah_gift_stand') && feltPanels.length) {
      var sfb = feltPanels[0].felt_box;
      var scx = sfb.x + sfb.w * 0.5;
      var scy = sfb.y + sfb.h * 0.5;
      var sIns = Math.min(sfb.w, sfb.h) * 0.08;
      var sbx = parseFloat(tx(sfb.x + sIns));
      var sby = parseFloat(ty(sfb.y + sfb.h - sIns));
      var sbw = sfb.w - sIns * 2;
      var sbh = sfb.h - sIns * 2;
      var arText = tid === 'bismillah_foyer' ? 'بسم الله' : (tid === 'masyaallah_entrance' ? 'ما شاء الله' : 'الله');
      var sfsize = tid === 'bismillah_foyer'
        ? Math.min(sfb.w * 0.26, sfb.h * 0.46)
        : (tid === 'masyaallah_entrance' ? Math.min(sfb.w * 0.24, sfb.h * 0.44) : Math.min(sfb.w, sfb.h) * 0.48);
      var explicitAr = String(params.arabic_text || '').trim();
      var pNameL = String(params.product_name || '').toLowerCase();
      if (explicitAr) {
        arText = explicitAr;
        sfsize = Math.min(sfb.w * 0.22, sfb.h * 0.42);
      } else if (tid === 'bismillah_foyer') {
        if (pNameL.indexOf('alhamdulillah') >= 0) { arText = 'الحمد لله'; sfsize = Math.min(sfb.w * 0.24, sfb.h * 0.44); }
        else if (pNameL.indexOf('subhanallah') >= 0 && pNameL.indexOf('3-pc') < 0) { arText = 'سبحان الله'; sfsize = Math.min(sfb.w * 0.22, sfb.h * 0.42); }
        else if (pNameL.indexOf('allahu akbar') >= 0) { arText = 'الله أكبر'; sfsize = Math.min(sfb.w * 0.24, sfb.h * 0.44); }
      }
      parts.push('    <rect x="' + sbx.toFixed(2) + '" y="' + sby.toFixed(2) + '" width="' + sbw.toFixed(2) + '" height="' + sbh.toFixed(2) + '" fill="none" stroke="' + pal.hairline + '" stroke-width="2.2" opacity="0.92"/>');
      parts.push(
        '    <text x="' + tx(scx) + '" y="' + (parseFloat(ty(scy)) + sfsize * 0.24).toFixed(2) + '" text-anchor="middle" direction="rtl" unicode-bidi="embed" font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" font-size="' + sfsize.toFixed(1) + '" font-weight="700" fill="' + pal.art_fill + '" stroke="' + pal.art_stroke + '" stroke-width="0.2">' + escapeXml(arText) + '</text>'
      );
    } else {
      emitVectorArtwork();
    }
    parts.push('  </g>');
    parts.push('</svg>');
    return parts.join('\n');
  }

  function buildDesign(rawParams) {
    var params = normalizeParams(rawParams);
    var tid = params.template_id;
    var w = params.w_mm, h = params.h_mm, fb = params.frame_border_mm, gap = params.panel_gap_mm;

    var entities = [];
    var mockupAcrylic = [];
    var panelsMeta = [];
    var minStrokeMm = 999;
    var minGapMm = 999;
    var svgInfo = null;

    var specs, idx, label, ox, grid, feltBox, fluteZones, pmeta, fx, fy, fw, fh, mirrorX, parsed;
    var starR, starCx, starCy, starOuter, starInner, starWall, gRows, gCols, cell, kw, kh, kx, ky;

    if (tid === 'allah_muhammad_pair') {
      specs = [['Allah', 0, KUFIC_ALLAH_GRID], ['Muhammad', w + gap, KUFIC_MUHAMMAD_GRID]];
      for (idx = 0; idx < specs.length; idx++) {
        label = specs[idx][0]; ox = specs[idx][1]; grid = specs[idx][2];
        feltBox = [ox + fb, fb, w - 2 * fb, h - 2 * fb];
        fluteZones = [[ox + 2, 2, w - 4, h - 4]];
        pmeta = addStandardPanelShell(entities, ox, 0, w, h, feltBox, fluteZones, params, true);
        pmeta.label = 'Panel — ' + label;
        panelsMeta.push(pmeta);
        fx = feltBox[0]; fy = feltBox[1]; fw = feltBox[2]; fh = feltBox[3];
        mirrorX = ox + w * 0.5;

        if (params.custom_svg) {
          var pad = Math.min(fw, fh) * 0.12;
          parsed = parseCustomSvg(params.custom_svg, [fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad]);
          svgInfo = parsed.info;
          if (parsed.polylines.length) {
            addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
            if (parsed.info.min_feature_mm > 0) {
              minStrokeMm = Math.min(minStrokeMm, parsed.info.min_feature_mm);
              minGapMm = Math.min(minGapMm, parsed.info.min_feature_mm * 0.5);
            }
          }
        } else {
          starR = Math.min(fw, fh) * 0.115;
          starCx = fx + fw * 0.5;
          starCy = fy + fh - starR * 1.45;
          starOuter = rubElHizbStarPoints(starCx, starCy, starR);
          starInner = regularPolygonPoints(starCx, starCy, starR * 0.42, 8, Math.PI / 8).slice().reverse();
          addAcrylicArtworkPolylines(entities, mockupAcrylic, [starOuter, starInner], params, mirrorX, 'rub_el_hizb');
          starWall = starR * (1 / Math.SQRT2 / Math.cos(Math.PI / 8) - 0.42);
          minStrokeMm = Math.min(minStrokeMm, Math.max(3.5, starWall));
          minGapMm = Math.min(minGapMm, Math.max(3.5, starR * 0.42 * 1.4));

          gRows = grid.length; gCols = grid[0].length;
          cell = Math.min((fw * 0.78) / gCols, (fh * 0.58) / gRows);
          kw = gCols * cell; kh = gRows * cell;
          kx = fx + (fw - kw) * 0.5;
          ky = fy + (fh * 0.74 - kh) * 0.5;
          addAcrylicArtworkPolylines(entities, mockupAcrylic, gridToClosedPolylines(grid, kx, ky, cell), params, mirrorX, 'kufic_' + label.toLowerCase());
          minStrokeMm = Math.min(minStrokeMm, cell);
          minGapMm = Math.min(minGapMm, cell);
        }
      }
    } else if (tid === 'bismillah_foyer') {
      var wingW = Math.max(fb * 1.4, w * 0.21);
      feltBox = [wingW, fb, w - 2 * wingW, h - 2 * fb];
      fluteZones = [[2, 2, wingW - 2, h - 4], [w - wingW, 2, wingW - 2, h - 4]];
      pmeta = addStandardPanelShell(entities, 0, 0, w, h, feltBox, fluteZones, params, true);
      pmeta.label = 'Bismillah Foyer Plaque';
      panelsMeta.push(pmeta);
      fx = feltBox[0]; fy = feltBox[1]; fw = feltBox[2]; fh = feltBox[3];
      mirrorX = w * 0.5;

      var bPad = 8.0, bThick = Math.max(5.5, Math.min(fw, fh) * 0.045);
      var bOut = roundedRectPoints(fx + bPad, fy + bPad, fw - 2 * bPad, fh - 2 * bPad, 4);
      var bIn = roundedRectPoints(fx + bPad + bThick, fy + bPad + bThick, fw - 2 * (bPad + bThick), fh - 2 * (bPad + bThick), 2.5).slice().reverse();
      addAcrylicArtworkPolylines(entities, mockupAcrylic, [bOut, bIn], params, mirrorX, 'geo_border');
      minStrokeMm = Math.min(minStrokeMm, bThick);

      if (params.custom_svg) {
        var inPad = bPad + bThick + 8;
        parsed = parseCustomSvg(params.custom_svg, [fx + inPad, fy + inPad, fw - 2 * inPad, fh - 2 * inPad]);
        svgInfo = parsed.info;
        if (parsed.polylines.length) {
          addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
          if (parsed.info.min_feature_mm > 0) {
            minStrokeMm = Math.min(minStrokeMm, parsed.info.min_feature_mm);
            minGapMm = Math.min(minGapMm, parsed.info.min_feature_mm * 0.5);
          }
        }
      } else {
        starR = Math.min(fw, fh) * 0.21;
        starCx = fx + fw * 0.5; starCy = fy + fh * 0.64;
        addAcrylicArtworkPolylines(
          entities, mockupAcrylic,
          [rubElHizbStarPoints(starCx, starCy, starR), regularPolygonPoints(starCx, starCy, starR * 0.44, 8, Math.PI / 8).slice().reverse()],
          params, mirrorX, 'rosette_star'
        );
        gRows = KUFIC_BISMILLAH_CREST_GRID.length; gCols = KUFIC_BISMILLAH_CREST_GRID[0].length;
        cell = Math.min((fw - 2 * (bPad + bThick + 10)) / gCols, (fh * 0.28) / gRows);
        kw = gCols * cell;
        kx = fx + (fw - kw) * 0.5;
        ky = fy + bPad + bThick + 8;
        addAcrylicArtworkPolylines(entities, mockupAcrylic, gridToClosedPolylines(KUFIC_BISMILLAH_CREST_GRID, kx, ky, cell), params, mirrorX, 'kufic_bismillah');
        minStrokeMm = Math.min(minStrokeMm, cell);
        minGapMm = Math.min(minGapMm, cell);
      }
    } else if (tid === 'masyaallah_entrance') {
      var leftW = Math.max(fb * 2.0, w * 0.34);
      feltBox = [leftW, fb, w - leftW - fb, h - 2 * fb];
      fluteZones = [[2, 2, leftW - 2, h - 4]];
      pmeta = addStandardPanelShell(entities, 0, 0, w, h, feltBox, fluteZones, params, true);
      pmeta.label = 'MasyaAllah Entrance Plaque';
      panelsMeta.push(pmeta);
      fx = feltBox[0]; fy = feltBox[1]; fw = feltBox[2]; fh = feltBox[3];
      mirrorX = w * 0.5;

      starR = Math.min(leftW * 0.36, h * 0.24);
      addAcrylicArtworkPolylines(
        entities, mockupAcrylic,
        [rubElHizbStarPoints(leftW * 0.5, h * 0.5, starR), regularPolygonPoints(leftW * 0.5, h * 0.5, starR * 0.42, 8, Math.PI / 8).slice().reverse()],
        params, mirrorX, 'entrance_star'
      );
      minStrokeMm = Math.min(minStrokeMm, Math.max(4, starR * 0.25));

      var mPad = 7, mThick = 5.5;
      addAcrylicArtworkPolylines(
        entities, mockupAcrylic,
        [
          roundedRectPoints(fx + mPad, fy + mPad, fw - 2 * mPad, fh - 2 * mPad, 3),
          roundedRectPoints(fx + mPad + mThick, fy + mPad + mThick, fw - 2 * (mPad + mThick), fh - 2 * (mPad + mThick), 1.5).slice().reverse()
        ],
        params, mirrorX, 'felt_border'
      );

      if (params.custom_svg) {
        var mIn = mPad + mThick + 8;
        parsed = parseCustomSvg(params.custom_svg, [fx + mIn, fy + mIn, fw - 2 * mIn, fh - 2 * mIn]);
        svgInfo = parsed.info;
        if (parsed.polylines.length) {
          addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
          if (parsed.info.min_feature_mm > 0) {
            minStrokeMm = Math.min(minStrokeMm, parsed.info.min_feature_mm);
            minGapMm = Math.min(minGapMm, parsed.info.min_feature_mm * 0.5);
          }
        }
      } else {
        gRows = KUFIC_MASYAALLAH_GRID.length; gCols = KUFIC_MASYAALLAH_GRID[0].length;
        cell = Math.min((fw - 2 * (mPad + mThick + 10)) / gCols, (fh * 0.42) / gRows);
        kw = gCols * cell; kh = gRows * cell;
        kx = fx + (fw - kw) * 0.5; ky = fy + fh * 0.52 - kh * 0.2;
        addAcrylicArtworkPolylines(entities, mockupAcrylic, gridToClosedPolylines(KUFIC_MASYAALLAH_GRID, kx, ky, cell), params, mirrorX, 'kufic_masyaallah');
        var barW = kw * 0.65, barH = Math.max(6, cell * 0.9);
        addAcrylicArtworkPolylines(entities, mockupAcrylic, [roundedRectPoints(fx + (fw - barW) * 0.5, fy + mPad + mThick + 12, barW, barH, 2)], params, mirrorX, 'accent_bar');
        minStrokeMm = Math.min(minStrokeMm, cell);
        minGapMm = Math.min(minGapMm, cell);
      }
    } else if (tid === 'nikah_gift_stand') {
      var baseH = 56.0, baseGap = 18.0, plaqueOy = baseH + baseGap;
      feltBox = [fb, plaqueOy + fb, w - 2 * fb, h - 2 * fb];
      fluteZones = [[2, plaqueOy + 2, w - 4, h - 4]];
      pmeta = addStandardPanelShell(entities, 0, plaqueOy, w, h, feltBox, fluteZones, params, false);
      pmeta.label = 'Nikah Stand Plaque';
      panelsMeta.push(pmeta);
      fx = feltBox[0]; fy = feltBox[1]; fw = feltBox[2]; fh = feltBox[3];
      mirrorX = w * 0.5;

      if (params.custom_svg) {
        var npad = Math.min(fw, fh) * 0.12;
        parsed = parseCustomSvg(params.custom_svg, [fx + npad, fy + npad, fw - 2 * npad, fh - 2 * npad]);
        svgInfo = parsed.info;
        if (parsed.polylines.length) {
          addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
        }
      } else {
        starR = Math.min(fw, fh) * 0.42;
        starCx = fx + fw * 0.5; starCy = fy + fh * 0.5;
        addAcrylicArtworkPolylines(
          entities, mockupAcrylic,
          [
            rubElHizbStarPoints(starCx, starCy, starR),
            regularPolygonPoints(starCx, starCy, starR * 0.56, 8, Math.PI / 8).slice().reverse(),
            rubElHizbStarPoints(starCx, starCy, starR * 0.34)
          ],
          params, mirrorX, 'medallion_star'
        );
        minStrokeMm = Math.min(minStrokeMm, Math.max(4.5, starR * 0.18));
        minGapMm = Math.min(minGapMm, Math.max(4.5, starR * 0.22));
      }

      entities.push({
        type: 'polyline', layer: '04_OUTER_PROFILE',
        points: roundedRectPoints(0, 0, w, baseH, params.corner_radius_mm), closed: true,
        meta: { kind: 'stand_base' }
      });
      var slotW = Math.min(w - 28, w * 0.72) + params.clearance_mm;
      var slotH = 18.0 + params.clearance_mm;
      var slotX = (w - slotW) * 0.5;
      var slotY = (baseH - slotH) * 0.5;
      entities.push({
        type: 'polyline', layer: '04_OUTER_PROFILE',
        points: roundedRectPoints(slotX, slotY, slotW, slotH, 0), closed: true,
        meta: { kind: 'stand_slot' }
      });
      if (params.dogbone) {
        entities.push.apply(entities, dogboneSlotReliefs(slotX, slotY, slotW, slotH, params.bit_mm, '04_OUTER_PROFILE'));
      }
      entities.push(
        { type: 'circle', layer: '07_REG_PINS', cx: 10, cy: roundN(baseH * 0.5, 4), r: 1.5, meta: { kind: 'reg_pin', diameter_mm: 3 } },
        { type: 'circle', layer: '07_REG_PINS', cx: roundN(w - 10, 4), cy: roundN(baseH * 0.5, 4), r: 1.5, meta: { kind: 'reg_pin', diameter_mm: 3 } }
      );
      panelsMeta.push({
        label: 'Slotted Wooden Base', ox: 0, oy: 0, w_mm: w, h_mm: baseH, shape: 'rect',
        felt_box: null, flute_zones: [], led_bridge_mm: roundN((baseH - slotH) * 0.5, 2), flute_count: 0
      });
    } else if (tid === 'allah_muhammad_arch') {
      specs = [['Allah', 0, KUFIC_ALLAH_GRID], ['Muhammad', w + gap, KUFIC_MUHAMMAD_GRID]];
      for (idx = 0; idx < specs.length; idx++) {
        label = specs[idx][0]; ox = specs[idx][1]; grid = specs[idx][2];
        pmeta = addArchPanelShell(entities, ox, 0, w, h, params, 0);
        pmeta.label = 'Arch Panel — ' + label;
        panelsMeta.push(pmeta);
        fx = pmeta.felt_box.x; fy = pmeta.felt_box.y; fw = pmeta.felt_box.w; fh = pmeta.felt_box.h;
        mirrorX = ox + w * 0.5;
        if (params.custom_svg) {
          var apad = Math.min(fw, fh) * 0.12;
          parsed = parseCustomSvg(params.custom_svg, [fx + apad, fy + apad, fw - 2 * apad, (pmeta.y_spring - fy) + fw * 0.25]);
          svgInfo = parsed.info;
          if (parsed.polylines.length) addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
        } else {
          starR = Math.min(fw, fh) * 0.115;
          starCx = fx + fw * 0.5;
          starCy = Math.min(fy + fh - starR * 1.45, pmeta.y_spring + (fw * 0.5) * 0.44);
          addAcrylicArtworkPolylines(
            entities, mockupAcrylic,
            [rubElHizbStarPoints(starCx, starCy, starR), regularPolygonPoints(starCx, starCy, starR * 0.42, 8, Math.PI / 8).slice().reverse()],
            params, mirrorX, 'rub_el_hizb', 'arch_star_' + label.toLowerCase()
          );
          starWall = starR * (1 / Math.SQRT2 / Math.cos(Math.PI / 8) - 0.42);
          minStrokeMm = Math.min(minStrokeMm, Math.max(3.5, starWall));
          minGapMm = Math.min(minGapMm, Math.max(3.5, starR * 0.42 * 1.4));

          gRows = grid.length; gCols = grid[0].length;
          var bodyH = Math.max(fh * 0.52, (pmeta.y_spring - fy) + 12);
          cell = Math.min((fw * 0.78) / gCols, (bodyH * 0.74) / gRows);
          kw = gCols * cell; kh = gRows * cell;
          kx = fx + (fw - kw) * 0.5; ky = fy + (bodyH - kh) * 0.46;
          addAcrylicArtworkPolylines(entities, mockupAcrylic, gridToClosedPolylines(grid, kx, ky, cell), params, mirrorX, 'kufic_' + label.toLowerCase());
          minStrokeMm = Math.min(minStrokeMm, cell);
          minGapMm = Math.min(minGapMm, cell);
        }
      }
    } else if (tid === 'allah_muhammad_round') {
      var rDiam = Math.min(w, h);
      specs = [['Allah', 0, KUFIC_ALLAH_GRID], ['Muhammad', rDiam + gap, KUFIC_MUHAMMAD_GRID]];
      for (idx = 0; idx < specs.length; idx++) {
        label = specs[idx][0]; ox = specs[idx][1]; grid = specs[idx][2];
        pmeta = addRoundPanelShell(entities, ox, 0, rDiam, params);
        pmeta.label = 'Round Panel — ' + label;
        panelsMeta.push(pmeta);
        var cxP = pmeta.cx, cyP = pmeta.cy, rFelt = pmeta.r_felt;
        mirrorX = cxP;
        if (params.custom_svg) {
          var inS = rFelt * 1.24;
          parsed = parseCustomSvg(params.custom_svg, [cxP - inS * 0.5, cyP - inS * 0.5, inS, inS]);
          svgInfo = parsed.info;
          if (parsed.polylines.length) addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
        } else {
          starR = rFelt * 0.165;
          starCy = cyP + rFelt * 0.54;
          addAcrylicArtworkPolylines(
            entities, mockupAcrylic,
            [rubElHizbStarPoints(cxP, starCy, starR), regularPolygonPoints(cxP, starCy, starR * 0.42, 8, Math.PI / 8).slice().reverse()],
            params, mirrorX, 'rub_el_hizb', 'round_star_' + label.toLowerCase()
          );
          starWall = starR * (1 / Math.SQRT2 / Math.cos(Math.PI / 8) - 0.42);
          minStrokeMm = Math.min(minStrokeMm, Math.max(3.5, starWall));
          minGapMm = Math.min(minGapMm, Math.max(3.5, starR * 0.42 * 1.4));

          gRows = grid.length; gCols = grid[0].length;
          cell = Math.min((rFelt * 1.28) / gCols, (rFelt * 0.86) / gRows);
          kw = gCols * cell; kh = gRows * cell;
          kx = cxP - kw * 0.5; ky = cyP - rFelt * 0.12 - kh * 0.5;
          addAcrylicArtworkPolylines(entities, mockupAcrylic, gridToClosedPolylines(grid, kx, ky, cell), params, mirrorX, 'kufic_' + label.toLowerCase());
          minStrokeMm = Math.min(minStrokeMm, cell);
          minGapMm = Math.min(minGapMm, cell);
        }
      }
    } else if (tid === 'makkah_madinah_pair') {
      var mmSpecs = [
        ['Makkah (Kaaba)', 0, buildKaabaReliefGroups],
        ['Madinah (Nabawi)', w + gap, buildNabawiReliefGroups]
      ];
      for (idx = 0; idx < mmSpecs.length; idx++) {
        label = mmSpecs[idx][0]; ox = mmSpecs[idx][1];
        feltBox = [ox + fb, fb, w - 2 * fb, h - 2 * fb];
        fluteZones = [[ox + 2, 2, w - 4, h - 4]];
        pmeta = addStandardPanelShell(entities, ox, 0, w, h, feltBox, fluteZones, params, true);
        pmeta.label = 'Panel — ' + label;
        panelsMeta.push(pmeta);
        fx = feltBox[0]; fy = feltBox[1]; fw = feltBox[2]; fh = feltBox[3];
        mirrorX = ox + w * 0.5;
        if (params.custom_svg) {
          var mmpad = Math.min(fw, fh) * 0.10;
          parsed = parseCustomSvg(params.custom_svg, [fx + mmpad, fy + mmpad, fw - 2 * mmpad, fh - 2 * mmpad]);
          svgInfo = parsed.info;
          if (parsed.polylines.length) addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
        } else {
          var built = mmSpecs[idx][2](fx, fy, fw, fh);
          for (var gi = 0; gi < built.groups.length; gi++) {
            addAcrylicArtworkPolylines(entities, mockupAcrylic, built.groups[gi][1], params, mirrorX, built.groups[gi][0], built.groups[gi][0]);
          }
          minStrokeMm = Math.min(minStrokeMm, built.minFeat);
          minGapMm = Math.min(minGapMm, built.minFeat);
        }
      }
    } else if (tid === 'custom_nameplate') {
      var npLeftW = Math.max(fb * 2.0, w * 0.32);
      feltBox = [npLeftW, fb, w - npLeftW - fb, h - 2 * fb];
      fluteZones = [[2, 2, npLeftW - 2, h - 4]];
      pmeta = addStandardPanelShell(entities, 0, 0, w, h, feltBox, fluteZones, params, true);
      pmeta.label = 'Nameplate — ' + (params.flat_no || 'Custom');
      panelsMeta.push(pmeta);
      fx = feltBox[0]; fy = feltBox[1]; fw = feltBox[2]; fh = feltBox[3];
      mirrorX = w * 0.5;

      starR = Math.min(npLeftW * 0.35, h * 0.24);
      addAcrylicArtworkPolylines(
        entities, mockupAcrylic,
        [rubElHizbStarPoints(npLeftW * 0.5, h * 0.5, starR), regularPolygonPoints(npLeftW * 0.5, h * 0.5, starR * 0.42, 8, Math.PI / 8).slice().reverse()],
        params, mirrorX, 'entrance_star'
      );
      minStrokeMm = Math.min(minStrokeMm, Math.max(4, starR * 0.25));

      var nPad = Math.max(5, Math.min(fw, fh) * 0.04);
      var nThick = Math.max(4.5, Math.min(fw, fh) * 0.032);
      addAcrylicArtworkPolylines(
        entities, mockupAcrylic,
        [
          roundedRectPoints(fx + nPad, fy + nPad, fw - 2 * nPad, fh - 2 * nPad, 3),
          roundedRectPoints(fx + nPad + nThick, fy + nPad + nThick, fw - 2 * (nPad + nThick), fh - 2 * (nPad + nThick), 1.5).slice().reverse()
        ],
        params, mirrorX, 'felt_border'
      );

      var inX = fx + nPad + nThick + 6;
      var inY = fy + nPad + nThick + 6;
      var inW = Math.max(20, fw - 2 * (nPad + nThick + 6));
      var inH = Math.max(20, fh - 2 * (nPad + nThick + 6));
      var inCx = inX + inW * 0.5;

      if (params.custom_svg) {
        parsed = parseCustomSvg(params.custom_svg, [inX, inY, inW, inH]);
        svgInfo = parsed.info;
        if (parsed.polylines.length) addAcrylicArtworkPolylines(entities, mockupAcrylic, parsed.polylines, params, mirrorX, 'custom_svg');
      } else {
        var blessing = params.blessing || '';
        var flatNo = params.flat_no || '';
        var famName = params.family_name || '';
        var hasBless = Boolean(blessing), hasFlat = Boolean(flatNo), hasFam = Boolean(famName);
        if (hasBless) {
          var bGrid = (blessing.indexOf('بسم') >= 0 || blessing.indexOf('بِسْم') >= 0) ? KUFIC_BISMILLAH_CREST_GRID : KUFIC_MASYAALLAH_GRID;
          var bCell = Math.min((inW * 0.72) / bGrid[0].length, (inH * 0.21) / bGrid.length);
          var bKw = bGrid[0].length * bCell, bKh = bGrid.length * bCell;
          addAcrylicArtworkPolylines(entities, mockupAcrylic, gridToClosedPolylines(bGrid, inCx - bKw * 0.5, inY + inH - bKh - 2, bCell), params, mirrorX, 'nameplate_blessing');
          minStrokeMm = Math.min(minStrokeMm, bCell);
          minGapMm = Math.min(minGapMm, bCell);
        }
        var topAvailY = inY + (hasBless ? inH * 0.74 : inH * 0.96);
        var botAvailY = inY + inH * 0.04;
        var spanH = Math.max(12, topAvailY - botAvailY);
        var rendered = false;
        var ft, fm;
        if (hasFlat && hasFam) {
          ft = renderCncTextPolylines(flatNo, inCx, topAvailY - spanH * 0.26, inW * 0.92, spanH * 0.50, 1.15, false);
          if (ft.polylines.length) {
            addAcrylicArtworkPolylines(entities, mockupAcrylic, ft.polylines, params, mirrorX, 'nameplate_flat_no');
            minStrokeMm = Math.min(minStrokeMm, ft.cell); minGapMm = Math.min(minGapMm, ft.cell); rendered = true;
          }
          fm = renderCncTextPolylines(famName, inCx, botAvailY + spanH * 0.187, inW * 0.94, spanH * 0.36, 1.05, true);
          if (fm.polylines.length) {
            addAcrylicArtworkPolylines(entities, mockupAcrylic, fm.polylines, params, mirrorX, 'nameplate_family_name');
            minStrokeMm = Math.min(minStrokeMm, fm.cell); minGapMm = Math.min(minGapMm, fm.cell); rendered = true;
          }
        } else if (hasFlat) {
          ft = renderCncTextPolylines(flatNo, inCx, botAvailY + spanH * 0.5, inW * 0.92, spanH * 0.66, 1.15, false);
          if (ft.polylines.length) {
            addAcrylicArtworkPolylines(entities, mockupAcrylic, ft.polylines, params, mirrorX, 'nameplate_flat_no');
            minStrokeMm = Math.min(minStrokeMm, ft.cell); minGapMm = Math.min(minGapMm, ft.cell); rendered = true;
          }
        } else if (hasFam) {
          fm = renderCncTextPolylines(famName, inCx, botAvailY + spanH * 0.5, inW * 0.94, spanH * 0.64, 1.05, true);
          if (fm.polylines.length) {
            addAcrylicArtworkPolylines(entities, mockupAcrylic, fm.polylines, params, mirrorX, 'nameplate_family_name');
            minStrokeMm = Math.min(minStrokeMm, fm.cell); minGapMm = Math.min(minGapMm, fm.cell); rendered = true;
          }
        }
        if (!rendered && !hasBless) {
          var aBarW = inW * 0.62, aBarH = Math.max(6, inH * 0.10);
          addAcrylicArtworkPolylines(entities, mockupAcrylic, [roundedRectPoints(inCx - aBarW * 0.5, inY + (inH - aBarH) * 0.5, aBarW, aBarH, 2)], params, mirrorX, 'accent_bar');
        }
      }
    }

    var bounds = computeBounds(entities);
    var acrylicOuters = 0;
    for (var ei = 0; ei < entities.length; ei++) {
      if (entities[ei].layer === '03_INNER_CUT' && !(entities[ei].meta && entities[ei].meta.is_hole)) {
        acrylicOuters++;
      }
    }
    var minBridge = params.frame_border_mm;
    for (var mi = 0; mi < panelsMeta.length; mi++) {
      if (panelsMeta[mi].led_bridge_mm < minBridge) minBridge = panelsMeta[mi].led_bridge_mm;
    }

    var geometry = {
      template_id: tid,
      template_name: TEMPLATE_DEFAULTS[tid].name,
      bounds: bounds,
      panels: panelsMeta,
      layers: LAYERS,
      entities: entities,
      mockup_acrylic: mockupAcrylic,
      metrics: {
        min_stroke_mm: roundN(minStrokeMm < 900 ? minStrokeMm : 8.0, 2),
        min_gap_mm: roundN(minGapMm < 900 ? minGapMm : 8.0, 2),
        min_bridge_mm: roundN(minBridge, 2),
        acrylic_piece_count: acrylicOuters,
        entity_count: entities.length,
        custom_svg_info: svgInfo
      }
    };

    var dfm = runDfmCheck(params, geometry);
    var nb = computeNestingAndBom(params, geometry);
    var svgPreview = exportSvg(geometry, params);

    return {
      params: params,
      geometry: geometry,
      dfm: dfm,
      nesting: nb.nesting,
      bom: nb.bom,
      svg_preview: svgPreview
    };
  }

  // =========================================================================
  // 3. Toolpath Simulator, DXF, G-Code, Cut Pack ZIP, Batch Nest, Remnants, Shipping
  // =========================================================================
  var CNC_MACHINING_SEQUENCE = [
    ['07_REG_PINS', 'Drill 3mm Reg Dowel Pins', '3.0mm Drill / Endmill', 1200, 400, -10.0, 5.0],
    ['01_POCKET_ALIGN', 'Mill 1.0mm Alignment Pockets', '3.175mm Downcut', 1800, 600, -1.0, 1.0],
    ['06_FLUTE_GROOVES', 'Carve Vertical Wood Flutes', '6.0mm Ballnose / 90° V-Bit', 1800, 600, -3.5, 3.5],
    ['02_LED_CHANNEL', 'Route 10.5mm Rear COB Channel', '6.0mm Downcut', 1800, 600, -6.5, 3.25],
    ['03_INNER_CUT', 'Cut 3mm Mirror Gold Acrylic', '2.0mm O-Flute (Face-Down)', 2200, 500, -3.2, 1.6],
    ['04_OUTER_PROFILE', 'Profile Outer Frame & Keyholes', '6.0mm Compression + Keyhole', 1800, 600, -18.2, 6.1]
  ];

  function entityToCadPath(e, curPos) {
    if (e.type === 'line') {
      var p1 = [Number(e.x1), Number(e.y1)];
      var p2 = [Number(e.x2), Number(e.y2)];
      var d1 = Math.hypot(p1[0] - curPos[0], p1[1] - curPos[1]);
      var d2 = Math.hypot(p2[0] - curPos[0], p2[1] - curPos[1]);
      return d1 <= d2 ? [p1, p2] : [p2, p1];
    }
    if (e.type === 'circle') {
      var segs = e.r <= 2.5 ? 12 : 24;
      var cpts = [];
      for (var k = 0; k <= segs; k++) {
        cpts.push([e.cx + e.r * Math.cos(2 * Math.PI * k / segs), e.cy + e.r * Math.sin(2 * Math.PI * k / segs)]);
      }
      return cpts;
    }
    if (e.type === 'polyline') {
      var pts = (e.points || []).map(function (p) { return [Number(p[0]), Number(p[1])]; });
      if (pts.length >= 2 && e.closed !== false) {
        var last = pts[pts.length - 1];
        if (Math.abs(pts[0][0] - last[0]) > 1e-4 || Math.abs(pts[0][1] - last[1]) > 1e-4) {
          pts.push([pts[0][0], pts[0][1]]);
        }
      }
      return pts;
    }
    return [];
  }

  function entityAnchor(e) {
    if (e.type === 'line') return [Number(e.x1), Number(e.y1)];
    if (e.type === 'circle') return [Number(e.cx) + Number(e.r), Number(e.cy)];
    if (e.type === 'polyline' && e.points && e.points.length) return [Number(e.points[0][0]), Number(e.points[0][1])];
    return [0, 0];
  }

  function polylineLengthMm(pts) {
    var total = 0;
    for (var i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return total;
  }

  function orderLayerEntitiesNearest(ents, startPos) {
    var remaining = ents.slice();
    var ordered = [];
    var cx = startPos[0], cy = startPos[1];
    while (remaining.length) {
      var bestIdx = 0, bestD = 1e18;
      for (var i = 0; i < remaining.length; i++) {
        var anc = entityAnchor(remaining[i]);
        var d = (anc[0] - cx) * (anc[0] - cx) + (anc[1] - cy) * (anc[1] - cy);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      var chosen = remaining.splice(bestIdx, 1)[0];
      ordered.push(chosen);
      var path = entityToCadPath(chosen, [cx, cy]);
      if (path.length) {
        cx = path[path.length - 1][0];
        cy = path[path.length - 1][1];
      }
    }
    return ordered;
  }

  function buildToolpathSimulation(geometry) {
    var b = geometry.bounds;
    var pad = 12.0;
    var vw = b.width_mm + 2 * pad;
    var vh = b.height_mm + 2 * pad;
    var ox = b.min_x - pad;
    var maxY = b.max_y + pad;
    var toSvg = function (pt) { return [roundN(pt[0] - ox, 2), roundN(maxY - pt[1], 2)]; };

    var byLayer = {};
    for (var i = 0; i < geometry.entities.length; i++) {
      var e = geometry.entities[i];
      if (!byLayer[e.layer]) byLayer[e.layer] = [];
      byLayer[e.layer].push(e);
    }

    var steps = [];
    var seq = 1;
    var curPos = [b.min_x, b.min_y];
    var totalCutMm = 0, totalRapidMm = 0, estMinutes = 0;

    for (var si = 0; si < CNC_MACHINING_SEQUENCE.length; si++) {
      var op = CNC_MACHINING_SEQUENCE[si];
      var lname = op[0], opLabel = op[1], bitHint = op[2], feed = op[3], depthMm = op[5], stepdown = op[6];
      var ents = byLayer[lname] || [];
      if (!ents.length) continue;
      var color = LAYERS[lname].color;
      var passes = Math.max(1, Math.ceil(Math.abs(depthMm) / Math.max(0.5, stepdown)));
      var ordered = orderLayerEntitiesNearest(ents, curPos);
      estMinutes += 0.35;

      for (var ei = 0; ei < ordered.length; ei++) {
        var cadPts = entityToCadPath(ordered[ei], curPos);
        if (cadPts.length < 2) continue;
        var startPt = cadPts[0];
        var rapidDist = Math.hypot(startPt[0] - curPos[0], startPt[1] - curPos[1]);
        if (rapidDist > 0.5) {
          steps.push({
            seq: seq++, layer: lname, color: color,
            op_label: 'Rapid → ' + opLabel, bit_hint: bitHint,
            points: [toSvg(curPos), toSvg(startPt)], is_rapid: true,
            length_mm: roundN(rapidDist, 2)
          });
          totalRapidMm += rapidDist;
          estMinutes += rapidDist / 6000;
        }
        var cutLen = polylineLengthMm(cadPts);
        steps.push({
          seq: seq++, layer: lname, color: color,
          op_label: opLabel, bit_hint: bitHint,
          points: cadPts.map(toSvg), is_rapid: false,
          length_mm: roundN(cutLen, 2)
        });
        totalCutMm += cutLen;
        estMinutes += (cutLen * passes) / feed + 0.04 * passes;
        curPos = cadPts[cadPts.length - 1];
      }
    }

    return {
      steps: steps,
      step_count: steps.length,
      total_cut_m: roundN(totalCutMm / 1000, 3),
      total_rapid_m: roundN(totalRapidMm / 1000, 3),
      est_minutes: roundN(estMinutes, 2),
      bounds: {
        min_x: b.min_x, min_y: b.min_y, max_x: b.max_x, max_y: b.max_y,
        width_mm: b.width_mm, height_mm: b.height_mm,
        vw: roundN(vw, 2), vh: roundN(vh, 2), pad: pad,
        viewBox: '0 0 ' + vw.toFixed(2) + ' ' + vh.toFixed(2)
      }
    };
  }

  function exportDxf(geometry, includeLayers, forceMirrorAcrylic) {
    var layerSet = null;
    if (Array.isArray(includeLayers)) {
      layerSet = {};
      for (var li = 0; li < includeLayers.length; li++) layerSet[includeLayers[li]] = true;
    }
    var filtered = layerSet
      ? geometry.entities.filter(function (e) { return Boolean(layerSet[e.layer]); })
      : geometry.entities.slice();

    if (forceMirrorAcrylic !== undefined && forceMirrorAcrylic !== null) {
      var cxAll = (geometry.bounds.min_x + geometry.bounds.max_x) * 0.5;
      filtered = filtered.map(function (e) {
        if (e.layer === '03_INNER_CUT' && e.type === 'polyline') {
          var curMir = Boolean(e.meta && e.meta.mirrored);
          if (curMir !== Boolean(forceMirrorAcrylic)) {
            var pts = e.points.map(function (p) { return roundPt(2 * cxAll - p[0], p[1]); }).reverse();
            return { type: e.type, layer: e.layer, points: pts, closed: e.closed, meta: Object.assign({}, e.meta, { mirrored: Boolean(forceMirrorAcrylic) }) };
          }
        }
        return e;
      });
    }

    var b = filtered.length ? computeBounds(filtered) : geometry.bounds;
    var activeLayers = LAYER_ORDER.filter(function (name) { return !layerSet || Boolean(layerSet[name]); });
    var lines = [];
    var pair = function (code, val) { lines.push(String(code), String(val)); };

    // HEADER
    pair(0, 'SECTION'); pair(2, 'HEADER');
    pair(9, '$ACADVER'); pair(1, 'AC1009');
    pair(9, '$INSUNITS'); pair(70, 4);
    pair(9, '$MEASUREMENT'); pair(70, 1);
    pair(9, '$EXTMIN'); pair(10, b.min_x.toFixed(4)); pair(20, b.min_y.toFixed(4)); pair(30, '0.0000');
    pair(9, '$EXTMAX'); pair(10, b.max_x.toFixed(4)); pair(20, b.max_y.toFixed(4)); pair(30, '0.0000');
    pair(0, 'ENDSEC');

    // TABLES
    pair(0, 'SECTION'); pair(2, 'TABLES');
    pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
    pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 0); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
    pair(0, 'ENDTAB');

    pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, activeLayers.length);
    for (var ai = 0; ai < activeLayers.length; ai++) {
      var lname = activeLayers[ai];
      pair(0, 'LAYER'); pair(2, lname); pair(70, 0); pair(62, LAYERS[lname].aci); pair(6, 'CONTINUOUS');
    }
    pair(0, 'ENDTAB');
    pair(0, 'ENDSEC');

    // ENTITIES
    pair(0, 'SECTION'); pair(2, 'ENTITIES');
    for (var ei = 0; ei < filtered.length; ei++) {
      var e = filtered[ei];
      if (e.type === 'line') {
        pair(0, 'LINE'); pair(8, e.layer);
        pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0000');
        pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0000');
      } else if (e.type === 'circle') {
        pair(0, 'CIRCLE'); pair(8, e.layer);
        pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0000');
        pair(40, e.r.toFixed(4));
      } else if (e.type === 'polyline' && e.points && e.points.length >= 2) {
        pair(0, 'POLYLINE'); pair(8, e.layer); pair(66, 1);
        pair(10, '0.0000'); pair(20, '0.0000'); pair(30, '0.0000');
        pair(70, e.closed !== false ? 1 : 0);
        for (var vi = 0; vi < e.points.length; vi++) {
          pair(0, 'VERTEX'); pair(8, e.layer);
          pair(10, e.points[vi][0].toFixed(4)); pair(20, e.points[vi][1].toFixed(4)); pair(30, '0.0000');
        }
        pair(0, 'SEQEND'); pair(8, e.layer);
      }
    }
    pair(0, 'ENDSEC');
    pair(0, 'EOF');
    return lines.join('\n') + '\n';
  }

  function exportGcode(geometry, params) {
    var p = params || {};
    var oid = String(p.order_id || 'SLM-DRAFT');
    var tid = String(p.template_id || geometry.template_id || 'custom');
    var bitMm = Number(p.bit_mm || 3.175);
    var wMm = Number(p.w_mm || geometry.bounds.width_mm);
    var hMm = Number(p.h_mm || geometry.bounds.height_mm);

    var byLayer = {};
    for (var i = 0; i < geometry.entities.length; i++) {
      var e = geometry.entities[i];
      if (!byLayer[e.layer]) byLayer[e.layer] = [];
      byLayer[e.layer].push(e);
    }

    var lines = [
      '(SALMA STUDIO CNC G-CODE - GRBL / MACH3 / NCSTUDIO)',
      '(ORDER: ' + oid + ' | TEMPLATE: ' + tid + ' | SIZE: ' + wMm.toFixed(1) + 'x' + hMm.toFixed(1) + 'MM | BIT: ' + bitMm.toFixed(3) + 'MM)',
      'G21 G90 G17',
      'G0 Z15.0',
      'M3 S16000',
      'G4 P2.0',
      'G0 Z5.0'
    ];

    var curPos = [0, 0];
    for (var si = 0; si < CNC_MACHINING_SEQUENCE.length; si++) {
      var op = CNC_MACHINING_SEQUENCE[si];
      var lname = op[0], opLabel = op[1], bitHint = op[2], feed = op[3], plunge = op[4], targetZ = op[5], stepdown = op[6];
      var ents = byLayer[lname] || [];
      if (!ents.length) continue;
      lines.push('', '(--- LAYER: ' + lname + ' ---)', '(OP: ' + opLabel + ' | BIT: ' + bitHint + ' | FEED: ' + Math.round(feed) + ' MM/MIN | DEPTH: ' + targetZ.toFixed(1) + 'MM)');

      var passes = [];
      var zCur = 0;
      while (zCur > targetZ + 1e-4) {
        zCur = Math.max(targetZ, roundN(zCur - stepdown, 3));
        passes.push(zCur);
      }
      if (!passes.length) passes = [targetZ];

      var ordered = orderLayerEntitiesNearest(ents, curPos);
      for (var ei = 0; ei < ordered.length; ei++) {
        var pts = entityToCadPath(ordered[ei], curPos);
        if (pts.length < 2) continue;
        var x0 = pts[0][0], y0 = pts[0][1];
        lines.push('G0 Z5.0', 'G0 X' + x0.toFixed(3) + ' Y' + y0.toFixed(3));
        for (var pi = 0; pi < passes.length; pi++) {
          lines.push('G1 Z' + passes[pi].toFixed(3) + ' F' + Math.round(plunge));
          for (var vi = 1; vi < pts.length; vi++) {
            lines.push('G1 X' + pts[vi][0].toFixed(3) + ' Y' + pts[vi][1].toFixed(3) + (vi === 1 ? (' F' + Math.round(feed)) : ''));
          }
          var lastPt = pts[pts.length - 1];
          if (passes.length > 1 && (Math.abs(lastPt[0] - x0) > 1e-3 || Math.abs(lastPt[1] - y0) > 1e-3)) {
            lines.push('G0 Z5.0', 'G0 X' + x0.toFixed(3) + ' Y' + y0.toFixed(3));
          }
        }
        lines.push('G0 Z5.0');
        curPos = pts[pts.length - 1];
      }
    }

    lines.push('', '(--- END OF PROGRAM ---)', 'M5', 'G0 Z15.0', 'G0 X0.000 Y0.000', 'M30', '');
    return lines.join('\n');
  }

  function buildShopFloorSpecs(design) {
    var p = design.params, g = design.geometry, dfm = design.dfm, nest = design.nesting, bom = design.bom;
    var lines = [
      '======================================================================',
      'SALMA STUDIO — CNC SHOP-FLOOR CUT PACK (' + p.order_id + ')',
      '======================================================================',
      'Generated:      ' + nowIso().slice(0, 16),
      'Template:       ' + g.template_name + ' (' + p.template_id + ')',
      'Panel Size:     ' + p.w_mm + ' mm x ' + p.h_mm + ' mm  |  Order Qty: ' + p.qty,
      'Frame Border:   ' + p.frame_border_mm + ' mm  |  Flute Pitch: ' + p.flute_pitch_mm + ' mm',
      'Endmill Bit:    ' + p.bit_mm + ' mm  |  Pocket Clearance: +' + p.clearance_mm + ' mm',
      'LED Spec:       ' + (p.include_led ? ('3000K Dotless COB LED (' + p.led_power + ')') : 'No LED'),
      'Dogbone Relief: ' + (p.dogbone ? 'ON' : 'OFF') + '  |  Acrylic Mirror: ' + (p.mirror_acrylic ? 'FACE-DOWN' : 'FACE-UP'),
      '',
      '--- FILES IN THIS PACK ---',
      '1. ' + p.order_id + '_01_Backer_HDHMR.dxf       -> 18mm Green HDHMR (Flutes, Align Pockets, Rear LED, Keyholes, Profile)',
      '2. ' + p.order_id + '_02_GoldAcrylic_FaceDown.dxf -> 3mm Mirror Gold Cast Acrylic (X-Mirrored for O-Flute Face-Down Cut)',
      '3. ' + p.order_id + '_03_GlueJig_3mmMDF.dxf     -> 3mm Scrap MDF Drop-In Locating Stencil (+0.25mm)',
      '4. ' + p.order_id + '_Preview.svg               -> 1:1 mm Color-Coded Vector Proof',
      '',
      '--- TOOLPATH DEPTHS & LAYER COLOR MAP (ArtCAM / Vectric / LightBurn) ---',
      '  01_POCKET_ALIGN  (Blue / ACI 5)    : Pocket 1.0mm deep (aligns felt & acrylic)',
      '  02_LED_CHANNEL   (Green / ACI 3)   : Rear pocket 6.5mm deep, 10.5mm wide + 8mm wire thru-hole',
      '  03_INNER_CUT     (Orange / ACI 30) : Thru-cut 3.2mm on 3mm Mirror Gold Acrylic (O-flute, face-down)',
      '  04_OUTER_PROFILE (Red / ACI 1)     : Thru-cut 18.2mm + rear keyhole slots (10mm entry, 5mm neck)',
      '  05_GLUE_JIG      (Magenta / ACI 6) : Thru-cut 3.2mm on 3mm scrap MDF (+0.25mm drop-in stencil)',
      '  06_FLUTE_GROOVES (Yellow / ACI 2)  : On-vector 3.5mm deep (6mm ballnose or 90-deg V-bit)',
      '  07_REG_PINS      (Cyan / ACI 4)    : Drill 3.0mm dia x 10mm deep for flip/jig dowels',
      '',
      '--- DFM PREFLIGHT STATUS: ' + dfm.status.toUpperCase() + ' (' + dfm.pass_count + ' pass / ' + dfm.warn_count + ' warn / ' + dfm.fail_count + ' fail) ---'
    ];
    for (var i = 0; i < dfm.checks.length; i++) {
      var chk = dfm.checks[i];
      lines.push('  [' + chk.level.toUpperCase().padEnd(4, ' ') + '] ' + chk.title + ' — ' + chk.detail);
    }
    lines.push(
      '',
      '--- SHEET NESTING & REMNANT ---',
      '  Bed / Sheet:  ' + nest.sheet_size + ' (' + nest.sheet_w_mm + ' x ' + nest.sheet_h_mm + ' mm) | Kerf: ' + nest.kerf_mm + ' mm',
      '  Sheets Used:  ' + nest.sheet_count + '  |  Pieces: ' + nest.piece_count + '  |  Utilization: ' + nest.utilization_pct + '%',
      '  Remnant Strip: ' + nest.remnant.w_mm + ' x ' + nest.remnant.h_mm + ' mm (' + nest.remnant.area_sqft + ' sqft) — ' + nest.remnant.suggested_use,
      '',
      '--- MARGIN-LOCK BOM SUMMARY ---',
      '  Unit Cost:      INR ' + Math.round(bom.unit_cost_inr) + '  |  MYR ' + bom.unit_cost_myr.toFixed(2),
      '  Suggested Sell: INR ' + Math.round(bom.suggested_sell_inr) + '  |  MYR ' + bom.suggested_sell_myr.toFixed(2),
      '  Gross Margin:   ' + bom.margin_pct + '% (Profit INR ' + Math.round(bom.gross_profit_inr) + ' / unit)',
      '======================================================================',
      ''
    );
    return lines.join('\n');
  }

  function buildCutPackZip(rawParams) {
    var design = buildDesign(rawParams);
    var oid = design.params.order_id;
    var g = design.geometry;
    var files = [
      {
        name: oid + '_01_Backer_HDHMR.dxf',
        data: exportDxf(g, ['01_POCKET_ALIGN', '02_LED_CHANNEL', '04_OUTER_PROFILE', '06_FLUTE_GROOVES', '07_REG_PINS'])
      },
      {
        name: oid + '_02_GoldAcrylic_FaceDown.dxf',
        data: exportDxf(g, ['03_INNER_CUT', '07_REG_PINS'], true)
      },
      {
        name: oid + '_03_GlueJig_3mmMDF.dxf',
        data: exportDxf(g, ['04_OUTER_PROFILE', '05_GLUE_JIG', '07_REG_PINS'])
      },
      { name: oid + '_Preview.svg', data: design.svg_preview },
      { name: oid + '_ShopFloor_Specs.txt', data: buildShopFloorSpecs(design) }
    ];
    return { bytes: buildStoreZip(files), filename: oid + '_CutPack.zip' };
  }

  function nestMultipleOrders(orders, sheetSize, kerfMm) {
    var ss = SHEET_SIZES[sheetSize] ? sheetSize : '1325';
    var sheetW = SHEET_SIZES[ss][0], sheetH = SHEET_SIZES[ss][1];
    var kerf = Math.max(4, Math.min(30, Number(kerfMm || 10)));
    var pieces = [];
    var list = orders || [];

    for (var oi = 0; oi < list.length; oi++) {
      var ord = list[oi];
      var oid = String(ord.id || ('ORD-' + (oi + 1)));
      var tid = String(ord.template_id || 'allah_muhammad_pair');
      var tdef = TEMPLATE_DEFAULTS[tid] || TEMPLATE_DEFAULTS.allah_muhammad_pair;
      var w = Math.max(60, Number(ord.w_mm || tdef.w_mm));
      var h = Math.max(60, Number(ord.h_mm || tdef.h_mm));
      var qty = Math.max(1, Math.min(100, parseInt(ord.qty || 1, 10) || 1));
      var pname = String(ord.product_name || tdef.name);
      var finish = String(ord.finish || 'Burmese Teak');
      var color = BATCH_ORDER_COLORS[oi % BATCH_ORDER_COLORS.length];

      for (var q = 1; q <= qty; q++) {
        var sfx = qty > 1 ? (' #' + q) : '';
        if (tid === 'allah_muhammad_round') {
          var diam = Math.min(w, h);
          pieces.push({ w: diam, h: diam, order_id: oid, label: oid + ' · Allah' + sfx, finish: finish, color: color, product_name: pname });
          pieces.push({ w: diam, h: diam, order_id: oid, label: oid + ' · Muhammad' + sfx, finish: finish, color: color, product_name: pname });
        } else if (PAIR_TEMPLATES[tid]) {
          var lTag = tid === 'makkah_madinah_pair' ? 'Makkah' : 'Allah';
          var rTag = tid === 'makkah_madinah_pair' ? 'Madinah' : 'Muhammad';
          pieces.push({ w: w, h: h, order_id: oid, label: oid + ' · ' + lTag + sfx, finish: finish, color: color, product_name: pname });
          pieces.push({ w: w, h: h, order_id: oid, label: oid + ' · ' + rTag + sfx, finish: finish, color: color, product_name: pname });
        } else if (tid === 'nikah_gift_stand') {
          pieces.push({ w: w, h: h, order_id: oid, label: oid + ' · Stand' + sfx, finish: finish, color: color, product_name: pname });
          pieces.push({ w: w, h: 56, order_id: oid, label: oid + ' · Base' + sfx, finish: finish, color: color, product_name: pname });
        } else {
          var shortP = pname.split('·')[0].trim().slice(0, 18);
          pieces.push({ w: w, h: h, order_id: oid, label: oid + ' · ' + shortP + sfx, finish: finish, color: color, product_name: pname });
        }
      }
    }

    var packed = packShelf(pieces, sheetW, sheetH, kerf);
    var usedArea = 0;
    for (var pi = 0; pi < packed.placements.length; pi++) {
      usedArea += packed.placements[pi].w * packed.placements[pi].h;
    }
    var totalArea = packed.sheetCount * sheetW * sheetH;
    var utilPct = totalArea > 0 ? roundN(Math.min(99.5, (usedArea / totalArea) * 100), 1) : 0;

    return {
      sheet_size: ss,
      sheet_w_mm: sheetW,
      sheet_h_mm: sheetH,
      kerf_mm: kerf,
      order_count: list.length,
      sheet_count: packed.sheetCount,
      piece_count: pieces.length,
      utilization_pct: utilPct,
      placements: packed.placements,
      remnant: packed.remnant
    };
  }

  function matchRemnants(wMm, hMm, qty, templateId, remnants, marginMm) {
    var pw = templateId === 'allah_muhammad_round' ? Math.min(wMm, hMm) : Number(wMm);
    var ph = templateId === 'allah_muhammad_round' ? Math.min(wMm, hMm) : Number(hMm);
    var panelsNeeded = (PAIR_TEMPLATES[templateId] ? 2 : 1) * Math.max(1, parseInt(qty || 1, 10) || 1);
    var margin = Math.max(0, Number(marginMm == null ? 10 : marginMm));
    var candidates = [];

    for (var i = 0; i < (remnants || []).length; i++) {
      var r = remnants[i];
      var rw = Number(r.w_mm || 0), rh = Number(r.h_mm || 0);
      if (rw <= 0 || rh <= 0) continue;

      var fitNorm = 0;
      if (rw >= pw + margin - 1e-6 && rh >= ph + margin - 1e-6) {
        fitNorm = Math.max(1, Math.floor((rw - margin + 1e-6) / pw) * Math.floor((rh - margin + 1e-6) / ph));
      }
      var fitRot = 0;
      if (rw >= ph + margin - 1e-6 && rh >= pw + margin - 1e-6) {
        fitRot = Math.max(1, Math.floor((rw - margin + 1e-6) / ph) * Math.floor((rh - margin + 1e-6) / pw));
      }
      if (!fitNorm && !fitRot) continue;

      var rotated = fitRot > fitNorm;
      var bestFit = rotated ? fitRot : fitNorm;
      var covered = Math.min(panelsNeeded, bestFit);
      var remArea = rw * rh;
      var usedArea = covered * pw * ph;
      var wastePct = remArea > 0 ? Math.max(0, Math.min(99.9, (1 - usedArea / remArea) * 100)) : 0;

      var matLow = String(r.material || '').toLowerCase();
      var isBoard = /(hdhmr|mdf|ply|wood|teak|board)/.test(matLow) || Number(r.thickness_mm || 0) >= 12;
      var rateSqft = isBoard ? 78 : (matLow.indexOf('acrylic') >= 0 ? 155 : 68);
      var coveredSqft = (usedArea / 92903.04) * 1.12;
      var savingsInr = Math.round(coveredSqft * rateSqft);
      var savingsMyr = roundN(savingsInr / 16.5, 2);

      candidates.push({
        id: r.id,
        material: r.material || '18mm Green HDHMR',
        w_mm: roundN(rw, 1),
        h_mm: roundN(rh, 1),
        thickness_mm: Number(r.thickness_mm || 18),
        location: String(r.location || 'Rack A'),
        source_order: String(r.source_order || ''),
        notes: String(r.notes || ''),
        rotated: rotated,
        panels_fit: bestFit,
        panels_needed: panelsNeeded,
        panels_covered: covered,
        covers_full_order: bestFit >= panelsNeeded,
        waste_pct: roundN(wastePct, 1),
        wood_savings_inr: savingsInr,
        wood_savings_myr: savingsMyr,
        _isBoard: isBoard ? 1 : 0,
        _remArea: remArea
      });
    }

    if (!candidates.length) {
      return { matched: false, best: null, matches: [], wood_savings_inr: 0, wood_savings_myr: 0 };
    }
    candidates.sort(function (a, b) {
      if (b._isBoard !== a._isBoard) return b._isBoard - a._isBoard;
      if (b.panels_covered !== a.panels_covered) return b.panels_covered - a.panels_covered;
      if (a.waste_pct !== b.waste_pct) return a.waste_pct - b.waste_pct;
      return a._remArea - b._remArea;
    });
    var cleaned = candidates.slice(0, 5).map(function (c) {
      var copy = Object.assign({}, c);
      delete copy._isBoard;
      delete copy._remArea;
      return copy;
    });
    return {
      matched: true,
      best: cleaned[0],
      matches: cleaned,
      wood_savings_inr: cleaned[0].wood_savings_inr,
      wood_savings_myr: cleaned[0].wood_savings_myr
    };
  }

  function computeShippingBox(wMm, hMm, qty, templateId, city, pincode) {
    var pw = templateId === 'allah_muhammad_round' ? Math.min(wMm, hMm) : Math.max(80, Number(wMm || 305));
    var ph = templateId === 'allah_muhammad_round' ? Math.min(wMm, hMm) : Math.max(80, Number(hMm || 305));
    var units = Math.max(1, parseInt(qty || 1, 10) || 1);
    var totalPanels = (PAIR_TEMPLATES[templateId] ? 2 : 1) * units;
    var extraBaseMm = templateId === 'nikah_gift_stand' ? 22 * units : 0;

    var boxLCm = roundN((Math.max(pw, ph) + 50) / 10, 1);
    var boxWCm = roundN((Math.min(pw, ph) + 50) / 10, 1);
    var boxHCm = roundN((totalPanels * 24 + extraBaseMm + 36) / 10, 1);
    var volKg = roundN((boxLCm * boxWCm * boxHCm) / 5000, 2);
    var areaM2 = (pw * ph) / 1000000;
    var actKg = roundN(totalPanels * areaM2 * 17.5 + 0.45 + (templateId === 'nikah_gift_stand' ? 0.18 * units : 0), 2);
    var billKg = roundN(Math.max(actKg, volKg), 2);

    var cLow = String(city || '').trim().toLowerCase();
    var pin = String(pincode || '').replace(/[^0-9]/g, '');
    var pinNum = pin ? parseInt(pin, 10) : 0;

    var isChennai = (pin.length === 6 && pin.indexOf('600') === 0) ||
      /(chennai|royapettah|anna nagar|adyar|velachery|t\.?\s*nagar|mylapore|nungambakkam|porur|tambaram|besant nagar|guindy|kodambakkam|triplicane|alwarpet|kilpauk|egmore)/.test(cLow);
    var isKlPin = pin.length === 5 && pinNum >= 40000 && pinNum <= 68999;
    var isKl = isKlPin ||
      /(kuala lumpur|selangor|bangsar|petaling jaya|subang|shah alam|damansara|cheras|ampang|klang|putrajaya|cyberjaya|mont kiara|puchong|kajang|\bkl\b|\bpj\b)/.test(cLow);
    var isMyPin = pin.length === 5 && pinNum >= 1000 && pinNum <= 98999;
    var isMyOut = (isMyPin && !isKlPin) ||
      /(malaysia|penang|johor|melaka|malacca|ipoh|sabah|sarawak|kuching|kota kinabalu|perak|kedah|pahang|kelantan|terengganu|negeri sembilan|seremban|langkawi|\bmy\b|\bjb\b)/.test(cLow);

    var carrier, zone, eta, estInr, estMyr;
    if (isChennai) {
      carrier = 'Porter 2W Chennai'; zone = 'Chennai Local'; eta = 'Same day (2–4 hrs)';
      estInr = Math.round(90 + billKg * 18); estMyr = roundN(estInr / 18, 2);
    } else if (isKl) {
      carrier = 'Lalamove KL'; zone = 'Klang Valley, MY'; eta = 'Same day (2–4 hrs)';
      estMyr = roundN(14 + billKg * 2.5, 2); estInr = Math.round(estMyr * 18.5);
    } else if (isMyOut) {
      carrier = 'EasyParcel MY'; zone = 'Malaysia Outstation'; eta = '2–4 business days';
      estMyr = roundN(12 + billKg * 4.5, 2); estInr = Math.round(estMyr * 18.5);
    } else {
      carrier = 'Shiprocket Pan-India'; zone = 'Pan-India'; eta = '3–5 business days';
      estInr = Math.round(120 + Math.ceil(billKg * 2) * 35); estMyr = roundN(estInr / 18, 2);
    }

    return {
      box_l_cm: boxLCm, box_w_cm: boxWCm, box_h_cm: boxHCm,
      box_label: boxLCm + ' × ' + boxWCm + ' × ' + boxHCm + ' cm',
      vol_weight_kg: volKg, actual_weight_kg: actKg, billable_weight_kg: billKg,
      carrier: carrier, zone: zone, eta: eta,
      est_cost_inr: estInr, est_cost_myr: estMyr
    };
  }

  // =========================================================================
  // 4. LocalStorage Database (salma_static_db_v2) + Seed Data (Exact db.py Parity)
  // =========================================================================
  var memoryFallback = null;

  function relDateIso(daysAhead) {
    var d = new Date();
    d.setDate(d.getDate() + (daysAhead || 0));
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }

  function buildSeedDb() {
    var now = nowIso();
    return {
      version: 3,
      settings: {
        brand_name: 'Salma Designs',
        tagline: 'Allah & Muhammad Wall Frames',
        hero_headline: 'Allah & Muhammad Wall Frames',
        hero_subline: 'Starts at ₹499 · Teak wood, dark felt & warm LED.',
        whatsapp: '919840000000',
        instagram: '@salmadesigns.chennai',
        facebook: 'SalmaDesignsChennai',
        currency: 'INR',
        announcement: 'Most Frames Under ₹1,199 · Free Chennai Delivery · 50% UPI',
        studio_pin: '1234',
        upi_id: 'salmadesigns@okhdfcbank',
        upi_name: 'Salma Designs Chennai',
        duitnow_note: 'Maybank / DuitNow QR available on WhatsApp',
        gemini_api_key: '',
        last_backup_at: ''
      },
      products: [
        { id: 1, name: 'Allah & Muhammad · Compact Pair', slug: 'allah-muhammad-compact-999', template_id: 'allah_muhammad_pair', category: 'Pairs', size_label: '2× 8"×8"', w_mm: 203, h_mm: 203, price_inr: 999, price_led_inr: 1299, price_myr: 99, price_led_myr: 129, image_url: '/images/allah-muhammad-compact-999.jpg', badge: '₹999 Bestseller', description: 'Compact 2-piece Allah & Muhammad set sized for bedrooms, study walls, and gifting.', active: 1, sort_order: 1, created_at: now },
        { id: 2, name: 'Allah & Muhammad · Teak & Gold', slug: 'allah-muhammad-pair', template_id: 'allah_muhammad_pair', category: 'Pairs', size_label: '2× 10"×10"', w_mm: 254, h_mm: 254, price_inr: 1099, price_led_inr: 1499, price_myr: 109, price_led_myr: 149, image_url: '/images/allah-muhammad-pair.jpg?v=3', badge: 'Most Loved', description: 'Matching fluted teak frames, dark charcoal felt, and classic mirror gold Arabic calligraphy.', active: 1, sort_order: 2, created_at: now },
        { id: 3, name: 'Allah & Muhammad · White & Black', slug: 'allah-muhammad-white-black', template_id: 'allah_muhammad_pair', category: 'Pairs', size_label: '2× 10"×10"', w_mm: 254, h_mm: 254, price_inr: 1099, price_led_inr: 1499, price_myr: 109, price_led_myr: 149, image_url: '/images/allah-muhammad-white-black.jpg', badge: 'White & Black', description: 'Clean white panels with raised matte-black Arabic lettering and slim black borders.', active: 1, sort_order: 3, created_at: now },
        { id: 4, name: 'Allah & Muhammad · Black & White', slug: 'allah-muhammad-black-white', template_id: 'allah_muhammad_pair', category: 'Pairs', size_label: '2× 10"×10"', w_mm: 254, h_mm: 254, price_inr: 1099, price_led_inr: 1499, price_myr: 109, price_led_myr: 149, image_url: '/images/allah-muhammad-black-white.jpg', badge: 'Black & White', description: 'Matte black fluted frames with crisp raised white Arabic and optional warm wall glow.', active: 1, sort_order: 4, created_at: now },
        { id: 5, name: 'Allah & Muhammad · Arched Cream', slug: 'allah-muhammad-arch-white', template_id: 'allah_muhammad_arch', category: 'Pairs', size_label: '2× 10"×14"', w_mm: 254, h_mm: 355, price_inr: 1199, price_led_inr: 1599, price_myr: 119, price_led_myr: 159, image_url: '/images/allah-muhammad-arch-white.jpg', badge: 'Arch Style', description: 'Tall arched light-oak frames with matte cream panels and soft gold calligraphy.', active: 1, sort_order: 5, created_at: now },
        { id: 6, name: 'Allah & Muhammad · Round Frame', slug: 'allah-muhammad-round-minimal', template_id: 'allah_muhammad_round', category: 'Pairs', size_label: '2× 12" Round', w_mm: 305, h_mm: 305, price_inr: 1299, price_led_inr: 1699, price_myr: 129, price_led_myr: 169, image_url: '/images/allah-muhammad-round-minimal.jpg', badge: 'Round', description: 'Circular fluted walnut rings, warm-white face, fine gold inner ring, and black Arabic.', active: 1, sort_order: 6, created_at: now },
        { id: 7, name: 'Makkah Kaaba · White & Black', slug: 'makkah-kaaba-single-999', template_id: 'makkah_madinah_pair', category: 'Makkah & Madinah', size_label: '10"×14"', w_mm: 254, h_mm: 355, price_inr: 899, price_led_inr: 1199, price_myr: 89, price_led_myr: 119, image_url: '/images/makkah-kaaba-single-999.jpg', badge: 'Under ₹999', description: 'Single Holy Kaaba relief frame in clean matte-black cutwork on a warm white panel.', active: 1, sort_order: 7, created_at: now },
        { id: 8, name: 'Madinah Dome · White & Black', slug: 'madinah-dome-single-999', template_id: 'makkah_madinah_pair', category: 'Makkah & Madinah', size_label: '10"×14"', w_mm: 254, h_mm: 355, price_inr: 899, price_led_inr: 1199, price_myr: 89, price_led_myr: 119, image_url: '/images/madinah-dome-single-999.jpg', badge: 'Under ₹999', description: 'Single Masjid an-Nabawi Green Dome silhouette in crisp black relief on a white face.', active: 1, sort_order: 8, created_at: now },
        { id: 9, name: 'Makkah & Madinah · White & Black Pair', slug: 'makkah-madinah-white-black', template_id: 'makkah_madinah_pair', category: 'Makkah & Madinah', size_label: '2× 10"×14"', w_mm: 254, h_mm: 355, price_inr: 1299, price_led_inr: 1699, price_myr: 129, price_led_myr: 169, image_url: '/images/makkah-madinah-white-black.jpg', badge: '2-Piece Set', description: 'Matching pair of Holy Kaaba and Masjid an-Nabawi raised black silhouettes on white.', active: 1, sort_order: 9, created_at: now },
        { id: 10, name: 'Makkah & Madinah · Teak & Gold Pair', slug: 'makkah-madinah-teak-gold', template_id: 'makkah_madinah_pair', category: 'Makkah & Madinah', size_label: '2× 10"×14"', w_mm: 254, h_mm: 355, price_inr: 1399, price_led_inr: 1799, price_myr: 139, price_led_myr: 179, image_url: '/images/makkah-madinah-teak-gold.jpg', badge: 'Bestseller', description: 'Fluted Burmese teak frames, dark charcoal felt, and mirror-gold Makkah & Madinah cutwork.', active: 1, sort_order: 10, created_at: now },
        { id: 11, name: 'Bismillah Doorway Frame', slug: 'bismillah-door-strip', template_id: 'bismillah_foyer', category: 'Plaques', size_label: '12"×6"', w_mm: 305, h_mm: 152, price_inr: 699, price_led_inr: 999, price_myr: 69, price_led_myr: 99, image_url: '/images/bismillah-door-strip.jpg', badge: 'Above Door', description: 'Slim horizontal Bismillah strip made to hang cleanly above your main door or hall arch.', active: 1, sort_order: 11, created_at: now },
        { id: 12, name: 'SubhanAllah · White & Black', slug: 'subhanallah-compact-white', template_id: 'bismillah_foyer', category: 'Frames', size_label: '12"×8"', w_mm: 305, h_mm: 203, price_inr: 799, price_led_inr: 1099, price_myr: 79, price_led_myr: 109, image_url: '/images/subhanallah-compact-white.jpg', badge: 'Under ₹999', description: 'Compact white-and-black SubhanAllah wall frame for bedrooms, foyers, and gift hampers.', active: 1, sort_order: 12, created_at: now },
        { id: 13, name: 'Allahu Akbar · Black & Gold', slug: 'allahu-akbar-black-gold', template_id: 'bismillah_foyer', category: 'Frames', size_label: '12"×8"', w_mm: 305, h_mm: 203, price_inr: 799, price_led_inr: 1099, price_myr: 79, price_led_myr: 109, image_url: '/images/allahu-akbar-black-gold.jpg', badge: 'Under ₹999', description: 'Matte black backing with shiny mirror-gold Allahu Akbar lettering in a ready-to-hang frame.', active: 1, sort_order: 13, created_at: now },
        { id: 14, name: 'Alhamdulillah · White & Black', slug: 'alhamdulillah-minimal-white', template_id: 'bismillah_foyer', category: 'Frames', size_label: '16"×8"', w_mm: 406, h_mm: 203, price_inr: 899, price_led_inr: 1199, price_myr: 89, price_led_myr: 119, image_url: '/images/alhamdulillah-minimal-white.jpg', badge: 'Under ₹999', description: 'Wide white-and-black Alhamdulillah wall frame with bold raised matte-black Arabic.', active: 1, sort_order: 14, created_at: now },
        { id: 15, name: 'Bismillah Hall Frame', slug: 'bismillah-foyer-frame', template_id: 'bismillah_foyer', category: 'Frames', size_label: '16"×8"', w_mm: 406, h_mm: 203, price_inr: 899, price_led_inr: 1199, price_myr: 89, price_led_myr: 119, image_url: '/images/bismillah-foyer-frame.jpg?v=3', badge: 'Popular', description: 'Wide hall frame with vertical teak wings, dark charcoal felt, and 8-point gold star.', active: 1, sort_order: 15, created_at: now },
        { id: 16, name: 'MasyaAllah Flat Nameplate', slug: 'masyaallah-entrance-plaque', template_id: 'custom_nameplate', category: 'Plaques', size_label: '14"×8"', w_mm: 355, h_mm: 203, price_inr: 899, price_led_inr: 1199, price_myr: 89, price_led_myr: 119, image_url: '/images/entrance-nameplate-led.jpg?v=3', badge: 'Main Door', description: 'Custom flat number and family nameplate with fluted teak wood and optional cordless LED.', active: 1, sort_order: 16, created_at: now },
        { id: 17, name: 'Nikah & Eid Gift Stand', slug: 'nikah-eid-gift-stand', template_id: 'nikah_gift_stand', category: 'Gifts', size_label: '6"×6"', w_mm: 152, h_mm: 152, price_inr: 499, price_led_inr: 749, price_myr: 49, price_led_myr: 74, image_url: '/images/nikah-gift-stand.jpg?v=3', badge: '₹499 Gift', description: 'Compact tabletop keepsake on a tight-fit wood stand. Box-packed and ready to gift.', active: 1, sort_order: 17, created_at: now },
        { id: 18, name: 'SubhanAllah · Alhamdulillah · Allahu Akbar (3-Pc)', slug: 'zikr-3pc-triptych-white', template_id: 'bismillah_foyer', category: 'Frames', size_label: '3× 10"×14"', w_mm: 254, h_mm: 355, price_inr: 1999, price_led_inr: 2599, price_myr: 199, price_led_myr: 259, image_url: '/images/subhanallah-triptych-white.jpg', badge: '3-Piece Set', description: 'Matching 3-panel Zikr wall set in crisp white and matte black for living rooms and sofas.', active: 1, sort_order: 18, created_at: now },
        { id: 19, name: 'Mihrab Prayer Corner Wall', slug: 'mihrab-wall-feature', template_id: 'bismillah_foyer', category: 'Walls', size_label: '24"×36"', w_mm: 610, h_mm: 914, price_inr: 4999, price_led_inr: 6499, price_myr: 499, price_led_myr: 649, image_url: '/images/mihrab-wall-concept.jpg', badge: 'Full Wall', description: 'Tall prayer corner centerpiece with fluted slats and warm backlit wall glow.', active: 1, sort_order: 19, created_at: now }
      ],
      orders: [
        {
          id: 'SLM-1001', customer_name: 'Ayesha Rahman', phone: '+91 98401 22410', city: 'Royapettah, Chennai',
          product_id: 2, product_name: 'Allah & Muhammad · Teak & Gold', template_id: 'allah_muhammad_pair',
          w_mm: 254, h_mm: 254, qty: 1, led_enabled: 1, led_power: 'plug_in', currency: 'INR',
          total_amount: 1499, advance_paid: 750, stage: 'LED & Glue',
          notes: 'Warm LED glow, concealed plug wire down center. Deliver before Friday Maghrib.',
          cad_params_json: JSON.stringify({ template_id: 'allah_muhammad_pair', w_mm: 254, h_mm: 254, include_led: true, led_power: 'plug_in' }),
          due_date: relDateIso(2), created_at: now, updated_at: now
        },
        {
          id: 'SLM-1002', customer_name: 'Mohammed Irfan', phone: '+91 98409 88721', city: 'Anna Nagar, Chennai',
          product_id: 16, product_name: 'MasyaAllah Flat Nameplate', template_id: 'custom_nameplate',
          w_mm: 355, h_mm: 203, qty: 1, led_enabled: 1, led_power: 'cordless', currency: 'INR',
          total_amount: 1199, advance_paid: 600, stage: 'Cutting',
          notes: 'Cordless USB-C battery pack for apartment door (no wall socket outside). Flat 4B.',
          cad_params_json: JSON.stringify({ template_id: 'custom_nameplate', w_mm: 355, h_mm: 203, include_led: true, led_power: 'cordless', flat_no: 'FLAT 4B', family_name: 'IRFAN FAMILY' }),
          due_date: relDateIso(3), created_at: now, updated_at: now
        },
        {
          id: 'SLM-1003', customer_name: 'Farhana Begum', phone: '+91 99402 51190', city: 'Adyar, Chennai',
          product_id: 17, product_name: 'Nikah & Eid Gift Stand', template_id: 'nikah_gift_stand',
          w_mm: 152, h_mm: 152, qty: 4, led_enabled: 0, led_power: 'plug_in', currency: 'INR',
          total_amount: 1996, advance_paid: 1000, stage: 'Advance Paid',
          notes: "4 pieces for daughter's Nikah gift hamper. Include snug-fit walnut-stained wood bases.",
          cad_params_json: JSON.stringify({ template_id: 'nikah_gift_stand', w_mm: 152, h_mm: 152, qty: 4, include_led: false, dogbone: true }),
          due_date: relDateIso(5), created_at: now, updated_at: now
        },
        {
          id: 'SLM-1004', customer_name: 'Zainab Yusof', phone: '+60 12-389 4412', city: 'Kuala Lumpur, MY',
          product_id: 15, product_name: 'Bismillah Hall Frame', template_id: 'bismillah_foyer',
          w_mm: 406, h_mm: 203, qty: 1, led_enabled: 1, led_power: 'plug_in', currency: 'MYR',
          total_amount: 119, advance_paid: 0, stage: 'Proof Sent',
          notes: 'Sent frame proof on WhatsApp for housewarming gift. Waiting 50% DuitNow transfer.',
          cad_params_json: JSON.stringify({ template_id: 'bismillah_foyer', w_mm: 406, h_mm: 203, include_led: true, led_power: 'plug_in' }),
          due_date: relDateIso(7), created_at: now, updated_at: now
        }
      ],
      inventory: [
        { id: 1, name: '18mm Green HDHMR (4×8 ft)', sku: 'HDHMR-18-48', category: 'Board', unit: 'sheet', qty: 6, reorder_level: 2, unit_cost_inr: 2400, unit_cost_myr: 145, supplier: 'Action TESA Chennai', updated_at: now },
        { id: 2, name: '9mm Charcoal PET Acoustic Felt', sku: 'FELT-09-CHR', category: 'Felt', unit: 'sheet', qty: 5, reorder_level: 2, unit_cost_inr: 1650, unit_cost_myr: 98, supplier: 'South India Acoustics', updated_at: now },
        { id: 3, name: '3mm Mirror Gold Cast Acrylic', sku: 'ACR-03-GLD', category: 'Acrylic', unit: 'sheet', qty: 4, reorder_level: 2, unit_cost_inr: 3100, unit_cost_myr: 185, supplier: 'Parrys Acrylic Mart', updated_at: now },
        { id: 4, name: 'Warm LED Strip Roll (5m)', sku: 'LED-COB-3000K', category: 'Lighting', unit: 'roll', qty: 8, reorder_level: 3, unit_cost_inr: 780, unit_cost_myr: 48, supplier: 'Richie St LED Hub', updated_at: now },
        { id: 5, name: '12V Slim Plug-In Adapter', sku: 'PWR-12V-SLIM', category: 'Lighting', unit: 'pcs', qty: 14, reorder_level: 5, unit_cost_inr: 145, unit_cost_myr: 9, supplier: 'Richie St LED Hub', updated_at: now },
        { id: 6, name: 'Cordless USB-C Battery Pack', sku: 'PWR-USBC-BAT', category: 'Lighting', unit: 'pcs', qty: 6, reorder_level: 4, unit_cost_inr: 380, unit_cost_myr: 24, supplier: 'Mount Rd Electronics', updated_at: now }
      ],
      remnants: [
        { id: 1, material: '18mm Moisture-Proof Wood', w_mm: 1200, h_mm: 480, thickness_mm: 18, source_order: 'SLM-0994', location: 'Rack A - Slot 1', notes: 'Clean strip: fits 6× Nikah Gift Stands', created_at: now },
        { id: 2, material: '9mm Dark Acoustic Felt', w_mm: 850, h_mm: 420, thickness_mm: 9, source_order: 'SLM-0997', location: 'Rack B - Flat', notes: 'Enough for 3× Bismillah Hall Frame centers', created_at: now },
        { id: 3, material: '3mm Mirror Gold Acrylic', w_mm: 610, h_mm: 340, thickness_mm: 3, source_order: 'SLM-0998', location: 'Acrylic Sleeve 2', notes: 'Protective film intact on mirror face', created_at: now }
      ],
      social_posts: [
        { id: 1, title: 'Protective Film Peel: Allah & Muhammad Gold Mirror', platform: 'Instagram', post_type: 'Reel', hook: 'Wait for that mirror gold reveal at 0:04.', caption: "Made fresh in our Royapettah workshop. Shiny mirror-gold Arabic letters set on soft dark felt inside warm teak wood frames. DM 'PAIR' for prices starting at ₹999.", hashtags: '#SalmaDesigns #IslamicWallArt #ChennaiHomes #AllahMuhammad #ChennaiDecor', status: 'Ready', scheduled_date: relDateIso(0), product_ref: 'Allah & Muhammad Pair', created_at: now },
        { id: 2, title: 'Lights-Off Reveal: Warm Evening Wall Glow', platform: 'Instagram', post_type: 'Reel', hook: 'Warm teak wood by morning. Soft mosque-like glow after Maghrib.', caption: 'No harsh glare or messy wires. A hidden warm yellow LED strip washes softly behind the frame across your living hall wall. Available in plug-in or cordless rechargeable.', hashtags: '#WarmLED #IslamicDecor #ChennaiInteriors #KualaLumpurHomes #HomeGlow', status: 'Ready', scheduled_date: relDateIso(2), product_ref: 'Allah & Muhammad Pair', created_at: now },
        { id: 3, title: 'Nikah Gift at ₹499 That Stays on Their Shelf', platform: 'Instagram', post_type: 'Carousel', hook: 'Skip the bouquet that fades by Monday.', caption: 'Our 6"×6" Nikah & Eid Gift Stand slots neatly into a solid wood base with gold Arabic calligraphy. Packed in a clean gift box and ready to ship in 48 hours from Chennai.', hashtags: '#NikahGift #MuslimWeddingIndia #EidGift #IslamicGifts #ChennaiGift', status: 'Ready', scheduled_date: relDateIso(4), product_ref: 'Nikah & Eid Gift Stand', created_at: now },
        { id: 4, title: 'Apartment Door Upgrade: Cordless MasyaAllah Nameplate', platform: 'Facebook', post_type: 'Post', hook: 'No wall socket near your main door? We solved that.', caption: 'Our 14"×8" MasyaAllah Family Nameplate comes with a hidden rechargeable battery light. Hang it on two screws, tap the side switch, and welcome guests with warm light.', hashtags: '#ChennaiApartments #EntranceNameplate #MasyaAllah #IndianHomes #DoorDecor', status: 'Ready', scheduled_date: relDateIso(6), product_ref: 'MasyaAllah Entrance Plaque', created_at: now },
        { id: 5, title: 'Hand-Checked Every Letter Before Packing', platform: 'Instagram', post_type: 'Reel', hook: 'Every Arabic letter and dot is checked by hand before it leaves our bench.', caption: 'We cut every frame right here in Chennai instead of dropshipping. Each Arabic letter sits neatly in a recessed guide so nothing ever looks crooked on your wall.', hashtags: '#BehindTheScenes #MadeInChennai #IslamicCalligraphy #ChennaiWorkshop #FamilyHome', status: 'Ready', scheduled_date: relDateIso(8), product_ref: 'Allah & Muhammad Pair', created_at: now },
        { id: 6, title: 'Bismillah Doorway Frame: First Blessing Guests See', platform: 'Facebook', post_type: 'Post', hook: 'Start every step through your front door with Bismillah.', caption: 'Clean horizontal Bismillah frame with warm teak wood borders, dark felt center, and bright gold lettering. Made to order in Chennai with 50% UPI advance and 48 hr delivery.', hashtags: '#Bismillah #HousewarmingGift #NewHomeChennai #IslamicArt #FoyerDecor', status: 'Ready', scheduled_date: relDateIso(10), product_ref: 'Bismillah Foyer Frame', created_at: now },
        { id: 7, title: 'Housewarming Gift Guide Under ₹1,199', platform: 'Instagram', post_type: 'Carousel', hook: '3 meaningful gifts that look right at home in any Chennai hall.', caption: '1) Allah & Muhammad Compact Pair (₹999, or ₹1,299 with warm LED). 2) Bismillah Hall Frame (₹899). 3) Nikah & Eid Gift Stand (₹499). Made in Chennai and safe foam-packed.', hashtags: '#HousewarmingIndia #MuslimHomes #ChennaiShopping #IslamicHomeDecor #KLInteriors', status: 'Ready', scheduled_date: relDateIso(12), product_ref: 'Bismillah Hall Frame', created_at: now },
        { id: 8, title: 'Zero-Waste Workshop: Leftover Wood Into ₹499 Gifts', platform: 'Instagram', post_type: 'Reel', hook: 'Nothing goes to waste in our Chennai workshop.', caption: 'Instead of throwing away good teak wood strips from large hall frames, we turn every clean leftover piece into ₹499 Nikah & Eid Gift Stands. Honest craft and fair prices.', hashtags: '#ZeroWasteWorkshop #MadeInChennai #SmallBusinessIndia #Woodcraft #NikahGifts', status: 'Ready', scheduled_date: relDateIso(14), product_ref: 'Nikah & Eid Gift Stand', created_at: now },
        { id: 9, title: 'Prayer Corner Glow: Full Mihrab Wall Frame', platform: 'Facebook', post_type: 'Post', hook: 'Turn one quiet wall at home into a peaceful prayer corner.', caption: 'Our tall 24"×36" Mihrab Wall Feature blends warm wood slats, soft dark felt, and gentle hidden warm lighting. Message us your wall size on WhatsApp for a free preview.', hashtags: '#PrayerCorner #MusallaAtHome #MihrabWall #IslamicDecor #ChennaiDesign', status: 'Ready', scheduled_date: relDateIso(16), product_ref: 'Mihrab Wall Feature', created_at: now },
        { id: 10, title: 'Chennai to Kuala Lumpur: Safe Foam-Packed Delivery', platform: 'Instagram', post_type: 'Reel', hook: 'Corner foam, strong double box, and protective film still on.', caption: 'We pack every gold mirror frame like we are sending it to our own family. Thick foam corners, brass screws inside, and free replacement if anything gets damaged in transit.', hashtags: '#Unboxing #SalmaDesigns #ChennaiToKL #IslamicWallArt #SafeDelivery', status: 'Ready', scheduled_date: relDateIso(18), product_ref: 'Allah & Muhammad Pair', created_at: now }
      ]
    };
  }

  function loadDb() {
    try {
      if (typeof localStorage !== 'undefined') {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
            if ((parsed.version || 0) < 3) {
              var fresh = buildSeedDb();
              var staleMap = { '2026-04-14': 2, '2026-04-15': 3, '2026-04-18': 5, '2026-04-20': 7 };
              (parsed.orders || []).forEach(function (ord) {
                if (ord && staleMap[ord.due_date] != null) {
                  ord.due_date = relDateIso(staleMap[ord.due_date]);
                }
              });
              if (parsed.settings && parsed.settings.announcement === 'Starts at ₹499 · Most Frames Under ₹1,199 · Pay 50% UPI to Order') {
                parsed.settings.announcement = fresh.settings.announcement;
              }
              if (parsed.settings && parsed.settings.hero_subline === 'Starts at ₹499 · Made in Chennai · Home Delivery') {
                parsed.settings.hero_subline = fresh.settings.hero_subline;
              }
              parsed.version = 3;
              saveDb(parsed);
            }
            return parsed;
          }
        }
      }
    } catch (_) {
      // Fall back to memory store
    }
    if (memoryFallback) return deepClone(memoryFallback);
    var seeded = buildSeedDb();
    saveDb(seeded);
    return seeded;
  }

  function saveDb(data) {
    memoryFallback = deepClone(data);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (_) {
      // Ignore quota / private browsing restriction
    }
  }

  function resetDb() {
    var seeded = buildSeedDb();
    saveDb(seeded);
    return seeded;
  }

  // --- Hydrators (Exact db.py Aliases) ---
  function hydrateProduct(row) {
    var p = Object.assign({}, row);
    p.title = p.name || '';
    p.image = p.image_url || '/images/allah-muhammad-pair.jpg';
    p.size = p.size_label || '';
    return p;
  }

  function hydrateOrder(row) {
    var o = Object.assign({}, row);
    var cad = {};
    try {
      var parsed = typeof o.cad_params_json === 'string' ? JSON.parse(o.cad_params_json || '{}') : (o.cad_params_json || {});
      if (parsed && typeof parsed === 'object') cad = parsed;
    } catch (_) {
      cad = {};
    }
    var totalAmt = Number(o.total_amount || 0);
    var advAmt = Number(o.advance_paid || 0);
    var balPaid = Number(cad.balance_paid || 0);
    var curr = String(o.currency || 'INR').toUpperCase();
    var totalInr = curr === 'INR' ? totalAmt : Math.round(totalAmt * 10);
    var totalMyr = curr === 'MYR' ? totalAmt : Math.round(totalAmt / 10);
    var wMm = Number(o.w_mm || 305);
    var hMm = Number(o.h_mm || 305);
    var wIn = Math.round(wMm / 25.4);
    var hIn = Math.round(hMm / 25.4);
    var tid = String(o.template_id || '');
    var defaultSize = tid === 'allah_muhammad_round'
      ? ('2× ' + wIn + '" Round')
      : (PAIR_TEMPLATES[tid] ? ('2× ' + wIn + '"×' + hIn + '"') : (wIn + '"×' + hIn + '"'));

    o.customer = o.customer_name || 'Customer';
    o.area = o.city || 'Chennai';
    o.product_title = o.product_name || 'Allah & Muhammad Pair';
    o.product = o.product_title;
    o.total_inr = totalInr;
    o.total_myr = totalMyr;
    o.size = cad.size || defaultSize;
    o.finish = cad.finish || 'Burmese Teak';
    o.power_mode = cad.power_mode || (
      !o.led_enabled
        ? 'Classic Non-LED'
        : (o.led_power === 'cordless' ? 'Cordless Battery Pack' : 'Warm 3000K Plug-In LED')
    );
    o.inscription = String(cad.inscription !== undefined ? cad.inscription : (o.notes || ''));
    o.proof_approved = Boolean(
      cad.proof_approved !== undefined
        ? cad.proof_approved
        : (o.stage === 'Advance Paid' || o.stage === 'Cutting' || o.stage === 'LED & Glue' || o.stage === 'Dispatched')
    );
    o.proof_locked = Boolean(cad.proof_locked);
    o.proof_revision = parseInt(cad.proof_revision || 1, 10) || 1;
    o.revision_reset = Boolean(cad.revision_reset);
    o.spec_hash = String(cad.spec_hash || computeSpecHash(o));
    o.upi_ref = String(cad.upi_ref || '');
    o.utr_ref = String(cad.utr_ref || cad.upi_ref || '');
    o.approved_at = String(cad.approved_at || '');
    o.advance_claimed_at = String(cad.advance_claimed_at || '');
    o.advance_verified = Boolean(cad.advance_verified);
    o.carrier = String(cad.carrier || '');
    o.tracking_id = String(cad.tracking_id || '');
    o.pincode = String(cad.pincode || '');
    o.balance_paid = roundN(balPaid, 2);
    o.balance_due = Math.max(0, roundN(totalAmt - advAmt - balPaid, 2));
    o.dispatch_override_reason = String(cad.dispatch_override_reason || '');
    o.packing_qc = (cad.packing_qc && typeof cad.packing_qc === 'object') ? cad.packing_qc : {};
    o.stock_deducted = Boolean(cad.stock_deducted);
    o.actual_bom_cost_inr = cad.actual_bom_cost_inr != null ? roundN(Number(cad.actual_bom_cost_inr), 2) : null;
    o.stock_deduction_summary = Array.isArray(cad.stock_deduction_summary) ? cad.stock_deduction_summary : [];
    if (cad.flat_no !== undefined) o.flat_no = String(cad.flat_no || '');
    if (cad.family_name !== undefined) o.family_name = String(cad.family_name || '');
    if (cad.blessing !== undefined) o.blessing = String(cad.blessing || '');
    return o;
  }

  function hydrateSocial(row, idx) {
    var s = Object.assign({}, row);
    s.day = idx + 1;
    return s;
  }

  function getSettingsRaw(db) {
    var s = Object.assign({}, db.settings || {});
    s.whatsapp_number = s.whatsapp_number || s.whatsapp || '919840000000';
    s.instagram_handle = s.instagram_handle || s.instagram || '@salmadesigns.chennai';
    s.facebook_page = s.facebook_page || s.facebook || 'SalmaDesignsChennai';
    s.default_currency = s.default_currency || s.currency || 'INR';
    s.upi_id = s.upi_id || 'salmadesigns@okhdfcbank';
    s.upi_name = s.upi_name || 'Salma Designs Chennai';
    s.duitnow_note = s.duitnow_note || 'Maybank / DuitNow QR available on WhatsApp';
    if (s.gemini_api_key === undefined) s.gemini_api_key = '';
    return s;
  }

  function sanitizeSettings(s) {
    var out = Object.assign({}, s);
    out.gemini_configured = Boolean(String(out.gemini_api_key || '').trim());
    out.gemini_api_key = '';
    var rawPin = String(out.studio_pin || '1234').trim() || '1234';
    out.studio_pin_is_default = (rawPin === '1234');
    out.pin_is_custom = (rawPin !== '1234');
    out.studio_pin_len = Math.max(4, Math.min(6, rawPin.length));
    out.studio_pin = '';
    return out;
  }

  function nextNumericId(list) {
    var maxId = 0;
    for (var i = 0; i < list.length; i++) {
      var id = parseInt(list[i].id, 10) || 0;
      if (id > maxId) maxId = id;
    }
    return maxId + 1;
  }

  function nextOrderId(orders) {
    var maxNum = 1000;
    for (var i = 0; i < orders.length; i++) {
      var oid = String(orders[i].id || '');
      if (oid.indexOf('SLM-') === 0) {
        var num = parseInt(oid.split('-')[1], 10);
        if (Number.isFinite(num) && num > maxNum) maxNum = num;
      }
    }
    return 'SLM-' + (maxNum + 1);
  }

  function sortedProducts(db, activeOnly) {
    var list = (db.products || []).slice();
    if (activeOnly) list = list.filter(function (p) { return Boolean(p.active); });
    list.sort(function (a, b) {
      var sa = Number(a.sort_order || 0), sb = Number(b.sort_order || 0);
      if (sa !== sb) return sa - sb;
      return Number(a.id || 0) - Number(b.id || 0);
    });
    return list.map(hydrateProduct);
  }

  function sortedOrders(db) {
    return (db.orders || []).slice().sort(function (a, b) {
      var ca = String(a.created_at || ''), cb = String(b.created_at || '');
      if (cb !== ca) return cb.localeCompare(ca);
      return String(b.id || '').localeCompare(String(a.id || ''));
    }).map(hydrateOrder);
  }

  function sortedRemnants(db) {
    return (db.remnants || []).slice().sort(function (a, b) {
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }

  function sortedSocial(db) {
    return (db.social_posts || []).slice().sort(function (a, b) {
      return Number(a.id || 0) - Number(b.id || 0);
    }).map(hydrateSocial);
  }

  function deductInventoryForOrder(db, orderSpec, now) {
    var qty = Math.max(1, parseInt(orderSpec.qty || 1, 10) || 1);
    var includeLed = Boolean(orderSpec.led_enabled === undefined ? true : orderSpec.led_enabled);
    var ledPower = String(orderSpec.led_power || 'plug_in').toLowerCase();
    var design = buildDesign({
      template_id: String(orderSpec.template_id || 'allah_muhammad_pair'),
      w_mm: Number(orderSpec.w_mm || 305),
      h_mm: Number(orderSpec.h_mm || 305),
      qty: qty,
      include_led: includeLed,
      led_power: ledPower,
      finish: String(orderSpec.finish || 'Burmese Teak')
    });
    var panels = design.geometry.panels;
    var mm2PerSqft = 92903.04;
    var woodMm2 = 0, feltMm2 = 0, ledM = 0;
    for (var i = 0; i < panels.length; i++) {
      woodMm2 += panels[i].w_mm * panels[i].h_mm;
      if (panels[i].felt_box) {
        feltMm2 += panels[i].felt_box.w * panels[i].felt_box.h;
        if (includeLed) ledM += (2 * (panels[i].w_mm + panels[i].h_mm) - 80) / 1000;
      }
    }
    var unitWoodSqft = (woodMm2 / mm2PerSqft) * 1.18;
    var unitFeltSqft = (feltMm2 / mm2PerSqft) * 1.15;
    var unitAcrylicSqft = Math.max(0.22, unitFeltSqft * 0.62);

    var reqDeductions = [
      [['hdhmr'], roundN(Math.max(0.01, (unitWoodSqft * qty) / 32), 3)],
      [['pet acoustic felt', 'acoustic felt', 'felt'], roundN(Math.max(0.01, (unitFeltSqft * qty) / 15), 3)],
      [['cast acrylic', 'mirror gold', 'acrylic'], roundN(Math.max(0.01, (unitAcrylicSqft * qty) / 12.6), 3)]
    ];
    if (includeLed) {
      reqDeductions.push([['cob led', 'led strip', 'led'], roundN(Math.max(0.01, (ledM * qty) / 5), 3)]);
      if (ledPower === 'cordless') reqDeductions.push([['cordless', 'battery'], qty]);
      else reqDeductions.push([['adapter', 'plug-in'], qty]);
    }

    var usedIds = {};
    var summary = [];
    for (var ri = 0; ri < reqDeductions.length; ri++) {
      var kws = reqDeductions[ri][0];
      var delta = reqDeductions[ri][1];
      if (delta <= 0) continue;
      var match = null;
      for (var ii = 0; ii < db.inventory.length; ii++) {
        var row = db.inventory[ii];
        if (usedIds[row.id]) continue;
        var rname = String(row.name || '').toLowerCase();
        for (var ki = 0; ki < kws.length; ki++) {
          if (rname.indexOf(kws[ki]) >= 0) { match = row; break; }
        }
        if (match) break;
      }
      if (match) {
        usedIds[match.id] = true;
        var newQty = Math.max(0, roundN(Number(match.qty || 0) - delta, 3));
        match.qty = newQty;
        match.updated_at = now;
        summary.push({
          id: match.id, name: match.name, deducted: delta,
          remaining: newQty, unit: match.unit || 'pcs'
        });
      }
    }
    return { summary: summary, actualBomCostInr: Number(design.bom.batch_cost_inr) };
  }

  function orderTrueBomCostInr(order) {
    if (order.actual_bom_cost_inr != null && Number(order.actual_bom_cost_inr) > 0) {
      return Number(order.actual_bom_cost_inr);
    }
    try {
      var design = buildDesign({
        template_id: String(order.template_id || 'allah_muhammad_pair'),
        w_mm: Number(order.w_mm || 305),
        h_mm: Number(order.h_mm || 305),
        qty: Math.max(1, parseInt(order.qty || 1, 10) || 1),
        include_led: Boolean(order.led_enabled === undefined ? true : order.led_enabled),
        led_power: String(order.led_power || 'plug_in'),
        finish: String(order.finish || 'Burmese Teak')
      });
      return Number(design.bom.batch_cost_inr);
    } catch (_) {
      return roundN(Number(order.total_inr || order.total_amount || 0) * 0.35, 2);
    }
  }

  function computeAnalytics(db) {
    var orders = sortedOrders(db);
    var stageCounts = {};
    for (var si = 0; si < ORDER_STAGES.length; si++) stageCounts[ORDER_STAGES[si]] = 0;
    var prodMap = {};
    var totalPipeline = 0, advCollected = 0, balCollected = 0, balDue = 0, trueBom = 0;
    var dispatched = 0, active = 0, proofApproved = 0, goalCurrent = 0;

    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var curr = String(o.currency || 'INR').toUpperCase();
      var mult = curr === 'INR' ? 1 : 10;
      var totInr = Number(o.total_inr || (Number(o.total_amount || 0) * mult));
      var advRaw = Number(o.advance_paid || 0);
      var advInr = curr === 'INR' ? advRaw : roundN(advRaw * 10, 2);
      var balPaidRaw = Number(o.balance_paid || 0);
      var balPaidInr = curr === 'INR' ? balPaidRaw : roundN(balPaidRaw * 10, 2);
      var balInr = Math.max(0, totInr - advInr - balPaidInr);

      totalPipeline += totInr;
      advCollected += advInr;
      balCollected += balPaidInr;
      balDue += balInr;
      trueBom += orderTrueBomCostInr(o);

      var st = String(o.stage || 'Inquiry');
      stageCounts[st] = (stageCounts[st] || 0) + 1;
      if (st === 'Dispatched') dispatched++; else active++;
      if (o.proof_approved) proofApproved++;
      if (advRaw > 0 || st === 'Dispatched') goalCurrent++;

      var pname = String(o.product_name || 'Custom Frame');
      var qty = Math.max(1, parseInt(o.qty || 1, 10) || 1);
      if (!prodMap[pname]) prodMap[pname] = { name: pname, count: 0, revenue_inr: 0 };
      prodMap[pname].count += qty;
      prodMap[pname].revenue_inr = roundN(prodMap[pname].revenue_inr + totInr, 2);
    }

    var totalOrders = orders.length;
    totalPipeline = roundN(totalPipeline, 2);
    advCollected = roundN(advCollected, 2);
    balCollected = roundN(balCollected, 2);
    var totalCollected = roundN(advCollected + balCollected, 2);
    balDue = roundN(balDue, 2);
    var estMat = roundN(trueBom, 2);
    var estNet = roundN(totalPipeline - estMat, 2);
    var marginPct = totalPipeline ? roundN((estNet / totalPipeline) * 100, 1) : 0;
    var aov = totalOrders ? roundN(totalPipeline / totalOrders, 2) : 0;

    var topProducts = Object.keys(prodMap).map(function (k) { return prodMap[k]; }).sort(function (a, b) {
      if (b.revenue_inr !== a.revenue_inr) return b.revenue_inr - a.revenue_inr;
      return b.count - a.count;
    });

    return {
      total_orders: totalOrders,
      active_orders: active,
      dispatched_orders: dispatched,
      total_pipeline_inr: totalPipeline,
      advance_collected_inr: advCollected,
      balance_collected_inr: balCollected,
      total_collected_inr: totalCollected,
      balance_due_inr: balDue,
      est_material_cost_inr: estMat,
      actual_bom_cogs_inr: estMat,
      est_net_profit_inr: estNet,
      gross_margin_pct: marginPct,
      avg_order_value_inr: aov,
      proof_approved_count: proofApproved,
      stage_counts: stageCounts,
      top_products: topProducts,
      goal_target: 10,
      goal_current: goalCurrent
    };
  }

  function computeRadar(db) {
    var orders = sortedOrders(db);
    var inventory = db.inventory || [];
    var settings = getSettingsRaw(db);
    var maxSlots = 30;
    var usedSlots = 0;
    for (var i = 0; i < orders.length; i++) {
      if (String(orders[i].stage || '') !== 'Dispatched') {
        usedSlots += Math.max(1, parseInt(orders[i].qty || 1, 10) || 1);
      }
    }
    var pct = roundN(Math.min(100, (usedSlots / maxSlots) * 100), 1);
    var rushStr = String(settings.festive_rush || '').trim().toLowerCase();
    var festiveRush = rushStr === '1' || rushStr === 'true' || rushStr === 'yes' || pct >= 70;
    var lastBackupAt = String(settings.last_backup_at || '');

    var lowStock = inventory.filter(function (item) {
      return Number(item.qty || 0) <= Number(item.reorder_level || 0);
    });

    var alerts = [];
    var todayMs = new Date().setHours(0, 0, 0, 0);

    for (var oi = 0; oi < orders.length; oi++) {
      var o = orders[oi];
      var oid = String(o.id || '');
      var stage = String(o.stage || 'Inquiry');
      if (stage === 'Dispatched') continue;

      if (o.revision_reset) {
        alerts.push({
          severity: 'high', type: 'revision_reset',
          title: oid + ' proof updated (Rev ' + (o.proof_revision || 2) + ')',
          detail: o.customer_name + ' specs changed after approval. Resend proof link before cutting.',
          order_id: oid, action_label: 'Resend Proof'
        });
      }

      var dueStr = String(o.due_date || '').trim().slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dueStr)) {
        var dueParts = dueStr.split('-').map(Number);
        var dueMs = new Date(dueParts[0], dueParts[1] - 1, dueParts[2]).getTime();
        var daysLeft = Math.round((dueMs - todayMs) / 86400000);
        if (daysLeft <= 2) {
          var lbl = daysLeft < 0 ? 'Overdue' : (daysLeft === 0 ? 'Due today' : ('Due in ' + daysLeft + 'd'));
          alerts.push({
            severity: daysLeft <= 0 ? 'high' : 'warn', type: 'due_soon',
            title: oid + ' · ' + lbl,
            detail: o.customer_name + ' · ' + o.product_name + ' (' + stage + ').',
            order_id: oid, action_label: 'Open Order'
          });
        }
      }

      if (stage === 'Inquiry' || stage === 'Proof Sent') {
        var isMyr = String(o.currency || 'INR').toUpperCase() === 'MYR';
        alerts.push({
          severity: 'warn', type: 'awaiting_proof',
          title: oid + ' awaiting proof approval',
          detail: o.customer_name + ' (' + o.city + '): send proof & ' + (isMyr ? '50% DuitNow link.' : '50% UPI link.'),
          order_id: oid, action_label: 'Send Proof'
        });
      } else if (stage === 'Advance Paid') {
        alerts.push({
          severity: 'info', type: 'ready_to_cut',
          title: oid + ' paid · ready to cut',
          detail: (o.qty || 1) + '× ' + o.product_name + ' (' + o.finish + ').',
          order_id: oid, action_label: 'Open Cut File'
        });
      } else if (stage === 'LED & Glue' && Number(o.balance_due || 0) > 0) {
        var sym = String(o.currency || 'INR').toUpperCase() === 'MYR' ? 'RM ' : '₹';
        alerts.push({
          severity: 'warn', type: 'balance_pending',
          title: oid + ' balance due before delivery',
          detail: 'Collect ' + sym + Math.round(o.balance_due) + ' from ' + o.customer_name + ' before handover.',
          order_id: oid, action_label: 'Collect Balance'
        });
      }
    }

    for (var li = 0; li < lowStock.length; li++) {
      var item = lowStock[li];
      var qv = Number(item.qty || 0);
      alerts.push({
        severity: qv <= 1 ? 'high' : 'warn',
        type: 'low_stock',
        title: 'Low stock: ' + item.name,
        detail: qv + ' ' + item.unit + ' left (reorder at ' + item.reorder_level + '). Supplier: ' + (item.supplier || 'Local') + '.',
        action_label: 'Restock'
      });
    }

    if (!lastBackupAt) {
      alerts.push({
        severity: 'info', type: 'backup_needed',
        title: 'Save your first studio backup',
        detail: 'Download a safe backup copy to keep your orders and stock protected.',
        action_label: 'Backup Now'
      });
    }

    var sevRank = { high: 0, warn: 1, info: 2 };
    alerts.sort(function (a, b) {
      return (sevRank[a.severity] != null ? sevRank[a.severity] : 2) - (sevRank[b.severity] != null ? sevRank[b.severity] : 2);
    });

    return {
      alerts: alerts,
      capacity: { used_slots: usedSlots, max_slots: maxSlots, pct: pct },
      low_stock_items: lowStock,
      festive_rush: festiveRush,
      last_backup_at: lastBackupAt
    };
  }

  function exportOrdersCsv(db) {
    var orders = sortedOrders(db);
    var rows = [[
      'Order ID', 'Date', 'Customer', 'Phone', 'City', 'Product', 'Size',
      'Finish', 'Lighting', 'Currency', 'Total', 'Advance Paid', 'Balance Due',
      'Stage', 'Proof Approved', 'Notes'
    ]];
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var total = Number(o.total_amount || 0);
      var adv = Number(o.advance_paid || 0);
      var bal = Math.max(0, roundN(total - adv - Number(o.balance_paid || 0), 2));
      rows.push([
        o.id || '', String(o.created_at || '').slice(0, 10),
        o.customer_name || '', o.phone || '', o.city || '',
        o.product_name || '', o.size || '', o.finish || '',
        o.power_mode || '', o.currency || 'INR', total, adv, bal,
        o.stage || '', o.proof_approved ? 'Yes' : 'No', o.notes || ''
      ]);
    }
    return toCsv(rows);
  }

  function exportMetaCatalogCsv(db, originUrl) {
    var products = sortedProducts(db, true);
    var settings = getSettingsRaw(db);
    var brand = String(settings.brand_name || 'Salma Designs');
    var base = String(originUrl || 'https://salmadesigns.whynt.co').replace(/\/+$/, '');
    var rows = [['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand']];
    for (var i = 0; i < products.length; i++) {
      var p = products[i];
      var slug = String(p.slug || ('product-' + p.id));
      var pidStr = ('SLM-' + p.id + '-' + slug).slice(0, 64);
      var title = String(p.name || 'Islamic Wall Frame');
      var desc = String(p.description || (title + ' (' + (p.size_label || '') + ') — Made in Chennai.'));
      var priceInr = Number(p.price_inr || 1499).toFixed(2) + ' INR';
      var img = String(p.image_url || '/images/allah-muhammad-pair.jpg');
      var imgLink = /^https?:\/\//i.test(img) ? img : (base + (img[0] === '/' ? img : '/' + img));
      rows.push([pidStr, title, desc, 'in stock', 'new', priceInr, base + '/?product=' + slug, imgLink, brand]);
    }
    return toCsv(rows);
  }

  function buildJsonSnapshot(db) {
    var now = nowIso();
    db.settings = db.settings || {};
    db.settings.last_backup_at = now;
    saveDb(db);
    var safeSettings = Object.assign({}, db.settings);
    safeSettings.gemini_api_key = '';
    return {
      version: '2.0',
      exported_at: now,
      settings: safeSettings,
      products: deepClone(db.products || []),
      orders: deepClone(db.orders || []),
      inventory: deepClone(db.inventory || []),
      remnants: deepClone(db.remnants || []),
      social_posts: deepClone(db.social_posts || [])
    };
  }

  function restoreJsonSnapshot(db, snap) {
    if (!snap || typeof snap !== 'object') {
      return { status: 400, json: { error: 'Snapshot must be a JSON object' } };
    }
    var tables = ['settings', 'products', 'orders', 'inventory', 'remnants', 'social_posts'];
    var hasAny = tables.some(function (t) { return snap[t] !== undefined; });
    if (!hasAny) {
      return { status: 400, json: { error: 'Snapshot does not contain recognizable studio tables' } };
    }
    var now = nowIso();
    var restored = {};
    if (snap.settings && typeof snap.settings === 'object' && !Array.isArray(snap.settings)) {
      var prevKey = (db.settings && db.settings.gemini_api_key) || '';
      var count = 0;
      Object.keys(snap.settings).forEach(function (k) {
        var v = snap.settings[k];
        if (!k || v === undefined || v === null) return;
        if (k === 'gemini_api_key' && String(v).trim() === '' && prevKey) return;
        db.settings[k] = String(v);
        count++;
      });
      restored.settings = count;
    }
    if (Array.isArray(snap.products)) {
      db.products = snap.products.filter(function (r) { return r && typeof r === 'object'; }).map(function (r, idx) {
        return {
          id: r.id != null ? Number(r.id) : (idx + 1),
          name: String(r.name || r.title || 'Product'),
          slug: String(r.slug || ''),
          template_id: String(r.template_id || 'allah_muhammad_pair'),
          category: String(r.category || 'Frames'),
          size_label: String(r.size_label || r.size || '12"×12"'),
          w_mm: Number(r.w_mm || 305),
          h_mm: Number(r.h_mm || 305),
          price_inr: Number(r.price_inr || 1499),
          price_led_inr: Number(r.price_led_inr || 1999),
          price_myr: Number(r.price_myr || 149),
          price_led_myr: Number(r.price_led_myr || 199),
          image_url: String(r.image_url || r.image || '/images/allah-muhammad-pair.jpg'),
          badge: String(r.badge || ''),
          description: String(r.description || ''),
          active: r.active === 0 || r.active === false ? 0 : 1,
          sort_order: parseInt(r.sort_order || idx + 1, 10) || 0,
          created_at: String(r.created_at || now)
        };
      });
      restored.products = db.products.length;
    }
    if (Array.isArray(snap.orders)) {
      db.orders = snap.orders.filter(function (r) { return r && typeof r === 'object' && r.id; }).map(function (r) {
        var cadStr = typeof r.cad_params_json === 'string' ? r.cad_params_json : JSON.stringify(r.cad_params_json || {});
        return {
          id: String(r.id),
          customer_name: String(r.customer_name || r.customer || 'Customer'),
          phone: String(r.phone || ''),
          city: String(r.city || r.area || 'Chennai'),
          product_id: r.product_id != null ? r.product_id : null,
          product_name: String(r.product_name || r.product_title || 'Allah & Muhammad Pair'),
          template_id: String(r.template_id || 'allah_muhammad_pair'),
          w_mm: Number(r.w_mm || 305),
          h_mm: Number(r.h_mm || 305),
          qty: parseInt(r.qty || 1, 10) || 1,
          led_enabled: r.led_enabled === 0 || r.led_enabled === false ? 0 : 1,
          led_power: String(r.led_power || 'plug_in'),
          currency: String(r.currency || 'INR'),
          total_amount: Number(r.total_amount || 0),
          advance_paid: Number(r.advance_paid || 0),
          stage: String(r.stage || 'Inquiry'),
          notes: String(r.notes || ''),
          cad_params_json: cadStr,
          due_date: String(r.due_date || ''),
          created_at: String(r.created_at || now),
          updated_at: String(r.updated_at || now)
        };
      });
      restored.orders = db.orders.length;
    }
    if (Array.isArray(snap.inventory)) {
      db.inventory = snap.inventory.filter(function (r) { return r && typeof r === 'object'; }).map(function (r, idx) {
        return {
          id: r.id != null ? Number(r.id) : (idx + 1),
          name: String(r.name || 'Material'),
          sku: String(r.sku || ''),
          category: String(r.category || 'Material'),
          unit: String(r.unit || 'pcs'),
          qty: Number(r.qty || 0),
          reorder_level: Number(r.reorder_level || 2),
          unit_cost_inr: Number(r.unit_cost_inr || 0),
          unit_cost_myr: Number(r.unit_cost_myr || 0),
          supplier: String(r.supplier || ''),
          updated_at: String(r.updated_at || now)
        };
      });
      restored.inventory = db.inventory.length;
    }
    if (Array.isArray(snap.remnants)) {
      db.remnants = snap.remnants.filter(function (r) { return r && typeof r === 'object'; }).map(function (r, idx) {
        return {
          id: r.id != null ? Number(r.id) : (idx + 1),
          material: String(r.material || '18mm Green HDHMR'),
          w_mm: Number(r.w_mm || 500),
          h_mm: Number(r.h_mm || 300),
          thickness_mm: Number(r.thickness_mm || 18),
          source_order: String(r.source_order || ''),
          location: String(r.location || 'Rack A'),
          notes: String(r.notes || ''),
          created_at: String(r.created_at || now)
        };
      });
      restored.remnants = db.remnants.length;
    }
    if (Array.isArray(snap.social_posts)) {
      db.social_posts = snap.social_posts.filter(function (r) { return r && typeof r === 'object'; }).map(function (r, idx) {
        return {
          id: r.id != null ? Number(r.id) : (idx + 1),
          title: String(r.title || 'Post'),
          platform: String(r.platform || 'Instagram'),
          post_type: String(r.post_type || 'Reel'),
          hook: String(r.hook || ''),
          caption: String(r.caption || ''),
          hashtags: String(r.hashtags || ''),
          status: String(r.status || 'Ready'),
          scheduled_date: String(r.scheduled_date || ''),
          product_ref: String(r.product_ref || ''),
          created_at: String(r.created_at || now)
        };
      });
      restored.social_posts = db.social_posts.length;
    }
    saveDb(db);
    return { status: 200, json: { ok: true, restored: restored, restored_at: now } };
  }

  // =========================================================================
  // 5. Complete /api/* Route Dispatcher
  // =========================================================================
  function handleRequest(method, path, body, originUrl) {
    var m = String(method || 'GET').toUpperCase();
    var cleanPath = String(path || '').split('?')[0].replace(/\/+$/, '');
    var data = (body && typeof body === 'object') ? body : {};
    var db = loadDb();
    var now = nowIso();
    var match;

    // --- Health & Bootstrap ---
    if (m === 'GET' && cleanPath === '/api/health') {
      return {
        status: 200,
        json: {
          ok: true,
          mode: 'static',
          service: 'salma-studio',
          templates: Object.keys(TEMPLATE_DEFAULTS),
          layers: LAYER_ORDER
        }
      };
    }

    if (m === 'GET' && cleanPath === '/api/store/bootstrap') {
      return {
        status: 200,
        json: {
          settings: sanitizeSettings(getSettingsRaw(db)),
          products: sortedProducts(db, true)
        }
      };
    }

    if (m === 'GET' && cleanPath === '/api/bootstrap') {
      return {
        status: 200,
        json: {
          settings: sanitizeSettings(getSettingsRaw(db)),
          products: sortedProducts(db, false),
          orders: sortedOrders(db),
          inventory: (db.inventory || []).slice().sort(function (a, b) { return Number(a.id) - Number(b.id); }),
          remnants: sortedRemnants(db),
          social_posts: sortedSocial(db),
          order_stages: ORDER_STAGES.slice()
        }
      };
    }

    // --- Analytics & Radar ---
    if (m === 'GET' && cleanPath === '/api/analytics') {
      return { status: 200, json: computeAnalytics(db) };
    }
    if (m === 'GET' && cleanPath === '/api/radar') {
      return { status: 200, json: computeRadar(db) };
    }

    // --- Auth Status / Verify / Logout ---
    if (m === 'GET' && cleanPath === '/api/auth/status') {
      var pubAuth = sanitizeSettings(getSettingsRaw(db));
      return {
        status: 200,
        json: {
          authenticated: true,
          auth_required: false,
          studio_pin_len: pubAuth.studio_pin_len || 4,
          studio_pin_is_default: pubAuth.studio_pin_is_default !== false
        }
      };
    }
    if (m === 'POST' && cleanPath === '/api/auth/logout') {
      return { status: 200, json: { ok: true } };
    }
    if ((m === 'POST' || m === 'GET') && cleanPath === '/api/auth/verify') {
      var expectedPin = String((db.settings && db.settings.studio_pin) || '1234').trim();
      var givenPin = String(data.pin || '').trim();
      if (givenPin === expectedPin) {
        return { status: 200, json: { ok: true } };
      }
      return { status: 401, json: { ok: false, error: 'Wrong Studio PIN' } };
    }

    // --- Settings ---
    if (m === 'GET' && cleanPath === '/api/settings') {
      return { status: 200, json: sanitizeSettings(getSettingsRaw(db)) };
    }
    if (m === 'PUT' && cleanPath === '/api/settings') {
      var aliasMap = {
        whatsapp_number: 'whatsapp',
        instagram_handle: 'instagram',
        facebook_page: 'facebook',
        default_currency: 'currency',
        announcement_strip: 'announcement'
      };
      var clearGemini = Boolean(data.clear_gemini_api_key);
      if (clearGemini) db.settings.gemini_api_key = '';
      Object.keys(data).forEach(function (k) {
        var v = data[k];
        if (!k || v === undefined || v === null || k === 'gemini_configured' || k === 'clear_gemini_api_key' || k === 'studio_pin_is_default' || k === 'pin_is_custom' || k === 'studio_pin_len') return;
        if (k === 'gemini_api_key' && String(v).trim() === '' && !clearGemini) return;
        if (k === 'studio_pin' && String(v).trim() === '') return;
        var canon = aliasMap[k] || k;
        db.settings[canon] = String(v);
        if (canon !== k) db.settings[k] = String(v);
      });
      saveDb(db);
      return { status: 200, json: sanitizeSettings(getSettingsRaw(db)) };
    }

    // --- CSV & Backup Exports / Restore ---
    if (m === 'GET' && cleanPath === '/api/orders/export.csv') {
      return {
        status: 200,
        body: exportOrdersCsv(db),
        contentType: 'text/csv; charset=utf-8',
        filename: 'salma-orders.csv'
      };
    }
    if (m === 'GET' && cleanPath === '/api/catalog/meta.csv') {
      return {
        status: 200,
        body: exportMetaCatalogCsv(db, originUrl),
        contentType: 'text/csv; charset=utf-8',
        filename: 'salma-meta-catalog.csv'
      };
    }
    if (m === 'GET' && (cleanPath === '/api/backup/json' || cleanPath === '/api/backup/download')) {
      var snap = buildJsonSnapshot(db);
      var fname = cleanPath === '/api/backup/download'
        ? ('salma-studio-backup-' + stampCompact() + '.json')
        : ('salma-studio-snapshot-' + stampCompact() + '.json');
      return {
        status: 200,
        body: JSON.stringify(snap, null, 2),
        contentType: 'application/json; charset=utf-8',
        filename: fname
      };
    }
    if (m === 'POST' && cleanPath === '/api/backup/restore') {
      return restoreJsonSnapshot(db, data);
    }

    // --- AI Image Generator Hook ---
    if (m === 'POST' && cleanPath === '/api/ai/generate-image') {
      return {
        status: 200,
        json: {
          ok: false,
          needs_key: true,
          message: 'Add your Gemini API key in My Website → Safety & PIN to generate custom room scenes.'
        }
      };
    }

    // --- Products CRUD ---
    if (m === 'GET' && cleanPath === '/api/products') {
      return { status: 200, json: sortedProducts(db, false) };
    }
    if (m === 'POST' && cleanPath === '/api/products') {
      var pName = String(data.name || data.title || 'New Product').trim();
      var pInr = Number(data.price_inr || 1499);
      var pMyr = Number(data.price_myr || Math.round(pInr / 10));
      var newProd = {
        id: nextNumericId(db.products),
        name: pName,
        slug: String(data.slug || pName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')),
        template_id: String(data.template_id || 'allah_muhammad_pair'),
        category: String(data.category || 'Frames'),
        size_label: String(data.size_label || data.size || '12"×12"'),
        w_mm: Number(data.w_mm || 305),
        h_mm: Number(data.h_mm || 305),
        price_inr: pInr,
        price_led_inr: Number(data.price_led_inr || (pInr + 500)),
        price_myr: pMyr,
        price_led_myr: Number(data.price_led_myr || (pMyr + 50)),
        image_url: String(data.image_url || data.image || '/images/allah-muhammad-pair.jpg'),
        badge: String(data.badge || ''),
        description: String(data.description || ''),
        active: data.active === 0 || data.active === false ? 0 : 1,
        sort_order: parseInt(data.sort_order != null ? data.sort_order : 10, 10) || 10,
        created_at: now
      };
      db.products.push(newProd);
      saveDb(db);
      return { status: 201, json: hydrateProduct(newProd) };
    }
    match = cleanPath.match(/^\/api\/products\/([^/]+)$/);
    if (match) {
      var pid = parseInt(decodeURIComponent(match[1]), 10);
      var pIdx = db.products.findIndex(function (p) { return Number(p.id) === pid; });
      if (m === 'GET') {
        if (pIdx < 0) return { status: 404, json: { error: 'Product not found' } };
        return { status: 200, json: hydrateProduct(db.products[pIdx]) };
      }
      if (m === 'PUT') {
        if (pIdx < 0) return { status: 404, json: { error: 'Product not found' } };
        var mapped = Object.assign({}, data);
        if (mapped.title !== undefined && mapped.name === undefined) mapped.name = mapped.title;
        if (mapped.image !== undefined && mapped.image_url === undefined) mapped.image_url = mapped.image;
        if (mapped.size !== undefined && mapped.size_label === undefined) mapped.size_label = mapped.size;
        if (mapped.active !== undefined) mapped.active = mapped.active ? 1 : 0;
        var allowedP = ['name', 'slug', 'template_id', 'category', 'size_label', 'w_mm', 'h_mm', 'price_inr', 'price_led_inr', 'price_myr', 'price_led_myr', 'image_url', 'badge', 'description', 'active', 'sort_order'];
        allowedP.forEach(function (k) {
          if (mapped[k] !== undefined) db.products[pIdx][k] = mapped[k];
        });
        saveDb(db);
        return { status: 200, json: hydrateProduct(db.products[pIdx]) };
      }
      if (m === 'DELETE') {
        if (pIdx < 0) return { status: 404, json: { deleted: false } };
        db.products.splice(pIdx, 1);
        saveDb(db);
        return { status: 200, json: { deleted: true } };
      }
    }

    // --- Orders CRUD + Approve + Gates + Auto-Stock Deduction ---
    if (m === 'GET' && cleanPath === '/api/orders') {
      return { status: 200, json: sortedOrders(db) };
    }
    if (m === 'POST' && cleanPath === '/api/orders') {
      var oid = String(data.id || '').trim() || nextOrderId(db.orders);
      var stage = ORDER_STAGES.indexOf(String(data.stage || 'Inquiry')) >= 0 ? String(data.stage) : 'Inquiry';
      var custName = String(data.customer_name || data.customer || 'Walk-in Customer');
      var city = String(data.city || data.area || 'Chennai');
      var prodName = String(data.product_name || data.product_title || data.product || 'Allah & Muhammad Pair');
      var totAmt = Number(data.total_amount != null ? data.total_amount : (data.total_inr || data.price_inr || 0));
      var advPaid = typeof data.advance_paid === 'boolean'
        ? (data.advance_paid ? Math.round(totAmt * 0.5) : 0)
        : Number(data.advance_paid || 0);

      var cadDict = {};
      if (data.cad_params_json && typeof data.cad_params_json === 'object') {
        cadDict = Object.assign({}, data.cad_params_json);
      } else if (typeof data.cad_params_json === 'string' && data.cad_params_json.trim()) {
        try { cadDict = JSON.parse(data.cad_params_json); } catch (_) { cadDict = {}; }
      } else {
        cadDict = {
          template_id: String(data.template_id || 'allah_muhammad_pair'),
          w_mm: Number(data.w_mm || 305),
          h_mm: Number(data.h_mm || 305),
          qty: parseInt(data.qty || 1, 10) || 1,
          include_led: data.led_enabled === undefined ? true : Boolean(data.led_enabled),
          led_power: String(data.led_power || 'plug_in')
        };
      }
      var extraKeys = [
        'size', 'finish', 'power_mode', 'inscription', 'proof_approved',
        'carrier', 'tracking_id', 'pincode', 'balance_paid', 'utr_ref',
        'advance_verified', 'dispatch_override_reason', 'packing_qc',
        'flat_no', 'family_name', 'blessing'
      ];
      extraKeys.forEach(function (k) {
        if (data[k] !== undefined && data[k] !== null) cadDict[k] = data[k];
      });
      if (cadDict.proof_revision == null) cadDict.proof_revision = 1;
      if (cadDict.proof_locked == null) cadDict.proof_locked = false;
      cadDict.spec_hash = computeSpecHash({
        product_name: prodName,
        template_id: String(data.template_id || 'allah_muhammad_pair'),
        w_mm: Number(data.w_mm || 305),
        h_mm: Number(data.h_mm || 305),
        qty: parseInt(data.qty || 1, 10) || 1,
        led_enabled: data.led_enabled === undefined ? true : Boolean(data.led_enabled),
        led_power: String(data.led_power || 'plug_in'),
        finish: String(cadDict.finish || 'Burmese Teak'),
        inscription: String(cadDict.inscription !== undefined ? cadDict.inscription : (data.notes || ''))
      });

      var newOrder = {
        id: oid,
        customer_name: custName,
        phone: String(data.phone || ''),
        city: city,
        product_id: data.product_id != null ? data.product_id : null,
        product_name: prodName,
        template_id: String(data.template_id || 'allah_muhammad_pair'),
        w_mm: Number(data.w_mm || 305),
        h_mm: Number(data.h_mm || 305),
        qty: parseInt(data.qty || 1, 10) || 1,
        led_enabled: (data.led_enabled === 0 || data.led_enabled === false) ? 0 : 1,
        led_power: String(data.led_power || 'plug_in'),
        currency: String(data.currency || 'INR'),
        total_amount: totAmt,
        advance_paid: advPaid,
        stage: stage,
        notes: String(data.notes || data.inscription || ''),
        cad_params_json: JSON.stringify(cadDict),
        due_date: String(data.due_date || ''),
        created_at: now,
        updated_at: now
      };
      db.orders.push(newOrder);
      saveDb(db);
      return { status: 201, json: hydrateOrder(newOrder) };
    }

    match = cleanPath.match(/^\/api\/orders\/([^/]+)\/approve$/);
    if (m === 'POST' && match) {
      var appOid = decodeURIComponent(match[1]);
      var aIdx = db.orders.findIndex(function (o) { return String(o.id) === appOid; });
      if (aIdx < 0) return { status: 404, json: { error: 'Order not found' } };
      var rawOrd = db.orders[aIdx];
      var hyd = hydrateOrder(rawOrd);
      var aCad = {};
      try { aCad = JSON.parse(rawOrd.cad_params_json || '{}'); } catch (_) { aCad = {}; }
      aCad.proof_approved = true;
      aCad.proof_locked = true;
      aCad.proof_revision = parseInt(aCad.proof_revision || 1, 10) || 1;
      aCad.revision_reset = false;
      if (aCad.inscription === undefined) aCad.inscription = hyd.inscription || '';
      aCad.spec_hash = computeSpecHash(hyd);
      aCad.approved_at = now;
      var upiRef = String(data.upi_ref || data.utr_ref || '').trim();
      if (upiRef) { aCad.upi_ref = upiRef; aCad.utr_ref = upiRef; }
      if (data.advance_sent !== false || data.advance_paid || upiRef) {
        aCad.advance_claimed_at = now;
      }
      if (data.approval_note) aCad.approval_note = String(data.approval_note).trim();

      var totA = Number(rawOrd.total_amount || 0);
      var curAdv = Number(rawOrd.advance_paid || 0);
      var newAdv = curAdv;
      if (data.advance_paid !== undefined && data.advance_paid !== null && typeof data.advance_paid !== 'boolean') {
        newAdv = Math.max(curAdv, Number(data.advance_paid) || 0);
      } else if (data.advance_sent !== false) {
        newAdv = Math.max(curAdv, Math.round(totA * 0.5));
      }
      var curStage = String(rawOrd.stage || 'Inquiry');
      rawOrd.stage = (curStage === 'Inquiry' || curStage === 'Proof Sent') ? 'Advance Paid' : curStage;
      rawOrd.advance_paid = newAdv;
      rawOrd.cad_params_json = JSON.stringify(aCad);
      rawOrd.updated_at = now;
      saveDb(db);
      return { status: 200, json: hydrateOrder(rawOrd) };
    }

    match = cleanPath.match(/^\/api\/orders\/([^/]+)$/);
    if (match) {
      var targetOid = decodeURIComponent(match[1]);
      var oIdx = db.orders.findIndex(function (o) { return String(o.id) === targetOid; });
      if (m === 'GET') {
        if (oIdx < 0) return { status: 404, json: { error: 'Order not found' } };
        return { status: 200, json: hydrateOrder(db.orders[oIdx]) };
      }
      if (m === 'DELETE') {
        if (oIdx < 0) return { status: 404, json: { deleted: false } };
        db.orders.splice(oIdx, 1);
        saveDb(db);
        return { status: 200, json: { deleted: true } };
      }
      if (m === 'PUT') {
        if (oIdx < 0) return { status: 404, json: { error: 'Order not found' } };
        var existingRaw = db.orders[oIdx];
        var existing = hydrateOrder(existingRaw);
        var uMap = Object.assign({}, data);
        if (uMap.customer !== undefined && uMap.customer_name === undefined) uMap.customer_name = uMap.customer;
        if (uMap.area !== undefined && uMap.city === undefined) uMap.city = uMap.area;
        if (uMap.product_title !== undefined && uMap.product_name === undefined) uMap.product_name = uMap.product_title;
        if (uMap.total_inr !== undefined && uMap.total_amount === undefined) uMap.total_amount = uMap.total_inr;

        var effTotal = Number(uMap.total_amount != null ? uMap.total_amount : existingRaw.total_amount || 0);
        if (typeof uMap.advance_paid === 'boolean') {
          uMap.advance_paid = uMap.advance_paid ? Math.round(effTotal * 0.5) : 0;
        }
        var effAdv = Number(uMap.advance_paid != null ? uMap.advance_paid : existingRaw.advance_paid || 0);

        var uCad = {};
        try { uCad = JSON.parse(existingRaw.cad_params_json || '{}'); } catch (_) { uCad = {}; }
        if (uMap.cad_params_json && typeof uMap.cad_params_json === 'object') {
          Object.assign(uCad, uMap.cad_params_json);
        } else if (typeof uMap.cad_params_json === 'string' && uMap.cad_params_json.trim()) {
          try { Object.assign(uCad, JSON.parse(uMap.cad_params_json)); } catch (_) {}
        }

        if (uMap.balance_paid !== undefined && uMap.balance_paid !== null) {
          if (typeof uMap.balance_paid === 'boolean') {
            uCad.balance_paid = uMap.balance_paid ? Math.max(0, roundN(effTotal - effAdv, 2)) : 0;
          } else {
            uCad.balance_paid = Math.max(0, roundN(Number(uMap.balance_paid || 0), 2));
          }
        }
        var uExtra = [
          'size', 'finish', 'power_mode', 'inscription', 'proof_approved',
          'proof_locked', 'proof_revision', 'carrier', 'tracking_id', 'pincode',
          'utr_ref', 'upi_ref', 'advance_verified', 'dispatch_override_reason',
          'packing_qc', 'flat_no', 'family_name', 'blessing'
        ];
        uExtra.forEach(function (k) {
          if (uMap[k] !== undefined && uMap[k] !== null) uCad[k] = uMap[k];
        });

        var effBalPaid = Number(uCad.balance_paid || 0);
        var newStage = String(uMap.stage || existingRaw.stage || 'Inquiry');
        var prevStage = String(existingRaw.stage || 'Inquiry');

        // 1) Hard Dispatch Balance Gate (HTTP 409)
        if (newStage === 'Dispatched' && prevStage !== 'Dispatched') {
          var balanceDue = Math.max(0, roundN(effTotal - effAdv - effBalPaid, 2));
          if (balanceDue > 0) {
            var allowedOverride =
              Boolean(data.balance_paid) ||
              Boolean(String(data.dispatch_override_reason || '').trim()) ||
              Boolean(data.force_dispatch);
            if (!allowedOverride) {
              return {
                status: 409,
                json: {
                  error: 'Balance unpaid before dispatch',
                  requires_balance_gate: true,
                  balance_due: balanceDue
                }
              };
            }
          }
        }

        // 2) Immutable Proof Lock + spec_hash + Auto-Rev Bump
        var oldHash = String(uCad.spec_hash || computeSpecHash(existing));
        var candidateSpec = {
          product_name: uMap.product_name !== undefined ? uMap.product_name : existingRaw.product_name,
          template_id: uMap.template_id !== undefined ? uMap.template_id : existingRaw.template_id,
          w_mm: uMap.w_mm !== undefined ? uMap.w_mm : existingRaw.w_mm,
          h_mm: uMap.h_mm !== undefined ? uMap.h_mm : existingRaw.h_mm,
          qty: uMap.qty !== undefined ? uMap.qty : existingRaw.qty,
          led_enabled: uMap.led_enabled !== undefined ? uMap.led_enabled : existingRaw.led_enabled,
          led_power: uMap.led_power !== undefined ? uMap.led_power : existingRaw.led_power,
          finish: uCad.finish !== undefined ? uCad.finish : existing.finish,
          inscription: uCad.inscription !== undefined ? uCad.inscription : existing.inscription
        };
        var newHash = computeSpecHash(candidateSpec);
        var wasApprovedOrLocked = Boolean(existing.proof_approved || existing.proof_locked);
        if (wasApprovedOrLocked && newHash !== oldHash) {
          uCad.proof_revision = (parseInt(uCad.proof_revision || 1, 10) || 1) + 1;
          uCad.proof_approved = false;
          uCad.proof_locked = false;
          uCad.revision_reset = true;
          uCad.spec_hash = newHash;
        } else if (newHash !== uCad.spec_hash) {
          uCad.spec_hash = newHash;
        }

        // 3) Auto-Inventory Deduction on Cutting (strictly once)
        var stockDeductedNow = false;
        var deductionSummary = [];
        if (newStage === 'Cutting' && !uCad.stock_deducted) {
          var ded = deductInventoryForOrder(db, candidateSpec, now);
          uCad.stock_deducted = true;
          uCad.stock_deducted_at = now;
          uCad.actual_bom_cost_inr = ded.actualBomCostInr;
          uCad.stock_deduction_summary = ded.summary;
          deductionSummary = ded.summary;
          stockDeductedNow = true;
        }

        var allowedO = [
          'customer_name', 'phone', 'city', 'product_id', 'product_name',
          'template_id', 'w_mm', 'h_mm', 'qty', 'led_enabled', 'led_power',
          'currency', 'total_amount', 'advance_paid', 'stage', 'notes', 'due_date'
        ];
        allowedO.forEach(function (k) {
          if (uMap[k] === undefined) return;
          existingRaw[k] = k === 'led_enabled' ? (uMap[k] ? 1 : 0) : uMap[k];
        });
        existingRaw.cad_params_json = JSON.stringify(uCad);
        existingRaw.updated_at = now;
        saveDb(db);

        var updatedHyd = hydrateOrder(existingRaw);
        updatedHyd.stock_deducted_now = stockDeductedNow;
        if (stockDeductedNow) updatedHyd.stock_deduction_summary = deductionSummary;
        return { status: 200, json: updatedHyd };
      }
    }

    // --- Inventory CRUD ---
    if (m === 'GET' && cleanPath === '/api/inventory') {
      return { status: 200, json: (db.inventory || []).slice().sort(function (a, b) { return Number(a.id) - Number(b.id); }) };
    }
    if (m === 'POST' && cleanPath === '/api/inventory') {
      var newInv = {
        id: nextNumericId(db.inventory),
        name: String(data.name || 'Material'),
        sku: String(data.sku || ''),
        category: String(data.category || 'Material'),
        unit: String(data.unit || 'pcs'),
        qty: Number(data.qty || 0),
        reorder_level: Number(data.reorder_level || 2),
        unit_cost_inr: Number(data.unit_cost_inr || 0),
        unit_cost_myr: Number(data.unit_cost_myr || 0),
        supplier: String(data.supplier || ''),
        updated_at: now
      };
      db.inventory.push(newInv);
      saveDb(db);
      return { status: 201, json: newInv };
    }
    match = cleanPath.match(/^\/api\/inventory\/([^/]+)$/);
    if (match) {
      var iid = parseInt(decodeURIComponent(match[1]), 10);
      var iIdx = db.inventory.findIndex(function (r) { return Number(r.id) === iid; });
      if (m === 'PUT') {
        if (iIdx < 0) return { status: 404, json: { error: 'Inventory item not found' } };
        ['name', 'sku', 'category', 'unit', 'qty', 'reorder_level', 'unit_cost_inr', 'unit_cost_myr', 'supplier'].forEach(function (k) {
          if (data[k] !== undefined) db.inventory[iIdx][k] = data[k];
        });
        db.inventory[iIdx].updated_at = now;
        saveDb(db);
        return { status: 200, json: db.inventory[iIdx] };
      }
      if (m === 'DELETE') {
        if (iIdx < 0) return { status: 404, json: { deleted: false } };
        db.inventory.splice(iIdx, 1);
        saveDb(db);
        return { status: 200, json: { deleted: true } };
      }
    }

    // --- Remnants CRUD + Consume ---
    if (m === 'GET' && cleanPath === '/api/remnants') {
      return { status: 200, json: sortedRemnants(db) };
    }
    if (m === 'POST' && cleanPath === '/api/remnants') {
      var newRem = {
        id: nextNumericId(db.remnants),
        material: String(data.material || '18mm Green HDHMR'),
        w_mm: Number(data.w_mm || 500),
        h_mm: Number(data.h_mm || 300),
        thickness_mm: Number(data.thickness_mm || 18),
        source_order: String(data.source_order || ''),
        location: String(data.location || 'Rack A'),
        notes: String(data.notes || ''),
        created_at: now
      };
      db.remnants.push(newRem);
      saveDb(db);
      return { status: 201, json: newRem };
    }
    match = cleanPath.match(/^\/api\/remnants\/([^/]+)\/consume$/);
    if (m === 'POST' && match) {
      var crid = parseInt(decodeURIComponent(match[1]), 10);
      var cIdx = db.remnants.findIndex(function (r) { return Number(r.id) === crid; });
      if (cIdx < 0) return { status: 404, json: { error: 'Remnant not found' } };
      var consumed = db.remnants.splice(cIdx, 1)[0];
      saveDb(db);
      return { status: 200, json: { consumed: true, remnant: consumed } };
    }
    match = cleanPath.match(/^\/api\/remnants\/([^/]+)$/);
    if (m === 'DELETE' && match) {
      var drid = parseInt(decodeURIComponent(match[1]), 10);
      var dIdx = db.remnants.findIndex(function (r) { return Number(r.id) === drid; });
      if (dIdx < 0) return { status: 404, json: { deleted: false } };
      db.remnants.splice(dIdx, 1);
      saveDb(db);
      return { status: 200, json: { deleted: true } };
    }

    // --- Social Posts CRUD ---
    if (m === 'GET' && cleanPath === '/api/social') {
      return { status: 200, json: sortedSocial(db) };
    }
    if (m === 'POST' && cleanPath === '/api/social') {
      var newPost = {
        id: nextNumericId(db.social_posts),
        title: String(data.title || 'New Post'),
        platform: String(data.platform || 'Instagram'),
        post_type: String(data.post_type || 'Reel'),
        hook: String(data.hook || ''),
        caption: String(data.caption || ''),
        hashtags: String(data.hashtags || ''),
        status: String(data.status || 'Ready'),
        scheduled_date: String(data.scheduled_date || ''),
        product_ref: String(data.product_ref || ''),
        created_at: now
      };
      db.social_posts.push(newPost);
      saveDb(db);
      return { status: 201, json: hydrateSocial(newPost, db.social_posts.length - 1) };
    }
    match = cleanPath.match(/^\/api\/social\/([^/]+)$/);
    if (match) {
      var sid = parseInt(decodeURIComponent(match[1]), 10);
      var sIdx = db.social_posts.findIndex(function (r) { return Number(r.id) === sid; });
      if (m === 'PUT') {
        if (sIdx < 0) return { status: 404, json: { error: 'Social post not found' } };
        ['title', 'platform', 'post_type', 'hook', 'caption', 'hashtags', 'status', 'scheduled_date', 'product_ref'].forEach(function (k) {
          if (data[k] !== undefined) db.social_posts[sIdx][k] = data[k];
        });
        saveDb(db);
        return { status: 200, json: hydrateSocial(db.social_posts[sIdx], sIdx) };
      }
      if (m === 'DELETE') {
        if (sIdx < 0) return { status: 404, json: { deleted: false } };
        db.social_posts.splice(sIdx, 1);
        saveDb(db);
        return { status: 200, json: { deleted: true } };
      }
    }

    // --- Parametric CAD Engine Endpoints ---
    if (m === 'POST' && cleanPath === '/api/cad/preview') {
      var design = buildDesign(data);
      var mockParams = Object.assign({}, design.params);
      if (data.led !== undefined) mockParams.led = data.led;
      var svgMockup = exportMockupSvg(design.geometry, mockParams);
      var toolpath = buildToolpathSimulation(design.geometry);
      var pr = design.params;
      var remnantMatch = matchRemnants(pr.w_mm, pr.h_mm, pr.qty, pr.template_id, sortedRemnants(db));
      var shipping = computeShippingBox(pr.w_mm, pr.h_mm, pr.qty, pr.template_id, String(data.city || 'Chennai'), String(data.pincode || ''));
      return {
        status: 200,
        json: {
          params: design.params,
          geometry: design.geometry,
          dfm: design.dfm,
          nesting: design.nesting,
          bom: design.bom,
          svg_preview: design.svg_preview,
          svg_machine: design.svg_preview,
          svg_mockup: svgMockup,
          toolpath: toolpath,
          remnant_match: remnantMatch,
          shipping: shipping
        }
      };
    }

    if (m === 'POST' && cleanPath === '/api/cad/nest-batch') {
      var sheetSz = String(data.sheet_size || data.bed || '1325');
      var kerfMm = Number(data.kerf_mm || 10);
      var batchOrders;
      if (Array.isArray(data.orders)) {
        batchOrders = data.orders;
      } else {
        var allOrd = sortedOrders(db);
        if (Array.isArray(data.order_ids) && data.order_ids.length) {
          var idSet = {};
          data.order_ids.forEach(function (x) { idSet[String(x)] = true; });
          batchOrders = allOrd.filter(function (o) { return Boolean(idSet[String(o.id)]); });
        } else if (Array.isArray(data.stages) && data.stages.length) {
          var stSet = {};
          data.stages.forEach(function (s) { stSet[String(s)] = true; });
          batchOrders = allOrd.filter(function (o) { return Boolean(stSet[String(o.stage)]); });
        } else {
          batchOrders = allOrd.filter(function (o) { return o.stage === 'Advance Paid'; });
        }
      }
      return { status: 200, json: nestMultipleOrders(batchOrders, sheetSz, kerfMm) };
    }

    if (m === 'POST' && cleanPath === '/api/cad/export/dxf') {
      var dDes = buildDesign(data);
      var incLayers = Array.isArray(data.include_layers) ? data.include_layers : null;
      return {
        status: 200,
        body: exportDxf(dDes.geometry, incLayers),
        contentType: 'application/dxf',
        filename: dDes.params.order_id + '_' + dDes.params.template_id + '.dxf'
      };
    }

    if (m === 'POST' && cleanPath === '/api/cad/export/svg') {
      var sDes = buildDesign(data);
      return {
        status: 200,
        body: sDes.svg_preview,
        contentType: 'image/svg+xml; charset=utf-8',
        filename: sDes.params.order_id + '_' + sDes.params.template_id + '.svg'
      };
    }

    if (m === 'POST' && cleanPath === '/api/cad/export/gcode') {
      var gDes = buildDesign(data);
      return {
        status: 200,
        body: exportGcode(gDes.geometry, gDes.params),
        contentType: 'text/plain; charset=utf-8',
        filename: gDes.params.order_id + '_' + gDes.params.template_id + '.nc'
      };
    }

    if (m === 'POST' && cleanPath === '/api/cad/export/pack') {
      var pack = buildCutPackZip(data);
      return {
        status: 200,
        body: pack.bytes,
        contentType: 'application/zip',
        filename: pack.filename
      };
    }

    return { status: 404, json: { error: 'Unknown endpoint: ' + path } };
  }

  // =========================================================================
  // 6. Browser window.fetch Interceptor & Native <a href="/api/..."> Downloads
  // =========================================================================
  function buildBrowserResponse(result) {
    var headers = { 'Cache-Control': 'no-store' };
    if (result.filename) {
      headers['Content-Disposition'] = 'attachment; filename="' + result.filename + '"';
    }
    if (result.json !== undefined) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
      return new Response(JSON.stringify(result.json), { status: result.status || 200, headers: headers });
    }
    headers['Content-Type'] = result.contentType || 'application/octet-stream';
    return new Response(result.body, { status: result.status || 200, headers: headers });
  }

  if (IS_BROWSER && STATIC_MODE) {
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var urlStr = '';
      if (typeof input === 'string') urlStr = input;
      else if (input && typeof input.url === 'string') urlStr = input.url;
      else urlStr = String(input || '');

      var pathname = '';
      var origin = window.location.origin && window.location.origin !== 'null'
        ? window.location.origin
        : 'https://salmadesigns.whynt.co';

      if (urlStr.indexOf('/api/') === 0) {
        pathname = urlStr;
      } else {
        try {
          var parsedUrl = new URL(urlStr, origin);
          if (parsedUrl.pathname.indexOf('/api/') === 0 && parsedUrl.origin === origin) {
            pathname = parsedUrl.pathname + parsedUrl.search;
          }
        } catch (_) {
          // Leave pathname empty to pass through
        }
      }

      if (!pathname) {
        return origFetch(input, init);
      }

      var method = ((init && init.method) || (input && typeof input === 'object' && input.method) || 'GET').toUpperCase();

      var parseBodyPromise;
      if (init && init.body != null) {
        if (typeof init.body === 'string') {
          parseBodyPromise = Promise.resolve(init.body);
        } else {
          parseBodyPromise = Promise.resolve(String(init.body));
        }
      } else if (typeof Request !== 'undefined' && input instanceof Request && method !== 'GET' && method !== 'HEAD') {
        parseBodyPromise = input.clone().text().catch(function () { return ''; });
      } else {
        parseBodyPromise = Promise.resolve('');
      }

      return parseBodyPromise.then(function (rawBody) {
        var jsonBody = {};
        if (rawBody && rawBody.trim()) {
          try {
            jsonBody = JSON.parse(rawBody);
          } catch (_) {
            return buildBrowserResponse({ status: 400, json: { error: 'Invalid JSON request body' } });
          }
        }
        try {
          var result = handleRequest(method, pathname, jsonBody, origin);
          return buildBrowserResponse(result);
        } catch (err) {
          return buildBrowserResponse({ status: 500, json: { error: err && err.message ? err.message : 'Static API error' } });
        }
      });
    };

    // Intercept native clicks on <a href="/api/..."> so downloads work cleanly on GitHub Pages
    if (typeof document !== 'undefined') {
      document.addEventListener('click', function (ev) {
        var target = ev.target;
        var link = target && target.closest ? target.closest('a[href]') : null;
        if (!link) return;
        var rawHref = link.getAttribute('href') || '';
        if (rawHref.indexOf('/api/') !== 0) return;

        ev.preventDefault();
        ev.stopPropagation();

        window.fetch(rawHref).then(function (res) {
          if (!res.ok) return;
          var disp = res.headers.get('Content-Disposition') || '';
          var m = disp.match(/filename="?([^"]+)"?/i);
          var fallbackName = link.getAttribute('download') || rawHref.split('/').pop() || 'salma-download';
          var fname = (m && m[1]) ? m[1] : fallbackName;
          return res.blob().then(function (blob) {
            var blobUrl = URL.createObjectURL(blob);
            var a = document.createElement('a');
            a.href = blobUrl;
            a.download = fname;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(function () { URL.revokeObjectURL(blobUrl); }, 1500);
          });
        }).catch(function () {
          // Swallow download errors cleanly
        });
      }, true);
    }
  }

  // Expose internal API for diagnostics & automated testing
  root.__SALMA_STATIC_API__ = {
    isStaticMode: STATIC_MODE,
    detectStaticMode: detectStaticMode,
    handleRequest: handleRequest,
    buildDesign: buildDesign,
    exportDxf: exportDxf,
    exportSvg: exportSvg,
    exportMockupSvg: exportMockupSvg,
    exportGcode: exportGcode,
    buildCutPackZip: buildCutPackZip,
    nestMultipleOrders: nestMultipleOrders,
    matchRemnants: matchRemnants,
    computeShippingBox: computeShippingBox,
    resetDb: resetDb
  };
})(typeof window !== 'undefined' ? window : globalThis);
