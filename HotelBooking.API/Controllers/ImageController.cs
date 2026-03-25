using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace HotelBooking.API.Controllers
{
    [ApiController][Route("api/hotels")][Authorize]
    public class ImageController : ControllerBase
    {
        private readonly IWebHostEnvironment _env;
        private readonly IConfiguration _configuration;
        public ImageController(IWebHostEnvironment env, IConfiguration configuration) { _env = env; _configuration = configuration; }

        [HttpPost("{hotelId}/images")]
        public async Task<IActionResult> UploadHotelImages(int hotelId, [FromForm] List<IFormFile> images)
        {
            if (images == null || !images.Any()) return BadRequest(new { success = false, message = "Không có ảnh nào được chọn" });
            using var connection = new SqlConnection(_configuration.GetConnectionString("DefaultConnection"));
            await connection.OpenAsync();
            using var checkCmd = new SqlCommand("SELECT COUNT(*) FROM KhachSan WHERE ma_khach_san = @HotelId", connection);
            checkCmd.Parameters.AddWithValue("@HotelId", hotelId);
            if ((int)(await checkCmd.ExecuteScalarAsync())! == 0) return NotFound(new { success = false, message = "Khách sạn không tồn tại" });
            var uploadsFolder = Path.Combine(_env.WebRootPath, "uploads", "hotels");
            if (!Directory.Exists(uploadsFolder)) Directory.CreateDirectory(uploadsFolder);
            var uploadedFiles = new List<object>();
            foreach (var image in images.Where(i => i.Length > 0))
            {
                var fileName = $"{hotelId}_{Guid.NewGuid()}{Path.GetExtension(image.FileName)}";
                var filePath = Path.Combine(uploadsFolder, fileName);
                var relativePath = $"/uploads/hotels/{fileName}";
                using (var stream = new FileStream(filePath, FileMode.Create)) await image.CopyToAsync(stream);
                using var insertCmd = new SqlCommand("INSERT INTO HinhAnhKhachSan (ma_khach_san, duong_dan_anh, mo_ta) VALUES (@HotelId, @ImagePath, @Description); SELECT SCOPE_IDENTITY();", connection);
                insertCmd.Parameters.AddWithValue("@HotelId", hotelId);
                insertCmd.Parameters.AddWithValue("@ImagePath", relativePath);
                insertCmd.Parameters.AddWithValue("@Description", image.FileName);
                var imageId = await insertCmd.ExecuteScalarAsync();
                uploadedFiles.Add(new { id = Convert.ToInt32(imageId), path = relativePath, originalName = image.FileName });
            }
            return Ok(new { success = true, message = "Upload ảnh thành công", data = uploadedFiles, count = uploadedFiles.Count });
        }

        [HttpGet("{hotelId}/images")]
        public async Task<IActionResult> GetHotelImages(int hotelId)
        {
            using var connection = new SqlConnection(_configuration.GetConnectionString("DefaultConnection"));
            await connection.OpenAsync();
            using var command = new SqlCommand("SELECT ma_anh, ma_khach_san, duong_dan_anh, mo_ta FROM HinhAnhKhachSan WHERE ma_khach_san = @HotelId ORDER BY ma_anh", connection);
            command.Parameters.AddWithValue("@HotelId", hotelId);
            var images = new List<object>();
            using var reader = await command.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                int c0 = reader.GetOrdinal("ma_anh");
                int c1 = reader.GetOrdinal("ma_khach_san");
                int c2 = reader.GetOrdinal("duong_dan_anh");
                int c3 = reader.GetOrdinal("mo_ta");
                images.Add(new {
                    maAnh = reader.GetInt32(c0),
                    maKhachSan = reader.GetInt32(c1),
                    duongDanAnh = reader.GetString(c2),
                    moTa = reader.IsDBNull(c3) ? null : reader.GetString(c3)
                });
            }
            return Ok(new { success = true, data = images });
        }

        [HttpDelete("{hotelId}/images")]
        public async Task<IActionResult> DeleteHotelImage(int hotelId, [FromBody] DeleteImageRequest request)
        {
            if (string.IsNullOrEmpty(request.ImagePath)) return BadRequest(new { success = false, message = "Đường dẫn ảnh không hợp lệ" });
            using var connection = new SqlConnection(_configuration.GetConnectionString("DefaultConnection"));
            await connection.OpenAsync();
            using var deleteCmd = new SqlCommand("DELETE FROM HinhAnhKhachSan WHERE ma_khach_san = @HotelId AND duong_dan_anh = @ImagePath", connection);
            deleteCmd.Parameters.AddWithValue("@HotelId", hotelId);
            deleteCmd.Parameters.AddWithValue("@ImagePath", request.ImagePath);
            var rows = await deleteCmd.ExecuteNonQueryAsync();
            if (rows > 0)
            {
                var fullPath = Path.Combine(_env.WebRootPath, request.ImagePath.TrimStart('/'));
                if (System.IO.File.Exists(fullPath)) System.IO.File.Delete(fullPath);
                return Ok(new { success = true, message = "Xóa ảnh thành công" });
            }
            return NotFound(new { success = false, message = "Không tìm thấy ảnh" });
        }
    }

    public class DeleteImageRequest { public string ImagePath { get; set; } = ""; }
}
