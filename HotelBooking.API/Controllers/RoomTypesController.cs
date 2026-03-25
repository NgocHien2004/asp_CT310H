using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [ApiController][Route("api/[controller]")]
    public class RoomTypesController : ControllerBase
    {
        private readonly IRoomService _roomService;
        public RoomTypesController(IRoomService roomService) { _roomService = roomService; }

        [HttpGet]
        public async Task<ActionResult> GetAllRoomTypes() => Ok(new { success = true, data = await _roomService.GetAllRoomTypesAsync() });

        [HttpGet("{id}")]
        public async Task<ActionResult> GetRoomType(int id)
        {
            var rt = await _roomService.GetRoomTypeByIdAsync(id);
            return rt == null ? NotFound(new { success = false, message = "Không tìm thấy loại phòng" }) : Ok(new { success = true, data = rt });
        }

        [HttpGet("hotel/{hotelId}")]
        public async Task<ActionResult> GetRoomTypesByHotel(int hotelId) => Ok(new { success = true, data = await _roomService.GetRoomTypesByHotelAsync(hotelId) });

        [HttpPost][Authorize(Roles = "Admin")]
        public async Task<ActionResult> CreateRoomType(CreateLoaiPhongDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(new { success = false, message = "Dữ liệu không hợp lệ" });
            var rt = await _roomService.CreateRoomTypeAsync(dto);
            return CreatedAtAction(nameof(GetRoomType), new { id = rt.MaLoaiPhong }, new { success = true, data = rt });
        }

        [HttpPut("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> UpdateRoomType(int id, UpdateLoaiPhongDto dto)
        {
            var rt = await _roomService.UpdateRoomTypeAsync(id, dto);
            return rt == null ? NotFound(new { success = false, message = "Không tìm thấy loại phòng" }) : Ok(new { success = true, data = rt });
        }

        [HttpDelete("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> DeleteRoomType(int id)
        {
            var result = await _roomService.DeleteRoomTypeAsync(id);
            return result ? Ok(new { success = true, message = "Xóa loại phòng thành công" }) : NotFound(new { success = false, message = "Không tìm thấy loại phòng" });
        }
    }
}
