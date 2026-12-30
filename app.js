/* ==========================================================================
   Подушки с объёмными сердечками и рюшей — интерактивная логика (v1.0.1)
   RU / EN (?lang=) • 8 свотчей тканей • 3 размера PDF A4 • Яндекс.Метрика 114926101
   ========================================================================== */

(function () {
  'use strict';

  const APP_VERSION = 'v1.0.1';
  const YM_COUNTER_ID = 114926101;
  const STORAGE_LANG_KEY = 'craftynook_home_lang_v1';
  const STORAGE_PROGRESS_KEY = 'hearts_pillow_progress_v1';
  const SUPPORTED_LANGS = ['ru', 'en'];

  let currentLang = 'ru';
  let currentSize = '40cm';
  let currentFabric = 'cream-boucle-ruffle';

  /* --- Данные 8 тканей (свотчей) --- */
  const FABRICS = {
    'cream-boucle-ruffle': {
      baseColor: '#f3ece0',
      patternType: 'boucle',
      patternInk: '#cfc1ab',
      ruffleColor: '#ddd0be',
      ruffleStroke: '#b9a68e',
      bigHeart: '#d8a3ab',
      smallHeart: '#efe5d6',
      armBig: '#c98e97',
      armSmall: '#e1d4c1',
      ru: {
        name: 'Кремовое букле + рюша',
        pair: 'Сердечки: пыльная роза + овсяный лён',
        desc: 'Объёмная фактура букле мягко контрастирует с гладким льном на сердечках и нежной присборенной рюшей по периметру — ровно как на обложке.',
        weight: '320–420 г/м²',
        needle: '№ 90 · 3,2–3,5 мм',
        ruffle: 'Натуральный лён',
      },
      en: {
        name: 'Cream Bouclé + Ruffle',
        pair: 'Hearts: dusty rose + oatmeal linen',
        desc: 'Cozy looped bouclé pairs effortlessly with smooth linen hearts and a soft gathered flax ruffle around all four edges — just like the hero photo.',
        weight: '320–420 g/m²',
        needle: 'Size 90 · 3.2–3.5 mm',
        ruffle: 'Natural flax linen',
      },
    },
    'sand-boucle': {
      baseColor: '#e5d4be',
      patternType: 'boucle',
      patternInk: '#bea688',
      ruffleColor: '#efe5d7',
      ruffleStroke: '#c2ae94',
      bigHeart: '#c78c8b',
      smallHeart: '#f7f1e7',
      armBig: '#b97b7a',
      armSmall: '#e5dac8',
      ru: {
        name: 'Песочное букле',
        pair: 'Сердечки: тёплая роза + молочный лён',
        desc: 'Тёплый песочный оттенок делает интерьер особенно мягким. Рюша и маленькое сердце в молочном цвете красиво освежают основу.',
        weight: '320–420 г/м²',
        needle: '№ 90 · 3,2–3,5 мм',
        ruffle: 'Молочный лён / хлопок',
      },
      en: {
        name: 'Sand Bouclé',
        pair: 'Hearts: warm rose + milk linen',
        desc: 'Warm sand bouclé brings an earthy, cozy tone. Pairing it with a cream linen ruffle and milk heart keeps the look light and airy.',
        weight: '320–420 g/m²',
        needle: 'Size 90 · 3.2–3.5 mm',
        ruffle: 'Cream linen / cotton',
      },
    },
    'natural-linen': {
      baseColor: '#e0d4c2',
      patternType: 'linen',
      patternInk: '#c4b39b',
      ruffleColor: '#e9dfd0',
      ruffleStroke: '#b9a68e',
      bigHeart: '#d89fa7',
      smallHeart: '#faf4ec',
      armBig: '#c68992',
      armSmall: '#e8ddd0',
      ru: {
        name: 'Натуральный лён',
        pair: 'Сердечки: пыльно-розовый + экрю',
        desc: 'Классический умягчённый лён легко кроится, прекрасно держит сборку рюши и не требует сложной утюжки — лёгкая помятость лишь добавляет шарма.',
        weight: '185–240 г/м²',
        needle: '№ 80 · 2,8–3,0 мм',
        ruffle: 'В тон или молочный',
      },
      en: {
        name: 'Natural Linen',
        pair: 'Hearts: dusty rose + ecru',
        desc: 'Pre-washed flax linen is a dream to gather for ruffles and softens with every wash. Effortless Scandinavian cottage vibe.',
        weight: '185–240 g/m²',
        needle: 'Size 80 · 2.8–3.0 mm',
        ruffle: 'Matching or ecru',
      },
    },
    'beige-corduroy': {
      baseColor: '#ccb294',
      patternType: 'corduroy',
      patternInk: '#b09171',
      ruffleColor: '#e7dac8',
      ruffleStroke: '#b89e82',
      bigHeart: '#f7f1e7',
      smallHeart: '#d4999c',
      armBig: '#e5d9c6',
      armSmall: '#c08588',
      ru: {
        name: 'Бежевый вельвет',
        pair: 'Сердечки: молочный + приглушённая роза',
        desc: 'Мягкий вельвет в средний или широкий рубчик. Направление рубчика пускайте вертикально — так подушка выглядит аккуратно и выше.',
        weight: '260–340 г/м²',
        needle: '№ 90 · 3,0–3,5 мм',
        ruffle: 'Тонкий светлый хлопок',
      },
      en: {
        name: 'Beige Corduroy',
        pair: 'Hearts: cream + muted rose',
        desc: 'Soft wide- or medium-wale corduroy. Keep the wales running vertically on the front panel for a crisp, polished look.',
        weight: '260–340 g/m²',
        needle: 'Size 90 · 3.0–3.5 mm',
        ruffle: 'Lightweight cream cotton',
      },
    },
    'sage-linen': {
      baseColor: '#b9c6b2',
      patternType: 'linen',
      patternInk: '#97a790',
      ruffleColor: '#d4dfd0',
      ruffleStroke: '#8d9e86',
      bigHeart: '#f7f1e7',
      smallHeart: '#e2aeb5',
      armBig: '#e6dccb',
      armSmall: '#cf98a0',
      ru: {
        name: 'Шалфейный лён',
        pair: 'Сердечки: молочный + нежно-розовый',
        desc: 'Спокойный ботанический шалфей идеально сочетается с деревянной мебелью и светлым пледом. Очень свежий вариант для весны и лета.',
        weight: '185–240 г/м²',
        needle: '№ 80 · 2,8–3,0 мм',
        ruffle: 'Шалфей или молочный',
      },
      en: {
        name: 'Sage Linen',
        pair: 'Hearts: milk + blush pink',
        desc: 'Calming botanical sage looks gorgeous beside warm oak furniture and cream throws. A fresh year-round palette.',
        weight: '185–240 g/m²',
        needle: 'Size 80 · 2.8–3.0 mm',
        ruffle: 'Sage or cream linen',
      },
    },
    'blue-corduroy': {
      baseColor: '#a9bbc8',
      patternType: 'corduroy',
      patternInk: '#879dad',
      ruffleColor: '#d8e2ea',
      ruffleStroke: '#7f95a5',
      bigHeart: '#f8f2e9',
      smallHeart: '#e2aeb4',
      armBig: '#e8dfd2',
      armSmall: '#cf98a0',
      ru: {
        name: 'Голубой вельвет',
        pair: 'Сердечки: экрю + пудрово-розовый',
        desc: 'Пыльно-голубой вельвет отлично вписывается в детскую или спальню. Чтобы рюша не была толстой, сшейте её из тонкой бязи или муслина.',
        weight: '260–320 г/м²',
        needle: '№ 90 · 3,0–3,2 мм',
        ruffle: 'Молочный хлопок / муслин',
      },
      en: {
        name: 'Dusty Blue Corduroy',
        pair: 'Hearts: ecru + powder pink',
        desc: 'A dreamy dusty blue for nurseries or serene bedrooms. Use lightweight cotton or muslin for the ruffle to keep corners neat and flat.',
        weight: '260–320 g/m²',
        needle: 'Size 90 · 3.0–3.2 mm',
        ruffle: 'Cream cotton / muslin',
      },
    },
    'cocoa-linen': {
      baseColor: '#a18573',
      patternType: 'linen',
      patternInk: '#826755',
      ruffleColor: '#dfd1c2',
      ruffleStroke: '#7e6351',
      bigHeart: '#f7f1e7',
      smallHeart: '#e1aeb4',
      armBig: '#e7dac8',
      armSmall: '#cb949b',
      ru: {
        name: 'Лён какао',
        pair: 'Сердечки: кремовый + пыльная роза',
        desc: 'Глубокий кофейный тон эффектно подчёркивает светлые сердечки и делает подушку практичной для дивана и гостиной.',
        weight: '190–250 г/м²',
        needle: '№ 80 · 2,8–3,0 мм',
        ruffle: 'Молочный лён',
      },
      en: {
        name: 'Cocoa Linen',
        pair: 'Hearts: cream + dusty rose',
        desc: 'Rich warm cocoa makes pale hearts pop beautifully while staying practical for everyday sofa use.',
        weight: '190–250 g/m²',
        needle: 'Size 80 · 2.8–3.0 mm',
        ruffle: 'Cream linen',
      },
    },
    'vichy-check': {
      baseColor: '#fbf7f2',
      patternType: 'vichy',
      patternInk: '#d8a6a2',
      ruffleColor: '#f3ddd9',
      ruffleStroke: '#c99390',
      bigHeart: '#fbf5ee',
      smallHeart: '#dca5ac',
      armBig: '#ebe0d2',
      armSmall: '#c78f96',
      ru: {
        name: 'Клетка виши',
        pair: 'Сердечки: молочный + приглушённый коралл',
        desc: 'Уютная хлопковая клетка виши в стиле прованс. Совмещайте клеточки по краям панели перед сшиванием — получится идеально ровно.',
        weight: '130–170 г/м²',
        needle: '№ 75–80 · 2,5–2,8 мм',
        ruffle: 'В клетку или однотонная',
      },
      en: {
        name: 'Vichy Gingham Check',
        pair: 'Hearts: cream + muted rose',
        desc: 'Charming cotton gingham check for a sweet cottagecore pillow. Pin checks aligned along panel seams before stitching.',
        weight: '130–170 g/m²',
        needle: 'Size 75–80 · 2.5–2.8 mm',
        ruffle: 'Matching gingham or solid',
      },
    },
  };

  /* --- Данные 3 размеров (строго совпадают с PDF-выкройками) --- */
  const SIZES = {
    '30cm': {
      pdf: 'patterns/hearts-pillow-30cm.pdf',
      file: 'hearts-pillow-30cm.pdf',
      cm: '30 × 30 см',
      in: '12 × 12"',
      ru: {
        detailTitle: 'Размер 30 × 30 см (12 × 12") — Компактный',
        detailSub: 'Аккуратная детская или акцентная подушка в кресло: обе выкройки сердечек и гладкие ручки напечатаны 1:1 на 2 листах A4.',
        pdfVal: '2 стр. A4 · поля 14 мм',
        pdfBtn: '↓ Скачать выкройку 30 см (PDF, 2 стр. A4)',
        rows: [
          ['Передняя панель наволочки', '1 дет.', '32 × 32 см'],
          ['Спинка с запахом (конверт)', '2 дет.', '32 × 21 см'],
          ['Полоса рюши (сгиб пополам)', '1 дет.*', '205 × 12 см'],
          ['Большое 3D-сердце (PDF лист 1)', '2 дет.', '12 × 11 см (крой 13,4×12,4 см)'],
          ['Малое 3D-сердце (PDF лист 2)', '2 дет.', '9,4 × 8,6 см (крой 10,8×10 см)'],
          ['Изогнутые ручки без «варежек»', '4 дет.', '6 × 1,7 см (крой 7,4×3,5 см)'],
          ['Глазки (фетр / вышивка)', '2 пары', 'Ø 9 мм и Ø 7 мм'],
        ],
        materials: [
          { id: 'm-main', name: 'Основная ткань (букле / лён / вельвет)', amount: 'Отрез 50 × 140 см' },
          { id: 'm-ruffle', name: 'Ткань для рюши (лён / хлопок)', amount: 'Полоса 205 × 12 см (можно стачать из 2–3 частей)' },
          { id: 'm-hearts', name: '2 отреза на сердечки (розовый + молочный)', amount: 'По 20 × 30 см каждый' },
          { id: 'm-fill', name: 'Холлофайбер / синтепух (для сердечек)', amount: '≈ 40–60 г' },
          { id: 'm-eyes', name: 'Глазки (чёрный фетр, бусины или мулине)', amount: '2 пары: Ø 9 мм и Ø 7 мм' },
          { id: 'm-inner', name: 'Внутренняя подушка-основа', amount: '30 × 30 см (12 × 12")' },
        ],
      },
      en: {
        detailTitle: 'Size 30 × 30 cm (12 × 12") — Compact',
        detailSub: 'Sweet nursery or accent chair pillow: both symmetrical hearts and smooth curved arms fit 1:1 on 2 A4 sheets.',
        pdfVal: '2 A4 sheets · 14 mm margins',
        pdfBtn: '↓ Download 30 cm Pattern (PDF, 2 A4 pages)',
        rows: [
          ['Front pillow panel', '×1', '32 × 32 cm (12.6 × 12.6")'],
          ['Back envelope panels', '×2', '32 × 21 cm (12.6 × 8.3")'],
          ['Perimeter ruffle strip (folded)', '×1*', '205 × 12 cm (80.7 × 4.7")'],
          ['Large 3D heart (PDF page 1)', '×2', '12 × 11 cm (cut 13.4×12.4 cm)'],
          ['Small 3D heart (PDF page 2)', '×2', '9.4 × 8.6 cm (cut 10.8×10 cm)'],
          ['Curved rounded arms (no mittens)', '×4', '6 × 1.7 cm (cut 7.4×3.5 cm)'],
          ['Eyes (felt / embroidery)', '2 pairs', 'Ø 9 mm & Ø 7 mm'],
        ],
        materials: [
          { id: 'm-main', name: 'Main fabric (bouclé / linen / corduroy)', amount: '50 × 140 cm (½ yd)' },
          { id: 'm-ruffle', name: 'Ruffle fabric (linen / cotton)', amount: '205 × 12 cm strip (pieced from 2–3 cuts)' },
          { id: 'm-hearts', name: '2 heart fabrics (dusty rose + cream)', amount: '20 × 30 cm each' },
          { id: 'm-fill', name: 'Polyfill stuffing (for 3D hearts)', amount: '≈ 40–60 g' },
          { id: 'm-eyes', name: 'Eyes (black felt, beads, or floss)', amount: '2 pairs: Ø 9 mm & Ø 7 mm' },
          { id: 'm-inner', name: 'Pillow insert', amount: '30 × 30 cm (12 × 12")' },
        ],
      },
    },
    '40cm': {
      pdf: 'patterns/hearts-pillow-40cm.pdf',
      file: 'hearts-pillow-40cm.pdf',
      cm: '40 × 40 см',
      in: '16 × 16"',
      ru: {
        detailTitle: 'Размер 40 × 40 см (16 × 16") — Популярный',
        detailSub: 'Оптимальный объём для кресла, кровати или дивана: оба сердца целиком помещаются на отдельные листы A4 без склейки.',
        pdfVal: '2 стр. A4 · поля 14 мм',
        pdfBtn: '↓ Скачать выкройку 40 см (PDF, 2 стр. A4)',
        rows: [
          ['Передняя панель наволочки', '1 дет.', '42 × 42 см'],
          ['Спинка с запахом (конверт)', '2 дет.', '42 × 27 см'],
          ['Полоса рюши (сгиб пополам)', '1 дет.*', '265 × 14 см'],
          ['Большое 3D-сердце (PDF лист 1)', '2 дет.', '15,2 × 14 см (крой 16,6×15,5 см)'],
          ['Малое 3D-сердце (PDF лист 2)', '2 дет.', '12 × 11 см (крой 13,4×12,4 см)'],
          ['Изогнутые ручки без «варежек»', '4 дет.', '7,6 × 2 см (крой 9×3,9 см)'],
          ['Глазки (фетр / вышивка)', '2 пары', 'Ø 11 мм и Ø 9 мм'],
        ],
        materials: [
          { id: 'm-main', name: 'Основная ткань (букле / лён / вельвет)', amount: 'Отрез 65 × 140 см' },
          { id: 'm-ruffle', name: 'Ткань для рюши (лён / хлопок)', amount: 'Полоса 265 × 14 см (можно стачать из 2 частей)' },
          { id: 'm-hearts', name: '2 отреза на сердечки (розовый + молочный)', amount: 'По 25 × 38 см каждый' },
          { id: 'm-fill', name: 'Холлофайбер / синтепух (для сердечек)', amount: '≈ 70–90 г' },
          { id: 'm-eyes', name: 'Глазки (чёрный фетр, бусины или мулине)', amount: '2 пары: Ø 11 мм и Ø 9 мм' },
          { id: 'm-inner', name: 'Внутренняя подушка-основа', amount: '40 × 40 см (16 × 16")' },
        ],
      },
      en: {
        detailTitle: 'Size 40 × 40 cm (16 × 16") — Popular',
        detailSub: 'The classic armchair and sofa proportion (shown in the hero photo): both hearts print full-size on 2 A4 sheets with no taping.',
        pdfVal: '2 A4 sheets · 14 mm margins',
        pdfBtn: '↓ Download 40 cm Pattern (PDF, 2 A4 pages)',
        rows: [
          ['Front pillow panel', '×1', '42 × 42 cm (16.5 × 16.5")'],
          ['Back envelope panels', '×2', '42 × 27 cm (16.5 × 10.6")'],
          ['Perimeter ruffle strip (folded)', '×1*', '265 × 14 cm (104.3 × 5.5")'],
          ['Large 3D heart (PDF page 1)', '×2', '15.2 × 14 cm (cut 16.6×15.5 cm)'],
          ['Small 3D heart (PDF page 2)', '×2', '12 × 11 cm (cut 13.4×12.4 cm)'],
          ['Curved rounded arms (no mittens)', '×4', '7.6 × 2 cm (cut 9×3.9 cm)'],
          ['Eyes (felt / embroidery)', '2 pairs', 'Ø 11 mm & Ø 9 mm'],
        ],
        materials: [
          { id: 'm-main', name: 'Main fabric (bouclé / linen / corduroy)', amount: '65 × 140 cm (¾ yd)' },
          { id: 'm-ruffle', name: 'Ruffle fabric (linen / cotton)', amount: '265 × 14 cm strip (pieced from 2 cuts)' },
          { id: 'm-hearts', name: '2 heart fabrics (dusty rose + cream)', amount: '25 × 38 cm each' },
          { id: 'm-fill', name: 'Polyfill stuffing (for 3D hearts)', amount: '≈ 70–90 g' },
          { id: 'm-eyes', name: 'Eyes (black felt, beads, or floss)', amount: '2 pairs: Ø 11 mm & Ø 9 mm' },
          { id: 'm-inner', name: 'Pillow insert', amount: '40 × 40 cm (16 × 16")' },
        ],
      },
    },
    '45cm': {
      pdf: 'patterns/hearts-pillow-45cm.pdf',
      file: 'hearts-pillow-45cm.pdf',
      cm: '45 × 45 см',
      in: '18 × 18"',
      ru: {
        detailTitle: 'Размер 45 × 45 см (18 × 18") — На диван',
        detailSub: 'Большая интерьерная подушка для гостиной и спальни: крупные объёмные сердца 16,8 и 13,2 см помещаются на 2 листах A4.',
        pdfVal: '2 стр. A4 · поля 14 мм',
        pdfBtn: '↓ Скачать выкройку 45 см (PDF, 2 стр. A4)',
        rows: [
          ['Передняя панель наволочки', '1 дет.', '47 × 47 см'],
          ['Спинка с запахом (конверт)', '2 дет.', '47 × 30 см'],
          ['Полоса рюши (сгиб пополам)', '1 дет.*', '295 × 15 см'],
          ['Большое 3D-сердце (PDF лист 1)', '2 дет.', '16,8 × 15,4 см (крой 18,2×16,9 см)'],
          ['Малое 3D-сердце (PDF лист 2)', '2 дет.', '13,2 × 12,2 см (крой 14,6×13,6 см)'],
          ['Изогнутые ручки без «варежек»', '4 дет.', '8,4 × 2,2 см (крой 9,8×4,2 см)'],
          ['Глазки (фетр / вышивка)', '2 пары', 'Ø 12 мм и Ø 10 мм'],
        ],
        materials: [
          { id: 'm-main', name: 'Основная ткань (букле / лён / вельвет)', amount: 'Отрез 75 × 140 см' },
          { id: 'm-ruffle', name: 'Ткань для рюши (лён / хлопок)', amount: 'Полоса 295 × 15 см (можно стачать из 2–3 частей)' },
          { id: 'm-hearts', name: '2 отреза на сердечки (розовый + молочный)', amount: 'По 28 × 42 см каждый' },
          { id: 'm-fill', name: 'Холлофайбер / синтепух (для сердечек)', amount: '≈ 90–120 г' },
          { id: 'm-eyes', name: 'Глазки (чёрный фетр, бусины или мулине)', amount: '2 пары: Ø 12 мм и Ø 10 мм' },
          { id: 'm-inner', name: 'Внутренняя подушка-основа', amount: '45 × 45 см (18 × 18")' },
        ],
      },
      en: {
        detailTitle: 'Size 45 × 45 cm (18 × 18") — Sofa Size',
        detailSub: 'Generous statement cushion for sofas and beds: plush 16.8 cm & 13.2 cm hearts still fit cleanly onto 2 A4 pages.',
        pdfVal: '2 A4 sheets · 14 mm margins',
        pdfBtn: '↓ Download 45 cm Pattern (PDF, 2 A4 pages)',
        rows: [
          ['Front pillow panel', '×1', '47 × 47 cm (18.5 × 18.5")'],
          ['Back envelope panels', '×2', '47 × 30 cm (18.5 × 11.8")'],
          ['Perimeter ruffle strip (folded)', '×1*', '295 × 15 cm (116 × 5.9")'],
          ['Large 3D heart (PDF page 1)', '×2', '16.8 × 15.4 cm (cut 18.2×16.9 cm)'],
          ['Small 3D heart (PDF page 2)', '×2', '13.2 × 12.2 cm (cut 14.6×13.6 cm)'],
          ['Curved rounded arms (no mittens)', '×4', '8.4 × 2.2 cm (cut 9.8×4.2 cm)'],
          ['Eyes (felt / embroidery)', '2 pairs', 'Ø 12 mm & Ø 10 mm'],
        ],
        materials: [
          { id: 'm-main', name: 'Main fabric (bouclé / linen / corduroy)', amount: '75 × 140 cm (⅞ yd)' },
          { id: 'm-ruffle', name: 'Ruffle fabric (linen / cotton)', amount: '295 × 15 cm strip (pieced from 2–3 cuts)' },
          { id: 'm-hearts', name: '2 heart fabrics (dusty rose + cream)', amount: '28 × 42 cm each' },
          { id: 'm-fill', name: 'Polyfill stuffing (for 3D hearts)', amount: '≈ 90–120 g' },
          { id: 'm-eyes', name: 'Eyes (black felt, beads, or floss)', amount: '2 pairs: Ø 12 mm & Ø 10 mm' },
          { id: 'm-inner', name: 'Pillow insert', amount: '45 × 45 cm (18 × 18")' },
        ],
      },
    },
  };

  /* --- Переводы RU / EN --- */
  const I18N = {
    ru: {
      htmlLang: 'ru',
      pageTitle: 'Подушка с объёмными сердечками и рюшей — бесплатная выкройка PDF A4 (30, 40, 45 см) | CraftyNook Home',
      pageDesc: 'Бесплатные векторные PDF-выкройки A4 (масштаб 1:1, контрольный квадрат 50×50 мм) подушки с объёмными 3D-сердечками, гладкими ручками и рюшей в 3 размерах: 30×30, 40×40 и 45×45 см.',
      brandSub: 'Выкройки и шитьё',
      navCatalog: '← Все выкройки',
      navFabrics: 'Ткани',
      navSizes: 'Размеры и PDF',
      navMaterials: 'Материалы',
      navSteps: 'Пошив',
      navFaq: 'FAQ',
      heroBack: '← Все выкройки',
      heroKicker: 'Шитьё и текстиль · Бесплатные PDF A4 (1:1)',
      heroTitle: 'Подушка с объёмными сердечками и рюшей',
      heroLead: 'Уютная декоративная подушка с двумя объёмными 3D-сердечками, <strong>гладкими скруглёнными ручками</strong> (без «варежек») и мягкой рюшей по периметру. Скачивайте точные векторные PDF-выкройки A4 в трёх размерах: <strong>30, 40 и 45 см</strong>.',
      specLabel0: '3 размера',
      specVal0: '30 · 40 · 45 см (12 · 16 · 18")',
      specLabel1: 'Детали выкройки',
      specVal1: '2 сердца + гладкие ручки + глазки',
      specLabel2: 'Формат печати',
      specVal2: 'PDF A4 (1:1) · квадрат 50×50 мм',
      specLabel3: 'Сложность и время',
      specVal3: 'Для новичков · 1,5–2 часа',
      heroCtaPdf: '↓ Скачать выкройку PDF',
      heroCtaFabrics: 'Подобрать ткань',
      heroImgAlt: 'Квадратная подушка из кремового букле с мягкой льняной рюшей и двумя объёмными сердечками с гладкими скруглёнными ручками',
      heroCaption: 'На фото: кремовое букле + льняная рюша (40×40 см)',
      heroBadge: '3 PDF A4 · 1:1',
      fabricsKicker: 'Шаг 1 · Подбор фактуры и оттенка',
      fabricsTitle: 'Примерить 8 вариантов ткани',
      fabricsDesc: 'Нажимайте на свотчи, чтобы увидеть, как подушка с сердечками смотрится в букле, льне, вельвете или клетке виши, и получить подсказку по иглам и длине стежка.',
      swCreamTitle: 'Кремовое букле + рюша',
      swCreamSub: 'Как на обложке',
      swSandTitle: 'Песочное букле',
      swSandSub: 'Тёплый фактурный тон',
      swLinenTitle: 'Натуральный лён',
      swLinenSub: 'Небелёный, мягкий',
      swBeigeCordTitle: 'Бежевый вельвет',
      swBeigeCordSub: 'В мягкий рубчик',
      swSageTitle: 'Шалфейный лён',
      swSageSub: 'Спокойный зелёный',
      swBlueCordTitle: 'Голубой вельвет',
      swBlueCordSub: 'Пыльно-голубой',
      swCocoaTitle: 'Лён какао',
      swCocoaSub: 'Глубокий кофейный',
      swVichyTitle: 'Клетка виши',
      swVichySub: 'Уютный хлопок',
      metaLabelWeight: 'Плотность',
      metaLabelNeedle: 'Игла и стежок',
      metaLabelRuffle: 'Рюша',
      affLabel: 'Где купить ткань:',
      affFabricHint: 'место для партнёрской ссылки на выбранную ткань (отрез ~60 см + ткань на сердечки).',
      sizesKicker: 'Шаг 2 · Выберите размер и скачайте PDF',
      sizesTitle: 'Три размера подушки (PDF A4, масштаб 1:1)',
      sizesDesc: 'Нажмите на нужный размер — таблица раскроя и кнопка скачивания обновятся автоматически. Печатайте листы A4 в масштабе <strong>100% / Реальный размер</strong> и проверьте контрольный квадрат <strong>50 × 50 мм</strong>.',
      cardTag30: 'Компактная',
      cardRole30: 'Детская или акцентная подушка',
      cardMeta30: '2 стр. A4 · сердца 12 и 9,4 см',
      cardPdf30: '↓ Скачать PDF (30 см)',
      cardTag40: 'Популярный',
      cardRole40: 'Классическая (как на фото)',
      cardMeta40: '2 стр. A4 · сердца 15,2 и 12 см',
      cardPdf40: '↓ Скачать PDF (40 см)',
      cardTag45: 'На диван',
      cardRole45: 'Большая интерьерная подушка',
      cardMeta45: '2 стр. A4 · сердца 16,8 и 13,2 см',
      cardPdf45: '↓ Скачать PDF (45 см)',
      kpiLabelDims: 'Готовая подушка',
      kpiLabelPdf: 'Листы и поля',
      kpiLabelCheck: 'Контроль масштаба',
      kpiValCheck: 'Квадрат 50 × 50 мм (на 2 листах)',
      kpiLabelSeam: 'Припуски',
      kpiValSeam: '7 мм на сердца · 1 см на чехол',
      detailMatBtn: 'К списку материалов',
      cutTitle: 'Таблица раскроя (с учётом припусков)',
      cutNote: '*Полосу рюши удобно стачать в кольцо из 2–3 отрезов. Панели и рюша кроятся по линейке (+1 см), сердца и ручки — по PDF (+7 мм).',
      cutColPiece: 'Деталь',
      cutColQty: 'Кол-во',
      cutColSize: 'Размер',
      materialsKicker: 'Шаг 3 · Подготовка',
      materialsTitle: 'Чек-лист материалов',
      materialsDesc: 'Расход автоматически пересчитан под выбранный размер подушки и ткань. Отмечайте галочками всё, что уже готово.',
      materialsHeading: 'Что понадобится для пошива',
      affToolsLabel: 'Полезные мелочи для проекта:',
      affToolsHint: 'место для партнёрской ссылки на холлофайбер/синтепух, внутреннюю подушку и портновские булавки.',
      stepsKicker: 'Шаг 4 · Мастер-класс',
      stepsTitle: 'Как сшить: 6 понятных шагов',
      stepsDesc: 'Отмечайте выполненные этапы — прогресс сохраняется в браузере. Все швы прямые, подходит для первого интерьерного проекта.',
      progressLabel: 'Прогресс пошива',
      btnPrint: 'Распечатать',
      btnReset: 'Сбросить',
      steps: [
        {
          title: 'Печать PDF 1:1 и раскрой деталей',
          body: 'Распечатайте выбранный PDF-файл в масштабе <strong>100% / Реальный размер</strong> и измерьте контрольный квадрат линейкой — должно быть ровно <strong>50 × 50 мм</strong>. Выкроите 2 детали большого сердца, 2 детали малого сердца и 4 детали гладких ручек (по 2 из каждой ткани). Переднюю панель, 2 части спинки с запахом и полосу рюши нарежьте по таблице раскроя.',
        },
        {
          title: 'Пошив и набивка объёмных сердечек',
          body: 'Сложите пары сердечек лицом к лицу и стачайте по пунктирной линии шва (припуск 7 мм), оставив внизу сбоку отверстие ~4 см для выворачивания. Сделайте аккуратную надсечку в верхней ложбинке (не доходя 2 мм до строчки) и срежьте уголок внизу. Выверните, расправьте контур и умеренно набейте холлофайбером, чтобы сердечки были мягкими и пухлыми. Зашейте отверстие потайным швом.',
        },
        {
          title: 'Пошив гладких ручек без «варежек»',
          body: 'Сложите каждую пару ручек-капсул лицом к лицу, стачайте по кругу с припуском 7 мм, оставив ~2,5 см на прямом нижнем участке. Сделайте частые надсечки на скруглениях, выверните с помощью палочки, слегка набейте (оставьте кончики мягкими) и зашейте отверстие потайным швом.',
        },
        {
          title: 'Глазки, улыбка и соединение сердечек',
          body: 'По меткам с выкройки пришейте чёрные глазки (фетровые кружочки, бусины или вышивка французскими узелками/гладью) и вышейте тонкую улыбку коричневым мулине в 3 сложения. Закрепите внешние края ручек на боках сердечек потайными стежками, а скруглённые кончики соедините вместе в центре — как будто сердечки держатся за ручки.',
        },
        {
          title: 'Прикрепление сердечек и сборка рюши',
          body: 'Разместите композицию по центру передней панели наволочки и пришейте сердечки потайным швом по задней стенке (отступая от краёв ~1–1,5 см, чтобы сохранить 3D-объём). Полосу рюши стачайте в кольцо, сложите вдоль пополам изнанкой внутрь и проложите две строчки крупным стежком (4–5 мм) в 5 и 9 мм от открытого среза. Равномерно присборьте (чуть гуще на уголках) и приметайте к лицевой стороне передней панели, <strong>срезом к срезу, сгибом внутрь</strong>.',
        },
        {
          title: 'Сборка наволочки с запахом (конверт)',
          body: 'Подогните по одному прямому краю каждой детали спинки двойной подгибкой (1 + 1 см) и прострочите. Уложите обе части спинки <strong>лицом к лицу</strong> с передней панелью так, чтобы они перекрывали друг друга по центру на 10–13 см, а рюша была полностью спрятана внутрь. Стачайте по периметру с припуском 1 см, срежьте уголки наискосок, выверните наволочку и аккуратно отпарьте рюшу. Готово — вставьте подушку!',
        },
      ],
      tipsTitle: 'Советы для аккуратного результата',
      tips: [
        '<strong>Букле и вельвет:</strong> скалывайте слои булавками перпендикулярно строчке и увеличьте длину стежка до 3,2–3,5 мм, чтобы слои не смещались под лапкой.',
        '<strong>Рюша на уголках:</strong> добавьте на 20–30% больше сборки именно на углах подушки — после выворачивания рюша ляжет красивыми мягкими волнами и не будет стягивать край.',
        '<strong>Для малышей:</strong> вместо бусин используйте глазки из чёрного фетра по размеру из PDF (Ø 7–12 мм) или вышивку мулине.',
        '<strong>Объём без перекоса:</strong> не набивайте сердечки слишком туго — мягкая подушечная набивка позволяет аккуратно пришить их потайным швом и сохраняет форму после стирки.',
      ],
      faqSummary: 'Частые вопросы (FAQ)',
      faqs: [
        { q: 'Как распечатать PDF в правильном масштабе 1:1?', a: 'В окне печати выберите бумагу A4 и «100% / Реальный размер» (Actual Size). Измерьте линейкой контрольный квадрат на листе — его стороны должны быть ровно 50 × 50 мм.' },
        { q: 'Можно ли сшить подушку без рюши?', a: 'Да! Просто пропустите шаг с полосой рюши и стачайте переднюю панель сразу с половинками спинки с запахом (припуск 1 см).' },
        { q: 'Зачем складывать полосу рюши вдвое?', a: 'Сгиб пополам даёт ровный красивый край без оверлока и обработки низа, при этом рюша лучше держит мягкую форму и смотрится аккуратно даже с изнанки.' },
        { q: 'Как стирать готовую подушку?', a: 'Снимите наволочку с внутренней подушки и стирайте на бережном режиме при 30 °C без сильного отжима. Сушите в расправленном виде, сердечки слегка взбейте руками.' },
      ],
      moreTitle: 'Другие бесплатные выкройки',
      more1Tag: 'PDF A4 · 3 размера',
      more1Name: 'Квадратная подушка-овечка →',
      more1Desc: 'Подушка из букле и вельвета 30, 40 и 45 см с накладной мордочкой и ушками.',
      more2Tag: 'PDF A4 · 1 лист',
      more2Name: 'Парные сердечки из фетра →',
      more2Desc: 'Валентинка, брелок или подвеска за 20 минут без швейной машинки.',
      more3Tag: 'Калькулятор + PDF',
      more3Name: 'Чехол на швейную машинку →',
      more3Desc: 'Стёганый чехол-органайзер с карманами, рюшей и бантами под ваши мерки.',
      footerNote: 'Бесплатные выкройки для личного творчества',
      footerPrivacy: 'Политика конфиденциальности',
      backToTop: 'Наверх ↑',
    },
    en: {
      htmlLang: 'en',
      pageTitle: '3D Hearts Ruffled Pillow — Free A4 PDF Pattern (30, 40, 45 cm) | CraftyNook Home',
      pageDesc: 'Free vector A4 PDF sewing patterns (1:1 scale, 50×50 mm test square) for a decorative pillow with plush 3D hearts, smooth rounded arms, and a soft ruffle in 3 sizes: 30×30, 40×40, and 45×45 cm.',
      brandSub: 'Sewing & Patterns',
      navCatalog: '← All Patterns',
      navFabrics: 'Fabrics',
      navSizes: 'Sizes & PDF',
      navMaterials: 'Materials',
      navSteps: 'Tutorial',
      navFaq: 'FAQ',
      heroBack: '← All Patterns',
      heroKicker: 'Home Sewing · Free A4 PDFs (1:1)',
      heroTitle: '3D Hearts Pillow with Ruffle',
      heroLead: 'A cozy decorative throw pillow featuring two plush 3D stuffed hearts, <strong>gently curved smooth rounded arms</strong> (no mitten bumps), and a gathered perimeter ruffle. Download exact vector A4 PDFs in <strong>30, 40, and 45 cm</strong> (12", 16", 18").',
      specLabel0: '3 ready sizes',
      specVal0: '30 · 40 · 45 cm (12 · 16 · 18")',
      specLabel1: 'Pattern pieces',
      specVal1: '2 hearts + smooth arms + eyes',
      specLabel2: 'Print format',
      specVal2: 'A4 PDF (1:1) · 50×50 mm square',
      specLabel3: 'Skill & time',
      specVal3: 'Beginner friendly · 1.5–2 hrs',
      heroCtaPdf: '↓ Download PDF Pattern',
      heroCtaFabrics: 'Choose fabric',
      heroImgAlt: 'Square cream boucle pillow with a gathered linen ruffle and two plush 3D fabric hearts holding smooth rounded hands',
      heroCaption: 'Shown: cream bouclé + flax linen ruffle (40×40 cm)',
      heroBadge: '3 A4 PDFs · 1:1',
      fabricsKicker: 'Step 1 · Texture & Palette',
      fabricsTitle: 'Preview 8 Fabric Options',
      fabricsDesc: 'Tap any swatch to preview how the heart pillow looks in bouclé, linen, corduroy, or vichy gingham — with recommended needle and stitch length tips.',
      swCreamTitle: 'Cream Bouclé + Ruffle',
      swCreamSub: 'As shown on cover',
      swSandTitle: 'Sand Bouclé',
      swSandSub: 'Warm textured tone',
      swLinenTitle: 'Natural Linen',
      swLinenSub: 'Unbleached & soft',
      swBeigeCordTitle: 'Beige Corduroy',
      swBeigeCordSub: 'Soft vertical wale',
      swSageTitle: 'Sage Linen',
      swSageSub: 'Calm botanical green',
      swBlueCordTitle: 'Dusty Blue Corduroy',
      swBlueCordSub: 'Nursery favorite',
      swCocoaTitle: 'Cocoa Linen',
      swCocoaSub: 'Warm coffee tone',
      swVichyTitle: 'Vichy Check',
      swVichySub: 'Cozy cotton gingham',
      metaLabelWeight: 'Weight',
      metaLabelNeedle: 'Needle & stitch',
      metaLabelRuffle: 'Ruffle',
      affLabel: 'Where to buy fabric:',
      affFabricHint: 'slot for your affiliate link to the selected fabric (~60 cm + heart scraps).',
      sizesKicker: 'Step 2 · Pick a Size & Download PDF',
      sizesTitle: 'Three Pillow Sizes (A4 PDF, 1:1 Scale)',
      sizesDesc: 'Click a size card to update the cutting table and PDF download button. Print A4 pages at <strong>100% / Actual Size</strong> and check the <strong>50 × 50 mm</strong> test square.',
      cardTag30: 'Compact',
      cardRole30: 'Nursery or accent pillow',
      cardMeta30: '2 A4 pages · 12 & 9.4 cm hearts',
      cardPdf30: '↓ Download PDF (30 cm)',
      cardTag40: 'Popular',
      cardRole40: 'Classic sofa size (as shown)',
      cardMeta40: '2 A4 pages · 15.2 & 12 cm hearts',
      cardPdf40: '↓ Download PDF (40 cm)',
      cardTag45: 'Sofa size',
      cardRole45: 'Large statement cushion',
      cardMeta45: '2 A4 pages · 16.8 & 13.2 cm hearts',
      cardPdf45: '↓ Download PDF (45 cm)',
      kpiLabelDims: 'Finished pillow',
      kpiLabelPdf: 'Sheets & margins',
      kpiLabelCheck: 'Scale check',
      kpiValCheck: '50 × 50 mm square (both pages)',
      kpiLabelSeam: 'Seam allowances',
      kpiValSeam: '7 mm hearts · 1 cm cover',
      detailMatBtn: 'Go to materials list',
      cutTitle: 'Cutting Table (seam allowances included)',
      cutNote: '*Piece the ruffle strip into a ring from 2–3 cuts if needed. Panels & ruffle cut by ruler (+1 cm); hearts & smooth arms from PDF (+7 mm).',
      cutColPiece: 'Piece',
      cutColQty: 'Qty',
      cutColSize: 'Cut size',
      materialsKicker: 'Step 3 · Prep',
      materialsTitle: 'Materials Checklist',
      materialsDesc: 'Quantities update automatically for your selected pillow size. Check off items as you gather them.',
      materialsHeading: 'What you will need',
      affToolsLabel: 'Recommended supplies:',
      affToolsHint: 'slot for affiliate links to polyfill stuffing, pillow inserts, and sewing pins.',
      stepsKicker: 'Step 4 · Tutorial',
      stepsTitle: 'How to Sew: 6 Easy Steps',
      stepsDesc: 'Check off completed steps — your progress saves right in your browser. Straight seams make this a relaxing weekend project.',
      progressLabel: 'Sewing progress',
      btnPrint: 'Print guide',
      btnReset: 'Reset',
      steps: [
        {
          title: 'Print PDF at 100% & cut pieces',
          body: 'Print the selected PDF at <strong>100% / Actual Size</strong> and verify the test square measures exactly <strong>50 × 50 mm</strong>. Cut 2 large heart pieces, 2 small heart pieces, and 4 smooth rounded arms (2 in each heart fabric). Cut the front panel, 2 envelope back panels, and the ruffle strip using the cutting table above.',
        },
        {
          title: 'Sew & stuff the plush 3D hearts',
          body: 'Pin each heart pair right sides together and stitch along the dashed seam line (7 mm allowance), leaving a ~4 cm opening along one lower side. Clip the top center cleft carefully (stopping 2 mm from stitches) and trim the bottom point. Turn right side out, stuff lightly for a soft plump shape, and close the opening with a ladder stitch.',
        },
        {
          title: 'Sew the smooth rounded arms (no mittens)',
          body: 'Place each arm capsule pair right sides together and stitch around with a 7 mm seam allowance, leaving a ~2.5 cm gap on the straight lower side. Clip curves, turn right side out with a chopstick, stuff softly, and slip-stitch the gap closed.',
        },
        {
          title: 'Add eyes, smiles & join hands',
          body: 'Using the PDF placement guides, add eyes (black felt circles, beads, or satin-stitched French knots) and embroider a delicate smile with 3 strands of dark brown floss. Hand-stitch the outer ends of the arms to the sides of the hearts, then join the rounded inner tips at the center so they hold hands.',
        },
        {
          title: 'Attach hearts & baste the ruffle',
          body: 'Center the hearts on the front panel and anchor them cleanly with a ladder stitch about 1–1.5 cm inside the perimeter so they stay wonderfully 3D. Join the ruffle strip into a ring, fold lengthwise wrong sides together, and run two basting lines (4–5 mm stitch) at 5 mm and 9 mm from the raw edge. Gather evenly (add extra fullness at corners) and baste around the right side of the front panel, <strong>raw edges flush, fold pointing inward</strong>.',
        },
        {
          title: 'Finish the envelope pillow cover',
          body: 'Hem one straight edge on each back panel with a 1 + 1 cm double fold. Place both back panels <strong>right sides together</strong> with the front panel, overlapping 10–13 cm across the center, making sure the ruffle stays tucked inside. Stitch all around at 1 cm seam allowance, clip corners diagonally, turn right side out, and gently steam the ruffle flat. Slip in your insert and enjoy!',
        },
      ],
      tipsTitle: 'Tips for a Crisp Finish',
      tips: [
        '<strong>Bouclé & corduroy:</strong> pin perpendicular to the stitching line and lengthen your stitch to 3.2–3.5 mm so textured piles feed evenly.',
        '<strong>Corners of the ruffle:</strong> ease 20–30% extra gathers right around each corner so the ruffle fans out softly instead of cupping inward.',
        '<strong>Baby-safe eyes:</strong> skip beads and stitch black felt circles (Ø 7–12 mm from the PDF) or embroider eyes with cotton floss.',
        '<strong>Soft stuffing:</strong> keep the hearts moderately plump so they stay easy to tack down invisibly and hold their shape after washing.',
      ],
      faqSummary: 'Frequently Asked Questions',
      faqs: [
        { q: 'How do I print the PDF at exact 1:1 scale?', a: 'Choose A4 paper and select "100% / Actual Size" in your print dialog. Measure the test square on the printed sheet — it must read exactly 50 × 50 mm.' },
        { q: 'Can I sew this pillow without a ruffle?', a: 'Yes! Skip the ruffle strip and stitch the front panel straight to the overlapping envelope back panels with a 1 cm seam allowance.' },
        { q: 'Why is the ruffle strip folded in half?', a: 'Folding creates a clean double-layer edge with zero hemming or serging required, giving the ruffle soft body on both front and back.' },
        { q: 'How should I wash the finished pillow?', a: 'Remove the cover from the insert and wash gently at 30 °C (cold delicate cycle). Dry flat and fluff the 3D hearts lightly by hand.' },
      ],
      moreTitle: 'More Free Patterns',
      more1Tag: 'A4 PDF · 3 sizes',
      more1Name: 'Square Sheep Pillow →',
      more1Desc: 'Bouclé & corduroy cushion in 30, 40, and 45 cm with floppy ears and muzzle.',
      more2Tag: 'A4 PDF · 1 sheet',
      more2Name: 'Felt Hearts Holding Hands →',
      more2Desc: 'No-machine Valentine ornament or keychain sewn by hand in 20 minutes.',
      more3Tag: 'Calculator + PDF',
      more3Name: 'Sewing Machine Cover →',
      more3Desc: 'Quilted organizer cover with pockets, ruffle, and side bows for any size.',
      footerNote: 'Free patterns for personal creative projects',
      footerPrivacy: 'Privacy Policy',
      backToTop: 'Back to top ↑',
    },
  };

  /* --- Вспомогательные функции --- */
  function readProgress() {
    try {
      return JSON.parse(window.localStorage.getItem(STORAGE_PROGRESS_KEY) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function saveProgress(data) {
    try {
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function buildHref(base, lang) {
    try {
      const url = new URL(base, window.location.href);
      url.searchParams.set('lang', lang);
      return url.toString();
    } catch (_) {
      return base + (base.includes('?') ? '&' : '?') + 'lang=' + lang;
    }
  }

  function detectInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('lang') || '').toLowerCase();
      if (SUPPORTED_LANGS.includes(q)) return q;
    } catch (_) {}
    try {
      const saved = (window.localStorage.getItem(STORAGE_LANG_KEY) || '').toLowerCase();
      if (SUPPORTED_LANGS.includes(saved)) return saved;
    } catch (_) {}
    return 'ru';
  }

  /* --- Рендер SVG предпросмотра ткани --- */
  function renderFabricSvg() {
    const svg = document.getElementById('fabric-preview-svg');
    if (!svg) return;
    const f = FABRICS[currentFabric] || FABRICS['cream-boucle-ruffle'];

    let patternDef = '';
    if (f.patternType === 'boucle') {
      patternDef = `
        <pattern id="fpTex" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="${f.baseColor}"/>
          <circle cx="3.5" cy="3.5" r="2.1" fill="${f.patternInk}" opacity="0.28"/>
          <circle cx="10.5" cy="4.2" r="1.7" fill="#ffffff" opacity="0.45"/>
          <circle cx="6.2" cy="10.2" r="2.2" fill="${f.patternInk}" opacity="0.24"/>
          <circle cx="12.2" cy="11.2" r="1.5" fill="#ffffff" opacity="0.38"/>
        </pattern>`;
    } else if (f.patternType === 'corduroy') {
      patternDef = `
        <pattern id="fpTex" width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="${f.baseColor}"/>
          <rect x="0" y="0" width="3.2" height="9" fill="${f.patternInk}" opacity="0.26"/>
          <rect x="4.5" y="0" width="1.6" height="9" fill="#ffffff" opacity="0.18"/>
        </pattern>`;
    } else if (f.patternType === 'vichy') {
      patternDef = `
        <pattern id="fpTex" width="22" height="22" patternUnits="userSpaceOnUse">
          <rect width="22" height="22" fill="${f.baseColor}"/>
          <rect x="0" y="0" width="11" height="22" fill="${f.patternInk}" opacity="0.34"/>
          <rect x="0" y="0" width="22" height="11" fill="${f.patternInk}" opacity="0.34"/>
        </pattern>`;
    } else {
      patternDef = `
        <pattern id="fpTex" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="${f.baseColor}"/>
          <line x1="0" y1="2" x2="8" y2="2" stroke="${f.patternInk}" stroke-width="0.6" opacity="0.28"/>
          <line x1="0" y1="6" x2="8" y2="6" stroke="${f.patternInk}" stroke-width="0.5" opacity="0.18"/>
          <line x1="3" y1="0" x2="3" y2="8" stroke="${f.patternInk}" stroke-width="0.6" opacity="0.24"/>
          <line x1="7" y1="0" x2="7" y2="8" stroke="${f.patternInk}" stroke-width="0.5" opacity="0.18"/>
        </pattern>`;
    }

    // Мягкая волнистая рюша вокруг квадрата подушки
    svg.innerHTML = `
      <defs>
        ${patternDef}
        <filter id="softShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#3b2f2f" flood-opacity="0.14"/>
        </filter>
        <filter id="heartDepth" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3.2" flood-color="#3b2f2f" flood-opacity="0.16"/>
        </filter>
      </defs>

      <!-- Мягкая рюша по периметру -->
      <g filter="url(#softShadow)">
        <rect x="28" y="28" width="304" height="304" rx="28" fill="${f.ruffleColor}" stroke="${f.ruffleStroke}" stroke-width="2" stroke-dasharray="10,6"/>
        <rect x="38" y="38" width="284" height="284" rx="20" fill="${f.ruffleColor}" opacity="0.72" stroke="${f.ruffleStroke}" stroke-width="1"/>
      </g>

      <!-- Квадратная подушка -->
      <rect x="52" y="52" width="256" height="256" rx="18" fill="url(#fpTex)" stroke="#5c4d48" stroke-width="2" stroke-opacity="0.32"/>

      <!-- Большое объёмное сердце (симметричное) -->
      <g transform="translate(136,184)" filter="url(#heartDepth)">
        <path d="M 0,-36 C -10,-62 -56,-62 -56,-20 C -56,14 -24,36 0,58 C 24,36 56,14 56,-20 C 56,-62 10,-62 0,-36 Z"
              fill="${f.bigHeart}" stroke="#4a3a35" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="-17" cy="-8" r="3.6" fill="#2d2424"/>
        <circle cx="17" cy="-8" r="3.6" fill="#2d2424"/>
        <circle cx="-16" cy="-9.2" r="1.1" fill="#ffffff" opacity="0.85"/>
        <circle cx="18" cy="-9.2" r="1.1" fill="#ffffff" opacity="0.85"/>
        <path d="M -8,4 Q 0,13 8,4" fill="none" stroke="#2d2424" stroke-width="2.1" stroke-linecap="round"/>
      </g>

      <!-- Малое объёмное сердце (симметричное) -->
      <g transform="translate(232,196)" filter="url(#heartDepth)">
        <path d="M 0,-28 C -8,-49 -44,-49 -44,-16 C -44,11 -19,29 0,46 C 19,29 44,11 44,-16 C 44,-49 8,-49 0,-28 Z"
              fill="${f.smallHeart}" stroke="#4a3a35" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="-13" cy="-6" r="3.1" fill="#2d2424"/>
        <circle cx="13" cy="-6" r="3.1" fill="#2d2424"/>
        <circle cx="-12" cy="-7" r="0.95" fill="#ffffff" opacity="0.85"/>
        <circle cx="14" cy="-7" r="0.95" fill="#ffffff" opacity="0.85"/>
        <path d="M -6.5,3.5 Q 0,10.5 6.5,3.5" fill="none" stroke="#2d2424" stroke-width="1.9" stroke-linecap="round"/>
      </g>

      <!-- Изогнутые скруглённые ручки-капсулы без «варежек» (внахлёст, как на фото) -->
      <g fill="none" stroke-linecap="round">
        <!-- Левая ручка (розовая/основная) мягко идёт под правую -->
        <path d="M 132,213 Q 158,229 190,224" stroke="#4a3a35" stroke-width="18" opacity="0.28"/>
        <path d="M 132,213 Q 158,229 190,224" stroke="${f.armBig}" stroke-width="15"/>
        <!-- Правая ручка (молочная/контрастная) плавно ложится поверх -->
        <path d="M 232,214 Q 207,230 176,225" stroke="#4a3a35" stroke-width="18" opacity="0.30"/>
        <path d="M 232,214 Q 207,230 176,225" stroke="${f.armSmall}" stroke-width="15"/>
      </g>
    `;
  }

  function updateFabricUI() {
    const f = FABRICS[currentFabric] || FABRICS['cream-boucle-ruffle'];
    const txt = f[currentLang] || f.ru;

    document.querySelectorAll('.swatch-btn[data-fabric]').forEach((btn) => {
      const active = btn.dataset.fabric === currentFabric;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const previewName = document.getElementById('fabric-preview-name');
    const previewPair = document.getElementById('fabric-preview-pair');
    const infoTitle = document.getElementById('fabric-info-title');
    const infoDesc = document.getElementById('fabric-info-desc');
    const metaWeight = document.getElementById('fabric-meta-weight');
    const metaNeedle = document.getElementById('fabric-meta-needle');
    const metaRuffle = document.getElementById('fabric-meta-ruffle');

    if (previewName) previewName.textContent = txt.name;
    if (previewPair) previewPair.textContent = txt.pair;
    if (infoTitle) infoTitle.textContent = txt.name;
    if (infoDesc) infoDesc.textContent = txt.desc;
    if (metaWeight) metaWeight.textContent = txt.weight;
    if (metaNeedle) metaNeedle.textContent = txt.needle;
    if (metaRuffle) metaRuffle.textContent = txt.ruffle;

    renderFabricSvg();
  }

  /* --- Рендер материалов и прогресса --- */
  function renderMaterials() {
    const list = document.getElementById('materials-list');
    if (!list) return;
    const spec = SIZES[currentSize] || SIZES['40cm'];
    const mats = (spec[currentLang] || spec.ru).materials;
    const badge = document.getElementById('materials-size-badge');
    if (badge) badge.textContent = `${spec.cm} (${spec.in})`;

    const progress = readProgress();
    list.innerHTML = '';
    mats.forEach((m) => {
      const checked = Boolean(progress['mat_' + m.id]);
      const li = document.createElement('li');
      const label = document.createElement('label');
      label.className = 'checklist-item' + (checked ? ' is-done' : '');

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('change', () => {
        const p = readProgress();
        p['mat_' + m.id] = cb.checked;
        saveProgress(p);
        label.classList.toggle('is-done', cb.checked);
      });

      const textWrap = document.createElement('span');
      const nameEl = document.createElement('span');
      nameEl.className = 'check-name';
      nameEl.textContent = m.name;
      const amtEl = document.createElement('span');
      amtEl.className = 'check-amount';
      amtEl.textContent = m.amount;

      textWrap.appendChild(nameEl);
      textWrap.appendChild(amtEl);
      label.appendChild(cb);
      label.appendChild(textWrap);
      li.appendChild(label);
      list.appendChild(li);
    });
  }

  function updateStepProgressBar(total) {
    const progress = readProgress();
    let done = 0;
    for (let i = 0; i < total; i++) {
      if (progress['step_' + i]) done++;
    }
    const pct = total ? Math.round((done / total) * 100) : 0;
    const countEl = document.getElementById('steps-progress-count');
    const fillEl = document.getElementById('steps-progress-fill');
    if (countEl) countEl.textContent = `${done} / ${total} (${pct}%)`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  function renderSteps() {
    const wrap = document.getElementById('steps-list');
    if (!wrap) return;
    const steps = (I18N[currentLang] || I18N.ru).steps;
    const progress = readProgress();
    wrap.innerHTML = '';

    steps.forEach((step, idx) => {
      const done = Boolean(progress['step_' + idx]);
      const card = document.createElement('article');
      card.className = 'step-card' + (done ? ' is-done' : '');

      const head = document.createElement('label');
      head.className = 'step-header';

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'step-checkbox';
      cb.checked = done;
      cb.addEventListener('change', () => {
        const p = readProgress();
        p['step_' + idx] = cb.checked;
        saveProgress(p);
        card.classList.toggle('is-done', cb.checked);
        updateStepProgressBar(steps.length);
      });

      const num = document.createElement('span');
      num.className = 'step-num';
      num.textContent = String(idx + 1);

      const h3 = document.createElement('h3');
      h3.className = 'step-title';
      h3.textContent = step.title;

      const body = document.createElement('p');
      body.className = 'step-body';
      body.innerHTML = step.body;

      head.appendChild(cb);
      head.appendChild(num);
      head.appendChild(h3);
      card.appendChild(head);
      card.appendChild(body);
      wrap.appendChild(card);
    });

    updateStepProgressBar(steps.length);
  }

  function renderTipsAndFaq() {
    const t = I18N[currentLang] || I18N.ru;
    const tipsList = document.getElementById('tips-list');
    if (tipsList) {
      tipsList.innerHTML = t.tips.map((html) => `<li>${html}</li>`).join('');
    }
    const faqBody = document.getElementById('faq-body');
    if (faqBody) {
      faqBody.innerHTML = t.faqs
        .map((item) => `<div class="faq-qa"><h3 class="faq-q">${item.q}</h3><p class="faq-a">${item.a}</p></div>`)
        .join('');
    }
  }

  /* --- Обновление размера, таблицы раскроя и ссылки PDF --- */
  function updateSizeUI() {
    const spec = SIZES[currentSize] || SIZES['40cm'];
    const txt = spec[currentLang] || spec.ru;

    document.querySelectorAll('.size-card[data-size]').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.size === currentSize);
    });

    const dTitle = document.getElementById('detail-title');
    const dSub = document.getElementById('detail-subtitle');
    const kpiDims = document.getElementById('kpi-dims');
    const kpiPdf = document.getElementById('kpi-pdf');
    const pdfBtn = document.getElementById('detail-pdf-btn');
    const tbody = document.getElementById('cut-table-body');

    if (dTitle) dTitle.textContent = txt.detailTitle;
    if (dSub) dSub.textContent = txt.detailSub;
    if (kpiDims) kpiDims.textContent = `${spec.cm} (${spec.in})`;
    if (kpiPdf) kpiPdf.textContent = txt.pdfVal;

    if (pdfBtn) {
      pdfBtn.setAttribute('href', spec.pdf);
      pdfBtn.setAttribute('download', spec.file);
      pdfBtn.setAttribute('data-pdf-size', currentSize);
      pdfBtn.textContent = txt.pdfBtn;
    }

    if (tbody) {
      tbody.innerHTML = txt.rows
        .map(
          ([piece, qty, size]) =>
            `<tr><td>${piece}</td><td>${qty}</td><td class="cut-val">${size}</td></tr>`
        )
        .join('');
    }

    renderMaterials();
  }

  /* --- Переключение языка RU / EN --- */
  function applyLanguage(lang, updateUrl) {
    currentLang = SUPPORTED_LANGS.includes(lang) ? lang : 'ru';
    const t = I18N[currentLang];

    document.documentElement.lang = t.htmlLang;
    document.title = t.pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', t.pageDesc);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.textContent = t[key];
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.innerHTML = t[key];
      }
    });

    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const key = el.getAttribute('data-i18n-alt');
      if (key && Object.prototype.hasOwnProperty.call(t, key)) {
        el.setAttribute('alt', t[key]);
      }
    });

    document.querySelectorAll('[data-base-href]').forEach((link) => {
      const base = link.getAttribute('data-base-href');
      if (base) link.setAttribute('href', buildHref(base, currentLang));
    });

    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const active = btn.dataset.lang === currentLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Блок Дзена и кнопка в шапке/подвале — СТРОГО только для RU
    const isRu = currentLang === 'ru';
    document.querySelectorAll('[data-ru-only]').forEach((el) => {
      el.hidden = !isRu;
    });

    const versionEl = document.getElementById('app-version');
    if (versionEl) versionEl.textContent = APP_VERSION;

    updateFabricUI();
    updateSizeUI();
    renderSteps();
    renderTipsAndFaq();

    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, currentLang);
    } catch (_) {}

    if (updateUrl && window.history && typeof window.history.replaceState === 'function') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('lang', currentLang);
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      } catch (_) {}
    }
  }

  function init() {
    // Язык
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang, true));
    });

    // Свотчи тканей (8 шт.)
    document.querySelectorAll('.swatch-btn[data-fabric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFabric = btn.dataset.fabric;
        updateFabricUI();
      });
    });

    // Карточки размеров (30, 40, 45 см)
    document.querySelectorAll('.size-card[data-size]').forEach((card) => {
      const select = (evt) => {
        if (evt.target && evt.target.closest('a[data-pdf-size]')) return;
        currentSize = card.dataset.size;
        updateSizeUI();
      };
      card.addEventListener('click', select);
      card.addEventListener('keydown', (evt) => {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          currentSize = card.dataset.size;
          updateSizeUI();
        }
      });
    });

    // Цель Яндекс.Метрики download_pdf для всех PDF-ссылок
    document.addEventListener('click', (evt) => {
      const pdfLink = evt.target && evt.target.closest('a[data-pdf-size]');
      if (pdfLink && typeof window.ym === 'function') {
        window.ym(YM_COUNTER_ID, 'reachGoal', 'download_pdf', {
          pattern: 'hearts-pillow',
          size: pdfLink.getAttribute('data-pdf-size'),
          fabric: currentFabric,
          lang: currentLang,
        });
      }

      const dzenLink = evt.target && evt.target.closest('[data-dzen-link]');
      if (dzenLink && typeof window.ym === 'function') {
        window.ym(YM_COUNTER_ID, 'reachGoal', 'click_dzen', {
          page: 'hearts-pillow',
        });
      }
    });

    // Кнопки печати и сброса прогресса
    const printBtn = document.getElementById('print-guide-btn');
    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
    }

    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        saveProgress({});
        renderMaterials();
        renderSteps();
      });
    }

    applyLanguage(detectInitialLang(), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
