// 예약 스케줄(기사님과 함께 보는 달력)의 공통 로직.
// 행 검증과 구글 캘린더 구독용 iCalendar(.ics) 생성을 한곳에 둔다.

const STATUSES = ['confirmed', 'hold', 'cancelled'];
const FIELDS = [
  'trip_date', 'start_time', 'pickup', 'places', 'pax', 'contact',
  'total_krw', 'deposit_krw', 'deposit_date', 'status', 'note'
];

function cleanRow(input) {
  const src = input || {};
  const row = {};
  for (const f of FIELDS) {
    if (src[f] === undefined) continue;
    row[f] = src[f] === '' ? null : src[f];
  }
  return row;
}

// 새로 만들 때(isNew)는 날짜가 꼭 있어야 하고, 고칠 때는 들어온 칸만 검사한다.
function validateRow(row, isNew) {
  if (isNew && !row.trip_date) return 'trip_date is required';
  if (row.trip_date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(row.trip_date || '')) {
    return 'trip_date must be YYYY-MM-DD';
  }
  if (row.deposit_date && !/^\d{4}-\d{2}-\d{2}$/.test(row.deposit_date)) {
    return 'deposit_date must be YYYY-MM-DD';
  }
  if (row.start_time && !/^\d{2}:\d{2}$/.test(row.start_time)) {
    return 'start_time must be HH:MM';
  }
  for (const n of ['pax', 'total_krw', 'deposit_krw']) {
    if (row[n] != null && (!Number.isInteger(row[n]) || row[n] < 0)) {
      return `${n} must be a non-negative integer`;
    }
  }
  if (row.status != null && !STATUSES.includes(row.status)) {
    return 'status must be confirmed, hold or cancelled';
  }
  return null;
}

function won(n) {
  return n == null ? '' : `${Number(n).toLocaleString('ko-KR')}원`;
}

function balance(row) {
  if (row.total_krw == null) return null;
  return row.total_krw - (row.deposit_krw || 0);
}

// iCalendar 텍스트 값 이스케이프 (RFC 5545 3.3.11)
function esc(s) {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

// 한 줄이 75옥텟을 넘으면 접는다 (RFC 5545 3.1). 한글이 섞여도 글자를 쪼개지 않게 센다.
function fold(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > 75) {
      out.push(cur);
      cur = ' ';
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n');
}

function ymd(d) {
  return d.replace(/-/g, '');
}

function nextDay(d) {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

function summary(row) {
  const parts = [];
  if (row.status === 'hold') parts.push('[보류]');
  parts.push(row.places || '예약');
  if (row.pax) parts.push(`${row.pax}명`);
  return parts.join(' ');
}

function description(row) {
  const lines = [];
  if (row.pickup || row.start_time) {
    lines.push(`픽업: ${[row.pickup, row.start_time].filter(Boolean).join(' / ')}`);
  }
  if (row.pax) lines.push(`인원: ${row.pax}명`);
  if (row.contact) lines.push(`연락처: ${row.contact}`);
  if (row.total_krw != null) lines.push(`요금: ${won(row.total_krw)}`);
  if (row.deposit_krw != null) {
    lines.push(`계약금: ${won(row.deposit_krw)} 받음${row.deposit_date ? ` (${row.deposit_date})` : ''}`);
  }
  const bal = balance(row);
  if (bal != null) lines.push(`받아야 할 금액: ${won(bal)}`);
  if (row.note) lines.push(`메모: ${row.note}`);
  return lines.join('\n');
}

function toIcs(rows, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pak Lee Car//Schedule//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Pak Lee Car 예약',
    'X-WR-TIMEZONE:Asia/Seoul',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H'
  ];
  for (const row of rows) {
    if (row.status === 'cancelled') continue;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:schedule-${row.id}@pakleecar.com`);
    lines.push(`DTSTAMP:${stamp}`);
    if (row.start_time) {
      const [h, m] = row.start_time.split(':');
      lines.push(`DTSTART;TZID=Asia/Seoul:${ymd(row.trip_date)}T${h}${m}00`);
      lines.push('DURATION:PT10H');
    } else {
      lines.push(`DTSTART;VALUE=DATE:${ymd(row.trip_date)}`);
      lines.push(`DTEND;VALUE=DATE:${ymd(nextDay(row.trip_date))}`);
    }
    lines.push(`SUMMARY:${esc(summary(row))}`);
    const desc = description(row);
    if (desc) lines.push(`DESCRIPTION:${esc(desc)}`);
    if (row.pickup) lines.push(`LOCATION:${esc(row.pickup)}`);
    lines.push(`STATUS:${row.status === 'hold' ? 'TENTATIVE' : 'CONFIRMED'}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

module.exports = { STATUSES, FIELDS, cleanRow, validateRow, balance, toIcs, description, summary };
