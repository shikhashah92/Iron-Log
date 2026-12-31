/** When each step of a countdown ends and what to say then: the first ends at `endsAt`, the rest follow on. */
export function restPlan(endsAt: number, label: string, queue: { secs: number; label: string }[]) {
  if (!endsAt) return [];
  let at = endsAt;
  return [{ secs: 0, label }, ...queue].map((s, i, all) => {
    at += s.secs * 1000;
    const then = all[i + 1]?.label;
    return { at, title: s.label === 'Rest' ? 'Rest over' : `${s.label}: done`, body: then ? `Next: ${then}` : s.label === 'Rest' ? 'Time for your next set.' : 'All done.' };
  });
}
