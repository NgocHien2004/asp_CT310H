using Microsoft.EntityFrameworkCore;
using AutoMapper;
using HotelBooking.API.Data;
using HotelBooking.API.DTOs;
using HotelBooking.API.Models;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Services.Implementations
{
    public class RoomService : IRoomService
    {
        private readonly HotelBookingContext _context;
        private readonly IMapper _mapper;
        public RoomService(HotelBookingContext context, IMapper mapper) { _context = context; _mapper = mapper; }

        public async Task<IEnumerable<LoaiPhongDto>> GetAllRoomTypesAsync() =>
            _mapper.Map<IEnumerable<LoaiPhongDto>>(await _context.LoaiPhongs.Include(rt => rt.KhachSan).Include(rt => rt.Phongs).ToListAsync());

        public async Task<LoaiPhongDto?> GetRoomTypeByIdAsync(int id)
        {
            var rt = await _context.LoaiPhongs.Include(r => r.KhachSan).Include(r => r.Phongs).FirstOrDefaultAsync(r => r.MaLoaiPhong == id);
            return rt == null ? null : _mapper.Map<LoaiPhongDto>(rt);
        }

        public async Task<IEnumerable<LoaiPhongDto>> GetRoomTypesByHotelAsync(int hotelId) =>
            _mapper.Map<IEnumerable<LoaiPhongDto>>(await _context.LoaiPhongs.Include(r => r.KhachSan).Include(r => r.Phongs).Where(r => r.MaKhachSan == hotelId).ToListAsync());

        public async Task<LoaiPhongDto> CreateRoomTypeAsync(CreateLoaiPhongDto dto)
        {
            var rt = _mapper.Map<LoaiPhong>(dto);
            _context.LoaiPhongs.Add(rt);
            await _context.SaveChangesAsync();
            return await GetRoomTypeByIdAsync(rt.MaLoaiPhong) ?? throw new InvalidOperationException();
        }

        public async Task<LoaiPhongDto?> UpdateRoomTypeAsync(int id, UpdateLoaiPhongDto dto)
        {
            var existing = await _context.LoaiPhongs.FindAsync(id);
            if (existing == null) return null;
            _mapper.Map(dto, existing);
            await _context.SaveChangesAsync();
            return await GetRoomTypeByIdAsync(id);
        }

        public async Task<bool> DeleteRoomTypeAsync(int id)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var rt = await _context.LoaiPhongs.FindAsync(id);
                if (rt == null) return false;
                var roomIds = await _context.Phongs.Where(r => r.MaLoaiPhong == id).Select(r => r.MaPhong).ToListAsync();
                if (roomIds.Any())
                {
                    var bookings = await _context.DatPhongs.Where(b => roomIds.Contains(b.MaPhong)).ToListAsync();
                    if (bookings.Any()) _context.DatPhongs.RemoveRange(bookings);
                    var rooms = await _context.Phongs.Where(r => r.MaLoaiPhong == id).ToListAsync();
                    _context.Phongs.RemoveRange(rooms);
                }
                _context.LoaiPhongs.Remove(rt);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
                return true;
            }
            catch { await transaction.RollbackAsync(); throw; }
        }

        public async Task<IEnumerable<PhongDto>> GetAllRoomsAsync() =>
            _mapper.Map<IEnumerable<PhongDto>>(await _context.Phongs.Include(r => r.LoaiPhong).ToListAsync());

        public async Task<PhongDto?> GetRoomByIdAsync(int id)
        {
            var room = await _context.Phongs.Include(r => r.LoaiPhong).FirstOrDefaultAsync(r => r.MaPhong == id);
            return room == null ? null : _mapper.Map<PhongDto>(room);
        }

        public async Task<IEnumerable<PhongDto>> GetRoomsByTypeAsync(int roomTypeId) =>
            _mapper.Map<IEnumerable<PhongDto>>(await _context.Phongs.Include(r => r.LoaiPhong).Where(r => r.MaLoaiPhong == roomTypeId).OrderBy(r => r.SoPhong).ToListAsync());

        public async Task<IEnumerable<PhongDto>> GetRoomsByHotelAsync(int hotelId) =>
            _mapper.Map<IEnumerable<PhongDto>>(await _context.Phongs.Include(r => r.LoaiPhong).Where(r => r.LoaiPhong.MaKhachSan == hotelId).OrderBy(r => r.SoPhong).ToListAsync());

        public async Task<PhongDto> CreateRoomAsync(CreatePhongDto dto)
        {
            var room = _mapper.Map<Phong>(dto);
            _context.Phongs.Add(room);
            await _context.SaveChangesAsync();
            return await GetRoomByIdAsync(room.MaPhong) ?? throw new InvalidOperationException();
        }

        public async Task<PhongDto?> UpdateRoomAsync(int id, UpdatePhongDto dto)
        {
            var existing = await _context.Phongs.FindAsync(id);
            if (existing == null) return null;
            _mapper.Map(dto, existing);
            await _context.SaveChangesAsync();
            return await GetRoomByIdAsync(id);
        }

        public async Task<bool> DeleteRoomAsync(int id)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                var room = await _context.Phongs.FindAsync(id);
                if (room == null) return false;
                var bookings = await _context.DatPhongs.Where(b => b.MaPhong == id).ToListAsync();
                if (bookings.Any()) _context.DatPhongs.RemoveRange(bookings);
                _context.Phongs.Remove(room);
                await _context.SaveChangesAsync();
                await transaction.CommitAsync();
                return true;
            }
            catch { await transaction.RollbackAsync(); throw; }
        }

        public async Task<IEnumerable<PhongDto>> GetAvailableRoomsAsync(RoomAvailabilityDto dto)
        {
            var query = _context.Phongs.Include(r => r.LoaiPhong).ThenInclude(rt => rt.KhachSan).Where(r => r.TrangThai == "Available").AsQueryable();
            if (dto.MaKhachSan.HasValue) query = query.Where(r => r.LoaiPhong.MaKhachSan == dto.MaKhachSan.Value);
            if (dto.MaLoaiPhong.HasValue) query = query.Where(r => r.MaLoaiPhong == dto.MaLoaiPhong.Value);
            var unavailable = await _context.DatPhongs.Where(b => b.TrangThai != "Cancelled" && b.NgayNhanPhong <= dto.NgayTraPhong && b.NgayTraPhong >= dto.NgayNhanPhong).Select(b => b.MaPhong).ToListAsync();
            query = query.Where(r => !unavailable.Contains(r.MaPhong));
            return _mapper.Map<IEnumerable<PhongDto>>(await query.OrderBy(r => r.SoPhong).ToListAsync());
        }

        public async Task<bool> IsRoomAvailableAsync(int roomId, DateTime checkIn, DateTime checkOut) => await IsRoomAvailableAsync(roomId, checkIn, checkOut, null);

        public async Task<bool> IsRoomAvailableAsync(int roomId, DateTime checkIn, DateTime checkOut, int? excludeBookingId)
        {
            var room = await _context.Phongs.FindAsync(roomId);
            if (room == null || room.TrangThai != "Available") return false;
            var query = _context.DatPhongs.Where(b => b.MaPhong == roomId && b.TrangThai != "Cancelled");
            if (excludeBookingId.HasValue) query = query.Where(b => b.MaDatPhong != excludeBookingId.Value);
            return !await query.AnyAsync(b => b.NgayNhanPhong < checkOut && b.NgayTraPhong > checkIn);
        }
    }
}
