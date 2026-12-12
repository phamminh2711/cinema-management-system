'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, XCircle, Ticket, Home, Loader2 } from 'lucide-react';

function PaymentResultContent() {
    const searchParams = useSearchParams();

    const vnpCode = searchParams.get('vnp_ResponseCode');
    const momoCode = searchParams.get('resultCode');
    const bookingCode = searchParams.get('vnp_TxnRef') || searchParams.get('orderId') || '---';
    const rawAmount = searchParams.get('vnp_Amount');
    const amount = rawAmount ? Number(rawAmount) / 100 : null;

    const isSuccess = vnpCode === '00' || momoCode === '0';

    return (
        <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-lg items-center px-4 py-12">
            <div className="w-full rounded-2xl border border-slate-800 bg-[#131A2A] p-8 text-center shadow-2xl">
                {isSuccess ? (
                    <>
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                            <CheckCircle2 className="h-10 w-10" />
                        </div>
                        <h1 className="text-2xl font-extrabold text-white">Thanh Toán Thành Công!</h1>
                        <p className="mt-2 text-sm text-slate-400">
                            Vé điện tử của bạn đã được phát hành. Vui lòng xuất trình mã QR tại quầy soát vé trước giờ chiếu.
                        </p>
                    </>
                ) : (
                    <>
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                            <XCircle className="h-10 w-10" />
                        </div>
                        <h1 className="text-2xl font-extrabold text-white">Giao Dịch Chưa Hoàn Tất</h1>
                        <p className="mt-2 text-sm text-slate-400">
                            Thanh toán bị hủy hoặc gặp gián đoạn. Ghế sẽ tự động được giải phóng sau khi hết thời gian giữ.
                        </p>
                    </>
                )}

                <div className="my-6 space-y-2.5 rounded-xl border border-slate-800 bg-[#090D16] p-4 text-left text-sm">
                    <div className="flex justify-between">
                        <span className="text-slate-400">Mã đơn đặt vé:</span>
                        <span className="font-mono font-bold text-[#F59E0B]">{bookingCode}</span>
                    </div>
                    {amount !== null && (
                        <div className="flex justify-between">
                            <span className="text-slate-400">Số tiền giao dịch:</span>
                            <span className="font-semibold text-white">{amount.toLocaleString('vi-VN')} đ</span>
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <Link
                        href="/my-tickets"
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E11D48] py-3 text-sm font-semibold text-white hover:bg-rose-600"
                    >
                        <Ticket className="h-4 w-4" />
                        Xem Vé QR Của Tôi
                    </Link>
                    <Link
                        href="/"
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#090D16] py-3 text-sm font-semibold text-slate-300 hover:text-white"
                    >
                        <Home className="h-4 w-4" />
                        Về Trang Chủ
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default function PaymentResultPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[60vh] items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[#E11D48]" />
                </div>
            }
        >
            <PaymentResultContent />
        </Suspense>
    );
}