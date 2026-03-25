using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [ApiController][Route("api/[controller]")]
    public class RoomsController : ControllerBase
    {
        private readonly IRoomService _roomService;
        public RoomsController(IRoomService roomService) { _roomService = roomService; }

        [HttpGet]
        public async Task<ActionResult> GetAllRooms() => Ok(new { success = true, data = await _roomService.GetAllRoomsAsync() });

        [HttpGet("{id}")]
        public async Task<ActionResult> GetRoom(int id)
        {
            var room = await _roomService.GetRoomByIdAsync(id);
            return room == null ? NotFound(new { success = false, message = "Không tìm thấy phòng" }) : Ok(new { success = true, data = room });
        }

        [HttpGet("hotel/{hotelId}")]
        public async Task<ActionResult> GetRoomsByHotel(int hotelId) => Ok(new { success = true, data = await _roomService.GetRoomsByHotelAsync(hotelId) });

        [HttpGet("type/{roomTypeId}")]
        public async Task<ActionResult> GetRoomsByType(int roomTypeId) => Ok(new { success = true, data = await _roomService.GetRoomsByTypeAsync(roomTypeId) });

        [HttpGet("available")]
        public async Task<ActionResult> GetAvailableRooms([FromQuery] DateTime ngayNhanPhong, [FromQuery] DateTime ngayTraPhong, [FromQuery] int? maKhachSan = null, [FromQuery] int? maLoaiPhong = null)
        {
            var dto = new RoomAvailabilityDto { NgayNhanPhong = ngayNhanPhong, NgayTraPhong = ngayTraPhong, MaKhachSan = maKhachSan, MaLoaiPhong = maLoaiPhong };
            return Ok(new { success = true, data = await _roomService.GetAvailableRoomsAsync(dto) });
        }

        [HttpPost][Authorize(Roles = "Admin")]
        public async Task<ActionResult> CreateRoom(CreatePhongDto dto)
        {
            var room = await _roomService.CreateRoomAsync(dto);
            return CreatedAtAction(nameof(GetRoom), new { id = room.MaPhong }, new { success = true, data = room });
        }

        [HttpPut("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> UpdateRoom(int id, UpdatePhongDto dto)
        {
            var room = await _roomService.UpdateRoomAsync(id, dto);
            return room == null ? NotFound(new { success = false, message = "Không tìm thấy phòng" }) : Ok(new { success = true, data = room });
        }

        [HttpDelete("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> DeleteRoom(int id)
        {
            var result = await _roomService.DeleteRoomAsync(id);
            return result ? Ok(new { success = true, message = "Xóa phòng thành công" }) : NotFound(new { success = false, message = "Không tìm thấy phòng" });
        }
    }
}
