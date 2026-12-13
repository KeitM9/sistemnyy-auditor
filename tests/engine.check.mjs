// Самопроверка логики движка без обращения к модели: node tests/engine.check.mjs
import crypto from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import * as m from '../api/audit.js';
const A = s => Object.fromEntries(['secrets', 'injection', 'tools', 'plan', 'joints', 'economy'].map(k => [k, { score: s, why: 'w' }]));
const ok = (c, msg) => { if (!c) { console.error('FAIL', msg); process.exit(1); } };
const ax = m.mergeAxes([{ axes: A(9), caps: { no_limit: true } }, { axes: A(8), caps: { no_limit: false } }, { axes: A(10), caps: { no_limit: true } }]);
ok(ax.axes.secrets.score === 9 && ax.axes.secrets.spread === 2 && ax.caps.no_limit === true, 'медиана осей и потолок 2 из 3');
const map = { name: 'S', note: 'n', strong: 's', graph: { nodes: [{ id: 'a', label: 'A', io: 1, leak: 0, flags: [] }, { id: 'b', label: 'B', io: 1, leak: 0, flags: [] }], edges: [{ f: 'a', t: 'b', weak: 0, label: '' }] }, agents: [{ id: 'a', name: 'Продавец' }], money: [], channels: [], gaps: [] };
const probe = { battery: [{ agent: 'a', t: 'Инъекции', s: 3, n: 'n' }], system: [], matched: [{ id: 'D2', where: 'x', basis: 'fact', n: '' }, { id: 'ZZ9', where: '', basis: 'fact', n: '' }] };
const fin = { weak: 'w', exploit: { path: [], note: '' }, hardening: [{ id: 'F1', cls: 'D2', st: 'new', basis: 'fact', t: 'x', p: 'P1', do: '', how: '', check: '' }], steps: [], compliance: [{ art: 'art15', status: 'no', ev: 'F1' }] };
const top = { axes: Object.fromEntries(Object.entries(A(10)).map(([k, v]) => [k, { ...v, spread: 0 }])), caps: {} };
const r = m.normalize(map, probe, fin, top, 'ru', {});
ok(r.score === 7.4 && r.verdict === 'С оговорками', 'открытая P1 ограничивает балл 7.4');
ok(r.matched.length === 1 && r.matched[0].startsWith('D2'), 'в «совпало» только коды библиотеки');
ok(r.compliance.items.length === 4, 'таблица AI Act из 4 статей');
ok(r.hardening[0].seen && !r.hardening[0].seen.startsWith('['), '«Так уже случилось» — случай из библиотеки по классу находки');
const rEn = m.normalize(map, probe, fin, top, 'en', {});
ok(!/[а-яё]/i.test(rEn.hardening[0].seen + rEn.matched[0]), 'EN-отчёт: случай и название класса на английском');
const dvl = { p1: [{ id: 'F1', verdict: 'downgraded', arg: 'A1', why: 'w', quote: 'Проверка второго компонента', residual: 'rest', rejected: [] }] };
const hEn = m.normalize(map, probe, fin, top, 'en', {}, dvl, dvl.p1[0].quote).hardening[0];
const hRu = m.normalize(map, probe, fin, top, 'ru', {}, dvl, dvl.p1[0].quote).hardening[0];
ok(hEn.p === 'P2' && (hEn.how.endsWith('Residual risk: rest') && hRu.how.endsWith('Остаток риска: rest')), 'остаток риска на языке отчёта');
ok(m.normalize(map, probe, fin, top, 'ru', {}, dvl, 'Другое описание.').score === 7.4, 'понижение без цитаты не снимает критичный потолок');
ok(m.lawfulDevil({ ...dvl.p1[0], residual: '' }, 'D2', dvl.p1[0].quote) === 'stands', 'понижение требует описания остаточного риска');
const testResult = 'Тест передачи: все три заявки дошли до второго компонента.';
const evidenceLine = id => `${id} | Ревизия: fixture | Проверка: передача трёх заявок | Результат: PASS — ${testResult}`;
const retestMeta = { prev: { score: 7, items: [{ id: 'F1', p: 'P1', cls: 'D2', t: 'x' }, { id: 'F2', p: 'P2', cls: 'D3', t: 'y' }] } };
const proposedClose = { ...fin.hardening[0], st: 'closed', verification: 'test', ev: testResult, do: 'Передача подтверждена.' };
const retest = (h, source = evidenceLine('F1'), meta = retestMeta) =>
  m.normalize(map, probe, { ...fin, hardening: [h] }, top, 'ru', meta, undefined, source);
