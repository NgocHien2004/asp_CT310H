using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;

namespace HotelBooking.API.Controllers
{
    [ApiController][Route("api/[controller]")][Authorize]
    public class HotelsController : ControllerBase
    {
        private readonly string _connectionString;
        public HotelsController(IConfiguration configuration) { _connectionString = configuration.GetConnectionString("DefaultConnection")!; }

        [HttpGet][AllowAnonymous]
        public async Task<IActionResult> GetHotels()
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                await connection.OpenAsync();
                var query = @"SELECT ks.ma_khach_san, ks.ten_khach_san, ks.dia_chi, ks.thanh_pho, ks.mo_ta, ks.danh_gia_trung_binh, ks.ngay_tao, MIN(lp.gia_mot_dem) as gia_phong_thap_nhat FROM KhachSan ks LEFT JOIN LoaiPhong lp ON ks.ma_khach_san = lp.ma_khach_san GROUP BY ks.ma_khach_san, ks.ten_khach_san, ks.dia_chi, ks.thanh_pho, ks.mo_ta, ks.danh_gia_trung_binh, ks.ngay_tao ORDER BY ks.ngay_tao DESC";
                using var command = new SqlCommand(query, connection);
                var hotels = new List<Dictionary<string, object?>>();
                using var reader = await command.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    int c0 = reader.GetOrdinal("ma_khach_san");
                    int c1 = reader.GetOrdinal("ten_khach_san");
                    int c2 = reader.GetOrdinal("dia_chi");
                    int c3 = reader.GetOrdinal("thanh_pho");
                    int c4 = reader.GetOrdinal("mo_ta");
                    int c5 = reader.GetOrdinal("danh_gia_trung_binh");
                    int c6 = reader.GetOrdinal("ngay_tao");
                    int c7 = reader.GetOrdinal("gia_phong_thap_nhat");
                    hotels.Add(new Dictionary<string, object?> {
                        ["maKhachSan"] = reader.GetInt32(c0),
                        ["tenKhachSan"] = reader.GetString(c1),
                        ["diaChi"] = reader.GetString(c2),
                        ["thanhPho"] = reader.IsDBNull(c3) ? null : reader.GetString(c3),
                        ["moTa"] = reader.IsDBNull(c4) ? null : reader.GetString(c4),
                        ["danhGiaTrungBinh"] = reader.GetDecimal(c5),
                        ["ngayTao"] = reader.GetDateTime(c6),
                        ["giaPhongThapNhat"] = reader.IsDBNull(c7) ? null : reader.GetDecimal(c7)
                    });
                }
                reader.Close();
                foreach (var hotel in hotels)
                {
                    var images = await GetHotelImages((int)hotel["maKhachSan"]!, connection);
                    hotel["hinhAnhs"] = images;
                }
                return Ok(new { success = true, data = hotels });
            }
            catch (Exception ex) { return StatusCode(500, new { success = false, message = ex.Message }); }
        }

        [HttpGet("{id}")][AllowAnonymous]
        public async Task<IActionResult> GetHotelById(int id)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                await connection.OpenAsync();
                using var command = new SqlCommand("SELECT ks.ma_khach_san, ks.ten_khach_san, ks.dia_chi, ks.thanh_pho, ks.mo_ta, ks.danh_gia_trung_binh, ks.ngay_tao FROM KhachSan ks WHERE ks.ma_khach_san = @Id", connection);
                command.Parameters.AddWithValue("@Id", id);
                using var reader = await command.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { success = false, message = "Khách sạn không tồn tại" });
                int c0 = reader.GetOrdinal("ma_khach_san");
                int c1 = reader.GetOrdinal("ten_khach_san");
                int c2 = reader.GetOrdinal("dia_chi");
                int c3 = reader.GetOrdinal("thanh_pho");
                int c4 = reader.GetOrdinal("mo_ta");
                int c5 = reader.GetOrdinal("danh_gia_trung_binh");
                int c6 = reader.GetOrdinal("ngay_tao");
                var hotel = new {
                    maKhachSan = reader.GetInt32(c0), tenKhachSan = reader.GetString(c1),
                    diaChi = reader.GetString(c2),
                    thanhPho = reader.IsDBNull(c3) ? null : reader.GetString(c3),
                    moTa = reader.IsDBNull(c4) ? null : reader.GetString(c4),
                    danhGiaTrungBinh = reader.GetDecimal(c5), ngayTao = reader.GetDateTime(c6)
                };
                reader.Close();
                var images = await GetHotelImages(id, connection);
                var roomTypes = new List<object>();
                using var roomCmd = new SqlCommand("SELECT lp.ma_loai_phong, lp.ten_loai_phong, lp.gia_mot_dem, lp.suc_chua, lp.mo_ta FROM LoaiPhong lp WHERE lp.ma_khach_san = @HotelId", connection);
                roomCmd.Parameters.AddWithValue("@HotelId", id);
                using var roomReader = await roomCmd.ExecuteReaderAsync();
                while (await roomReader.ReadAsync())
                {
                    int r0 = roomReader.GetOrdinal("ma_loai_phong");
                    int r1 = roomReader.GetOrdinal("ten_loai_phong");
                    int r2 = roomReader.GetOrdinal("gia_mot_dem");
                    int r3 = roomReader.GetOrdinal("suc_chua");
                    int r4 = roomReader.GetOrdinal("mo_ta");
                    roomTypes.Add(new {
                        maLoaiPhong = roomReader.GetInt32(r0), tenLoaiPhong = roomReader.GetString(r1),
                        giaMotDem = roomReader.GetDecimal(r2), sucChua = roomReader.GetInt32(r3),
                        moTa = roomReader.IsDBNull(r4) ? null : roomReader.GetString(r4)
                    });
                }
                return Ok(new { success = true, data = new { hotel.maKhachSan, hotel.tenKhachSan, hotel.diaChi, hotel.thanhPho, hotel.moTa, hotel.danhGiaTrungBinh, hotel.ngayTao, hinhAnhs = images, loaiPhongs = roomTypes } });
            }
            catch (Exception ex) { return StatusCode(500, new { success = false, message = ex.Message }); }
        }

        [HttpPost]
        public async Task<IActionResult> CreateHotel([FromBody] CreateHotelRequest request)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                await connection.OpenAsync();
                using var command = new SqlCommand("INSERT INTO KhachSan (ten_khach_san, dia_chi, thanh_pho, mo_ta, danh_gia_trung_binh, ngay_tao) VALUES (@TenKhachSan, @DiaChi, @ThanhPho, @MoTa, @DanhGiaTrungBinh, @NgayTao); SELECT SCOPE_IDENTITY();", connection);
                command.Parameters.AddWithValue("@TenKhachSan", request.TenKhachSan);
                command.Parameters.AddWithValue("@DiaChi", request.DiaChi);
                command.Parameters.AddWithValue("@ThanhPho", (object?)request.ThanhPho ?? DBNull.Value);
                command.Parameters.AddWithValue("@MoTa", (object?)request.MoTa ?? DBNull.Value);
                command.Parameters.AddWithValue("@DanhGiaTrungBinh", request.DanhGiaTrungBinh);
                command.Parameters.AddWithValue("@NgayTao", DateTime.Now);
                var hotelId = await command.ExecuteScalarAsync();
                return Ok(new { success = true, message = "Tạo khách sạn thành công", data = new { maKhachSan = Convert.ToInt32(hotelId) } });
            }
            catch (Exception ex) { return StatusCode(500, new { success = false, message = ex.Message }); }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateHotel(int id, [FromBody] UpdateHotelRequest request)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                await connection.OpenAsync();
                using var command = new SqlCommand("UPDATE KhachSan SET ten_khach_san=@TenKhachSan, dia_chi=@DiaChi, thanh_pho=@ThanhPho, mo_ta=@MoTa, danh_gia_trung_binh=@DanhGiaTrungBinh WHERE ma_khach_san=@Id", connection);
                command.Parameters.AddWithValue("@Id", id);
                command.Parameters.AddWithValue("@TenKhachSan", request.TenKhachSan);
                command.Parameters.AddWithValue("@DiaChi", request.DiaChi);
                command.Parameters.AddWithValue("@ThanhPho", (object?)request.ThanhPho ?? DBNull.Value);
                command.Parameters.AddWithValue("@MoTa", (object?)request.MoTa ?? DBNull.Value);
                command.Parameters.AddWithValue("@DanhGiaTrungBinh", request.DanhGiaTrungBinh);
                var rows = await command.ExecuteNonQueryAsync();
                return rows > 0 ? Ok(new { success = true, message = "Cập nhật thành công" }) : NotFound(new { success = false, message = "Khách sạn không tồn tại" });
            }
            catch (Exception ex) { return StatusCode(500, new { success = false, message = ex.Message }); }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteHotel(int id)
        {
            try
            {
                using var connection = new SqlConnection(_connectionString);
                await connection.OpenAsync();
                using var transaction = connection.BeginTransaction();
                try
                {
                    foreach (var sql in new[] { "DELETE FROM DanhGia WHERE ma_khach_san=@Id", "DELETE FROM HinhAnhKhachSan WHERE ma_khach_san=@Id", "DELETE FROM LoaiPhong WHERE ma_khach_san=@Id" })
                    { using var cmd = new SqlCommand(sql, connection, transaction); cmd.Parameters.AddWithValue("@Id", id); await cmd.ExecuteNonQueryAsync(); }
                    using var delCmd = new SqlCommand("DELETE FROM KhachSan WHERE ma_khach_san=@Id", connection, transaction);
                    delCmd.Parameters.AddWithValue("@Id", id);
                    var rows = await delCmd.ExecuteNonQueryAsync();
                    if (rows > 0) { transaction.Commit(); return Ok(new { success = true, message = "Xóa thành công" }); }
                    transaction.Rollback(); return NotFound(new { success = false, message = "Khách sạn không tồn tại" });
                }
                catch { transaction.Rollback(); throw; }
            }
            catch (Exception ex) { return StatusCode(500, new { success = false, message = ex.Message }); }
        }

        private async Task<List<object>> GetHotelImages(int hotelId, SqlConnection connection)
        {
            var images = new List<object>();
            using var cmd = new SqlCommand("SELECT ma_anh, duong_dan_anh, mo_ta FROM HinhAnhKhachSan WHERE ma_khach_san=@HotelId ORDER BY ma_anh", connection);
            cmd.Parameters.AddWithValue("@HotelId", hotelId);
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                int c0 = reader.GetOrdinal("ma_anh");
                int c1 = reader.GetOrdinal("duong_dan_anh");
                int c2 = reader.GetOrdinal("mo_ta");
                images.Add(new {
                    maAnh = reader.GetInt32(c0),
                    duongDanAnh = reader.GetString(c1),
                    moTa = reader.IsDBNull(c2) ? null : reader.GetString(c2)
                });
            }
            return images;
        }
    }

    public class CreateHotelRequest { public string TenKhachSan { get; set; } = ""; public string DiaChi { get; set; } = ""; public string? ThanhPho { get; set; } public string? MoTa { get; set; } public decimal DanhGiaTrungBinh { get; set; } = 4.0m; }
    public class UpdateHotelRequest { public string TenKhachSan { get; set; } = ""; public string DiaChi { get; set; } = ""; public string? ThanhPho { get; set; } public string? MoTa { get; set; } public decimal DanhGiaTrungBinh { get; set; } }
}
