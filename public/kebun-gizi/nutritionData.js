(function (root) {
  'use strict';

  const GARDEN_CROPS = [
    // 8 Sayuran Nusantara
    {
      id: 'bayam',
      name: 'Bayam',
      category: 'sayur',
      sproutType: 'leafy',
      accent: '#3b9a4a',
      points: 20,
      sellPrice: 15,
      buyPrice: 25,
      artKey: 'spinach',
      nutrients: ['Zat Besi', 'Folat', 'Serat', 'Kalsium'],
      benefit:
        'Membantu tubuh membentuk sel darah merah sehingga anak tetap bertenaga saat belajar dan bermain.',
      tip: 'Masak menjadi Sayur Bening Bayam, Urap Sayur, atau Bubur Manado bersama lauk berprotein.',
    },
    {
      id: 'kangkung',
      name: 'Kangkung',
      category: 'sayur',
      sproutType: 'leafy',
      accent: '#2f8a35',
      points: 20,
      sellPrice: 15,
      buyPrice: 25,
      artKey: 's_kangkung',
      nutrients: ['Vitamin A', 'Zat Besi', 'Serat'],
      benefit:
        'Membantu menjaga kesehatan mata serta mendukung pencernaan tetap lancar setiap hari.',
      tip: 'Rebus sebentar agar tetap renyah untuk Gado-Gado, Pecel, atau lalapan Ayam Taliwang.',
    },
    {
      id: 'wortel',
      name: 'Wortel',
      category: 'sayur',
      sproutType: 'stalk',
      accent: '#ff7d26',
      points: 20,
      sellPrice: 18,
      buyPrice: 28,
      artKey: 'carrot',
      nutrients: ['Vitamin A (Beta-karoten)', 'Serat', 'Kalium'],
      benefit:
        'Membantu menjaga kesehatan mata agar tetap tajam dan mendukung daya tahan tubuh anak.',
      tip: 'Iris wortel segar untuk campuran Sayur Bening Bayam atau camilan renyah tanpa gula tambahan.',
    },
    {
      id: 'tomat',
      name: 'Tomat',
      category: 'sayur',
      sproutType: 'vine',
      accent: '#e83b3b',
      points: 20,
      sellPrice: 18,
      buyPrice: 28,
      artKey: 'tomato',
      nutrients: ['Likopen', 'Vitamin C', 'Air Alami'],
      benefit:
        'Membantu melindungi sel-sel tubuh tetap sehat dan menyegarkan berbagai masakan rumahan.',
      tip: 'Tambahkan potongan tomat segar ke Pepes Ikan, Ayam Woku, atau Pindang Patin tanpa saus botolan manis.',
    },
    {
      id: 'jagung',
      name: 'Jagung',
      category: 'sayur',
      sproutType: 'stalk',
      accent: '#f5b82e',
      points: 25,
      sellPrice: 20,
      buyPrice: 30,
      artKey: 'corn',
      nutrients: ['Karbohidrat Kompleks', 'Serat', 'Vitamin B'],
      benefit:
        'Memberikan energi bertahap untuk aktivitas bermain tanpa membuat gula darah naik terlalu cepat.',
      tip: 'Nikmati jagung manis dalam Sayur Asem, Binte Biluhuta, Sayur Bening, atau Bubur Manado.',
    },
    {
      id: 'labu',
      name: 'Labu Siam',
      category: 'sayur',
      sproutType: 'vine',
      accent: '#8cb84c',
      points: 25,
      sellPrice: 20,
      buyPrice: 30,
      artKey: 's_labu',
      nutrients: ['Serat', 'Folat', 'Vitamin C', 'Kalium'],
      benefit:
        'Kaya air dan serat yang membantu perut terasa kenyang lebih lama serta menjaga pencernaan.',
      tip: 'Potong dadu labu siam untuk Sayur Asem segar atau campuran lembut Bubur Manado.',
    },
    {
      id: 'kacangpanjang',
      name: 'Kacang Panjang',
      category: 'sayur',
      sproutType: 'vine',
      accent: '#4f9c2e',
      points: 20,
      sellPrice: 18,
      buyPrice: 28,
      artKey: 's_kacangpanjang',
      nutrients: ['Serat', 'Protein Nabati', 'Vitamin C'],
      benefit:
        'Membantu pertumbuhan anak dan memberi tekstur renyah penuh serat di setiap piring makan.',
      tip: 'Padukan kacang panjang dengan kelapa parut berbumbu pada Urap Sayur atau Sayur Asem.',
    },
    {
      id: 'timun',
      name: 'Timun',
      category: 'sayur',
      sproutType: 'vine',
      accent: '#3f8f3a',
      points: 20,
      sellPrice: 15,
      buyPrice: 25,
      artKey: 's_timun',
      nutrients: ['Air Alami', 'Kalium', 'Serat'],
      benefit:
        'Membantu menjaga tubuh tetap segar dan terhidrasi saat cuaca panas maupun setelah bermain.',
      tip: 'Sajikan irisan timun segar sebagai pendamping lauk bakar, Rendang, atau Tumpeng Gizi Seimbang.',
    },

    // 6 Bumbu & Daun Aromatik Nusantara
    {
      id: 'cabai',
      name: 'Cabai Merah',
      category: 'bumbu',
      sproutType: 'vine',
      accent: '#dc2a1c',
      points: 20,
      sellPrice: 16,
      buyPrice: 25,
      artKey: 's_cabai',
      nutrients: ['Vitamin C', 'Vitamin A', 'Antioksidan'],
      benefit:
        'Memberi warna alami cerah dan aroma sedap pada masakan Nusantara sehingga tidak perlu banyak garam.',
      tip: 'Untuk anak-anak, buang bijinya dan gunakan secukupnya agar masakan harum tanpa terlalu pedas.',
    },
    {
      id: 'bawang',
      name: 'Bawang Merah',
      category: 'bumbu',
      sproutType: 'stalk',
      accent: '#b23a6e',
      points: 20,
      sellPrice: 16,
      buyPrice: 25,
      artKey: 's_bawang',
      nutrients: ['Antioksidan Quercetin', 'Serat Prebiotik', 'Vitamin C'],
      benefit:
        'Mendukung bakteri baik di usus dan menambah rasa gurih alami pada masakan keluarga.',
      tip: 'Iris tipis bawang merah untuk Sayur Bening, Urap Sayur, dan bumbu halus khas Nusantara.',
    },
    {
      id: 'kemangi',
      name: 'Daun Kemangi',
      category: 'bumbu',
      sproutType: 'leafy',
      accent: '#3c9a3e',
      points: 20,
      sellPrice: 14,
      buyPrice: 22,
      artKey: 's_kemangi',
      nutrients: ['Vitamin K', 'Vitamin A', 'Minyak Atsiri Alami'],
      benefit:
        'Aromanya yang wangi segar membuat anak lebih lahap makan ikan dan sayur bergizi.',
      tip: 'Masukkan daun kemangi sesaat sebelum diangkat pada Pepes Ikan, Ayam Woku, dan Bubur Manado.',
    },
    {
      id: 'serai',
      name: 'Serai',
      category: 'bumbu',
      sproutType: 'stalk',
      accent: '#9dbd5a',
      points: 20,
      sellPrice: 15,
      buyPrice: 22,
      artKey: 's_serai',
      nutrients: ['Antioksidan', 'Zat Besi', 'Aroma Sitral Alami'],
      benefit:
        'Memberi wangi segar alami pada kuah dan olahan ikan agar lezat tanpa penyedap berlebihan.',
      tip: 'Batang serai harum sekali dipakai pada Soto Ayam, Sate Lilit Bali, dan Pepes Ikan.',
    },
    {
      id: 'kunyit',
      name: 'Kunyit',
      category: 'bumbu',
      sproutType: 'stalk',
      accent: '#e9940c',
      points: 25,
      sellPrice: 18,
      buyPrice: 26,
      artKey: 's_kunyit',
      nutrients: ['Kurkumin', 'Antioksidan Alami', 'Mangan'],
      benefit:
        'Memberi warna kuning keemasan alami sekaligus membantu menjaga daya tahan tubuh.',
      tip: 'Gunakan kunyit segar untuk Soto Ayam, Nasi Kuning Tumpeng, Pepes Ikan, dan Ayam Betutu.',
    },
    {
      id: 'jahe',
      name: 'Jahe',
      category: 'bumbu',
      sproutType: 'stalk',
      accent: '#d9b36c',
      points: 25,
      sellPrice: 18,
      buyPrice: 26,
      artKey: 's_jahe',
      nutrients: ['Gingerol', 'Antioksidan', 'Kalium'],
      benefit:
        'Menghangatkan tubuh saat cuaca dingin dan membantu perut terasa lebih nyaman.',
      tip: 'Tambahkan sedikit jahe segar pada kuah Soto Ayam, Sayur Bening, atau Ayam Betutu.',
    },
  ];

  const VEGETABLES = GARDEN_CROPS;
  const VEGETABLE_MAP = Object.fromEntries(GARDEN_CROPS.map((v) => [v.id, v]));

  const QUIZ_QUESTIONS = [
    {
      question: 'Sayuran berwarna oranye yang kaya Vitamin A untuk kesehatan mata adalah...',
      options: ['Timun', 'Wortel', 'Serai'],
      answerIndex: 1,
      explanation: 'Wortel kaya beta-karoten (Vitamin A) yang baik untuk kesehatan mata anak!',
    },
    {
      question: 'Sayuran hijau pada Sayur Bening yang mengandung Zat Besi agar anak bertenaga adalah...',
      options: ['Bayam', 'Jagung', 'Jahe'],
      answerIndex: 0,
      explanation: 'Bayam mengandung zat besi dan folat yang membantu tubuh tetap bertenaga.',
    },
    {
      question: 'Mengapa lebih baik memakai irisan tomat segar daripada saus tomat botolan manis?',
      options: [
        'Tomat segar warnanya lebih biru',
        'Saus botol tidak pernah diberi garam',
        'Tomat segar bebas gula dan garam tambahan',
      ],
      answerIndex: 2,
      explanation: 'Tomat segar memberikan likopen dan Vitamin C tanpa gula atau garam tambahan.',
    },
    {
      question: 'Sayuran kuning keemasan pada Binte Biluhuta dan Bubur Manado yang memberi energi bertahap adalah...',
      options: ['Kangkung', 'Jagung', 'Kemangi'],
      answerIndex: 1,
      explanation: 'Jagung mengandung karbohidrat kompleks dan serat yang memberi energi tahan lama.',
    },
    {
      question: 'Rempah berwarna kuning keemasan yang memberi warna alami pada Soto Ayam dan Tumpeng adalah...',
      options: ['Kunyit', 'Timun', 'Labu Siam'],
      answerIndex: 0,
      explanation: 'Kunyit mengandung kurkumin sebagai pewarna kuning alami sekaligus antioksidan!',
    },
    {
      question: 'Sayuran renyah pada Gado-Gado dan Urap Sayur yang kaya serat serta protein nabati adalah...',
      options: ['Bawang Merah', 'Serai', 'Kacang Panjang'],
      answerIndex: 2,
      explanation: 'Kacang panjang kaya serat dan vitamin yang cocok dipadukan dalam Urap dan Sayur Asem.',
    },
    {
      question: 'Mengapa masakan Nusantara memakai rempah seperti serai, jahe, dan daun kemangi?',
      options: [
        'Agar masakan wangi sedap alami tanpa terlalu banyak garam atau penyedap',
        'Supaya masakan menjadi sangat manis seperti permen',
        'Agar tidak perlu makan sayur lagi',
      ],
      answerIndex: 0,
      explanation: 'Rempah dan daun aromatik membuat masakan rumahan harum alami dengan garam lebih bijak.',
    },
    {
      question: 'Sayuran hijau segar tinggi air yang cocok jadi lalapan pendamping lauk bakar adalah...',
      options: ['Kunyit', 'Timun', 'Cabai Merah'],
      answerIndex: 1,
      explanation: 'Timun kaya air alami dan serat sehingga menyegarkan piring makan seimbang.',
    },
    {
      question: 'Manakah sayuran dalam Sayur Asem yang kaya air dan serat agar perut kenyang lebih lama?',
      options: ['Jahe', 'Bawang Merah', 'Labu Siam'],
      answerIndex: 2,
      explanation: 'Labu siam tinggi serat, air, dan vitamin C yang baik untuk pencernaan anak.',
    },
    {
      question: 'Bagaimana cara memasak Pepes Ikan agar tetap bergizi dengan sedikit minyak?',
      options: [
        'Dibungkus daun pisang bersama kemangi dan bumbu lalu dikukus',
        'Digoreng dengan banyak tepung dan sirup manis',
        'Direndam dalam kecap asin semalaman',
      ],
      answerIndex: 0,
      explanation: 'Mengukus pepes ikan menjaga protein dan omega-3 tanpa tambahan minyak berlebih!',
    },
  ];

  function generatePlateMission(previousIds = []) {
    const pool = [...GARDEN_CROPS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = [];
    for (const veg of pool) {
      if (picked.length < 3 && !previousIds.includes(veg.id)) {
        picked.push(veg.id);
      }
    }
    for (const veg of pool) {
      if (picked.length < 3 && !picked.includes(veg.id)) {
        picked.push(veg.id);
      }
    }
    return picked;
  }

  root.KebunGizi = Object.assign(root.KebunGizi || {}, {
    GARDEN_CROPS,
    VEGETABLES,
    VEGETABLE_MAP,
    QUIZ_QUESTIONS,
    generatePlateMission,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
