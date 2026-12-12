'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Film, User, Mail, Phone, Lock, AlertCircle, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { AuthResponse } from '@/types/cinema';

export default function RegisterPage() {
    const router = useRouter();
    const setAuth = useAuthStore((state) => state.setAuth);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const { data } = await api.post<Partial<AuthResponse>>('/auth/register', {
                fullName: fullName.trim(),
                email: email.trim(),
                phone: phone.trim(),
                password,
            });

            if (data.accessToken && data.user) {
                setAuth(data.user, data.accessToken);
                router.push('/');
            } else {
                router.push('/login');
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setError(axiosErr.response?.data?.message || 'Đăng ký thất bại, vui lòng kiểm tra lại thông tin');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md items-center px-4 py-12">
            <div className="w-full rounded-2xl border border-slate-800 bg-[#131A2A] p-8 shadow-2xl">
                <div className="mb-6 flex flex-col items-center text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E11D48] text-white shadow-lg shadow-[#E11D48]/30">
                        <Film className="h-6 w-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">Tạo tài khoản thành viên</h1>
                    <p className="mt-1 text-sm text-slate-400">Nhận ưu đãi tích điểm và quản lý vé QR điện tử</p>
                </div>

                {error && (
                    <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
                        <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-300">Họ và tên</label>
                        <div className="relative">
                            <User className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                            <input
                                type="text"
                                required
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="Nguyễn Văn A"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="email@example.com"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-300">Số điện thoại</label>
                        <div className="relative">
                            <Phone className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                            <input
                                type="tel"
                                required
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="0912345678"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-medium text-slate-300">Mật khẩu (tối thiểu 6 ký tự)</label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                            <input
                                type="password"
                                required
                                minLength={6}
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
                        Đăng ký tài khoản
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-400">
                    Đã có tài khoản?{' '}
                    <Link href="/login" className="font-semibold text-[#F59E0B] hover:underline">
                        Đăng nhập
                    </Link>
                </p>
            </div>
        </div>
    );
}