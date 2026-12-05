export function BarChart({
  title,
  items,
}: {
  title: string;
  items: { label: string; value: number }[];
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <figure className="card card-pad">
      <figcaption className="serif" style={{ fontSize: "1.35rem" }}>
        {title}
      </figcaption>
      <ul className="chart-list">
        {items.map((item) => (
          <li key={item.label}>
            <span>{item.label}</span>
            <span className="chart-track" aria-hidden="true">
              <span className="chart-fill" style={{ width: `${Math.max(item.value > 0 ? 2 : 0, (item.value / max) * 100)}%` }} />
            </span>
            <span className="tabular">{item.value}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
