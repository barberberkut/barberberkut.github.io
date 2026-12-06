import { BARBERSHOP_INFO } from '../data/barbershop';

interface FooterProps {
  onOpenAdmin: () => void;
  hasBottomSummary: boolean;
}

export function Footer({ onOpenAdmin, hasBottomSummary }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer
      className={[
        'px-4 pt-6 sm:px-6',
        hasBottomSummary ? 'pb-40 sm:pb-32' : 'pb-28 sm:pb-28',
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-2.5 border-t border-black/10 pt-5 text-xs text-black/45 dark:border-white/10 dark:text-white/45 sm:flex-row sm:items-center sm:justify-between">
        <div>
          © {year} {BARBERSHOP_INFO.brandName} · {BARBERSHOP_INFO.addressShort}
        </div>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="w-fit text-left text-xs text-black/45 hover:text-black dark:text-white/45 dark:hover:text-white transition-colors"
        >
          Вход для персонала
        </button>
      </div>
    </footer>
  );
}
