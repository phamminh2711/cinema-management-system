'use client';

import React, { useEffect, useState } from 'react';
import { CalendarClock, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '@/services/api';
import { Cinema, Movie, PageResponse, Showtime } from '@/types/cinema';

interface RoomItem {
    id: number;
    name: string;
    roomType: string;
}

export default function AdminShowtimesPage() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [cinemas, setCinemas] = useState<Cinema[]>([]);
    const [rooms, setRooms] = useState<RoomItem[]>([]);
    const [showtimes, setShowtimes] = useState<Showtime[]>([]);

    const [selectedMovieId, setSelectedMovieId] = useState('');
    const [selectedCinemaId, setSelectedCinemaId] = useState<number>(0);
    const [selectedRoomId, setSelectedRoomId] = useState<number>(0);
    const [startTime, setStartTime] = useState('');
    const [basePrice, setBasePrice] = useState(90000);

    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

    const loadAll = async () => {
        try {
            const [movieRes, cinemaRes, showtimeRes] = await Promise.all([
                api.get<PageResponse<Movie>>('/movies', { params: { page: 0, size: 50 } }),
                api.get<Cinema[]>('/admin/cinemas'),
                api.get<Showtime[]>('/showtimes'),
            ]);

            const movieList = movieRes.data.content || [];
            const cinemaList = cinemaRes.data || [];
            setMovies(movieList);
            setCinemas(cinemaList);
            setShowtimes(showtimeRes.data || []);

            if (movieList.length > 0 && !selectedMovieId) {
                setSelectedMovieId(movieList[0].id);
            }
            if (cinemaList.length > 0 && !selectedCinemaId) {
                setSelectedCinemaId(cinemaList[0].id);
            }
        } catch {
            // Bỏ qua lỗi nạp dữ liệu ban đầu
        }
    };

    useEffect(() => {
        loadAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!selectedCinemaId) return;
        api
            .get<RoomItem[]>(`/admin/cinemas/${selectedCinemaId}/rooms`)
            .then((res) => {
                setRooms(res.data || []);
                if (res.data?.length > 0) {
                    setSelectedRoomId(res.data[0].id);
                }
            })
            .catch(() => setRooms([]));
    }, [selectedCinemaId]);

    const handleCreateShowtime = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);

        try {
            const formattedStart = startTime.length === 16 ? `${startTime}:00` : startTime;
            const { data } = await api.post<Showtime>('/admin/showtimes', {
                movieMongoId: selectedMovieId,
                roomId: Number(selectedRoomId),
                startTime: formattedStart,
                basePrice: Number(basePrice),
            });

            setFeedback({
                type: 'ok',
                msg: `Đã xếp lịch chiếu thành công! Giờ kết thúc (gồm 15p dọn phòng): ${new Date(
                    data.endTime
                ).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`,
            });
            await loadAll();
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setFeedback({
                type: 'err',
                msg:
                    axiosErr.response?.data?.message ||
                    'Khung giờ bị trùng với suất chiếu khác trong cùng phòng!',
            });
        }
    };

    const handleCancelShowtime = async (id: number) => {
        if (!window.confirm('Xác nhận hủy suất chiếu này?')) return;
        try {
            await api.delete(`/admin/showtimes/${id}`);
            setFeedback({ type: 'ok', msg: 'Đã hủy suất chiếu' });
            await loadAll();
        } catch {
            setFeedback({ type: 'err', msg: 'Không thể hủy suất chiếu' });
        }
    };

    return (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Form Lập lịch */}
            <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6 lg:col-span-5">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                    <CalendarClock className="h-5 w-5 text-[#E11D48]" />
                    Tạo Suất Chiếu Mới
                </h2>

                {feedback && (
                    <div
                        className={`mb-4 flex items-center gap-2 rounded-lg border p-3 text-xs ${
                            feedback.type === 'ok'
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                        }`}
                    >
                        {feedback.type === 'ok' ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                        ) : (
                            <AlertCircle className="h-4 w-4 shrink-0" />
                        )}
                        <span>{feedback.msg}</span>
                    </div>
                )}

                <form onSubmit={handleCreateShowtime} className="space-y-4 text-sm">
                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Chọn phim *</label>
                        <select
                            required
                            value={selectedMovieId}
                            onChange={(e) => setSelectedMovieId(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        >
                            {movies.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.title} ({m.durationMinutes} phút)
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Chọn cụm rạp *</label>
                        <select
                            required
                            value={selectedCinemaId}
                            onChange={(e) => setSelectedCinemaId(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        >
                            {cinemas.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Chọn phòng chiếu *</label>
                        <select
                            required
                            value={selectedRoomId}
                            onChange={(e) => setSelectedRoomId(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        >
                            {rooms.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name} ({r.roomType.replace('ROOM_', '')})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">
                            Thời gian bắt đầu (tự động +15 phút dọn phòng) *
                        </label>
                        <input
                            type="datetime-local"
                            required
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Giá vé cơ bản (VNĐ) *</label>
                        <input
                            type="number"
                            min={10000}
                            step={5000}
                            required
                            value={basePrice}
                            onChange={(e) => setBasePrice(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] py-2.5 font-semibold text-white hover:bg-rose-600"
                    >
                        <Plus className="h-4 w-4" /> Xếp Lịch Chiếu
                    </button>
                </form>
            </div>

            {/* Danh sách suất chiếu */}
            <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6 lg:col-span-7">
                <h2 className="mb-4 text-lg font-bold text-white">
                    Danh Sách Suất Chiếu Đang Mở ({showtimes.length})
                </h2>

                <div className="space-y-3">
                    {showtimes.map((st) => (
                        <div
                            key={st.id}
                            className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#090D16] p-4"
                        >
                            <div>
                                <h3 className="font-bold text-white">{st.movieTitle}</h3>
                                <p className="mt-1 text-xs text-slate-400">
                                    {st.cinemaName} • <strong className="text-slate-200">{st.roomName}</strong>
                                </p>
                                <p className="mt-0.5 text-xs text-[#F59E0B]">
                                    {new Date(st.startTime).toLocaleString('vi-VN', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        day: '2-digit',
                                        month: '2-digit',
                                    })}{' '}
                                    →{' '}
                                    {new Date(st.endTime).toLocaleTimeString('vi-VN', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}{' '}
                                    • Giá gốc: {Number(st.basePrice).toLocaleString('vi-VN')} đ
                                </p>
                            </div>

                            <button
                                onClick={() => handleCancelShowtime(st.id)}
                                className="rounded-lg border border-slate-700 bg-[#131A2A] p-2 text-slate-400 hover:border-rose-500 hover:text-rose-400"
                                title="Hủy suất chiếu"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}