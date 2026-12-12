import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
    title: 'TLU Cinema - Đặt vé xem phim trực tuyến',
    description: 'Hệ thống quản lý rạp chiếu phim và đặt vé trực tuyến theo thời gian thực',
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="vi" suppressHydrationWarning>
        <body
            suppressHydrationWarning
            className="flex min-h-screen flex-col bg-[#090D16] text-slate-100 antialiased"
        >
        <Suspense fallback={<div className="h-16 border-b border-slate-800/80 bg-[#090D16]" />}>
            <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Footer />
        </body>
        </html>
    );
}