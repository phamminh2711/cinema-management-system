'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Film, Building2, CalendarClock } from 'lucide-react';
import RoleGuard from '@/components/RoleGuard';

const ADMIN_TABS = [
    { href: '/admin', label: 'Thống kê Doanh thu', icon: BarChart3 },
    { href: '/admin/movies', label: 'Quản lý Phim', icon: Film },
    { href: '/admin/cinemas', label: 'Rạp & Phòng chiếu', icon: Building2 },
    { href: '/admin/showtimes', label: 'Lập lịch chiếu', icon: CalendarClock },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();

    return (
        <RoleGuard allowedRoles={['ADMIN']}>
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Thanh menu quản trị */}
                <div className="mb-8 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-[#131A2A] p-2">
                    {ADMIN_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = pathname === tab.href;
                        return (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                                    active
                                        ? 'bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/30'
                                        : 'text-slate-400 hover:bg-[#090D16] hover:text-white'
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                {tab.label}
                            </Link>
                        );
                    })}
                </div>

                {children}
            </div>
        </RoleGuard>
    );
}