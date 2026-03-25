let currentBookings = [];
let currentPage = 1;
let itemsPerPage = 10;
let currentBookingId = null;

document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated() || !isAdmin()) { window.location.href = "/Account/Login"; return; }
    loadBookings();
    document.getElementById("searchInput").addEventListener("input", filterBookings);
    document.getElementById("statusFilter").addEventListener("change", filterBookings);
    document.getElementById("dateFilter").addEventListener("change", filterBookings);
});

async function loadBookings() {
    try {
        const response = await apiCall("/api/bookings", "GET");
        if (response.success) { currentBookings = response.data; displayBookings(currentBookings); updatePagination(currentBookings.length); }
        else showAlert(response.message || "Lỗi tải danh sách đặt phòng", "danger");
    } catch (error) { showAlert("Lỗi tải danh sách đặt phòng", "danger"); }
}

function displayBookings(bookings) {
    const tbody = document.getElementById("bookingsTableBody");
    if (!bookings || bookings.length === 0) { tbody.innerHTML = `<tr><td colspan="9" class="text-center py-4"><p class="mt-2 text-muted">Không có đặt phòng nào</p></td></tr>`; return; }
    const start = (currentPage - 1) * itemsPerPage;
    const paged = bookings.slice(start, start + itemsPerPage);
    tbody.innerHTML = paged.map(booking => `
        <tr>
            <td>#${booking.maDatPhong}</td><td>${booking.hoTenKhach}</td><td>${booking.tenKhachSan}</td><td>${booking.soPhong}</td>
            <td>${formatDate(booking.ngayNhanPhong)}</td><td>${formatDate(booking.ngayTraPhong)}</td>
            <td class="text-end">${formatCurrency(booking.tongTien)}</td>
            <td><span class="badge ${getStatusClass(booking.trangThai)}">${getStatusText(booking.trangThai)}</span></td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewBookingDetail(${booking.maDatPhong})"><i class="bi bi-eye"></i></button>
                ${booking.trangThai === "Pending" ? `<button class="btn btn-sm btn-outline-success" onclick="confirmBooking(${booking.maDatPhong})"><i class="bi bi-check"></i></button>` : ""}
                ${booking.trangThai !== "Cancelled" && booking.trangThai !== "Completed" ? `<button class="btn btn-sm btn-outline-danger" onclick="cancelBooking(${booking.maDatPhong})"><i class="bi bi-x"></i></button>` : ""}
            </td>
        </tr>`).join("");
}

function filterBookings() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase();
    const status = document.getElementById("statusFilter").value;
    const date = document.getElementById("dateFilter").value;
    let filtered = currentBookings.filter(b => {
        const matchSearch = b.maDatPhong.toString().includes(searchTerm) || b.hoTenKhach.toLowerCase().includes(searchTerm) || b.tenKhachSan.toLowerCase().includes(searchTerm);
        const matchStatus = !status || b.trangThai === status;
        const matchDate = !date || b.ngayNhanPhong.startsWith(date);
        return matchSearch && matchStatus && matchDate;
    });
    currentPage = 1; displayBookings(filtered); updatePagination(filtered.length);
}

