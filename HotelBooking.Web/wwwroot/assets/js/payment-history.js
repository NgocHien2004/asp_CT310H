let currentPayments=[];
document.addEventListener("DOMContentLoaded",function(){
    if(!isAuthenticated()){window.location.href="login.html";return;}
    loadPaymentHistory();
    document.getElementById("paymentMethodFilter").addEventListener("change",filterPayments);
    document.getElementById("dateFromFilter").addEventListener("change",filterPayments);
    document.getElementById("dateToFilter").addEventListener("change",filterPayments);
});
async function loadPaymentHistory(){
    try{const r=await apiCall("/api/payments/my-payments","GET");if(r.success){currentPayments=r.data;displayPayments(currentPayments);updateStatistics(currentPayments);}else showAlert(r.message||"Lỗi tải","danger");}
    catch(e){showAlert("Lỗi tải lịch sử thanh toán","danger");}
}
function displayPayments(payments){
    const tbody=document.getElementById("paymentsTableBody"),empty=document.getElementById("emptyState");
    if(!payments||payments.length===0){tbody.innerHTML="";empty.style.display="block";return;}
    empty.style.display="none";
    tbody.innerHTML=payments.map(p=>`<tr><td>#${p.maThanhToan}</td><td>#${p.maDatPhong}</td><td>${p.tenKhachSan}</td><td class="text-end">${formatCurrency(p.soTien)}</td><td><span class="badge bg-info">${getMethodText(p.phuongThuc)}</span></td><td>${formatDateTime(p.ngayThanhToan)}</td><td><button class="btn btn-sm btn-outline-primary" onclick="viewDetail(${p.maThanhToan})"><i class="bi bi-eye"></i> Chi tiết</button></td></tr>`).join("");
}
function updateStatistics(payments){
    const total=payments.reduce((s,p)=>s+p.soTien,0);
    const now=new Date();
    const thisMonth=payments.filter(p=>{const d=new Date(p.ngayThanhToan);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();}).reduce((s,p)=>s+p.soTien,0);
    const avg=payments.length>0?total/payments.length:0;
    document.getElementById("totalPayments").textContent=formatCurrency(total);
    document.getElementById("totalTransactions").textContent=payments.length;
    document.getElementById("thisMonthPayments").textContent=formatCurrency(thisMonth);
    document.getElementById("averagePayment").textContent=formatCurrency(avg);
}
function filterPayments(){
    const method=document.getElementById("paymentMethodFilter").value;
    const from=document.getElementById("dateFromFilter").value;
    const to=document.getElementById("dateToFilter").value;
    let f=[...currentPayments];
    if(method) f=f.filter(p=>p.phuongThuc===method);
    if(from) f=f.filter(p=>p.ngayThanhToan>=from);
    if(to) f=f.filter(p=>p.ngayThanhToan<=to+"T23:59:59");
    displayPayments(f); updateStatistics(f);
}
async function viewDetail(id){
    try{
        const r=await apiCall(`/api/payments/${id}`,"GET"); if(!r.success){showAlert("Lỗi tải chi tiết","danger");return;}
        const p=r.data;
        document.getElementById("paymentDetailContent").innerHTML=`
            <div class="row"><div class="col-md-6"><h6>Thông tin thanh toán</h6>
                <p><strong>Mã:</strong> #${p.maThanhToan}</p><p><strong>Mã đặt phòng:</strong> #${p.maDatPhong}</p>
                <p><strong>Số tiền:</strong> ${formatCurrency(p.soTien)}</p><p><strong>Phương thức:</strong> ${getMethodText(p.phuongThuc)}</p>
                <p><strong>Ngày:</strong> ${formatDateTime(p.ngayThanhToan)}</p>
            </div><div class="col-md-6"><h6>Thông tin đặt phòng</h6>
                <p><strong>Khách sạn:</strong> ${p.tenKhachSan}</p><p><strong>Phòng:</strong> ${p.soPhong}</p>
                <p><strong>Nhận phòng:</strong> ${formatDate(p.ngayNhanPhong)}</p><p><strong>Trả phòng:</strong> ${formatDate(p.ngayTraPhong)}</p>
            </div></div>`;
        new bootstrap.Modal(document.getElementById("paymentDetailModal")).show();
    } catch(e){showAlert("Lỗi tải chi tiết","danger");}
}
function getMethodText(m){const map={"Cash":"Tiền mặt","Credit Card":"Thẻ tín dụng","Bank Transfer":"Chuyển khoản","E-Wallet":"Ví điện tử"};return map[m]||m||"Không xác định";}
function formatCurrency(a){return new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(a);}
function formatDate(d){if(!d)return"";return new Date(d).toLocaleDateString("vi-VN");}
function formatDateTime(d){if(!d)return"";return new Date(d).toLocaleString("vi-VN");}
function isAuthenticated(){return localStorage.getItem("token")!==null;}
function showAlert(message,type="danger"){const a=document.getElementById("alertMessage");if(a){a.innerHTML=`<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;setTimeout(()=>{a.innerHTML="";},5000);}}
