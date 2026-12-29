import {BIBLE_BOOKS} from './books';
import type {ReadingPlan, ReadingPlanDay} from '../types';

function buildMonthlyPsalmsWisdom(): ReadingPlanDay[] {
  const days: ReadingPlanDay[] = [];
  const psalmsRotation = [
    1, 2, 3, 4, 8, 16, 19, 23, 24, 27,
    30, 32, 34, 37, 40, 42, 46, 51, 63, 67,
    84, 90, 91, 95, 100, 103, 118, 121, 139, 150,
  ];
  const proverbsRotation = [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    21, 22, 23, 24, 25, 26, 27, 28, 29, 31,
  ];
  for (let i = 0; i < 30; i++) {
    const pCh = psalmsRotation[i];
    const prCh = proverbsRotation[i];
    days.push({
      day: i + 1,
      titleEn: `Psalm ${pCh} & Proverbs ${prCh}`,
      titleYo: `Orin Dáfídì ${pCh} & Òwe ${prCh}`,
      readings: [
        {bookId: 'psalms', chapter: pCh},
        {bookId: 'proverbs', chapter: prCh},
      ],
      memoryRef: `Psalm ${pCh}`,
      memoryVerseEn:
        pCh === 23
          ? 'The LORD is my shepherd; I shall not want.'
          : pCh === 91
            ? 'He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.'
            : pCh === 121
              ? 'My help cometh from the LORD, which made heaven and earth.'
              : pCh === 1
                ? 'Blessed is the man that walketh not in the counsel of the ungodly.'
                : 'Meditate on praise and wisdom as you walk with God today.',
      memoryVerseYo:
        pCh === 23
          ? 'Olúwa ni olùṣọ́-àgùntàn mi; èmi kì yóò ṣe aláìní.'
          : pCh === 91
            ? 'Ẹni tí ó bá ń gbé ibi ìkọ̀kọ̀ Ọ̀gá-ògo ni yóò máa gbé abẹ́ òjìji Olódùmarè.'
            : pCh === 121
              ? 'Ìrànlọ́wọ́ mi ti ọ̀dọ̀ Olúwa wá, ẹni tí ó dá ọ̀run àti ayé.'
              : pCh === 1
                ? 'Ìbùkún ni fún ọkùnrin náà tí kò rìn ní ìmọ̀ àwọn ènìyàn búburú.'
                : 'Ṣe àṣàrò lórí ìyìn àti ọgbọ́n nígbà tí o bá ń rìn pẹ̀lú Ọlọ́run lónìí.',
    });
  }
  return days;
}

