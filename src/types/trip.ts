export type TripMemberRole = 'owner' | 'editor' | 'viewer';

export interface TripMember {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: TripMemberRole;
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  arrivalDate: string;
  departureDate: string;
  currency: string;
}

export interface Trip {
  id: string;
  title: string;
  description?: string;
  coverImageUrl?: string;
  startDate: string;
  endDate: string;
  homeCurrency: string;
  destinations: Destination[];
  members: TripMember[];
  isPublic: boolean;
  publicShareId?: string;
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// Developer 1: Itinerary, Maps & AI Planner
// ==========================================

export type TimeSlot = 'morning' | 'afternoon' | 'evening';

export type ActivityCategory =
  | 'attraction'
  | 'restaurant'
  | 'hotel'
  | 'transport'
  | 'activity'
  | 'other';

export interface Activity {
  id: string;
  tripId: string;
  dayNumber: number;
  date: string;
  timeSlot: TimeSlot;
  startTime?: string;
  endTime?: string;
  title: string;
  category: ActivityCategory;
  notes?: string;
  location?: {
    name: string;
    address?: string;
    lat: number;
    lng: number;
  };
  estimatedCost?: number;
  orderIndex: number;
}

export interface PackingItem {
  id: string;
  tripId: string;
  category: 'clothing' | 'electronics' | 'documents' | 'toiletries' | 'other';
  name: string;
  quantity: number;
  isPacked: boolean;
  assignedToMemberId?: string;
}

// ==========================================
// Developer 2: Budget, Bookings & Collab
// ==========================================

export type ExpenseCategory =
  | 'accommodation'
  | 'food'
  | 'transport'
  | 'activities'
  | 'shopping'
  | 'other';

export type PaymentMethod = 'cash' | 'card' | 'upi' | 'other';

export type SplitType = 'equal' | 'unequal' | 'percentage';

export interface ExpenseSplit {
  memberId: string;
  amount: number;
  percentage?: number;
  isSettled: boolean;
}

export interface Expense {
  id: string;
  tripId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  convertedAmountHome: number;
  paidByMemberId: string;
  paymentMethod: PaymentMethod;
  date: string;
  isPrivate: boolean;
  splitType: SplitType;
  splits: ExpenseSplit[];
  notes?: string;
}

export interface TripBudget {
  tripId: string;
  totalBudget: number;
  dailyLimit?: number;
  categoryBudgets: Partial<Record<ExpenseCategory, number>>;
}

export type BookingType = 'flight' | 'hotel' | 'car_rental' | 'train' | 'activity' | 'other';

export interface Booking {
  id: string;
  tripId: string;
  type: BookingType;
  title: string;
  provider?: string;
  confirmationNumber?: string;
  startDateTime: string;
  endDateTime?: string;
  location?: string;
  gateOrTerminal?: string;
  notes?: string;
  attachmentUrl?: string;
}

export type DocumentType = 'passport' | 'visa' | 'ticket' | 'insurance' | 'other';

export interface TravelDocument {
  id: string;
  tripId: string;
  type: DocumentType;
  title: string;
  fileUrl: string;
  expiryDate?: string;
  uploadedByMemberId: string;
  uploadedAt: string;
}

export interface JournalEntry {
  id: string;
  tripId: string;
  dayNumber: number;
  date: string;
  title: string;
  content: string;
  mood?: string;
  rating?: number;
  photoUrls: string[];
  authorMemberId: string;
  createdAt: string;
}