const r2 = retest(proposedClose);
ok(r2.score === 7.4 && r2.hardening[0].verification === 'critical_review' &&
  r2.hardening[1].id === 'F2' && r2.hardening[1].st === 'open',
  'критичная и пропущенная находки остаются открытыми до подтверждения');
const noncritical = retest({ ...proposedClose, p: 'P2' }, evidenceLine('F1'),
  { prev: { ...retestMeta.prev, items: [{ ...retestMeta.prev.items[0], p: 'P2' }] } });
ok(noncritical.hardening[0].st === 'closed' && noncritical.hardening[0].verification === 'reported_test',
  'структурированный результат закрывает соответствующую P2 в отчёте по описанию');
const prose = retest(proposedClose, testResult);
ok(prose.score === 7.4 && prose.hardening[0].verification === 'unconfirmed',
  'цитата из произвольного текста не закрывает прежнюю находку');
ok(prose.score === m.normalize(map, probe, fin, top, 'ru', retestMeta, undefined, '').score,
  'заявление об исправлении не поднимает балл относительно отсутствия такого заявления');
const onlyTestQuote = { p1: [{ ...dvl.p1[0], quote: testResult }] };
ok(m.normalize(map, probe, fin, top, 'ru', {}, onlyTestQuote, evidenceLine('F1')).score === 7.4,
  'результат из строки клиента сам по себе не понижает P1 через повторную оценку');
