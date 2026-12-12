import { create } from 'zustand';
import { ComboCatalogItem, SeatStatusItem, ShowtimeSeatMap } from '@/types/cinema';

export const COMBO_LIST: ComboCatalogItem[] = [
    {
        comboCode: 'COMBO_SOLO',
        name: 'Combo Solo',
        description: '1 Bắp rang bơ (60oz) + 1 Nước ngọt (22oz)',
        price: 79000,
    },
    {
        comboCode: 'COMBO_COUPLE',
        name: 'Combo Couple',
        description: '1 Bắp rang bơ lớn (85oz) + 2 Nước ngọt (22oz)',
        price: 119000,
    },
    {
        comboCode: 'COMBO_FAMILY',
        name: 'Combo Family',
        description: '2 Bắp rang bơ lớn (85oz) + 4 Nước ngọt (22oz)',
        price: 199000,
    },
];

interface BookingState {
    showtimeInfo: Omit<ShowtimeSeatMap, 'seats'> | null;
    selectedSeats: SeatStatusItem[];
    selectedCombos: Record<string, number>; // comboCode -> quantity
    expiresAt: string | null; // ISO timestamp hết hạn giữ ghế 10 phút

    initShowtime: (info: Omit<ShowtimeSeatMap, 'seats'>) => void;
    toggleSeat: (seat: SeatStatusItem) => void;
    setLockedSeats: (seats: SeatStatusItem[], expiresAt: string) => void;
    updateComboQuantity: (comboCode: string, delta: number) => void;
    getSeatsTotal: () => number;
    getCombosTotal: () => number;
    getGrandTotal: () => number;
    resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set, get) => ({
    showtimeInfo: null,
    selectedSeats: [],
    selectedCombos: {},
    expiresAt: null,

    initShowtime: (info) =>
        set((state) => {
            if (state.showtimeInfo?.showtimeId === info.showtimeId) {
                return { showtimeInfo: info };
            }
            return {
                showtimeInfo: info,
                selectedSeats: [],
                selectedCombos: {},
                expiresAt: null,
            };
        }),

    toggleSeat: (seat) =>
        set((state) => {
            const exists = state.selectedSeats.some((s) => s.seatId === seat.seatId);
            if (exists) {
                const updated = state.selectedSeats.filter((s) => s.seatId !== seat.seatId);
                return {
                    selectedSeats: updated,
                    expiresAt: updated.length === 0 ? null : state.expiresAt,
                };
            }
            if (state.selectedSeats.length >= 8) {
                return state;
            }
            return {
                selectedSeats: [...state.selectedSeats, seat],
            };
        }),

    setLockedSeats: (seats, expiresAt) =>
        set({
            selectedSeats: seats,
            expiresAt,
        }),

    updateComboQuantity: (comboCode, delta) =>
        set((state) => {
            const current = state.selectedCombos[comboCode] || 0;
            const next = Math.max(0, Math.min(10, current + delta));
            const updated = { ...state.selectedCombos };
            if (next === 0) {
                delete updated[comboCode];
            } else {
                updated[comboCode] = next;
            }
            return { selectedCombos: updated };
        }),

    getSeatsTotal: () =>
        get().selectedSeats.reduce((sum, seat) => sum + Number(seat.price || 0), 0),

    getCombosTotal: () => {
        const combos = get().selectedCombos;
        return COMBO_LIST.reduce((sum, item) => {
            const qty = combos[item.comboCode] || 0;
            return sum + item.price * qty;
        }, 0);
    },

    getGrandTotal: () => get().getSeatsTotal() + get().getCombosTotal(),

    resetBooking: () =>
        set({
            showtimeInfo: null,
            selectedSeats: [],
            selectedCombos: {},
            expiresAt: null,
        }),
}));