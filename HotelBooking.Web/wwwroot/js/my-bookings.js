let currentBookings = [];
let currentBookingId = null;
let currentBookingData = null;

document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated()) { window.location.href = "/Account/Login"; return; }
    if (localStorage.getItem("newBookingCreated") === "true") {
        localStorage.removeItem("newBookingCreated");
        const lastId = localStorage.getItem("lastBookingId");
        if (lastId) { showAlert(`Đặt phòng #${lastId} đã được tạo thành công!`, "success"); localStorage.removeItem("lastBookingId"); }
    }
    loadMyBookings();
    document.getElementById("statusFilter").addEventListener("change", filterBookings);
    document.getElementById("dateFilter").addEventListener("change", filterBookings);
});

async function loadMyBookings() {
    try {
        const response = await apiCall("/api/bookings/my-bookings", "GET");
        if (response.success) { currentBookings = response.data; displayBookings(currentBookings); }
        else showAlert(response.message || "Lỗi tải danh sách đặt phòng", "danger");
    } catch (error) { showAlert("Lỗi tải danh sách đặt phòng", "danger"); }
}

function displayBookings(bookings) {
    const list = document.getElementById("bookingsList");
    const empty = document.getElementById("emptyState");
    if (!bookings || bookings.length === 0) { list.innerHTML = ""; empty.style.display = "block"; return; }
    empty.style.display = "none";
    list.innerHTML = bookings.map(booking => {
        const statusClass = getStatusClass(booking.trangThai);
        const statusText = getStatusText(booking.trangThai);
        const canEdit = booking.trangThai === "Pending";
        const canCancel = booking.trangThai === "Pending" || booking.trangThai === "Confirmed";
        const totalPaid = booking.totalPaid || 0;
        const remaining = booking.tongTien - totalPaid;
        const canPay = (booking.trangThai === "Pending" || booking.trangThai === "Confirmed" || booking.trangThai === "Waiting Payment") && remaining > 0;
        return `
            <div class="card mb-3">
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-8">
                            <h5 class="card-title">${booking.tenKhachSan} <span class="badge ${statusClass} ms-2">${statusText}</span></h5>
                            <h6 class="text-muted">${booking.tenLoaiPhong}</h6>
                            <p class="card-text">
                                <i class="bi bi-geo-alt"></i> ${booking.diaChiKhachSan}<br>
                                <i class="bi bi-calendar"></i> ${formatDate(booking.ngayNhanPhong)} - ${formatDate(booking.ngayTraPhong)}<br>
                                <i class="bi bi-currency-dollar"></i> ${formatCurrency(booking.tongTien)}
                                ${totalPaid > 0 ? `<br><i class="bi bi-credit-card"></i> Đã thanh toán: ${formatCurrency(totalPaid)}` : ""}
                                ${remaining > 0 && totalPaid > 0 ? `<br><span class="text-warning">Còn lại: ${formatCurrency(remaining)}</span>` : ""}
                            </p>
                        </div>
                        <div class="col-md-4 text-end">
                            <p class="text-muted small">Mã: #${booking.maDatPhong}<br>Đặt: ${formatDate(booking.ngayDat)}</p>
                            <div class="d-grid gap-1">
                                <button class="btn btn-outline-primary btn-sm" onclick="viewBookingDetail(${booking.maDatPhong})"><i class="bi bi-eye"></i> Chi tiết</button>
                                ${canPay ? `<button class="btn btn-outline-success btn-sm" onclick="showPaymentModalDirect(${booking.maDatPhong})"><i class="bi bi-credit-card"></i> Thanh toán</button>` : ""}
                                ${canEdit ? `<button class="btn btn-outline-warning btn-sm" onclick="editBookingDirect(${booking.maDatPhong})"><i class="bi bi-pencil"></i> Sửa</button>` : ""}
                                ${canCancel ? `<button class="btn btn-outline-danger btn-sm" onclick="cancelBooking(${booking.maDatPhong})"><i class="bi bi-x-circle"></i> Hủy</button>` : ""}
                            </div>
                        </div>
                    </div>
                </div>
            </div>`;
    }).join("");
}

function filterBookings() {
    const status = document.getElementById("statusFilter").value;
    const date = document.getElementById("dateFilter").value;
    let filtered = [...currentBookings];
    if (status) filtered = filtered.filter(b => b.trangThai === status);
    if (date) filtered = filtered.filter(b => b.ngayNhanPhong.startsWith(date));
    displayBookings(filtered);
}

