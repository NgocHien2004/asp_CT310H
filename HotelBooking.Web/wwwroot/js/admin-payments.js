let currentPayments = [];
let currentBookings = [];
let currentPage = 1;
let itemsPerPage = 10;

document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated() || !isAdmin()) { window.location.href = "/Account/Login"; return; }
    loadPayments();
    loadBookingsForSelect();
    document.getElementById("searchInput").addEventListener("input", filterPayments);
    document.getElementById("paymentMethodFilter").addEventListener("change", filterPayments);
    document.getElementById("dateFromFilter").addEventListener("change", filterPayments);
    document.getElementById("dateToFilter").addEventListener("change", filterPayments);
    document.getElementById("bookingSelect").addEventListener("change", function() {
        const id = this.value;
        if (id) { const b = currentBookings.find(b => b.maDatPhong == id); if (b) document.getElementById("paymentAmount").value = b.remainingAmount || b.tongTien; }
        else document.getElementById("paymentAmount").value = "";
    });
});

async function loadPayments() {
    try {
        const response = await apiCall("/api/payments", "GET");
        if (response.success) { currentPayments = response.data; displayPayments(currentPayments); updatePagination(currentPayments.length); updateStatistics(currentPayments); }
        else showAlert(response.message || "Lỗi tải danh sách thanh toán", "danger");
    } catch (error) { showAlert("Lỗi tải danh sách thanh toán", "danger"); }
}

async function loadBookingsForSelect() {
    try {
        const response = await apiCall("/api/bookings", "GET");
        if (response.success) {
            currentBookings = response.data.filter(b => b.trangThai === "Confirmed");
            const select = document.getElementById("bookingSelect");
            select.innerHTML = '<option value="">-- Chọn đặt phòng --</option>';
            currentBookings.forEach(b => { const opt = document.createElement("option"); opt.value = b.maDatPhong; opt.textContent = `#${b.maDatPhong} - ${b.hoTenKhach} - ${b.tenKhachSan}`; select.appendChild(opt); });
        }
    } catch (error) { console.error("Error loading bookings:", error); }
}

