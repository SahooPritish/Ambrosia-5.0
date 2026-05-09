export interface Booking {
  bookingId: string;
  flatNumber: string;
  residentName: string;
  sport: 'Pickleball' | 'Badminton';
  date: string; // YYYY-MM-DD
  startTime24: string; // HH:MM
  endTime24: string; // HH:MM
  startTimeDisplay: string;
  endTimeDisplay: string;
  duration: number; // minutes
  playerCount: number;
  hasGuest: boolean;
  paddles: number;
  courtFee: number;
  paddleFee: number;
  totalAmount: number;
  status: 'Pending Payment' | 'Confirmed' | 'Cancelled';
  createdAt: string; // ISO
  cancelReason: string;
  cancelledAt: string;
}

export interface Session {
  start: string;
  end: string;
  label: string;
}

export interface SessionsConfig {
  weekday: Session[];
  weekend: Session[];
}
