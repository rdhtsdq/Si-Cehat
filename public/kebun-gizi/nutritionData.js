(function (root) {
  'use strict';

  const VEGETABLES = [
    {
      id: 'wortel',
      name: 'Wortel',
      sproutType: 'stalk',
      accent: '#ff7d26',
      points: 20,
      nutrients: ['Vitamin A (Beta-karoten)', 'Serat', 'Kalium'],
      benefit:
        'Membantu menjaga kesehatan mata agar tetap tajam dan mendukung pencernaan tetap lancar setiap hari.',
      tip: 'Nikmati wortel renyah sebagai camilan atau campuran sup hangat tanpa gula tambahan.',
    },
    {
      id: 'bayam',
      name: 'Bayam',
      sproutType: 'leafy',
      accent: '#3b9a4a',
      points: 20,
      nutrients: ['Zat Besi', 'Folat', 'Serat', 'Kalsium'],
      benefit:
        'Membantu tubuh membentuk sel darah merah sehingga anak tetap bertenaga saat belajar dan bermain.',
      tip: 'Padukan sayur bayam bening dengan lauk berprotein seperti telur atau tempe.',
    },
    {
      id: 'tomat',
      name: 'Tomat',
      sproutType: 'vine',
      accent: '#e83b3b',
      points: 20,
      nutrients: ['Likopen', 'Vitamin C', 'Air Alami'],
      benefit:
        'Membantu melindungi sel-sel tubuh tetap sehat dan menjaga daya tahan tubuh anak.',
      tip: 'Pilih irisan tomat segar di bekal sekolah karena bebas gula dan garam tambahan.',
    },
    {
      id: 'brokoli',
      name: 'Brokoli',
      sproutType: 'leafy',
      accent: '#2e8247',
      points: 25,
      nutrients: ['Vitamin C', 'Serat', 'Vitamin K'],
      benefit:
        'Kaya serat yang membantu anak merasa kenyang lebih lama dan menjaga energi tetap stabil.',
      tip: 'Kukus brokoli sebentar saja agar warnanya tetap hijau cerah dan teksturnya renyah.',
    },
    {
      id: 'jagung',
      name: 'Jagung',
      sproutType: 'stalk',
      accent: '#f5b82e',
      points: 20,
      nutrients: ['Karbohidrat Kompleks', 'Serat', 'Vitamin B'],
      benefit:
        'Memberikan energi bertahap untuk aktivitas bermain tanpa membuat gula darah naik terlalu cepat.',
      tip: 'Jagung rebus hangat adalah camilan sore yang mengenyangkan tanpa perlu sirup manis.',
    },
    {
      id: 'labu',
      name: 'Labu',
      sproutType: 'vine',
      accent: '#f07822',
      points: 25,
      nutrients: ['Vitamin A', 'Serat', 'Kalium'],
      benefit:
        'Menjaga kesehatan kulit, mata, dan sistem pencernaan anak agar selalu bugar.',
      tip: 'Kukus labu kuning hingga lembut sebagai camilan manis alami tanpa gula pasir.',
    },
    {
      id: 'terong',
      name: 'Terong',
      sproutType: 'stalk',
      accent: '#8242a8',
      points: 20,
      nutrients: ['Serat', 'Antioksidan Antosianin', 'Mangan'],
      benefit:
        'Membantu menjaga kesehatan pencernaan dan melindungi tubuh dengan warna ungu alaminya.',
      tip: 'Panggang atau tumis terong dengan sedikit minyak agar gizinya tetap terjaga.',
    },
    {
      id: 'sawi',
      name: 'Sawi',
      sproutType: 'leafy',
      accent: '#4da844',
      points: 20,
      nutrients: ['Vitamin C', 'Kalsium', 'Serat'],
      benefit:
        'Membantu pertumbuhan tulang yang kuat serta membuat pencernaan anak bekerja lebih baik.',
      tip: 'Tambahkan potongan sawi hijau ke dalam mi atau nasi goreng buatan rumah agar lebih bergizi.',
    },
    {
      id: 'kentang',
      name: 'Kentang',
      sproutType: 'stalk',
      accent: '#c28b4e',
      points: 20,
      nutrients: ['Karbohidrat', 'Kalium', 'Vitamin B6'],
      benefit:
        'Sumber energi utama bagi otot dan otak agar anak semangat beraktivitas sepanjang hari.',
      tip: 'Pilih kentang kukus atau panggang dibanding keripik kemasan yang tinggi garam.',
    },
    {
      id: 'paprika',
      name: 'Paprika',
      sproutType: 'vine',
      accent: '#e64539',
      points: 25,
      nutrients: ['Vitamin C Tinggi', 'Vitamin A', 'Serat'],
      benefit:
        'Membantu memperkuat daya tahan tubuh dan membuat menu makan siang tampil penuh warna.',
      tip: 'Iris paprika merah atau kuning sebagai topping warna-warni pada roti isi atau telur dadar.',
    },
  ];

  const VEGETABLE_MAP = Object.fromEntries(VEGETABLES.map((v) => [v.id, v]));

  const QUIZ_QUESTIONS = [
    {
      question: 'Sayuran berwarna oranye yang kaya Vitamin A untuk kesehatan mata adalah...',
      options: ['Kentang', 'Wortel', 'Sawi'],
      answerIndex: 1,
      explanation: 'Wortel kaya beta-karoten (Vitamin A) yang baik untuk kesehatan mata anak!',
    },
    {
      question: 'Sayuran hijau yang mengandung Zat Besi agar anak tidak mudah lelah adalah...',
      options: ['Bayam', 'Jagung', 'Terong'],
      answerIndex: 0,
      explanation: 'Bayam mengandung zat besi dan folat yang membantu tubuh tetap bertenaga.',
    },
    {
      question: 'Mengapa lebih baik makan irisan tomat segar daripada saus tomat botol manis?',
      options: [
        'Tomat segar warnanya lebih biru',
        'Saus botol tidak mengandung tomat',
        'Tomat segar bebas gula dan garam tambahan',
      ],
      answerIndex: 2,
      explanation: 'Tomat segar memberikan likopen dan Vitamin C tanpa gula atau garam tambahan.',
    },
    {
      question: 'Manfaat utama serat pada brokoli bagi tubuh anak adalah...',
      options: [
        'Membuat rasa makanan jadi sangat asin',
        'Membantu kenyang lebih lama dan pencernaan lancar',
        'Menggantikan kebutuhan minum air putih',
      ],
      answerIndex: 1,
      explanation: 'Serat memperlambat pencernaan sehingga energi stabil dan perut terasa kenyang lebih lama.',
    },
    {
      question: 'Bagaimana cara mengolah kentang yang lebih sehat untuk camilan anak?',
      options: [
        'Dikukus atau dipanggang dengan sedikit bumbu',
        'Digoreng dengan banyak garam setiap hari',
        'Dicampur sirup gula kental',
      ],
      answerIndex: 0,
      explanation: 'Kentang kukus atau panggang menjaga karbohidrat dan kalium tanpa kelebihan minyak dan garam.',
    },
    {
      question: 'Sayuran kuning keemasan yang memberi energi bertahap untuk bermain adalah...',
      options: ['Terong', 'Bayam', 'Jagung'],
      answerIndex: 2,
      explanation: 'Jagung mengandung karbohidrat kompleks dan serat yang memberi energi tahan lama.',
    },
    {
      question: 'Sayuran berwarna ungu mengilap yang kaya serat dan antioksidan adalah...',
      options: ['Wortel', 'Terong', 'Sawi'],
      answerIndex: 1,
      explanation: 'Kulit ungu terong mengandung antioksidan alami (antosianin) dan serat yang baik.',
    },
    {
      question: 'Sayuran berbatang putih dengan daun hijau segar yang cocok ditambahkan ke sup atau mi adalah...',
      options: ['Sawi', 'Labu', 'Kentang'],
      answerIndex: 0,
      explanation: 'Sawi kaya kalsium, Vitamin C, dan serat yang mudah dipadukan ke berbagai masakan rumah.',
    },
    {
      question: 'Manakah sayuran yang sangat tinggi Vitamin C untuk menjaga daya tahan tubuh?',
      options: ['Kentang', 'Jagung', 'Paprika'],
      answerIndex: 2,
      explanation: 'Paprika mengandung Vitamin C tinggi yang membantu menjaga daya tahan tubuh anak.',
    },
    {
      question: 'Labu kuning terasa manis alami. Apa cara penyajian yang paling dianjurkan?',
      options: [
        'Direndam dalam sirup manis',
        'Dikukus lembut tanpa tambahan gula pasir',
        'Diberi pewarna buatan',
      ],
      answerIndex: 1,
      explanation: 'Rasa manis alami labu sudah lezat saat dikukus dan tidak memerlukan gula tambahan.',
    },
  ];

  function generatePlateMission(previousIds = []) {
    const pool = [...VEGETABLES];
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
    VEGETABLES,
    VEGETABLE_MAP,
    QUIZ_QUESTIONS,
    generatePlateMission,
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
