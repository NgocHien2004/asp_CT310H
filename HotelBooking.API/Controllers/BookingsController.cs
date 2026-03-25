using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [Route("api/[controller]")][ApiController][Authorize]
    public class BookingsController : ControllerBase
    {
        private readonly IBookingService _bookingService;
        private readonly ILogger<BookingsController> _logger;
        public BookingsController(IBookingService bookingService, ILogger<BookingsController> logger) { _bookingService = bookingService; _logger = logger; }

        [HttpGet][Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetAllBookings() { var bookings = await _bookingService.GetAllBookingsAsync(); return Ok(new { success = true, data = bookings }); }

        [HttpGet("{id}")]
        public async Task<ActionResult> GetBooking(int id)
        {
            var booking = await _bookingService.GetBookingByIdAsync(id);
            if (booking == null) return NotFound(new { success = false, message = "Không tìm thấy đặt phòng" });
            if (GetCurrentUserId() != booking.MaNguoiDung && GetCurrentUserRole() != "Admin") return Forbid();
            return Ok(new { success = true, data = booking });
        }

        [HttpGet("my-bookings")]
        public async Task<ActionResult> GetMyBookings() { var bookings = await _bookingService.GetBookingsByUserAsync(GetCurrentUserId()); return Ok(new { success = true, data = bookings }); }

        [HttpGet("user/{userId}")]
        public async Task<ActionResult> GetUserBookings(int userId)
        {
            if (GetCurrentUserId() != userId && GetCurrentUserRole() != "Admin") return Forbid();
            var bookings = await _bookingService.GetBookingsByUserAsync(userId);
            return Ok(new { success = true, data = bookings });
        }

        [HttpPost]
        public async Task<ActionResult> CreateBooking(CreateDatPhongDto dto)
        {
            try
            {
                if (!ModelState.IsValid) return BadRequest(new { success = false, message = "Dữ liệu không hợp lệ" });
                var booking = await _bookingService.CreateBookingAsync(GetCurrentUserId(), dto);
                return CreatedAtAction(nameof(GetBooking), new { id = booking.MaDatPhong }, new { success = true, data = booking });
            }
            catch (ArgumentException ex) { return BadRequest(new { success = false, message = ex.Message }); }
            catch (InvalidOperationException ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> UpdateBooking(int id, UpdateDatPhongDto dto)
        {
            var existing = await _bookingService.GetBookingByIdAsync(id);
            if (existing == null) return NotFound(new { success = false, message = "Không tìm thấy đặt phòng" });
            if (GetCurrentUserId() != existing.MaNguoiDung && GetCurrentUserRole() != "Admin") return Forbid();
            var booking = await _bookingService.UpdateBookingAsync(id, dto);
            return Ok(new { success = true, data = booking });
        }

        [HttpPatch("{id}/status")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> UpdateBookingStatus(int id, [FromBody] string status)
        {
            var booking = await _bookingService.UpdateBookingStatusAsync(id, status);
            if (booking == null) return NotFound(new { success = false, message = "Không tìm thấy đặt phòng" });
            return Ok(new { success = true, data = booking });
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> CancelBooking(int id)
        {
            var existing = await _bookingService.GetBookingByIdAsync(id);
            if (existing == null) return NotFound(new { success = false, message = "Không tìm thấy đặt phòng" });
            if (GetCurrentUserId() != existing.MaNguoiDung && GetCurrentUserRole() != "Admin") return Forbid();
            var result = await _bookingService.UpdateBookingStatusAsync(id, "Cancelled");
            return Ok(new { success = true, message = "Đã hủy đặt phòng thành công" });
        }

        private int GetCurrentUserId() { var claim = User.FindFirst(ClaimTypes.NameIdentifier); return claim != null ? int.Parse(claim.Value) : 0; }
        private string GetCurrentUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? "";
    }

    public class CalculateBookingTotalDto { public DateTime CheckIn { get; set; } public DateTime CheckOut { get; set; } }
}
