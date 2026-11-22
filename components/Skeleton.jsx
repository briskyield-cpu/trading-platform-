export function Skeleton({ className = '' }) {
  return (
    <div className={`animate-pulse rounded bg-gray-800 ${className}`} />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl">
      <Skeleton className="h-3 w-24 mb-3" />
      <Skeleton className="h-7 w-32" />
    </div>
  );
}

export function SkeletonRow({ cols = 6 }) {
  return (
    <tr className="border-b border-gray-800/60">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="py-3 pr-4">
          <Skeleton className="h-4 w-full" />
        </td>
      ))}
    </tr>
  );
}