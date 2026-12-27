(function (root) {
  'use strict';

  const { GARDEN_CROPS, VEGETABLE_MAP, generatePlateMission } = root.KebunGizi;

  const INITIAL_COINS = 30;
  const PLOT_COUNT = 12;

  const MARKET_EXTRA_INGREDIENTS = [
    // Sayur pelengkap
    { id: 'tauge', name: 'Tauge', category: 'sayur', buyPrice: 18, artKey: null },
    { id: 'seledri', name: 'Daun Seledri', category: 'sayur', buyPrice: 16, artKey: 's_seledri' },
    { id: 'bengkuang', name: 'Bengkuang', category: 'sayur', buyPrice: 22, artKey: 's_bengkuang' },
    { id: 'rotan', name: 'Umbut Rotan', category: 'sayur', buyPrice: 28, artKey: null },

    // Bumbu & rempah pelengkap
    { id: 'putih', name: 'Bawang Putih', category: 'bumbu', buyPrice: 20, artKey: 's_putih' },
    { id: 'rawit', name: 'Cabai Rawit', category: 'bumbu', buyPrice: 20, artKey: 's_rawit' },
    { id: 'lengkuas', name: 'Lengkuas', category: 'bumbu', buyPrice: 20, artKey: 's_lengkuas' },
    { id: 'salam', name: 'Daun Jeruk', category: 'bumbu', buyPrice: 16, artKey: 's_salam' },
    { id: 'pandan', name: 'Daun Pandan', category: 'bumbu', buyPrice: 16, artKey: 's_pandan' },
    { id: 'asam', name: 'Asam Jawa', category: 'bumbu', buyPrice: 18, artKey: 's_asam' },
    { id: 'kluwek', name: 'Kluwek', category: 'bumbu', buyPrice: 24, artKey: null },
    { id: 'pala', name: 'Pala', category: 'bumbu', buyPrice: 25, artKey: null },

    // Protein hewani & nabati
    { id: 'tahu', name: 'Tahu', category: 'protein', buyPrice: 22, artKey: 'tofu' },
    { id: 'tempe', name: 'Tempe', category: 'protein', buyPrice: 22, artKey: 'tempe' },
    { id: 'telurr', name: 'Telur Rebus', category: 'protein', buyPrice: 24, artKey: 's_telurr' },
    { id: 'kacang', name: 'Kacang Tanah', category: 'protein', buyPrice: 22, artKey: 's_kacang' },
    { id: 'ikan', name: 'Ikan', category: 'protein', buyPrice: 35, artKey: 'fish' },
    { id: 'ayam', name: 'Ayam', category: 'protein', buyPrice: 38, artKey: 'chicken' },
    { id: 'daging', name: 'Daging Sapi', category: 'protein', buyPrice: 45, artKey: null },
    { id: 'kepiting', name: 'Kepiting Soka', category: 'protein', buyPrice: 48, artKey: null },

    // Karbohidrat & bahan olahan
    { id: 'nasi', name: 'Nasi Putih', category: 'karbo', buyPrice: 20, artKey: 'rice' },
    { id: 'nasimerah', name: 'Nasi Merah', category: 'karbo', buyPrice: 24, artKey: 's_nasimerah' },
    { id: 'lontong', name: 'Lontong', category: 'karbo', buyPrice: 24, artKey: 's_lontong' },
    { id: 'adonan', name: 'Tepung Sagu', category: 'karbo', buyPrice: 24, artKey: 's_adonan' },
    { id: 'ubi', name: 'Ubi', category: 'karbo', buyPrice: 22, artKey: null },
    { id: 'singkong', name: 'Singkong', category: 'karbo', buyPrice: 20, artKey: null },
    { id: 'santan', name: 'Santan', category: 'olahan', buyPrice: 22, artKey: 's_santan' },
    { id: 'kelapa', name: 'Kelapa Parut', category: 'olahan', buyPrice: 20, artKey: 's_kelapa' },
    { id: 'gula', name: 'Gula Merah', category: 'olahan', buyPrice: 18, artKey: 's_gula' },
    { id: 'tempoyak', name: 'Tempoyak', category: 'olahan', buyPrice: 30, artKey: null },

    // Buah-buahan
    { id: 'jeruk', name: 'Jeruk Limau', category: 'buah', buyPrice: 18, artKey: 's_jeruk' },
    { id: 'pisang', name: 'Pisang', category: 'buah', buyPrice: 22, artKey: 'banana' },
    { id: 'mangga', name: 'Mangga', category: 'buah', buyPrice: 26, artKey: 's_mangga' },
    { id: 'nanas', name: 'Nanas', category: 'buah', buyPrice: 26, artKey: 's_nanas' },
    { id: 'pepaya', name: 'Pepaya', category: 'buah', buyPrice: 24, artKey: 's_pepaya' },
    { id: 'apel', name: 'Apel', category: 'buah', buyPrice: 26, artKey: 'apple' },
    { id: 'stroberi', name: 'Stroberi', category: 'buah', buyPrice: 28, artKey: 'strawberry' },
  ];

  const INGREDIENTS = [
    ...GARDEN_CROPS.map((crop) => ({
      id: crop.id,
      name: crop.name,
      category: crop.category,
      buyPrice: crop.buyPrice,
      sellPrice: crop.sellPrice,
      plantable: true,
      artKey: crop.artKey,
    })),
    ...MARKET_EXTRA_INGREDIENTS.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      buyPrice: item.buyPrice,
      sellPrice: null,
      plantable: false,
      artKey: item.artKey,
    })),
  ];

  const INGREDIENT_MAP = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item]));

  const BELANJA_POOL = [
    'tempoyak', 'pala', 'kepiting', 'daging', 'kluwek', 'ubi', 'singkong', 'rotan',
    'nasi', 'nasimerah', 'bawang', 'putih', 'cabai', 'rawit', 'tomat', 'timun',
    'wortel', 'kol', 'kangkung', 'bayam', 'kacangpanjang', 'buncis', 'tauge', 'labu',
    'jagung', 'kemangi', 'seledri', 'salam', 'pandan', 'serai', 'kunyit', 'jahe',
    'lengkuas', 'asam', 'kacang', 'gula', 'santan', 'kelapa', 'jeruk', 'telurr',
    'ayam', 'ikan', 'tahu', 'tempe', 'adonan', 'pepaya', 'mangga', 'nanas',
    'bengkuang', 'brokoli', 'kentang', 'susu', 'pisang', 'apel', 'stroberi',
  ];

  const DESK = {
    gado: 'Sayuran dengan bumbu kacang; pecel khas Madiun, karedok versi mentah khas Sunda.',
    urap: 'Sayuran rebus berbalut kelapa parut berbumbu.',
    asem: 'Sup sayur berkuah segar dengan asam jawa.',
    bening: 'Kuah bening ringan berisi bayam dan jagung.',
    soto: 'Sup ayam kuah kuning yang harum rempah.',
    papeda: 'Bubur sagu kenyal dengan ikan mentah berbumbu khas Ternate.',
    pepes: 'Ikan berbumbu yang dibungkus daun pisang lalu dikukus.',
    lilit: 'Ikan cincang berbumbu yang dililit pada serai lalu dibakar.',
    ayam: 'Ayam bakar dengan bumbu pedas khas Lombok.',
    bubur: 'Bubur beras dengan labu, jagung, dan sayuran.',
    rujak: 'Buah segar dengan sambal gula merah.',
    tumpeng: 'Nasi kuning berbentuk kerucut dengan aneka lauk.',
    kolak: 'Pisang dan ubi dalam santan manis gula merah.',
    rawon: 'Sup daging berkuah hitam dari kluwek.',
    rendang: 'Daging dimasak lama dalam santan dan rempah hingga kering.',
    gulai: 'Ayam dalam kuah santan kental berbumbu.',
    juhu: 'Sup umbut rotan muda dengan ikan khas Dayak.',
    cincane: 'Ayam bakar berbumbu merah manis gurih khas Samarinda.',
    binte: 'Sup jagung dengan ikan, kelapa parut, dan kemangi.',
    gethuk: 'Singkong kukus yang dihaluskan dengan gula, disajikan bersama kelapa.',
    tempoyak: 'Ikan patin berkuah dengan tempoyak, yaitu durian fermentasi.',
    pindang: 'Ikan patin berkuah asam pedas dengan nanas.',
    palubasa: 'Sup daging kental dengan kelapa sangrai dan kuning telur.',
    bau: 'Ikan masak kuah kuning segar dengan bawang merah khas Mandar dan asam mangga.',
    pala: 'Ikan berkuah asam segar beraroma pala Banda.',
    betutu: 'Ayam berbumbu genep yang dimasak lama hingga empuk.',
    choipan: 'Kudapan kukus berkulit tipis berisi bengkuang, khas Tionghoa Kalimantan Barat.',
    soka: 'Kepiting bercangkang lunak digoreng renyah, bisa dimakan utuh.',
    woku: 'Ayam berbumbu pedas dengan kemangi dan daun aromatik.',
    bulayak: 'Sate daging berbumbu santan kacang, ditemani lontong lilit daun aren.',
    sagusep: 'Sagu, kelapa, dan daging dibungkus daun lalu dipanggang dengan batu panas, khas Marind.',
  };

  const kipas = (k, x, y, n, dx, dy, s, a = 0, da = 0) =>
    Array.from({ length: n }, (_, i) => [
      k,
      x + dx * (i - (n - 1) / 2),
      y + dy * (i - (n - 1) / 2),
      s,
      a + da * (i - (n - 1) / 2),
    ]);

  const HIAS = {
    gado: [['selada', -10, -105, 2.6], ['lontong', -145, -45, 1.6], ['kangkung', 95, -90, 1.9, 0.4], ['kol', 150, 0, 1.4], ['tauge', 120, 75, 1.8], ['tahu', -135, 55, 1.5], ['tempe', -30, 115, 1.4, 0.3], ['saus', 0, -5, 2.3], ['telurr', 75, 105, 1.3, 0.4], ['timun', -75, -80, 1.3], ['goreng', 0, -25, 1], ['irtomat', 160, -55, 1]],
    urap: [['selada', 0, -100, 2.4], ...kipas('kacangpanjang', 95, -65, 2, 30, 35, 1.7, 0.5), ['bayam', -125, -40, 2, -0.6], ['tauge', 125, 55, 1.9], ['wortel', -105, 75, 1.6], ['urap', 0, 0, 2.7], ['telurr', 30, 110, 1.3, 0.5], ['ircabai', 0, -30, 1], ['timun', -30, -90, 1.2]],
    asem: [['kuahasem', 0, -5, 4.2], ['jagung', -110, -25, 1.8, -0.3], ['labu', 75, -80, 1.5, 0.3], ['kacangpanjang', 85, 35, 1.7, 0.6], ['jagung', -30, 80, 1.4, 1.3], ['labu', 140, -10, 1.1, -0.4], ['irtomat', -30, -65, 1.2], ['ircabai', 20, 10, 1.3], ['salam', 80, 100, 1], ['kacang', -100, 60, 0.9]],
    bening: [['kuahbening', 0, -5, 4.2], ['bayam', -85, -35, 2.1, -0.7], ['bayam', 45, 45, 1.9, 0.8], ['jagung', 95, -55, 1.7, 0.5], ...kipas('wortel', -40, 80, 2, 55, -8, 1.1, 0.6, 0.5), ['bawang', 10, -85, 0.8], ['jagung', -120, 50, 1, -1]],
    soto: [['kuah', 0, -5, 4.2], ['tauge', -95, -55, 1.9], ['suwir', -45, 15, 2], ['telurr', 80, -45, 1.6, -0.4], ['irtomat', 100, 45, 1.3], ['seledri', -15, -80, 1.3, 0.2], ['kol', -110, 45, 1.2], ['jeruk', 30, 85, 1], ['goreng', -20, -15, 1.4], ['ircabai', 60, 10, 0.8]],
    kolak: [['kuahkolak', 0, -5, 4.2], ['pisang', -60, -30, 2.2], ['ubi', 80, 10, 2], ['pisang', 0, 65, 1.6, 1], ['pandan', -20, -85, 1.2]],
    rawon: [['kuahrawon', 0, -5, 4.2], ['dagingm', -60, -15, 2.1], ['telurr', 80, -35, 1.4], ['tauge', 30, 75, 1.4], ['sambal', -70, 80, 0.9], ['seledri', 10, -75, 1]],
    rendang: [['selada', 0, -90, 2], ['dagingm', -35, 0, 3], ['dagingm', 75, 35, 2.2, 0.5], ['salam', 70, -70, 1.2], ['ircabai', -20, -20, 1.2]],
    gulai: [['kuah', 0, -5, 4.2], ['ayam', -55, -10, 2.4], ['ayam', 65, 20, 2, 0.8], ['salam', 20, -80, 1], ['ircabai', 0, 70, 1.3]],
    juhu: [['kuahasem', 0, -5, 4.2], ['rotan', -65, -20, 2.2], ['ikanm', 65, 15, 2], ['irtomat', 0, 80, 1.1], ['ircabai', 30, -70, 1.2]],
    cincane: [['selada', 0, -95, 2.2], ['ayamg', -35, -5, 3.1], ['ayamg', 55, 30, 2.6, 0.6], ['sambal', -105, 80, 1.2], ['timun', 110, -50, 1.3]],
    binte: [['kuahbening', 0, -5, 4.2], ['jagung', -75, -30, 1.8, -0.4], ['jagung', 40, 65, 1.4, 1], ['suwir', 65, -25, 1.7], ['kemangi', -40, 60, 1.2], ['jeruk', 95, 55, 0.9]],
    gethuk: [['gethuk', -90, -45, 2.3], ['gethuk', 70, -55, 2.3, 0.3], ['gethuk', -10, 60, 2.5, -0.2], ['kelapa', 115, 60, 1.3], ['pandan', -120, 70, 1.2]],
    tempoyak: [['kuah', 0, -5, 4.2], ['ikanm', -60, -10, 2.3], ['tempoyak', 75, 25, 1.8], ['ircabai', 20, -70, 1.2], ['kemangi', -20, 75, 1.2]],
    pindang: [['kuahasem', 0, -5, 4.2], ['ikanm', -60, -10, 2.3], ['nanas', 75, 25, 1.8], ['ircabai', 20, -70, 1.2], ['kemangi', -20, 75, 1.2]],
    palubasa: [['kuahrawon', 0, -5, 4.2], ['dagingm', -60, -10, 2.3], ['telurr', 75, 25, 1.8], ['ircabai', 20, -70, 1.2], ['kemangi', -20, 75, 1.2]],
    bau: [['kuah', 0, -5, 4.2], ['ikanm', -60, -10, 2.3], ['mangga', 75, 25, 1.8], ['ircabai', 20, -70, 1.2], ['kemangi', -20, 75, 1.2]],
    pala: [['kuahasem', 0, -5, 4.2], ['ikanm', -60, -10, 2.3], ['pala', 75, 25, 1.8], ['ircabai', 20, -70, 1.2], ['kemangi', -20, 75, 1.2]],
    betutu: [['selada', 0, -95, 2.2], ['ayamg', -20, 0, 3.6], ['kacangpanjang', 95, 60, 1.5], ['sambal', -105, 75, 1.3]],
    choipan: [['choipan', -75, -45, 2.4], ['choipan', 70, -30, 2.4], ['choipan', -5, 55, 2.4], ['sambal', 105, 75, 1.1]],
    soka: [['selada', 0, -90, 2.2], ['kepiting', 0, 5, 3.8], ['jeruk', 110, 70, 1.2], ['timun', -110, 70, 1.3]],
    woku: [['ayam', -55, -5, 2.8], ['ayam', 55, 25, 2.4, 0.7], ['kemangi', 20, -75, 1.8], ['irtomat', -30, 75, 1.2], ['ircabai', 90, -30, 1.1]],
    bulayak: [['sate', -40, -20, 3], ['lontong', 105, -40, 1.9], ['saus', 55, 80, 1.8]],
    sagusep: [['pepes', -60, -40, 2.8, -0.3], ['sagu', 70, 15, 2.2], ['dagingm', -25, 75, 1.6], ['kelapa', 85, -70, 1.2]],
    papeda: [['selada', 0, -100, 2], ['sagu', -75, 0, 3], ['gohu', 85, 15, 2.7], ['kemangi', 20, -65, 1.3], ['jeruk', 30, 95, 1.1], ['ircabai', 85, 20, 1]],
    pepes: [['selada', -95, -75, 1.9], ['pepes', -55, -45, 2.8, -0.1], ['pepes', 35, 40, 2.8, 0.1], ...kipas('timun', 125, -60, 2, 10, 45, 1.2), ...kipas('irtomat', -125, 70, 2, 45, 25, 1), ['sambal', 95, 85, 1.3], ['kemangi', 75, -90, 1.4, 0.5]],
    lilit: [['selada', -110, -60, 2], ['nasi', 95, -70, 1.8], ['satelilit', -45, -5, 2.5, -0.5], ['satelilit', -5, 45, 2.3, -0.25], ['sambal', 125, 50, 1.3], ['jeruk', 60, 105, 1.1], ['kemangi', -130, 70, 1.3, -1], ['ircabai', -20, -85, 1.1]],
    ayam: [['selada', 95, -80, 2.2], ['kangkung', -125, -40, 1.7, -0.5], ...kipas('timun', -110, 75, 2, 45, 25, 1.3), ...kipas('irtomat', 20, 115, 2, 55, 0, 1), ['ayamg', -30, -30, 3.2], ['ayamg', 45, 30, 2.6, 0.6], ['sambal', 130, 30, 1.5], ['goreng', -20, -55, 1], ['kemangi', 85, 95, 1.2, 1]],
    bubur: [['bubur', 0, -5, 4.2], ['bayam', -85, -35, 1.6, -0.7], ['jagung', 85, -45, 1.4, 0.6], ['ikanm', -60, 65, 1.3, 0.2], ['sambal', 95, 55, 1.1], ['kemangi', 0, -70, 1.3], ['goreng', 10, 5, 1.3], ['ircabai', 20, 75, 0.9]],
    rujak: [['nanas', -20, -105, 1.7], ['mangga', -125, -35, 1.9, -0.3], ['pepaya', 105, -55, 2, 0.3], ['apel', 135, 50, 1.6], ['stroberi', -110, 75, 1.6], ['pisang', 0, 95, 1.6], ['mangga', 85, 95, 1.2, 0.5], ['bumburujak', 0, 15, 2.4], ['ircabai', 0, 5, 0.8]],
    tumpeng: [['selada', -145, -25, 1.7], ['selada', 145, -25, 1.7], ['kangkung', -95, -100, 1.5, -0.4], ['urap', 105, -90, 1.6], ['tumpeng', 0, -50, 3.6], ['ayamg', -130, 25, 1.7, 0.2], ['tempe', 135, 25, 1.5], ['telurr', -85, 95, 1.2, -0.4], ...kipas('timun', 0, 120, 2, 55, 0, 1.1), ['tahu', 85, 95, 1.2], ['irtomat', -150, 75, 0.9], ['ircabai', 155, 80, 1]],
  };

  const P = (b) => ({ t: 'pilih', b });
  const I = (k, n = 4) => ({ t: 'iris', k, n });
  const U = (b) => ({ t: 'ulek', b });
  const A = (b, judul, c, alat = 'wajan') => ({ t: 'aduk', b, judul, c, alat });
  const M = (k, judul, alat) => ({ t: 'matang', k, judul, alat });
  const T = (judul, c, cair) => ({ t: 'tuang', judul, c, cair });
  const L = (judul) => ({ t: 'lilit', judul, n: 6 });

  const RAW_RECIPES = [
    { id: 'gado', n: 'Gado-Gado, Pecel & Karedok', asal: 'Betawi · Madiun · Sunda', wadah: 'tampah', gizi: 'Serat · Protein nabati', langkah: [P(['kacang', 'gula', 'kangkung', 'tauge', 'tahu', 'tempe']), I('tahu'), M('kangkung', 'Rebus sayuran sebentar', 'rebus'), U(['kacang', 'gula', 'cabai'])], plat: [['lontong', -95, -70, 1.3], ['kangkung', 55, -105, 1.5], ['tauge', 120, 20, 1.3], ['tahu', -125, 55, 1.2], ['tempe', 60, 115, 1.1], ['telurr', -45, 125, 1], ['saus', 0, 0, 1.7]] },
    { id: 'urap', n: 'Urap Sayur', asal: 'Jawa', wadah: 'tampah', gizi: 'Serat · Vitamin', langkah: [P(['bayam', 'kacangpanjang', 'tauge', 'kelapa', 'cabai', 'bawang']), I('kacangpanjang'), U(['cabai', 'bawang', 'putih']), M('urap', 'Kukus bumbu kelapa', 'kukus'), A(['urap', 'bayam', 'tauge'], 'Campur sayur dengan bumbu urap', '#9fbf5a', 'baskom')], plat: [['bayam', -90, -70, 1.6], ['kacangpanjang', 85, -80, 1.5], ['tauge', -80, 80, 1.5], ['wortel', 95, 60, 1.1], ['urap', 0, 0, 1.8], ['telurr', 20, 120, 0.9]] },
    { id: 'asem', n: 'Sayur Asem', asal: 'Jakarta dan Sunda', wadah: 'mangkuk', gizi: 'Serat · Vitamin C', langkah: [P(['jagung', 'labu', 'kacangpanjang', 'asam', 'lengkuas', 'salam']), I('labu'), I('jagung', 3), U(['bawang', 'cabai', 'asam']), A(['jagung', 'labu', 'kacangpanjang'], 'Aduk sayur di panci', '#c98a3c', 'panci'), T('Tuang air asam sampai garis', '#c98a3c', 'kuahasem')], plat: [['kuahasem', 0, 0, 4.6], ['jagung', -70, -45, 1.5], ['labu', 70, -40, 1.2], ['kacangpanjang', 10, 65, 1.4], ['tomat', -80, 75, 0.8], ['cabai', 65, 80, 0.8]] },
    { id: 'bening', n: 'Sayur Bening Bayam', asal: 'Jawa', wadah: 'mangkuk', gizi: 'Zat besi · Vitamin A', langkah: [P(['bayam', 'jagung', 'wortel', 'bawang', 'salam', 'jahe']), I('wortel', 5), I('bawang', 3), M('bayam', 'Rebus bayam, angkat selagi hijau', 'rebus'), T('Tuang kuah bening sampai garis', '#cfe3a4', 'kuahbening')], plat: [['kuahbening', 0, 0, 4.6], ['bayam', -60, -45, 1.7], ['jagung', 70, -25, 1.4], ['wortel', -30, 75, 1.1], ['bawang', 60, 80, 0.6]] },
    { id: 'soto', n: 'Soto Ayam', asal: 'Lamongan', wadah: 'mangkuk', gizi: 'Protein · Rempah', langkah: [P(['ayam', 'kunyit', 'serai', 'jahe', 'tauge', 'telurr']), U(['kunyit', 'putih', 'jahe']), I('kol'), A(['ayam', 'serai', 'salam'], 'Aduk kuah soto', '#eaa914', 'panci'), T('Tuang kuah sampai garis', '#eaa914', 'kuah')], plat: [['kuah', 0, 0, 4.6], ['suwir', -60, -25, 1.6], ['telurr', 75, -35, 1.2], ['tauge', 20, 75, 1.2], ['tomat', -85, 70, 0.8], ['seledri', 5, -90, 0.9], ['jeruk', 95, 65, 0.7]] },
    { id: 'papeda', n: 'Papeda & Gohu Ikan', asal: 'Maluku dan Papua', wadah: 'tanah', gizi: 'Protein ikan · Karbohidrat', langkah: [P(['adonan', 'ikan', 'jeruk', 'kemangi', 'rawit', 'bawang']), I('ikan'), I('bawang', 3), A(['adonan'], 'Aduk sagu sampai bening', '#dde9e8', 'baskom'), A(['gohu', 'kemangi', 'jeruk'], 'Aduk gohu ikan dengan jeruk', '#d96a5a', 'baskom')], plat: [['sagu', -70, -10, 2], ['gohu', 80, 20, 1.8], ['kemangi', 0, -110, 1], ['jeruk', 50, 110, 0.8], ['rawit', -80, 100, 0.8]] },
    { id: 'kolak', n: 'Kolak Pisang Ubi', asal: 'Nusantara', wadah: 'mangkuk', gizi: 'Kalium · Energi', langkah: [P(['pisang', 'ubi', 'santan', 'gula', 'pandan']), I('pisang', 5), I('ubi'), A(['pisang', 'ubi', 'pandan'], 'Aduk kolak di panci', '#b8763a', 'panci'), T('Tuang kuah santan gula', '#c98d55', 'kuahkolak')], plat: [['kuahkolak', 0, 0, 4.6], ['pisang', -60, -30, 1.6], ['ubi', 70, -10, 1.5], ['pandan', 0, 85, 1]] },
    { id: 'rawon', n: 'Rawon', asal: 'Jawa Timur', wadah: 'mangkuk', gizi: 'Protein · Zat besi', langkah: [P(['daging', 'kluwek', 'serai', 'lengkuas', 'salam', 'tauge']), I('daging'), U(['kluwek', 'bawang', 'putih']), A(['dagingm', 'serai', 'salam'], 'Aduk rawon di panci', '#3b2a20', 'panci'), T('Tuang kuah hitam sampai garis', '#3b2a20', 'kuahrawon')], plat: [['kuahrawon', 0, 0, 4.6], ['dagingm', -55, -25, 1.6], ['telurr', 75, -30, 1.1], ['tauge', 20, 75, 1.1], ['sambal', -85, 70, 0.8]] },
    { id: 'rendang', n: 'Rendang', asal: 'Minangkabau', wadah: 'piring', gizi: 'Protein · Rempah', langkah: [P(['daging', 'santan', 'cabai', 'serai', 'lengkuas', 'kunyit']), I('daging'), U(['cabai', 'bawang', 'putih']), A(['daging', 'serai', 'salam'], 'Aduk terus sampai bumbu mengering', '#7a3516'), M('dagingm', 'Masak dengan api kecil', 'rebus')], plat: [['nasi', -75, -30, 1.7], ['dagingm', 65, 10, 1.9], ['timun', -60, 90, 0.9], ['salam', 60, -90, 0.8]] },
    { id: 'gulai', n: 'Gulai Ayam', asal: 'Sumatra Barat', wadah: 'mangkuk', gizi: 'Protein · Rempah', langkah: [P(['ayam', 'santan', 'kunyit', 'serai', 'cabai', 'salam']), U(['kunyit', 'cabai', 'bawang']), A(['ayam', 'serai', 'salam'], 'Aduk gulai agar santan tidak pecah', '#e08a1c', 'panci'), T('Tuang kuah gulai', '#e08a1c', 'kuah')], plat: [['kuah', 0, 0, 4.6], ['ayam', -30, -10, 2.2], ['salam', 60, -60, 0.9], ['cabai', 60, 60, 0.8]] },
    { id: 'juhu', n: 'Juhu Singkah', asal: 'Dayak, Kalimantan Tengah', wadah: 'mangkuk', gizi: 'Serat · Protein ikan', langkah: [P(['rotan', 'ikan', 'serai', 'kunyit', 'tomat', 'lengkuas']), I('rotan', 5), I('ikan'), U(['kunyit', 'bawang', 'putih']), T('Tuang kuah sampai garis', '#d08f3a', 'kuahasem')], plat: [['kuahasem', 0, 0, 4.6], ['rotan', -55, -25, 1.7], ['ikanm', 65, 10, 1.5], ['tomat', -30, 80, 0.8], ['cabai', 50, -80, 0.8]] },
    { id: 'cincane', n: 'Ayam Cincane', asal: 'Samarinda', wadah: 'piring', gizi: 'Protein · Rempah', langkah: [P(['ayam', 'santan', 'gula', 'serai', 'cabai', 'bawang']), U(['cabai', 'bawang', 'putih']), A(['ayam', 'serai'], 'Lumuri ayam dengan bumbu merah', '#c23a1c', 'baskom'), M('ayam', 'Bakar ayam sampai matang', 'bara')], plat: [['ayamg', -30, -25, 2.5], ['sambal', 90, 50, 1.2], ['timun', -80, 95, 1], ['kemangi', 60, -80, 1]] },
    { id: 'binte', n: 'Binte Biluhuta', asal: 'Gorontalo', wadah: 'mangkuk', gizi: 'Serat · Protein ikan', langkah: [P(['jagung', 'ikan', 'kelapa', 'kemangi', 'jeruk', 'rawit']), I('jagung', 5), I('ikan'), A(['jagung', 'suwir', 'kemangi'], 'Aduk sup jagung', '#e9c46a', 'panci'), T('Tuang kuah bening sampai garis', '#cfe3a4', 'kuahbening')], plat: [['kuahbening', 0, 0, 4.6], ['jagung', -55, -25, 1.6], ['suwir', 65, 0, 1.4], ['kemangi', 0, 70, 1], ['jeruk', 80, 75, 0.7]] },
    { id: 'gethuk', n: 'Gethuk', asal: 'Magelang', wadah: 'tampah', gizi: 'Karbohidrat · Serat', langkah: [P(['singkong', 'gula', 'kelapa', 'pandan']), I('singkong'), M('singkong', 'Kukus singkong sampai empuk', 'kukus'), U(['singkong', 'gula']), L('Gulung adonan gethuk')], plat: [['gethuk', -70, -30, 1.7], ['gethuk', 70, 30, 1.7], ['kelapa', 60, -80, 1], ['pandan', -80, 85, 1]] },
    { id: 'pepes', n: 'Pepes Ikan', asal: 'Sunda', wadah: 'tanah', gizi: 'Protein · Omega-3 · Tanpa minyak', langkah: [P(['ikan', 'kunyit', 'kemangi', 'serai', 'tomat', 'pandan']), U(['kunyit', 'bawang', 'cabai']), I('tomat'), A(['ikan', 'kemangi', 'tomat'], 'Lumuri ikan dengan bumbu', '#e3a83c', 'baskom'), M('pepes', 'Kukus pepes sampai matang', 'kukus')], plat: [['pepes', -55, -45, 2], ['pepes', 45, 35, 2], ['nasi', 90, -85, 1.2], ['timun', -105, 85, 1], ['kemangi', 20, 115, 1], ['sambal', -105, -95, 0.9]] },
    { id: 'lilit', n: 'Sate Lilit Ikan', asal: 'Bali', wadah: 'tampah', gizi: 'Protein · Omega-3', langkah: [P(['ikan', 'serai', 'kelapa', 'kunyit', 'jeruk', 'bawang']), I('ikan'), U(['kunyit', 'bawang', 'cabai']), L('Lilitkan adonan ikan ke batang serai'), M('satelilit', 'Bakar sate lilit, jangan gosong', 'bara')], plat: [['satelilit', -30, -35, 2.3], ['nasi', 95, -85, 1.2], ['sambal', 100, 70, 1.1], ['jeruk', -25, 110, 0.9], ['kemangi', -110, 75, 1], ['timun', 25, 125, 0.8]] },
    { id: 'ayam', n: 'Ayam Bakar Taliwang', asal: 'Lombok', wadah: 'tanah', gizi: 'Protein · Lalapan segar', langkah: [P(['ayam', 'cabai', 'rawit', 'bawang', 'tomat', 'jeruk']), U(['cabai', 'rawit', 'bawang']), A(['ayam', 'tomat'], 'Lumuri ayam dengan bumbu', '#cc2a16', 'baskom'), M('ayam', 'Bakar ayam sampai matang', 'bara')], plat: [['ayamg', -35, -30, 2.5], ['sambal', 95, 55, 1.3], ['kangkung', 95, -85, 1.2], ['timun', -110, 90, 1], ['kemangi', -5, 115, 1], ['tomat', -125, -75, 0.8]] },
    { id: 'bubur', n: 'Bubur Manado', asal: 'Sulawesi Utara', wadah: 'mangkuk', gizi: 'Serat · Vitamin A', langkah: [P(['nasimerah', 'labu', 'jagung', 'bayam', 'kemangi', 'serai']), I('labu'), I('bayam', 3), A(['labu', 'jagung', 'nasimerah'], 'Aduk bubur sampai lembut', '#eeb647', 'panci'), T('Tuang bubur sampai garis', '#eeb647', 'bubur')], plat: [['bubur', 0, 0, 4.6], ['bayam', -60, -40, 1.2], ['jagung', 70, -30, 1.1], ['kemangi', 0, 60, 1], ['sambal', 75, 70, 0.8], ['ikanm', -60, 70, 0.9]] },
    { id: 'rujak', n: 'Rujak Buah', asal: 'Nusantara', wadah: 'tampah', gizi: 'Vitamin C · Serat', langkah: [P(['mangga', 'nanas', 'pepaya', 'apel', 'stroberi', 'asam']), I('mangga'), I('apel'), I('nanas', 5), U(['gula', 'asam', 'rawit'])], plat: [['mangga', -100, -60, 1.3], ['nanas', 0, -110, 1.3], ['pepaya', 105, -55, 1.4], ['apel', 105, 75, 1.2], ['stroberi', -105, 75, 1.2], ['bumburujak', 0, 30, 1.6]] },
    { id: 'tumpeng', n: 'Tumpeng Gizi Seimbang', asal: 'Jawa', wadah: 'tampah', gizi: 'Karbohidrat · Protein · Sayur', langkah: [P(['nasi', 'kunyit', 'salam', 'ayam', 'tempe', 'kacangpanjang']), U(['kunyit', 'bawang', 'putih']), A(['nasi', 'salam', 'pandan'], 'Aduk nasi dengan air kunyit', '#ffcf24', 'wajan'), M('tumpeng', 'Kukus nasi kuning', 'kukus'), I('tempe')], plat: [['tumpeng', 0, -30, 2.7], ['ayamg', -125, 40, 1.2], ['tempe', 125, 35, 1.1], ['telurr', -65, 115, 0.9], ['urap', 65, 115, 1.2], ['timun', 130, -70, 0.9], ['kangkung', -130, -65, 1.1]] },
    { id: 'tempoyak', n: 'Tempoyak Ikan Patin', asal: 'Jambi', wadah: 'mangkuk', gizi: 'Protein ikan', langkah: [P(['ikan', 'tempoyak', 'serai', 'kunyit', 'cabai', 'kemangi']), I('ikan'), U(['cabai', 'bawang', 'kunyit']), A(['ikan', 'serai'], 'Aduk masakan di panci', '#eaa914', 'panci'), T('Tuang kuah sampai garis', '#eaa914', 'kuah')], plat: [['kuah', 0, 0, 4.6], ['ikanm', -50, -15, 1.7], ['tempoyak', 70, 30, 1.2], ['cabai', 20, -85, 0.8], ['kemangi', -40, 85, 0.9]] },
    { id: 'pindang', n: 'Pindang Patin', asal: 'Palembang', wadah: 'mangkuk', gizi: 'Protein ikan · Vitamin C', langkah: [P(['ikan', 'nanas', 'tomat', 'serai', 'cabai', 'kemangi']), I('nanas'), U(['cabai', 'bawang', 'kunyit']), A(['ikan', 'nanas', 'tomat'], 'Aduk masakan di panci', '#d08f3a', 'panci'), T('Tuang kuah sampai garis', '#d08f3a', 'kuahasem')], plat: [['kuahasem', 0, 0, 4.6], ['ikanm', -50, -15, 1.7], ['nanas', 70, 30, 1.2], ['cabai', 20, -85, 0.8], ['kemangi', -40, 85, 0.9]] },
    { id: 'palubasa', n: 'Pallubasa', asal: 'Makassar', wadah: 'mangkuk', gizi: 'Protein · Zat besi', langkah: [P(['daging', 'kelapa', 'serai', 'lengkuas', 'telurr', 'salam']), I('daging'), U(['cabai', 'bawang', 'kunyit']), A(['dagingm', 'serai'], 'Aduk masakan di panci', '#3b2a20', 'panci'), T('Tuang kuah sampai garis', '#3b2a20', 'kuahrawon')], plat: [['kuahrawon', 0, 0, 4.6], ['dagingm', -50, -15, 1.7], ['telurr', 70, 30, 1.2], ['cabai', 20, -85, 0.8], ['kemangi', -40, 85, 0.9]] },
    { id: 'bau', n: 'Bau Peapi', asal: 'Mamuju', wadah: 'mangkuk', gizi: 'Protein ikan · Vitamin C', langkah: [P(['ikan', 'mangga', 'bawang', 'cabai', 'kunyit', 'tomat']), I('mangga'), U(['cabai', 'bawang', 'kunyit']), A(['ikan', 'mangga', 'bawang'], 'Aduk masakan di panci', '#eaa914', 'panci'), T('Tuang kuah sampai garis', '#eaa914', 'kuah')], plat: [['kuah', 0, 0, 4.6], ['ikanm', -50, -15, 1.7], ['mangga', 70, 30, 1.2], ['cabai', 20, -85, 0.8], ['kemangi', -40, 85, 0.9]] },
    { id: 'pala', n: 'Ikan Kuah Pala Banda', asal: 'Ambon', wadah: 'mangkuk', gizi: 'Protein ikan · Rempah', langkah: [P(['ikan', 'pala', 'tomat', 'serai', 'jeruk', 'cabai']), I('pala'), U(['cabai', 'bawang', 'kunyit']), A(['ikan', 'pala', 'tomat'], 'Aduk masakan di panci', '#d08f3a', 'panci'), T('Tuang kuah sampai garis', '#d08f3a', 'kuahasem')], plat: [['kuahasem', 0, 0, 4.6], ['ikanm', -50, -15, 1.7], ['pala', 70, 30, 1.2], ['cabai', 20, -85, 0.8], ['kemangi', -40, 85, 0.9]] },
    { id: 'betutu', n: 'Ayam Betutu', asal: 'Bali', wadah: 'tanah', gizi: 'Protein · Rempah', langkah: [P(['ayam', 'serai', 'kunyit', 'jahe', 'cabai', 'salam']), I('bawang'), U(['cabai', 'bawang', 'kunyit']), A(['ayam', 'serai'], 'Lumuri ayam dengan bumbu genep', '#d9821c', 'baskom'), M('ayam', 'Kukus ayam sampai empuk', 'kukus')], plat: [['ayamg', -25, -20, 2.6], ['kacangpanjang', 90, 60, 1.2], ['sambal', -90, 80, 1]] },
    { id: 'choipan', n: 'Choi Pan', asal: 'Pontianak', wadah: 'piring', gizi: 'Serat · Karbohidrat', langkah: [P(['adonan', 'bengkuang', 'putih', 'seledri', 'cabai', 'jahe']), I('bengkuang'), L('Bungkus isian dengan kulit tipis'), M('choipan', 'Kukus choi pan', 'kukus')], plat: [['choipan', -65, -35, 1.7], ['choipan', 60, 35, 1.7], ['sambal', 80, -80, 0.9]] },
    { id: 'soka', n: 'Kepiting Soka Goreng', asal: 'Pesisir Nusantara', wadah: 'piring', gizi: 'Protein · Kalsium', langkah: [P(['kepiting', 'adonan', 'putih', 'jeruk', 'timun', 'cabai']), I('putih'), A(['kepiting', 'adonan'], 'Balur kepiting dengan tepung', '#e6cfa0', 'baskom'), M('kepiting', 'Goreng sampai renyah', 'rebus')], plat: [['kepiting', -20, -15, 2.6], ['jeruk', 95, 60, 0.9], ['timun', -90, 85, 1], ['sambal', 90, -70, 1]] },
    { id: 'woku', n: 'Ayam Woku', asal: 'Manado', wadah: 'tanah', gizi: 'Protein · Rempah', langkah: [P(['ayam', 'kemangi', 'serai', 'tomat', 'cabai', 'kunyit']), I('tomat'), U(['cabai', 'bawang', 'kunyit']), A(['ayam', 'kemangi', 'tomat'], 'Masak ayam dengan bumbu woku', '#e3a21c'), M('ayam', 'Ungkep sampai meresap', 'rebus')], plat: [['ayamg', -30, -15, 2.3], ['kemangi', 70, -50, 1.2], ['tomat', 65, 55, 1], ['cabai', -60, 80, 0.9]] },
    { id: 'bulayak', n: 'Sate Bulayak', asal: 'Mataram', wadah: 'tampah', gizi: 'Protein · Karbohidrat', langkah: [P(['daging', 'kacang', 'santan', 'lontong', 'cabai', 'bawang']), I('daging'), U(['kacang', 'cabai', 'bawang']), L('Tusuk daging ke lidi'), M('sate', 'Bakar sate, jangan gosong', 'bara')], plat: [['sate', -40, -20, 2.2], ['lontong', 95, -60, 1.3], ['saus', 60, 80, 1.4]] },
    { id: 'sagusep', n: 'Sagu Sep', asal: 'Merauke', wadah: 'tampah', gizi: 'Karbohidrat · Protein', langkah: [P(['adonan', 'kelapa', 'daging', 'pandan', 'salam', 'bawang']), I('daging'), A(['adonan', 'kelapa', 'dagingm'], 'Campur sagu, kelapa, dan daging', '#d8c49a', 'baskom'), M('pepes', 'Panggang bungkusan di atas bara', 'bara')], plat: [['sagupotong', 0, -60, 1.5], ['sagupotong', -105, 60, 1.5], ['sagupotong', 105, 60, 1.5]] },
  ];

  // Mirror Dapur Nusantara plate scaling so items look generous on plates
  const RECIPES = RAW_RECIPES.map((r) => {
    const scaledPlat = r.plat.map((p) => {
      const next = [...p];
      if (next[3] < 4) {
        next[3] *= next[0] === 'tumpeng' ? 1.1 : 1.32;
      }
      return next;
    });
    return {
      ...r,
      plat: scaledPlat,
      desk: DESK[r.id] || '',
      hias: HIAS[r.id] || [],
      dishArtKey: r.id === 'ayam' ? 'cincane' : r.id,
      rewardPoints: 20, // multiplied by stars (20/40/60)
      rewardCoins: 15,  // multiplied by stars (15/30/45)
    };
  });

  const RECIPE_MAP = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

  function getRecipeRequiredIngredients(recipe) {
    if (!recipe || !Array.isArray(recipe.langkah)) return [];
    const pickStep = recipe.langkah.find((s) => s && s.t === 'pilih' && Array.isArray(s.b));
    if (!pickStep) return [];
    return [...new Set(pickStep.b)];
  }

  function getStock(inventory, id) {
    if (!inventory || typeof inventory[id] !== 'number' || !Number.isFinite(inventory[id])) {
      return 0;
    }
    return Math.max(0, Math.floor(inventory[id]));
  }

  function getMissingIngredients(recipe, inventory) {
    const reqs = getRecipeRequiredIngredients(recipe);
    const missing = [];
    for (const id of reqs) {
      if (getStock(inventory, id) < 1) {
        const info = INGREDIENT_MAP[id];
        if (info) {
          missing.push({ id: info.id, name: info.name, buyPrice: info.buyPrice });
        }
      }
    }
    return missing;
  }

  function canCookRecipe(recipe, inventory) {
    const reqs = getRecipeRequiredIngredients(recipe);
    return reqs.length > 0 && reqs.every((id) => getStock(inventory, id) >= 1);
  }

  function getSellableHarvest(inventory) {
    const list = [];
    for (const crop of GARDEN_CROPS) {
      const qty = getStock(inventory, crop.id);
      if (qty > 0) {
        list.push({
          id: crop.id,
          name: crop.name,
          qty,
          sellPrice: crop.sellPrice,
          artKey: crop.artKey,
        });
      }
    }
    return list;
  }

  function sellCrop(state, cropId, qty) {
    const crop = VEGETABLE_MAP[cropId];
    if (!crop) return { ok: false, earnedCoins: 0, soldQty: 0, reason: 'not_plantable' };
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, earnedCoins: 0, soldQty: 0, reason: 'invalid_qty' };
    }
    if (!state.inventory) state.inventory = {};
    const have = getStock(state.inventory, cropId);
    if (have < qty) {
      return { ok: false, earnedCoins: 0, soldQty: 0, reason: 'insufficient_stock' };
    }
    const earnedCoins = crop.sellPrice * qty;
    state.inventory[cropId] = have - qty;
    state.coins = Math.max(0, Math.floor(state.coins || 0)) + earnedCoins;
    return { ok: true, earnedCoins, soldQty: qty };
  }

  function buyIngredient(state, ingredientId, qty) {
    const item = INGREDIENT_MAP[ingredientId];
    if (!item) return { ok: false, spentCoins: 0, reason: 'unknown_ingredient' };
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, spentCoins: 0, reason: 'invalid_qty' };
    }
    const totalCost = item.buyPrice * qty;
    const currentCoins = Math.max(0, Math.floor(state.coins || 0));
    if (currentCoins < totalCost) {
      return { ok: false, spentCoins: 0, reason: 'insufficient_coins' };
    }
    if (!state.inventory) state.inventory = {};
    state.coins = currentCoins - totalCost;
    state.inventory[ingredientId] = getStock(state.inventory, ingredientId) + qty;
    return { ok: true, spentCoins: totalCost };
  }

  function buyMissingForRecipe(state, recipeId) {
    const recipe = RECIPE_MAP[recipeId];
    if (!recipe) {
      return { ok: false, boughtIds: [], spentCoins: 0, reason: 'unknown_recipe' };
    }
    if (!state.inventory) state.inventory = {};
    const missing = getMissingIngredients(recipe, state.inventory);
    if (missing.length === 0) {
      return { ok: true, boughtIds: [], spentCoins: 0 };
    }
    const totalCost = missing.reduce((sum, item) => sum + item.buyPrice, 0);
    const currentCoins = Math.max(0, Math.floor(state.coins || 0));
    if (currentCoins < totalCost) {
      return { ok: false, boughtIds: [], spentCoins: 0, reason: 'insufficient_coins' };
    }
    state.coins = currentCoins - totalCost;
    const boughtIds = [];
    for (const item of missing) {
      state.inventory[item.id] = getStock(state.inventory, item.id) + 1;
      boughtIds.push(item.id);
    }
    return { ok: true, boughtIds, spentCoins: totalCost };
  }

  function consumeRecipeIngredients(state, recipeId) {
    const recipe = RECIPE_MAP[recipeId];
    if (!recipe) return { ok: false, consumedIds: [] };
    if (!state.inventory) state.inventory = {};
    const reqs = getRecipeRequiredIngredients(recipe);
    if (!reqs.every((id) => getStock(state.inventory, id) >= 1)) {
      return { ok: false, consumedIds: [] };
    }
    for (const id of reqs) {
      state.inventory[id] = Math.max(0, getStock(state.inventory, id) - 1);
    }
    return { ok: true, consumedIds: reqs };
  }

  function createEmptyPlots() {
    return Array.from({ length: PLOT_COUNT }, () => ({
      vegId: null,
      stage: 0,
      watered: false,
      growTimer: 0,
    }));
  }

  function sanitizePlots(rawPlots) {
    const plots = createEmptyPlots();
    if (!Array.isArray(rawPlots)) return plots;
    for (let i = 0; i < Math.min(PLOT_COUNT, rawPlots.length); i++) {
      const p = rawPlots[i];
      if (p && typeof p.vegId === 'string' && VEGETABLE_MAP[p.vegId]) {
        plots[i] = {
          vegId: p.vegId,
          stage: Number.isInteger(p.stage) ? Math.max(0, Math.min(3, p.stage)) : 0,
          watered: Boolean(p.watered),
          growTimer: typeof p.growTimer === 'number' && Number.isFinite(p.growTimer) ? Math.max(0, p.growTimer) : 0,
        };
      }
    }
    return plots;
  }

  function sanitizeInventory(rawInv) {
    const inv = {};
    if (!rawInv || typeof rawInv !== 'object') return inv;
    for (const [id, val] of Object.entries(rawInv)) {
      if (INGREDIENT_MAP[id] && typeof val === 'number' && Number.isFinite(val) && val > 0) {
        inv[id] = Math.floor(val);
      }
    }
    return inv;
  }

  function sanitizeRecipeStars(rawStars) {
    const stars = {};
    if (!rawStars || typeof rawStars !== 'object') return stars;
    for (const [id, val] of Object.entries(rawStars)) {
      if (RECIPE_MAP[id] && Number.isInteger(val) && val >= 1 && val <= 3) {
        stars[id] = val;
      }
    }
    return stars;
  }

  function migrateState(savedV2, legacyV1) {
    const source = savedV2 && typeof savedV2 === 'object' ? savedV2 : legacyV1 && typeof legacyV1 === 'object' ? legacyV1 : null;
    const isV2 = Boolean(savedV2 && typeof savedV2 === 'object');

    const points =
      source && typeof source.points === 'number' && Number.isFinite(source.points) && source.points >= 0
        ? Math.floor(source.points)
        : 0;
    const coins =
      isV2 && typeof savedV2.coins === 'number' && Number.isFinite(savedV2.coins) && savedV2.coins >= 0
        ? Math.floor(savedV2.coins)
        : INITIAL_COINS;

    const harvestedIds =
      source && Array.isArray(source.harvestedIds)
        ? [...new Set(source.harvestedIds.filter((id) => typeof id === 'string' && VEGETABLE_MAP[id]))]
        : [];

    let missionIds =
      source && Array.isArray(source.missionIds)
        ? source.missionIds.filter((id) => typeof id === 'string' && VEGETABLE_MAP[id])
        : [];
    missionIds = [...new Set(missionIds)];
    if (missionIds.length !== 3) {
      missionIds = generatePlateMission();
    }

    const missionCompletedIds =
      source && Array.isArray(source.missionCompletedIds)
        ? [...new Set(source.missionCompletedIds.filter((id) => missionIds.includes(id)))]
        : [];

    return {
      version: 2,
      points,
      coins,
      plots: sanitizePlots(source ? source.plots : null),
      harvestedIds,
      inventory: isV2 ? sanitizeInventory(savedV2.inventory) : {},
      missionIds,
      missionCompletedIds,
      recipeStars: isV2 ? sanitizeRecipeStars(savedV2.recipeStars) : {},
    };
  }

  root.KebunGizi = Object.assign(root.KebunGizi || {}, {
    INITIAL_COINS,
    INGREDIENTS,
    INGREDIENT_MAP,
    BELANJA_POOL,
    RECIPES,
    RECIPE_MAP,
    getRecipeRequiredIngredients,
    getMissingIngredients,
    canCookRecipe,
    getSellableHarvest,
    sellCrop,
    buyIngredient,
    buyMissingForRecipe,
    consumeRecipeIngredients,
    migrateState,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
