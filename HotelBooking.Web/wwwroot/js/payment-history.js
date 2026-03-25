let currentPayments = [];

document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated()) { window.location.href = "/Account/Login"; return; }
    loadPaymentHistory();
    document.getElementById("paymentMethodFilter").addEventListener("change", filterPayments);
    document.getElementById("dateFromFilter").addEventListener("change", filterPayments);
    document.getElementById("dateToFilter").addEventListener("change", filterPayments);
});

async function loadPaymentHistory() {
    try {
        const response = await apiCall("/api/payments/my-payments", "GET");
        if (response.success) { currentPayments = response.data; displayPayments(currentPayments); updateStatistics(currentPayments); }
        else showAlert(response.message || "Lỗi tải lịch sử thanh toán", "danger");
    } catch (error) { showAlert("Lỗi tải lịch sử thanh toán", "danger"); }
}

function displayPayments(payments) {
    const tbody = document.getElementById("paymentsTableBody");
    const empty = document.getElementById("emptyState");
    if (!payments || payments.length === 0) { tbody.innerHTML = ""; empty.style.display = "block"; return; }
    empty.style.display = "none";
    tbody.innerHTML = payments.map(p => `
        <tr>
            <td>#${p.maThanhToan}</td><td>#${p.maDatPhong}</td><td>${p.tenKhachSan}</td>
            <td class="text-end">${formatCurrency(p.soTien)}</td>
            <td><span class="badge bg-info">${getPaymentMethodText(p.phuongThuc)}</span></td>
            <td>${formatDateTime(p.ngayThanhToan)}</td>
            <td><button class="btn btn-sm btn-outline-primary" onclick="viewPaymentDetail(${p.maThanhToan})"><i class="bi bi-eye"></i> Chi tiết</button></td>
        </tr>`).join("");
}

function updateStatistics(payments) {
    const total = payments.reduce((s, p) => s + p.soTien, 0);
    const now = new Date();
    const thisMonth = payments.filter(p => { const d = new Date(p.ngayThanhToan); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); });
    const thisMonthTotal = thisMonth.reduce((s, p) => s + p.soTien, 0);
    const avg = payments.length > 0 ? total / payments.length : 0;
    document.getElementById("totalPayments").textContent = formatCurrency(total);
    document.getElementById("totalTransactions").textContent = payments.length;
    document.getElementById("thisMonthPayments").textContent = formatCurrency(thisMonthTotal);
    document.getElementById("averagePayment").textContent = formatCurrency(avg);
}

function filterPayments() {
    const method = document.getElementById("paymentMethodFilter").value;
    const from = document.getElementById("dateFromFilter").value;
    const to = document.getElementById("dateToFilter").value;
    let filtered = [...currentPayments];
    if (method) filtered = filtered.filter(p => p.phuongThuc === method);
    if (from) filtered = filtered.filter(p => p.ngayThanhToan >= from);
    if (to) filtered = filtered.filter(p => p.ngayThanhToan <= to + "T23:59:59");
    displayPayments(filtered);
    updateStatistics(filtered);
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
                    <p><strong>Khách sạn:</strong> ${p.tenKhachSan}</p>
                    <p><strong>Phòng:</strong> ${p.soPhong}</p>
                    <p><strong>Nhận phòng:</strong> ${formatDate(p.ngayNhanPhong)}</p>
                    <p><strong>Trả phòng:</strong> ${formatDate(p.ngayTraPhong)}</p>
                </div>
            </div>
            <hr>
            <div class="border p-3 bg-light">
                <div class="d-flex justify-content-between"><span>Mã giao dịch:</span><strong>#${p.maThanhToan}</strong></div>
                <div class="d-flex justify-content-between"><span>Số tiền:</span><strong>${formatCurrency(p.soTien)}</strong></div>
                <div class="d-flex justify-content-between"><span>Phương thức:</span><strong>${getPaymentMethodText(p.phuongThuc)}</strong></div>
                <div class="d-flex justify-content-between"><span>Thời gian:</span><strong>${formatDateTime(p.ngayThanhToan)}</strong></div>
            </div>`;
        new bootstrap.Modal(document.getElementById("paymentDetailModal")).show();
    } catch (error) { showAlert("Lỗi tải chi tiết thanh toán", "danger"); }
}

function getPaymentMethodText(method) {
    const map = { "Cash": "Tiền mặt", "Credit Card": "Thẻ tín dụng", "Bank Transfer": "Chuyển khoản", "E-Wallet": "Ví điện tử" };
    return map[method] || method || "Không xác định";
}
function formatCurrency(amount) { return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount); }
function formatDate(d) { if (!d) return ""; return new Date(d).toLocaleDateString("vi-VN"); }
function formatDateTime(d) { if (!d) return ""; return new Date(d).toLocaleString("vi-VN"); }
function isAuthenticated() { return localStorage.getItem("token") !== null; }
function showAlert(message, type = "danger") {
    const alertDiv = document.getElementById("alertMessage");
    if (alertDiv) { alertDiv.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`; setTimeout(() => { alertDiv.innerHTML = ""; }, 5000); }
}
