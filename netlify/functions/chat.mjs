// MoneyMate chat function (Netlify Functions v2). Demo data only, no secrets, no AI yet.
// The data and answer logic are copied from index.html so server and demo agree.
const CAT = ['דיור','סופר','משלוחים ומסעדות','קניות','דלק ותחבורה','חשבונות וביטוחים','מנויים','שונות'];
const HIST = [
  { m: 'מאי',   inc: 13600, cats: [4800,2050,1250,1300,1250,1100,500,450] },
  { m: 'יוני',  inc: 13600, cats: [4800,2000,1300,1150,1200,1050,500,200] },
  { m: 'יולי',  inc: 13600, cats: [4800,2200,1350,1700,1350,1100,500,900] },
  { m: 'אוגוסט',inc: 13600, cats: [4800,2100,1300,1400,1300,1100,500,500] },
  { m: 'ספטמבר',inc: 13600, cats: [4800,2050,1350,1250,1250,1100,500,200] }
];
const sum = a => a.reduce((x, y) => x + y, 0);
HIST.forEach(h => { h.exp = sum(h.cats); h.sav = h.inc - h.exp; });
const avgCat = c => sum(HIST.map(h => h.cats[CAT.indexOf(c)])) / HIST.length;
const avgSav = sum(HIST.map(h => h.sav)) / HIST.length;
const avgExp = sum(HIST.map(h => h.exp)) / HIST.length;

function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(11);
function split(total, n) {
  const w = Array.from({ length: n }, () => 0.6 + R() * 0.9);
  const s = sum(w); let rest = total;
  return w.map((x, i) => { if (i === n - 1) return rest; const v = Math.max(10, Math.round(total * x / s)); rest -= v; return v; });
}
let nid = 0;
const TX = [];
const add = (day, desc, amt, cat, kind = 'exp', extra = {}) => TX.push(Object.assign({ id: ++nid, day, desc, amt, cat, kind, batch: day <= 15 ? 1 : 2 }, extra));
add(1, 'שכירות דירה', 4800, 'דיור');
add(10, 'משכורת: מאיה', 8900, 'הכנסה', 'inc');
add(10, 'משכורת: דן', 4700, 'הכנסה', 'inc');
add(2, 'חיוב כרטיס אשראי', 6210, 'העברה פנימית', 'int');
[[3,'חדר כושר',220],[6,'סטרים-פלוס',69],[8,'סרטים-נט',49,true],[12,'מוזיקה+',34],[14,'אחסון ענן',28],[16,'מדיטציה-נט',40,true],[20,'ביטוח מכשיר',60]]
  .forEach(([d, n, a, u]) => add(d, n, a, 'מנויים', 'exp', { sub: true, unused: !!u }));
[[5,'ארנונה',380],[9,'ביטוח דירה',200],[18,'חשמל ומים',295],[20,'אינטרנט וסלולר',188],[25,'עמלת פעולות בנק',52,true],[26,'דמי כרטיס אשראי',35,true]]
  .forEach(([d, n, a, f]) => add(d, n, a, 'חשבונות וביטוחים', 'exp', { fee: !!f }));
