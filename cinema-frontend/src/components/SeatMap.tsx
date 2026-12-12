'use client';

import React, { useMemo } from 'react';
import { Lock, X } from 'lucide-react';
import { SeatStatusItem } from '@/types/cinema';

interface SeatMapProps {
    seats: SeatStatusItem[];
    selectedSeatIds: number[];
    currentUserId: number | null;
    onSelectSeat: (seat: SeatStatusItem) => void;
}

export default function SeatMap({
                                    seats,
                                    selectedSeatIds,
                                    currentUserId,
                                    onSelectSeat,
                                }: SeatMapProps) {
    const rows = useMemo(() => {
        const map = new Map<string, SeatStatusItem[]>();
        seats.forEach((seat) => {
            const list = map.get(seat.rowLabel) || [];
            list.push(seat);
            map.set(seat.rowLabel, list);
        });
        return Array.from(map.entries());
    }, [seats]);

    const getSeatStyle = (seat: SeatStatusItem) => {
        const isSelected = selectedSeatIds.includes(seat.seatId);
        const isLockedByOther =
            seat.status === 'LOCKED' &&
            seat.lockedByUserId !== null &&
            seat.lockedByUserId !== currentUserId;

        if (seat.status === 'SOLD') {
            return {
                disabled: true,
                className: 'cursor-not-allowed border-slate-800 bg-slate-800/80 text-slate-600',
                label: <X className="h-3.5 w-3.5" />,
            };
        }

        if (isLockedByOther) {
            return {
                disabled: true,
                className: 'cursor-not-allowed border-amber-600/50 bg-amber-500/20 text-amber-300',
                label: <Lock className="h-3 w-3" />,
            };
        }

        if (isSelected) {
            return {
                disabled: false,
                className:
                    'border-[#E11D48] bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/40 scale-105',
                label: seat.seatCode,
            };
        }

        if (seat.seatType === 'COUPLE') {
            return {
                disabled: false,
                className:
                    'border-pink-500/60 bg-pink-500/10 text-pink-300 hover:border-pink-400 hover:bg-pink-500/25',
                label: seat.seatCode,
            };
        }

        if (seat.seatType === 'VIP') {
            return {
                disabled: false,
                className:
                    'border-[#F59E0B]/60 bg-[#F59E0B]/10 text-[#F59E0B] hover:border-[#F59E0B] hover:bg-[#F59E0B]/25',
                label: seat.seatCode,
            };
        }

        return {
            disabled: false,
            className:
                'border-slate-700 bg-[#090D16] text-slate-300 hover:border-slate-400 hover:text-white',
            label: seat.seatCode,
        };
    };

    return (
        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
            {/* Màn hình chiếu */}
            <div className="mb-8 flex flex-col items-center">
                <div className="h-2.5 w-3/4 rounded-t-full bg-gradient-to-r from-transparent via-[#E11D48] to-transparent shadow-[0_8px_24px_rgba(225,29,72,0.5)]" />
                <span className="mt-2 text-xs font-semibold tracking-[0.3em] text-slate-400 uppercase">
          Màn Hình Chiếu
        </span>
            </div>

            {/* Ma trận hàng ghế */}
            <div className="overflow-x-auto pb-4">
                <div className="mx-auto flex min-w-max flex-col gap-2.5">
                    {rows.map(([rowLabel, rowSeats]) => (
                        <div key={rowLabel} className="flex items-center justify-center gap-2">
                            <span className="w-6 text-center text-xs font-bold text-slate-500">{rowLabel}</span>
                            <div className="flex items-center gap-1.5">
                                {rowSeats.map((seat) => {
                                    const style = getSeatStyle(seat);
                                    return (
                                        <button
                                            key={seat.seatId}
                                            type="button"
                                            disabled={style.disabled}
                                            onClick={() => onSelectSeat(seat)}
                                            title={`${seat.seatCode} (${seat.seatType}) - ${Number(seat.price).toLocaleString('vi-VN')} đ`}
                                            className={`flex h-9 w-10 items-center justify-center rounded-lg border text-[11px] font-semibold transition ${style.className}`}
                                        >
                                            {style.label}
                                        </button>
                                    );
                                })}
                            </div>
                            <span className="w-6 text-center text-xs font-bold text-slate-500">{rowLabel}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chú thích 5 trạng thái ghế */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 border-t border-slate-800 pt-5 text-xs text-slate-300">
                <div className="flex items-center gap-1.5">
                    <span className="h-4 w-4 rounded border border-slate-700 bg-[#090D16]" />
                    <span>Ghế Thường</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="h-4 w-4 rounded border border-[#F59E0B]/60 bg-[#F59E0B]/10" />
                    <span>Ghế VIP</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="h-4 w-4 rounded border border-pink-500/60 bg-pink-500/10" />
                    <span>Ghế Couple</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="h-4 w-4 rounded border border-[#E11D48] bg-[#E11D48]" />
                    <span>Đang chọn</span>
                </div>
                <div className="flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded border border-amber-600/50 bg-amber-500/20 text-amber-300">
            <Lock className="h-2.5 w-2.5" />
          </span>
                    <span>Người khác đang giữ</span>
                </div>
                <div className="flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded border border-slate-800 bg-slate-800 text-slate-500">
            <X className="h-3 w-3" />
          </span>
                    <span>Đã bán</span>
                </div>
            </div>
        </div>
    );
}