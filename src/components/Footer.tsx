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
      <div className="mx-auto flex max-w-4xl flex-col gap-2.5 border-t border-black/10 pt-5 text-xs text-[#191612]/50 dark:border-white/10 dark:text-[#F7F5F0]/50 sm:flex-row sm:items-center sm:justify-between">
        <div>
          © {year} {BARBERSHOP_INFO.brandName} · {BARBERSHOP_INFO.addressShort}
        </div>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="w-fit text-left text-xs text-[#191612]/50 hover:text-[#191612] dark:text-[#F7F5F0]/50 dark:hover:text-[#F7F5F0] transition-colors"
        >
          Вход для персонала
        </button>
      </div>
    </footer>
  );
}
