'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Film, Mail, Lock, AlertCircle, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { AuthResponse } from '@/types/cinema';

export default function LoginPage() {
    const router = useRouter();
    const setAuth = useAuthStore((state) => state.setAuth);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const { data } = await api.post<AuthResponse>('/auth/login', {
                email: email.trim(),
                password,
            });
            setAuth(data.user, data.accessToken);

            if (data.user.role === 'ADMIN') {
                router.push('/admin');
            } else if (data.user.role === 'STAFF') {
                router.push('/staff/check-in');
            } else {
                router.push('/');
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setError(axiosErr.response?.data?.message || 'Email hoặc mật khẩu không chính xác');
        } finally {
            setLoading(false);
        }
    };

    const fillDemoAccount = (demoEmail: string) => {
        setEmail(demoEmail);
        setPassword('123456');
        setError(null);
    };

    return (
        <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
            <div className="w-full rounded-2xl border border-slate-800 bg-[#131A2A] p-8 shadow-2xl">
                <div className="mb-6 flex flex-col items-center text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E11D48] text-white shadow-lg shadow-[#E11D48]/30">
                        <Film className="h-6 w-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">Đăng nhập TLU Cinema</h1>
                    <p className="mt-1 text-sm text-slate-400">Đặt vé nhanh chóng, giữ ghế theo thời gian thực</p>
                </div>

                {error && (
                    <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
                        <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="user@cinema.vn"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-300">Mật khẩu</label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#E11D48] py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E11D48]/25 transition hover:bg-rose-600 disabled:opacity-60"
                    >
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Đăng nhập
                    </button>
                </form>

                {/* Điền nhanh tài khoản mẫu kiểm thử */}
                <div className="mt-6 border-t border-slate-800 pt-4">
                    <p className="mb-2 text-center text-xs text-slate-500">Tài khoản kiểm thử nhanh (mật khẩu: 123456):</p>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={() => fillDemoAccount('user@cinema.vn')}
                            className="rounded-md border border-slate-700 bg-[#090D16] py-1.5 text-xs text-slate-300 hover:border-[#F59E0B] hover:text-white"
                        >
                            Khách hàng
                        </button>
                        <button
                            type="button"
                            onClick={() => fillDemoAccount('staff@cinema.vn')}
                            className="rounded-md border border-slate-700 bg-[#090D16] py-1.5 text-xs text-slate-300 hover:border-emerald-400 hover:text-white"
                        >
                            Nhân viên
                        </button>
                        <button
                            type="button"
                            onClick={() => fillDemoAccount('admin@cinema.vn')}
                            className="rounded-md border border-slate-700 bg-[#090D16] py-1.5 text-xs text-slate-300 hover:border-[#E11D48] hover:text-white"
                        >
                            Quản trị
                        </button>
                    </div>
                </div>

                <p className="mt-6 text-center text-sm text-slate-400">
                    Chưa có tài khoản?{' '}
                    <Link href="/register" className="font-semibold text-[#F59E0B] hover:underline">
                        Đăng ký ngay
                    </Link>
                </p>
            </div>
        </div>
    );
}