function buildMonthlyNewTestament(): ReadingPlanDay[] {
  const sequence: Array<{bookId: string; chapter: number; en: string; yo: string}> = [
    {bookId: 'matthew', chapter: 5, en: 'Sermon on the Mount', yo: 'Ìwàásù Orí Òkè'},
    {bookId: 'matthew', chapter: 6, en: 'The Lord’s Prayer', yo: 'Àdúrà Olúwa'},
    {bookId: 'matthew', chapter: 7, en: 'Built on the Rock', yo: 'Ilé Lórí Àpáta'},
    {bookId: 'matthew', chapter: 11, en: 'Come Unto Me', yo: 'Ẹ Wá Sọ́dọ̀ Mi'},
    {bookId: 'matthew', chapter: 28, en: 'The Great Commission', yo: 'Àṣẹ Ńlá Náà'},
    {bookId: 'mark', chapter: 4, en: 'Parables & Still Storm', yo: 'Àwọn Òwe & Ìdákẹ́ Ìjì'},
    {bookId: 'mark', chapter: 10, en: 'Heart of a Servant', yo: 'Ọkàn Ìránṣẹ́'},
    {bookId: 'luke', chapter: 2, en: 'Birth of Jesus', yo: 'Ìbí Jésù'},
    {bookId: 'luke', chapter: 10, en: 'The Good Samaritan', yo: 'Ará Samáríà Rere'},
    {bookId: 'luke', chapter: 15, en: 'Lost & Found', yo: 'Ohun Tí Ó Sọnù'},
    {bookId: 'john', chapter: 1, en: 'The Word Made Flesh', yo: 'Ọ̀rọ̀ Náà Di Ara'},
    {bookId: 'john', chapter: 3, en: 'God So Loved the World', yo: 'Ọlọ́run Fẹ́ Aráyé'},
    {bookId: 'john', chapter: 10, en: 'The Good Shepherd', yo: 'Olùṣọ́-Àgùntàn Rere'},
    {bookId: 'john', chapter: 14, en: 'Way, Truth & Life', yo: 'Ọ̀nà, Òtítọ́ & Ìyè'},
    {bookId: 'john', chapter: 15, en: 'The True Vine', yo: 'Àjàrà Òtítọ́'},
    {bookId: 'acts', chapter: 2, en: 'Day of Pentecost', yo: 'Ọjọ́ Pẹ́ńtíkọ́sì'},
    {bookId: 'acts', chapter: 9, en: 'Road to Damascus', yo: 'Ọ̀nà Damásíkù'},
    {bookId: 'romans', chapter: 5, en: 'Peace With God', yo: 'Àlàáfíà Pẹ̀lú Ọlọ́run'},
    {bookId: 'romans', chapter: 8, en: 'Life in the Spirit', yo: 'Ìyè Nínú Ẹ̀mí'},
    {bookId: 'romans', chapter: 12, en: 'Living Sacrifice', yo: 'Ẹbọ Ààyè'},
    {bookId: '1-corinthians', chapter: 13, en: 'The Way of Love', yo: 'Ọ̀nà Ìfẹ́'},
    {bookId: '2-corinthians', chapter: 5, en: 'New Creation', yo: 'Ẹ̀dá Tuntun'},
    {bookId: 'galatians', chapter: 5, en: 'Fruit of the Spirit', yo: 'Èso ti Ẹ̀mí'},
    {bookId: 'ephesians', chapter: 6, en: 'Armour of God', yo: 'Ìhámọ́ra Ọlọ́run'},
    {bookId: 'philippians', chapter: 4, en: 'Peace & Contentment', yo: 'Àlàáfíà & Ìtẹ́lọ́rùn'},
    {bookId: 'colossians', chapter: 3, en: 'Set Minds Above', yo: 'Erò Òkè'},
    {bookId: 'hebrews', chapter: 11, en: 'Hall of Faith', yo: 'Àwọn Akọni Ìgbàgbọ́'},
    {bookId: 'james', chapter: 1, en: 'Wisdom & Trials', yo: 'Ọgbọ́n Nínú Àdánwò'},
    {bookId: '1-john', chapter: 4, en: 'God Is Love', yo: 'Ọlọ́run Ni Ìfẹ́'},
    {bookId: 'revelation', chapter: 21, en: 'All Things New', yo: 'Ohun Gbogbo Di Tuntun'},
  ];

  return sequence.map((item, idx) => ({
    day: idx + 1,
    titleEn: item.en,
    titleYo: item.yo,
    readings: [{bookId: item.bookId, chapter: item.chapter}],
    memoryRef: `Day ${idx + 1}`,
    memoryVerseEn: 'Reflect on Christ’s grace and live out today’s passage in peace.',
    memoryVerseYo: 'Ṣe àṣàrò lórí oore-ọ̀fẹ́ Krístì kí o sì fi àlàáfíà gbé ọ̀rọ̀ òní.',
  }));
}