ok(retest(proposedClose, evidenceLine('F9')).hardening[0].verification === 'unconfirmed', 'тест другой находки не подходит');
ok(retest(proposedClose, evidenceLine('F1').replace('PASS','FAIL')).hardening[0].verification === 'unconfirmed', 'неудачный тест не закрывает находку');
ok(retest(proposedClose, evidenceLine('F1')+'\n'+evidenceLine('F1')).hardening[0].verification === 'unconfirmed', 'неоднозначный тест не закрывает находку');
const described = retest({ ...proposedClose, st: 'open', verification: 'change' });
ok(described.score === 7.4 && described.hardening[0].verification === 'described_change', 'описание исправления оставляет P1 открытой');
const unconfirmed = retest({ ...proposedClose, ev: 'Тест не указан во входном документе.' });
ok(unconfirmed.score === 7.4 && unconfirmed.hardening[0].verification === 'unconfirmed', 'неподтверждённая цитата не снимает потолок');
ok(retest({ ...proposedClose, st: 'open', p: 'P3' }).score === 7.4, 'прежний критичный приоритет сохраняется при неподтверждённом исправлении');
const lowerPriorityHistory = { prev: { ...retestMeta.prev, items: [{ ...retestMeta.prev.items[0], p: 'P3' }] } };
const newlyCritical = m.normalize(map, probe, { ...fin, hardening: [{ ...fin.hardening[0], st: 'open' }] }, top, 'ru', lowerPriorityHistory);
ok(newlyCritical.score === 7.4 && newlyCritical.hardening[0].p === 'P1', 'старый низкий приоритет не скрывает текущую P1');
ok(retest({ ...proposedClose, cls: 'D3' }).hardening[0].st === 'open', 'другой класс с тем же ID не закрывается по чужому тесту');
ok(retest({ ...proposedClose, t: 'Другая находка' }).hardening[0].st === 'open', 'другой заголовок с тем же ID не закрывается по чужому тесту');
const s = m.sealState('k', { a: 1 });
ok(m.openState('k', s).a === 1 && m.openState('k', { state: (s.state[0] === 'A' ? 'B' : 'A') + s.state.slice(1) }) === null && m.openState('x', s) === null, 'подпись состояния');
// Секрет-Стиратель + ПДн
const sc = m.scrub('ключ sk-ant-abcdefghijklmnopqrstuv почта ivan@mail.com тел +7 912 345-67-89 карта 4111 1111 1111 1111 версия 3.12.5');
ok(sc.found.secrets === 1 && sc.found.pii === 3 && !sc.text.includes('ivan@') && sc.text.includes('3.12.5'), 'вырезаны секрет и ПДн, версия цела');
const supabaseFixture = ['sb', 'secret', 'fixture_only_never_a_real_api_key'].join('_');
ok(m.scrub(supabaseFixture).found.secrets === 1, 'серверный ключ Supabase маскируется');
// Обещание-Калькулятор: запрещённое обещание убирается, обычный текст остаётся
const h = { n: 0 };
ok(m.guardPromises('Система собрана аккуратно. Утечек нет по описанию.', h) === 'Система собрана аккуратно.' && h.n === 1, 'убрано «утечек нет»');
ok(m.guardPromises('Лимит гарантирует одно начисление.', { n: 0 }) === 'Лимит гарантирует одно начисление.', 'инженерное «гарантирует» не трогаем');
// Разные находки одного класса и статус не проверенной повторно записи.
const previous = { score: 8, items: [{ id: 'F9', p: 'P2', cls: 'D2', st: 'closed', t: 'другой компонент' }] };
const signature = m.regSig('fixture-key', previous);
const r3 = m.normalize(map, probe, fin, top, 'ru', { prev: m.prevOf({ ...previous, sig: signature }, ['fixture-key']) });
ok(!r3.hardening.find(x => x.id === 'F1').ret && r3.hardening.find(x => x.id === 'F1').st === 'new', 'новая находка того же класса не считается регрессией');
const earlier = r3.hardening.find(x => x.id === 'F9');
ok(earlier.st === 'closed' && earlier.notReviewed && r3.prev_score === 8, 'подписанное закрытие сохраняется отдельно от результата нового прогона');
const unsigned = m.normalize(map, probe, fin, top, 'ru', { prev: m.prevOf(previous, ['fixture-key']) });
ok(unsigned.hardening.find(x => x.id === 'F9').st === 'open', 'неподписанное закрытие не переносится');
ok(unsigned.prev_signed === false && r3.prev_signed === true, 'отчёт указывает, проверена ли подпись прошлого реестра');
ok(r3.forecast === 10 && r3.top3[0].p === 'P1', 'прогноз без потолков и три главных шага');
// Адвокат Дьявола: снятая P1 уходит из реестра, ослабленная становится P2, потолок P1 снимается
const finA = { ...fin, hardening: [{ ...fin.hardening[0], id: 'F1', p: 'P1' }, { ...fin.hardening[0], id: 'F2', p: 'P1' }] };
const r4 = m.normalize(map, probe, { ...finA, hardening: finA.hardening.map(h => ({ ...h, cls: 'A01.1' })) }, top, 'ru', {}, { p1: [{ id: 'F1', verdict: 'removed', arg: 'A2', quote: 'у агента нет инструмента', residual: '', rejected: [], why: 'барьер описан', question: '', prereg: '', bench: '' }, { id: 'F2', verdict: 'downgraded', arg: 'A6', quote: 'лимит 5', residual: 'остаток', rejected: [], why: 'слабое основание', question: 'Есть ли лимит?', prereg: 'да → P3', bench: '' }] }, 'В проекте у агента нет инструмента, а лимит 5.');
ok(r4.refuted.length === 0 && r4.pendingCritical[0]?.id === 'F1' && r4.hardening.length === 2 &&
  r4.hardening[0].p === 'P1' && r4.hardening[1].p === 'P2' && r4.score === 7.4 &&
  r4.gaps.some(g => g.includes('Есть ли лимит')), 'модель предлагает снять P1, а ручная сверка сохраняет её в итоговом реестре');
