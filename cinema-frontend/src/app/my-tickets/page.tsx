'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Ticket, Calendar, MapPin, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { BookingResponse } from '@/types/cinema';

export default function MyTicketsPage() {
    const router = useRouter();
    const { isAuthenticated } = useAuthStore();
    const [tickets, setTickets] = useState<BookingResponse[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isAuthenticated) {
            router.push('/login');
            return;
        }

        const fetchTickets = async () => {
            try {
                const { data } = await api.get<BookingResponse[]>('/bookings/my-tickets');
                setTickets(data || []);
            } catch {
                setTickets([]);
            } finally {
                setLoading(false);
            }
        };

        fetchTickets();
    }, [isAuthenticated, router]);

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#E11D48]" />
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D48]/15 text-[#E11D48]">
                    <Ticket className="h-5 w-5" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">Vé Điện Tử Của Tôi</h1>
                    <p className="text-sm text-slate-400">Xuất trình mã QR bên dưới cho nhân viên tại cửa phòng chiếu</p>
                </div>
            </div>

            {tickets.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-[#131A2A] py-16 text-center">
                    <p className="text-base font-medium text-slate-300">Bạn chưa có giao dịch đặt vé nào</p>
                </div>
            ) : (
                <div className="space-y-5">
                    {tickets.map((item) => {
                        const isPaid = item.status === 'PAID';
                        return (
                            <div
                                key={item.bookingId}
                                className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-800 bg-[#131A2A] p-6 md:flex-row md:items-center"
                            >
                                <div className="space-y-2.5">
                                    <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#F59E0B]">
                      #{item.bookingCode}
                    </span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                isPaid
                                                    ? 'bg-emerald-500/15 text-emerald-400'
                                                    : 'bg-amber-500/15 text-amber-300'
                                            }`}
                                        >
                      {isPaid ? 'Đã thanh toán' : item.status}
                    </span>
                                        {item.isCheckedIn && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đã soát vé vào rạp
                      </span>
                                        )}
                                    </div>

                                    <h2 className="text-xl font-bold text-white">{item.movieTitle}</h2>

                                    <div className="space-y-1 text-sm text-slate-300">
                                        <p className="flex items-center gap-2">
                                            <MapPin className="h-4 w-4 text-[#E11D48]" />
                                            <span>
                        {item.cinemaName} — <strong>{item.roomName}</strong>
                      </span>
                                        </p>
                                        <p className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4 text-[#F59E0B]" />
                                            <span>
                        {new Date(item.startTime).toLocaleString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                        })}
                      </span>
                                        </p>
                                        <p className="flex items-center gap-2">
                                            <Clock className="h-4 w-4 text-slate-400" />
                                            <span>
                        Ghế: <strong className="text-white">{item.seats?.join(', ') || '---'}</strong> • Tổng tiền:{' '}
                                                <strong className="text-[#F59E0B]">
                          {Number(item.totalAmount).toLocaleString('vi-VN')} đ
                        </strong>
                      </span>
                                        </p>
                                    </div>
                                </div>

                                {/* Khung mã QR Check-in */}
                                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-700 bg-white p-3.5">
                                    <QRCodeSVG
                                        value={item.bookingCode}
                                        size={112}
                                        bgColor="#FFFFFF"
                                        fgColor="#090D16"
                                        level="M"
                                    />
                                    <span className="mt-1.5 font-mono text-[11px] font-bold text-slate-900">
                    {item.bookingCode}
                  </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}