function buildYearlyBiblePlan(): ReadingPlanDay[] {
  // Flatten all 1,189 chapters across all 66 canonical books and distribute evenly across 365 days
  const allChapters: Array<{bookId: string; bookName: string; yoName: string; chapter: number}> = [];
  for (const b of BIBLE_BOOKS) {
    for (let ch = 1; ch <= b.chapters; ch++) {
      allChapters.push({bookId: b.id, bookName: b.name, yoName: b.yoName, chapter: ch});
    }
  }

  const totalDays = 365;
  const totalChapters = allChapters.length;
  const days: ReadingPlanDay[] = [];

  // Month boundaries (365 days)
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const dayToMonth = (d: number) => {
    let rem = d;
    for (let m = 0; m < monthDays.length; m++) {
      if (rem <= monthDays[m]) return m + 1;
      rem -= monthDays[m];
    }
    return 12;
  };

  for (let d = 1; d <= totalDays; d++) {
    const startIdx = Math.floor(((d - 1) * totalChapters) / totalDays);
    const endIdx = Math.floor((d * totalChapters) / totalDays);
    const slice = allChapters.slice(startIdx, Math.max(startIdx + 1, endIdx));
    const first = slice[0];
    const last = slice[slice.length - 1];

    const rangeLabelEn =
      first.bookId === last.bookId
        ? slice.length === 1
          ? `${first.bookName} ${first.chapter}`
          : `${first.bookName} ${first.chapter}–${last.chapter}`
        : `${first.bookName} ${first.chapter} – ${last.bookName} ${last.chapter}`;

    const rangeLabelYo =
      first.bookId === last.bookId
        ? slice.length === 1
          ? `${first.yoName} ${first.chapter}`
          : `${first.yoName} ${first.chapter}–${last.chapter}`
        : `${first.yoName} ${first.chapter} – ${last.yoName} ${last.chapter}`;

    days.push({
      day: d,
      month: dayToMonth(d),
      titleEn: rangeLabelEn,
      titleYo: rangeLabelYo,
      readings: slice.map((s) => ({bookId: s.bookId, chapter: s.chapter})),
      memoryRef: rangeLabelEn,
      memoryVerseEn: 'Steady daily reading builds lasting wisdom across all 66 books.',
      memoryVerseYo: 'Kíkà ojoojúmọ́ ń kọ́ ọgbọ́n títí láé jákèjádò gbogbo ìwé mẹ́rìndínláàádọ́rin.',
    });
  }

  return days;
}

export const YEARLY_MONTH_NAMES_EN = [
  'January · Month 1',
  'February · Month 2',
  'March · Month 3',
  'April · Month 4',
  'May · Month 5',
  'June · Month 6',
  'July · Month 7',
  'August · Month 8',
  'September · Month 9',
  'October · Month 10',
  'November · Month 11',
  'December · Month 12',
];

export const YEARLY_MONTH_NAMES_YO = [
  'Ṣẹ́rẹ́ · Oṣù 1',
  'Èrèlè · Oṣù 2',
  'Ẹrẹ́nà · Oṣù 3',
  'Ìgbé · Oṣù 4',
  'Ẹ̀bibi · Oṣù 5',
  'Òkúdu · Oṣù 6',
  'Agẹmọ · Oṣù 7',
  'Ògún · Oṣù 8',
  'Ọwẹ́wẹ̀ · Oṣù 9',
  'Ọ̀wàrà · Oṣù 10',
  'Bélú · Oṣù 11',
  'Ọ̀pẹ́ · Oṣù 12',
];

