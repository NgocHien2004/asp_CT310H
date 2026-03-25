using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [Route("api/[controller]")][ApiController][Authorize]
    public class PaymentsController : ControllerBase
    {
        private readonly IPaymentService _paymentService;
        private readonly IBookingService _bookingService;
        public PaymentsController(IPaymentService paymentService, IBookingService bookingService) { _paymentService = paymentService; _bookingService = bookingService; }

        [HttpGet][Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetAllPayments() => Ok(new { success = true, data = await _paymentService.GetAllPaymentsAsync() });

        [HttpGet("{id}")]
        public async Task<ActionResult> GetPayment(int id)
        {
            var payment = await _paymentService.GetPaymentByIdAsync(id);
            if (payment == null) return NotFound(new { success = false, message = "Không tìm thấy thanh toán" });
            return Ok(new { success = true, data = payment });
        }

        [HttpGet("my-payments")]
        public async Task<ActionResult> GetMyPayments()
        {
            var userId = GetCurrentUserId();
            var bookings = await _bookingService.GetBookingsByUserAsync(userId);
            var allPayments = new List<ThanhToanDto>();
            foreach (var booking in bookings)
            {
                var payments = await _paymentService.GetPaymentsByBookingAsync(booking.MaDatPhong);
                allPayments.AddRange(payments);
            }
            return Ok(new { success = true, data = allPayments.OrderByDescending(p => p.NgayThanhToan) });
        }

        [HttpGet("booking/{bookingId}")]
        public async Task<ActionResult> GetPaymentsByBooking(int bookingId)
        {
            var payments = await _paymentService.GetPaymentsByBookingAsync(bookingId);
            return Ok(new { success = true, data = payments });
        }

        [HttpPost("user-payment")]
        public async Task<ActionResult> CreateUserPayment(CreateThanhToanDto dto)
        {
            var booking = await _bookingService.GetBookingByIdAsync(dto.MaDatPhong);
            if (booking == null) return BadRequest(new { success = false, message = "Không tìm thấy đặt phòng" });
            if (booking.MaNguoiDung != GetCurrentUserId()) return Forbid();
            var existingPayments = await _paymentService.GetPaymentsByBookingAsync(dto.MaDatPhong);
            var totalPaid = existingPayments.Sum(p => p.SoTien);
            var remaining = booking.TongTien - totalPaid;
            if (dto.SoTien > remaining) return BadRequest(new { success = false, message = $"Số tiền vượt quá số còn lại: {remaining:N0} VNĐ" });
            if (dto.SoTien <= 0) return BadRequest(new { success = false, message = "Số tiền phải lớn hơn 0" });
            var payment = await _paymentService.CreatePaymentAsync(dto);
            return CreatedAtAction(nameof(GetPayment), new { id = payment.MaThanhToan }, new { success = true, data = payment });
        }

        [HttpPost][Authorize(Roles = "Admin")]
        public async Task<ActionResult> CreatePayment(CreateThanhToanDto dto)
        {
            var booking = await _bookingService.GetBookingByIdAsync(dto.MaDatPhong);
            if (booking == null) return BadRequest(new { success = false, message = "Không tìm thấy đặt phòng" });
            var payment = await _paymentService.CreatePaymentAsync(dto);
            return CreatedAtAction(nameof(GetPayment), new { id = payment.MaThanhToan }, new { success = true, data = payment });
        }

        [HttpPost("{id}/refund")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> RefundPayment(int id)
        {
            var result = await _paymentService.RefundPaymentAsync(id);
            return result ? Ok(new { success = true, message = "Đã hoàn tiền thành công" }) : BadRequest(new { success = false, message = "Không thể hoàn tiền" });
        }

        [HttpGet("payment-methods")]
        public ActionResult GetPaymentMethods() => Ok(new { success = true, data = new[] {
            new { Value = "Cash", Label = "Tiền mặt" },
            new { Value = "Credit Card", Label = "Thẻ tín dụng" },
            new { Value = "Bank Transfer", Label = "Chuyển khoản ngân hàng" },
            new { Value = "E-Wallet", Label = "Ví điện tử" }
        }});

        private int GetCurrentUserId() { var claim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier); return claim != null ? int.Parse(claim.Value) : 0; }
        private string GetCurrentUserRole() => User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value ?? "";
    }
}
