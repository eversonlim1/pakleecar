const { getSupabase } = require('../../lib/supabase');
const { verifyToken } = require('../../lib/auth');
const { cleanRow, validateRow } = require('../../lib/schedule');

// 예약 스케줄 한 건 고치기(PUT)와 지우기(DELETE).
module.exports = async (req, res) => {
  if (!verifyToken(req.headers['x-admin-token'], process.env.ADMIN_PASSWORD)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { id } = req.query;
  const supabase = getSupabase();

  if (req.method === 'PUT') {
    const row = cleanRow(req.body);
    const problem = validateRow(row, false);
    if (problem) {
      res.status(400).json({ error: problem });
      return;
    }
    const { data, error } = await supabase
      .from('schedule')
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(200).json({ item: data });
    return;
  }

  if (req.method === 'DELETE') {
    const { error } = await supabase.from('schedule').delete().eq('id', id);
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(204).end();
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};
