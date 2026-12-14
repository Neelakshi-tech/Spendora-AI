import RobotMascot from './RobotMascot';

export default function EmptyState({
  image = '/assets/empty-wallet.svg',
  useMascot = true,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="sw-surface flex flex-col items-center justify-center rounded-2xl px-6 py-12 text-center">
      {useMascot ? (
        <div className="mb-3">
          <RobotMascot size="md" alt={title} />
        </div>
      ) : (
        <img
          src={image}
          alt={title}
          className="mb-4 h-28 w-auto object-contain"
          referrerPolicy="no-referrer"
        />
      )}
      <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-[#A3A9C4]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-5 text-xs font-semibold text-white shadow-md shadow-violet-600/25 transition-all hover:brightness-110 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
