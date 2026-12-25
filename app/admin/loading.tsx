export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="space-y-5 motion-safe:animate-pulse"
    >
      <div className="h-9 w-48 rounded-lg bg-slate-200" />
      <div className="h-36 rounded-2xl bg-white" />
      <div className="h-80 rounded-2xl bg-white" />
    </div>
  );
}
