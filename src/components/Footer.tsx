import { Lock } from 'lucide-react';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onOpenAdmin: () => void;
  hasBottomSummary: boolean;
}

export function Footer({ onOpenAdmin, hasBottomSummary }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer
      className={[
        'border-t border-stone-300/60 dark:border-white/10 px-4 pt-8 transition-colors duration-500 sm:px-6',
        hasBottomSummary ? 'pb-48 md:pb-28' : 'pb-32 md:pb-12',
      ].join(' ')}
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <div className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            <div className="font-display text-sm font-bold uppercase tracking-[0.14em] text-[#18181B] dark:text-[#FAFAFA]">
              © {year} Барбершоп «{BARBERSHOP_INFO.brandName}»
            </div>
            <div>{BARBERSHOP_INFO.addressFull}</div>
          </div>
        </div>

        {/* Неприметный вход для персонала */}
        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex min-h-[40px] w-fit items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-500 hover:text-zinc-800 hover:bg-stone-200/60 dark:text-zinc-500 dark:hover:text-zinc-300 dark:hover:bg-white/5 transition-colors"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Вход для персонала</span>
        </button>
      </div>
    </footer>
  );
}
