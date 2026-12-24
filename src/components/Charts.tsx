export interface WeekDatum {
  key: string;
  label: string;
  minutes: number;
}

export function WeekBars({ data, target }: { data: WeekDatum[]; target: number }) {
  const max = Math.max(target, 30, ...data.map((d) => d.minutes));
  return (
    <div className="week-bars">
      {data.map((d) => {
        const zero = d.minutes <= 0;
        const full = !zero && target > 0 && d.minutes >= target;
        const pct = Math.max(4, Math.round((d.minutes / max) * 100));
        return (
          <div key={d.key} className="wb-col" title={`${d.key}：${d.minutes} 分钟`}>
            <span className="wb-val">{d.minutes > 0 ? d.minutes : ''}</span>
            <div className="wb-track">
              <div
                className={`wb-bar${full ? ' full' : ''}${zero ? ' zero' : ''}`}
                style={zero ? undefined : { height: `${pct}%` }}
              />
            </div>
            <span className="wb-label">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
