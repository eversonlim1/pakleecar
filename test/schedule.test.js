const test = require('node:test');
const assert = require('node:assert');
const { cleanRow, validateRow, balance, toIcs } = require('../lib/schedule');

const row = {
  id: 7, trip_date: '2026-12-25', start_time: '07:00', pickup: 'Hotel Royal Myeongdong',
  places: '평창: 모나 용평, 양떼목장', pax: 2, contact: '+62 000 (WhatsApp)',
  total_krw: 450000, deposit_krw: 100000, deposit_date: '2026-12-18', status: 'confirmed', note: null
};

test('빈 문자열은 null로, 모르는 칸은 버린다', () => {
  assert.deepStrictEqual(cleanRow({ trip_date: '2026-12-25', pickup: '', hacker: 1 }),
    { trip_date: '2026-12-25', pickup: null });
});

test('새 일정은 날짜가 꼭 있어야 한다', () => {
  assert.ok(validateRow({}, true));
  assert.strictEqual(validateRow({ trip_date: '2026-12-25' }, true), null);
  assert.ok(validateRow({ trip_date: '25/12' }, false));
  assert.ok(validateRow({ trip_date: '2026-12-25', start_time: '7am' }, true));
  assert.ok(validateRow({ trip_date: '2026-12-25', status: 'done' }, true));
  assert.ok(validateRow({ trip_date: '2026-12-25', pax: 2.5 }, true));
});

test('받아야 할 금액 = 총액 - 계약금', () => {
  assert.strictEqual(balance(row), 350000);
  assert.strictEqual(balance({ total_krw: 300000 }), 300000);
  assert.strictEqual(balance({}), null);
});

test('ics: 시간 있는 일정은 서울 시간 10시간짜리', () => {
  const ics = toIcs([row], new Date('2026-12-18T00:00:00Z'));
  assert.match(ics, /DTSTART;TZID=Asia\/Seoul:20261225T070000/);
  assert.match(ics, /DURATION:PT10H/);
  assert.match(ics, /UID:schedule-7@pakleecar\.com/);
  assert.match(ics, /LOCATION:Hotel Royal Myeongdong/);
  assert.ok(ics.replace(/\r\n /g, '').includes('350\\,000원'));
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
});

test('ics: 시간 없으면 하루 종일, 취소는 빠지고 보류는 TENTATIVE', () => {
  const ics = toIcs([
    { id: 1, trip_date: '2026-12-31', status: 'hold' },
    { id: 2, trip_date: '2026-12-30', status: 'cancelled' }
  ]);
  assert.match(ics, /DTSTART;VALUE=DATE:20261231/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101/);
  assert.match(ics, /STATUS:TENTATIVE/);
  assert.ok(!ics.includes('schedule-2@'));
});

test('ics: 쉼표·세미콜론·줄바꿈 이스케이프', () => {
  const ics = toIcs([{ id: 3, trip_date: '2026-12-27', places: 'A, B; C', note: 'x\ny' }]);
  assert.ok(ics.includes('SUMMARY:A\\, B\\; C'));
  assert.ok(ics.includes('메모: x\\ny'));
});
