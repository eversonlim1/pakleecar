// 상담 세션에서 예약 스케줄에 한 줄 넣거나 고치는 도구.
// 키는 .env.local(깃에 안 올라감)의 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 를 읽는다.
//
//   node scripts/schedule-add.js list
//   node scripts/schedule-add.js add '{"trip_date":"2026-12-25","start_time":"07:00",...}'
//   node scripts/schedule-add.js update 3 '{"pickup":"로열호텔 명동"}'
const fs = require('node:fs');
const path = require('node:path');
const { createClient } = require('@supabase/supabase-js');
const { cleanRow, validateRow, balance } = require('../lib/schedule');

function loadEnv() {
  const file = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

async function main() {
  loadEnv();
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('.env.local 에 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 가 없어요.');
    process.exit(1);
  }
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const [cmd, a, b] = process.argv.slice(2);

  if (cmd === 'list') {
    const { data, error } = await db.from('schedule').select('*').order('trip_date');
    if (error) throw error;
    for (const r of data) {
      console.log(`#${r.id} ${r.trip_date} ${r.start_time || ''} [${r.status}] ${r.places || ''} | 픽업 ${r.pickup || '-'} | 남은 ${balance(r) ?? '-'}`);
    }
    return;
  }
  if (cmd === 'add' || cmd === 'update') {
    const row = cleanRow(JSON.parse(cmd === 'add' ? a : b));
    const problem = validateRow(row, cmd === 'add');
    if (problem) throw new Error(problem);
    const q = cmd === 'add'
      ? db.from('schedule').insert(row)
      : db.from('schedule').update(row).eq('id', Number(a));
    const { data, error } = await q.select().single();
    if (error) throw error;
    console.log(`저장됨 #${data.id} ${data.trip_date} ${data.places || ''}`);
    return;
  }
  console.error('사용법: list | add <json> | update <id> <json>');
  process.exit(1);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