async function viewBookingDetail(bookingId) {
    try {
        const response = await apiCall(`/api/bookings/${bookingId}`, "GET");
        if (!response.success) { showAlert("Lỗi tải chi tiết đặt phòng", "danger"); return; }
        const booking = response.data;
        currentBookingId = bookingId; currentBookingData = booking;
        let totalPaid = 0;
        try { const pr = await apiCall(`/api/payments/booking/${bookingId}`, "GET"); if (pr.success) totalPaid = pr.data.reduce((s, p) => s + p.soTien, 0); } catch (e) {}
        const remaining = booking.tongTien - totalPaid;
        const canEdit = booking.trangThai === "Pending";
        const canCancel = booking.trangThai === "Pending" || booking.trangThai === "Confirmed";
        const canPay = (booking.trangThai === "Pending" || booking.trangThai === "Confirmed" || booking.trangThai === "Waiting Payment") && remaining > 0;
        document.getElementById("bookingDetailContent").innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6>Thông tin khách sạn</h6>
                    <p><strong>Tên:</strong> ${booking.tenKhachSan}</p>
                    <p><strong>Địa chỉ:</strong> ${booking.diaChiKhachSan}</p>
                    <h6 class="mt-3">Thông tin phòng</h6>
                    <p><strong>Loại phòng:</strong> ${booking.tenLoaiPhong}</p>
                    <p><strong>Số phòng:</strong> ${booking.soPhong || "Chưa xác định"}</p>
                    <p><strong>Sức chứa:</strong> ${booking.sucChua} người</p>
                    <p><strong>Giá/đêm:</strong> ${formatCurrency(booking.giaMotDem)}</p>
                </div>
                <div class="col-md-6">
                    <h6>Thông tin đặt phòng</h6>
                    <p><strong>Mã đặt phòng:</strong> #${booking.maDatPhong}</p>
                    <p><strong>Ngày đặt:</strong> ${formatDateTime(booking.ngayDat)}</p>
                    <p><strong>Nhận phòng:</strong> ${formatDate(booking.ngayNhanPhong)}</p>
                    <p><strong>Trả phòng:</strong> ${formatDate(booking.ngayTraPhong)}</p>
                    <p><strong>Tổng tiền:</strong> ${formatCurrency(booking.tongTien)}</p>
                    <p><strong>Trạng thái:</strong> <span class="badge ${getStatusClass(booking.trangThai)}">${getStatusText(booking.trangThai)}</span></p>
                    ${totalPaid > 0 ? `<h6 class="mt-3">Thanh toán</h6><p><strong>Đã thanh toán:</strong> ${formatCurrency(totalPaid)}</p><p><strong>Còn lại:</strong> ${formatCurrency(remaining)}</p>` : ""}
                </div>
            </div>`;
        document.getElementById("editBookingBtn").style.display = canEdit ? "inline-block" : "none";
        document.getElementById("cancelBookingBtn").style.display = canCancel ? "inline-block" : "none";
        document.getElementById("paymentBtn").style.display = canPay ? "inline-block" : "none";
        new bootstrap.Modal(document.getElementById("bookingDetailModal")).show();
    } catch (error) { showAlert("Lỗi tải chi tiết đặt phòng", "danger"); }
}

function editBookingDirect(bookingId) { currentBookingId = bookingId; editBooking(); }
function editBooking() {
    const booking = currentBookings.find(b => b.maDatPhong === currentBookingId);
    if (!booking) return;
    document.getElementById("editCheckInDate").value = booking.ngayNhanPhong.split("T")[0];
    document.getElementById("editCheckOutDate").value = booking.ngayTraPhong.split("T")[0];
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("editCheckInDate").min = today;
    document.getElementById("editCheckOutDate").min = today;
    const detailModal = bootstrap.Modal.getInstance(document.getElementById("bookingDetailModal"));
    if (detailModal) detailModal.hide();
    new bootstrap.Modal(document.getElementById("editBookingModal")).show();
}

async function saveBookingChanges() {
    const checkIn = document.getElementById("editCheckInDate").value;
    const checkOut = document.getElementById("editCheckOutDate").value;
    if (!checkIn || !checkOut) { showAlert("Vui lòng chọn đầy đủ ngày", "warning"); return; }
    if (new Date(checkOut) <= new Date(checkIn)) { showAlert("Ngày trả phòng phải sau ngày nhận phòng", "warning"); return; }
    try {
        const response = await apiCall(`/api/bookings/${currentBookingId}`, "PUT", { ngayNhanPhong: checkIn, ngayTraPhong: checkOut });
        if (response.success) {
            showAlert("Cập nhật đặt phòng thành công", "success");
            bootstrap.Modal.getInstance(document.getElementById("editBookingModal")).hide();
            await loadMyBookings();
        } else showAlert(response.message || "Lỗi cập nhật đặt phòng", "danger");
    } catch (error) { showAlert("Lỗi cập nhật đặt phòng", "danger"); }
}

async function cancelBooking(bookingId = null) {
    const id = bookingId || currentBookingId;
    if (!confirm("Bạn có chắc chắn muốn hủy đặt phòng này?")) return;
    try {
        const response = await apiCall(`/api/bookings/${id}`, "DELETE");
        if (response.success) {
            showAlert("Hủy đặt phòng thành công", "success");
            const detailModal = bootstrap.Modal.getInstance(document.getElementById("bookingDetailModal"));
            if (detailModal) detailModal.hide();
            await loadMyBookings();
        } else showAlert(response.message || "Lỗi hủy đặt phòng", "danger");
    } catch (error) { showAlert("Lỗi hủy đặt phòng", "danger"); }
}

async function showPaymentModalDirect(bookingId) {
    currentBookingId = bookingId;
    currentBookingData = currentBookings.find(b => b.maDatPhong === bookingId);
    if (currentBookingData) await showPaymentModal();
}

async function showPaymentModal() {
    if (!currentBookingData) { showAlert("Không tìm thấy thông tin đặt phòng", "danger"); return; }
    let totalPaid = 0;
    try { const pr = await apiCall(`/api/payments/booking/${currentBookingId}`, "GET"); if (pr && pr.success) totalPaid = pr.data.reduce((s, p) => s + p.soTien, 0); } catch (e) {}
    const remaining = currentBookingData.tongTien - totalPaid;
    if (remaining <= 0) { showAlert("Đặt phòng này đã được thanh toán đủ", "info"); return; }
    document.getElementById("paymentInfo").innerHTML = `
        <div class="alert alert-info">
            <h6>Thông tin thanh toán</h6>
            <p><strong>Mã đặt phòng:</strong> #${currentBookingData.maDatPhong}</p>
            <p><strong>Tổng tiền:</strong> ${formatCurrency(currentBookingData.tongTien)}</p>
            <p><strong>Đã thanh toán:</strong> ${formatCurrency(totalPaid)}</p>
            <p><strong>Còn lại:</strong> <span class="text-danger">${formatCurrency(remaining)}</span></p>
        </div>`;
    document.getElementById("paymentAmount").max = remaining;
    document.getElementById("paymentAmount").value = remaining;
    const detailModal = bootstrap.Modal.getInstance(document.getElementById("bookingDetailModal"));
    if (detailModal) detailModal.hide();
    new bootstrap.Modal(document.getElementById("paymentModal")).show();
}

async function submitPayment() {
    const amount = parseFloat(document.getElementById("paymentAmount").value);
    const method = document.getElementById("paymentMethod").value;
    if (!amount || amount <= 0) { showAlert("Vui lòng nhập số tiền hợp lệ", "warning"); return; }
    if (!method) { showAlert("Vui lòng chọn phương thức thanh toán", "warning"); return; }
    try {
        const response = await apiCall("/api/payments/user-payment", "POST", { maDatPhong: parseInt(currentBookingId), soTien: parseFloat(amount), phuongThuc: method });
        if (response && response.success) {
            showAlert("Thanh toán thành công!", "success");
            setTimeout(async () => { bootstrap.Modal.getInstance(document.getElementById("paymentModal")).hide(); await loadMyBookings(); }, 2000);
        } else showAlert(response?.message || "Có lỗi xảy ra khi thanh toán", "danger");
    } catch (error) { showAlert("Lỗi kết nối. Vui lòng thử lại.", "danger"); }
}

function getStatusClass(status) {
    const map = { "Pending": "bg-warning", "Confirmed": "bg-success", "Waiting Payment": "bg-info", "Cancelled": "bg-danger", "Completed": "bg-primary" };
    return map[status] || "bg-secondary";
}
function getStatusText(status) {
    const map = { "Pending": "Chờ xác nhận", "Confirmed": "Đã xác nhận", "Waiting Payment": "Chờ thanh toán", "Cancelled": "Đã hủy", "Completed": "Hoàn thành" };
    return map[status] || status;
}
function formatCurrency(amount) { return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(parseFloat(amount) || 0); }
function formatDate(d) { if (!d) return ""; return new Date(d).toLocaleDateString("vi-VN"); }
function formatDateTime(d) { if (!d) return ""; return new Date(d).toLocaleString("vi-VN"); }
function isAuthenticated() { return localStorage.getItem("token") !== null; }
function showAlert(message, type = "danger") {
    const alertDiv = document.getElementById("alertMessage");
    if (alertDiv) { alertDiv.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`; setTimeout(() => { alertDiv.innerHTML = ""; }, 5000); }
}