add(24, 'א.ב. אופנה', 239, 'קניות', 'exp', { unsure: true });
add(22, 'פ.מ. שירותים', 95, 'שונות', 'exp', { unsure: true });
function gen(cat, total, n, merchants) { split(total, n).forEach((a, i) => add(Math.ceil(R() * 31), merchants[i % merchants.length], a, cat)); }
gen('סופר', 2100, 14, ['סופר השכונה', 'מכולת הפינה', 'שוק העיר', 'מינימרקט 24']);
gen('משלוחים ומסעדות', 1900, 23, ['משלוחון', 'קפה הפינה', 'פיצה בית', 'סושי טאון', 'בורגר בר']);
gen('קניות', 1361, 5, ['חנות הבית', 'ספרים ועוד', 'אלקטרו-פלוס', 'בגדי ילדים', 'חנות צעצועים']);
gen('דלק ותחבורה', 1300, 6, ['דלק-פלוס', 'חניון העיר', 'רב-קו']);
gen('שונות', 905, 4, ['מספרה', 'בית מרקחת', 'מתנות', 'תיקונים']);
TX.sort((a, b) => a.day - b.day || a.id - b.id);
let S = { stage: 'partial', verified: false, overrides: {}, goals: [] };
const fmt = n => (n < 0 ? '−' : '') + '₪' + Math.abs(Math.round(n)).toLocaleString('en-US');
const visible = () => TX.filter(t => isFull() ? true : t.batch === 1);
const catOf = t => S.overrides[t.id] || t.cat;
function octCats() { const a = {}; CAT.forEach(c => a[c] = 0); visible().filter(t => t.kind === 'exp').forEach(t => { a[catOf(t)] += t.amt; }); return a; }
const octInc = () => sum(visible().filter(t => t.kind === 'inc').map(t => t.amt));
const octExp = () => sum(Object.values(octCats()));
const octSav = () => octInc() - octExp();
const isFull = () => S.stage === 'full' && S.verified;
const TOOLS = {
  totalByCategory(cat, fromIdx) {
    const past = sum(HIST.slice(fromIdx).map(h => h.cats[CAT.indexOf(cat)])), cur = octCats()[cat];
    return { past, cur, total: past + cur };
  },
  monthSummary() { return { inc: octInc(), exp: octExp(), sav: octSav() }; }
};
function chatAnswer(q) {
  const t = q.trim();
  if (/דלק|תחבורה|חניה/.test(t)) {
    const r = TOOLS.totalByCategory('דלק ותחבורה', 1);
    return { tool: 'totalByCategory · דלק ותחבורה · יוני עד אוקטובר · תוצאה: ' + fmt(r.total), text: 'מאז יוני הוצאת ' + fmt(r.total) + ' על דלק ותחבורה: ' + fmt(r.past) + ' בארבעת החודשים הסגורים, ועוד ' + fmt(r.cur) + ' באוקטובר' + (isFull() ? '.' : ' (עד עכשיו).') };
  }
  if (/משלוח|מסעד|אוכל בחוץ/.test(t)) {
    const c = 'משלוחים ומסעדות', v = octCats()[c], a = avgCat(c);
    return { tool: 'totalByCategory · ' + c + ' · אוקטובר · תוצאה: ' + fmt(v) + ', ממוצע: ' + fmt(a), text: 'באוקטובר הוצאת ' + fmt(v) + ' על משלוחים ומסעדות. הממוצע שלך הוא ' + fmt(a) + ', כלומר ' + (v > a ? Math.round((v / a - 1) * 100) + '% מעליו.' : 'את מתחת לממוצע.') };
  }
  if (/סופר|מכולת/.test(t)) { const v = octCats()['סופר']; return { tool: 'totalByCategory · סופר · אוקטובר · תוצאה: ' + fmt(v), text: 'באוקטובר הוצאת ' + fmt(v) + ' על סופר. הממוצע שלך: ' + fmt(avgCat('סופר')) + '.' }; }
  if (/קניות|בגדים/.test(t)) { const v = octCats()['קניות']; return { tool: 'totalByCategory · קניות · אוקטובר · תוצאה: ' + fmt(v), text: 'באוקטובר הוצאת ' + fmt(v) + ' על קניות. הממוצע שלך: ' + fmt(avgCat('קניות')) + '.' }; }
  if (/מנוי/.test(t)) { const s = TX.filter(x => x.sub && (isFull() || x.batch === 1)); return { tool: 'listTransactions · מנויים · תוצאה: ' + s.length + ' חיובים', text: 'יש ' + s.length + ' מנויים פעילים בסך ' + fmt(sum(s.map(x => x.amt))) + ' בחודש. נראה ש' + s.filter(x => x.unused).map(x => x.desc).join(' ו') + ' לא בשימוש.' }; }
  if (/חסכ|נשאר|הכנס|הוצא|חודש/.test(t)) { const r = TOOLS.monthSummary(); return { tool: 'monthSummary · אוקטובר · תוצאה: הכנסות ' + fmt(r.inc) + ', הוצאות ' + fmt(r.exp) + ', חיסכון ' + fmt(r.sav), text: 'באוקטובר' + (isFull() ? '' : ' (עד עכשיו)') + ' הכנסת ' + fmt(r.inc) + ', הוצאת ' + fmt(r.exp) + (r.sav >= 0 ? ' וחסכת ' + fmt(r.sav) + '.' : ' ויצאת ב-' + fmt(-r.sav) + ' יותר ממה שהכנסת.') }; }
  if (/תלוש|נקודות|מס/.test(t)) return { tool: 'payslipChecks · מאיה · תוצאה: ' + (isFull() ? '1 פער' : 'אין תלוש'), text: isFull() ? 'בתלוש של מאיה יש פער אחד: חסרה חצי נקודת זיכוי, כ-₪120 בחודש. ייתכן שצריך לעדכן טופס 101. כל השאר תקין.' : 'עדיין לא הועלה תלוש, ולכן אין בדיקה.' };
  if (/מטרה|יעד/.test(t)) return { tool: 'goalProgress · תוצאה: ' + S.goals.length + ' מטרות', text: 'יש לך ' + S.goals.length + ' מטרות: ' + S.goals.map(g => g.name).join(', ') + '. הפירוט במסך המטרות.' };
  return { tool: '', text: 'אין לי מידע שמאפשר לענות על זה מהנתונים שלך. אני יכולה לעזור עם הוצאות לפי קטגוריה, סיכום החודש, מנויים, התלוש והמטרות.' };

}
/* ---------- Claude: ה-AI בוחר כלי ומנסח, כל מספר מחושב בקוד ---------- */
const MODEL = 'claude-haiku-5-5';
const SYSTEM = 'את עוזרת פיננסית בשם MoneyMate. את עונה בעברית, בפנייה בלשון נקבה, בקצרה ובטון חם. ' +
  'כל מספר בתשובה חייב לבוא מתוצאה של כלי שהרצת. לעולם אל תחשבי, תנחשי או תמציאי מספרים. ' +
  'אם אי אפשר לענות מהכלים, אמרי זאת ואמרי במה את כן יכולה לעזור. אל תיתני ייעוץ השקעות. ' +
  'אל תבקשי ואל תחזרי על שם, תעודת זהות, מספר חשבון או כרטיס.';