function displayPayments(payments) {
    const tbody = document.getElementById("paymentsTableBody");
    if (!payments || payments.length === 0) { tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4"><p class="text-muted">Không có thanh toán nào</p></td></tr>`; return; }
    const start = (currentPage - 1) * itemsPerPage;
    tbody.innerHTML = payments.slice(start, start + itemsPerPage).map(p => `
        <tr>
            <td>#${p.maThanhToan}</td><td>#${p.maDatPhong}</td><td>${p.hoTenKhach}</td><td>${p.tenKhachSan}</td>
            <td class="text-end">${formatCurrency(p.soTien)}</td>
            <td><span class="badge bg-info">${getPaymentMethodText(p.phuongThuc)}</span></td>
            <td>${formatDateTime(p.ngayThanhToan)}</td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="viewPaymentDetail(${p.maThanhToan})"><i class="bi bi-eye"></i></button>
                <button class="btn btn-sm btn-outline-warning" onclick="refundPayment(${p.maThanhToan})"><i class="bi bi-arrow-return-left"></i></button>
            </td>
        </tr>`).join("");
}

function updateStatistics(payments) {
    const total = payments.reduce((s, p) => s + p.soTien, 0);
    const today = new Date().toISOString().split("T")[0];
    const todayRev = payments.filter(p => p.ngayThanhToan.startsWith(today)).reduce((s, p) => s + p.soTien, 0);
    const now = new Date();
    const monthRev = payments.filter(p => { const d = new Date(p.ngayThanhToan); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((s, p) => s + p.soTien, 0);
    document.getElementById("totalRevenue").textContent = formatCurrency(total);
    document.getElementById("todayRevenue").textContent = formatCurrency(todayRev);
    document.getElementById("monthRevenue").textContent = formatCurrency(monthRev);
    document.getElementById("totalTransactions").textContent = payments.length;
}

function filterPayments() {
    const search = document.getElementById("searchInput").value.toLowerCase();
    const method = document.getElementById("paymentMethodFilter").value;
    const from = document.getElementById("dateFromFilter").value;
    const to = document.getElementById("dateToFilter").value;
    let filtered = currentPayments.filter(p => {
        const matchSearch = p.maDatPhong.toString().includes(search) || p.hoTenKhach.toLowerCase().includes(search) || p.tenKhachSan.toLowerCase().includes(search);
        const matchMethod = !method || p.phuongThuc === method;
        const matchFrom = !from || p.ngayThanhToan >= from;
        const matchTo = !to || p.ngayThanhToan <= to + "T23:59:59";
        return matchSearch && matchMethod && matchFrom && matchTo;
    });
    currentPage = 1; displayPayments(filtered); updatePagination(filtered.length); updateStatistics(filtered);
}

function clearFilters() {
    document.getElementById("searchInput").value = "";
    document.getElementById("paymentMethodFilter").value = "";
    document.getElementById("dateFromFilter").value = "";
    document.getElementById("dateToFilter").value = "";
    filterPayments();
}

async function addPayment() {
    const bookingId = document.getElementById("bookingSelect").value;
    const amount = parseFloat(document.getElementById("paymentAmount").value);
    const method = document.getElementById("paymentMethod").value;
    if (!bookingId || !amount || !method) { showAlert("Vui lòng điền đầy đủ thông tin", "warning"); return; }
    try {
        const response = await apiCall("/api/payments", "POST", { maDatPhong: parseInt(bookingId), soTien: amount, phuongThuc: method });
        if (response.success) {
            showAlert("Thêm thanh toán thành công", "success");
            bootstrap.Modal.getInstance(document.getElementById("addPaymentModal")).hide();
            document.getElementById("addPaymentForm").reset();
            loadPayments(); loadBookingsForSelect();
        } else showAlert(response.message || "Lỗi thêm thanh toán", "danger");
    } catch (error) { showAlert("Lỗi thêm thanh toán", "danger"); }
}

async function viewPaymentDetail(paymentId) {
    try {
        const response = await apiCall(`/api/payments/${paymentId}`, "GET");
        if (!response.success) { showAlert("Lỗi tải chi tiết thanh toán", "danger"); return; }
        const p = response.data;
        document.getElementById("paymentDetailContent").innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6>Thông tin thanh toán</h6>
                    <p><strong>Mã thanh toán:</strong> #${p.maThanhToan}</p>
                    <p><strong>Mã đặt phòng:</strong> #${p.maDatPhong}</p>
                    <p><strong>Số tiền:</strong> ${formatCurrency(p.soTien)}</p>
                    <p><strong>Phương thức:</strong> ${getPaymentMethodText(p.phuongThuc)}</p>
                    <p><strong>Ngày thanh toán:</strong> ${formatDateTime(p.ngayThanhToan)}</p>
                </div>
                <div class="col-md-6">
                    <h6>Thông tin đặt phòng</h6>
                    <p><strong>Khách hàng:</strong> ${p.hoTenKhach}</p>
                    <p><strong>Khách sạn:</strong> ${p.tenKhachSan}</p>
                    <p><strong>Phòng:</strong> ${p.soPhong}</p>
                    <p><strong>Nhận phòng:</strong> ${formatDate(p.ngayNhanPhong)}</p>
                    <p><strong>Trả phòng:</strong> ${formatDate(p.ngayTraPhong)}</p>
                </div>
            </div>`;
        new bootstrap.Modal(document.getElementById("paymentDetailModal")).show();
    } catch (error) { showAlert("Lỗi tải chi tiết thanh toán", "danger"); }
}

async function refundPayment(paymentId) {
    if (!confirm("Bạn có chắc chắn muốn hoàn tiền cho thanh toán này?")) return;
    try {
        const response = await apiCall(`/api/payments/${paymentId}/refund`, "POST");
        if (response.success) { showAlert("Hoàn tiền thành công", "success"); loadPayments(); }
        else showAlert(response.message || "Lỗi hoàn tiền", "danger");
    } catch (error) { showAlert("Lỗi hoàn tiền", "danger"); }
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
function changePage(page) { if (page >= 1 && page <= Math.ceil(currentPayments.length / itemsPerPage)) { currentPage = page; displayPayments(currentPayments); updatePagination(currentPayments.length); } }
function getPaymentMethodText(m) { const map = {"Cash":"Tiền mặt","Credit Card":"Thẻ tín dụng","Bank Transfer":"Chuyển khoản","E-Wallet":"Ví điện tử"}; return map[m] || m || "Không xác định"; }
function formatCurrency(a) { return new Intl.NumberFormat("vi-VN", { style:"currency", currency:"VND" }).format(a); }
function formatDate(d) { if (!d) return ""; return new Date(d).toLocaleDateString("vi-VN"); }
function formatDateTime(d) { if (!d) return ""; return new Date(d).toLocaleString("vi-VN"); }
function showAlert(message, type = "danger") { const a = document.getElementById("alertMessage"); if (a) { a.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`; setTimeout(() => { a.innerHTML = ""; }, 5000); } }
