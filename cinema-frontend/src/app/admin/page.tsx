'use client';

import React, { useEffect, useState } from 'react';
import {
    DollarSign,
    Ticket,
    ShoppingBag,
    Percent,
    Filter,
    Loader2,
    TrendingUp,
} from 'lucide-react';
import api from '@/services/api';

interface DailyRevenueItem {
    date: string;
    revenue: number;
    bookingsCount: number;
}

interface MovieRevenueItem {
    movieId: string;
    movieTitle: string;
    revenue: number;
    ticketsSold: number;
}

interface RevenueAnalytics {
    fromDate: string;
    toDate: string;
    totalRevenue: number;
    totalPaidBookings: number;
    totalTicketsSold: number;
    averageOccupancyRate: number;
    dailyRevenue: DailyRevenueItem[];
    movieRevenue: MovieRevenueItem[];
}

export default function AdminDashboardPage() {
    const [fromDate, setFromDate] = useState<string>('');
    const [toDate, setToDate] = useState<string>('');
    const [data, setData] = useState<RevenueAnalytics | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const params: Record<string, string> = {};
            if (fromDate) params.fromDate = fromDate;
            if (toDate) params.toDate = toDate;

            const res = await api.get<RevenueAnalytics>('/admin/analytics/revenue', { params });
            setData(res.data);
        } catch {
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAnalytics();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const maxDailyRevenue =
        data?.dailyRevenue && data.dailyRevenue.length > 0
            ? Math.max(...data.dailyRevenue.map((d) => Number(d.revenue)), 1)
            : 1;

    return (
        <div className="space-y-8">
            {/* Tiêu đề & Bộ lọc ngày */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#131A2A] p-6 md:flex-row md:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-white">Tổng Quan Vận Hành Rạp</h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Báo cáo doanh thu thực thu, sản lượng vé bán và hiệu suất lấp đầy phòng chiếu
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-xs text-white focus:border-[#E11D48] focus:outline-none"
                    />
                    <span className="text-xs text-slate-500">đến</span>
                    <input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-xs text-white focus:border-[#E11D48] focus:outline-none"
                    />
                    <button
                        onClick={fetchAnalytics}
                        className="flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                        <Filter className="h-3.5 w-3.5" />
                        Lọc dữ liệu
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="flex min-h-[40vh] items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[#E11D48]" />
                </div>
            ) : !data ? (
                <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-12 text-center text-slate-400">
                    Không tải được dữ liệu thống kê.
                </div>
            ) : (
                <>
                    {/* 4 Thẻ KPI */}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-400">Tổng Doanh Thu</span>
                                <div className="rounded-lg bg-[#F59E0B]/15 p-2 text-[#F59E0B]">
                                    <DollarSign className="h-5 w-5" />
                                </div>
                            </div>
                            <p className="mt-3 text-2xl font-extrabold text-[#F59E0B]">
                                {Number(data.totalRevenue).toLocaleString('vi-VN')} đ
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">
                                Kỳ: {data.fromDate} → {data.toDate}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-400">Đơn Đã Thanh Toán</span>
                                <div className="rounded-lg bg-[#E11D48]/15 p-2 text-[#E11D48]">
                                    <ShoppingBag className="h-5 w-5" />
                                </div>
                            </div>
                            <p className="mt-3 text-2xl font-extrabold text-white">{data.totalPaidBookings}</p>
                            <p className="mt-1 text-[11px] text-slate-500">Giao dịch thành công (PAID)</p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-400">Tổng Số Vé Bán Ra</span>
                                <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
                                    <Ticket className="h-5 w-5" />
                                </div>
                            </div>
                            <p className="mt-3 text-2xl font-extrabold text-white">{data.totalTicketsSold}</p>
                            <p className="mt-1 text-[11px] text-slate-500">Ghế đã phát hành vé QR</p>
                        </div>

                        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-slate-400">Tỷ Lệ Lấp Đầy Ghế</span>
                                <div className="rounded-lg bg-sky-500/15 p-2 text-sky-400">
                                    <Percent className="h-5 w-5" />
                                </div>
                            </div>
                            <p className="mt-3 text-2xl font-extrabold text-sky-400">
                                {data.averageOccupancyRate.toFixed(2)}%
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">Trung bình toàn bộ suất chiếu</p>
                        </div>
                    </div>

                    {/* Biểu đồ cột doanh thu theo ngày & Bảng doanh thu theo phim */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        {/* Biểu đồ cột CSS trực quan */}
                        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6 lg:col-span-7">
                            <h2 className="mb-6 flex items-center gap-2 text-base font-bold text-white">
                                <TrendingUp className="h-5 w-5 text-[#F59E0B]" />
                                Biểu Đồ Doanh Thu Theo Ngày
                            </h2>

                            {data.dailyRevenue.length === 0 ? (
                                <div className="flex h-56 items-center justify-center rounded-xl border border-slate-800 bg-[#090D16] text-sm text-slate-500">
                                    Chưa phát sinh doanh thu trong khoảng thời gian này.
                                </div>
                            ) : (
                                <div className="flex h-64 items-end gap-3 overflow-x-auto rounded-xl border border-slate-800 bg-[#090D16] p-5">
                                    {data.dailyRevenue.map((item) => {
                                        const heightPct = Math.max(
                                            Math.round((Number(item.revenue) / maxDailyRevenue) * 100),
                                            8
                                        );
                                        return (
                                            <div
                                                key={item.date}
                                                className="group flex min-w-[56px] flex-1 flex-col items-center justify-end gap-2"
                                            >
                        <span className="text-[10px] font-semibold text-[#F59E0B] opacity-80 group-hover:opacity-100">
                          {(Number(item.revenue) / 1000).toFixed(0)}k
                        </span>
                                                <div
                                                    style={{ height: `${heightPct}%` }}
                                                    title={`${item.date}: ${Number(item.revenue).toLocaleString('vi-VN')} đ (${item.bookingsCount} đơn)`}
                                                    className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-[#E11D48] to-[#F59E0B] transition-all duration-300 group-hover:brightness-110"
                                                />
                                                <span className="text-[10px] text-slate-400">
                          {item.date.slice(5)}
                        </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Bảng xếp hạng doanh thu theo phim */}
                        <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6 lg:col-span-5">
                            <h2 className="mb-4 text-base font-bold text-white">Doanh Thu Theo Phim</h2>

                            {data.movieRevenue.length === 0 ? (
                                <div className="flex h-56 items-center justify-center rounded-xl border border-slate-800 bg-[#090D16] text-sm text-slate-500">
                                    Chưa có dữ liệu doanh thu phim.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                        <tr className="border-b border-slate-800 text-xs text-slate-400">
                                            <th className="pb-3 font-medium">Tên phim</th>
                                            <th className="pb-3 text-right font-medium">Số vé</th>
                                            <th className="pb-3 text-right font-medium">Doanh thu</th>
                                        </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/70">
                                        {data.movieRevenue.map((m) => (
                                            <tr key={m.movieId}>
                                                <td className="py-3 pr-2 font-medium text-white">{m.movieTitle}</td>
                                                <td className="py-3 text-right text-slate-300">{m.ticketsSold}</td>
                                                <td className="py-3 text-right font-semibold text-[#F59E0B]">
                                                    {Number(m.revenue).toLocaleString('vi-VN')} đ
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}