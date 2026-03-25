using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [Route("api/[controller]")][ApiController][Authorize]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;
        public UsersController(IUserService userService) { _userService = userService; }

        [HttpGet][Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetAllUsers() => Ok(new { success = true, data = await _userService.GetAllUsersAsync() });

        [HttpGet("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> GetUser(int id)
        {
            var user = await _userService.GetUserByIdAsync(id);
            return user == null ? NotFound(new { success = false, message = "Không tìm thấy người dùng" }) : Ok(new { success = true, data = user });
        }

        [HttpGet("profile")]
        public async Task<ActionResult> GetCurrentUserProfile()
        {
            var user = await _userService.GetUserByIdAsync(GetCurrentUserId());
            return user == null ? NotFound(new { success = false, message = "Không tìm thấy người dùng" }) : Ok(new { success = true, data = user });
        }

        [HttpPut("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> UpdateUser(int id, UpdateUserDto dto)
        {
            try
            {
                var user = await _userService.UpdateUserAsync(id, dto);
                return user == null ? NotFound(new { success = false, message = "Không tìm thấy người dùng" }) : Ok(new { success = true, data = user });
            }
            catch (InvalidOperationException ex) { return BadRequest(new { success = false, message = ex.Message }); }
        }

        [HttpDelete("{id}")][Authorize(Roles = "Admin")]
        public async Task<ActionResult> DeleteUser(int id)
        {
            if (GetCurrentUserId() == id) return BadRequest(new { success = false, message = "Không thể xóa tài khoản của chính mình" });
            var result = await _userService.DeleteUserAsync(id);
            return result ? Ok(new { success = true, message = "Xóa người dùng thành công" }) : NotFound(new { success = false, message = "Không tìm thấy người dùng" });
        }

        private int GetCurrentUserId() { var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value; return int.TryParse(claim, out var id) ? id : 0; }
    }
}
