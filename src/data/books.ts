import type {BibleBook, VoiceOption} from '../types';

export const VOICE_OPTIONS: VoiceOption[] = [
  {id: 'Kore', name: 'Kore', toneEn: 'Warm · Alto', toneYo: 'Tútù · Obìnrin'},
  {id: 'Charon', name: 'Charon', toneEn: 'Deep · Baritone', toneYo: 'Jinlẹ̀ · Ọkùnrin'},
  {id: 'Zephyr', name: 'Zephyr', toneEn: 'Gentle · Soprano', toneYo: 'Rírọrùn · Obìnrin'},
  {id: 'Puck', name: 'Puck', toneEn: 'Clear · Tenor', toneYo: 'Yékéyéké · Ọkùnrin'},
  {id: 'Fenrir', name: 'Fenrir', toneEn: 'Resonant · Bass', toneYo: 'Alágbára · Ọkùnrin'},
];

export const BIBLE_BOOKS: BibleBook[] = [
  // Old Testament (39 books)
  {id: 'genesis', name: 'Genesis', yoName: 'Gẹ́nẹ́sísì', testament: 'OT', chapters: 50, category: 'Law', yoCategory: 'Òfin'},
  {id: 'exodus', name: 'Exodus', yoName: 'Ẹ́ksódù', testament: 'OT', chapters: 40, category: 'Law', yoCategory: 'Òfin'},
  {id: 'leviticus', name: 'Leviticus', yoName: 'Léfítíkù', testament: 'OT', chapters: 27, category: 'Law', yoCategory: 'Òfin'},
  {id: 'numbers', name: 'Numbers', yoName: 'Númérì', testament: 'OT', chapters: 36, category: 'Law', yoCategory: 'Òfin'},
  {id: 'deuteronomy', name: 'Deuteronomy', yoName: 'Diútérónómì', testament: 'OT', chapters: 34, category: 'Law', yoCategory: 'Òfin'},
  {id: 'joshua', name: 'Joshua', yoName: 'Jóṣúà', testament: 'OT', chapters: 24, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'judges', name: 'Judges', yoName: 'Àwọn Onídàájọ́', testament: 'OT', chapters: 21, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'ruth', name: 'Ruth', yoName: 'Rútù', testament: 'OT', chapters: 4, category: 'History', yoCategory: 'Ìtàn'},
  {id: '1-samuel', name: '1 Samuel', yoName: '1 Sámúẹ́lì', testament: 'OT', chapters: 31, category: 'History', yoCategory: 'Ìtàn'},
  {id: '2-samuel', name: '2 Samuel', yoName: '2 Sámúẹ́lì', testament: 'OT', chapters: 24, category: 'History', yoCategory: 'Ìtàn'},
  {id: '1-kings', name: '1 Kings', yoName: '1 Àwọn Ọba', testament: 'OT', chapters: 22, category: 'History', yoCategory: 'Ìtàn'},
  {id: '2-kings', name: '2 Kings', yoName: '2 Àwọn Ọba', testament: 'OT', chapters: 25, category: 'History', yoCategory: 'Ìtàn'},
  {id: '1-chronicles', name: '1 Chronicles', yoName: '1 Kíróníkà', testament: 'OT', chapters: 29, category: 'History', yoCategory: 'Ìtàn'},
  {id: '2-chronicles', name: '2 Chronicles', yoName: '2 Kíróníkà', testament: 'OT', chapters: 36, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'ezra', name: 'Ezra', yoName: 'Ẹ́sírà', testament: 'OT', chapters: 10, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'nehemiah', name: 'Nehemiah', yoName: 'Nehemáyà', testament: 'OT', chapters: 13, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'esther', name: 'Esther', yoName: 'Ẹ́sítà', testament: 'OT', chapters: 10, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'job', name: 'Job', yoName: 'Jóòbù', testament: 'OT', chapters: 42, category: 'Poetry', yoCategory: 'Ewì'},
  {id: 'psalms', name: 'Psalms', yoName: 'Orin Dáfídì', testament: 'OT', chapters: 150, category: 'Poetry', yoCategory: 'Ewì'},
  {id: 'proverbs', name: 'Proverbs', yoName: 'Òwe', testament: 'OT', chapters: 31, category: 'Poetry', yoCategory: 'Ewì'},
  {id: 'ecclesiastes', name: 'Ecclesiastes', yoName: 'Oníwàásù', testament: 'OT', chapters: 12, category: 'Poetry', yoCategory: 'Ewì'},
  {id: 'song-of-solomon', name: 'Song of Solomon', yoName: 'Orin Sólómónì', testament: 'OT', chapters: 8, category: 'Poetry', yoCategory: 'Ewì'},
  {id: 'isaiah', name: 'Isaiah', yoName: 'Aísáyà', testament: 'OT', chapters: 66, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'jeremiah', name: 'Jeremiah', yoName: 'Jeremáyà', testament: 'OT', chapters: 52, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'lamentations', name: 'Lamentations', yoName: 'Ẹkún Jeremáyà', testament: 'OT', chapters: 5, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'ezekiel', name: 'Ezekiel', yoName: 'Ìsíkíẹ́lì', testament: 'OT', chapters: 48, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'daniel', name: 'Daniel', yoName: 'Dáníẹ́lì', testament: 'OT', chapters: 12, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'hosea', name: 'Hosea', yoName: 'Hóséà', testament: 'OT', chapters: 14, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'joel', name: 'Joel', yoName: 'Jóẹ́lì', testament: 'OT', chapters: 3, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'amos', name: 'Amos', yoName: 'Ámósì', testament: 'OT', chapters: 9, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'obadiah', name: 'Obadiah', yoName: 'Ọbádáyà', testament: 'OT', chapters: 1, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'jonah', name: 'Jonah', yoName: 'Jónà', testament: 'OT', chapters: 4, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'micah', name: 'Micah', yoName: 'Míkà', testament: 'OT', chapters: 7, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'nahum', name: 'Nahum', yoName: 'Náhúmù', testament: 'OT', chapters: 3, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'habakkuk', name: 'Habakkuk', yoName: 'Hábákúkù', testament: 'OT', chapters: 3, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'zephaniah', name: 'Zephaniah', yoName: 'Sefanáyà', testament: 'OT', chapters: 3, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'haggai', name: 'Haggai', yoName: 'Hágái', testament: 'OT', chapters: 2, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'zechariah', name: 'Zechariah', yoName: 'Sekaráyà', testament: 'OT', chapters: 14, category: 'Prophets', yoCategory: 'Wòlíì'},
  {id: 'malachi', name: 'Malachi', yoName: 'Málákì', testament: 'OT', chapters: 4, category: 'Prophets', yoCategory: 'Wòlíì'},

  // New Testament (27 books)
  {id: 'matthew', name: 'Matthew', yoName: 'Mátíù', testament: 'NT', chapters: 28, category: 'Gospels', yoCategory: 'Ìhìnrere'},
  {id: 'mark', name: 'Mark', yoName: 'Máàkù', testament: 'NT', chapters: 16, category: 'Gospels', yoCategory: 'Ìhìnrere'},
  {id: 'luke', name: 'Luke', yoName: 'Lúùkù', testament: 'NT', chapters: 24, category: 'Gospels', yoCategory: 'Ìhìnrere'},
  {id: 'john', name: 'John', yoName: 'Jòhánù', testament: 'NT', chapters: 21, category: 'Gospels', yoCategory: 'Ìhìnrere'},
  {id: 'acts', name: 'Acts', yoName: 'Ìṣe Àwọn Àpọ́sítélì', testament: 'NT', chapters: 28, category: 'History', yoCategory: 'Ìtàn'},
  {id: 'romans', name: 'Romans', yoName: 'Róòmù', testament: 'NT', chapters: 16, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '1-corinthians', name: '1 Corinthians', yoName: '1 Kọ́ríntì', testament: 'NT', chapters: 16, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '2-corinthians', name: '2 Corinthians', yoName: '2 Kọ́ríntì', testament: 'NT', chapters: 13, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'galatians', name: 'Galatians', yoName: 'Gálátíà', testament: 'NT', chapters: 6, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'ephesians', name: 'Ephesians', yoName: 'Éfésù', testament: 'NT', chapters: 6, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'philippians', name: 'Philippians', yoName: 'Fílípì', testament: 'NT', chapters: 4, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'colossians', name: 'Colossians', yoName: 'Kólósè', testament: 'NT', chapters: 4, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '1-thessalonians', name: '1 Thessalonians', yoName: '1 Tẹsalóníkà', testament: 'NT', chapters: 5, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '2-thessalonians', name: '2 Thessalonians', yoName: '2 Tẹsalóníkà', testament: 'NT', chapters: 3, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '1-timothy', name: '1 Timothy', yoName: '1 Tímótì', testament: 'NT', chapters: 6, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '2-timothy', name: '2 Timothy', yoName: '2 Tímótì', testament: 'NT', chapters: 4, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'titus', name: 'Titus', yoName: 'Títù', testament: 'NT', chapters: 3, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'philemon', name: 'Philemon', yoName: 'Fílémónì', testament: 'NT', chapters: 1, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'hebrews', name: 'Hebrews', yoName: 'Hébérù', testament: 'NT', chapters: 13, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'james', name: 'James', yoName: 'Jákọ́bù', testament: 'NT', chapters: 5, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '1-peter', name: '1 Peter', yoName: '1 Pétérù', testament: 'NT', chapters: 5, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '2-peter', name: '2 Peter', yoName: '2 Pétérù', testament: 'NT', chapters: 3, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '1-john', name: '1 John', yoName: '1 Jòhánù', testament: 'NT', chapters: 5, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '2-john', name: '2 John', yoName: '2 Jòhánù', testament: 'NT', chapters: 1, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: '3-john', name: '3 John', yoName: '3 Jòhánù', testament: 'NT', chapters: 1, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'jude', name: 'Jude', yoName: 'Júdà', testament: 'NT', chapters: 1, category: 'Epistles', yoCategory: 'Lẹ́tà'},
  {id: 'revelation', name: 'Revelation', yoName: 'Ìfihàn', testament: 'NT', chapters: 22, category: 'Prophecy', yoCategory: 'Àsọtẹ́lẹ̀'},
];

