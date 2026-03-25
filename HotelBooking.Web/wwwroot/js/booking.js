let currentHotelId = null;
let currentRoomTypeId = null;
let currentRoomId = null;
let currentRoomType = null;
let currentHotel = null;

document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated()) { window.location.href = "/Account/Login"; return; }
    const urlParams = new URLSearchParams(window.location.search);
    currentHotelId = urlParams.get("hotel");
    currentRoomTypeId = urlParams.get("roomType");
    currentRoomId = urlParams.get("room");
    if (!currentHotelId || !currentRoomTypeId) { showAlert("Thông tin không hợp lệ", "danger"); setTimeout(() => (window.location.href = "/"), 2000); return; }
    setMinimumDates();
    loadBookingData();
    document.getElementById("checkInDate").addEventListener("change", calculateTotal);
    document.getElementById("checkOutDate").addEventListener("change", calculateTotal);
    document.getElementById("bookingForm").addEventListener("submit", submitBooking);
});

function setMinimumDates() {
    const today = new Date().toISOString().split("T")[0];
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split("T")[0];
    document.getElementById("checkInDate").min = today;
    document.getElementById("checkOutDate").min = tomorrowStr;
    document.getElementById("checkInDate").value = today;
    document.getElementById("checkOutDate").value = tomorrowStr;
}

async function loadBookingData() {
    try {
        const hotelResponse = await apiCall(`/api/hotels/${currentHotelId}`, "GET");
        if (hotelResponse.success) { currentHotel = hotelResponse.data; displayHotelInfo(); } else throw new Error("Failed to load hotel");
        const roomTypeResponse = await apiCall(`/api/roomtypes/${currentRoomTypeId}`, "GET");
        if (roomTypeResponse.success) { currentRoomType = roomTypeResponse.data; displayRoomTypeInfo(); calculateTotal(); } else throw new Error("Failed to load room type");
    } catch (error) { console.error("Error:", error); showAlert("Không thể tải thông tin đặt phòng", "danger"); setTimeout(() => (window.location.href = "/"), 2000); }
}

function displayHotelInfo() {
    if (!currentHotel) return;
    document.getElementById("hotelName").textContent = currentHotel.tenKhachSan;
    document.getElementById("hotelAddress").textContent = currentHotel.diaChi;
}

function displayRoomTypeInfo() {
    if (!currentRoomType) return;
    document.getElementById("roomTypeName").textContent = currentRoomType.tenLoaiPhong;
    document.getElementById("roomPrice").textContent = formatCurrency(currentRoomType.giaMotDem);
    document.getElementById("roomCapacity").textContent = `${currentRoomType.sucChua} người`;
    if (currentRoomType.moTa) document.getElementById("roomDescription").textContent = currentRoomType.moTa;
}

function calculateTotal() {
    const checkIn = document.getElementById("checkInDate").value;
    const checkOut = document.getElementById("checkOutDate").value;
    if (!checkIn || !checkOut || !currentRoomType) { document.getElementById("totalPrice").textContent = "0 VNĐ"; document.getElementById("numberOfNights").textContent = "0"; return; }
    const inDate = new Date(checkIn); const outDate = new Date(checkOut);
    if (outDate <= inDate) { document.getElementById("totalPrice").textContent = "0 VNĐ"; document.getElementById("numberOfNights").textContent = "0"; return; }
    const nights = Math.ceil((outDate - inDate) / (1000 * 60 * 60 * 24));
    document.getElementById("numberOfNights").textContent = nights;
    document.getElementById("totalPrice").textContent = formatCurrency(nights * currentRoomType.giaMotDem);
}

async function submitBooking(event) {
    event.preventDefault();
    const checkIn = document.getElementById("checkInDate").value;
    const checkOut = document.getElementById("checkOutDate").value;
    if (!checkIn || !checkOut) { showAlert("Vui lòng chọn ngày nhận phòng và trả phòng", "warning"); return; }
    if (new Date(checkOut) <= new Date(checkIn)) { showAlert("Ngày trả phòng phải sau ngày nhận phòng", "warning"); return; }
    const submitBtn = document.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true; submitBtn.textContent = "Đang xử lý...";
    try {
        let roomId = currentRoomId;
        if (!roomId) {
            const response = await apiCall(`/api/rooms/available?maLoaiPhong=${currentRoomTypeId}&ngayNhanPhong=${checkIn}&ngayTraPhong=${checkOut}`, "GET");
            if (response.success && response.data.length > 0) roomId = response.data[0].maPhong;
            else { showAlert("Không có phòng trống trong thời gian này", "warning"); return; }
        }
        const response = await apiCall("/api/bookings", "POST", { maPhong: parseInt(roomId), ngayNhanPhong: checkIn, ngayTraPhong: checkOut });
        if (response.success) {
            document.getElementById("bookingCode").textContent = `#${response.data.maDatPhong}`;
            localStorage.setItem("newBookingCreated", "true");
            localStorage.setItem("lastBookingId", response.data.maDatPhong);
            const successModal = new bootstrap.Modal(document.getElementById("successModal"));
            successModal.show();
            setTimeout(() => { window.location.href = "/Booking/MyBookings"; }, 3000);
        } else showAlert(response.message || "Có lỗi xảy ra khi đặt phòng", "danger");
    } catch (error) { showAlert("Có lỗi xảy ra: " + error.message, "danger"); }
    finally { submitBtn.disabled = false; submitBtn.textContent = originalText; }
}

function formatCurrency(amount) { return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount); }
function isAuthenticated() { return localStorage.getItem("token") !== null; }
function showAlert(message, type = "info") {
    const c = document.getElementById("alertContainer") || document.body;
    const el = document.createElement("div");
    el.className = `alert alert-${type} alert-dismissible fade show`;
    el.innerHTML = `${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
    c.insertBefore(el, c.firstChild);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 5000);
}
