'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    Clock,
    Armchair,
    Popcorn,
    CreditCard,
    AlertCircle,
    Plus,
    Minus,
    ArrowLeft,
} from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { COMBO_LIST, useBookingStore } from '@/store/useBookingStore';
import {
    BookingResponse,
    PaymentProvider,
    SeatStatusItem,
    ShowtimeSeatMap,
} from '@/types/cinema';

interface LockSeatsResponse {
    showtimeId: number;
    lockedSeatIds: number[];
    expiresInSeconds: number;
    expiresAt: string;
}

function BookingContent() {
    const params = useParams<{ showtimeId: string }>();
    const router = useRouter();
    const { user, isAuthenticated } = useAuthStore();
    const {
        selectedSeats,
        selectedCombos,
        expiresAt,
        initShowtime,
        setLockedSeats,
        updateComboQuantity,
        getSeatsTotal,
        getCombosTotal,
        getGrandTotal,
        resetBooking,
    } = useBookingStore();

    const [seatMap, setSeatMap] = useState<ShowtimeSeatMap | null>(null);
    const [loading, setLoading] = useState(true);
    const [locking, setLocking] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [provider, setProvider] = useState<PaymentProvider>('VNPAY');
    const [errorMsg, setErrorMsg] = useState('');
    const [now, setNow] = useState<number>(() => Date.now());

    const showtimeId = Number(params?.showtimeId);

    const fetchSeatMap = useCallback(async () => {
        if (!showtimeId) return;
        try {
            const res = await api.get<ShowtimeSeatMap>(`/showtimes/${showtimeId}/seats`);
            setSeatMap(res.data);
            const { seats, ...info } = res.data;
            initShowtime(info);
        } catch (err) {
            console.error('Lỗi tải sơ đồ ghế:', err);
        } finally {
            setLoading(false);
        }
    }, [showtimeId, initShowtime]);

    useEffect(() => {
        fetchSeatMap();
        const poll = setInterval(fetchSeatMap, 5000);
        return () => clearInterval(poll);
    }, [fetchSeatMap]);

    // Bộ đếm ngược thời gian giữ ghế 10:00
    useEffect(() => {
        if (!expiresAt) return;
        const timer = setInterval(() => {
            const current = Date.now();
            setNow(current);
            if (new Date(expiresAt).getTime() <= current) {
                resetBooking();
                setErrorMsg('Đã hết 10 phút giữ ghế. Vui lòng chọn lại ghế!');
                fetchSeatMap();
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [expiresAt, resetBooking, fetchSeatMap]);

    const secondsLeft = expiresAt
        ? Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000))
        : 0;
    const minutesDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secondsDisplay = String(secondsLeft % 60).padStart(2, '0');

    const handleSeatClick = async (seat: SeatStatusItem) => {
        if (!isAuthenticated || !user) {
            router.push(`/login?redirect=/booking/${showtimeId}`);
            return;
        }

        if (seat.status === 'SOLD') return;
        if (seat.status === 'LOCKED' && seat.lockedByUserId !== user.id) return;

        setErrorMsg('');
        const alreadySelected = selectedSeats.some((s) => s.seatId === seat.seatId);
        const nextSeats = alreadySelected
            ? selectedSeats.filter((s) => s.seatId !== seat.seatId)
            : [...selectedSeats, seat];

        if (nextSeats.length > 8) {
            setErrorMsg('Bạn chỉ được chọn tối đa 8 ghế trong một lần đặt.');
            return;
        }

        if (nextSeats.length === 0) {
            resetBooking();
            if (seatMap) {
                const { seats, ...info } = seatMap;
                initShowtime(info);
            }
            return;
        }

        setLocking(true);
        try {
            const res = await api.post<LockSeatsResponse>('/bookings/lock-seats', {
                showtimeId,
                seatIds: nextSeats.map((s) => s.seatId),
            });
            setLockedSeats(nextSeats, res.data.expiresAt);
            await fetchSeatMap();
        } catch (err: unknown) {
            const msg =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Ghế vừa có người khác chọn. Vui lòng thử ghế khác!';
            setErrorMsg(msg);
            await fetchSeatMap();
        } finally {
            setLocking(false);
        }
    };

    const handleCheckout = async () => {
        if (!isAuthenticated) {
            router.push(`/login?redirect=/booking/${showtimeId}`);
            return;
        }
        if (selectedSeats.length === 0) {
            setErrorMsg('Vui lòng chọn ít nhất 1 ghế trước khi thanh toán.');
            return;
        }

        setSubmitting(true);
        setErrorMsg('');
        try {
            const combosPayload = Object.entries(selectedCombos).map(([comboCode, quantity]) => ({
                comboCode,
                quantity,
            }));

            const res = await api.post<BookingResponse>('/bookings', {
                showtimeId,
                seatIds: selectedSeats.map((s) => s.seatId),
                combos: combosPayload,
                provider,
            });

            resetBooking();

            if (res.data.paymentUrl) {
                window.location.href = res.data.paymentUrl;
            } else {
                router.push('/my-tickets');
            }
        } catch (err: unknown) {
            const msg =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Không thể khởi tạo thanh toán. Vui lòng thử lại.';
            setErrorMsg(msg);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading || !seatMap) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-16 text-center text-slate-400">
                Đang tải sơ đồ phòng chiếu...
            </div>
        );
    }

    // Nhóm danh sách ghế theo từng hàng (A, B, C...)
    const rowsMap = seatMap.seats.reduce<Record<string, SeatStatusItem[]>>((acc, seat) => {
        if (!acc[seat.rowLabel]) acc[seat.rowLabel] = [];
        acc[seat.rowLabel].push(seat);
        return acc;
    }, {});

    const getSeatButtonStyle = (seat: SeatStatusItem) => {
        const isMine =
            selectedSeats.some((s) => s.seatId === seat.seatId) ||
            (seat.status === 'LOCKED' && user && seat.lockedByUserId === user.id);

        if (seat.status === 'SOLD') {
            return 'cursor-not-allowed bg-slate-800 text-slate-600 border-slate-800';
        }
        if (seat.status === 'LOCKED' && !isMine) {
            return 'cursor-not-allowed bg-amber-500/20 text-amber-400 border-amber-500/50';
        }
        if (isMine) {
            return 'bg-[#E11D48] text-white border-[#E11D48] shadow-md shadow-[#E11D48]/40';
        }
        if (seat.seatType === 'VIP') {
            return 'bg-[#131A2A] text-[#F59E0B] border-[#F59E0B]/60 hover:bg-[#F59E0B]/20';
        }
        if (seat.seatType === 'COUPLE') {
            return 'bg-pink-950/40 text-pink-300 border-pink-500/50 hover:bg-pink-500/20';
        }
        return 'bg-[#131A2A] text-slate-200 border-slate-700 hover:border-white';
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Thanh tiêu đề & Đồng hồ đếm ngược */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#131A2A] p-5">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="rounded-lg border border-slate-700 bg-[#090D16] p-2 text-slate-300 hover:text-white"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div>
                        <h1 className="text-lg font-bold text-white sm:text-xl">{seatMap.movieTitle}</h1>
                        <p className="text-xs text-slate-400">
                            {seatMap.cinemaName} • {seatMap.roomName} ({seatMap.roomType.replace('ROOM_', '')}) •{' '}
                            {new Date(seatMap.startTime).toLocaleString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                day: '2-digit',
                                month: '2-digit',
                            })}
                        </p>
                    </div>
                </div>

                {expiresAt && secondsLeft > 0 && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#E11D48]/50 bg-[#E11D48]/15 px-4 py-2 text-sm font-bold text-[#E11D48]">
                        <Clock className="h-4 w-4 animate-pulse" />
                        <span>Giữ ghế:</span>
                        <span className="font-mono text-base">
              {minutesDisplay}:{secondsDisplay}
            </span>
                    </div>
                )}
            </div>

            {errorMsg && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {errorMsg}
                </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
                {/* Cột trái: Sơ đồ ghế & Combo bắp nước */}
                <div className="space-y-8 lg:col-span-2">
                    {/* Sơ đồ ghế */}
                    <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                        {/* Màn hình chiếu */}
                        <div className="mx-auto mb-8 max-w-md text-center">
                            <div className="h-2 w-full rounded-full bg-gradient-to-r from-transparent via-[#E11D48] to-transparent shadow-[0_8px_25px_rgba(225,29,72,0.6)]" />
                            <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
                                Màn Hình Chiếu
                            </p>
                        </div>

                        {/* Ma trận ghế */}
                        <div className="overflow-x-auto pb-4">
                            <div className="mx-auto flex min-w-max flex-col items-center gap-2.5">
                                {Object.entries(rowsMap).map(([rowLabel, rowSeats]) => (
                                    <div key={rowLabel} className="flex items-center gap-2">
                    <span className="w-6 text-center text-xs font-bold text-slate-400">
                      {rowLabel}
                    </span>
                                        <div className="flex gap-1.5">
                                            {rowSeats.map((seat) => (
                                                <button
                                                    key={seat.seatId}
                                                    disabled={
                                                        locking ||
                                                        seat.status === 'SOLD' ||
                                                        (seat.status === 'LOCKED' && seat.lockedByUserId !== user?.id)
                                                    }
                                                    onClick={() => handleSeatClick(seat)}
                                                    title={`${seat.seatCode} (${seat.seatType}) - ${Number(seat.price).toLocaleString('vi-VN')}đ`}
                                                    className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-semibold transition ${getSeatButtonStyle(seat)}`}
                                                >
                                                    {seat.seatCode}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Chú thích 5 trạng thái ghế */}
                        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-slate-800 pt-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border border-slate-700 bg-[#131A2A]" />
                Ghế thường
              </span>
                            <span className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border border-[#F59E0B]/60 bg-[#131A2A]" />
                Ghế VIP
              </span>
                            <span className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border border-[#E11D48] bg-[#E11D48]" />
                Đang chọn
              </span>
                            <span className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded border border-amber-500/50 bg-amber-500/20" />
                Người khác đang giữ
              </span>
                            <span className="flex items-center gap-1.5">
                <span className="h-4 w-4 rounded bg-slate-800" />
                Đã bán
              </span>
                        </div>
                    </div>

                    {/* Chọn Combo Bắp Nước */}
                    <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                            <Popcorn className="h-5 w-5 text-[#F59E0B]" />
                            Combo Bắp & Nước
                        </h2>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            {COMBO_LIST.map((combo) => {
                                const qty = selectedCombos[combo.comboCode] || 0;
                                return (
                                    <div
                                        key={combo.comboCode}
                                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#090D16] p-4"
                                    >
                                        <div>
                                            <h3 className="font-bold text-white">{combo.name}</h3>
                                            <p className="mt-1 text-xs text-slate-400">{combo.description}</p>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#F59E0B]">
                        {combo.price.toLocaleString('vi-VN')}đ
                      </span>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => updateComboQuantity(combo.comboCode, -1)}
                                                    className="rounded-md border border-slate-700 p-1 text-slate-300 hover:text-white"
                                                >
                                                    <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="w-5 text-center text-sm font-semibold">{qty}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateComboQuantity(combo.comboCode, 1)}
                                                    className="rounded-md border border-slate-700 p-1 text-slate-300 hover:text-white"
                                                >
                                                    <Plus className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Cột phải: Tóm tắt đơn đặt vé & Cổng thanh toán */}
                <div className="h-fit rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                        <Armchair className="h-5 w-5 text-[#E11D48]" />
                        Chi Tiết Đặt Vé
                    </h2>

                    <div className="mt-4 space-y-3 border-b border-slate-800 pb-4 text-sm">
                        <div className="flex justify-between">
                            <span className="text-slate-400">Ghế đã chọn ({selectedSeats.length}):</span>
                            <span className="font-semibold text-white">
                {selectedSeats.length > 0
                    ? selectedSeats.map((s) => s.seatCode).join(', ')
                    : 'Chưa chọn'}
              </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">Tiền vé:</span>
                            <span className="font-medium text-slate-200">
                {getSeatsTotal().toLocaleString('vi-VN')}đ
              </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400">Combo bắp nước:</span>
                            <span className="font-medium text-slate-200">
                {getCombosTotal().toLocaleString('vi-VN')}đ
              </span>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-base font-bold">
                        <span className="text-white">Tổng thanh toán:</span>
                        <span className="text-xl text-[#F59E0B]">
              {getGrandTotal().toLocaleString('vi-VN')}đ
            </span>
                    </div>

                    {/* Chọn cổng thanh toán */}
                    <div className="mt-6">
                        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                            <CreditCard className="h-4 w-4 text-[#E11D48]" />
                            Phương thức thanh toán
                        </label>
                        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                            {(['VNPAY', 'MOMO'] as PaymentProvider[]).map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => setProvider(item)}
                                    className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                                        provider === item
                                            ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                                            : 'border-slate-700 bg-[#090D16] text-slate-400 hover:text-white'
                                    }`}
                                >
                                    {item === 'VNPAY' ? 'VNPay Sandbox' : 'Ví MoMo'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={submitting || locking || selectedSeats.length === 0}
                        onClick={handleCheckout}
                        className="mt-6 w-full rounded-xl bg-[#E11D48] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#E11D48]/30 transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting ? 'Đang chuyển tới cổng thanh toán...' : 'Tiến Hành Thanh Toán'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function BookingPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-slate-400">Đang tải sơ đồ ghế...</div>}>
            <BookingContent />
        </Suspense>
    );
}