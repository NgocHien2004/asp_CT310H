using Microsoft.EntityFrameworkCore;
using AutoMapper;
using HotelBooking.API.Data;
using HotelBooking.API.DTOs;
using HotelBooking.API.Models;
using HotelBooking.API.Services.Interfaces;

namespace HotelBooking.API.Services.Implementations
{
    public class HotelService : IHotelService
    {
        private readonly HotelBookingContext _context;
        private readonly IMapper _mapper;
        public HotelService(HotelBookingContext context, IMapper mapper) { _context = context; _mapper = mapper; }

        public async Task<IEnumerable<KhachSanDto>> GetAllHotelsAsync()
        {
            var hotels = await _context.KhachSans.Include(h => h.HinhAnhKhachSans).Include(h => h.LoaiPhongs).OrderBy(h => h.TenKhachSan).ToListAsync();
            var dtos = _mapper.Map<IEnumerable<KhachSanDto>>(hotels);
            foreach (var dto in dtos)
                if (dto.LoaiPhongs?.Any() == true) dto.GiaPhongThapNhat = dto.LoaiPhongs.Min(lp => lp.GiaMotDem);
            return dtos;
        }

        public async Task<KhachSanDto?> GetHotelByIdAsync(int id)
        {
            var hotel = await _context.KhachSans.Include(h => h.HinhAnhKhachSans).Include(h => h.LoaiPhongs).ThenInclude(lt => lt.Phongs).FirstOrDefaultAsync(h => h.MaKhachSan == id);
            if (hotel == null) return null;
            var dto = _mapper.Map<KhachSanDto>(hotel);
            if (dto.LoaiPhongs?.Any() == true) dto.GiaPhongThapNhat = dto.LoaiPhongs.Min(lp => lp.GiaMotDem);
            return dto;
        }

        public async Task<IEnumerable<KhachSanDto>> SearchHotelsAsync(string? searchTerm, string? city)
        {
            var query = _context.KhachSans.Include(h => h.HinhAnhKhachSans).Include(h => h.LoaiPhongs).AsQueryable();
            if (!string.IsNullOrWhiteSpace(searchTerm)) query = query.Where(h => h.TenKhachSan.Contains(searchTerm) || h.DiaChi.Contains(searchTerm));
            if (!string.IsNullOrWhiteSpace(city)) query = query.Where(h => h.ThanhPho != null && h.ThanhPho.Contains(city));
            var hotels = await query.OrderBy(h => h.TenKhachSan).ToListAsync();
            var dtos = _mapper.Map<IEnumerable<KhachSanDto>>(hotels);
            foreach (var dto in dtos)
                if (dto.LoaiPhongs?.Any() == true) dto.GiaPhongThapNhat = dto.LoaiPhongs.Min(lp => lp.GiaMotDem);
            return dtos;
        }

        public async Task<KhachSanDto> CreateHotelAsync(CreateKhachSanDto createHotelDto)
        {
            var hotel = _mapper.Map<KhachSan>(createHotelDto);
            _context.KhachSans.Add(hotel);
            await _context.SaveChangesAsync();
            return await GetHotelByIdAsync(hotel.MaKhachSan) ?? throw new InvalidOperationException("Không thể tạo khách sạn");
        }

        public async Task<KhachSanDto?> UpdateHotelAsync(int id, UpdateKhachSanDto updateHotelDto)
        {
            var existing = await _context.KhachSans.FindAsync(id);
            if (existing == null) return null;
            _mapper.Map(updateHotelDto, existing);
            await _context.SaveChangesAsync();
            return await GetHotelByIdAsync(id);
        }

        public async Task<bool> DeleteHotelAsync(int id)
        {
            var hotel = await _context.KhachSans.FindAsync(id);
            if (hotel == null) return false;
            _context.KhachSans.Remove(hotel);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<HinhAnhKhachSanDto> AddHotelImageAsync(CreateHinhAnhKhachSanDto dto)
        {
            var image = _mapper.Map<HinhAnhKhachSan>(dto);
            _context.HinhAnhKhachSans.Add(image);
            await _context.SaveChangesAsync();
            return _mapper.Map<HinhAnhKhachSanDto>(image);
        }

        public async Task<bool> DeleteHotelImageAsync(int imageId)
        {
            var image = await _context.HinhAnhKhachSans.FindAsync(imageId);
            if (image == null) return false;
            _context.HinhAnhKhachSans.Remove(image);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<IEnumerable<HinhAnhKhachSanDto>> GetHotelImagesAsync(int hotelId)
        {
            var images = await _context.HinhAnhKhachSans.Where(img => img.MaKhachSan == hotelId).ToListAsync();
            return _mapper.Map<IEnumerable<HinhAnhKhachSanDto>>(images);
        }

        public async Task<IEnumerable<string>> GetAvailableCitiesAsync()
        {
            return await _context.KhachSans.Where(h => !string.IsNullOrEmpty(h.ThanhPho)).Select(h => h.ThanhPho!).Distinct().OrderBy(c => c).ToListAsync();
        }
    }
}
