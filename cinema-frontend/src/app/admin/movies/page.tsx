'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { Movie, PageResponse } from '@/types/cinema';

const INITIAL_FORM = {
    title: '',
    description: '',
    durationMinutes: 120,
    releaseDate: '2026-12-10',
    ageRating: 'T13',
    genresText: 'Hành động, Khoa học viễn tưởng',
    director: '',
    castText: '',
    posterUrl: '',
    trailerUrl: '',
    status: 'NOW_SHOWING' as 'NOW_SHOWING' | 'COMING_SOON' | 'ENDED',
};

export default function AdminMoviesPage() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState(INITIAL_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

    const loadMovies = async () => {
        setLoading(true);
        try {
            const { data } = await api.get<PageResponse<Movie>>('/movies', {
                params: { page: 0, size: 50 },
            });
            setMovies(data.content || []);
        } catch {
            setMovies([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadMovies();
    }, []);

    const handleEdit = (movie: Movie) => {
        setEditingId(movie.id);
        setFeedback(null);
        setForm({
            title: movie.title,
            description: movie.description,
            durationMinutes: movie.durationMinutes,
            releaseDate: movie.releaseDate,
            ageRating: movie.ageRating,
            genresText: movie.genres?.join(', ') || '',
            director: movie.director,
            castText: movie.cast?.join(', ') || '',
            posterUrl: movie.posterUrl,
            trailerUrl: movie.trailerUrl || '',
            status: movie.status,
        });
    };

    const resetForm = () => {
        setEditingId(null);
        setForm(INITIAL_FORM);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);
        setSubmitting(true);

        const payload = {
            title: form.title,
            description: form.description,
            durationMinutes: Number(form.durationMinutes),
            releaseDate: form.releaseDate,
            ageRating: form.ageRating,
            genres: form.genresText
                .split(',')
                .map((g) => g.trim())
                .filter(Boolean),
            director: form.director,
            cast: form.castText
                .split(',')
                .map((c) => c.trim())
                .filter(Boolean),
            posterUrl: form.posterUrl,
            trailerUrl: form.trailerUrl,
            status: form.status,
        };

        try {
            if (editingId) {
                await api.put(`/admin/movies/${editingId}`, payload);
                setFeedback({ type: 'ok', msg: 'Đã cập nhật thông tin phim thành công!' });
            } else {
                await api.post('/admin/movies', payload);
                setFeedback({ type: 'ok', msg: 'Đã thêm phim mới vào danh mục MongoDB!' });
            }
            resetForm();
            await loadMovies();
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setFeedback({
                type: 'err',
                msg: axiosErr.response?.data?.message || 'Lỗi lưu thông tin phim',
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: string, title: string) => {
        if (!window.confirm(`Chuyển phim "${title}" sang trạng thái ngừng chiếu (ENDED)?`)) return;
        try {
            await api.delete(`/admin/movies/${id}`);
            setFeedback({ type: 'ok', msg: `Đã ngừng chiếu phim "${title}"` });
            await loadMovies();
        } catch {
            setFeedback({ type: 'err', msg: 'Không thể xóa phim' });
        }
    };

    return (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Form Thêm / Sửa phim */}
            <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6 lg:col-span-5">
                <h2 className="mb-4 text-lg font-bold text-white">
                    {editingId ? 'Cập Nhật Phim' : 'Thêm Phim Mới'}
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

                <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Tên phim *</label>
                        <input
                            type="text"
                            required
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs text-slate-400">Thời lượng (phút) *</label>
                            <input
                                type="number"
                                required
                                min={30}
                                value={form.durationMinutes}
                                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs text-slate-400">Độ tuổi *</label>
                            <select
                                value={form.ageRating}
                                onChange={(e) => setForm({ ...form, ageRating: e.target.value })}
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            >
                                <option value="P">P (Mọi lứa tuổi)</option>
                                <option value="T13">T13 (13+)</option>
                                <option value="T16">T16 (16+)</option>
                                <option value="T18">T18 (18+)</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="mb-1 block text-xs text-slate-400">Ngày khởi chiếu *</label>
                            <input
                                type="date"
                                required
                                value={form.releaseDate}
                                onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs text-slate-400">Trạng thái *</label>
                            <select
                                value={form.status}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        status: e.target.value as 'NOW_SHOWING' | 'COMING_SOON' | 'ENDED',
                                    })
                                }
                                className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                            >
                                <option value="NOW_SHOWING">Đang chiếu (NOW_SHOWING)</option>
                                <option value="COMING_SOON">Sắp chiếu (COMING_SOON)</option>
                                <option value="ENDED">Ngừng chiếu (ENDED)</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Đạo diễn *</label>
                        <input
                            type="text"
                            required
                            value={form.director}
                            onChange={(e) => setForm({ ...form, director: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">
                            Thể loại (phân cách bởi dấu phẩy) *
                        </label>
                        <input
                            type="text"
                            required
                            value={form.genresText}
                            onChange={(e) => setForm({ ...form, genresText: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Diễn viên (phân cách dấu phẩy)</label>
                        <input
                            type="text"
                            value={form.castText}
                            onChange={(e) => setForm({ ...form, castText: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">URL Poster *</label>
                        <input
                            type="url"
                            required
                            value={form.posterUrl}
                            onChange={(e) => setForm({ ...form, posterUrl: e.target.value })}
                            placeholder="https://..."
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">URL Trailer YouTube</label>
                        <input
                            type="url"
                            value={form.trailerUrl}
                            onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs text-slate-400">Mô tả nội dung *</label>
                        <textarea
                            rows={3}
                            required
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            className="w-full rounded-lg border border-slate-700 bg-[#090D16] px-3 py-2 text-white focus:border-[#E11D48] focus:outline-none"
                        />
                    </div>

                    <div className="flex gap-2 pt-2">
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] py-2.5 font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                        >
                            {submitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Plus className="h-4 w-4" />
                            )}
                            {editingId ? 'Lưu Thay Đổi' : 'Thêm Phim Mới'}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-xl border border-slate-700 bg-[#090D16] px-4 py-2.5 text-slate-300 hover:text-white"
                            >
                                Hủy
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Danh sách phim hiện có */}
            <div className="rounded-2xl border border-slate-800 bg-[#131A2A] p-6 lg:col-span-7">
                <h2 className="mb-4 text-lg font-bold text-white">Danh Mục Phim ({movies.length})</h2>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="h-7 w-7 animate-spin text-[#E11D48]" />
                    </div>
                ) : (
                    <div className="space-y-3">
                        {movies.map((m) => (
                            <div
                                key={m.id}
                                className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#090D16] p-3.5"
                            >
                                <div className="flex items-center gap-3.5">
                                    <img
                                        src={m.posterUrl}
                                        alt={m.title}
                                        className="h-16 w-12 rounded-lg object-cover"
                                    />
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-white">{m.title}</h3>
                                            <span className="rounded bg-[#E11D48]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#E11D48]">
                        {m.ageRating}
                      </span>
                                        </div>
                                        <p className="text-xs text-slate-400">
                                            {m.durationMinutes} phút • {m.status} • ID: <code className="text-slate-500">{m.id}</code>
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => handleEdit(m)}
                                        className="rounded-lg border border-slate-700 bg-[#131A2A] p-2 text-slate-300 hover:border-[#F59E0B] hover:text-[#F59E0B]"
                                        title="Chỉnh sửa"
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(m.id, m.title)}
                                        className="rounded-lg border border-slate-700 bg-[#131A2A] p-2 text-slate-300 hover:border-rose-500 hover:text-rose-400"
                                        title="Ngừng chiếu"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}