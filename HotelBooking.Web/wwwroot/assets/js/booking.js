let currentHotelId = null, currentRoomTypeId = null, currentRoomId = null, currentRoomType = null, currentHotel = null;
document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated()) { window.location.href = "login.html"; return; }
    const p = new URLSearchParams(window.location.search);
    currentHotelId = p.get("hotel"); currentRoomTypeId = p.get("roomType"); currentRoomId = p.get("room");
    if (!currentHotelId || !currentRoomTypeId) { showAlert("Thông tin không hợp lệ", "danger"); setTimeout(() => window.location.href = "index.html", 2000); return; }
    setMinimumDates(); loadBookingData();
    document.getElementById("checkInDate").addEventListener("change", calculateTotal);
    document.getElementById("checkOutDate").addEventListener("change", calculateTotal);
    document.getElementById("bookingForm").addEventListener("submit", submitBooking);
});
function setMinimumDates() {
    const today = new Date().toISOString().split("T")[0];
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById("checkInDate").min = today; document.getElementById("checkInDate").value = today;
    document.getElementById("checkOutDate").min = tomorrow.toISOString().split("T")[0]; document.getElementById("checkOutDate").value = tomorrow.toISOString().split("T")[0];
}
async function loadBookingData() {
    try {
        const hotelRes = await apiCall(`/api/hotels/${currentHotelId}`, "GET");
        if (hotelRes.success) { currentHotel = hotelRes.data; document.getElementById("hotelName").textContent = currentHotel.tenKhachSan; document.getElementById("hotelAddress").textContent = currentHotel.diaChi; }
        const rtRes = await apiCall(`/api/roomtypes/${currentRoomTypeId}`, "GET");
        if (rtRes.success) { currentRoomType = rtRes.data; document.getElementById("roomTypeName").textContent = currentRoomType.tenLoaiPhong; document.getElementById("roomPrice").textContent = formatCurrency(currentRoomType.giaMotDem); document.getElementById("roomCapacity").textContent = `${currentRoomType.sucChua} người`; if (currentRoomType.moTa) document.getElementById("roomDescription").textContent = currentRoomType.moTa; calculateTotal(); }
    } catch (error) { showAlert("Không thể tải thông tin đặt phòng", "danger"); setTimeout(() => window.location.href = "index.html", 2000); }
}
function calculateTotal() {
    const checkIn = document.getElementById("checkInDate").value, checkOut = document.getElementById("checkOutDate").value;
    if (!checkIn || !checkOut || !currentRoomType) { document.getElementById("totalPrice").textContent = "0 VNĐ"; document.getElementById("numberOfNights").textContent = "0"; return; }
    const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / (1000*60*60*24));
    if (nights <= 0) { document.getElementById("totalPrice").textContent = "0 VNĐ"; document.getElementById("numberOfNights").textContent = "0"; return; }
    document.getElementById("numberOfNights").textContent = nights;
    document.getElementById("totalPrice").textContent = formatCurrency(nights * currentRoomType.giaMotDem);
}
async function submitBooking(event) {
    event.preventDefault();
    const checkIn = document.getElementById("checkInDate").value, checkOut = document.getElementById("checkOutDate").value;
    if (new Date(checkOut) <= new Date(checkIn)) { showAlert("Ngày trả phòng phải sau ngày nhận phòng", "warning"); return; }
    const btn = document.querySelector('button[type="submit"]'); const orig = btn.textContent; btn.disabled = true; btn.textContent = "Đang xử lý...";
    try {
        let roomId = currentRoomId;
        if (!roomId) { const res = await apiCall(`/api/rooms/available?maLoaiPhong=${currentRoomTypeId}&ngayNhanPhong=${checkIn}&ngayTraPhong=${checkOut}`, "GET"); if (res.success && res.data.length > 0) roomId = res.data[0].maPhong; else { showAlert("Không có phòng trống trong thời gian này", "warning"); return; } }
        const res = await apiCall("/api/bookings", "POST", { maPhong: parseInt(roomId), ngayNhanPhong: checkIn, ngayTraPhong: checkOut });
        if (res.success) { document.getElementById("bookingCode").textContent = `#${res.data.maDatPhong}`; localStorage.setItem("newBookingCreated", "true"); localStorage.setItem("lastBookingId", res.data.maDatPhong); new bootstrap.Modal(document.getElementById("successModal")).show(); setTimeout(() => window.location.href = "my-bookings.html", 3000); }
        else showAlert(res.message || "Có lỗi xảy ra", "danger");
    } catch (error) { showAlert("Có lỗi xảy ra: " + error.message, "danger"); }
    finally { btn.disabled = false; btn.textContent = orig; }
}
function formatCurrency(a) { return new Intl.NumberFormat("vi-VN", { style:"currency", currency:"VND" }).format(a); }
function isAuthenticated() { return localStorage.getItem("token") !== null; }
function showAlert(message, type = "info") { const c = document.getElementById("alertContainer") || document.body; const el = document.createElement("div"); el.className = `alert alert-${type} alert-dismissible fade show`; el.innerHTML = `${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`; c.insertBefore(el, c.firstChild); setTimeout(() => { if (el.parentNode) el.remove(); }, 5000); }
