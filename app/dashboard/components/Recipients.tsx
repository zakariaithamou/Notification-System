export default function Recipients({
  first,
  count,
}: {
  first?: string;
  count: number;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
        {first || "No recipient"}
      </span>
      {count > 1 && (
        <span className="shrink-0 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-slate-700">
          +{count - 1}
          <span className="sr-only"> additional recipients</span>
        </span>
      )}
    </span>
  );
}
