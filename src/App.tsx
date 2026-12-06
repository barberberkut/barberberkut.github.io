import { useCallback, useMemo, useState } from 'react';
import { AdminSheet } from './components/AdminSheet';
import { BarbersSection } from './components/BarbersSection';
import { BookingSheet } from './components/BookingSheet';
import { ContactsSection } from './components/ContactsSection';
import { FloatingBottomDock } from './components/FloatingBottomDock';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LiveBackgroundSlot } from './components/LiveBackgroundSlot';
import { ServiceBuilder } from './components/ServiceBuilder';
import { ThemeProvider } from './context/ThemeContext';
import { SERVICES } from './data/barbershop';

function BarbershopAppContent() {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingBarberId, setBookingBarberId] = useState<string>('any');
  const [adminOpen, setAdminOpen] = useState(false);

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
    // После успешной записи очищаем конструктор, чтобы при следующем визите было чисто
    setSelectedServiceIds([]);
  }, []);

  return (
    <div className="relative min-h-[100dvh] text-[#18181B] dark:text-[#FAFAFA] transition-colors duration-500">
      {/* Зарезервированный слой fixed inset-0 -z-10 под ваш будущий живой фон */}
      <LiveBackgroundSlot />

      <Header
        onOpenBooking={() => openBooking('any')}
        selectedCount={selectedServiceIds.length}
      />

      <main>
        <HeroSection
          onOpenBooking={() => openBooking('any')}
          onScrollToServices={scrollToServices}
        />

        <ServiceBuilder
          selectedIds={selectedServiceIds}
          onToggleService={toggleService}
          onClearSelection={clearSelection}
        />

        <BarbersSection
          onSelectBarberForBooking={(barberId) => openBooking(barberId)}
        />

        <ContactsSection />
      </main>

      <Footer
        onOpenAdmin={() => setAdminOpen(true)}
        hasBottomSummary={selectedServiceIds.length > 0}
      />

      <FloatingBottomDock
        selectedCount={selectedServiceIds.length}
        totalPrice={totalPrice}
        totalDuration={totalDuration}
        onOpenBooking={() => openBooking('any')}
        hidden={bookingOpen || adminOpen}
      />

      <BookingSheet
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        selectedServiceIds={selectedServiceIds}
        onToggleService={toggleService}
        initialBarberId={bookingBarberId}
        onBookingCompleted={handleBookingCompleted}
      />

      <AdminSheet isOpen={adminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BarbershopAppContent />
    </ThemeProvider>
  );
}
