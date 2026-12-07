import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { BarbersSection } from './components/BarbersSection';
import { ContactsSection } from './components/ContactsSection';
import { FloatingBottomDock } from './components/FloatingBottomDock';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LiveBackgroundSlot } from './components/LiveBackgroundSlot';
import { ServiceBuilder } from './components/ServiceBuilder';
import { VpnToast } from './components/VpnToast';
import { WorksGallery } from './components/WorksGallery';
import { Berkut3DHero } from './components/ui/berkut-3d-hero';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { SERVICES } from './data/barbershop';
import {
  type SavedBookingPass,
  clearLastBookingPass,
  readLastBookingPass,
} from './lib/lastPass';
import type { BookingRecord } from './types';

const AdminPage = lazy(() => import('./components/AdminPage'));
const BookingSheet = lazy(() =>
  import('./components/BookingSheet').then((m) => ({ default: m.BookingSheet }))
);

function isAdminRoute(pathname: string): boolean {
  return /^\/admin\/?$/i.test(pathname);
}

function BarbershopAppContent() {
  const { isDark } = useTheme();
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminRoute(window.location.pathname) : false
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [sheetMounted, setSheetMounted] = useState(false);
  const [savedPass, setSavedPass] = useState<SavedBookingPass | null>(() =>
    typeof window !== 'undefined' ? readLastBookingPass() : null
  );
  const [sheetInitialPass, setSheetInitialPass] = useState<SavedBookingPass | null>(null);

  // Подтягиваем шторку записи (и Supabase) в фоне уже после первого кадра,
  // чтобы тяжёлый чанк не тормозил первую отрисовку сайта.
  useEffect(() => {
    const prefetch = () => {
      void import('./components/BookingSheet');
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(prefetch, 1200);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRouteIsAdmin(isAdminRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setBookingOpen(false);
    setRouteIsAdmin(path === '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const toggleService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedServiceIds([]);
  }, []);

  const openBooking = useCallback(() => {
    setSheetInitialPass(null);
    setSheetMounted(true);
    setBookingOpen(true);
  }, []);

  const openSavedPass = useCallback(() => {
    const latest = readLastBookingPass();
    setSavedPass(latest);
    if (!latest) return;
    setSheetInitialPass(latest);
    setSheetMounted(true);
    setBookingOpen(true);
  }, []);

  const handleBookWorkService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev : [...prev, serviceId]
    );
    setSheetInitialPass(null);
    setSheetMounted(true);
    setBookingOpen(true);
  }, []);

  const scrollToServices = useCallback(() => {
    const el = document.getElementById('services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const { totalPrice, totalDuration } = useMemo(() => {
    const idSet = new Set(selectedServiceIds);
    let price = 0;
    let duration = 0;
    for (const s of SERVICES) {
      if (idSet.has(s.id)) {
        price += s.price;
        duration += s.duration;
      }
    }
    return { totalPrice: price, totalDuration: duration };
  }, [selectedServiceIds]);

  const handleBookingCompleted = useCallback(
    (booking: BookingRecord, storageMode: 'supabase' | 'local') => {
      setSelectedServiceIds([]);
      setSavedPass({ booking, storageMode });
    },
    []
  );

  const handleForgetSavedPass = useCallback(() => {
    clearLastBookingPass();
    setSavedPass(null);
    setSheetInitialPass(null);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100dvh] text-[#18181B] dark:text-[#F4F4F5] transition-colors duration-200">
        <LiveBackgroundSlot />

        {routeIsAdmin ? (
          <Suspense
            fallback={
              <div className="flex min-h-[100dvh] items-center justify-center text-xs text-[#78716C] dark:text-[#A1A1AA]">
                Загрузка…
              </div>
            }
          >
            <AdminPage onNavigateHome={() => navigateTo('/')} />
          </Suspense>
        ) : (
          <>
            <Header />
            <VpnToast suppressed={bookingOpen} />

            <main>
              <Berkut3DHero
                isDark={isDark}
                onScrollToPrice={scrollToServices}
              />

              <ServiceBuilder
                selectedIds={selectedServiceIds}
                onToggleService={toggleService}
                onClearSelection={clearSelection}
              />

              <WorksGallery onBookService={handleBookWorkService} />

              <BarbersSection />

              <ContactsSection />
            </main>

            <Footer
              onOpenAdmin={() => navigateTo('/admin')}
              hasBottomSummary={selectedServiceIds.length > 0 || savedPass !== null}
            />

            <FloatingBottomDock
              selectedCount={selectedServiceIds.length}
              totalPrice={totalPrice}
              totalDuration={totalDuration}
              savedBooking={savedPass?.booking ?? null}
              onOpenSavedPass={openSavedPass}
              onOpenBooking={openBooking}
              hidden={bookingOpen}
            />

            {sheetMounted && (
              <Suspense fallback={null}>
                <BookingSheet
                  isOpen={bookingOpen}
                  onClose={() => {
                    setBookingOpen(false);
                    setSheetInitialPass(null);
                  }}
                  selectedServiceIds={selectedServiceIds}
                  onToggleService={toggleService}
                  onBookingCompleted={handleBookingCompleted}
                  initialSavedPass={sheetInitialPass}
                  onForgetSavedPass={handleForgetSavedPass}
                />
              </Suspense>
            )}
          </>
        )}
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BarbershopAppContent />
    </ThemeProvider>
  );
}
