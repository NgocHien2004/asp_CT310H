using Microsoft.EntityFrameworkCore;
using AutoMapper;
using HotelBooking.API.Data;
using HotelBooking.API.DTOs;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Services.Implementations
{
    public class UserService : IUserService
    {
        private readonly HotelBookingContext _context;
        private readonly IMapper _mapper;
        public UserService(HotelBookingContext context, IMapper mapper) { _context = context; _mapper = mapper; }

        public async Task<IEnumerable<UserDto>> GetAllUsersAsync() => _mapper.Map<IEnumerable<UserDto>>(await _context.NguoiDungs.ToListAsync());
        public async Task<UserDto?> GetUserByIdAsync(int id) { var u = await _context.NguoiDungs.FindAsync(id); return u == null ? null : _mapper.Map<UserDto>(u); }
        public async Task<UserDto?> GetUserByEmailAsync(string email) { var u = await _context.NguoiDungs.FirstOrDefaultAsync(u => u.Email == email); return u == null ? null : _mapper.Map<UserDto>(u); }

        public async Task<UserDto?> UpdateUserAsync(int id, UpdateUserDto dto)
        {
            var user = await _context.NguoiDungs.FindAsync(id);
            if (user == null) return null;
            if (user.Email != dto.Email && await _context.NguoiDungs.AnyAsync(u => u.Email == dto.Email && u.MaNguoiDung != id))
                throw new InvalidOperationException("Email đã tồn tại.");
            user.HoTen = dto.HoTen; user.Email = dto.Email; user.SoDienThoai = dto.SoDienThoai; user.VaiTro = dto.VaiTro;
            if (!string.IsNullOrEmpty(dto.MatKhau)) user.MatKhau = BCrypt.Net.BCrypt.HashPassword(dto.MatKhau);
            await _context.SaveChangesAsync();
            return _mapper.Map<UserDto>(user);
        }

        public async Task<UserDto?> UpdateUserAsync(int id, UserDto dto)
        {
            var user = await _context.NguoiDungs.FindAsync(id);
            if (user == null) return null;
            if (user.Email != dto.Email && await _context.NguoiDungs.AnyAsync(u => u.Email == dto.Email && u.MaNguoiDung != id))
                throw new InvalidOperationException("Email đã tồn tại.");
            user.HoTen = dto.HoTen; user.Email = dto.Email; user.SoDienThoai = dto.SoDienThoai; user.VaiTro = dto.VaiTro;
            await _context.SaveChangesAsync();
            return _mapper.Map<UserDto>(user);
        }

        public async Task<bool> DeleteUserAsync(int id)
        {
            var user = await _context.NguoiDungs.FindAsync(id);
            if (user == null) return false;
            _context.NguoiDungs.Remove(user);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ChangePasswordAsync(int userId, string currentPassword, string newPassword)
        {
            var user = await _context.NguoiDungs.FindAsync(userId);
            if (user == null || !BCrypt.Net.BCrypt.Verify(currentPassword, user.MatKhau)) return false;
            user.MatKhau = BCrypt.Net.BCrypt.HashPassword(newPassword);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
