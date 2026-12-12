'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Clock, Star, Ticket, Calendar, Film } from 'lucide-react';
import api from '@/services/api';
import { Movie, PageResponse } from '@/types/cinema';

const GENRES = [
  'Tất cả',
  'Hành động',
  'Khoa học viễn tưởng',
  'Phiêu lưu',
  'Chính kịch',
  'Tâm lý',
  'Kinh dị',
  'Hoạt hình',
  'Hài',
];

export default function HomePage() {
  const [status, setStatus] = useState<'NOW_SHOWING' | 'COMING_SOON'>('NOW_SHOWING');
  const [selectedGenre, setSelectedGenre] = useState<string>('Tất cả');
  const [keyword, setKeyword] = useState<string>('');
  const [debouncedKeyword, setDebouncedKeyword] = useState<string>('');
  const [page, setPage] = useState<number>(0);

  const [movies, setMovies] = useState<Movie[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    const fetchMovies = async () => {
      setLoading(true);
      try {
        const params: Record<string, string | number> = {
          status,
          page,
          size: 8,
        };
        if (selectedGenre !== 'Tất cả') params.genre = selectedGenre;
        if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();

        const { data } = await api.get<PageResponse<Movie>>('/movies', { params });
        setMovies(data.content || []);
        setTotalPages(data.totalPages || 0);
      } catch {
        setMovies([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [status, selectedGenre, debouncedKeyword, page]);

  return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Banner */}
        <section className="relative mb-10 overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-[#131A2A] via-[#182136] to-[#090D16] p-8 sm:p-10">
          <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D48]/15 px-3 py-1 text-xs font-semibold text-[#E11D48]">
            <Film className="h-3.5 w-3.5" /> TRẢI NGHIỆM ĐIỆN ẢNH ĐỈNH CAO
          </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Đặt vé trực tuyến, chọn ghế <span className="text-[#F59E0B]">thời gian thực</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Hệ thống giữ ghế tức thì trong 10 phút, thanh toán nhanh qua VNPay & MoMo và nhận mã vé QR vào rạp không cần xếp hàng.
            </p>
          </div>
        </section>

        {/* Thanh Tabs Trạng thái & Tìm kiếm */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex gap-2 rounded-xl border border-slate-800 bg-[#131A2A] p-1.5">
            <button
                onClick={() => {
                  setStatus('NOW_SHOWING');
                  setPage(0);
                }}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                    status === 'NOW_SHOWING'
                        ? 'bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/30'
                        : 'text-slate-400 hover:text-white'
                }`}
            >
              Phim Đang Chiếu
            </button>
            <button
                onClick={() => {
                  setStatus('COMING_SOON');
                  setPage(0);
                }}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                    status === 'COMING_SOON'
                        ? 'bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/30'
                        : 'text-slate-400 hover:text-white'
                }`}
            >
              Phim Sắp Chiếu
            </button>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
            <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên phim..."
                className="w-full rounded-xl border border-slate-800 bg-[#131A2A] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-[#E11D48] focus:outline-none"
            />
          </div>
        </div>

        {/* Bộ lọc thể loại */}
        <div className="mb-8 flex flex-wrap gap-2">
          {GENRES.map((genre) => (
              <button
                  key={genre}
                  onClick={() => {
                    setSelectedGenre(genre);
                    setPage(0);
                  }}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      selectedGenre === genre
                          ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                          : 'border-slate-800 bg-[#131A2A] text-slate-400 hover:border-slate-600 hover:text-white'
                  }`}
              >
                {genre}
              </button>
          ))}
        </div>

        {/* Lưới danh sách phim */}
        {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-[430px] animate-pulse rounded-2xl border border-slate-800 bg-[#131A2A]" />
              ))}
            </div>
        ) : movies.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#131A2A] py-16 text-center">
              <p className="text-base font-medium text-slate-300">Không tìm thấy bộ phim nào phù hợp</p>
              <p className="mt-1 text-sm text-slate-500">Thử thay đổi bộ lọc thể loại hoặc từ khóa tìm kiếm</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {movies.map((movie) => (
                  <div
                      key={movie.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800/90 bg-[#131A2A] transition duration-300 hover:-translate-y-1 hover:border-[#E11D48]/60 hover:shadow-xl hover:shadow-[#E11D48]/10"
                  >
                    <Link href={`/movies/${movie.slug}`} className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
                      <img
                          src={movie.posterUrl}
                          alt={movie.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 rounded-md bg-[#E11D48] px-2 py-0.5 text-xs font-bold text-white shadow">
                  {movie.ageRating || 'P'}
                </span>
                      <div className="absolute top-3 right-3 flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold text-[#F59E0B] backdrop-blur-sm">
                        <Star className="h-3.5 w-3.5 fill-[#F59E0B]" />
                        <span>{movie.ratingSummary?.average ? movie.ratingSummary.average.toFixed(1) : 'Mới'}</span>
                      </div>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <Link
                            href={`/movies/${movie.slug}`}
                            className="line-clamp-1 text-base font-bold text-white transition group-hover:text-[#E11D48]"
                        >
                          {movie.title}
                        </Link>
                        <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                          {movie.genres?.join(' • ')}
                        </p>
                        <div className="mt-2.5 flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                      {movie.durationMinutes} phút
                    </span>
                          <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-500" />
                            {movie.releaseDate}
                    </span>
                        </div>
                      </div>

                      <Link
                          href={`/movies/${movie.slug}`}
                          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600"
                      >
                        <Ticket className="h-4 w-4" />
                        {status === 'NOW_SHOWING' ? 'Đặt Vé Ngay' : 'Xem Chi Tiết'}
                      </Link>
                    </div>
                  </div>
              ))}
            </div>
        )}

        {/* Phân trang */}
        {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                      key={idx}
                      onClick={() => setPage(idx)}
                      className={`h-9 w-9 rounded-lg text-sm font-semibold transition ${
                          page === idx
                              ? 'bg-[#E11D48] text-white'
                              : 'border border-slate-800 bg-[#131A2A] text-slate-400 hover:text-white'
                      }`}
                  >
                    {idx + 1}
                  </button>
              ))}
            </div>
        )}
      </div>
  );
}