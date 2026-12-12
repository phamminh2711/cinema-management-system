'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { Role } from '@/types/cinema';

interface RoleGuardProps {
    allowedRoles: Role[];
    children: React.ReactNode;
}

export default function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
    const router = useRouter();
    const { user, isAuthenticated } = useAuthStore();
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        if (!isAuthenticated || !user) {
            router.replace('/login');
        }
    }, [hydrated, isAuthenticated, user, router]);

    if (!hydrated || !isAuthenticated || !user) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#E11D48]" />
            </div>
        );
    }

    if (!allowedRoles.includes(user.role)) {
        return (
            <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
                    <ShieldAlert className="h-8 w-8" />
                </div>
                <h2 className="text-xl font-bold text-white">Không Có Quyền Truy Cập</h2>
                <p className="mt-2 text-sm text-slate-400">
                    Tài khoản của bạn ({user.role}) không được cấp quyền sử dụng khu vực này.
                </p>
                <button
                    onClick={() => router.push('/')}
                    className="mt-6 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600"
                >
                    Quay về Trang chủ
                </button>
            </div>
        );
    }

    return <>{children}</>;
}