const API_URL = "http://localhost:5233/api";
const API_BASE_URL = "http://localhost:5233";

function formatCurrency(amount) {
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);
}
function formatDate(dateString) { if (!dateString) return ""; return new Date(dateString).toLocaleDateString("vi-VN"); }
function formatDateTime(dateString) { if (!dateString) return ""; return new Date(dateString).toLocaleString("vi-VN"); }
function isAuthenticated() { return localStorage.getItem("token") !== null && localStorage.getItem("user") !== null; }
function isAdmin() { const user = JSON.parse(localStorage.getItem("user") || "{}"); return user && user.vaiTro === "Admin"; }
function getAuthHeaders(includeContentType = true) {
    const token = localStorage.getItem("token");
    const headers = { Authorization: token ? `Bearer ${token}` : "" };
    if (includeContentType) headers["Content-Type"] = "application/json";
    return headers;
}
function showAlert(message, type = "danger") {
    const alertDiv = document.getElementById("alertMessage");
    if (alertDiv) {
        alertDiv.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
        setTimeout(() => { alertDiv.innerHTML = ""; }, 5000);
    }
}
function getImageUrl(image) {
    const baseUrl = "http://localhost:5233";
    const placeholderUrl = `${baseUrl}/uploads/temp/hotel-placeholder.jpg`;
    if (!image) return placeholderUrl;
    if (typeof image === "string") {
        if (!image.trim()) return placeholderUrl;
        if (image.startsWith("http")) return image;
        if (image.startsWith("/uploads")) return baseUrl + image;
        return `${baseUrl}/uploads/hotels/${image}`;
    }
    if (typeof image === "object" && image !== null) {
        const imagePath = image.duongDanAnh || image.path || image.url;
        if (imagePath) return getImageUrl(imagePath);
    }
    return placeholderUrl;
}
function getMinPriceFromHotel(hotel) {
    if (hotel.loaiPhongs && hotel.loaiPhongs.length > 0) {
        const prices = hotel.loaiPhongs.map(r => r.giaMotDem).filter(p => p > 0);
        return prices.length > 0 ? Math.min(...prices) : 0;
    }
    return hotel.giaPhongThapNhat || hotel.giaMotDem || hotel.price || 0;
}
function createHotelCard(hotel) {
    const rating = hotel.danhGiaTrungBinh || 0;
    const city = hotel.thanhPho || "";
    const minPrice = getMinPriceFromHotel(hotel);
    let imageUrl = getImageUrl(null);
    if (hotel.hinhAnhs && hotel.hinhAnhs.length > 0) imageUrl = getImageUrl(hotel.hinhAnhs[0]);
    return `
        <div class="col-md-4 mb-4">
            <div class="card hotel-card h-100">
                <div class="position-relative">
                    <img src="${imageUrl}" class="card-img-top" alt="${hotel.tenKhachSan}" style="height:250px;object-fit:cover;" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'">
                    <div class="position-absolute top-0 end-0 m-2"><span class="badge" style="background:linear-gradient(45deg,#667eea,#764ba2);color:white;">${rating.toFixed(1)} ⭐</span></div>
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title">${hotel.tenKhachSan}</h5>
                    <p class="card-text text-muted"><i class="fas fa-map-marker-alt"></i> ${city}</p>
                    <p class="card-text">${truncateText(hotel.moTa || "", 100)}</p>
                    <div class="mt-auto d-flex justify-content-between align-items-center">
                        <span class="fw-bold" style="color:#28a745;">${minPrice > 0 ? `Từ ${formatCurrency(minPrice)}/đêm` : "Liên hệ"}</span>
                        <button class="btn btn-outline-primary" onclick="viewHotelDetails(${hotel.maKhachSan})">Xem chi tiết</button>
                    </div>
                </div>
            </div>
        </div>`;
}
async function apiCall(endpoint, method = "GET", data = null, customHeaders = {}) {
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json", ...customHeaders };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const config = { method, headers };
    if (data && method !== "GET") config.body = JSON.stringify(data);
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        if (response.status === 401) { localStorage.removeItem("token"); localStorage.removeItem("user"); window.location.href = "/login.html"; return null; }
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || `HTTP error! status: ${response.status}`);
            return result;
        }
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return { success: true };
    } catch (error) { console.error("API call error:", error); throw error; }
}
function truncateText(text, maxLength) { if (!text || text.length <= maxLength) return text; return text.substring(0, maxLength) + "..."; }
function viewHotelDetails(hotelId) { window.location.href = `hotel-detail.html?id=${hotelId}`; }
function checkAuth() {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const loginMenu = document.getElementById("loginMenu");
    const userMenu = document.getElementById("userMenu");
    const adminMenu = document.getElementById("adminMenu");
    const username = document.getElementById("username");
    const userDropdownMenu = document.getElementById("userDropdownMenu");
    const bookingsMenu = document.getElementById("bookingsMenu");
    const paymentHistoryMenu = document.getElementById("paymentHistoryMenu");
    if (token && user.email) {
        if (loginMenu) loginMenu.style.display = "none";
        if (userMenu) { userMenu.style.display = "block"; if (username) username.textContent = user.hoTen || user.email; }
        if (bookingsMenu) bookingsMenu.style.display = "block";
        if (paymentHistoryMenu) paymentHistoryMenu.style.display = "block";
        if (adminMenu) adminMenu.style.display = user.vaiTro === "Admin" ? "block" : "none";
        if (userDropdownMenu) {
            if (user.vaiTro === "Admin") {
                userDropdownMenu.innerHTML = `
                    <li><a class="dropdown-item" href="/admin/hotels.html"><i class="fas fa-hotel me-2"></i>Quản lý khách sạn</a></li>
                    <li><a class="dropdown-item" href="/admin/users.html"><i class="fas fa-users me-2"></i>Quản lý người dùng</a></li>
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" href="#" onclick="logout()"><i class="fas fa-sign-out-alt me-2"></i>Đăng xuất</a></li>`;
            } else {
                userDropdownMenu.innerHTML = `
                    <li><a class="dropdown-item" href="/my-bookings.html"><i class="fas fa-calendar-check me-2"></i>Đặt phòng của tôi</a></li>
                    <li><a class="dropdown-item" href="/payment-history.html"><i class="fas fa-credit-card me-2"></i>Lịch sử thanh toán</a></li>
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" href="#" onclick="logout()"><i class="fas fa-sign-out-alt me-2"></i>Đăng xuất</a></li>`;
            }
        }
    } else {
        if (loginMenu) loginMenu.style.display = "block";
        if (userMenu) userMenu.style.display = "none";
        if (adminMenu) adminMenu.style.display = "none";
        if (bookingsMenu) bookingsMenu.style.display = "none";
        if (paymentHistoryMenu) paymentHistoryMenu.style.display = "none";
    }
}
function logout() {
    if (confirm("Bạn có chắc chắn muốn đăng xuất?")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/index.html";
    }
}
