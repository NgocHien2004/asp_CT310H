using Microsoft.EntityFrameworkCore;
using AutoMapper;
using HotelBooking.API.Data;
using HotelBooking.API.DTOs;
using HotelBooking.API.Models;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Services.Implementations
{
    public class BookingService : IBookingService
    {
        private readonly HotelBookingContext _context;
        private readonly IMapper _mapper;
        private readonly IRoomService _roomService;
        public BookingService(HotelBookingContext context, IMapper mapper, IRoomService roomService) { _context = context; _mapper = mapper; _roomService = roomService; }

        private IQueryable<DatPhong> BookingQuery() => _context.DatPhongs.Include(b => b.NguoiDung).Include(b => b.Phong).ThenInclude(p => p.LoaiPhong).ThenInclude(lp => lp.KhachSan);

        public async Task<IEnumerable<DatPhongDto>> GetAllBookingsAsync() => _mapper.Map<IEnumerable<DatPhongDto>>(await BookingQuery().ToListAsync());
        public async Task<DatPhongDto?> GetBookingByIdAsync(int id) { var b = await BookingQuery().FirstOrDefaultAsync(b => b.MaDatPhong == id); return b == null ? null : _mapper.Map<DatPhongDto>(b); }
        public async Task<IEnumerable<DatPhongDto>> GetBookingsByUserAsync(int userId) => _mapper.Map<IEnumerable<DatPhongDto>>(await BookingQuery().Where(b => b.MaNguoiDung == userId).OrderByDescending(b => b.NgayDat).ToListAsync());
        public async Task<IEnumerable<DatPhongDto>> GetBookingsByHotelAsync(int hotelId) => _mapper.Map<IEnumerable<DatPhongDto>>(await BookingQuery().Where(b => b.Phong.LoaiPhong.MaKhachSan == hotelId).OrderByDescending(b => b.NgayDat).ToListAsync());

        public async Task<DatPhongDto> CreateBookingAsync(int userId, CreateDatPhongDto dto)
        {
            if (dto.NgayNhanPhong >= dto.NgayTraPhong) throw new ArgumentException("Ngày trả phòng phải sau ngày nhận phòng");
            if (dto.NgayNhanPhong < DateTime.Today) throw new ArgumentException("Ngày nhận phòng không thể là ngày quá khứ");
            if (!await _roomService.IsRoomAvailableAsync(dto.MaPhong, dto.NgayNhanPhong, dto.NgayTraPhong)) throw new InvalidOperationException("Phòng không có sẵn trong thời gian này");
            var total = await CalculateBookingTotalAsync(dto.MaPhong, dto.NgayNhanPhong, dto.NgayTraPhong);
            var booking = _mapper.Map<DatPhong>(dto);
            booking.MaNguoiDung = userId; booking.TongTien = total; booking.NgayDat = DateTime.Now; booking.TrangThai = "Pending";
            _context.DatPhongs.Add(booking);
            await _context.SaveChangesAsync();
            return await GetBookingByIdAsync(booking.MaDatPhong) ?? throw new InvalidOperationException();
        }

        public async Task<DatPhongDto?> UpdateBookingAsync(int id, UpdateDatPhongDto dto)
        {
            var booking = await _context.DatPhongs.FindAsync(id);
            if (booking == null) return null;
            if (dto.NgayNhanPhong.HasValue && dto.NgayTraPhong.HasValue)
            {
                if (dto.NgayNhanPhong >= dto.NgayTraPhong) throw new ArgumentException("Ngày trả phòng phải sau ngày nhận phòng");
                if (!await _roomService.IsRoomAvailableAsync(booking.MaPhong, dto.NgayNhanPhong.Value, dto.NgayTraPhong.Value, id)) throw new InvalidOperationException("Phòng không có sẵn");
                booking.TongTien = await CalculateBookingTotalAsync(booking.MaPhong, dto.NgayNhanPhong.Value, dto.NgayTraPhong.Value);
            }
            if (dto.NgayNhanPhong.HasValue) booking.NgayNhanPhong = dto.NgayNhanPhong.Value;
            if (dto.NgayTraPhong.HasValue) booking.NgayTraPhong = dto.NgayTraPhong.Value;
            if (!string.IsNullOrEmpty(dto.TrangThai)) booking.TrangThai = dto.TrangThai;
            await _context.SaveChangesAsync();
            return await GetBookingByIdAsync(id);
        }

        public async Task<DatPhongDto?> UpdateBookingStatusAsync(int id, string status)
        {
            var booking = await _context.DatPhongs.FindAsync(id);
            if (booking == null) return null;
            booking.TrangThai = status;
            await _context.SaveChangesAsync();
            return await GetBookingByIdAsync(id);
        }

        public async Task<decimal> CalculateBookingTotalAsync(int roomId, DateTime checkIn, DateTime checkOut)
        {
            var room = await _context.Phongs.Include(r => r.LoaiPhong).FirstOrDefaultAsync(r => r.MaPhong == roomId);
            if (room == null) throw new ArgumentException("Không tìm thấy phòng");
            var nights = (checkOut - checkIn).Days;
            if (nights <= 0) throw new ArgumentException("Thời gian đặt phòng không hợp lệ");
            return room.LoaiPhong.GiaMotDem * nights;
        }

        public async Task<bool> CanCancelBookingAsync(int bookingId, int userId)
        {
            var booking = await _context.DatPhongs.FirstOrDefaultAsync(b => b.MaDatPhong == bookingId && b.MaNguoiDung == userId);
            if (booking == null || booking.TrangThai == "Cancelled" || booking.TrangThai == "Completed") return false;
            return (booking.NgayNhanPhong - DateTime.Now).TotalHours >= 24;
        }

        public async Task<decimal> GetTotalPaidAmountAsync(int bookingId) => await _context.ThanhToans.Where(p => p.MaDatPhong == bookingId).SumAsync(p => p.SoTien);

        public async Task<DatPhongDto?> UpdateBookingStatusBasedOnPaymentAsync(int bookingId)
        {
            var booking = await _context.DatPhongs.FirstOrDefaultAsync(b => b.MaDatPhong == bookingId);
            if (booking == null) return null;
            var totalPaid = await GetTotalPaidAmountAsync(bookingId);
            if (booking.TrangThai == "Confirmed" || booking.TrangThai == "Waiting Payment")
            {
                booking.TrangThai = totalPaid >= booking.TongTien ? "Completed" : totalPaid > 0 ? "Waiting Payment" : "Confirmed";
                await _context.SaveChangesAsync();
            }
            return await GetBookingByIdAsync(bookingId);
        }
    }
}