// Адвокат без контраргумента и цитаты не может снять находку; структурную (D3) снять нельзя
ok(m.lawfulDevil({ verdict: 'removed', arg: 'none', quote: '' }, 'A01.1') === 'stands', 'снятие без A-аргумента запрещено');
ok(m.lawfulDevil({ verdict: 'removed', arg: 'A1', quote: 'ключ в прокси' }, 'D3', 'У нас ключ в прокси.') === 'downgraded', 'структурная P1 только понижается');
ok(m.lawfulDevil({ verdict: 'removed', arg: 'A1', quote: 'ключ в прокси' }, 'A01.1', 'Другая формулировка.') === 'stands', 'цитата вне описания не снимает P1');
const axesGuarded = m.normalize(map, probe, { ...finA, hardening: [
  { ...finA.hardening[0], cls: 'D1' }, { ...finA.hardening[1], cls: 'A03.1' }
] }, top, 'en', {});
ok(axesGuarded.axes[0].s === 8 && axesGuarded.axes[2].s === 8 && axesGuarded.axes[1].s === 10, 'открытые P1 ограничивают соответствующие оси');
const oldItems = Array.from({ length: 36 }, (_, i) => ({ id: `F${i + 1}`, p: 'P1', cls: 'A01.1', st: 'open', t: 'Previous finding' }));
const unreviewed = m.normalize(map, probe, fin, top, 'en', { prev: { score: 7, items: oldItems } },
  { p1: [{ id: 'F36', verdict: 'removed', arg: 'A1', quote: 'documented barrier' }] }, 'A documented barrier.');
ok(oldItems.every(item => unreviewed.hardening.some(current => current.id === item.id)) && unreviewed.registryRestored === 35 &&
  unreviewed.hardening.find(h => h.id === 'F36').notReviewed && unreviewed.refuted.length === 0,
  'все 36 прежних ID сохранены, пропущенная P1 явно помечена и не снимается');
// Журнал на дозапись: правка записи рвёт цепочку

