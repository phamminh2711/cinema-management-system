'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Film, Ticket, QrCode, LayoutDashboard, LogOut, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import api from '@/services/api';

const emptySubscribe = () => () => {};

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const { user, isAuthenticated, logout } = useAuthStore();
    const mounted = useSyncExternalStore(
        emptySubscribe,
        () => true,
        () => false
    );

    const handleLogout = async () => {
        try {
            await api.post('/auth/logout');
        } catch {
            // Bỏ qua lỗi mạng nếu token đã hết hạn
        } finally {
            logout();
            router.push('/login');
        }
    };

    const navLinkClass = (href: string) =>
        `flex items-center gap-1.5 text-sm font-medium transition-colors ${
            pathname === href ? 'text-[#E11D48]' : 'text-slate-300 hover:text-white'
        }`;

    return (
        <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#090D16]/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link href="/" className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-lg shadow-[#E11D48]/30">
                        <Film className="h-5 w-5" />
                    </div>
                    <span className="text-lg font-bold tracking-wider text-white">
            TLU <span className="text-[#E11D48]">CINEMA</span>
          </span>
                </Link>

                <nav className="hidden items-center gap-6 md:flex">
                    <Link href="/" className={navLinkClass('/')}>
                        Phim Chiếu Rạp
                    </Link>

                    {mounted && isAuthenticated && (
                        <Link href="/my-tickets" className={navLinkClass('/my-tickets')}>
                            <Ticket className="h-4 w-4 text-[#F59E0B]" />
                            Vé của tôi
                        </Link>
                    )}

                    {mounted && (user?.role === 'STAFF' || user?.role === 'ADMIN') && (
                        <Link href="/staff/check-in" className={navLinkClass('/staff/check-in')}>
                            <QrCode className="h-4 w-4 text-emerald-400" />
                            Soát vé QR
                        </Link>
                    )}

                    {mounted && user?.role === 'ADMIN' && (
                        <Link href="/admin" className={navLinkClass('/admin')}>
                            <LayoutDashboard className="h-4 w-4 text-[#F59E0B]" />
                            Quản trị
                        </Link>
                    )}
                </nav>

                <div className="flex items-center gap-3">
                    {mounted && isAuthenticated && user ? (
                        <>
                            <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-[#131A2A] px-3 py-1.5 text-xs sm:flex">
                                <UserIcon className="h-3.5 w-3.5 text-[#F59E0B]" />
                                <span className="font-medium text-slate-200">{user.fullName}</span>
                                <span className="rounded bg-[#E11D48]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#E11D48]">
                  {user.role}
                </span>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A2A] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#E11D48] hover:text-white"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                Đăng xuất
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:text-white"
                            >
                                Đăng nhập
                            </Link>
                            <Link
                                href="/register"
                                className="rounded-lg bg-[#E11D48] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#E11D48]/25 transition hover:bg-rose-600"
                            >
                                Đăng ký
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}