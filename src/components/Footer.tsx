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
        'mt-4 border-t border-black/10 bg-white/80 px-4 pt-5 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/80 sm:px-6',
        hasBottomSummary ? 'pb-36 md:pb-24' : 'pb-24 md:pb-8',
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3 text-xs text-zinc-500 dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
        <div>
          © {year} {BARBERSHOP_INFO.brandName}, {BARBERSHOP_INFO.addressShort}
        </div>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="w-fit text-left text-xs text-zinc-500 hover:text-zinc-950 hover:underline dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors"
        >
          Вход для персонала
        </button>
      </div>
    </footer>
  );
}
