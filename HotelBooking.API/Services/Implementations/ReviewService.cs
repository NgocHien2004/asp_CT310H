using Microsoft.EntityFrameworkCore;
using AutoMapper;
using HotelBooking.API.Data;
using HotelBooking.API.DTOs;
using HotelBooking.API.Models;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Services.Implementations
{
    public class ReviewService : IReviewService
    {
        private readonly HotelBookingContext _context;
        private readonly IMapper _mapper;
        public ReviewService(HotelBookingContext context, IMapper mapper) { _context = context; _mapper = mapper; }

        private IQueryable<DanhGia> ReviewQuery() => _context.DanhGias.Include(r => r.NguoiDung).Include(r => r.KhachSan);

        public async Task<IEnumerable<DanhGiaDto>> GetAllReviewsAsync() => _mapper.Map<IEnumerable<DanhGiaDto>>(await ReviewQuery().OrderByDescending(r => r.NgayTao).ToListAsync());
        public async Task<DanhGiaDto?> GetReviewByIdAsync(int id) { var r = await ReviewQuery().FirstOrDefaultAsync(r => r.MaDanhGia == id); return r == null ? null : _mapper.Map<DanhGiaDto>(r); }
        public async Task<IEnumerable<DanhGiaDto>> GetReviewsByHotelAsync(int hotelId) => _mapper.Map<IEnumerable<DanhGiaDto>>(await ReviewQuery().Where(r => r.MaKhachSan == hotelId).OrderByDescending(r => r.NgayTao).ToListAsync());
        public async Task<IEnumerable<DanhGiaDto>> GetReviewsByUserAsync(int userId) => _mapper.Map<IEnumerable<DanhGiaDto>>(await ReviewQuery().Where(r => r.MaNguoiDung == userId).OrderByDescending(r => r.NgayTao).ToListAsync());

        public async Task<DanhGiaDto> CreateReviewAsync(int userId, CreateDanhGiaDto dto)
        {
            if (await _context.DanhGias.AnyAsync(r => r.MaNguoiDung == userId && r.MaKhachSan == dto.MaKhachSan)) throw new InvalidOperationException("Bạn đã đánh giá khách sạn này rồi");
            var review = _mapper.Map<DanhGia>(dto);
            review.MaNguoiDung = userId;
            _context.DanhGias.Add(review);
            await _context.SaveChangesAsync();
            await UpdateHotelAverageRatingAsync(dto.MaKhachSan);
            return await GetReviewByIdAsync(review.MaDanhGia) ?? throw new InvalidOperationException();
        }

        public async Task<DanhGiaDto?> UpdateReviewAsync(int id, int userId, UpdateDanhGiaDto dto)
        {
            var review = await _context.DanhGias.FirstOrDefaultAsync(r => r.MaDanhGia == id);
            if (review == null || review.MaNguoiDung != userId) return null;
            _mapper.Map(dto, review);
            await _context.SaveChangesAsync();
            await UpdateHotelAverageRatingAsync(review.MaKhachSan);
            return await GetReviewByIdAsync(id);
        }

        public async Task<bool> DeleteReviewAsync(int id, int userId)
        {
            var review = await _context.DanhGias.FirstOrDefaultAsync(r => r.MaDanhGia == id);
            if (review == null || review.MaNguoiDung != userId) return false;
            var hotelId = review.MaKhachSan;
            _context.DanhGias.Remove(review);
            await _context.SaveChangesAsync();
            await UpdateHotelAverageRatingAsync(hotelId);
            return true;
        }

        public async Task<ReviewSummaryDto?> GetReviewSummaryAsync(int hotelId)
        {
            var hotel = await _context.KhachSans.FindAsync(hotelId);
            if (hotel == null) return null;
            var reviews = await _context.DanhGias.Where(r => r.MaKhachSan == hotelId).ToListAsync();
            var summary = new ReviewSummaryDto { MaKhachSan = hotelId, TenKhachSan = hotel.TenKhachSan, TongSoDanhGia = reviews.Count, DanhGiaTrungBinh = reviews.Count > 0 ? (decimal)reviews.Average(r => r.DiemDanhGia ?? 0) : 0, PhanBoSao = new Dictionary<int, int>() };
            for (int i = 1; i <= 5; i++) summary.PhanBoSao[i] = reviews.Count(r => r.DiemDanhGia == i);
            return summary;
        }

        public async Task<bool> CanUserReviewHotelAsync(int userId, int hotelId) => !await _context.DanhGias.AnyAsync(r => r.MaNguoiDung == userId && r.MaKhachSan == hotelId);

        public async Task UpdateHotelAverageRatingAsync(int hotelId)
        {
            var hotel = await _context.KhachSans.FindAsync(hotelId);
            if (hotel == null) return;
            var reviews = await _context.DanhGias.Where(r => r.MaKhachSan == hotelId).ToListAsync();
            hotel.DanhGiaTrungBinh = reviews.Count > 0 ? (decimal)Math.Round(reviews.Average(r => r.DiemDanhGia) ?? 0, 1) : 0;
            await _context.SaveChangesAsync();
        }
    }
}
