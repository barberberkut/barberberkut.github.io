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
        'px-4 pt-4 sm:px-6 sm:pt-6',
        hasBottomSummary ? 'pb-32 sm:pb-32' : 'pb-24 sm:pb-24',
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-2 border-t border-[#DCD7CC] pt-4 text-xs text-[#78716C] dark:border-[#222226] dark:text-[#76767F] sm:flex-row sm:items-center sm:justify-between">
        <div>
          © {year} {BARBERSHOP_INFO.brandName} · {BARBERSHOP_INFO.addressShort}
        </div>
        <a
          href="/admin"
          onClick={handleAdminClick}
          className="w-fit text-left text-xs text-[#78716C] transition-colors hover:text-[#18181B] dark:text-[#76767F] dark:hover:text-[#F4F4F5]"
        >
          Вход для персонала
        </a>
      </div>
    </footer>
  );
}
