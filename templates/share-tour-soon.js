const { esc } = require('../src/html');

// Shown instead of the full Share Tour page while SHARE_TOUR_OPEN is false
// (build.config.js). The full copy in content/<lang>/share-tour.json is kept
// untouched so the page can be reopened by flipping that one flag.
const COPY = {
  en: {
    title: "Share Tour Korea – Coming Soon | Pak Lee's Car",
    badge: 'Coming soon', h1: 'Share Tour is coming soon',
    sub: "We're still preparing our shared tours. For now we offer private cars only: one price per car for up to 8 people.",
    h2: 'Want to travel now?', body: "Send us your date, number of people and destination, and we'll tell you the price for a private car.", button: 'Ask about a private car'
  },
  id: {
    title: "Share Tour Korea – Segera Hadir | Pak Lee's Car",
    badge: 'Segera hadir', h1: 'Share Tour segera hadir',
    sub: 'Share Tour masih kami siapkan. Saat ini kami hanya melayani mobil privat: satu harga per mobil untuk maksimal 8 orang.',
    h2: 'Mau jalan sekarang?', body: 'Kirim tanggal, jumlah orang, dan tujuan Anda. Kami kabari harga mobil privatnya.', button: 'Tanya mobil privat'
  },
  es: {
    title: "Share Tour Corea – Próximamente | Pak Lee's Car",
    badge: 'Próximamente', h1: 'El Share Tour llegará pronto',
    sub: 'Todavía estamos preparando los tours compartidos. Por ahora solo ofrecemos coche privado: un precio por vehículo para hasta 8 personas.',
    h2: '¿Quieres viajar ya?', body: 'Envíanos la fecha, el número de personas y el destino, y te diremos el precio del coche privado.', button: 'Preguntar por un coche privado'
  },
  ja: {
    title: "韓国シェアツアー（準備中）| Pak Lee's Car",
    badge: '準備中', h1: 'シェアツアーは準備中です',
    sub: '現在、シェアツアーを準備しています。今は貸切車のみのご案内です。料金は車1台ごとで、8名様までご乗車いただけます。',
    h2: '今すぐ旅行したい方へ', body: '日程・人数・行き先を送ってください。貸切車の料金をお伝えします。', button: '貸切車について聞く'
  },
  th: {
    title: "ทัวร์ร่วมคันเกาหลี – เร็วๆ นี้ | Pak Lee's Car",
    badge: 'เร็วๆ นี้', h1: 'ทัวร์ร่วมคัน เปิดให้บริการเร็วๆ นี้',
    sub: 'เรากำลังเตรียมทัวร์ร่วมคันอยู่ ตอนนี้มีเฉพาะรถส่วนตัว ราคาต่อคัน นั่งได้สูงสุด 8 คน',
    h2: 'อยากเที่ยวตอนนี้เลย?', body: 'ส่งวันที่ จำนวนคน และจุดหมายมาได้เลย เราจะแจ้งราคารถส่วนตัวให้', button: 'สอบถามรถส่วนตัว'
  }
};

function render({ lang }) {
  const c = COPY[lang];
  return `<main class="stpage"><header class="sthero"><div class="wrap">
<span class="badge">${esc(c.badge)}</span>
<h1>${esc(c.h1)}</h1>
<p class="ld">${esc(c.sub)}</p>
</div></header></main>`;
}

// Page data with the live prices and "join now" wording swapped out.
function soonData(lang, data, ogImage) {
  const c = COPY[lang];
  return {
    ...data,
    seo: { ...data.seo, title: c.title, description: c.sub, ogImage },
    cta: { ...data.cta, h2: c.h2, body: c.body, button: c.button }
  };
}

module.exports = { render, soonData };
