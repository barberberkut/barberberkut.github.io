import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { BarbersSection } from './components/BarbersSection';
import { BookingSheet } from './components/BookingSheet';
import { ContactsSection } from './components/ContactsSection';
import { FloatingBottomDock } from './components/FloatingBottomDock';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LiveBackgroundSlot } from './components/LiveBackgroundSlot';
import { ServiceBuilder } from './components/ServiceBuilder';
import { WorksGallery } from './components/WorksGallery';
import { ThemeProvider } from './context/ThemeContext';
import { SERVICES } from './data/barbershop';

const AdminPage = lazy(() => import('./components/AdminPage'));

function isAdminRoute(pathname: string): boolean {
  return /^\/admin\/?$/i.test(pathname);
}

function BarbershopAppContent() {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminRoute(window.location.pathname) : false
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingBarberId, setBookingBarberId] = useState<string>('any');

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

  const openBooking = useCallback((barberId = 'any') => {
    setBookingBarberId(barberId);
    setBookingOpen(true);
  }, []);

  const handleBookWorkService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev : [...prev, serviceId]
    );
    setBookingBarberId('any');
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

  const handleBookingCompleted = useCallback(() => {
    setSelectedServiceIds([]);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100dvh] text-[#0A0A0A] dark:text-white transition-colors duration-300">
        <LiveBackgroundSlot />

        {routeIsAdmin ? (
          <Suspense
            fallback={
              <div className="flex min-h-[100dvh] items-center justify-center text-xs text-black/60 dark:text-white/60">
                Загрузка…
              </div>
            }
          >
            <AdminPage onNavigateHome={() => navigateTo('/')} />
          </Suspense>
        ) : (
          <>
            <Header />

            <main>
              <HeroSection onScrollToServices={scrollToServices} />

              <ServiceBuilder
                selectedIds={selectedServiceIds}
                onToggleService={toggleService}
                onClearSelection={clearSelection}
              />

              <WorksGallery onBookService={handleBookWorkService} />

              <BarbersSection
                onSelectBarberForBooking={(barberId) => openBooking(barberId)}
              />

              <ContactsSection />
            </main>

            <Footer
              onOpenAdmin={() => navigateTo('/admin')}
              hasBottomSummary={selectedServiceIds.length > 0}
            />

            <FloatingBottomDock
              selectedCount={selectedServiceIds.length}
              totalPrice={totalPrice}
              totalDuration={totalDuration}
              onOpenBooking={() => openBooking('any')}
              hidden={bookingOpen}
            />

            <BookingSheet
              isOpen={bookingOpen}
              onClose={() => setBookingOpen(false)}
              selectedServiceIds={selectedServiceIds}
              onToggleService={toggleService}
              initialBarberId={bookingBarberId}
              onBookingCompleted={handleBookingCompleted}
            />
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
