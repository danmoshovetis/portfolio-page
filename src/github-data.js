// Shared by the browser (github-screen.js) and the nightly fetch script.
// Count public events per local day (PushEvent counts its commits).
export function activityFromEvents(events) {
  const act = {};
  for (const e of events || []) {
    const d = new Date(e.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const n = e.type === 'PushEvent' ? e.payload?.size || e.payload?.commits?.length || 1 : 1;
    act[key] = (act[key] || 0) + n;
  }
  return act;
}
