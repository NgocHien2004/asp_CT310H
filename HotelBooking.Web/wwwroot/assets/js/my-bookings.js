let currentBookings=[], currentBookingId=null, currentBookingData=null;
document.addEventListener("DOMContentLoaded", function() {
    if (!isAuthenticated()) { window.location.href="login.html"; return; }
    if (localStorage.getItem("newBookingCreated")==="true") { localStorage.removeItem("newBookingCreated"); const id=localStorage.getItem("lastBookingId"); if(id){showAlert(`Đặt phòng #${id} đã được tạo thành công!`,"success");localStorage.removeItem("lastBookingId");} }
    loadMyBookings();
    document.getElementById("statusFilter").addEventListener("change", filterBookings);
    document.getElementById("dateFilter").addEventListener("change", filterBookings);
});
async function loadMyBookings() {
    try { const r=await apiCall("/api/bookings/my-bookings","GET"); if(r.success){currentBookings=r.data;displayBookings(currentBookings);} else showAlert(r.message||"Lỗi tải danh sách","danger"); }
    catch(e){showAlert("Lỗi tải danh sách đặt phòng","danger");}
}
function displayBookings(bookings) {
    const list=document.getElementById("bookingsList"), empty=document.getElementById("emptyState");
    if(!bookings||bookings.length===0){list.innerHTML="";empty.style.display="block";return;}
    empty.style.display="none";
    list.innerHTML=bookings.map(b=>{
        const sc=getStatusClass(b.trangThai), st=getStatusText(b.trangThai);
        const paid=b.totalPaid||0, rem=b.tongTien-paid;
        const canEdit=b.trangThai==="Pending", canCancel=b.trangThai==="Pending"||b.trangThai==="Confirmed";
        const canPay=(b.trangThai==="Pending"||b.trangThai==="Confirmed"||b.trangThai==="Waiting Payment")&&rem>0;
        return `<div class="card mb-3"><div class="card-body"><div class="row">
            <div class="col-md-8">
                <h5 class="card-title">${b.tenKhachSan} <span class="badge ${sc} ms-2">${st}</span></h5>
                <h6 class="text-muted">${b.tenLoaiPhong}</h6>
                <p class="card-text"><i class="bi bi-geo-alt"></i> ${b.diaChiKhachSan}<br>
                <i class="bi bi-calendar"></i> ${formatDate(b.ngayNhanPhong)} - ${formatDate(b.ngayTraPhong)}<br>
                <i class="bi bi-currency-dollar"></i> ${formatCurrency(b.tongTien)}
                ${paid>0?`<br>Đã thanh toán: ${formatCurrency(paid)}`:""}
                ${rem>0&&paid>0?`<br><span class="text-warning">Còn lại: ${formatCurrency(rem)}</span>`:""}</p>
            </div>
            <div class="col-md-4 text-end">
                <p class="text-muted small">Mã: #${b.maDatPhong}<br>Đặt: ${formatDate(b.ngayDat)}</p>
                <div class="d-grid gap-1">
                    <button class="btn btn-outline-primary btn-sm" onclick="viewBookingDetail(${b.maDatPhong})"><i class="bi bi-eye"></i> Chi tiết</button>
                    ${canPay?`<button class="btn btn-outline-success btn-sm" onclick="showPaymentModalDirect(${b.maDatPhong})"><i class="bi bi-credit-card"></i> Thanh toán</button>`:""}
                    ${canEdit?`<button class="btn btn-outline-warning btn-sm" onclick="editBookingDirect(${b.maDatPhong})"><i class="bi bi-pencil"></i> Sửa</button>`:""}
                    ${canCancel?`<button class="btn btn-outline-danger btn-sm" onclick="cancelBooking(${b.maDatPhong})"><i class="bi bi-x-circle"></i> Hủy</button>`:""}
                </div>
            </div></div></div></div>`;
    }).join("");
}
function filterBookings() {
    const s=document.getElementById("statusFilter").value, d=document.getElementById("dateFilter").value;
    let f=[...currentBookings];
    if(s) f=f.filter(b=>b.trangThai===s);
    if(d) f=f.filter(b=>b.ngayNhanPhong.startsWith(d));
    displayBookings(f);
}
async function viewBookingDetail(id) {
    try {
        const r=await apiCall(`/api/bookings/${id}`,"GET"); if(!r.success){showAlert("Lỗi tải chi tiết","danger");return;}
        const b=r.data; currentBookingId=id; currentBookingData=b;
        let paid=0; try{const pr=await apiCall(`/api/payments/booking/${id}`,"GET");if(pr.success)paid=pr.data.reduce((s,p)=>s+p.soTien,0);}catch(e){}
        const rem=b.tongTien-paid;
        document.getElementById("bookingDetailContent").innerHTML=`
            <div class="row"><div class="col-md-6">
                <h6>Thông tin khách sạn</h6><p><strong>Tên:</strong> ${b.tenKhachSan}</p><p><strong>Địa chỉ:</strong> ${b.diaChiKhachSan}</p>
                <h6 class="mt-3">Thông tin phòng</h6><p><strong>Loại phòng:</strong> ${b.tenLoaiPhong}</p><p><strong>Số phòng:</strong> ${b.soPhong||"Chưa xác định"}</p><p><strong>Giá/đêm:</strong> ${formatCurrency(b.giaMotDem)}</p>
            </div><div class="col-md-6">
                <h6>Thông tin đặt phòng</h6><p><strong>Mã:</strong> #${b.maDatPhong}</p><p><strong>Nhận phòng:</strong> ${formatDate(b.ngayNhanPhong)}</p><p><strong>Trả phòng:</strong> ${formatDate(b.ngayTraPhong)}</p>
                <p><strong>Tổng tiền:</strong> ${formatCurrency(b.tongTien)}</p><p><strong>Trạng thái:</strong> <span class="badge ${getStatusClass(b.trangThai)}">${getStatusText(b.trangThai)}</span></p>
                ${paid>0?`<h6 class="mt-3">Thanh toán</h6><p><strong>Đã thanh toán:</strong> ${formatCurrency(paid)}</p><p><strong>Còn lại:</strong> ${formatCurrency(rem)}</p>`:""}
            </div></div>`;
        document.getElementById("editBookingBtn").style.display=b.trangThai==="Pending"?"inline-block":"none";
        document.getElementById("cancelBookingBtn").style.display=(b.trangThai==="Pending"||b.trangThai==="Confirmed")?"inline-block":"none";
        document.getElementById("paymentBtn").style.display=((b.trangThai==="Pending"||b.trangThai==="Confirmed"||b.trangThai==="Waiting Payment")&&rem>0)?"inline-block":"none";
        new bootstrap.Modal(document.getElementById("bookingDetailModal")).show();
    } catch(e){showAlert("Lỗi tải chi tiết đặt phòng","danger");}
}
function editBookingDirect(id){currentBookingId=id;editBooking();}
function editBooking(){
    const b=currentBookings.find(b=>b.maDatPhong===currentBookingId); if(!b) return;
    document.getElementById("editCheckInDate").value=b.ngayNhanPhong.split("T")[0];
    document.getElementById("editCheckOutDate").value=b.ngayTraPhong.split("T")[0];
    const m=bootstrap.Modal.getInstance(document.getElementById("bookingDetailModal")); if(m) m.hide();
    new bootstrap.Modal(document.getElementById("editBookingModal")).show();
}
async function saveBookingChanges(){
    const ci=document.getElementById("editCheckInDate").value, co=document.getElementById("editCheckOutDate").value;
    if(!ci||!co){showAlert("Vui lòng chọn đầy đủ ngày","warning");return;}
    if(new Date(co)<=new Date(ci)){showAlert("Ngày trả phòng phải sau ngày nhận phòng","warning");return;}
    try {
        const r=await apiCall(`/api/bookings/${currentBookingId}`,"PUT",{ngayNhanPhong:ci,ngayTraPhong:co});
        if(r.success){showAlert("Cập nhật thành công","success");bootstrap.Modal.getInstance(document.getElementById("editBookingModal")).hide();await loadMyBookings();}
        else showAlert(r.message||"Lỗi cập nhật","danger");
    } catch(e){showAlert("Lỗi cập nhật","danger");}
}
async function cancelBooking(id=null){
    if(!confirm("Bạn có chắc chắn muốn hủy đặt phòng này?")) return;
    try {
        const r=await apiCall(`/api/bookings/${id||currentBookingId}`,"DELETE");
        if(r.success){showAlert("Hủy đặt phòng thành công","success");const m=bootstrap.Modal.getInstance(document.getElementById("bookingDetailModal"));if(m)m.hide();await loadMyBookings();}
        else showAlert(r.message||"Lỗi hủy","danger");
    } catch(e){showAlert("Lỗi hủy đặt phòng","danger");}
}
async function showPaymentModalDirect(id){currentBookingId=id;currentBookingData=currentBookings.find(b=>b.maDatPhong===id);if(currentBookingData)await showPaymentModal();}
async function showPaymentModal(){
    if(!currentBookingData){showAlert("Không tìm thấy thông tin","danger");return;}
    let paid=0; try{const pr=await apiCall(`/api/payments/booking/${currentBookingId}`,"GET");if(pr&&pr.success)paid=pr.data.reduce((s,p)=>s+p.soTien,0);}catch(e){}
    const rem=currentBookingData.tongTien-paid;
    if(rem<=0){showAlert("Đặt phòng này đã thanh toán đủ","info");return;}
    document.getElementById("paymentInfo").innerHTML=`<div class="alert alert-info"><p><strong>Mã:</strong> #${currentBookingData.maDatPhong}</p><p><strong>Tổng tiền:</strong> ${formatCurrency(currentBookingData.tongTien)}</p><p><strong>Đã thanh toán:</strong> ${formatCurrency(paid)}</p><p><strong>Còn lại:</strong> <span class="text-danger">${formatCurrency(rem)}</span></p></div>`;
    document.getElementById("paymentAmount").max=rem; document.getElementById("paymentAmount").value=rem;
    const m=bootstrap.Modal.getInstance(document.getElementById("bookingDetailModal")); if(m) m.hide();
    new bootstrap.Modal(document.getElementById("paymentModal")).show();
}
async function submitPayment(){
    const amount=parseFloat(document.getElementById("paymentAmount").value), method=document.getElementById("paymentMethod").value;
    if(!amount||amount<=0){showAlert("Vui lòng nhập số tiền hợp lệ","warning");return;}
    if(!method){showAlert("Vui lòng chọn phương thức","warning");return;}
    try {
        const r=await apiCall("/api/payments/user-payment","POST",{maDatPhong:parseInt(currentBookingId),soTien:parseFloat(amount),phuongThuc:method});
        if(r&&r.success){showAlert("Thanh toán thành công!","success");setTimeout(async()=>{bootstrap.Modal.getInstance(document.getElementById("paymentModal")).hide();await loadMyBookings();},2000);}
        else showAlert(r?.message||"Có lỗi xảy ra","danger");
    } catch(e){showAlert("Lỗi kết nối. Vui lòng thử lại.","danger");}
}
function getStatusClass(s){const m={"Pending":"bg-warning","Confirmed":"bg-success","Waiting Payment":"bg-info","Cancelled":"bg-danger","Completed":"bg-primary"};return m[s]||"bg-secondary";}
function getStatusText(s){const m={"Pending":"Chờ xác nhận","Confirmed":"Đã xác nhận","Waiting Payment":"Chờ thanh toán","Cancelled":"Đã hủy","Completed":"Hoàn thành"};return m[s]||s;}
function formatCurrency(a){return new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(parseFloat(a)||0);}
function formatDate(d){if(!d)return"";return new Date(d).toLocaleDateString("vi-VN");}
function formatDateTime(d){if(!d)return"";return new Date(d).toLocaleString("vi-VN");}
function isAuthenticated(){return localStorage.getItem("token")!==null;}
function showAlert(message,type="danger"){const a=document.getElementById("alertMessage");if(a){a.innerHTML=`<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;setTimeout(()=>{a.innerHTML="";},5000);}}