const TOOL_DEFS = [
  { name: 'totalByCategory', description: 'סך ההוצאות בקטגוריה: באוקטובר בלבד, או מיוני עד אוקטובר.',
    input_schema: { type: 'object', properties: { category: { type: 'string', enum: CAT }, period: { type: 'string', enum: ['october', 'since_june'] } }, required: ['category', 'period'] } },
  { name: 'monthSummary', description: 'הכנסות, הוצאות וחיסכון באוקטובר.', input_schema: { type: 'object', properties: {} } },
  { name: 'listSubscriptions', description: 'רשימת המנויים הפעילים וסכומם.', input_schema: { type: 'object', properties: {} } },
  { name: 'payslipChecks', description: 'תוצאת בדיקת תלוש המשכורת של מאיה.', input_schema: { type: 'object', properties: {} } },
  { name: 'goalProgress', description: 'שמות המטרות של המשתמשת.', input_schema: { type: 'object', properties: {} } }
];
function runTool(name, a) {
  if (name === 'totalByCategory') {
    if (!CAT.includes(a.category)) return { error: 'unknown category' };
    if (a.period === 'since_june') { const r = TOOLS.totalByCategory(a.category, 1); return { period: 'מיוני עד אוקטובר', total: fmt(r.total), closedMonths: fmt(r.past), october: fmt(r.cur) }; }
    return { period: 'אוקטובר', total: fmt(octCats()[a.category]), monthlyAverage: fmt(avgCat(a.category)) };
  }
  if (name === 'monthSummary') { const r = TOOLS.monthSummary(); return { income: fmt(r.inc), expenses: fmt(r.exp), savings: fmt(r.sav), partial: !isFull() }; }
  if (name === 'listSubscriptions') { const s = TX.filter(x => x.sub && (isFull() || x.batch === 1)); return { count: s.length, total: fmt(sum(s.map(x => x.amt))), likelyUnused: s.filter(x => x.unused).map(x => x.desc) }; }
  if (name === 'payslipChecks') return isFull() ? { gaps: 1, detail: 'חסרה חצי נקודת זיכוי, כ-120 שקל בחודש. ייתכן שצריך לעדכן טופס 101. שאר הבדיקות תקינות.' } : { gaps: null, detail: 'עדיין לא הועלה תלוש.' };
  if (name === 'goalProgress') return { count: S.goals.length, names: S.goals.map(g => g.name) };
  return { error: 'unknown tool' };
}
/* לפני כל שליחה ל-AI: אם נשאר מזהה (ת"ז, כרטיס, חשבון) לא שולחים */
const HAS_ID = /\d[\d\s-]{6,}\d/;
async function askClaude(q, key) {
  const messages = [{ role: 'user', content: q }];
  const used = [];
  for (let i = 0; i < 4; i++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 400, system: SYSTEM, tools: TOOL_DEFS, messages }),
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) throw new Error('claude ' + r.status);
    const d = await r.json();
    messages.push({ role: 'assistant', content: d.content });
    const calls = d.content.filter(b => b.type === 'tool_use');
    if (!calls.length) {
      const text = d.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
      if (!text) throw new Error('empty');
      return { tool: used.join(' | '), text };
    }
    const results = calls.map(c => { const out = runTool(c.name, c.input || {}); used.push(c.name + ' · ' + JSON.stringify(c.input || {}) + ' · תוצאה: ' + JSON.stringify(out)); return { type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(out) }; });
    messages.push({ role: 'user', content: results });
  }
  throw new Error('too many steps');
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  const q = typeof body.q === 'string' ? body.q.slice(0, 500) : '';
  if (!q.trim()) return Response.json({ error: 'empty question' }, { status: 400 });
  const ctx = body.ctx || {};
  S = {
    stage: ctx.full ? 'full' : 'partial',
    verified: !!ctx.full,
    overrides: {},
    goals: Array.isArray(ctx.goals) ? ctx.goals.slice(0, 20).map(n => ({ name: String(n).slice(0, 60) })) : []
  };
  if (HAS_ID.test(q)) return Response.json({ tool: '', text: 'בשאלה מופיע מספר שנראה כמו פרט מזהה (ת"ז, כרטיס או חשבון). מטעמי פרטיות לא שולחים אותו הלאה. אפשר לנסח את השאלה בלי המספר.' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (key) { try { return Response.json(await askClaude(q, key)); } catch (e) { console.error('claude failed:', e.message); } }
  return Response.json(chatAnswer(q));
};

export const config = { path: '/api/chat' };