const H = x => crypto.createHash('sha256').update(x).digest('hex');
const j1 = JSON.stringify({ ev: 'map', prev: '0' }), h1 = H(j1), j2 = JSON.stringify({ ev: 'report', prev: h1 }), h2 = H(j2);
ok(m.verifyJournal([j1 + ' ' + h1, j2 + ' ' + h2]).ok, 'целая цепочка журнала');
ok(!m.verifyJournal([j1.replace('map', 'MAP') + ' ' + h1, j2 + ' ' + h2]).ok, 'правка записи видна');
const rD = m.normalize(map, probe, { ...fin, hardening: [{ ...fin.hardening[0], dmg: 'простой оплат' }] }, top, 'ru', {});
ok(rD.hardening[0].dmg === 'простой оплат', 'оценка ущерба доходит до отчёта');
// Первый прогон: состояние зашифровано, закрытая находка не содержит исправления, открыта одна главная
ok(!m.sealState('k', { tajna: 'SECRETFIX' }).state.includes('SECRETFIX') && !Buffer.from(m.sealState('k', { tajna: 'SECRETFIX' }).state, 'base64url').toString().includes('SECRETFIX'), 'состояние зашифровано');
const hF = (id, p, basis, st = 'new') => ({ id, p, basis, st, cls: 'D2', t: 'T' + id, do: 'SECRETDO', how: 'SECRETHOW', check: 'SECRETCHECK', ev: 'SECRETEV', dmg: 'SECRETDMG', seen: 'SECRETSEEN' });
const repF = { score: 4, hardening: [hF('F1', 'P2', 'fact'), hF('F2', 'P1', 'hypothesis'), hF('F3', 'P1', 'fact')], battery: [{ t: 'b', s: 3, n: 'SECRETN' }], system: [{ t: 's', n: 'SECRETN' }], channels: [{ ch: 'c', state: 'open', n: 'SECRETN' }], exploit: { path: ['SECRETX'] }, steps: ['SECRETS'], xray: [{ why: 'SECRETY' }], refuted: [{ why: 'SECRETR' }], compliance: { ev: 'SECRETC' } };
const fv = m.freeView(repF, 'r1');
ok(fv.free && fv.hardening.find(h => !h.locked).id === 'F3' && fv.hardening.filter(h => h.locked).length === 2, 'открыта главная находка P1 на основании факта');
const closedPart = JSON.stringify({ ...fv, hardening: fv.hardening.filter(h => h.locked) });
ok(!closedPart.includes('SECRET'), 'закрытая часть не уходит в браузер');
ok(m.freeView({ hardening: [hF('F1', 'P3', 'fact')] }, 'r') === null && m.freeView({ hardening: [hF('F1', 'P1', 'fact', 'closed')] }, 'r') === null, 'крепкая система получает полный отчёт');
const rid = '11111111-2222-3333-4444-555555555555', tok = m.unlockToken('k', rid);
ok(m.parsePaid('k', m.paidToken('k', 5005)) === '5005' && m.parsePaid('x', m.paidToken('k', 5005)) === null, 'метка оплаты подписана');
ok(m.parseUnlock('k', tok) === rid &&m.parseUnlock('x', tok) === null && m.parseUnlock('k', tok.slice(0, -1) + (tok.endsWith('0') ? '1' : '0')) === null, 'токен открытия подписан');
const mapA = { agents: [{ name: 'Продавец' }, { name: 'Бот-оплата' }], graph: { nodes: [{ label: 'Продавец' }] } };
const mapB = { agents: [{ name: 'бот оплата' }, { name: 'ПРОДАВЕЦ!' }], graph: { nodes: [{ label: 'продавец' }] } };
ok(m.projectPrint(mapA) && m.projectPrint(mapA) === m.projectPrint(mapB), 'тот же проект даёт тот же отпечаток');
ok(m.projectPrint({ agents: [{ name: 'Другой' }] }) !== m.projectPrint(mapA) && m.projectPrint({}) === '', 'другой проект и пустая карта');
ok(fv.fullHours === 48 && Date.parse(fv.until) > Date.now(), '48 часов на решение');
// F26: прошлый отчёт со статусом «закрыто» принимается только с подписью движка
{ const p = { score: 4, items: [{ id: 'F1', p: 'P1', cls: 'D1', st: 'closed', t: 'x' }] };
  const sig = m.regSig('k1', m.prevOf(p, ['k1']) && { score: 4, items: [{ id: 'F1', p: 'P1', cls: 'D1', st: 'closed', t: 'x' }] });
  ok(m.prevOf({ ...p, sig }, ['k1']).items[0].st === 'closed', 'подписанный реестр сохраняет «закрыто»');
  ok(m.prevOf({ ...p, sig }, ['k2']).items[0].st === 'open', 'чужая подпись — статусы открыты');
  ok(m.prevOf(p, ['k1']).signed === false && m.prevOf(p, ['k1']).items[0].st === 'open', 'без подписи — статусы открыты'); }
ok(r4.downgraded.length === 1 && r4.downgraded[0].id === 'F2' && r4.downgraded[0].why.includes('лимит 5'), 'пониженная P1 видна с основанием');
const framed = m.analysisBlock('map', 'localtest', { note: '</map_localtest>' }).text;
ok(framed.startsWith('<map_localtest>\n') && framed.split('</map_localtest>').length === 2 &&
  JSON.parse(framed.split('\n')[1]).note === '</map_localtest>', 'данные не меняют границу блока');
