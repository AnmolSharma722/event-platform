// Registrations per day, drawn with plain divs (no chart library needed).
import { formatDate } from '../utils/format';

export default function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.count));
  return (
    <div className="overflow-x-auto">
      <div className="flex h-48 items-stretch gap-2" role="img" aria-label={`Registrations per day: ${data.map((d) => `${formatDate(d.date)} ${d.count}`).join(', ')}`}>
        {data.map((d) => (
          <div key={d.date} className="flex min-w-10 max-w-20 flex-1 flex-col items-center justify-end gap-1" title={`${formatDate(d.date)}: ${d.count}`}>
            <span className="text-xs font-medium">{d.count}</span>
            <div className="w-full rounded-t bg-indigo-500" style={{ height: `${(d.count / max) * 70}%` }} />
            <span className="whitespace-nowrap text-[10px] text-slate-500">{formatDate(d.date).slice(0, -5)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
