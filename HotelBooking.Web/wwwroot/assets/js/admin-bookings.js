let currentBookings=[],currentPage=1,itemsPerPage=10,currentBookingId=null;
document.addEventListener("DOMContentLoaded",function(){
    if(!isAuthenticated()||!isAdmin()){window.location.href="../login.html";return;}
    loadBookings();
    document.getElementById("searchInput").addEventListener("input",filterBookings);
    document.getElementById("statusFilter").addEventListener("change",filterBookings);
    document.getElementById("dateFilter").addEventListener("change",filterBookings);
});
async function loadBookings(){
    try{const r=await apiCall("/api/bookings","GET");if(r.success){currentBookings=r.data;displayBookings(currentBookings);updatePagination(currentBookings.length);}else showAlert(r.message||"Lỗi tải","danger");}
    catch(e){showAlert("Lỗi tải danh sách đặt phòng","danger");}
}
function displayBookings(bookings){
    const tbody=document.getElementById("bookingsTableBody");
    if(!bookings||bookings.length===0){tbody.innerHTML=`<tr><td colspan="9" class="text-center py-4"><p class="text-muted">Không có đặt phòng nào</p></td></tr>`;return;}
    const start=(currentPage-1)*itemsPerPage;
    const paged=bookings.slice(start,start+itemsPerPage);
    tbody.innerHTML=paged.map(b=>`<tr>
        <td>#${b.maDatPhong}</td><td>${b.hoTenKhach}</td><td>${b.tenKhachSan}</td><td>${b.soPhong}</td>
        <td>${formatDate(b.ngayNhanPhong)}</td><td>${formatDate(b.ngayTraPhong)}</td>
        <td class="text-end">${formatCurrency(b.tongTien)}</td>
        <td><span class="badge ${getStatusClass(b.trangThai)}">${getStatusText(b.trangThai)}</span></td>
        <td>
            <button class="btn btn-sm btn-outline-primary" onclick="viewBookingDetail(${b.maDatPhong})"><i class="bi bi-eye"></i></button>
            ${b.trangThai==="Pending"?`<button class="btn btn-sm btn-outline-success" onclick="confirmBooking(${b.maDatPhong})"><i class="bi bi-check"></i></button>`:""}
            ${b.trangThai!=="Cancelled"&&b.trangThai!=="Completed"?`<button class="btn btn-sm btn-outline-danger" onclick="cancelBookingAdmin(${b.maDatPhong})"><i class="bi bi-x"></i></button>`:""}
        </td></tr>`).join("");
}
function filterBookings(){
    const s=document.getElementById("searchInput").value.toLowerCase();
    const st=document.getElementById("statusFilter").value;
    const d=document.getElementById("dateFilter").value;
    let f=currentBookings.filter(b=>{
        const ms=b.maDatPhong.toString().includes(s)||b.hoTenKhach.toLowerCase().includes(s)||b.tenKhachSan.toLowerCase().includes(s);
        return ms&&(!st||b.trangThai===st)&&(!d||b.ngayNhanPhong.startsWith(d));
    });
    currentPage=1;displayBookings(f);updatePagination(f.length);
}
async function viewBookingDetail(id){
    try{
        const r=await apiCall(`/api/bookings/${id}`,"GET");if(!r.success){showAlert("Lỗi","danger");return;}
        const b=r.data; currentBookingId=id;
        document.getElementById("bookingDetails").innerHTML=`
            <div class="row"><div class="col-md-6">
                <h6>Thông tin khách hàng</h6><p><strong>Họ tên:</strong> ${b.hoTenKhach}</p><p><strong>Email:</strong> ${b.emailKhach}</p><p><strong>Điện thoại:</strong> ${b.soDienThoaiKhach||"Chưa cập nhật"}</p>
                <h6 class="mt-3">Thông tin khách sạn</h6><p><strong>Tên:</strong> ${b.tenKhachSan}</p><p><strong>Địa chỉ:</strong> ${b.diaChiKhachSan}</p>
            </div><div class="col-md-6">
                <h6>Thông tin đặt phòng</h6><p><strong>Mã:</strong> #${b.maDatPhong}</p>
                <p><strong>Loại phòng:</strong> ${b.tenLoaiPhong}</p><p><strong>Số phòng:</strong> ${b.soPhong}</p>
                <p><strong>Nhận phòng:</strong> ${formatDate(b.ngayNhanPhong)}</p><p><strong>Trả phòng:</strong> ${formatDate(b.ngayTraPhong)}</p>
                <p><strong>Số đêm:</strong> ${b.soDem}</p><p><strong>Tổng tiền:</strong> ${formatCurrency(b.tongTien)}</p>
                <p><strong>Trạng thái:</strong> <span class="badge ${getStatusClass(b.trangThai)}">${getStatusText(b.trangThai)}</span></p>
            </div></div>`;
        const cb=document.getElementById("confirmBtn"), ca=document.getElementById("cancelBtn");
        if(cb) cb.style.display=b.trangThai==="Pending"?"inline-block":"none";
        if(ca) ca.style.display=b.trangThai!=="Cancelled"&&b.trangThai!=="Completed"?"inline-block":"none";
        new bootstrap.Modal(document.getElementById("bookingModal")).show();
    }catch(e){showAlert("Lỗi tải chi tiết","danger");}
}
async function confirmBooking(id){if(!confirm("Xác nhận đặt phòng này?"))return;await updateBookingStatus(id||currentBookingId,"Confirmed");}
async function cancelBookingAdmin(id){if(!confirm("Hủy đặt phòng này?"))return;await updateBookingStatus(id||currentBookingId,"Cancelled");}
async function updateBookingStatus(id,status){
    try{
        const r=await apiCall(`/api/bookings/${id}/status`,"PATCH",status);
        if(r.success){showAlert(`${getStatusText(status)} thành công`,"success");const m=bootstrap.Modal.getInstance(document.getElementById("bookingModal"));if(m)m.hide();loadBookings();}
        else showAlert(r.message||"Lỗi","danger");
    }catch(e){showAlert("Lỗi cập nhật trạng thái","danger");}
}
function updatePagination(total){
    const pages=Math.ceil(total/itemsPerPage), p=document.getElementById("pagination"); p.innerHTML="";
    if(pages<=1) return;
    p.innerHTML+=`<li class="page-item ${currentPage===1?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage-1});return false;">Trước</a></li>`;
    for(let i=1;i<=pages;i++) p.innerHTML+=`<li class="page-item ${i===currentPage?"active":""}"><a class="page-link" href="#" onclick="changePage(${i});return false;">${i}</a></li>`;
    p.innerHTML+=`<li class="page-item ${currentPage===pages?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage+1});return false;">Sau</a></li>`;
}
function changePage(page){if(page>=1&&page<=Math.ceil(currentBookings.length/itemsPerPage)){currentPage=page;displayBookings(currentBookings);updatePagination(currentBookings.length);}}
function getStatusClass(s){const m={"Pending":"bg-warning","Confirmed":"bg-success","Cancelled":"bg-danger","Completed":"bg-info"};return m[s]||"bg-secondary";}
function getStatusText(s){const m={"Pending":"Chờ xác nhận","Confirmed":"Đã xác nhận","Cancelled":"Đã hủy","Completed":"Hoàn thành"};return m[s]||s;}
function formatCurrency(a){return new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(a);}
function formatDate(d){if(!d)return"";return new Date(d).toLocaleDateString("vi-VN");}
function showAlert(m,t="danger"){const a=document.getElementById("alertMessage");if(a){a.innerHTML=`<div class="alert alert-${t} alert-dismissible fade show">${m}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;setTimeout(()=>{a.innerHTML="";},5000);}}