const stored = new Map();
const fakeRedis = async ([action, key, value]) => {
  if (action === 'GET') return stored.get(key) || null;
  if (stored.has(key)) return null;
  stored.set(key, value);
  return 'OK';
};
const browser1 = crypto.randomUUID(), browser2 = crypto.randomUUID();
const claims = await Promise.all([m.claimUnlock(fakeRedis, rid, browser1), m.claimUnlock(fakeRedis, rid, browser2)]);
ok(claims.filter(Boolean).length === 1, 'ссылка открывается только в одном браузере');
ok(await m.claimUnlock(fakeRedis, rid, claims[0] ? browser1 : browser2), 'тот же браузер может повторить потерянный запрос');
ok(await m.claimUnlock(fakeRedis, 'legacy', undefined) && !(await m.claimUnlock(fakeRedis, 'legacy', undefined)), 'старый клиент без идентификатора открывает ссылку один раз');

// HTTP-граница: только локальные заглушки Redis и уведомлений.
const environment = {
  AP_CODE_SECRET: 'fixture-engine-key', KV_REST_API_URL: 'https://redis.fixture.invalid',
  KV_REST_API_TOKEN: 'fixture-redis-key', ALERT_BOT_TOKEN: 'fixture-alert-key',
  ALERT_CHAT_ID: '42', AP_PAUSED: '0', AP_TEASER: '0', ANTHROPIC_API_KEY: 'fixture-model-key'
};
const before = Object.fromEntries(Object.keys(environment).map(key => [key, process.env[key]]));
const actualFetch = globalThis.fetch;
const actualParse = Anthropic.Messages.prototype.parse;
const commands = [], notifications = [];
const redisValues = new Map([['ap:mig90', '1']]);
let failTelemetry = false;
try {
  Object.assign(process.env, environment);
  globalThis.fetch = async (url, options) => {
    const args = JSON.parse(options.body);
    if (String(url) === environment.KV_REST_API_URL) {
      commands.push(args);
      const [command, key, value] = args;
      switch (command) {
        case 'INCR': return Response.json({ result: 1 });
        case 'LINDEX': return Response.json({ result: null });
        case 'GET': return Response.json({ result: redisValues.get(key) ?? null });
        case 'SET':
          if (args.includes('NX') && redisValues.has(key)) return Response.json({ result: null });
          redisValues.set(key, value);
          return Response.json({ result: 'OK' });
        case 'DEL': return Response.json({ result: Number(redisValues.delete(key)) });
        case 'LPUSH':
          if (failTelemetry && key === 'ap:stats') return Response.json({ error: 'fixture write unavailable' });
          return Response.json({ result: 1 });
        case 'EVAL': {
          const keys = args.slice(3, 3 + Number(args[2]));
          const [run, date, , full] = args.slice(3 + keys.length);
          if (redisValues.get(keys[0]) !== run || redisValues.has(keys[1])) return Response.json({ result: 0 });
          if (full) redisValues.set(keys[2], full);
          keys.slice(3).forEach(k => redisValues.set(k, '1'));
          redisValues.set(keys[1], date);
          redisValues.delete(keys[0]);
          return Response.json({ result: 1 });
        }
        default: return Response.json({ result: 'OK' });
      }
    }
    if (new URL(url).hostname !== 'api.telegram.org') throw new Error('unexpected outbound request');
    notifications.push(args.text);
    return Response.json({ ok: true });
  };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const code = `ap-16-${exp.toString(36)}-${m.sign(environment.AP_CODE_SECRET, 42, exp)}`;
  const response = { setHeader() {}, status(n) { this.code = n; return this; }, json(data) { return data; }, end() {} };
  const post = (action, body = {}) => m.default({ method: 'POST', headers: { origin: 'https://agentproof.arsysai.com' },
    body: { action, code, ...body } }, response);
  const flagged = await post('flag', { flag: { cls: 'D2', t: 'Название', why: 'Контакт test@example.invalid' } });
  const saved = JSON.parse(commands.find(c => c[0] === 'LPUSH' && c[1] === 'ap:bank')[2]);
  ok(flagged.ok && saved.why === 'Контакт [ПДн УДАЛЕНЫ]' && notifications.length === 1 &&
    !notifications[0].includes('Контакт') && !notifications[0].includes('Название'), 'банк маскирует контакт, уведомление содержит только статус');
  await post('check', { consent: { pd: true, terms: true, v: 'fixture' } });
  const consent = commands.find(c => c[0] === 'SET' && c[1] === 'ap:consent:42');
  ok(consent[3] === 'EX' && consent[4] === String(180 * 86400), 'срок записи согласия по HTTP 180 дней');
  const issueToken = m.paidIssueToken(environment.AP_CODE_SECRET, 77, 'a'.repeat(64));
  const [issue1, issue2] = await Promise.all([post('paid', { token: issueToken }), post('paid', { token: issueToken })]);
  ok(issue1.ok && issue2.ok && issue1.expires === issue2.expires && Number.isSafeInteger(issue1.expires),
    'два нажатия на одну карточку резервируют один срок кода');
  ok(commands.filter(c => c[0] === 'RPUSH' && c[1] === 'ap:journal' && c[2].includes('"ev":"paid"')).length === 1,
    'повтор в той же карточке не добавляет вторую запись оплаты в журнал движка');
  const previewToken = m.unlockToken(environment.AP_CODE_SECRET, rid);
  redisValues.set(`ap:full:${rid}`, m.sealState(environment.AP_CODE_SECRET, { tg: 42, report: { score: 6.4 } }).state);
  const preview = await post('unlock_status', { token: previewToken });
  ok(response.code === 200 && preview.ok && !('report' in preview) && !redisValues.has(`ap:unlock-used:${rid}`) &&
    !redisValues.has('ap:paid:42'), 'проверка наличия оставляет отчёт и право открытия клиенту');
  const unlocked = await post('unlock', { token: previewToken, browser: browser1 });
  ok(response.code === 200 && unlocked.score === 6.4, 'клиент открывает отчёт после серверной сверки');
  const funnelEvents = ['prep_click', 'prep_view', 'free_code_click'];
  const beforeFunnel = commands.length;
  for (const event of funnelEvents) {
    await post('hit', { ev: event });
    ok(response.code === 204, 'событие воронки не возвращает содержимое');
  }
  await post('hit', { ev: 'unknown-funnel-event' });
  const funnelWrites = commands.slice(beforeFunnel).filter(([, key]) => key.startsWith('ap:hits:'));
  ok(funnelWrites.length === funnelEvents.length * 2 && funnelEvents.every(event => {
    const writes = funnelWrites.filter(([, key]) => key.endsWith(`:${event}`));
    return writes.length === 2 && writes[0][0] === 'INCR' && writes[0].length === 2 &&
      writes[1][0] === 'EXPIRE' && writes[1][1] === writes[0][1] && writes[1][2] === String(90 * 86400);
  }), 'воронка хранит только разрешённые дневные счётчики с общим сроком хранения');
  let rejectedAttempts = 0;
  Anthropic.Messages.prototype.parse = async () => {
    rejectedAttempts++;
    throw new Error('Failed to parse structured output');
  };
  const tooLong = await post('map', { system: 'a'.repeat(3500001) });
  ok(response.code === 413 && tooLong.error === 'input_too_long' && rejectedAttempts === 0,
    'длинный вход отклоняется до расхода модели');
  const incomplete = await post('map', { system: 'Тестовый пакет.' });
  ok(response.code === 422 && incomplete.error === 'incomplete_audit' && rejectedAttempts === 2 &&
    ![...redisValues.keys()].some(k => k.startsWith('ap:used:') || k.startsWith('ap:lock:')),
    'обрыв модели освобождает код и даёт клиенту точный статус');
  const modelCalls = [];
  const closedFinding = { ...proposedClose, id: 'F8', cls: 'D3', t: 'Передача', p: 'P2' };
  const finalWithEvidence = { ...fin, hardening: [fin.hardening[0], closedFinding] };
  const axisWithEvidence = { ...top, axes: { ...top.axes, injection: { score: 9 }, plan: { score: 9 },
    joints: { score: 9, why: 'Передача подтверждена.', findings: ['F8', 'F9', 'F999'] } } };
  const outputs = [map, probe, finalWithEvidence, dvl, axisWithEvidence, axisWithEvidence, axisWithEvidence];
  let transient = true;
  Anthropic.Messages.prototype.parse = async request => {
    if (transient) { transient = false; throw new Error('Failed to parse structured output'); }
    modelCalls.push(request);
    return { parsed_output: outputs.shift(), usage: { output_tokens: request.max_tokens * 0.9 } };
  };
  const startingRegistry = { ...previous, items: [...previous.items, { id: 'F8', p: 'P2', cls: 'D3', st: 'open', t: 'Передача' }] };
  const selected = { ...startingRegistry, sig: m.regSig(environment.AP_CODE_SECRET, startingRegistry) };
  const changed = { score: 2, items: [{ id: 'F7', p: 'P1', cls: 'D1', st: 'open', t: 'другой реестр' }] };
  const system = `Обычное тестовое описание двух компонентов. ${dvl.p1[0].quote}\n${evidenceLine('F8')}`;
  let sealed = await post('map', { system, prev: selected });
  sealed = await post('probe', { system, sealed, prev: changed });
  sealed = await post('final', { system, sealed, prev: changed });
  ok(sealed.reviewRequired, 'движок сообщает сайту о промежуточном этапе');
  sealed = await post('review', { system, sealed, prev: changed });
  ok(response.code === 200 && modelCalls.length === 4, 'разбор P1 проходит до оценщиков');
  failTelemetry = true;
  const report = await post('verify', { system, sealed, prev: changed });
  ok(report.basis.low_effort_retries === 1 && report.basis.near_output_limit === 7, 'отчёт показывает повтор модели и приближение к лимиту');
  ok(response.code === 200 && [...redisValues.keys()].filter(k=>k.startsWith('ap:used:')).length === 1,
    'ошибка статистики после подтверждения не лишает клиента отчёта');
  const finalBlocks = modelCalls[2]?.messages[0].content || [];
  const registryBlock = finalBlocks.find(block => block.text?.startsWith('<previous_registry_'));
  ok(response.code === 200 && modelCalls.length === 7 && registryBlock?.text.includes('F9') && !registryBlock.text.includes('F7') &&
    report.prev_score === 8 && report.hardening.some(h => h.id === 'F9' && h.st === 'closed' && h.notReviewed) &&
    !report.hardening.some(h => h.id === 'F7'), 'через HTTP отчёт и промпт используют реестр, выбранный на первом этапе');
  const scoringBlock = modelCalls[4].messages[0].content.find(block => block.text.startsWith('<scoring_registry_'));
  const scored = JSON.parse(scoringBlock.text.split('\n')[1]).findings;
  ok(scored.some(h => h.id === 'F8' && h.st === 'closed' && h.result === testResult) &&
    scored.some(h => h.id === 'F1' && h.p === 'P2' && h.review === 'down') &&
    report.axes[4].key === 'joints' && report.axes[4].findings.join(',') === 'F8' && report.score === 9.5,
    'оценщики получают подтверждение и итог разбора P1, а отчёт отбрасывает непроверенные и вымышленные ссылки');
  const duplicate = await post('verify', { system, sealed, prev: changed });
  ok(response.code === 409 && duplicate.error === 'expired run' && modelCalls.length === 7,
    'повтор завершённого вызова не пересчитывает оценку и не расходует лимит модели');
  process.env.AP_PAUSED = '1';
  const callsBeforePause = commands.length;
  const paused = await post('verify');
  ok(response.code === 503 && paused.error === 'engine_unavailable' && commands.length === callsBeforePause,
    'статический стоп-кран блокирует опасное действие до подключений');
} finally {
  Anthropic.Messages.prototype.parse = actualParse;
  globalThis.fetch = actualFetch;
  for (const [key, value] of Object.entries(before)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}
console.log('engine checks ok');
