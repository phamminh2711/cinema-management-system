import React from 'react';
import { Film } from 'lucide-react';

export default function Footer() {
    return (
        <footer className="mt-16 border-t border-slate-800/80 bg-[#090D16] text-slate-400">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
                <div className="flex items-center gap-2">
                    <Film className="h-5 w-5 text-[#E11D48]" />
                    <span className="font-semibold text-white">TLU CINEMA</span>
                    <span className="text-xs text-slate-500">— Hệ thống Quản lý & Đặt vé Rạp chiếu phim</span>
                </div>
                <p className="text-xs text-slate-500">
                    © 2026 Khoa Công nghệ Thông tin - Trường Đại học Thăng Long.
                </p>
            </div>
        </footer>
    );
}