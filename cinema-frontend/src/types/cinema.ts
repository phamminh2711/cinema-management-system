export type Role = 'USER' | 'STAFF' | 'ADMIN';
export type RoomType = 'ROOM_2D' | 'ROOM_3D' | 'IMAX';
export type SeatType = 'STANDARD' | 'VIP' | 'COUPLE';
export type SeatStatus = 'AVAILABLE' | 'LOCKED' | 'SOLD';
export type BookingStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED';
export type PaymentProvider = 'VNPAY' | 'MOMO';

export interface User {
    id: number;
    email: string;
    fullName: string;
    phone?: string;
    role: Role;
    createdAt?: string;
}

export interface AuthResponse {
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    user: User;
}

export interface RatingSummary {
    average: number;
    totalReviews: number;
}

export interface Movie {
    id: string;
    title: string;
    slug: string;
    description: string;
    durationMinutes: number;
    releaseDate: string;
    ageRating: string;
    genres: string[];
    director: string;
    cast: string[];
    posterUrl: string;
    trailerUrl?: string;
    status: 'NOW_SHOWING' | 'COMING_SOON' | 'ENDED';
    ratingSummary: RatingSummary;
}

export interface Review {
    id: string;
    movieId: string;
    userId: number;
    userFullName: string;
    rating: number;
    comment: string;
    verifiedPurchase: boolean;
    createdAt: string;
}

export interface PageResponse<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    last: boolean;
}

export interface Cinema {
    id: number;
    name: string;
    city: string;
    address: string;
    isActive: boolean;
}

export interface Showtime {
    id: number;
    movieMongoId: string;
    movieTitle: string;
    cinemaId: number;
    cinemaName: string;
    roomId: number;
    roomName: string;
    roomType: RoomType;
    startTime: string;
    endTime: string;
    basePrice: number;
    status: string;
}

export interface SeatStatusItem {
    seatId: number;
    rowLabel: string;
    seatNumber: number;
    seatCode: string;
    seatType: SeatType;
    price: number;
    status: SeatStatus;
    lockedByUserId: number | null;
}

export interface ShowtimeSeatMap {
    showtimeId: number;
    movieMongoId: string;
    movieTitle: string;
    cinemaName: string;
    roomName: string;
    roomType: RoomType;
    startTime: string;
    basePrice: number;
    totalRows: number;
    totalCols: number;
    seats: SeatStatusItem[];
}

export interface ComboCatalogItem {
    comboCode: 'COMBO_SOLO' | 'COMBO_COUPLE' | 'COMBO_FAMILY';
    name: string;
    description: string;
    price: number;
}

export interface BookingResponse {
    bookingId: number;
    bookingCode: string;
    showtimeId: number;
    movieMongoId: string;
    movieTitle: string;
    posterUrl?: string;
    cinemaName: string;
    roomName: string;
    startTime: string;
    seats: string[];
    combos?: string[];
    totalAmount: number;
    status: BookingStatus;
    isCheckedIn: boolean;
    paymentUrl?: string;
    createdAt: string;
}