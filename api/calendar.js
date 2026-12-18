const crypto = require('crypto');
const { getSupabase } = require('../lib/supabase');
const { toIcs } = require('../lib/schedule');

// 구글 캘린더 "URL로 구독"용 주소. ?key= 값이 CALENDAR_KEY 환경변수와 같아야 열린다.
function keyMatches(given, expected) {
  if (!expected || typeof given !== 'string') return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!keyMatches(req.query.key, process.env.CALENDAR_KEY)) {
    res.status(404).send('Not found');
    return;
  }

  // 지난 일정은 60일 전까지만 내보낸다.
  const since = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
  const { data, error } = await getSupabase()
    .from('schedule')
    .select('*')
    .gte('trip_date', since)
    .order('trip_date', { ascending: true });
  if (error) {
    res.status(500).send('Error');
    return;
  }

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.status(200).send(toIcs(data));
};
