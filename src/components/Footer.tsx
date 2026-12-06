import { BARBERSHOP_INFO } from '../data/barbershop';

interface FooterProps {
  onOpenAdmin: () => void;
  hasBottomSummary: boolean;
}

export function Footer({ onOpenAdmin, hasBottomSummary }: FooterProps) {
  const year = new Date().getFullYear();

  const handleAdminClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Разрешаем открытие в новой вкладке по Ctrl/Cmd/Shift/Alt/средней кнопке
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onOpenAdmin();
  };

  return (
    <footer
      className={[
        'px-4 pt-6 sm:px-6',
        hasBottomSummary ? 'pb-40 sm:pb-32' : 'pb-28 sm:pb-28',
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-2.5 border-t border-black/15 pt-5 text-xs text-black/55 dark:border-white/15 dark:text-white/55 sm:flex-row sm:items-center sm:justify-between">
        <div>
          © {year} {BARBERSHOP_INFO.brandName} · {BARBERSHOP_INFO.addressShort}
        </div>
        <a
          href="/admin"
          onClick={handleAdminClick}
          className="w-fit text-left text-xs text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white transition-colors"
        >
          Вход для персонала
        </a>
      </div>
    </footer>
  );
}
