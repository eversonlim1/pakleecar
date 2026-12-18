const { getSupabase } = require('../lib/supabase');
const { verifyToken } = require('../lib/auth');
const { cleanRow, validateRow } = require('../lib/schedule');

// 예약 스케줄 목록(GET)과 추가(POST). 관리자 토큰이 있어야 한다.
module.exports = async (req, res) => {
  if (!verifyToken(req.headers['x-admin-token'], process.env.ADMIN_PASSWORD)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const supabase = getSupabase();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('schedule')
      .select('*')
      .order('trip_date', { ascending: true })
      .order('start_time', { ascending: true, nullsFirst: true });
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(200).json({ schedule: data });
    return;
  }

  if (req.method === 'POST') {
    const row = cleanRow(req.body);
    const problem = validateRow(row, true);
    if (problem) {
      res.status(400).json({ error: problem });
      return;
    }
    const { data, error } = await supabase.from('schedule').insert(row).select().single();
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(201).json({ item: data });
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};