export const READING_PLANS: ReadingPlan[] = [
  // DAILY (Short Focused Plans)
  {
    id: 'foundations-7',
    cadence: 'daily',
    titleEn: '7 Days of Peace & Strength',
    titleYo: 'Ọjọ́ 7 Àlàáfíà àti Agbára',
    descriptionEn:
      'A calm week of beloved Psalms, Gospels, and Epistles crafted to steady the heart morning and night. Every chapter is available offline.',
    descriptionYo:
      'Ọ̀sẹ̀ kan ti àwọn Orin Dáfídì, Ìhìnrere àti Lẹ́tà tí ó ń fún ọkàn ní àlàáfíà. Gbogbo orí wà láìsí íńtánẹ́ẹ̀tì.',
    durationDays: 7,
    cover: '/src/assets/images/plan_gospels_cover_1798186173230.jpg',
    days: [
      {
        day: 1,
        titleEn: 'The Good Shepherd',
        titleYo: 'Olùṣọ́-Àgùntàn Rere',
        readings: [{bookId: 'psalms', chapter: 23}],
        memoryRef: 'Psalm 23:1',
        memoryVerseEn: 'The LORD is my shepherd; I shall not want.',
        memoryVerseYo: 'Olúwa ni olùṣọ́-àgùntàn mi; èmi kì yóò ṣe aláìní.',
      },
      {
        day: 2,
        titleEn: 'Shelter in the Storm',
        titleYo: 'Ìbòji Lábẹ́ Olódùmarè',
        readings: [{bookId: 'psalms', chapter: 91}],
        memoryRef: 'Psalm 91:1',
        memoryVerseEn:
          'He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.',
        memoryVerseYo:
          'Ẹni tí ó bá ń gbé ibi ìkọ̀kọ̀ Ọ̀gá-ògo ni yóò máa gbé abẹ́ òjìji Olódùmarè.',
      },
      {
        day: 3,
        titleEn: 'Wisdom for the Path',
        titleYo: 'Ọgbọ́n Fún Ọ̀nà Wa',
        readings: [{bookId: 'proverbs', chapter: 3}],
        memoryRef: 'Proverbs 3:5–6',
        memoryVerseEn:
          'Trust in the LORD with all thine heart; and lean not unto thine own understanding.',
        memoryVerseYo: 'Fi gbogbo ọkàn rẹ gbẹ́kẹ̀lé Olúwa; má sì ṣe gbẹ́kẹ̀lé òye ara rẹ.',
      },
      {
        day: 4,
        titleEn: 'Renewed Strength',
        titleYo: 'Ìsọdọtun Agbára',
        readings: [{bookId: 'isaiah', chapter: 40}],
        memoryRef: 'Isaiah 40:31',
        memoryVerseEn:
          'They that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.',
        memoryVerseYo:
          'Àwọn tí ó dúró de Olúwa yóò tún agbára wọn ṣe; wọn yóò fi ìyẹ́ gòkè bí idì.',
      },
      {
        day: 5,
        titleEn: 'Peace I Leave With You',
        titleYo: 'Àlàáfíà Mo Fi Sílẹ̀',
        readings: [{bookId: 'john', chapter: 14}],
        memoryRef: 'John 14:27',
        memoryVerseEn:
          'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you.',
        memoryVerseYo: 'Àlàáfíà ni mo fi sílẹ̀ fún yín, àlàáfíà mi ni mo fi fún yín.',
      },
      {
        day: 6,
        titleEn: 'More Than Conquerors',
        titleYo: 'Àwa Ju Aṣẹ́gun Lọ',
        readings: [{bookId: 'romans', chapter: 8}],
        memoryRef: 'Romans 8:28',
        memoryVerseEn:
          'And we know that all things work together for good to them that love God.',
        memoryVerseYo: 'Àwa sì mọ̀ pé ohun gbogbo ń ṣiṣẹ́ pọ̀ sí rere fún àwọn tí ó fẹ́ Ọlọ́run.',
      },
      {
        day: 7,
        titleEn: 'Rejoice & Pray',
        titleYo: 'Ẹ Yọ̀ Kí Ẹ Sì Gbàdúrà',
        readings: [{bookId: 'philippians', chapter: 4}],
        memoryRef: 'Philippians 4:13',
        memoryVerseEn: 'I can do all things through Christ which strengtheneth me.',
        memoryVerseYo: 'Èmi lè ṣe ohun gbogbo nípa Krístì tí ń fún mi ní agbára.',
      },
    ],
  },
  {
    id: 'gospels-core-5',
    cadence: 'daily',
    titleEn: 'Words of Christ (5 Days)',
    titleYo: 'Ọ̀rọ̀ Krístì (Ọjọ́ 5)',
    descriptionEn:
      'Walk through the core teachings of Jesus in Matthew and John with bilingual KJV and Yorùbá reflections.',
    descriptionYo:
      'Rìn nínú ẹ̀kọ́ pàtàkì Jésù ní Mátíù àti Jòhánù pẹ̀lú ìtọ́kasí Gẹ̀ẹ́sì àti Yorùbá.',
    durationDays: 5,
    days: [
      {
        day: 1,
        titleEn: 'The Beatitudes',
        titleYo: 'Àwọn Ìbùkún',
        readings: [{bookId: 'matthew', chapter: 5}],
        memoryRef: 'Matthew 5:14',
        memoryVerseEn: 'Ye are the light of the world. A city that is set on an hill cannot be hid.',
        memoryVerseYo: 'Ẹ̀yin ni ìmọ́lẹ̀ ayé. Ìlú tí a tẹ̀ sórí òkè kò lè fara pamọ́.',
      },
      {
        day: 2,
        titleEn: 'The Lord’s Prayer',
        titleYo: 'Àdúrà Olúwa',
        readings: [{bookId: 'matthew', chapter: 6}],
        memoryRef: 'Matthew 6:33',
        memoryVerseEn: 'But seek ye first the kingdom of God, and his righteousness.',
        memoryVerseYo: 'Ṣùgbọ́n ẹ kọ́kọ́ wá ìjọba Ọlọ́run, àti òdodo rẹ̀.',
      },
      {
        day: 3,
        titleEn: 'The Word Made Flesh',
        titleYo: 'Ọ̀rọ̀ Náà Di Ara',
        readings: [{bookId: 'john', chapter: 1}],
        memoryRef: 'John 1:1',
        memoryVerseEn:
          'In the beginning was the Word, and the Word was with God, and the Word was God.',
        memoryVerseYo:
          'Ní àtètèkọ́ṣe ni Ọ̀rọ̀ wà, Ọ̀rọ̀ sì wà pẹ̀lú Ọlọ́run, Ọ̀rọ̀ sì ni Ọlọ́run.',
      },
      {
        day: 4,
        titleEn: 'Born Again',
        titleYo: 'Àtúnbí',
        readings: [{bookId: 'john', chapter: 3}],
        memoryRef: 'John 3:16',
        memoryVerseEn: 'For God so loved the world, that he gave his only begotten Son.',
        memoryVerseYo: 'Nítorí Ọlọ́run fẹ́ aráyé tó bẹ́ẹ̀ gẹ́ẹ́, tí ó fi Ọmọ bíbí rẹ̀ kan ṣoṣo fúnni.',
      },
      {
        day: 5,
        titleEn: 'The Way, Truth & Life',
        titleYo: 'Ọ̀nà, Òtítọ́ àti Ìyè',
        readings: [{bookId: 'john', chapter: 14}],
        memoryRef: 'John 14:6',
        memoryVerseEn: 'I am the way, the truth, and the life.',
        memoryVerseYo: 'Èmi ni ọ̀nà, àti òtítọ́, àti ìyè.',
      },
    ],
  },
  {
    id: 'creation-to-eternity-5',
    cadence: 'daily',
    titleEn: 'Genesis to Revelation',
    titleYo: 'Láti Gẹ́nẹ́sísì dé Ìfihàn',
    descriptionEn:
      'Trace the grand story of Scripture from creation and love to the promise of a new heaven and earth.',
    descriptionYo:
      'Tẹ̀lé ìtàn nlá Bíbélì láti ìṣẹ̀dá àti ìfẹ́ títí dé ìlérí ọ̀run àti ayé tuntun.',
    durationDays: 5,
    days: [
      {
        day: 1,
        titleEn: 'The Creation',
        titleYo: 'Ìṣẹ̀dá Ayé',
        readings: [{bookId: 'genesis', chapter: 1}],
        memoryRef: 'Genesis 1:1',
        memoryVerseEn: 'In the beginning God created the heaven and the earth.',
        memoryVerseYo: 'Ní àtètèkọ́ṣe Ọlọ́run dá ọ̀run àti ayé.',
      },
      {
        day: 2,
        titleEn: 'The Blessed Way',
        titleYo: 'Ọ̀nà Ìbùkún',
        readings: [{bookId: 'psalms', chapter: 1}],
        memoryRef: 'Psalm 1:2',
        memoryVerseEn: 'His delight is in the law of the LORD; and in his law doth he meditate.',
        memoryVerseYo: 'Inú rẹ̀ dùn sí òfin Olúwa; ó sì ń ṣe àṣàrò nínú rẹ̀.',
      },
      {
        day: 3,
        titleEn: 'My Help From the Hills',
        titleYo: 'Ìrànlọ́wọ́ Láti Òkè',
        readings: [{bookId: 'psalms', chapter: 121}],
        memoryRef: 'Psalm 121:2',
        memoryVerseEn: 'My help cometh from the LORD, which made heaven and earth.',
        memoryVerseYo: 'Ìrànlọ́wọ́ mi ti ọ̀dọ̀ Olúwa wá, ẹni tí ó dá ọ̀run àti ayé.',
      },
      {
        day: 4,
        titleEn: 'The Greatest Gift Is Love',
        titleYo: 'Ìfẹ́ Ló Tóbi Jù',
        readings: [{bookId: '1-corinthians', chapter: 13}],
        memoryRef: '1 Corinthians 13:13',
        memoryVerseEn: 'And now abideth faith, hope, charity, these three; but the greatest is charity.',
        memoryVerseYo: 'Ìgbàgbọ́, ìrètí, ìfẹ́; èyí tí ó tóbi jù lọ nínú wọn ni ìfẹ́.',
      },
      {
        day: 5,
        titleEn: 'All Things New',
        titleYo: 'Ohun Gbogbo Di Tuntun',
        readings: [{bookId: 'revelation', chapter: 21}],
        memoryRef: 'Revelation 21:4',
        memoryVerseEn: 'And God shall wipe away all tears from their eyes.',
        memoryVerseYo: 'Ọlọ́run yóò sì nu gbogbo omijé kúrò lójú wọn.',
      },
    ],
  },

  // MONTHLY (30-Day Plans)
  {
    id: 'monthly-psalms-proverbs',
    cadence: 'monthly',
    titleEn: 'Psalms & Proverbs (30 Days)',
    titleYo: 'Orin Dáfídì & Òwe (Ọjọ́ 30)',
    descriptionEn:
      'One selected Psalm and one chapter of Proverbs every day for a full month of worship and practical wisdom.',
    descriptionYo:
      'Orin Dáfídì kan àti orí Òwe kan lójoojúmọ́ fún oṣù kan gbáko ti ìyìn àti ọgbọ́n.',
    durationDays: 30,
    cover: '/src/assets/images/plan_gospels_cover_1798186173230.jpg',
    days: buildMonthlyPsalmsWisdom(),
  },
  {
    id: 'monthly-new-testament',
    cadence: 'monthly',
    titleEn: 'New Testament Highlights (30 Days)',
    titleYo: 'Àkòrí Májẹ̀mú Tuntun (Ọjọ́ 30)',
    descriptionEn:
      'Journey through the core chapters of the Gospels, Acts, Epistles, and Revelation in one transformative month.',
    descriptionYo:
      'Rìn jákèjádò àwọn orí pàtàkì nínú Ìhìnrere, Ìṣe, Lẹ́tà àti Ìfihàn láàárín oṣù kan.',
    durationDays: 30,
    days: buildMonthlyNewTestament(),
  },

  // YEARLY (365-Day Full Bible Plan)
  {
    id: 'yearly-whole-bible',
    cadence: 'yearly',
    titleEn: 'Through the Bible in a Year (365 Days)',
    titleYo: 'Bíbélì Lódún Kan (Ọjọ́ 365)',
    descriptionEn:
      'Read all 66 books and 1,189 chapters from Genesis to Revelation across 12 structured monthly milestones.',
    descriptionYo:
      'Ka gbogbo ìwé 66 àti orí 1,189 láti Gẹ́nẹ́sísì dé Ìfihàn láàárín oṣù 12.',
    durationDays: 365,
    cover: '/src/assets/images/hero_daily_devotional_1798186172302.jpg',
    days: buildYearlyBiblePlan(),
  },
];
