export default function Logo({ size = 'md' }) {
  const dims = size === 'sm' ? { icon: 24, title: 'text-base', sub: 'text-[10px]' } : { icon: 32, title: 'text-xl', sub: 'text-xs' };

  return (
    <div className="flex items-center gap-3">
      <svg
        width={dims.icon}
        height={dims.icon}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#1d4ed8" />
        <rect x="7" y="17" width="3" height="8" rx="0.8" fill="#93c5fd" />
        <rect x="8.2" y="14" width="0.6" height="14" fill="#93c5fd" />
        <rect x="14.5" y="12" width="3" height="13" rx="0.8" fill="#bfdbfe" />
        <rect x="15.7" y="9" width="0.6" height="19" fill="#bfdbfe" />
        <rect x="22" y="7" width="3" height="18" rx="0.8" fill="#ffffff" />
        <rect x="23.2" y="4" width="0.6" height="24" fill="#ffffff" />
      </svg>
      <div className="leading-tight">
        <p className={`text-white font-bold tracking-tight ${dims.title}`}>
          BRISK YIELD
        </p>
        <p className={`text-gray-500 tracking-wide ${dims.sub}`}>
          Trading &amp; Investment
        </p>
      </div>
    </div>
  );
}