'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    Clock,
    Calendar,
    Star,
    Play,
    MapPin,
    Film,
    User,
    MessageSquare,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';
import { Cinema, Movie, Review, Showtime } from '@/types/cinema';

interface MovieDetailResponse {
    movie: Movie;
    reviews: Review[];
}

function getYoutubeEmbedUrl(url?: string): string | null {
    if (!url) return null;
    const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regExp);
    return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

function formatDateLocal(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function MovieDetailContent() {
    const params = useParams<{ slug: string }>();
    const router = useRouter();
    const { isAuthenticated } = useAuthStore();

    const [movie, setMovie] = useState<Movie | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [cinemas, setCinemas] = useState<Cinema[]>([]);
    const [selectedCinemaId, setSelectedCinemaId] = useState<number | 'ALL'>('ALL');
    const [selectedDate, setSelectedDate] = useState<string>(() => formatDateLocal(new Date()));
    const [showtimes, setShowtimes] = useState<Showtime[]>([]);
    const [loading, setLoading] = useState(true);
    const [showTrailer, setShowTrailer] = useState(false);

    // Form gửi đánh giá phim
    const [rating, setRating] = useState<number>(5);
    const [comment, setComment] = useState('');
    const [reviewError, setReviewError] = useState('');
    const [reviewSuccess, setReviewSuccess] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);

    // Tạo danh sách 7 ngày liên tiếp từ hôm nay
    const dateOptions = Array.from({ length: 7 }, (_, idx) => {
        const d = new Date();
        d.setDate(d.getDate() + idx);
        return {
            value: formatDateLocal(d),
            label: idx === 0 ? 'Hôm nay' : d.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }),
        };
    });

    useEffect(() => {
        if (!params?.slug) return;
        let active = true;

        const fetchMovieAndCinemas = async () => {
            try {
                const [movieRes, cinemaRes] = await Promise.all([
                    api.get<MovieDetailResponse>(`/movies/${params.slug}`),
                    api.get<Cinema[]>('/cinemas'),
                ]);
                if (!active) return;
                setMovie(movieRes.data.movie);
                setReviews(movieRes.data.reviews || []);
                setCinemas(cinemaRes.data || []);
            } catch (err) {
                console.error('Lỗi tải chi tiết phim:', err);
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchMovieAndCinemas();
        return () => {
            active = false;
        };
    }, [params?.slug]);

    useEffect(() => {
        if (!movie?.id) return;
        let active = true;

        const fetchShowtimes = async () => {
            try {
                const queryParams: Record<string, string | number> = {
                    movieId: movie.id,
                    date: selectedDate,
                };
                if (selectedCinemaId !== 'ALL') {
                    queryParams.cinemaId = selectedCinemaId;
                }
                const res = await api.get<Showtime[]>('/showtimes', { params: queryParams });
                if (active) setShowtimes(res.data || []);
            } catch (err) {
                console.error('Lỗi tải suất chiếu:', err);
            }
        };

        fetchShowtimes();
        return () => {
            active = false;
        };
    }, [movie?.id, selectedCinemaId, selectedDate]);

    const handleSelectShowtime = (showtimeId: number) => {
        if (!isAuthenticated) {
            router.push(`/login?redirect=/booking/${showtimeId}`);
            return;
        }
        router.push(`/booking/${showtimeId}`);
    };

    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!movie) return;
        setReviewError('');
        setReviewSuccess('');

        if (!isAuthenticated) {
            router.push('/login');
            return;
        }

        setSubmittingReview(true);
        try {
            const res = await api.post<Review>(`/movies/${movie.id}/reviews`, {
                rating,
                comment,
            });
            setReviews((prev) => [res.data, ...prev]);
            setComment('');
            setReviewSuccess('Cảm ơn bạn đã gửi đánh giá cho bộ phim!');
        } catch (err: unknown) {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Không thể gửi đánh giá. Bạn cần mua vé thành công phim này trước khi đánh giá.';
            setReviewError(message);
        } finally {
            setSubmittingReview(false);
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-16 text-center text-slate-400">
                Đang tải thông tin chi tiết phim...
            </div>
        );
    }

    if (!movie) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-16 text-center text-slate-400">
                Không tìm thấy bộ phim yêu cầu.
            </div>
        );
    }

    const embedUrl = getYoutubeEmbedUrl(movie.trailerUrl);

    // Gom nhóm suất chiếu theo tên cụm rạp
    const groupedShowtimes = showtimes.reduce<Record<string, Showtime[]>>((acc, item) => {
        if (!acc[item.cinemaName]) acc[item.cinemaName] = [];
        acc[item.cinemaName].push(item);
        return acc;
    }, {});

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            {/* Thông tin phim */}
            <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-800 bg-[#131A2A] p-6 md:grid-cols-3 lg:p-8">
                <div className="relative mx-auto w-full max-w-xs overflow-hidden rounded-xl border border-slate-700/70 shadow-2xl">
                    <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="h-auto w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-md bg-[#E11D48] px-2.5 py-1 text-xs font-bold text-white shadow">
            {movie.ageRating}
          </span>
                </div>

                <div className="flex flex-col justify-between md:col-span-2">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            {movie.genres?.map((genre) => (
                                <span
                                    key={genre}
                                    className="rounded-full border border-slate-700 bg-[#090D16] px-3 py-1 text-xs font-medium text-slate-300"
                                >
                  {genre}
                </span>
                            ))}
                        </div>

                        <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
                            {movie.title}
                        </h1>

                        <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-slate-300">
              <span className="flex items-center gap-1.5 text-[#F59E0B]">
                <Star className="h-4 w-4 fill-[#F59E0B]" />
                <strong>{movie.ratingSummary?.average?.toFixed(1) || '0.0'}</strong>
                <span className="text-slate-400">({movie.ratingSummary?.totalReviews || 0} đánh giá)</span>
              </span>
                            <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#E11D48]" />
                                {movie.durationMinutes} phút
              </span>
                            <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#E11D48]" />
                Khởi chiếu: {new Date(movie.releaseDate).toLocaleDateString('vi-VN')}
              </span>
                        </div>

                        <p className="mt-5 leading-relaxed text-slate-300">{movie.description}</p>

                        <div className="mt-6 space-y-2 border-t border-slate-800 pt-4 text-sm">
                            <p className="text-slate-400">
                                <span className="font-semibold text-slate-200">Đạo diễn:</span> {movie.director}
                            </p>
                            {movie.cast && movie.cast.length > 0 && (
                                <p className="text-slate-400">
                                    <span className="font-semibold text-slate-200">Diễn viên:</span> {movie.cast.join(', ')}
                                </p>
                            )}
                        </div>
                    </div>

                    {embedUrl && (
                        <div className="mt-6">
                            <button
                                onClick={() => setShowTrailer((prev) => !prev)}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#E11D48]/30 transition hover:bg-rose-600"
                            >
                                <Play className="h-4 w-4 fill-white" />
                                {showTrailer ? 'Ẩn Trailer' : 'Xem Trailer Chính Thức'}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Khung nhúng YouTube Trailer */}
            {showTrailer && embedUrl && (
                <div className="mt-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#131A2A] p-4">
                    <div className="aspect-video w-full overflow-hidden rounded-xl">
                        <iframe
                            src={embedUrl}
                            title={`Trailer ${movie.title}`}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    </div>
                </div>
            )}

            {/* Bộ chọn Cụm rạp -> Ngày -> Suất chiếu */}
            <section className="mt-10 rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                <h2 className="flex items-center gap-2 text-xl font-bold text-white">
                    <Film className="h-5 w-5 text-[#E11D48]" />
                    Lịch Chiếu & Đặt Vé
                </h2>

                {/* Chọn cụm rạp */}
                <div className="mt-5 flex flex-wrap gap-2">
                    <button
                        onClick={() => setSelectedCinemaId('ALL')}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                            selectedCinemaId === 'ALL'
                                ? 'bg-[#E11D48] text-white'
                                : 'border border-slate-700 bg-[#090D16] text-slate-300 hover:border-slate-500'
                        }`}
                    >
                        Tất cả cụm rạp
                    </button>
                    {cinemas.map((cinema) => (
                        <button
                            key={cinema.id}
                            onClick={() => setSelectedCinemaId(cinema.id)}
                            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                                selectedCinemaId === cinema.id
                                    ? 'bg-[#E11D48] text-white'
                                    : 'border border-slate-700 bg-[#090D16] text-slate-300 hover:border-slate-500'
                            }`}
                        >
                            {cinema.name}
                        </button>
                    ))}
                </div>

                {/* Chọn ngày chiếu */}
                <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
                    {dateOptions.map((d) => (
                        <button
                            key={d.value}
                            onClick={() => setSelectedDate(d.value)}
                            className={`min-w-[110px] rounded-xl border px-3.5 py-2.5 text-center text-xs font-semibold transition ${
                                selectedDate === d.value
                                    ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                                    : 'border-slate-800 bg-[#090D16] text-slate-400 hover:border-slate-700 hover:text-white'
                            }`}
                        >
                            {d.label}
                        </button>
                    ))}
                </div>

                {/* Danh sách suất chiếu theo rạp */}
                <div className="mt-6 space-y-5">
                    {Object.keys(groupedShowtimes).length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-sm text-slate-400">
                            Chưa có suất chiếu nào cho ngày đã chọn. Vui lòng chọn ngày hoặc cụm rạp khác.
                        </div>
                    ) : (
                        Object.entries(groupedShowtimes).map(([cinemaName, items]) => (
                            <div
                                key={cinemaName}
                                className="rounded-xl border border-slate-800 bg-[#090D16] p-4"
                            >
                                <div className="flex items-center gap-2 text-sm font-bold text-white">
                                    <MapPin className="h-4 w-4 text-[#E11D48]" />
                                    {cinemaName}
                                </div>
                                <div className="mt-3 flex flex-wrap gap-3">
                                    {items.map((st) => {
                                        const timeStr = new Date(st.startTime).toLocaleTimeString('vi-VN', {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        });
                                        return (
                                            <button
                                                key={st.id}
                                                onClick={() => handleSelectShowtime(st.id)}
                                                className="group flex flex-col items-center rounded-xl border border-slate-700 bg-[#131A2A] px-4 py-2.5 transition hover:border-[#E11D48] hover:bg-[#E11D48]/10"
                                            >
                        <span className="text-base font-bold text-white group-hover:text-[#E11D48]">
                          {timeStr}
                        </span>
                                                <span className="mt-0.5 text-[11px] text-slate-400">
                          {st.roomName} • {st.roomType.replace('ROOM_', '')}
                        </span>
                                                <span className="mt-0.5 text-[11px] font-medium text-[#F59E0B]">
                          {Number(st.basePrice).toLocaleString('vi-VN')}đ
                        </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>

            {/* Khu vực Bình luận & Đánh giá */}
            <section className="mt-10 rounded-2xl border border-slate-800 bg-[#131A2A] p-6">
                <h2 className="flex items-center gap-2 text-xl font-bold text-white">
                    <MessageSquare className="h-5 w-5 text-[#F59E0B]" />
                    Đánh Giá Từ Khán Giả ({reviews.length})
                </h2>

                {isAuthenticated && (
                    <form onSubmit={handleSubmitReview} className="mt-5 rounded-xl border border-slate-800 bg-[#090D16] p-4">
                        <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-slate-300">Chấm điểm:</span>
                            <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setRating(star)}
                                        className="p-1"
                                    >
                                        <Star
                                            className={`h-5 w-5 ${
                                                star <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-600'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            required
                            rows={3}
                            placeholder="Chia sẻ cảm nhận của bạn sau khi xem phim (chỉ áp dụng cho tài khoản đã mua vé)..."
                            className="mt-3 w-full rounded-xl border border-slate-700 bg-[#131A2A] p-3 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
                        />

                        {reviewError && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-400">
                                <AlertCircle className="h-4 w-4" />
                                {reviewError}
                            </p>
                        )}
                        {reviewSuccess && (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                                <CheckCircle2 className="h-4 w-4" />
                                {reviewSuccess}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={submittingReview}
                            className="mt-3 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-600 disabled:opacity-50"
                        >
                            {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                        </button>
                    </form>
                )}

                <div className="mt-6 space-y-4">
                    {reviews.length === 0 ? (
                        <p className="text-sm text-slate-400">Chưa có đánh giá nào cho bộ phim này.</p>
                    ) : (
                        reviews.map((rev) => (
                            <div
                                key={rev.id}
                                className="rounded-xl border border-slate-800 bg-[#090D16] p-4"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <User className="h-4 w-4 text-slate-400" />
                                        <span className="text-sm font-semibold text-white">{rev.userFullName}</span>
                                        {rev.verifiedPurchase && (
                                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                        Đã mua vé
                      </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1 text-xs font-bold text-[#F59E0B]">
                                        <Star className="h-3.5 w-3.5 fill-[#F59E0B]" />
                                        {rev.rating}/5
                                    </div>
                                </div>
                                <p className="mt-2 text-sm text-slate-300">{rev.comment}</p>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
}

export default function MovieDetailPage() {
    return (
        <Suspense fallback={<div className="p-8 text-center text-slate-400">Đang tải thông tin phim...</div>}>
            <MovieDetailContent />
        </Suspense>
    );
}