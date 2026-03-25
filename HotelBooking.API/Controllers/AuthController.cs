using Microsoft.AspNetCore.Mvc;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Controllers
{
    [ApiController][Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        public AuthController(IAuthService authService) { _authService = authService; }

        [HttpPost("login")]
        public async Task<ActionResult> Login(LoginDto loginDto)
        {
            if (!ModelState.IsValid) return BadRequest(new { success = false, message = "Dữ liệu không hợp lệ" });
            var result = await _authService.LoginAsync(loginDto);
            if (result == null) return Ok(new { success = false, message = "Email hoặc mật khẩu không đúng" });
            return Ok(new { success = true, data = new { token = result.Token, user = result.User } });
        }

        [HttpPost("register")]
        public async Task<ActionResult> Register(RegisterDto registerDto)
        {
            if (!ModelState.IsValid) return BadRequest(new { success = false, message = "Dữ liệu không hợp lệ" });
            var result = await _authService.RegisterAsync(registerDto);
            if (result == null) return Ok(new { success = false, message = "Email đã tồn tại" });
            return Ok(new { success = true, data = new { token = result.Token, user = result.User } });
        }

        [HttpGet("check-email/{email}")]
        public async Task<ActionResult> CheckEmailExists(string email)
        {
            var exists = await _authService.UserExistsAsync(email);
            return Ok(new { success = true, exists });
        }
    }
}
