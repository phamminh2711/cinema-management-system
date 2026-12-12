'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Grid3X3, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '@/services/api';
import { Cinema, RoomType } from '@/types/cinema';

interface RoomItem {
    id: number;
    cinemaId: number;
    cinemaName: string;
    name: string;
    roomType: RoomType;
    totalRows: number;
    totalCols: number;
    totalSeats: number;
}

export default function AdminCinemasPage() {
    const [cinemas, setCinemas] = useState<Cinema[]>([]);
    const [selectedCinemaId, setSelectedCinemaId] = useState<number | null>(null);
    const [rooms, setRooms] = useState<RoomItem[]>([]);

    // Form thêm cụm rạp
    const [cinemaName, setCinemaName] = useState('');
    const [city, setCity] = useState('Hà Nội');
    const [address, setAddress] = useState('');

    // Form thêm phòng + sinh ma trận ghế
    const [roomName, setRoomName] = useState('');
    const [roomType, setRoomType] = useState<RoomType>('ROOM_2D');
    const [totalRows, setTotalRows] = useState(8);
    const [totalCols, setTotalCols] = useState(10);
    const [vipSurcharge, setVipSurcharge] = useState(20000);
    const [coupleSurcharge, setCoupleSurcharge] = useState(40000);

    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

    const loadCinemas = async () => {
        try {
            const { data } = await api.get<Cinema[]>('/admin/cinemas');
            setCinemas(data || []);
            if (data?.length > 0 && !selectedCinemaId) {
                setSelectedCinemaId(data[0].id);
            }
        } catch {
            setCinemas([]);
        }
    };

    const loadRooms = async (cinemaId: number) => {
        try {
            const { data } = await api.get<RoomItem[]>(`/admin/cinemas/${cinemaId}/rooms`);
            setRooms(data || []);
        } catch {
            setRooms([]);
        }
    };

    useEffect(() => {
        loadCinemas();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (selectedCinemaId) {
            loadRooms(selectedCinemaId);
        }
    }, [selectedCinemaId]);

    const handleCreateCinema = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        try {
            await api.post('/admin/cinemas', {
                name: cinemaName,
                city,
                address,
                isActive: true,
            });
            setCinemaName('');
            setAddress('');
            setFeedback({ type: 'ok', msg: 'Đã thêm cụm rạp mới!' });
            await loadCinemas();
        } catch {
            setFeedback({ type: 'err', msg: 'Không thể thêm cụm rạp' });
        }
    };

    const handleCreateRoom = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCinemaId) return;
        setFeedback(null);

        try {
            const { data } = await api.post<RoomItem>('/admin/rooms', {
                cinemaId: selectedCinemaId,
                name: roomName,
                roomType,
                totalRows: Number(totalRows),
                totalCols: Number(totalCols),
                vipSurcharge: Number(vipSurcharge),
                coupleSurcharge: Number(coupleSurcharge),
            });
            setRoomName('');
            setFeedback({
                type: 'ok',
                msg: `Đã tạo ${data.name} và tự động sinh ma trận ${data.totalSeats} ghế!`,
            });
            await loadRooms(selectedCinemaId);
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setFeedback({
                type: 'err',
                msg: axiosErr.response?.data?.message || 'Lỗi tạo phòng chiếu',
            });
        }
    };

    return (
        <div className="space-y-6">
            {feedback && (
                <div
                    className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${
                        feedback.type === 'ok'
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    }`}
                >
                    {feedback.type === 'ok' ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0" />
                    ) : (
                        <AlertCircle className="h-5 w-5 shrink-0" />
                    )}
                    <span>{feedback.msg}</span>
                </div>
            )}

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Cột trái: Cụm rạp */}
                <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                            <Building2 className="h-5 w-5 text-[#E11D48]" />
                            Danh Sách Cụm Rạp
                        </h2>

                        <div className="mb-6 space-y-2.5">
                            {cinemas.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => setSelectedCinemaId(c.id)}
                                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                                        selectedCinemaId === c.id
                                            ? 'border-[#E11D48] bg-[#E11D48]/10'
                                            : 'border-slate-800 bg-[#090D16] hover:border-slate-600'
                                    }`}
                                >
                                    <p className="font-bold text-white">{c.name}</p>
                                    <p className="text-xs text-slate-400">
                                        {c.address} ({c.city})
                                    </p>
                                </button>
                            ))}
                        </div>

                        <form onSubmit={handleCreateCinema} className="space-y-3 border-t border-slate-800 pt-5 text-sm">
                            <h3 className="font-semibold text-[#F59E0B]">Thêm Cụm Rạp Mới</h3>
                            <input
                                type="text"
                                required
                                value={cinemaName}
                                onChange={(e) => setCinemaName(e.target.value)}
                                placeholder="Tên cụm rạp (VD: TLU Cinema Cầu Giấy)"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            />
                            <input
                                type="text"
                                required
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="Thành phố"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            />
                            <input
                                type="text"
                                required
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="Địa chỉ chi tiết"
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            />
                            <button
                                type="submit"
                                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] py-2.5 font-semibold text-white hover:bg-rose-600"
                            >
                                <Plus className="h-4 w-4" /> Thêm Cụm Rạp
                            </button>
                        </form>
                    </div>
                </div>

                {/* Cột phải: Phòng chiếu & Sinh ma trận ghế */}
                <div className="space-y-6 lg:col-span-7">
                    <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                            <Grid3X3 className="h-5 w-5 text-[#F59E0B]" />
                            Phòng Chiếu & Ma Trận Ghế
                        </h2>

                        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {rooms.map((r) => (
                                <div key={r.id} className="rounded-xl border border-slate-800 bg-[#090D16] p-4">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-white">{r.name}</span>
                                        <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 text-xs font-semibold text-[#F59E0B]">
                      {r.roomType.replace('ROOM_', '')}
                    </span>
                                    </div>
                                    <p className="mt-1.5 text-xs text-slate-400">
                                        Kích thước: {r.totalRows} hàng × {r.totalCols} cột ({r.totalSeats} ghế)
                                    </p>
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handleCreateRoom} className="space-y-3.5 border-t border-slate-800 pt-5 text-sm">
                            <h3 className="font-semibold text-[#F59E0B]">
                                Tạo Phòng Chiếu & Tự Động Sinh Ma Trận Ghế
                            </h3>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs text-slate-400">Tên phòng *</label>
                                    <input
                                        type="text"
                                        required
                                        value={roomName}
                                        onChange={(e) => setRoomName(e.target.value)}
                                        placeholder="VD: Phòng Chiếu 04 IMAX"
                                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs text-slate-400">Định dạng phòng *</label>
                                    <select
                                        value={roomType}
                                        onChange={(e) => setRoomType(e.target.value as RoomType)}
                                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                                    >
                                        <option value="ROOM_2D">2D Tiêu chuẩn</option>
                                        <option value="ROOM_3D">3D Kỹ thuật số</option>
                                        <option value="IMAX">IMAX</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div>
                                    <label className="mb-1 block text-xs text-slate-400">Số hàng (3-26)</label>
                                    <input
                                        type="number"
                                        min={3}
                                        max={26}
                                        required
                                        value={totalRows}
                                        onChange={(e) => setTotalRows(Number(e.target.value))}
                                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs text-slate-400">Số cột (4-30)</label>
                                    <input
                                        type="number"
                                        min={4}
                                        max={30}
                                        required
                                        value={totalCols}
                                        onChange={(e) => setTotalCols(Number(e.target.value))}
                                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs text-slate-400">Phụ thu VIP (đ)</label>
                                    <input
                                        type="number"
                                        step={5000}
                                        value={vipSurcharge}
                                        onChange={(e) => setVipSurcharge(Number(e.target.value))}
                                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs text-slate-400">Phụ thu Couple (đ)</label>
                                    <input
                                        type="number"
                                        step={5000}
                                        value={coupleSurcharge}
                                        onChange={(e) => setCoupleSurcharge(Number(e.target.value))}
                                        className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={!selectedCinemaId}
                                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] py-2.5 font-semibold text-white hover:bg-rose-600 disabled:opacity-50"
                            >
                                <Plus className="h-4 w-4" /> Tạo Phòng & Sinh {totalRows * totalCols} Ghế
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}