export function getBookById(id: string): BibleBook | undefined {
  return BIBLE_BOOKS.find((b) => b.id === id);
}

export function findBookByQuery(query: string): BibleBook | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return (
    BIBLE_BOOKS.find(
      (b) =>
        b.name.toLowerCase() === q ||
        b.yoName.toLowerCase() === q ||
        b.id === q.replace(/\s+/g, '-') ||
        b.name.toLowerCase().startsWith(q) ||
        b.yoName.toLowerCase().startsWith(q)
    ) ||
    (q.startsWith('psalm') ? getBookById('psalms') : undefined) ||
    (q.startsWith('gen') ? getBookById('genesis') : undefined) ||
    (q.startsWith('exo') ? getBookById('exodus') : undefined) ||
    (q.startsWith('matt') ? getBookById('matthew') : undefined) ||
    (q.startsWith('rev') ? getBookById('revelation') : undefined) ||
    (q.startsWith('rom') ? getBookById('romans') : undefined) ||
    (q.startsWith('prov') ? getBookById('proverbs') : undefined) ||
    (q.startsWith('cor') ? getBookById('1-corinthians') : undefined) ||
    (q.startsWith('phil') ? getBookById('philippians') : undefined) ||
    (q.startsWith('eph') ? getBookById('ephesians') : undefined) ||
    (q.startsWith('heb') ? getBookById('hebrews') : undefined) ||
    (q.startsWith('isa') ? getBookById('isaiah') : undefined)
  );
}
