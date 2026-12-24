(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const TEPI = '#4a2416';

  const ART_KEYS = [
    'tempe', 'rice', 'chicken', 'fish', 'tomato', 'egg', 'carrot', 'corn',
    'tofu', 'spinach', 'broccoli', 'potato', 'milk', 'banana', 'apple', 'strawberry',
    's_santan', 's_serai', 's_telurr', 's_lontong', 's_lengkuas', 's_putih',
    's_cabai', 's_bawang', 's_kunyit', 's_selada', 's_nanas', 's_kangkung',
    's_kacang', 's_kelapa', 's_seledri', 's_kacangpanjang', 's_kemangi',
    's_salam', 's_adonan', 's_labu', 's_pepaya', 's_kol', 's_jeruk',
    's_pandan', 's_bengkuang', 's_rawit', 's_nasimerah', 's_bumburujak',
    's_buncis', 's_asam', 's_jahe', 's_gula', 's_mangga', 's_timun', 's_saus',
    'sutil', 'kunyitmangkuk',
  ];

  const DISH_KEYS = [
    'tempoyak', 'betutu', 'choipan', 'soka', 'woku', 'bulayak', 'sagusep',
    'rendang', 'gulai', 'juhu', 'cincane', 'binte', 'gethuk', 'pepes',
    'lilit', 'gado', 'urap', 'asem', 'bening', 'soto', 'papeda', 'kolak',
    'rawon', 'piring', 'sagupotong', 'bubur', 'rujak', 'tumpeng', 'pindang',
    'palubasa', 'bau', 'pala',
  ];

  const PAKAI = {
    tempe: 'tempe',
    nasi: 'rice',
    ayam: 'chicken',
    ayamg: 'chicken',
    ikan: 'fish',
    tomat: 'tomato',
    telurr: 's_telurr',
    wortel: 'carrot',
    jagung: 'corn',
    tahu: 'tofu',
    bayam: 'spinach',
    brokoli: 'broccoli',
    kentang: 'potato',
    susu: 'milk',
    pisang: 'banana',
    apel: 'apple',
    stroberi: 'strawberry',
  };
  for (const k of [
    'adonan', 'asam', 'bawang', 'bengkuang', 'bumburujak', 'buncis', 'cabai',
    'gula', 'jahe', 'jeruk', 'kacang', 'kacangpanjang', 'kangkung', 'kelapa',
    'kemangi', 'kol', 'kunyit', 'labu', 'lengkuas', 'lontong', 'mangga', 'nanas',
    'nasimerah', 'pandan', 'pepaya', 'putih', 'rawit', 'salam', 'santan', 'saus',
    'selada', 'seledri', 'serai', 'telurr', 'timun',
  ]) {
    PAKAI[k] = 's_' + k;
  }

  const WARNA_KUAH = {
    kuah: '#efb320',
    kuahasem: '#d08f3a',
    kuahbening: '#efd58c',
    kuahrawon: '#3b2a20',
    kuahkolak: '#c98d55',
  };

  function kuahDari(recipe) {
    if (!recipe || !Array.isArray(recipe.plat)) return undefined;
    const found = recipe.plat.find((p) => WARNA_KUAH[p[0]]);
    return found ? found[0] : undefined;
  }

  function padat(recipe) {
    if (!recipe || !Array.isArray(recipe.plat)) return [];
    return recipe.plat.filter((p) => !WARNA_KUAH[p[0]]);
  }

  // Active drawing context reference for Dapur Nusantara primitives
  let ctx = null;

  function el(x, y, rx, ry, c, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fillStyle = c;
    ctx.fill();
  }

  function box(x, y, w, h, r, c) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.fillStyle = c;
    ctx.fill();
  }

  function garis(p, c, w) {
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function acak(n) {
    const a = [];
    let s = n * 97 + 13;
    for (let i = 0; i < 120; i++) {
      s = (s * 16807) % 2147483647;
      a.push(s / 2147483647);
    }
    return a;
  }

  function nada(c, f) {
    return (
      '#' +
      [1, 3, 5]
        .map((i) => {
          const v = parseInt(c.slice(i, i + 2), 16);
          return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))
            .toString(16)
            .padStart(2, '0');
        })
        .join('')
    );
  }

  function bentuk(jalur, c, w = 2.6, tepi = TEPI) {
    ctx.beginPath();
    jalur();
    const g = ctx.createLinearGradient(-20, -30, 20, 32);
    g.addColorStop(0, nada(c, 0.3));
    g.addColorStop(0.5, c);
    g.addColorStop(1, nada(c, -0.24));
    ctx.fillStyle = g;
    ctx.fill();
    if (w) {
      ctx.strokeStyle = tepi;
      ctx.lineWidth = w;
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  const bulat = (x, y, rx, ry, c, rot = 0, w = 2.6) =>
    bentuk(() => ctx.ellipse(x, y, rx, ry, rot, 0, TAU), c, w);
  const kotak = (x, y, w, h, r, c, l = 2.6) =>
    bentuk(() => {
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    }, c, l);
  const kilap = (x, y, rx, ry, rot = -0.6) => el(x, y, rx, ry, '#ffffff8c', rot);
  const lengkung = (a, c, w) => {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.quadraticCurveTo(a[2], a[3], a[4], a[5]);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
  };
  const tabung = (a, c, w) => {
    lengkung(a, TEPI, w + 4);
    lengkung(a, c, w);
    lengkung(
      [a[0], a[1] - w * 0.18, a[2], a[3] - w * 0.22, a[4], a[5] - w * 0.18],
      '#ffffff55',
      w * 0.25,
    );
  };

  function butir(n, rx, ry, c, br, bb, seed = 1, w = 1) {
    const r = acak(seed);
    for (let i = 0; i < n; i++) {
      const a = r[i % 120] * TAU + i;
      const d = Math.sqrt(r[(i * 7 + 3) % 120]);
      const x = Math.cos(a) * rx * d;
      const y = Math.sin(a) * ry * d;
      el(x, y, br, bb, c[i % c.length], a * 3);
      if (w) {
        ctx.strokeStyle = TEPI + '99';
        ctx.lineWidth = w;
        ctx.stroke();
      }
    }
  }

  function daun(x, y, l, w, c, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    bentuk(
      () => {
        ctx.moveTo(-l, 0);
        ctx.quadraticCurveTo(-l * 0.2, -w * 1.7, l, 0);
        ctx.quadraticCurveTo(-l * 0.2, w * 1.7, -l, 0);
      },
      c,
      2.2,
      '#173f1c',
    );
    garis([-l * 0.85, 0, l * 0.75, 0], '#cfe8a0', 1.6);
    for (let i = -1; i < 2; i++) {
      garis([i * l * 0.35, 0, i * l * 0.35 + l * 0.22, -w * 0.6], '#cfe8a099', 1.2);
      garis([i * l * 0.35, 0, i * l * 0.35 + l * 0.22, w * 0.6], '#cfe8a099', 1.2);
    }
    ctx.restore();
  }

  const geser = (x, y, s, a, f) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(s, s);
    f();
    ctx.restore();
  };

  function cabai(c) {
    bentuk(() => {
      ctx.moveTo(-34, -20);
      ctx.bezierCurveTo(-4, -32, 8, 8, 46, 30);
      ctx.bezierCurveTo(18, 34, -10, 10, -36, 0);
      ctx.quadraticCurveTo(-42, -12, -34, -20);
    }, c);
    lengkung([-26, -13, -4, -18, 14, 9], '#ffffff8c', 4);
    bentuk(() => ctx.ellipse(-36, -10, 7, 13, -0.5, 0, TAU), '#3f8a32');
    tabung([-39, -13, -52, -18, -48, -33], '#3f8a32', 5);
  }

  function umbi(c) {
    bentuk(() => {
      ctx.moveTo(3, -40);
      ctx.bezierCurveTo(3, -22, 36, -16, 34, 10);
      ctx.bezierCurveTo(32, 40, -32, 40, -34, 10);
      ctx.bezierCurveTo(-36, -16, 0, -20, 3, -40);
    }, c);
    [-18, 0, 18].forEach((x) => lengkung([2, -22, x * 1.6, 2, x * 0.5, 31], nada(c, -0.3), 2));
    kilap(-18, 0, 6, 11, 0.5);
    [-6, 0, 6].forEach((x) => garis([x, 32, x * 1.5, 42], TEPI, 1.5));
  }

  function rimpang(c) {
    bulat(20, -10, 11, 20, c, 0.7);
    bulat(-20, -12, 11, 19, c, -0.5);
    bulat(0, 9, 39, 18, c, -0.12);
    [-16, 2, 19].forEach((x) => lengkung([x, -6, x + 7, 8, x, 25], nada(c, -0.3), 2));
    kilap(-18, 2, 9, 4, -0.2);
  }

  function iris(x, y, r, luar, dalam, biji) {
    bulat(x, y, r, r, luar);
    el(x, y, r * 0.78, r * 0.78, dalam);
    for (let i = 0; i < 6; i++) {
      el(
        x + Math.cos(i * 1.05) * r * 0.4,
        y + Math.sin(i * 1.05) * r * 0.4,
        r * 0.07,
        r * 0.11,
        biji,
        i * 1.05 + 1.57,
      );
    }
    kilap(x - r * 0.35, y - r * 0.38, r * 0.22, r * 0.1);
  }

  function mangkok(isi, f) {
    bentuk(() => {
      ctx.moveTo(-44, -4);
      ctx.bezierCurveTo(-38, 44, 38, 44, 44, -4);
    }, '#c9794a');
    bulat(0, -4, 44, 23, '#dd9565');
    bulat(0, -4, 37, 17, isi);
    if (f) f();
    kilap(-18, -9, 9, 4, -0.2);
  }

  function sayurPotong(n, seed, f) {
    const r = acak(seed);
    for (let i = 0; i < n; i++) {
      geser(r[i] * 56 - 28, r[i + n] * 36 - 18, 1, r[i + 2 * n] * 3.1, () => f(i));
    }
  }

  function paha(c, gosong) {
    geser(0, 0, 1, 0, () => {
      tabung([-8, 10, -22, 22, -33, 31], '#f3e4c8', 9);
      bulat(-38, 29, 7, 7, '#f3e4c8');
      bulat(-30, 38, 7, 7, '#f3e4c8');
      bentuk(() => {
        ctx.moveTo(-14, 4);
        ctx.bezierCurveTo(-18, -36, 34, -48, 40, -18);
        ctx.bezierCurveTo(46, 10, 12, 30, -14, 4);
      }, c);
      kilap(6, -26, 12, 6, -0.5);
      if (gosong) {
        [[-4, -12, 14, 8], [6, -27, 30, -7], [16, -34, 36, -20]].forEach(([a, b, d, e]) =>
          garis([a, b, d, e], '#4a1e08', 5),
        );
      }
    });
  }

  function seekorIkan(c) {
    bentuk(() => {
      ctx.moveTo(25, 0);
      ctx.lineTo(48, -22);
      ctx.quadraticCurveTo(40, 0, 48, 22);
      ctx.closePath();
    }, nada(c, -0.12));
    bentuk(() => {
      ctx.moveTo(-44, 2);
      ctx.bezierCurveTo(-24, -32, 16, -24, 32, 0);
      ctx.bezierCurveTo(16, 24, -24, 30, -44, 2);
    }, c);
    lengkung([-22, -14, -13, 2, -22, 17], TEPI, 2);
    for (let x = -8; x < 20; x += 11) {
      for (let y = -7; y < 12; y += 9) {
        lengkung([x, y - 4, x + 7, y, x, y + 4], nada(c, -0.3), 1.6);
      }
    }
    el(-31, -4, 6, 6, '#fff');
    el(-31, -4, 3.4, 3.4, '#1b1b1b');
    kilap(-6, -13, 14, 3, 0.1);
  }

  const potong = (c, n = 5) => () =>
    [[-20, -12], [15, -14], [-6, 10], [24, 13], [-27, 18]].slice(0, n).forEach(([x, y], i) =>
      geser(x, y, 1, i * 0.4, () => {
        kotak(-15, -12, 30, 25, 7, c);
        lengkung([-9, -3, 0, 1, 9, -4], nada(c, 0.35), 2);
      }),
    );

  const serak = (f, t = [[-26, -16], [6, -24], [28, -4], [-14, 8], [14, 18], [-32, 20]]) => () =>
    t.forEach(([x, y], i) => geser(x, y, 1, i * 1.3, () => f(i)));

  const kubus = (c, t) =>
    bentuk(() => {
      ctx.moveTo(-13, -7);
      ctx.lineTo(1, -15);
      ctx.lineTo(14, -6);
      ctx.lineTo(12, 10);
      ctx.lineTo(-2, 15);
      ctx.lineTo(-14, 7);
      ctx.closePath();
    }, c, 2, t);

  const BAHAN = {
    nasi: ['Nasi putih', () => { bentuk(() => { ctx.moveTo(-42, 22); ctx.bezierCurveTo(-42, -38, 42, -38, 42, 22); ctx.quadraticCurveTo(0, 42, -42, 22); }, '#f7f2e4'); butir(60, 34, 22, ['#ffffff', '#f1ead6'], 5, 2.6, 3, 0.6); }],
    nasimerah: ['Nasi merah', () => { bentuk(() => { ctx.moveTo(-42, 22); ctx.bezierCurveTo(-42, -38, 42, -38, 42, 22); ctx.quadraticCurveTo(0, 42, -42, 22); }, '#b9684a'); butir(60, 34, 22, ['#c98266', '#9c4c35', '#d9a08a'], 5, 2.6, 5, 0.6); }],
    tumpeng: ['Nasi kuning', () => { bentuk(() => { ctx.moveTo(-42, 32); ctx.lineTo(-4, -40); ctx.quadraticCurveTo(0, -45, 4, -40); ctx.lineTo(42, 32); ctx.quadraticCurveTo(0, 48, -42, 32); }, '#ffcf24'); const r = acak(9); for (let i = 0; i < 60; i++) { const y = -28 + r[i] * 60; const w = (y + 40) * 0.45; el((r[i + 60] - 0.5) * 2 * w, y, 3, 1.6, i % 2 ? '#ffe680' : '#e9ac00', r[i] * 3); } bentuk(() => { ctx.moveTo(-13, -25); ctx.lineTo(0, -52); ctx.lineTo(13, -25); ctx.quadraticCurveTo(0, -17, -13, -25); }, '#2f7d32'); garis([0, -49, 0, -23], '#cfe8a0', 1.5); }],
    bawang: ['Bawang merah', () => umbi('#b23a6e')],
    putih: ['Bawang putih', () => umbi('#f2e8d5')],
    cabai: ['Cabai merah', () => cabai('#dc2a1c')],
    rawit: ['Cabai rawit', () => { geser(-6, -10, 0.72, -0.25, () => cabai('#ef6a1a')); geser(8, 16, 0.72, 0.1, () => cabai('#57a132')); }],
    tomat: ['Tomat', () => { bulat(0, 5, 36, 32, '#e8412f'); lengkung([-8, -24, -22, 4, -8, 34], '#b5271b', 2); kilap(-18, -7, 9, 6); [0, 1.25, 2.5, 3.75, 5].forEach((a) => daun(Math.cos(a) * 11, -24 + Math.sin(a) * 6, 13, 4, '#3f8a32', a)); tabung([0, -24, 0, -33, 6, -37], '#3f8a32', 4); }],
    timun: ['Timun', () => { iris(-19, -11, 23, '#3f8f3a', '#dff0bb', '#a9c96a'); iris(19, -4, 23, '#3f8f3a', '#dff0bb', '#a9c96a'); iris(0, 18, 23, '#3f8f3a', '#dff0bb', '#a9c96a'); }],
    wortel: ['Wortel', () => { [-0.3, 0.3, 0].forEach((a) => daun(-30 + a * 20, -28, 17, 5, '#3f9a38', -2.4 + a)); bentuk(() => { ctx.moveTo(-28, -12); ctx.quadraticCurveTo(-16, -34, 4, -16); ctx.lineTo(40, 30); ctx.quadraticCurveTo(44, 40, 32, 36); ctx.lineTo(-20, 8); ctx.quadraticCurveTo(-34, 2, -28, -12); }, '#f4831f'); [[-12, -12], [2, 6], [18, 10]].forEach(([x, y]) => lengkung([x, y, x - 4, y + 6, x - 10, y + 6], '#b85a0a', 2)); lengkung([-18, -17, -2, -18, 14, 2], '#ffffff77', 3); }],
    kol: ['Kol', () => { bulat(0, 2, 39, 35, '#9cc96a'); bulat(-11, 7, 25, 28, '#c4e394', 0.5); bulat(12, 9, 22, 26, '#d3ec9f', -0.5); bulat(1, 0, 19, 23, '#e9f6c6'); [-9, 0, 9].forEach((x) => lengkung([0, 22, x, 4, x * 1.4, -17], '#9cc06a', 2)); }],
    kangkung: ['Kangkung', () => { [[-14, -0.5], [0, 0], [14, 0.5]].forEach(([x]) => tabung([x * 0.3, 42, x * 0.4, 10, x * 2, -12], '#8cc056', 5)); [[-28, -10, -2.4], [28, -12, -0.7], [-10, -28, -1.9], [13, -27, -1.2], [-18, 13, 2.8], [20, 10, 0.4]].forEach(([x, y, a]) => daun(x, y, 20, 8, '#2f8a35', a)); }],
    bayam: ['Bayam', () => { [-12, 0, 12].forEach((x) => tabung([x * 0.3, 42, x * 0.5, 18, x, 2], '#b9d98a', 5)); daun(-19, -3, 27, 17, '#2e8234', -2.3); daun(20, -4, 27, 17, '#3b9440', -0.85); daun(0, -16, 29, 19, '#46a548', -1.57); }],
    kacangpanjang: ['Kacang panjang', () => { [-18, -4, 10, 24].forEach((y, i) => tabung([-40, y - 6, 0, y + 22 - i * 3, 40, y - 10], '#4f9c2e', 7)); }],
    buncis: ['Buncis', () => { [[-22, -0.2], [0, 0.05], [22, 0.3]].forEach(([y, a]) => geser(0, y, 1, a, () => { tabung([-33, 6, 0, -16, 34, 2], '#5aa836', 11); [-14, 0, 14].forEach((x) => el(x, -5 + (x * x) / 80, 4, 3, '#ffffff44')); })); }],
    tauge: ['Tauge', () => { const r = acak(3); for (let i = 0; i < 11; i++) { const x = r[i] * 56 - 28; const y = r[i + 11] * 44 - 22; const d = r[i + 22] * 30 - 15; tabung([x - 14, y + d * 0.5, x, y - d, x + 14, y], '#f7f3df', 4); bulat(x + 15, y, 5, 4, '#ecd451', 0, 1.4); } }],
    labu: ['Labu siam', () => { bentuk(() => { ctx.moveTo(0, -34); ctx.bezierCurveTo(22, -34, 18, -10, 34, 8); ctx.bezierCurveTo(44, 42, -44, 42, -34, 8); ctx.bezierCurveTo(-18, -10, -22, -34, 0, -34); }, '#b5d86c'); [-16, 0, 16].forEach((x) => lengkung([x * 0.3, -25, x * 1.3, 4, x * 0.7, 32], '#7fa53d', 2)); tabung([0, -34, 0, -42, 8, -44], '#6b8f34', 4); kilap(-17, 8, 7, 12, 0.4); }],
    jagung: ['Jagung', () => { geser(0, 0, 1, 0.55, () => { daun(-18, 14, 32, 11, '#7bb24a', 1.9); bulat(0, -4, 18, 39, '#f6c62c'); for (let y = -32; y < 30; y += 9) for (let x = -12; x <= 12; x += 8) if (Math.abs(x) < 16 * Math.sqrt(1 - ((y + 4) / 39) ** 2)) bulat(x, y, 4, 4.3, '#ffdc4a', 0, 1); daun(17, 13, 34, 11, '#8cc256', 1.2); }); }],
    kemangi: ['Daun kemangi', () => { tabung([0, 40, -4, 10, 2, -22], '#6c9d3d', 4); [[-17, 14, 2.8], [18, 8, 0.3], [-18, -10, -2.6], [18, -16, -0.5], [2, -31, -1.55]].forEach(([x, y, a]) => daun(x, y, 18, 10, '#3c9a3e', a)); }],
    seledri: ['Daun seledri', () => { [-10, 4, 16].forEach((x) => tabung([x * 0.2, 42, x * 0.4, 16, x, -6], '#a5cf78', 5)); [[-24, -10], [0, -26], [24, -8], [-6, -4], [16, -24]].forEach(([x, y], i) => [-2.5, -1.57, -0.6].forEach((a) => daun(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 10, 6, i % 2 ? '#3b8f35' : '#58a843', a))); }],
    salam: ['Daun jeruk', () => { daun(-14, -8, 30, 17, '#2f7d32', -2.2); daun(16, 6, 32, 17, '#43973a', 0.75); }],
    pandan: ['Daun pandan', () => { [-0.45, 0.45, 0].forEach((a) => daun(Math.sin(a) * 24, 0, 44, 7, '#238f48', a - 1.57)); }],
    serai: ['Serai', () => { [-13, 2, 17].forEach((x, i) => { tabung([x - 10, 40, x - 4, 4, x + 14, -42], i % 2 ? '#b7d27a' : '#9dbd5a', 9); lengkung([x - 10, 40, x - 8, 28, x - 5, 16], '#f4f2d4', 8); }); }],
    kunyit: ['Kunyit', () => rimpang('#e9940c')],
    jahe: ['Jahe', () => rimpang('#d9b36c')],
    lengkuas: ['Lengkuas', () => rimpang('#e9c6b0')],
    asam: ['Asam jawa', () => { [[-6, -14, -0.3], [6, 16, 0.25]].forEach(([x, y, a]) => geser(x, y, 1, a, () => { [-20, 0, 20].forEach((u, i) => bulat(u, i === 1 ? -3 : 2, 15, 12, '#8a5230')); kilap(-20, -3, 6, 3); })); }],
    kacang: ['Kacang tanah', () => { [[-18, -13, 0.5], [18, -14, -0.6], [-8, 15, 1.4], [23, 15, 0.2]].forEach(([x, y, a]) => geser(x, y, 1, a, () => { bulat(-6, 0, 11, 10, '#d3a566'); bulat(9, 0, 12, 11, '#d3a566'); [-8, 0, 8, 13].forEach((u) => el(u, 1, 1.3, 1.3, '#8a5a28')); kilap(-9, -4, 4, 2); })); }],
    gula: ['Gula merah', () => { bentuk(() => { ctx.moveTo(-32, -12); ctx.lineTo(-26, 24); ctx.quadraticCurveTo(0, 40, 26, 24); ctx.lineTo(32, -12); }, '#8a4b18'); bulat(0, -12, 32, 14, '#b4702c'); lengkung([-24, 8, 0, 19, 24, 8], '#5e2f0c', 2); kilap(-12, -15, 9, 4, -0.1); }],
    santan: ['Santan', () => mangkok('#fffdf4')],
    sambal: ['Sambal', () => mangkok('#cc2a16', () => geser(0, -4, 1, 0, () => butir(18, 29, 11, ['#f3d27a', '#8f1608', '#ef6a3a'], 3, 2, 2, 0.6)))],
    saus: ['Bumbu kacang', () => mangkok('#b06c22', () => geser(0, -4, 1, 0, () => butir(16, 29, 11, ['#e0a85c', '#7a4310'], 3, 2.4, 9, 0.6)))],
    bumburujak: ['Bumbu rujak', () => mangkok('#7a3410', () => geser(0, -4, 1, 0, () => butir(14, 29, 11, ['#d9a05b', '#d8392b'], 3.4, 2.4, 6, 0.6)))],
    kelapa: ['Kelapa parut', () => { bulat(0, 14, 42, 19, '#e9e1cd'); butir(70, 34, 22, ['#fffdf6', '#f1ead6'], 6, 2, 12, 0.7); }],
    urap: ['Bumbu urap', () => { bulat(0, 12, 40, 18, '#e8c9a0'); butir(70, 33, 21, ['#fffdf6', '#e8863a', '#c4462a', '#f6e7c8'], 5, 2.2, 14, 0.7); }],
    jeruk: ['Jeruk limau', () => { [[-14, -6], [16, 12]].forEach(([x, y]) => { bulat(x, y, 25, 25, '#63a02e'); el(x, y, 20, 20, '#f1f7b4'); for (let i = 0; i < 8; i++) { const a = i * 0.785; bentuk(() => { ctx.moveTo(x, y); ctx.arc(x, y, 17, a + 0.1, a + 0.68); ctx.closePath(); }, '#d4e65e', 0); } el(x, y, 3, 3, '#fff'); }); }],
    telurr: ['Telur rebus', () => { bulat(0, 0, 32, 40, '#fbf6ea'); bulat(0, 5, 18, 19, '#f9b51e', 0, 1.6); el(0, 7, 9, 9, '#f5a000'); kilap(-13, -20, 7, 11, 0.5); }],
    ayam: ['Ayam', () => paha('#efab92')],
    ayamg: ['Ayam bakar', () => paha('#b4581c', 1)],
    suwir: ['Ayam suwir', () => sayurPotong(18, 5, (i) => tabung([-13, 0, 0, -7, 13, 2], i % 2 ? '#efd4a0' : '#dcae70', 6))],
    ikan: ['Ikan', () => seekorIkan('#8fb7c9')],
    ikanm: ['Ikan matang', () => { seekorIkan('#e3a83c'); daun(-4, -18, 11, 5, '#3c9a3e', -0.3); geser(12, 14, 0.3, 0, () => cabai('#dc2a1c')); }],
    tahu: ['Tahu', () => { [[-18, -12], [14, 4]].forEach(([x, y]) => { kotak(x - 21, y - 13, 42, 36, 6, '#f1d07a'); kotak(x - 21, y - 18, 42, 28, 6, '#fff0bd'); el(x - 6, y - 6, 2, 2, '#d9b35a'); el(x + 9, y - 1, 2, 2, '#d9b35a'); }); }],
    tempe: ['Tempe', () => { [[-10, -18, -0.15], [2, 4, 0.05], [12, 25, -0.08]].forEach(([x, y, a]) => geser(x, y, 1, a, () => { kotak(-30, -13, 60, 25, 6, '#d9a752'); const r = acak(x + 50); for (let i = 0; i < 14; i++) el(r[i] * 50 - 25, r[i + 20] * 17 - 9, 4, 3, '#f7e6b8', r[i] * 3); })); }],
    lontong: ['Lontong', () => { [[-18, -8], [20, 10]].forEach(([x, y]) => { bulat(x, y, 25, 25, '#3f8a32'); bulat(x, y, 19, 19, '#f4f0dc', 0, 1.4); geser(x, y, 1, 0, () => butir(12, 13, 13, ['#fff'], 3, 1.8, x + 30, 0)); }); }],
    adonan: ['Tepung sagu', () => { kotak(-30, -30, 60, 70, 12, '#e6cfa0'); bulat(0, -30, 30, 10, '#fdfbf4'); lengkung([-30, -18, 0, -6, 30, -18], '#b08f56', 3); bulat(0, 14, 15, 15, '#fffdf4'); butir(8, 9, 9, ['#e4ded0'], 3, 3, 4, 0); }],
    sagu: ['Papeda', () => { bentuk(() => { ctx.moveTo(-40, 8); ctx.bezierCurveTo(-46, -24, -8, -36, 10, -22); ctx.bezierCurveTo(44, -24, 52, 18, 24, 26); ctx.bezierCurveTo(4, 40, -36, 34, -40, 8); }, '#dde9e8', 2.2); lengkung([-27, 2, -10, -24, 12, -6], '#fff', 6); lengkung([-8, 18, 14, 26, 28, 4], '#fff', 4); }],
    pepes: ['Pepes ikan', () => { geser(0, 0, 1, -0.25, () => { tabung([-44, 0, -38, 0, -30, 0], '#2f6b2a', 14); tabung([30, 0, 38, 0, 44, 0], '#2f6b2a', 14); kotak(-34, -20, 68, 40, 14, '#4d8a32'); [-12, 8].forEach((y) => lengkung([-32, y, 0, y + 6, 32, y - 3], '#8cbf5a', 2)); [-26, 26].forEach((x) => garis([x - 3, -28, x + 3, 28], '#d9b56c', 3.5)); bulat(0, 0, 19, 11, '#e7a93a'); geser(0, 0, 0.25, 0.2, () => cabai('#dc2a1c')); daun(8, -4, 8, 4, '#3c9a3e', -0.5); }); }],
    lilit: ['Ikan giling', () => { bulat(0, 8, 42, 26, '#f0c3ac'); butir(30, 30, 16, ['#e8791f', '#3c8a32', '#fbe0d0', '#c4462a'], 4, 2.6, 8, 0.6); kilap(-18, -6, 10, 5); }],
    satelilit: ['Sate lilit', () => { [-22, 2, 26].forEach((y, i) => geser(0, y, 1, -0.12, () => { tabung([-46, 0, -30, 0, -10, 0], '#d5d89a', 7); bulat(13, 0, 30, 11, '#d98a2b'); const r = acak(i + 4); for (let k = 0; k < 12; k++) el(r[k] * 48 - 11, r[k + 20] * 12 - 6, 3, 2, ['#8a3d0d', '#f4c05a', '#3c7a2a'][k % 3], r[k] * 3); kilap(2, -6, 12, 2.5, 0); })); }],
    kuah: ['Kuah kuning', () => { bulat(0, 0, 46, 44, '#eaa914', 0, 1.4); [[-20, -12], [18, 8], [-6, 22], [14, -22]].forEach(([x, y]) => el(x, y, 5, 4, '#f8cf55')); daun(24, -8, 9, 5, '#3c9a3e', 0.6); daun(-22, 14, 8, 4, '#3c9a3e', -0.8); kilap(-20, -24, 12, 5, -0.7); }],
    kuahasem: ['Kuah asam', () => { bulat(0, 0, 46, 44, '#c98a3c', 0, 1.4); [[-20, -12], [18, 8], [-6, 22], [14, -22]].forEach(([x, y]) => el(x, y, 5, 4, '#e8b566')); kilap(-20, -24, 12, 5, -0.7); }],
    kuahbening: ['Kuah bening', () => { bulat(0, 0, 46, 44, '#cfe3a4', 0, 1.4); [[-20, -12], [18, 8], [-6, 22], [14, -22]].forEach(([x, y]) => el(x, y, 5, 4, '#e6f1c8')); kilap(-20, -24, 12, 5, -0.7); }],
    bubur: ['Bubur labu', () => { bulat(0, 0, 46, 42, '#eeb647', 0, 1.4); const r = acak(31); for (let i = 0; i < 26; i++) el(r[i] * 66 - 33, r[i + 40] * 60 - 30, 4, 2.6, i % 3 ? '#fbe2a0' : '#4f9c2e', r[i] * 3); lengkung([-22, -6, 0, -24, 22, -6], '#ffd977', 4); }],
    pepaya: ['Pepaya', () => { [[-6, -14], [6, 14]].forEach(([x, y]) => geser(x, y, 1, 0.15, () => { bentuk(() => { ctx.moveTo(-40, -12); ctx.quadraticCurveTo(0, 40, 40, -12); ctx.quadraticCurveTo(0, 4, -40, -12); }, '#f56f2c'); lengkung([-40, -12, 0, 40, 40, -12], '#7aa82e', 4); [-12, -4, 4, 12].forEach((u) => bulat(u, -1, 2.6, 2.6, '#2b2b2b', 0, 0)); })); }],
    mangga: ['Mangga', () => { bulat(3, 4, 30, 39, '#f5b51f', 0.55); el(14, 16, 14, 18, '#f0702055', 0.5); tabung([-16, -27, -20, -34, -16, -40], '#6b4a24', 3); daun(3, -36, 19, 9, '#3c9a3e', -0.15); kilap(-13, -8, 6, 13, 0.55); }],
    nanas: ['Nanas', () => { [-0.6, -0.3, 0, 0.3, 0.6].forEach((a) => daun(Math.sin(a) * 19, -30, 19, 5, '#3c8a32', a - 1.57)); bulat(0, 10, 28, 33, '#f0b021'); ctx.save(); ctx.beginPath(); ctx.ellipse(0, 10, 26, 31, 0, 0, TAU); ctx.clip(); for (let i = -2; i < 3; i++) { garis([i * 13 - 14, -12, i * 13 + 14, 32], '#b9700c', 1.6); garis([i * 13 + 14, -12, i * 13 - 14, 32], '#b9700c', 1.6); } ctx.restore(); }],
    selada: ['Selada', () => { const daunKeriting = (x, y, r, c) => bentuk(() => { for (let i = 0; i <= 40; i++) { const a = (i * TAU) / 40; const q = r * (1 + 0.13 * Math.sin(a * 11)); ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.72); } ctx.closePath(); }, c, 2.2, '#2c5a1c'); daunKeriting(-16, -4, 30, '#69b53a'); daunKeriting(17, -2, 30, '#7cc546'); daunKeriting(0, 11, 32, '#93d455'); [-22, 0, 22].forEach((a) => lengkung([0, 26, a * 0.4, 8, a, -8], '#d8f3a8', 2)); }],
    irtomat: ['Irisan tomat', () => { [[-15, -5], [14, 7]].forEach(([x, y]) => { bulat(x, y, 27, 23, '#e23a28'); el(x, y, 21, 17, '#f8725a'); for (let i = 0; i < 5; i++) { const a = i * 1.26; bulat(x + Math.cos(a) * 11, y + Math.sin(a) * 9, 6, 4.5, '#ffb08a', a, 0); el(x + Math.cos(a) * 11, y + Math.sin(a) * 9, 1.6, 1.1, '#fff1c2'); } el(x, y, 4, 3, '#ffd0b0'); kilap(x - 13, y - 11, 7, 3); }); }],
    ircabai: ['Irisan cabai', () => { [[-20, -8, 0.3], [10, -18, -0.5], [2, 12, 0.8], [24, 8, -0.2], [-16, 20, 0]].forEach(([x, y, a], i) => { bulat(x, y, 12, 8, i % 4 === 3 ? '#4f9c2e' : '#e0301c', a, 2); el(x, y, 6, 3.6, '#ffd9a0', a); el(x - 2, y, 1.3, 1.3, '#c9891f'); el(x + 3, y + 1, 1.3, 1.3, '#c9891f'); }); }],
    goreng: ['Bawang goreng', () => butir(34, 32, 20, ['#d8922c', '#b36a16', '#efb04a'], 7, 3, 17, 0.8)],
    bengkuang: ['Bengkuang', () => { bentuk(() => { ctx.moveTo(0, -26); ctx.bezierCurveTo(50, -24, 44, 30, 4, 30); ctx.lineTo(0, 40); ctx.lineTo(-4, 30); ctx.bezierCurveTo(-44, 30, -50, -24, 0, -26); }, '#e6cfa4'); [-6, 8].forEach((y) => lengkung([-30, y, 0, y + 10, 30, y], '#b99a64', 2)); tabung([0, -26, -2, -36, 8, -42], '#8a6a3a', 4); kilap(-19, -7, 8, 6); }],
    brokoli: ['Brokoli', () => { bulat(0, 0, 26, 24, '#3c9a3e'); }],
    kentang: ['Kentang', () => { bulat(0, 4, 32, 24, '#c99b56'); }],
    susu: ['Susu', () => { kotak(-20, -26, 40, 52, 8, '#f5f5f5'); }],
    pisang: ['Pisang', () => { tabung([-26, 16, 0, -24, 28, 12], '#f5c72c', 16); }],
    apel: ['Apel', () => { bulat(0, 4, 30, 28, '#dc352c'); daun(6, -26, 12, 5, '#3c9a3e', -0.4); }],
    stroberi: ['Stroberi', () => { bulat(0, 6, 24, 28, '#e63946'); daun(0, -20, 14, 6, '#3c9a3e', 0); }],
    daging: ['Daging sapi', potong('#c0453f')],
    dagingm: ['Daging matang', potong('#6b2e14')],
    gohu: ['Gohu ikan', () => { potong('#d9635a')(); daun(8, -24, 12, 6, '#3c9a3e', -0.3); [[-12, 0], [14, 2], [0, 24]].forEach(([x, y]) => el(x, y, 5, 2.5, '#a8327a', x)); }],
    kluwek: ['Kluwek', () => { bulat(-13, 4, 23, 19, '#4a3428', -0.4); bulat(17, -6, 21, 17, '#5b4232', 0.5); kilap(-20, -4, 7, 4); }],
    ubi: ['Ubi', () => { bulat(-6, -8, 38, 19, '#a84a72', -0.4); bulat(8, 15, 34, 17, '#e8912c', 0.25); kilap(-16, -14, 9, 4); }],
    singkong: ['Singkong', () => { [-13, 15].forEach((y, i) => geser(0, y, 1, i ? 0.15 : -0.2, () => { kotak(-38, -12, 76, 25, 11, '#8a5a3a'); bulat(36, 0, 9, 12, '#fbf3dc'); })); }],
    rotan: ['Umbut rotan', () => { [[-18, -8], [15, -11], [-2, 15], [27, 17]].forEach(([x, y]) => { bulat(x, y, 16, 14, '#c9d27a'); bulat(x, y, 9, 8, '#f4f0c8', 0, 1.5); }); }],
    gethuk: ['Gethuk', () => { [['#e58aa8', -14], ['#f3e3b0', 3], ['#a9693a', 20]].forEach(([c, y]) => kotak(-32, y - 14, 64, 18, 6, c)); butir(16, 28, 6, ['#fffdf4', '#f1ead6'], 7, 4, 3, 0.5); }],
    kuahrawon: ['Kuah rawon', () => { bulat(0, 0, 46, 44, '#3b2a20', 0, 1.4); kilap(-20, -22, 12, 5, -0.7); }],
    kuahkolak: ['Kuah santan gula', () => { bulat(0, 0, 46, 44, '#c98d55', 0, 1.4); kilap(-20, -22, 12, 5, -0.7); }],
    tempoyak: ['Tempoyak', () => mangkok('#e8c14a', () => [[-14, -6], [6, -2], [18, -8]].forEach(([x, y]) => bulat(x, y, 11, 7, '#f4d675', 0.3, 1.5)))],
    pala: ['Pala', () => { bulat(-10, 4, 27, 29, '#d9a441'); bulat(16, 8, 19, 21, '#8a5a32'); lengkung([8, -8, 30, 6, 12, 28], '#d8392b', 5); kilap(-18, -8, 7, 5); }],
    kepiting: ['Kepiting soka', () => { [-1, 1].forEach((d) => { [-8, 6, 20].forEach((y) => tabung([d * 20, y, d * 42, y - 4, d * 44, y + 14], '#e07b22', 5)); bulat(d * 31, -25, 13, 10, '#f09a2c', d * 0.6); }); bulat(0, 4, 31, 23, '#f2a233'); el(-9, -9, 3, 4, '#222'); el(9, -9, 3, 4, '#222'); }],
    choipan: ['Choi pan', () => { bentuk(() => { ctx.moveTo(-40, 14); ctx.bezierCurveTo(-30, -34, 30, -34, 40, 14); ctx.quadraticCurveTo(0, 30, -40, 14); }, '#f3f1df'); for (let x = -24; x < 25; x += 12) lengkung([x, -10, x + 4, -3, x, 4], '#b9bd8a', 3); butir(9, 22, 8, ['#d8932c'], 3, 2, 8, 0); }],
    sate: ['Sate daging', () => [-18, 4, 26].forEach((y) => { tabung([-46, y, 0, y, 30, y], '#e0c58a', 4); [-2, 15, 32].forEach((x) => kotak(x - 9, y - 10, 17, 19, 5, '#8a3f18')); })],
    sagupotong: ['Sagu sep', () => { kotak(-28, -22, 56, 44, 10, '#d8c49a'); }],
    p_wortel: ['Wortel', serak(() => { bulat(0, 0, 15, 12, '#f2721c', 0, 2); el(0, 0, 7, 5.5, '#ffa448'); })],
    p_kentang: ['Kentang', serak(() => kubus('#f1c247', '#a8761c'))],
    p_labu: ['Labu', serak(() => kubus('#f59a23', '#a85a12'))],
    p_tomat: ['Tomat', serak(() => { bentuk(() => { ctx.moveTo(-18, -3); ctx.quadraticCurveTo(0, 24, 18, -3); ctx.closePath(); }, '#e23a28', 2); lengkung([-10, 3, 0, 10, 10, 3], '#ffb08a', 3); }, [[-18, -8], [14, -12], [0, 14]])],
    p_jagung: ['Jagung', serak(() => { bulat(0, 0, 17, 15, '#f4c430', 0, 2); for (let i = 0; i < 8; i++) el(Math.cos(i * 0.785) * 10, Math.sin(i * 0.785) * 9, 3, 3, '#ffe27a'); el(0, 0, 4, 4, '#e8d79a'); }, [[-24, -12], [18, -10], [-2, 16]])],
    p_kacangpanjang: ['Kacang panjang', serak((i) => tabung([-13, 0, 0, i % 2 ? 3 : -3, 13, 0], '#4f9c2e', 8))],
    p_seledri: ['Seledri', () => butir(46, 30, 22, ['#3c8a32', '#62ad3e', '#2f6e28'], 6, 4, 9, 1)],
  };

  function pk(k, activeRecipe) {
    return activeRecipe && kuahDari(activeRecipe) && BAHAN['p_' + k] ? 'p_' + k : k;
  }

  // Image stores
  const ART_IMAGES = {};
  const DISH_IMAGES = {};
  const SPRITE_CACHE = {};
  const readyListeners = new Set();
  let preloadPromise = null;

  function notifyReady() {
    readyListeners.forEach((cb) => {
      try {
        cb();
      } catch {}
    });
  }

  function isLoadedImage(img) {
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }

  function loadImageFile(url, onLoaded) {
    return new Promise((resolve) => {
      if (typeof Image === 'undefined') {
        resolve(null);
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (onLoaded) onLoaded(img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function preloadAll() {
    if (preloadPromise) return preloadPromise;
    const tasks = [];

    for (const key of ART_KEYS) {
      const url = `./assets/art/${key}.webp`;
      if (typeof Image !== 'undefined') {
        const img = new Image();
        img.decoding = 'async';
        ART_IMAGES[key] = img;
        tasks.push(
          new Promise((resolve) => {
            img.onload = () => {
              // Invalidate cached fallback sprites backed by this artKey
              for (const [k, mapped] of Object.entries(PAKAI)) {
                if (mapped === key) delete SPRITE_CACHE[k];
              }
              notifyReady();
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          }),
        );
      }
    }

    for (const key of DISH_KEYS) {
      const url = `./assets/dishes/${key}.webp`;
      if (typeof Image !== 'undefined') {
        const img = new Image();
        img.decoding = 'async';
        DISH_IMAGES[key] = img;
        tasks.push(
          new Promise((resolve) => {
            img.onload = () => {
              notifyReady();
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          }),
        );
      }
    }

    preloadPromise = Promise.all(tasks).then(() => {
      notifyReady();
    });
    return preloadPromise;
  }

  function onReady(cb) {
    if (typeof cb === 'function') readyListeners.add(cb);
    return () => readyListeners.delete(cb);
  }

  function getArtImage(artKey) {
    const img = ART_IMAGES[artKey];
    return isLoadedImage(img) ? img : null;
  }

  function getDishImage(dishKey) {
    const resolved = dishKey === 'ayam' ? 'cincane' : dishKey;
    const img = DISH_IMAGES[resolved];
    return isLoadedImage(img) ? img : null;
  }

  function buildSpriteCanvas(k) {
    const artKey = PAKAI[k];
    const webp = artKey ? getArtImage(artKey) : null;
    if (SPRITE_CACHE[k] && (!artKey || SPRITE_CACHE[k].fromWebp || !webp)) {
      return SPRITE_CACHE[k].canvas;
    }

    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 480;
    const x = c.getContext('2d');
    x.shadowColor = '#3a1c0840';
    x.shadowBlur = 10;
    x.shadowOffsetY = 10;

    if (webp) {
      x.drawImage(webp, 16, 12, 448, 448);
      SPRITE_CACHE[k] = { canvas: c, fromWebp: true };
      return c;
    }

    const entry = BAHAN[k];
    if (entry && typeof entry[1] === 'function') {
      const a = document.createElement('canvas');
      a.width = a.height = 480;
      const prevCtx = ctx;
      ctx = a.getContext('2d');
      ctx.scale(4, 4);
      ctx.translate(60, 60);
      entry[1]();
      if (!/^kuah|^bubur/.test(k)) {
        ctx.globalCompositeOperation = 'source-atop';
        const r = acak(k.length * 7 + k.charCodeAt(0));
        for (let i = 0; i < 110; i++) {
          el(
            r[i % 120] * 100 - 50,
            r[(i * 7 + 31) % 120] * 100 - 50,
            0.9 + r[(i + 5) % 120],
            0.7,
            i % 2 ? '#ffffff40' : '#5a200030',
          );
        }
      }
      ctx = prevCtx;
      x.drawImage(a, 0, 0);
    }

    SPRITE_CACHE[k] = { canvas: c, fromWebp: false };
    return c;
  }

  function drawIngredient(targetCtx, k, x, y, s = 1, rot = 0) {
    if (!targetCtx) return;
    if (k === 'sagupotong') {
      const img = getDishImage('sagupotong');
      if (img) {
        const w = 132 * s;
        const h = (w * img.naturalHeight) / (img.naturalWidth || 1);
        targetCtx.drawImage(img, x - w / 2, y - h / 2, w, h);
        return;
      }
    }
    const spr = buildSpriteCanvas(k);
    if (!spr) return;
    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.rotate(rot);
    targetCtx.scale(s, s);
    targetCtx.drawImage(spr, -60, -60, 120, 120);
    targetCtx.restore();
  }

  function butirDi(x, y, r, c) {
    const a = acak(77);
    for (let i = 0; i < 50; i++) {
      const t = a[i] * TAU;
      const d = Math.sqrt(a[i + 50]) * r;
      el(x + Math.cos(t) * d, y + Math.sin(t) * d, 4, 3, c);
    }
  }

  function ovalCenter(y, rx, ry, c, w = 0, t = TEPI) {
    ctx.beginPath();
    ctx.ellipse(360, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = c;
    ctx.fill();
    if (w) {
      ctx.strokeStyle = t;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }

  function badan(y, rx, ry, dalam, c) {
    ctx.beginPath();
    ctx.moveTo(360 - rx, y);
    ctx.bezierCurveTo(360 - rx + 20, y + dalam * 1.25, 360 - rx * 0.55, y + ry + dalam, 360, y + ry + dalam);
    ctx.bezierCurveTo(360 + rx * 0.55, y + ry + dalam, 360 + rx - 20, y + dalam * 1.25, 360 + rx, y);
    const g = ctx.createLinearGradient(360 - rx, 0, 360 + rx, 0);
    g.addColorStop(0, nada(c, -0.12));
    g.addColorStop(0.3, nada(c, 0.25));
    g.addColorStop(1, nada(c, -0.3));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = TEPI;
    ctx.lineWidth = 7;
    ctx.stroke();
  }

  function wadah(targetCtx, j) {
    const prev = ctx;
    ctx = targetCtx;
    el(366, j === 'mangkuk' ? 580 : 520, 270, 70, '#3a1c0833');
    if (j === 'mangkuk') {
      badan(330, 300, 235, 75, '#f4f1ea');
      ovalCenter(330, 300, 235, '#fdfbf6', 7);
      for (let i = 0; i < 22; i++) {
        const a = (i * TAU) / 22;
        const x = 360 + Math.cos(a) * 276;
        const y = 330 + Math.sin(a) * 215;
        el(x, y, 11, 8, '#2f6fa8', a);
        el(x + Math.cos(a + 1.6) * 24, y + Math.sin(a + 1.6) * 19, 4, 4, '#2f6fa8');
      }
      ovalCenter(336, 252, 194, '#2f6fa8');
      ovalCenter(338, 242, 186, '#d9e2e4', 4);
      ovalCenter(348, 232, 174, '#fbfaf5');
    } else if (j === 'tampah') {
      badan(345, 305, 240, 45, '#a86f2e');
      ovalCenter(345, 305, 240, '#c28a40', 7);
      for (let i = 0; i < 60; i++) {
        const a = (i * TAU) / 60;
        garis(
          [360 + Math.cos(a) * 272, 345 + Math.sin(a) * 214, 360 + Math.cos(a + 0.13) * 300, 345 + Math.sin(a + 0.13) * 236],
          '#8a5820',
          7,
        );
      }
      ovalCenter(345, 268, 208, '#e9bd74', 5);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(360, 345, 264, 205, 0, 0, TAU);
      ctx.clip();
      for (let i = 80; i < 660; i += 30) {
        garis([i, 120, i, 570], '#c9964a', 5);
        garis([80, i, 640, i], '#f4d495', 4);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(360, 343);
      ctx.rotate(-0.12);
      bentuk(
        () => {
          for (let i = 0; i <= 34; i++) {
            const a = (i * TAU) / 34;
            const r = i % 2 ? 236 : 258;
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.76);
          }
        },
        '#3d8f36',
        7,
        '#1d4a1f',
      );
      garis([-232, 0, 232, 0], '#b5de86', 8);
      for (let x = -200; x < 205; x += 30) {
        const h = 165 * Math.sqrt(1 - (x / 240) ** 2);
        lengkung([x, 0, x + 24, -h * 0.4, x + 36, -h], '#63b04c', 3);
        lengkung([x, 0, x + 24, h * 0.4, x + 36, h], '#63b04c', 3);
      }
      ctx.restore();
    } else if (j === 'tanah') {
      badan(345, 302, 240, 58, '#8e4522');
      ovalCenter(345, 302, 240, '#b5603a', 7);
      ovalCenter(350, 262, 204, '#8a3f1e', 4);
      ovalCenter(360, 248, 190, '#c8734a');
      ctx.save();
      ctx.translate(360, 360);
      ctx.scale(1, 0.77);
      butirDi(0, 0, 225, '#9c4c2a');
      ctx.restore();
    } else {
      badan(345, 302, 240, 40, '#e9e4d8');
      ovalCenter(345, 302, 240, '#fffdf7', 7);
      ovalCenter(345, 282, 222, '#2f8f7a');
      ovalCenter(345, 268, 210, '#fffdf7');
      ovalCenter(350, 232, 180, '#eee7d6', 3, '#c9bfa8');
      ovalCenter(355, 224, 172, '#fffaf0');
    }
    ctx = prev;
  }

  function drawDish(targetCtx, recipe, cx = 360, cy = 345, maxW = 640, maxH = 540, alpha = 1) {
    if (!targetCtx || !recipe) return;
    const dishId = typeof recipe === 'string' ? recipe : recipe.dishArtKey || recipe.id;
    const img = getDishImage(dishId);
    if (img) {
      const k = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      targetCtx.save();
      targetCtx.globalAlpha = alpha;
      targetCtx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
      targetCtx.restore();
      return;
    }

    // Fallback: draw procedural dish composition
    if (typeof recipe === 'object' && recipe.wadah) {
      const scale = Math.min(maxW / 640, maxH / 540);
      targetCtx.save();
      targetCtx.globalAlpha = alpha;
      targetCtx.translate(cx, cy);
      targetCtx.scale(scale, scale);
      targetCtx.translate(-360, recipe.id === 'tumpeng' ? -335 : -345);
      wadah(targetCtx, recipe.wadah);
      if (Array.isArray(recipe.hias)) {
        recipe.hias.forEach(([k, ox, oy, u, a = 0]) => {
          if (u) drawIngredient(targetCtx, k, 360 + ox, 345 + oy, u, a);
        });
      }
      targetCtx.restore();
    }
  }

  function alas(targetCtx, recipe) {
    const piring = getDishImage('piring');
    if (recipe && recipe.wadah !== 'mangkuk' && piring) {
      drawDish(targetCtx, 'piring', 360, 345, 640, 540, 1);
    } else {
      wadah(targetCtx, recipe ? recipe.wadah : 'piring');
    }
  }

  function lapisKuah(targetCtx, p, c, w) {
    if (p <= 0 || !targetCtx) return;
    const prev = ctx;
    ctx = targetCtx;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(360, 348, 230, 172, 0, 0, TAU);
    ctx.clip();
    const rx = 70 + 165 * p;
    const ry = 50 + 128 * p;
    const y = 375 - 27 * p;
    const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
    g.addColorStop(0, c + '38');
    g.addColorStop(1, c + '8c');
    ovalCenter(y, rx, ry, g, 5, '#ffffffaa');
    lengkung([360 - rx * 0.75, y - ry * 0.25, 360 - rx * 0.6, y - ry * 0.75, 360 - rx * 0.1, y - ry * 0.82], '#ffffffaa', 7);
    if (w) {
      for (let i = 0; i < 3; i++) {
        const q = (w * 1.3 + i / 3) % 1;
        ctx.beginPath();
        ctx.ellipse(360, 335, 16 + q * 95, 8 + q * 42, 0, 0, TAU);
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - q)})`;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx = prev;
  }

  function tangan(targetCtx, x, y) {
    const prev = ctx;
    ctx = targetCtx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.6);
    box(10, -34, 190, 68, 34, '#f2b98a');
    [-24, 0, 24].forEach((d) => box(-22, d - 13, 80, 24, 12, '#f7c59a'));
    box(-6, -52, 70, 26, 13, '#f7c59a');
    box(150, -40, 90, 80, 16, '#fff6e0');
    ctx.restore();
    ctx = prev;
  }

  function drawDishThumbnail(canvas, recipe) {
    if (!canvas || !recipe) return;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    drawDish(c, recipe, canvas.width / 2, canvas.height / 2, canvas.width * 0.96, canvas.height * 0.96, 1);
  }

  function drawIngredientThumbnail(canvas, key) {
    if (!canvas || !key) return;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width, canvas.height) / 128;
    drawIngredient(c, key, canvas.width / 2, canvas.height / 2, scale, 0);
  }

  const ArtEngine = {
    TAU,
    TEPI,
    ART_KEYS,
    DISH_KEYS,
    PAKAI,
    BAHAN,
    WARNA_KUAH,
    kuahDari,
    padat,
    pk,
    preloadAll,
    onReady,
    getArtImage,
    getDishImage,
    drawIngredient,
    drawDish,
    drawDishThumbnail,
    drawIngredientThumbnail,
    wadah,
    alas,
    lapisKuah,
    tangan,
    // Expose shared drawing helpers for kitchen.js scenes
    setContext(targetCtx) {
      ctx = targetCtx;
    },
    el,
    box,
    garis,
    acak,
    nada,
    bentuk,
    bulat,
    kotak,
    kilap,
    lengkung,
    tabung,
    daun,
    loadImageFile,
  };

  root.KebunGizi = Object.assign(root.KebunGizi || {}, { ArtEngine });
})(typeof globalThis !== 'undefined' ? globalThis : window);
