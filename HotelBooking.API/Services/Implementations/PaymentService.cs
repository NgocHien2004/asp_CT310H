using Microsoft.EntityFrameworkCore;
using AutoMapper;
using HotelBooking.API.Data;
using HotelBooking.API.DTOs;
using HotelBooking.API.Models;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Services.Implementations
{
    public class PaymentService : IPaymentService
    {
        private readonly HotelBookingContext _context;
        private readonly IMapper _mapper;
        public PaymentService(HotelBookingContext context, IMapper mapper) { _context = context; _mapper = mapper; }

        private IQueryable<ThanhToan> PaymentQuery() => _context.ThanhToans.Include(p => p.DatPhong).ThenInclude(d => d.NguoiDung).Include(p => p.DatPhong).ThenInclude(d => d.Phong).ThenInclude(ph => ph.LoaiPhong).ThenInclude(lp => lp.KhachSan);

        public async Task<IEnumerable<ThanhToanDto>> GetAllPaymentsAsync() => _mapper.Map<IEnumerable<ThanhToanDto>>(await PaymentQuery().OrderByDescending(p => p.NgayThanhToan).ToListAsync());
        public async Task<ThanhToanDto?> GetPaymentByIdAsync(int id) { var p = await PaymentQuery().FirstOrDefaultAsync(p => p.MaThanhToan == id); return p == null ? null : _mapper.Map<ThanhToanDto>(p); }
        public async Task<IEnumerable<ThanhToanDto>> GetPaymentsByBookingAsync(int bookingId) => _mapper.Map<IEnumerable<ThanhToanDto>>(await PaymentQuery().Where(p => p.MaDatPhong == bookingId).OrderByDescending(p => p.NgayThanhToan).ToListAsync());

        public async Task<ThanhToanDto> CreatePaymentAsync(CreateThanhToanDto dto)
        {
            var payment = _mapper.Map<ThanhToan>(dto);
            payment.NgayThanhToan = DateTime.Now;
            _context.ThanhToans.Add(payment);
            await _context.SaveChangesAsync();
            var booking = await _context.DatPhongs.FindAsync(payment.MaDatPhong);
            if (booking != null && (booking.TrangThai == "Pending" || booking.TrangThai == "Confirmed" || booking.TrangThai == "Waiting Payment"))
            {
                var totalPaid = await _context.ThanhToans.Where(p => p.MaDatPhong == booking.MaDatPhong).SumAsync(p => p.SoTien);
                if (totalPaid >= booking.TongTien) booking.TrangThai = "Completed";
                else if (totalPaid > 0 && booking.TrangThai == "Confirmed") booking.TrangThai = "Waiting Payment";
                await _context.SaveChangesAsync();
            }
            return await GetPaymentByIdAsync(payment.MaThanhToan) ?? throw new InvalidOperationException();
        }

        public async Task<bool> ProcessPaymentAsync(int paymentId) { var p = await _context.ThanhToans.FindAsync(paymentId); return p != null; }

        public async Task<bool> RefundPaymentAsync(int paymentId)
        {
            var payment = await _context.ThanhToans.FindAsync(paymentId);
            if (payment == null) return false;
            _context.ThanhToans.Add(new ThanhToan { MaDatPhong = payment.MaDatPhong, SoTien = -payment.SoTien, PhuongThuc = payment.PhuongThuc, NgayThanhToan = DateTime.Now });
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
