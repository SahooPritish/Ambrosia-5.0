import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Trophy, 
  Settings, 
  Calendar, 
  ClipboardList, 
  BookOpen, 
  Moon, 
  Sun, 
  ChevronRight, 
  ChevronLeft, 
  Plus, 
  Minus, 
  X, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Search,
  LogOut,
  Trash2,
  RefreshCcw,
  IndianRupee
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Booking, 
  Session 
} from './types';
import { 
  getTodayString, 
  formatDateDisplay, 
  formatTime12h, 
  formatPlayerText,
  getSessions, 
  timeToMinutes, 
  minutesToTime, 
  getSessionForTime, 
  AUTO_CANCEL_MINS,
  ADMIN_PIN
} from './utils';

// --- Components ---

const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error' | 'warning', onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-success-bg' : type === 'error' ? 'bg-error-bg' : 'bg-warning-bg';
  const borderColor = type === 'success' ? 'border-success-border' : type === 'error' ? 'border-error-border' : 'border-warning-border';
  const textColor = type === 'success' ? 'text-success-main' : type === 'error' ? 'text-error-main' : 'text-warning-main';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[1000] px-6 py-3 rounded-lg border shadow-lg flex items-center gap-3 ${bgColor} ${borderColor} ${textColor}`}
    >
      {type === 'success' && <CheckCircle2 size={18} />}
      {type === 'error' && <AlertCircle size={18} />}
      {type === 'warning' && <AlertCircle size={18} />}
      <span className="font-medium text-sm">{message}</span>
      <button onClick={onClose} className="p-1 hover:opacity-70 transition-opacity">
        <X size={16} />
      </button>
    </motion.div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'book' | 'mybookings' | 'schedule' | 'admin' | 'rules'>('book');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' | 'warning' }[]>([]);
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [lastBooking, setLastBooking] = useState<Booking | null>(null);

  // --- Auto Cancel Logic ---
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setBookings(prev => {
        let changed = false;
        const next = prev.map(b => {
          if (b.status === 'Pending Payment' && b.createdAt) {
            const elapsed = (now.getTime() - new Date(b.createdAt).getTime()) / 60000;
            if (elapsed >= AUTO_CANCEL_MINS) {
              changed = true;
              addToast(`Booking ${b.bookingId} auto-cancelled.`, 'warning');
              return { 
                ...b, 
                status: 'Cancelled' as const, 
                cancelReason: `Auto-cancelled: payment not received within ${AUTO_CANCEL_MINS} minutes`,
                cancelledAt: now.toISOString()
              };
            }
          }
          return b;
        });
        return changed ? next : prev;
      });
    }, 30000); // Check every 30s
    return () => clearInterval(interval);
  }, []);

  const addToast = useCallback((message: string, type: 'success' | 'error' | 'warning') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  };

  // --- Booking Helpers ---
  const isSlotTaken = (dateStr: string, startMin: number, endMin: number, excludeId?: string) => {
    return bookings.some(b => {
      if (b.bookingId === excludeId) return false;
      if (b.date !== dateStr) return false;
      if (b.status === 'Cancelled') return false;
      const bS = timeToMinutes(b.startTime24);
      const bE = timeToMinutes(b.endTime24);
      return startMin < bE && endMin > bS;
    });
  };

  const checkOneHourGap = (flatNumber: string, dateStr: string, startMin: number, endMin: number, excludeId?: string) => {
    const same = bookings.filter(b => 
      b.flatNumber === flatNumber && 
      b.date === dateStr && 
      b.status !== 'Cancelled' && 
      b.bookingId !== excludeId
    );
    for (const b of same) {
      const bS = timeToMinutes(b.startTime24);
      const bE = timeToMinutes(b.endTime24);
      const gapA = startMin - bE;
      const gapB = bS - endMin;
      if ((gapA >= 0 && gapA < 60) || (gapB >= 0 && gapB < 60)) return false;
    }
    return true;
  };

  const createBooking = (newBooking: Omit<Booking, 'bookingId' | 'status' | 'createdAt' | 'cancelReason' | 'cancelledAt'>) => {
    const booking: Booking = {
      ...newBooking,
      bookingId: `DA-2026-${String(bookings.length + 1).padStart(3, '0')}`,
      status: 'Pending Payment',
      createdAt: new Date().toISOString(),
      cancelReason: '',
      cancelledAt: ''
    };
    setBookings(prev => [...prev, booking]);
    setLastBooking(booking);
    addToast(`Booking ${booking.bookingId} reserved!`, 'success');
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark' : ''}`}>
      {/* Header */}
      <header className="bg-primary h-16 sticky top-0 z-[200] flex items-center justify-between px-4 md:px-6 shadow-xl header-texture">
        <div className="flex items-center gap-3">
          <svg width="30" height="30" viewBox="0 0 30 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-accent">
             <rect x="2" y="5" width="26" height="20" rx="1" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
             <line x1="15" y1="5" x2="15" y2="25" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
             <circle cx="15" cy="15" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <span className="font-display font-bold text-base md:text-lg text-white tracking-tight">
            <span className="hidden sm:inline">Dosti Ambrosia </span>Court Reservation
          </span>
        </div>
        <button 
          onClick={toggleTheme}
          className="p-2 rounded-full hover:bg-white/10 transition-colors text-white"
          aria-label="Toggle dark mode"
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>
      </header>

      {/* Navigation */}
      <nav className="bg-surface sticky top-16 z-[100] border-bottom border-divider shadow-xs overflow-x-auto scrollbar-hide">
        <div className="max-w-content mx-auto flex h-12">
          {[
            { id: 'book', label: 'Book', icon: Plus },
            { id: 'mybookings', label: 'My Bookings', icon: ClipboardList },
            { id: 'schedule', label: 'Schedule', icon: Calendar },
            { id: 'admin', label: 'Admin', icon: Settings },
            { id: 'rules', label: 'Rules', icon: BookOpen }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 min-w-[100px] flex items-center justify-center gap-2 text-sm font-medium transition-all border-b-3 ${
                activeTab === tab.id 
                  ? 'text-primary border-accent dark:text-accent font-semibold' 
                  : 'text-text-muted border-transparent hover:text-primary hover:bg-primary-subtle dark:hover:bg-accent/5'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-content mx-auto p-4 md:p-6 pb-20">
        <AnimatePresence mode="wait">
          {activeTab === 'book' && (
            <BookingPanel 
              key="book"
              onBookingCreated={createBooking}
              isSlotTaken={isSlotTaken}
              checkOneHourGap={checkOneHourGap}
              lastBooking={lastBooking}
              onResetNotice={() => setLastBooking(null)}
            />
          )}
          {activeTab === 'mybookings' && (
            <MyBookingsPanel 
              key="mybookings"
              bookings={bookings}
            />
          )}
          {activeTab === 'schedule' && (
            <SchedulePanel 
              key="schedule"
              bookings={bookings}
            />
          )}
          {activeTab === 'admin' && (
            <AdminPanel 
              key="admin"
              bookings={bookings}
              setBookings={setBookings}
              adminLoggedIn={adminLoggedIn}
              setAdminLoggedIn={setAdminLoggedIn}
              addToast={addToast}
              isSlotTaken={isSlotTaken}
            />
          )}
          {activeTab === 'rules' && <RulesPanel key="rules" />}
        </AnimatePresence>
      </main>

      {/* Toasts */}
      <div className="fixed bottom-0 left-0 right-0 pointer-events-none flex flex-col items-center p-6 gap-2 z-[1000]">
        <AnimatePresence>
          {toasts.map(toast => (
            <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- Tab Panels ---

function BookingPanel({ onBookingCreated, isSlotTaken, checkOneHourGap, lastBooking, onResetNotice }: { 
  onBookingCreated: (b: any) => void;
  isSlotTaken: (d: string, s: number, e: number, excludeId?: string) => boolean;
  checkOneHourGap: (f: string, d: string, s: number, e: number, excludeId?: string) => boolean;
  lastBooking: Booking | null;
  onResetNotice: () => void;
  key?: React.Key;
}) {
  const [flat, setFlat] = useState('');
  const [name, setName] = useState('');
  const [sport, setSport] = useState<'Pickleball' | 'Badminton' | ''>('');
  const [date, setDate] = useState(getTodayString());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [playerCount, setPlayerCount] = useState(2);
  const [hasGuest, setHasGuest] = useState(false);
  const [paddles, setPaddles] = useState(0);
  const [error, setError] = useState('');

  const sessions = useMemo(() => getSessions(date), [date]);

  useEffect(() => {
    setStartTime('');
    setEndTime('');
  }, [date, sessions, sport]);

  const adjustPlayers = (delta: number) => {
    setPlayerCount(prev => Math.max(1, Math.min(8, prev + delta)));
  };

  const duration = useMemo(() => {
    if (!startTime || !endTime) return 0;
    return timeToMinutes(endTime) - timeToMinutes(startTime);
  }, [startTime, endTime]);

  const cost = useMemo(() => {
    if (duration <= 0) return { court: 0, paddle: 0, total: 0 };
    const rate = hasGuest ? 200 : 100;
    const courtFee = (duration / 30) * rate;
    const paddleFee = paddles * 25;
    return { court: courtFee, paddle: paddleFee, total: courtFee + paddleFee };
  }, [duration, hasGuest, paddles]);

  const handleSubmit = () => {
    setError('');
    if (!flat || !name || !sport || !date || !startTime || !endTime) {
      setError('Please fill in all fields.');
      return;
    }

    const sMin = timeToMinutes(startTime);
    const eMin = timeToMinutes(endTime);

    if (isSlotTaken(date, sMin, eMin)) {
      setError('This slot is already taken. Please choose another time.');
      return;
    }

    if (playerCount < 1 || playerCount > 8) {
      setError('Please select between 1 and 8 players.');
      return;
    }

    if (!checkOneHourGap(flat.toUpperCase(), date, sMin, eMin)) {
      setError('Please leave at least 1 hour between your bookings on the same day.');
      return;
    }

    onBookingCreated({
      flatNumber: flat.toUpperCase(),
      residentName: name,
      sport,
      playerCount,
      date,
      startTime24: startTime,
      endTime24: endTime,
      startTimeDisplay: formatTime12h(startTime),
      endTimeDisplay: formatTime12h(endTime),
      duration,
      hasGuest,
      paddles,
      courtFee: cost.court,
      paddleFee: cost.paddle,
      totalAmount: cost.total,
    });

    // Reset form
    setFlat('');
    setName('');
    setSport('');
    setStartTime('');
    setEndTime('');
    setPlayerCount(2);
    setHasGuest(false);
    setPaddles(0);
  };

  if (lastBooking) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
        <div className="bg-warning-bg border-l-4 border-warning-main p-6 rounded-lg">
          <h3 className="font-display font-bold text-lg text-amber-900 dark:text-amber-200 mb-2">⚠ PAYMENT REQUIRED — ACT NOW</h3>
          <p className="text-sm text-amber-800 dark:text-amber-300">
            Your slot is <strong>RESERVED</strong> but <strong>NOT CONFIRMED</strong>.
          </p>
          <p className="text-sm text-amber-800 dark:text-amber-300 mt-2">
            Pay <strong className="text-success-main underline font-bold whitespace-nowrap">₹{lastBooking.totalAmount}</strong> to the Court Manager via <strong>UPI or Cash</strong> IMMEDIATELY.
          </p>
          <p className="text-sm text-amber-800 dark:text-amber-300 mt-2">
            Pay within <strong className="text-error-main">30 MINUTES</strong>. If payment is not received within 30 minutes, the slot may be re-opened for other residents.
          </p>
        </div>

        <div className="bg-surface border border-divider rounded-xl overflow-hidden shadow-sm">
          <div className="bg-primary/5 p-4 border-b border-divider flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Booking Voucher</span>
            <span className="font-mono text-xs text-text-faint">{lastBooking.bookingId}</span>
          </div>
          <div className="p-5 space-y-3">
             <SummaryRow label="Sport" value={lastBooking.sport} />
             <SummaryRow label="Players" value={formatPlayerText(lastBooking.playerCount)} />
             <SummaryRow label="Date" value={formatDateDisplay(lastBooking.date)} />
             <SummaryRow label="Time" value={`${lastBooking.startTimeDisplay} – ${lastBooking.endTimeDisplay}`} />
             <SummaryRow label="Resident" value={`${lastBooking.residentName} (${lastBooking.flatNumber})`} />
             <div className="pt-3 mt-3 border-t border-dashed border-divider flex justify-between items-center">
               <span className="font-bold text-primary dark:text-accent">Total Paid/Due</span>
               <span className="font-display font-black text-2xl text-primary dark:text-accent">₹{lastBooking.totalAmount}</span>
             </div>
          </div>
        </div>

        <button 
          onClick={onResetNotice}
          className="w-full h-12 bg-primary text-white rounded-lg font-semibold hover:bg-primary-hover transition-colors"
        >
          Make Another Booking
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-surface border border-divider rounded-xl shadow-lg overflow-hidden"
    >
      <div className="bg-primary p-6 md:p-8 court-texture text-white">
        <h2 className="font-display font-bold text-xl md:text-2xl">Reserve the Court</h2>
      </div>

      <div className="p-6 md:p-8 space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <Field label="Flat Number">
            <input 
              type="text" 
              className="form-input" 
              placeholder=""
              value={flat}
              onChange={e => setFlat(e.target.value.toUpperCase())}
            />
          </Field>
          <Field label="Resident Name">
            <input 
              type="text" 
              className="form-input" 
              placeholder=""
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Select Sport">
          <div className="grid grid-cols-2 gap-4">
            {['Pickleball', 'Badminton'].map(s => (
              <button
                key={s}
                onClick={() => setSport(s as any)}
                className={`h-20 rounded-xl border-2 flex items-center justify-center font-bold transition-all ${
                  sport === s 
                    ? 'bg-primary-subtle border-primary text-primary dark:border-accent dark:text-accent dark:bg-accent/10' 
                    : 'bg-surface-raised border-divider text-text-muted hover:border-primary hover:text-primary dark:bg-surface-sunken dark:border-divider'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Number of Players">
          <div className="flex items-center gap-4">
            <div className="flex items-center bg-surface-raised dark:bg-surface-sunken border border-divider rounded-lg p-1">
              <button onClick={() => adjustPlayers(-1)} className="w-9 h-9 flex items-center justify-center hover:bg-primary-subtle dark:hover:bg-accent/10 rounded-md transition-colors"><Minus size={16} /></button>
              <span className="w-10 text-center font-display font-bold text-lg">{playerCount}</span>
              <button onClick={() => adjustPlayers(1)} className="w-9 h-9 flex items-center justify-center hover:bg-primary-subtle dark:hover:bg-accent/10 rounded-md transition-colors"><Plus size={16} /></button>
            </div>
            <p className="text-[11px] text-text-faint italic leading-tight">Minimum 1 player · Maximum 8 players</p>
          </div>
        </Field>

        <div className="grid md:grid-cols-3 gap-6">
          <Field label="Date">
            <input 
              type="date" 
              className="form-input"
              value={date}
              min={getTodayString()}
              onChange={e => setDate(e.target.value)}
            />
          </Field>
          <Field label="Start Time">
            <select 
              className="form-input"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
            >
              <option value="">Select start</option>
              {getStartTimeOptions(date, isSlotTaken)}
            </select>
          </Field>
          <Field label="End Time">
            <select 
              className="form-input"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
              disabled={!startTime}
            >
              <option value="">Select end</option>
              {getEndTimeOptions(date, startTime, isSlotTaken)}
            </select>
          </Field>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Field label="Non-Ambrosia Guest?">
            <div className="flex gap-2">
              <button 
                onClick={() => setHasGuest(false)}
                className={`flex-1 h-11 rounded-lg border font-medium ${!hasGuest ? 'bg-primary-subtle border-primary text-primary dark:bg-accent/10 dark:border-accent dark:text-accent' : 'border-divider text-text-muted'}`}
              >
                No
              </button>
              <button 
                onClick={() => setHasGuest(true)}
                className={`flex-1 h-11 rounded-lg border font-medium ${hasGuest ? 'bg-primary-subtle border-primary text-primary dark:bg-accent/10 dark:border-accent dark:text-accent' : 'border-divider text-text-muted'}`}
              >
                Yes
              </button>
            </div>
            <p className="text-[11px] text-text-faint mt-1.5 ml-1 italic">Guest rate applies (₹200/30min)</p>
          </Field>

          {sport === 'Pickleball' && (
            <Field label="Paddles for Rent">
              <div className="flex items-center gap-4">
                <div className="flex items-center bg-surface-raised dark:bg-surface-sunken border border-divider rounded-lg p-1">
                  <button onClick={() => setPaddles(Math.max(0, paddles - 1))} className="w-9 h-9 flex items-center justify-center hover:bg-primary-subtle dark:hover:bg-accent/10 rounded-md transition-colors"><Minus size={16} /></button>
                  <span className="w-10 text-center font-display font-bold text-lg">{paddles}</span>
                  <button onClick={() => setPaddles(Math.min(4, paddles + 1))} className="w-9 h-9 flex items-center justify-center hover:bg-primary-subtle dark:hover:bg-accent/10 rounded-md transition-colors"><Plus size={16} /></button>
                </div>
                <p className="text-[11px] text-text-faint italic leading-tight">₹25 per paddle<br/>Ball included</p>
              </div>
            </Field>
          )}
        </div>

        {duration > 0 && (
          <div className="bg-primary-subtle dark:bg-primary/10 p-5 rounded-xl border border-success-border/30">
            <div className="text-[10px] uppercase tracking-widest font-bold text-success-main mb-3">Cost Breakdown</div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Court Fee ({duration}m)</span>
                <span className="font-medium">₹{cost.court}</span>
              </div>
              {cost.paddle > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Paddle Rental ({paddles})</span>
                  <span className="font-medium">₹{cost.paddle}</span>
                </div>
              )}
              <div className="pt-2 mt-2 border-t border-success-border/50 flex justify-between items-center">
                <span className="font-bold text-primary dark:text-accent">Total Estimated</span>
                <span className="font-display font-bold text-xl text-primary dark:text-accent">₹{cost.total}</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-error-bg text-error-main text-xs font-semibold p-3 rounded-lg border-l-4 border-error-main">
            {error}
          </div>
        )}

        <button 
          onClick={handleSubmit}
          className="w-full h-14 bg-primary text-white rounded-xl font-bold text-lg shadow-md hover:bg-primary-hover active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed dark:bg-accent dark:text-primary dark:hover:bg-accent-dark"
          disabled={!flat || !name || !sport || !date || !startTime || !endTime}
        >
          Reserve Court
        </button>
      </div>
    </motion.div>
  );
}

function MyBookingsPanel({ bookings }: { bookings: Booking[]; key?: React.Key }) {
  const [flatSearch, setFlatSearch] = useState('');
  const [results, setResults] = useState<Booking[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = () => {
    if (!flatSearch) return;
    const filtered = bookings.filter(b => b.flatNumber.includes(flatSearch.toUpperCase()));
    setResults(filtered.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    setHasSearched(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="bg-surface p-6 rounded-xl border border-divider shadow-sm">
        <h3 className="font-display font-bold text-lg mb-4 text-primary dark:text-accent">Track My Bookings</h3>
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-faint" size={18} />
            <input 
              type="text" 
              placeholder="Enter Flat Number" 
              className="form-input pl-10"
              value={flatSearch}
              onChange={e => setFlatSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <button 
            onClick={handleSearch}
            className="bg-primary text-white px-6 rounded-lg font-bold hover:bg-primary-hover dark:bg-accent dark:text-primary"
          >
            Search
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {hasSearched ? (
          results.length > 0 ? (
            results.map(b => <BookingCard key={b.bookingId} booking={b} />)
          ) : (
            <div className="text-center py-12 text-text-faint">
              <ClipboardList size={48} className="mx-auto mb-3 opacity-20" />
              <p>No bookings found for "{flatSearch.toUpperCase()}"</p>
            </div>
          )
        ) : (
          <div className="text-center py-12 text-text-faint">
            <Search size={48} className="mx-auto mb-3 opacity-20" />
            <p>Enter your flat number to see your reservations</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SchedulePanel({ bookings }: { bookings: Booking[]; key?: React.Key }) {
  const [date, setDate] = useState(getTodayString());
  const sessions = useMemo(() => getSessions(date), [date]);

  const getBookingAtTime = (timeMin: number) => {
    return bookings.find(b => {
      if (b.date !== date || b.status === 'Cancelled') return false;
      const bS = timeToMinutes(b.startTime24);
      const bE = timeToMinutes(b.endTime24);
      return timeMin >= bS && timeMin < bE;
    });
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <h2 className="font-display font-bold text-xl text-primary dark:text-accent">Court Schedule</h2>
        <input 
          type="date" 
          className="form-input w-full md:w-auto" 
          value={date} 
          onChange={e => setDate(e.target.value)}
        />
      </div>

      <div className="flex gap-4 mb-4 text-xs font-semibold justify-center md:justify-start">
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-success-main opacity-20 border border-success-main"></div> <span>Available</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-primary/20 border border-primary dark:bg-accent/20 dark:border-accent"></div> <span>Booked</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-warning-main opacity-20 border border-warning-main"></div> <span>Pending</span></div>
      </div>

      <div className="space-y-6">
        {sessions.map(session => (
          <div key={session.label} className="bg-surface border border-divider rounded-xl overflow-hidden shadow-sm">
            <div className="bg-primary p-3 px-5 text-white font-display font-bold text-sm flex justify-between items-center">
              <span>{session.label} Session</span>
              <span className="text-white/60 text-[10px]">{formatTime12h(session.start)} – {formatTime12h(session.end)}</span>
            </div>
            <div className="divide-y divide-divider">
              {(() => {
                const rows = [];
                let cur = timeToMinutes(session.start);
                const end = timeToMinutes(session.end);
                while (cur < end) {
                  const tStr = minutesToTime(cur);
                  const booking = getBookingAtTime(cur);
                  
                  if (booking) {
                    const bS = timeToMinutes(booking.startTime24);
                    if (cur === bS) {
                      rows.push(
                        <div key={tStr} className={`p-3 px-5 flex items-center justify-between gap-4 ${booking.status === 'Pending Payment' ? 'bg-warning-bg/30' : 'bg-primary-subtle/50 dark:bg-accent/5'}`}>
                          <span className="font-mono font-bold text-xs w-16">{formatTime12h(tStr)}</span>
                          <div className="flex-1">
                            <div className="text-sm font-bold text-primary dark:text-accent">Flat {booking.flatNumber} · {booking.sport}</div>
                            <div className="text-[10px] text-text-muted">{booking.residentName} · {booking.duration}m</div>
                          </div>
                          <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${booking.status === 'Pending Payment' ? 'bg-warning-bg text-warning-main border-warning-border' : 'bg-success-bg text-success-main border-success-border'}`}>
                             {booking.status === 'Pending Payment' ? 'UNPAID' : 'CONFIRMED'}
                          </div>
                        </div>
                      );
                    }
                    cur = timeToMinutes(booking.endTime24);
                  } else {
                    rows.push(
                      <div key={tStr} className="p-3 px-5 flex items-center justify-between gap-4 hover:bg-surface-sunken transition-colors group">
                        <span className="font-mono text-xs w-16 text-text-muted">{formatTime12h(tStr)}</span>
                        <span className="text-sm text-success-main font-medium">Available</span>
                        <div className="hidden group-hover:block transition-all text-[10px] font-bold text-text-faint">CLICK BOOK TAB TO RESERVE</div>
                      </div>
                    );
                    cur += 30;
                  }
                }
                return rows;
              })()}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function AdminPanel({ bookings, setBookings, adminLoggedIn, setAdminLoggedIn, addToast, isSlotTaken }: { 
  bookings: Booking[]; 
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  adminLoggedIn: boolean;
  setAdminLoggedIn: (v: boolean) => void;
  addToast: (m: string, t: 'success' | 'error' | 'warning') => void;
  isSlotTaken: (dateStr: string, startMin: number, endMin: number, excludeId?: string) => boolean;
  key?: React.Key;
}) {
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterSport, setFilterSport] = useState('');
  const [filterFlat, setFilterFlat] = useState('');

  const handleLogin = () => {
    if (pin === ADMIN_PIN) {
      setAdminLoggedIn(true);
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
      setPin('');
    }
  };

  const handleStatusChange = (id: string, newStatus: Booking['status']) => {
    setBookings(prev => prev.map(b => b.bookingId === id ? { ...b, status: newStatus } : b));
    addToast(`Booking ${id} ${newStatus.toLowerCase()}.`, newStatus === 'Confirmed' ? 'success' : 'warning');
  };

  const stats = useMemo(() => {
    const today = getTodayString();
    const todayList = bookings.filter(b => b.date === today);
    const pending = bookings.filter(b => b.status === 'Pending Payment');
    const confirmed = bookings.filter(b => b.status === 'Confirmed');
    const revenue = bookings.filter(b => b.status === 'Confirmed' && b.date === today).reduce((s, b) => s + b.totalAmount, 0);

    return {
      today: todayList.length,
      pending: pending.length,
      confirmed: confirmed.length,
      revenue
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      if (filterDate && b.date !== filterDate) return false;
      if (filterSport && b.sport !== filterSport) return false;
      if (filterFlat && !b.flatNumber.includes(filterFlat.toUpperCase())) return false;
      return true;
    }).sort((a,b) => {
      // Group by status
      const order = { 'Pending Payment': 1, 'Confirmed': 2, 'Cancelled': 3 };
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      // Then by date/time
      if (a.date !== b.date) return a.date > b.date ? 1 : -1;
      return timeToMinutes(a.startTime24) - timeToMinutes(b.startTime24);
    });
  }, [bookings, filterDate, filterSport, filterFlat]);

  if (!adminLoggedIn) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-[400px] mx-auto mt-12">
        <div className="bg-surface p-8 rounded-2xl border border-divider shadow-xl text-center">
          <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
            <Settings size={32} />
          </div>
          <h2 className="font-display font-bold text-2xl mb-1">Admin Access</h2>
          <p className="text-text-faint text-sm mb-6">Court Manager · Dosti Ambrosia</p>
          
          <div className="space-y-4">
            <input 
              type="password" 
              maxLength={4} 
              className="w-full h-16 text-center text-3xl font-bold tracking-[0.5em] border-2 border-divider rounded-xl focus:border-primary outline-none transition-all dark:bg-surface-sunken"
              placeholder="••••"
              value={pin}
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              autoFocus
            />
            {pinError && <p className="text-error-main text-xs font-bold">{pinError}</p>}
            <button 
              onClick={handleLogin}
              className="w-full h-14 bg-primary text-white rounded-xl font-bold text-lg hover:bg-primary-hover transition-all"
            >
              Enter Dashboard
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl text-primary dark:text-accent">Manager Dashboard</h2>
          <p className="text-text-muted text-sm italic">Ambrosia Court Operations v1.0</p>
        </div>
        <button 
          onClick={() => setAdminLoggedIn(false)}
          className="flex items-center gap-2 text-error-main font-bold text-sm px-4 py-2 hover:bg-error-bg rounded-lg transition-all"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's Total" value={stats.today} sub="Bookings" icon={Calendar} color="text-primary" />
        <StatCard label="Awaiting Payment" value={stats.pending} sub="Actions needed" icon={Clock} color="text-warning-main" />
        <StatCard label="Confirmed Today" value={stats.confirmed} sub="Finalized" icon={CheckCircle2} color="text-success-main" />
        <StatCard label="Today's Sales" value={`₹${stats.revenue}`} sub="Confirmed only" icon={IndianRupee} color="text-primary dark:text-accent" />
      </div>

      <div className="bg-surface p-5 rounded-xl border border-divider shadow-sm sticky top-[128px] z-50">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <input type="date" className="form-input" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
          <select className="form-input" value={filterSport} onChange={e => setFilterSport(e.target.value)}>
            <option value="">All Sports</option>
            <option value="Pickleball">Pickleball</option>
            <option value="Badminton">Badminton</option>
          </select>
          <input type="text" className="form-input" placeholder="Search Flat..." value={filterFlat} onChange={e => setFilterFlat(e.target.value.toUpperCase())} />
          <button 
            onClick={() => { setFilterDate(''); setFilterSport(''); setFilterFlat(''); }}
            className="flex items-center justify-center gap-1.5 text-xs font-bold text-text-muted hover:text-primary transition-colors"
          >
            <RefreshCcw size={14} /> Reset Filters
          </button>
        </div>
      </div>

      <div className="space-y-8">
        {['Pending Payment', 'Confirmed', 'Cancelled'].map(status => {
          const group = filteredBookings.filter(b => b.status === status);
          
          return (
            <div key={status} className="space-y-4">
              <div className="flex items-center gap-3">
                <h3 className={`font-display font-black text-sm tracking-widest uppercase py-1 border-b-2 ${
                  status === 'Pending Payment' ? 'text-warning-main border-warning-border' :
                  status === 'Confirmed' ? 'text-success-main border-success-border' : 'text-text-faint border-divider'
                }`}>
                  {status} · {group.length}
                </h3>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {group.length > 0 ? (
                  group.map(b => (
                    <div key={b.bookingId} className="bg-surface border border-divider rounded-xl overflow-hidden shadow-sm flex flex-col">
                      <div className="p-4 border-b border-divider bg-surface-raised flex justify-between items-start">
                        <div>
                          <div className="font-display font-bold text-primary dark:text-accent">{b.sport}</div>
                          <div className="text-xs text-text-muted font-semibold">{b.residentName} · {b.flatNumber}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] font-mono font-bold text-text-faint">{b.bookingId}</div>
                          <div className="text-[10px] text-text-faint">Booked: {new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'})}</div>
                        </div>
                      </div>
                      <div className="p-4 flex-1 space-y-1 text-sm">
                        <div className="flex items-center gap-2 text-text-secondary"><Calendar size={14} /> {formatDateDisplay(b.date)}</div>
                        <div className="flex items-center gap-2 text-text-secondary"><Clock size={14} /> {b.startTimeDisplay} – {b.endTimeDisplay} ({b.duration}m · {formatPlayerText(b.playerCount)})</div>
                        <div className="font-bold text-primary dark:text-accent pt-1">Total: ₹{b.totalAmount} {b.hasGuest && '· Guest Rate'}</div>
                        {b.status === 'Pending Payment' && (
                          <div className="text-[10px] text-error-main font-bold mt-2 flex items-center gap-1">
                            <Clock size={10} /> Auto-cancels in: {Math.max(0, Math.floor(AUTO_CANCEL_MINS - (Date.now() - new Date(b.createdAt).getTime())/60000))}m
                          </div>
                        )}
                      </div>
                      <div className="p-4 pt-0 flex gap-2">
                        {status === 'Pending Payment' && (
                          <button 
                            onClick={() => handleStatusChange(b.bookingId, 'Confirmed')}
                            className="flex-1 h-9 bg-success-main text-white rounded-lg text-xs font-bold hover:bg-success-main/90 transition-all font-display"
                          >
                            Mark Paid & Confirm
                          </button>
                        )}
                        {status !== 'Cancelled' && (
                          <button 
                            onClick={() => {
                              const r = prompt('Cancellation reason:');
                              if (r !== null) handleStatusChange(b.bookingId, 'Cancelled');
                            }}
                            className={`${status === 'Pending Payment' ? 'px-3' : 'flex-1'} h-9 bg-error-bg text-error-main border border-error-border rounded-lg text-xs font-bold hover:bg-error-main hover:text-white transition-all font-display`}
                          >
                            Cancel
                          </button>
                        )}
                        {status === 'Cancelled' && (
                          <button 
                            onClick={() => {
                              if (isSlotTaken(b.date, timeToMinutes(b.startTime24), timeToMinutes(b.endTime24))) {
                                addToast('Cannot reinstate: Slot already taken.', 'error');
                              } else {
                                handleStatusChange(b.bookingId, 'Pending Payment');
                              }
                            }}
                            className="flex-1 h-9 bg-primary-subtle text-primary border border-primary rounded-lg text-xs font-bold hover:bg-primary hover:text-white transition-all font-display"
                          >
                            Reinstate
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center py-6 text-text-faint text-xs italic border-2 border-dashed border-divider rounded-xl">No {status.toLowerCase()} bookings found.</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

function RulesPanel() {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-surface border border-divider rounded-2xl p-6 md:p-10 shadow-sm max-w-[800px] mx-auto prose dark:prose-invert"
    >
      <h2 className="font-display font-extrabold text-2xl text-primary dark:text-accent border-b-4 border-accent inline-block mb-8">Court Rules & Regulations</h2>
      
      <div className="space-y-8">
        <RuleSection title="1. Booking Limits">
          <ul className="list-disc pl-5 space-y-2 text-sm text-text-secondary">
            <li>Residents can book a maximum of <strong>2 hours (120 minutes)</strong> per day.</li>
            <li>Booking must be in <strong>30-minute increments</strong>.</li>
            <li>A gap of at least <strong>1 hour</strong> is mandatory between two bookings from the same flat on the same day.</li>
          </ul>
        </RuleSection>

        <RuleSection title="2. Payment & Confirmation">
          <ul className="list-disc pl-5 space-y-2 text-sm text-text-secondary">
            <li>Bookings are <strong>provisional</strong> until payment is confirmed by the Manager.</li>
            <li>Unpaid bookings will be <strong>automatically cancelled after 60 minutes</strong> (though residents are encouraged to pay within 30 minutes to secure the slot).</li>
            <li>Rate: ₹100/30m for members. ₹200/30m if any non-resident guest is playing.</li>
            <li>Payment accepted via <strong>UPI or Cash</strong> only.</li>
          </ul>
        </RuleSection>

        <RuleSection title="3. General Etiquette">
          <ul className="list-disc pl-5 space-y-2 text-sm text-text-secondary">
            <li><strong>Non-marking sports shoes only.</strong> Heels, sandals, street shoes, <strong>and studded/spiked footwear are strictly prohibited</strong> on court.</li>
            <li>Please vacate the court within 2 minutes of your session end time to respect the next booking.</li>
            <li>No food or sugary drinks allowed inside the court perimeter. <strong>Water only.</strong></li>
            <li>Management reserves the right to modify these rules/operating hours at any time.</li>
            <li>The management is not responsible for any injury or loss of personal property.</li>
          </ul>
        </RuleSection>
      </div>

      <div className="mt-8 mb-4">
        <p className="text-xs text-text-muted italic px-2">Residents must ensure that the number of players using the court matches the booking details entered in the app.</p>
      </div>

      <div className="mt-12 p-6 bg-primary-subtle text-primary dark:bg-accent/10 dark:text-accent rounded-xl border border-divider flex items-start gap-4">
        <AlertCircle size={24} className="flex-shrink-0 mt-1" />
        <div>
          <h4 className="font-bold text-sm mb-1 uppercase tracking-wider">Note to Residents</h4>
          <p className="text-xs opacity-80 leading-relaxed">These rules are designed to ensure fair access for all 900+ residents of Dosti Ambrosia. Please cooperate with the court manager for smooth operations.</p>
        </div>
      </div>
    </motion.div>
  );
}

// --- Helper Components & Functions ---

function Field({ label, children }: { label: string, children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[10px] font-black uppercase tracking-[0.1em] text-text-muted ml-0.5">{label}</label>
      {children}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between items-center text-sm py-1 border-b border-divider/50 last:border-0">
      <span className="text-text-muted">{label}</span>
      <span className="font-semibold text-text-secondary uppercase">{value}</span>
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, color }: any) {
  return (
    <div className="bg-surface border border-divider rounded-xl p-4 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-text-faint">{label}</span>
        <Icon size={16} className={color} />
      </div>
      <div className={`text-2xl font-display font-black ${color}`}>{value}</div>
      <div className="text-[10px] text-text-faint font-medium">{sub}</div>
    </div>
  );
}

function BookingCard({ booking }: { booking: Booking; key?: React.Key }) {
  const isPending = booking.status === 'Pending Payment';

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-surface border overflow-hidden rounded-xl shadow-sm ${isPending ? 'border-warning-main/30' : 'border-divider'}`}
    >
      <div className="p-4 border-b border-divider flex justify-between items-start bg-surface-raised">
        <div>
          <div className="font-display font-bold text-primary dark:text-accent tracking-tight">{booking.sport}</div>
          <div className="text-xs text-text-muted">{booking.flatNumber} · {booking.residentName}</div>
        </div>
        <div className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
          booking.status === 'Confirmed' ? 'bg-success-bg text-success-main border-success-border' :
          booking.status === 'Cancelled' ? 'bg-error-bg text-error-main border-error-border' :
          'bg-warning-bg text-warning-main border-warning-border animate-pulse'
        }`}>
          {booking.status.toUpperCase()}
        </div>
      </div>
      <div className="p-4 flex justify-between items-center">
        <div className="space-y-1 text-xs text-text-secondary">
          <div className="flex items-center gap-2"><Calendar size={14} /> {formatDateDisplay(booking.date)}</div>
          <div className="flex items-center gap-2"><Clock size={14} /> {booking.startTimeDisplay} – {booking.endTimeDisplay} ({formatPlayerText(booking.playerCount)})</div>
        </div>
        <div className="text-right">
          <div className="text-lg font-display font-black text-primary dark:text-accent">₹{booking.totalAmount}</div>
          <div className="text-[10px] font-mono text-text-faint">{booking.bookingId}</div>
        </div>
      </div>
      {isPending && (
        <div className="bg-warning-bg p-2 text-center text-[10px] font-bold text-warning-main border-t border-warning-border/30">
          Unpaid — Pay to Court Manager via UPI or Cash within 30 mins to avoid potential reopening of the slot.
        </div>
      )}
    </motion.div>
  );
}

function RuleSection({ title, children }: { title: string, children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="font-display font-bold text-lg text-primary dark:text-accent flex items-center gap-2">
        <div className="w-1.5 h-6 bg-accent rounded-full"></div>
        {title}
      </h3>
      {children}
    </div>
  );
}

function getStartTimeOptions(date: string, isSlotTaken: any) {
  const sessions = getSessions(date);
  const options: React.ReactNode[] = [];

  sessions.forEach(session => {
    let cur = timeToMinutes(session.start);
    const end = timeToMinutes(session.end);

    while (cur <= end - 30) {
      const t = minutesToTime(cur);
      const taken = isSlotTaken(date, cur, cur + 30);
      options.push(
        <option key={t} value={t} disabled={taken}>
          {formatTime12h(t)}{taken ? '  (Taken)' : ''}
        </option>
      );
      cur += 30;
    }
  });

  return options;
}

function getEndTimeOptions(date: string, startTime: string, isSlotTaken: any) {
  if (!startTime) return [];
  const session = getSessionForTime(date, startTime);
  if (!session) return [];

  const startMin = timeToMinutes(startTime);
  const sessEnd = timeToMinutes(session.end);
  const options: React.ReactNode[] = [];

  [30, 60, 90, 120].forEach(dur => {
    const endMin = startMin + dur;
    if (endMin > sessEnd) return;
    const t = minutesToTime(endMin);
    const taken = isSlotTaken(date, startMin, endMin);
    options.push(
      <option key={t} value={t} disabled={taken}>
        {formatTime12h(t)} ({dur} min)
      </option>
    );
  });

  return options;
}
