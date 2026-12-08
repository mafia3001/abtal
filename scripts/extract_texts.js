// Extracts all spoken text clips from science/index.html and english/index.html
// Outputs JSON: { science: { [hash]: text }, english: { [hash]: text } }
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
const toLatinDigits = s => s.replace(/[٠-٩]/g, d => String(AR_DIG.indexOf(d)));

function stripHtml(h) {
  return String(h == null ? '' : h)
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<button[^>]*class="play-btn"[\s\S]*?<\/button>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'");
}

function plainAr(h) {
  return toLatinDigits(stripHtml(h))
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{2190}-\u{21FF}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function plainEn(h) {
  return stripHtml(h)
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{2190}-\u{21FF}]/gu, ' ')
    .replace(/_{2,}/g, ' blank ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashText(s) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

function extractLevels(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatch = html.match(/<script>\s*\(function\(\)\{\s*(const \$=[\s\S]*?)\/\* ---------- storage ---------- \*\//);
  if (!scriptMatch) throw new Error('Could not locate LEVELS section in ' + htmlPath);
  const code = scriptMatch[1] + '\nreturn LEVELS;';
  const fn = new Function(code);
  return fn();
}

function collectScience(rootDir) {
  const levels = extractLevels(path.join(rootDir, 'science', 'index.html'));
  const map = {};
  const add = t => {
    const clean = plainAr(t);
    if (!clean) return;
    map[hashText(clean)] = clean;
  };

  // Fixed UI phrases
  [
    'إجابة صحيحة.',
    'الإجابة الصحيحة هي:',
    'الترتيب الصحيح:',
    'رتّب هذه البطاقات:',
    'الخيارات:',
    'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس',
    'صحيحة', 'خاطئة'
  ].forEach(add);

  for (const lv of levels) {
    if (!lv.qs) continue;
    // Skip highly random math-in-science arithmetic generators? Run 12 iterations for table-based generators
    const isDynamicMath = lv.id === 'seedsmath' || lv.id === 'frogmath';
    const runs = isDynamicMath ? 1 : 25;
    for (let r = 0; r < runs; r++) {
      const qs = lv.qs();
      for (const p of qs) {
        if (isDynamicMath) continue; // dynamic random numbers fall back to browser TTS
        const qPart = plainAr(p.q);
        const shPart = plainAr(p.show);
        const prompt = [qPart, shPart].filter(Boolean).join('. ').replace(/([:؟.،])\s*\./g, '$1').replace(/\.\s*\./g, '.');
        add(prompt);
        if (p.why) add(p.why);
        if (p.t === 'mc') {
          add(p.ans);
          (p.wrong || []).forEach(add);
        } else if (p.t === 'or') {
          (p.items || []).forEach(it => add(it[1]));
        }
      }
    }
  }
  return map;
}

function collectEnglish(rootDir) {
  const levels = extractLevels(path.join(rootDir, 'english', 'index.html'));
  const map = {};
  const add = t => {
    const clean = plainEn(t);
    if (!clean) return;
    map[hashText(clean)] = clean;
  };

  // Fixed UI phrases
  [
    'Correct!',
    'The right answer is:',
    'The right order is:',
    'Put these in order:',
    'True or false?',
    'The choices are:',
    'One', 'Two', 'Three', 'Four',
    'True', 'False'
  ].forEach(add);

  for (const lv of levels) {
    if (!lv.qs) continue;
    for (let r = 0; r < 30; r++) {
      const qs = lv.qs();
      for (const p of qs) {
        const qPart = plainEn(p.q);
        if (p.listen) {
          add(qPart);
          if (p.say) add(p.say);
          if (p.word) add(p.word);
        } else {
          const shPart = plainEn(p.show);
          const prompt = [qPart, shPart].filter(Boolean).join('. ').replace(/([:?!.,])\s*\./g, '$1').replace(/\.\s*\./g, '.');
          add(prompt);
        }
        if (p.why) add(p.why);
        if (p.t === 'mc') {
          add(p.ans);
          (p.wrong || []).forEach(add);
        } else if (p.t === 'or') {
          (p.items || []).forEach(it => add(it[1]));
        }
      }
    }
  }
  return map;
}

function collectArabic(rootDir) {
  const levels = extractLevels(path.join(rootDir, 'arabic', 'index.html'));
  const map = {};
  const add = t => {
    const clean = plainAr(t);
    if (!clean) return;
    map[hashText(clean)] = clean;
  };

  [
    'إجابة صحيحة.',
    'الإجابة الصحيحة هي:',
    'الترتيب الصحيح:',
    'رتّب هذه البطاقات:',
    'الخيارات:',
    'صحيحة', 'خاطئة'
  ].forEach(add);

  for (const lv of levels) {
    if (!lv.qs) continue;
    for (let r = 0; r < 18; r++) {
      const qs = lv.qs();
      for (const p of qs) {
        add(p.q);
        if (p.show) add(p.show);
        if (p.why) add(p.why);
        if (p.t === 'mc') {
          add(p.ans);
          // Skip randomly scrambled full-sentence distractors to keep clip count bounded
          const isScrambleQ = String(p.q || '').includes('أختار الجملة الصحيحة');
          if (!isScrambleQ) (p.wrong || []).forEach(add);
        } else if (p.t === 'or') {
          (p.items || []).forEach(it => add(it[1]));
        }
      }
    }
  }
  return map;
}

const rootDir = path.resolve(__dirname, '..');
const result = {
  science: collectScience(rootDir),
  english: collectEnglish(rootDir),
  arabic: collectArabic(rootDir)
};
if (process.argv.includes('--stats')) {
  console.log('Science unique clips:', Object.keys(result.science).length);
  console.log('English unique clips:', Object.keys(result.english).length);
  console.log('Arabic unique clips:', Object.keys(result.arabic).length);
} else {
  process.stdout.write(JSON.stringify(result));
}
