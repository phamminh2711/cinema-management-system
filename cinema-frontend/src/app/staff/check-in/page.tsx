'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
    QrCode,
    Camera,
    CameraOff,
    CheckCircle2,
    XCircle,
    Search,
    Loader2,
    UserCheck,
} from 'lucide-react';
import api from '@/services/api';
import RoleGuard from '@/components/RoleGuard';

interface CheckInResult {
    bookingCode: string;
    customerName: string;
    movieTitle: string;
    cinemaName: string;
    roomName: string;
    startTime: string;
    seats: string[];
    checkedInAt: string;
    message: string;
}

export default function StaffCheckInPage() {
    const [bookingCode, setBookingCode] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<CheckInResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Camera QR scanner state
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraNote, setCameraNote] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    useEffect(() => {
        return () => stopCamera();
    }, []);

    const verifyCode = async (rawCode: string) => {
        const trimmed = rawCode.trim().toUpperCase();
        if (!trimmed) return;

        setLoading(true);
        setResult(null);
        setError(null);

        try {
            const { data } = await api.post<CheckInResult>('/admin/tickets/check-in', {
                bookingCode: trimmed,
            });
            setResult(data);
            setBookingCode('');
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setError(
                axiosErr.response?.data?.message || 'Mã vé không hợp lệ hoặc đã được sử dụng trước đó!'
            );
        } finally {
            setLoading(false);
        }
    };

    const startCameraScanner = async () => {
        setCameraNote(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
            });
            streamRef.current = stream;
            setCameraActive(true);

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }

            if ('BarcodeDetector' in window) {
                // @ts-expect-error BarcodeDetector là API trình duyệt chuẩn Chromium
                const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                const scanLoop = async () => {
                    if (!streamRef.current || !videoRef.current) return;
                    try {
                        const codes = await detector.detect(videoRef.current);
                        if (codes.length > 0 && codes[0].rawValue) {
                            const detectedCode = codes[0].rawValue;
                            stopCamera();
                            setBookingCode(detectedCode);
                            await verifyCode(detectedCode);
                            return;
                        }
                    } catch {
                        // Bỏ qua khung hình chưa bắt nét được QR
                    }
                    requestAnimationFrame(scanLoop);
                };
                requestAnimationFrame(scanLoop);
            } else {
                setCameraNote(
                    'Trình duyệt hiện tại không hỗ trợ tự giải mã QR từ camera. Bạn có thể nhập mã vé trực tiếp ở ô bên cạnh.'
                );
            }
        } catch {
            setCameraNote('Không thể truy cập camera thiết bị. Vui lòng nhập mã đặt vé thủ công.');
            setCameraActive(false);
        }
    };

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await verifyCode(bookingCode);
    };

    return (
        <RoleGuard allowedRoles={['STAFF', 'ADMIN']}>
            <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-8 flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                        <QrCode className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Cổng Soát Vé Điện Tử (Check-in)</h1>
                        <p className="text-sm text-slate-400">
                            Quét mã QR trên điện thoại khách hàng hoặc nhập mã đặt vé (VD: TLU261205...)
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Khu vực quét Camera */}
                    <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="font-bold text-white">Quét QR Bằng Camera</h2>
                            {!cameraActive ? (
                                <button
                                    type="button"
                                    onClick={startCameraScanner}
                                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                                >
                                    <Camera className="h-4 w-4" /> Bật Camera
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={stopCamera}
                                    className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                                >
                                    <CameraOff className="h-4 w-4" /> Tắt Camera
                                </button>
                            )}
                        </div>

                        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#090D16]">
                            {cameraActive ? (
                                <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
                            ) : (
                                <div className="px-6 text-center text-xs text-slate-500">
                                    <QrCode className="mx-auto mb-2 h-12 w-12 text-slate-700" />
                                    Bấm &ldquo;Bật Camera&rdquo; để đưa mã QR của khách vào khung hình
                                </div>
                            )}
                        </div>

                        {cameraNote && <p className="mt-3 text-xs text-amber-400">{cameraNote}</p>}
                    </div>

                    {/* Khu vực nhập mã & Kết quả soát vé */}
                    <div className="space-y-6">
                        <form
                            onSubmit={handleManualSubmit}
                            className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6"
                        >
                            <h2 className="mb-3 font-bold text-white">Nhập Mã Đặt Vé Thủ Công</h2>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    required
                                    value={bookingCode}
                                    onChange={(e) => setBookingCode(e.target.value)}
                                    placeholder="TLU261205123456"
                                    className="flex-1 rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 font-mono text-sm uppercase text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex items-center gap-1.5 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                                >
                                    {loading ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Search className="h-4 w-4" />
                                    )}
                                    Kiểm tra
                                </button>
                            </div>
                        </form>

                        {/* Thẻ kết quả Check-in */}
                        {result && (
                            <div className="rounded-2xl border border-emerald-500/50 bg-emerald-500/10 p-6">
                                <div className="flex items-center gap-2.5 text-emerald-400">
                                    <CheckCircle2 className="h-7 w-7 shrink-0" />
                                    <div>
                                        <h3 className="text-lg font-extrabold">VÉ HỢP LỆ — MỜI VÀO RẠP</h3>
                                        <p className="text-xs text-emerald-300">{result.message}</p>
                                    </div>
                                </div>

                                <div className="mt-4 space-y-2 border-t border-emerald-500/30 pt-4 text-sm text-slate-200">
                                    <p className="flex items-center gap-2">
                                        <UserCheck className="h-4 w-4 text-emerald-400" />
                                        <span>
                      Khách hàng: <strong>{result.customerName}</strong>
                    </span>
                                    </p>
                                    <p>
                                        Phim: <strong className="text-white">{result.movieTitle}</strong>
                                    </p>
                                    <p>
                                        Phòng chiếu: <strong>{result.roomName}</strong> ({result.cinemaName})
                                    </p>
                                    <p>
                                        Ghế ngồi:{' '}
                                        <strong className="text-lg text-[#F59E0B]">
                                            {result.seats?.join(', ')}
                                        </strong>
                                    </p>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="rounded-2xl border border-rose-500/50 bg-rose-500/10 p-6">
                                <div className="flex items-center gap-2.5 text-rose-400">
                                    <XCircle className="h-7 w-7 shrink-0" />
                                    <div>
                                        <h3 className="text-lg font-extrabold">TỪ CHỐI CHECK-IN</h3>
                                        <p className="mt-1 text-sm text-rose-200">{error}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </RoleGuard>
    );
}