async function viewBookingDetail(bookingId) {
    try {
        const response = await apiCall(`/api/bookings/${bookingId}`, "GET");
        if (!response.success) { showAlert("Lỗi tải chi tiết đặt phòng", "danger"); return; }
        const booking = response.data;
        currentBookingId = bookingId;
        document.getElementById("bookingDetails").innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6>Thông tin khách hàng</h6>
                    <p><strong>Họ tên:</strong> ${booking.hoTenKhach}</p>
                    <p><strong>Email:</strong> ${booking.emailKhach}</p>
                    <p><strong>Điện thoại:</strong> ${booking.soDienThoaiKhach || "Chưa cập nhật"}</p>
                    <h6 class="mt-3">Thông tin khách sạn</h6>
                    <p><strong>Tên:</strong> ${booking.tenKhachSan}</p>
                    <p><strong>Địa chỉ:</strong> ${booking.diaChiKhachSan}</p>
                </div>
                <div class="col-md-6">
                    <h6>Thông tin đặt phòng</h6>
                    <p><strong>Mã đặt phòng:</strong> #${booking.maDatPhong}</p>
                    <p><strong>Loại phòng:</strong> ${booking.tenLoaiPhong}</p>
                    <p><strong>Số phòng:</strong> ${booking.soPhong}</p>
                    <p><strong>Ngày nhận phòng:</strong> ${formatDate(booking.ngayNhanPhong)}</p>
                    <p><strong>Ngày trả phòng:</strong> ${formatDate(booking.ngayTraPhong)}</p>
                    <p><strong>Số đêm:</strong> ${booking.soDem}</p>
                    <p><strong>Tổng tiền:</strong> ${formatCurrency(booking.tongTien)}</p>
                    <p><strong>Trạng thái:</strong> <span class="badge ${getStatusClass(booking.trangThai)}">${getStatusText(booking.trangThai)}</span></p>
                </div>
            </div>`;
        const confirmBtn = document.getElementById("confirmBtn");
        const cancelBtn = document.getElementById("cancelBtn");
        if (confirmBtn) confirmBtn.style.display = booking.trangThai === "Pending" ? "inline-block" : "none";
        if (cancelBtn) cancelBtn.style.display = booking.trangThai !== "Cancelled" && booking.trangThai !== "Completed" ? "inline-block" : "none";
        new bootstrap.Modal(document.getElementById("bookingModal")).show();
    } catch (error) { showAlert("Lỗi tải chi tiết đặt phòng", "danger"); }
}

async function confirmBooking(bookingId) {
    if (!confirm("Xác nhận đặt phòng này?")) return;
    await updateBookingStatus(bookingId || currentBookingId, "Confirmed");
}
async function cancelBooking(bookingId) {
    if (!confirm("Hủy đặt phòng này?")) return;
    await updateBookingStatus(bookingId || currentBookingId, "Cancelled");
}
async function updateBookingStatus(bookingId, status) {
    try {
        const response = await apiCall(`/api/bookings/${bookingId}/status`, "PATCH", status);
        if (response.success) {
            showAlert(`${getStatusText(status)} đặt phòng thành công`, "success");
            const modal = bootstrap.Modal.getInstance(document.getElementById("bookingModal"));
            if (modal) modal.hide();
            loadBookings();
        } else showAlert(response.message || "Lỗi cập nhật trạng thái đặt phòng", "danger");
    } catch (error) { showAlert("Lỗi cập nhật trạng thái đặt phòng", "danger"); }
}

function updatePagination(total) {
    const totalPages = Math.ceil(total / itemsPerPage);
    const pagination = document.getElementById("pagination");
    pagination.innerHTML = "";
    if (totalPages <= 1) return;
    pagination.innerHTML += `<li class="page-item ${currentPage===1?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage-1})">Trước</a></li>`;
    for (let i = 1; i <= totalPages; i++) pagination.innerHTML += `<li class="page-item ${i===currentPage?"active":""}"><a class="page-link" href="#" onclick="changePage(${i})">${i}</a></li>`;
    pagination.innerHTML += `<li class="page-item ${currentPage===totalPages?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage+1})">Sau</a></li>`;
}
function changePage(page) { const totalPages = Math.ceil(currentBookings.length / itemsPerPage); if (page >= 1 && page <= totalPages) { currentPage = page; displayBookings(currentBookings); updatePagination(currentBookings.length); } }
function getStatusClass(s) { const m = {"Pending":"bg-warning","Confirmed":"bg-success","Cancelled":"bg-danger","Completed":"bg-info"}; return m[s] || "bg-secondary"; }
function getStatusText(s) { const m = {"Pending":"Chờ xác nhận","Confirmed":"Đã xác nhận","Cancelled":"Đã hủy","Completed":"Hoàn thành"}; return m[s] || s; }
function formatCurrency(a) { return new Intl.NumberFormat("vi-VN", { style:"currency", currency:"VND" }).format(a); }
function formatDate(d) { if (!d) return ""; return new Date(d).toLocaleDateString("vi-VN"); }
function showAlert(message, type = "danger") { const a = document.getElementById("alertMessage"); if (a) { a.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`; setTimeout(() => { a.innerHTML = ""; }, 5000); } }
