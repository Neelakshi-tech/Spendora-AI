/** Supabase returns at most 1000 rows per request, so read big tables page by page. */
export async function fetchAll(makeQuery, { pageSize = 1000, max = 20000 } = {}) {
  let all = [];
  for (let from = 0; from < max; from += pageSize) {
    const { data, error } = await makeQuery().range(from, from + pageSize - 1);
    if (error) throw error;
    all = all.concat(data || []);
    if (!data || data.length < pageSize) break;
  }
  return all;
}
