let allHotels=[],currentHotelId=null;
document.addEventListener("DOMContentLoaded",function(){
    checkAdminAccess(); loadHotels();
    document.getElementById("searchInput").addEventListener("input",displayHotels);
    const ef=document.getElementById("editHotelForm");if(ef)ef.addEventListener("submit",function(e){e.preventDefault();updateHotel();});
    const af=document.getElementById("addRoomTypeForm");if(af)af.addEventListener("submit",function(e){e.preventDefault();addRoomType();});
    const erf=document.getElementById("editRoomTypeForm");if(erf)erf.addEventListener("submit",function(e){e.preventDefault();updateRoomType();});
});
function truncateText(t,n){if(!t||t.length<=n)return t;return t.substring(0,n)+"...";}
function formatCurrency(a){return new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(a);}
async function loadHotels(){
    try{
        const r=await fetch(`${API_URL}/hotels`,{headers:getAuthHeaders()});
        if(!r.ok)throw new Error(`HTTP ${r.status}`);
        const data=await r.json();
        allHotels=data.success&&data.data?data.data:Array.isArray(data)?data:[];
        displayHotels();
    }catch(e){
        showAlert(`Không thể tải danh sách: ${e.message}`,"danger");
        const c=document.getElementById("hotelsGridView");
        if(c)c.innerHTML=`<div class="col-12"><div class="alert alert-warning"><h4>Không thể tải dữ liệu</h4><button class="btn btn-primary" onclick="loadHotels()">Thử lại</button></div></div>`;
    }
}
function displayHotels(){
    const s=document.getElementById("searchInput").value.toLowerCase();
    const f=allHotels.filter(h=>(h.tenKhachSan||"").toLowerCase().includes(s)||(h.thanhPho||"").toLowerCase().includes(s)||(h.diaChi||"").toLowerCase().includes(s));
    const c=document.getElementById("hotelsGridView"); if(!c)return;
    c.innerHTML="";
    if(f.length===0){c.innerHTML=`<div class="col-12 text-center"><div class="alert alert-info"><h4>Không có khách sạn nào</h4><a href="add-hotel.html" class="btn btn-primary">Thêm khách sạn mới</a></div></div>`;return;}
    f.forEach(hotel=>{
        const h={id:hotel.maKhachSan,name:hotel.tenKhachSan||"",city:hotel.thanhPho||"",address:hotel.diaChi||"",rating:hotel.danhGiaTrungBinh||0,images:hotel.hinhAnhs||[],roomTypes:hotel.loaiPhongs||[]};
        const minPrice=h.roomTypes.length>0?Math.min(...h.roomTypes.map(r=>r.giaMotDem||0).filter(p=>p>0)):0;
        let imgUrl="http://localhost:5233/uploads/temp/hotel-placeholder.jpg";
        if(h.images.length>0){const img=h.images[0];const p=typeof img==="object"?img.duongDanAnh:img;if(p){imgUrl=p.startsWith("http")?p:p.startsWith("/uploads")?`http://localhost:5233${p}`:`http://localhost:5233/uploads/hotels/${p}`;}}
        c.innerHTML+=`<div class="col-md-6 col-lg-4 mb-4"><div class="card hotel-card h-100">
            <div class="position-relative">
                <img src="${imgUrl}" class="card-img-top" alt="${h.name}" style="height:250px;object-fit:cover;" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'">
                <div class="position-absolute top-0 end-0 m-2"><span class="badge" style="background:linear-gradient(45deg,#667eea,#764ba2);color:white;"><i class="fas fa-star me-1"></i>${h.rating.toFixed(1)}</span></div>
                ${h.images.length>0?`<div class="position-absolute top-0 start-0 m-2"><span class="badge bg-info"><i class="fas fa-images me-1"></i>${h.images.length} ảnh</span></div>`:`<div class="position-absolute top-0 start-0 m-2"><span class="badge bg-warning"><i class="fas fa-exclamation-triangle me-1"></i>Chưa có ảnh</span></div>`}
            </div>
            <div class="card-body d-flex flex-column">
                <h5 class="card-title">${truncateText(h.name,30)}</h5>
                <div class="mb-2"><small class="text-muted"><i class="fas fa-map-marker-alt me-1"></i>${h.city}</small></div>
                <div class="mb-3"><div class="row">
                    <div class="col-6"><small class="text-muted d-block">Giá từ:</small><span class="fw-bold" style="color:#28a745;">${minPrice>0?formatCurrency(minPrice):"Chưa có"}</span></div>
                    <div class="col-6"><small class="text-muted d-block">Đánh giá:</small><span class="text-warning fw-bold"><i class="fas fa-star"></i> ${h.rating.toFixed(1)}</span></div>
                </div></div>
                <div class="mt-auto"><div class="row g-2">
                    <div class="col-12"><button class="btn btn-outline-info btn-sm w-100" onclick="viewHotelDetails(${h.id})"><i class="fas fa-eye me-1"></i>Xem Chi Tiết & Phòng</button></div>
                    <div class="col-6"><button class="btn btn-outline-warning btn-sm w-100" onclick="editHotel(${h.id})"><i class="fas fa-edit me-1"></i>Sửa</button></div>
                    <div class="col-6"><button class="btn btn-outline-danger btn-sm w-100" onclick="deleteHotel(${h.id})"><i class="fas fa-trash me-1"></i>Xóa</button></div>
                </div></div>
            </div></div></div>`;
    });
}
function getImageUrl(image){
    const base="http://localhost:5233",ph=`${base}/uploads/temp/hotel-placeholder.jpg`;
    if(!image) return ph;
    let p=typeof image==="string"?image.trim():(image.duongDanAnh||image.url||image.path||"");
    if(!p) return ph;
    if(p.startsWith("http")) return p;
    if(p.startsWith("/uploads/")) return `${base}${p}`;
    if(p.startsWith("uploads/")) return `${base}/${p}`;
    return `${base}/uploads/hotels/${p}`;
}
async function viewHotelDetails(hotelId){
    try{
        currentHotelId=hotelId;
        const modal=new bootstrap.Modal(document.getElementById("hotelDetailsModal"));
        const hr=await fetch(`${API_URL}/hotels/${hotelId}`,{headers:getAuthHeaders()});
        if(!hr.ok) throw new Error(`HTTP ${hr.status}`);
        const hd=await hr.json(); const hotel=hd.success&&hd.data?hd.data:hd;
        let rtr; try{rtr=await fetch(`${API_URL}/roomtypes/hotel/${hotelId}`,{headers:getAuthHeaders()});}catch(e){rtr=null;}
        let roomTypes=[];
        if(rtr&&rtr.ok){const rtd=await rtr.json();roomTypes=rtd.success&&rtd.data?rtd.data:Array.isArray(rtd)?rtd:[];}
        const imagesHtml=hotel.hinhAnhs&&hotel.hinhAnhs.length>0
            ?`<div class="mb-4"><h6>Hình Ảnh (${hotel.hinhAnhs.length})</h6><div class="row">${hotel.hinhAnhs.map(img=>`<div class="col-md-3 mb-2"><img src="${getImageUrl(img)}" class="img-fluid rounded" style="height:100px;object-fit:cover;width:100%;" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'"></div>`).join("")}</div></div>`
            :`<div class="mb-4"><h6>Hình Ảnh</h6><div class="alert alert-info">Chưa có hình ảnh nào.</div></div>`;
        const rtHtml=roomTypes.length>0
            ?`<div class="mb-4"><div class="d-flex justify-content-between mb-3"><h6>Loại Phòng (${roomTypes.length})</h6><button class="btn btn-primary btn-sm" onclick="showAddRoomTypeModal(${hotelId})"><i class="fas fa-plus me-1"></i>Thêm</button></div><div class="row">${roomTypes.map(rt=>`<div class="col-md-6 mb-3"><div class="card border"><div class="card-body"><div class="d-flex justify-content-between mb-2"><h6 class="mb-0">${rt.tenLoaiPhong}</h6><div><button class="btn btn-outline-warning btn-sm me-1" onclick="editRoomType(${rt.maLoaiPhong})"><i class="fas fa-edit"></i></button><button class="btn btn-outline-danger btn-sm" onclick="deleteRoomType(${rt.maLoaiPhong})"><i class="fas fa-trash"></i></button></div></div><p class="text-primary fw-bold mb-1">${formatCurrency(rt.giaMotDem)}/đêm</p><p class="text-muted mb-1">Sức chứa: ${rt.sucChua} người</p>${rt.moTa?`<p class="text-muted small mb-0">${rt.moTa}</p>`:""}</div></div></div>`).join("")}</div></div>`
            :`<div class="mb-4"><div class="d-flex justify-content-between mb-3"><h6>Loại Phòng</h6><button class="btn btn-primary btn-sm" onclick="showAddRoomTypeModal(${hotelId})"><i class="fas fa-plus me-1"></i>Thêm</button></div><div class="alert alert-info">Chưa có loại phòng nào.</div></div>`;
        document.getElementById("hotelDetailsContent").innerHTML=`
            <div class="row mb-3"><div class="col-md-6"><p><strong>Địa chỉ:</strong> ${hotel.diaChi}</p><p><strong>Thành phố:</strong> ${hotel.thanhPho}</p><p><strong>Đánh giá:</strong> <span class="text-warning"><i class="fas fa-star"></i> ${hotel.danhGiaTrungBinh?.toFixed(1)||"N/A"}</span></p></div>
            <div class="col-md-6"><p><strong>Tiện ích:</strong> ${hotel.tienNghi||"Chưa cập nhật"}</p><p><strong>Ngày tạo:</strong> ${new Date(hotel.ngayTao).toLocaleDateString("vi-VN")}</p></div></div>
            ${hotel.moTa?`<div class="mb-4"><h6>Mô tả</h6><p>${hotel.moTa}</p></div>`:""}
            ${imagesHtml}${rtHtml}
            <div class="text-end"><button class="btn btn-primary" onclick="editHotel(${hotel.maKhachSan})"><i class="fas fa-edit me-1"></i>Sửa thông tin</button></div>`;
        modal.show();
    }catch(e){showAlert("Không thể tải chi tiết khách sạn","danger");}
}
async function loadHotelImages(hotelId){
    try{
        const r=await fetch(`${API_URL}/hotels/${hotelId}`,{headers:getAuthHeaders()});
        const hd=await r.json(); const hotel=hd.success&&hd.data?hd.data:hd;
        const imgs=hotel.hinhAnhs||[];
        const c=document.getElementById("currentHotelImages"); c.innerHTML="";
        if(imgs.length>0){imgs.forEach((img,i)=>{const p=img.duongDanAnh||"";if(p){const url=`http://localhost:5233${p}`;c.innerHTML+=`<div class="col-md-6 col-lg-4"><div class="position-relative"><img src="${url}" class="img-fluid rounded" style="height:150px;object-fit:cover;width:100%;" onclick="previewImage('${url}','${img.maAnh||i}')" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'"><button class="btn btn-danger btn-sm position-absolute top-0 end-0 m-1" onclick="deleteHotelImage('${img.maAnh||i}','${url}')"><i class="fas fa-times"></i></button></div></div>`;}})}
        else c.innerHTML=`<div class="col-12"><div class="alert alert-info">Chưa có ảnh nào.</div></div>`;
    }catch(e){console.error("Error loading images:",e);}
}
function showAddRoomTypeModal(hotelId){document.getElementById("roomTypeHotelId").value=hotelId;document.getElementById("addRoomTypeForm")?.reset();new bootstrap.Modal(document.getElementById("addRoomTypeModal")).show();}
async function addRoomType(){
    const hid=document.getElementById("roomTypeHotelId").value;
    const name=document.getElementById("roomTypeName").value.trim();
    const price=document.getElementById("roomTypePrice").value;
    const cap=document.getElementById("roomTypeCapacity").value;
    const desc=document.getElementById("roomTypeDescription").value.trim();
    if(!name||!price||!cap){showModalAlert("Vui lòng điền đầy đủ!","danger","addRoomTypeModal");return;}
    try{const r=await fetch(`${API_URL}/roomtypes`,{method:"POST",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify({maKhachSan:parseInt(hid),tenLoaiPhong:name,giaMotDem:parseFloat(price),sucChua:parseInt(cap),moTa:desc})});
        if(r.ok){showModalAlert("Thêm loại phòng thành công!","success","addRoomTypeModal");setTimeout(()=>{bootstrap.Modal.getInstance(document.getElementById("addRoomTypeModal")).hide();if(currentHotelId)viewHotelDetails(currentHotelId);loadHotels();},1500);}
        else{const e=await r.json();showModalAlert(e.message||"Có lỗi xảy ra!","danger","addRoomTypeModal");}
    }catch(e){showModalAlert(`Lỗi: ${e.message}`,"danger","addRoomTypeModal");}
}
async function editRoomType(id){
    try{const r=await fetch(`${API_URL}/roomtypes/${id}`,{headers:getAuthHeaders()});const data=await r.json();const rt=data.success&&data.data?data.data:data;
        document.getElementById("editRoomTypeId").value=rt.maLoaiPhong;
        document.getElementById("editRoomTypeName").value=rt.tenLoaiPhong;
        document.getElementById("editRoomTypePrice").value=rt.giaMotDem;
        document.getElementById("editRoomTypeCapacity").value=rt.sucChua;
        document.getElementById("editRoomTypeDescription").value=rt.moTa||"";
        loadRoomsList(id);
        new bootstrap.Modal(document.getElementById("editRoomTypeModal")).show();
    }catch(e){showAlert("Không thể tải thông tin loại phòng","danger");}
}
async function updateRoomType(){
    const id=document.getElementById("editRoomTypeId").value;
    try{const r=await fetch(`${API_URL}/roomtypes/${id}`,{method:"PUT",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify({tenLoaiPhong:document.getElementById("editRoomTypeName").value,giaMotDem:parseFloat(document.getElementById("editRoomTypePrice").value),sucChua:parseInt(document.getElementById("editRoomTypeCapacity").value),moTa:document.getElementById("editRoomTypeDescription").value})});
        if(r.ok){showAlert("Cập nhật loại phòng thành công!","success");bootstrap.Modal.getInstance(document.getElementById("editRoomTypeModal")).hide();viewHotelDetails(currentHotelId);loadHotels();}
        else{const d=await r.json();showAlert(d.message||"Có lỗi xảy ra!","danger");}
    }catch(e){showAlert("Có lỗi xảy ra!","danger");}
}
async function deleteRoomType(id){
    if(!confirm("Xóa loại phòng này?"))return;
    try{const r=await fetch(`${API_URL}/roomtypes/${id}`,{method:"DELETE",headers:getAuthHeaders()});
        if(r.ok){showAlert("Xóa loại phòng thành công!","success");if(currentHotelId)viewHotelDetails(currentHotelId);loadHotels();}
        else{const e=await r.json();showAlert(e.message||"Có lỗi!","danger");}
    }catch(e){showAlert(`Có lỗi: ${e.message}`,"danger");}
}
async function editHotel(hotelId){
    try{const r=await fetch(`${API_URL}/hotels/${hotelId}`,{headers:getAuthHeaders()});const data=await r.json();const hotel=data.success&&data.data?data.data:data;
        document.getElementById("editHotelId").value=hotel.maKhachSan;
        document.getElementById("editName").value=hotel.tenKhachSan||"";
        document.getElementById("editCity").value=hotel.thanhPho||"";
        document.getElementById("editAddress").value=hotel.diaChi||"";
        document.getElementById("editRating").value=hotel.danhGiaTrungBinh||0;
        document.getElementById("editDescription").value=hotel.moTa||"";
        document.getElementById("editAmenities").value=hotel.tienNghi||"";
        await loadHotelImages(hotel.maKhachSan);
        setupImageUpload(hotel.maKhachSan);
        new bootstrap.Modal(document.getElementById("editHotelModal")).show();
    }catch(e){showAlert("Không thể tải thông tin khách sạn","danger");}
}
async function updateHotel(){
    const id=document.getElementById("editHotelId").value;
    try{const r=await fetch(`${API_URL}/hotels/${id}`,{method:"PUT",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify({tenKhachSan:document.getElementById("editName").value,thanhPho:document.getElementById("editCity").value,diaChi:document.getElementById("editAddress").value,danhGiaTrungBinh:parseFloat(document.getElementById("editRating").value),moTa:document.getElementById("editDescription").value,tienNghi:document.getElementById("editAmenities").value})});
        if(r.ok){showAlert("Cập nhật khách sạn thành công!","success");bootstrap.Modal.getInstance(document.getElementById("editHotelModal")).hide();loadHotels();}
        else{const d=await r.json();showAlert(d.message||"Có lỗi!","danger");}
    }catch(e){showAlert("Có lỗi xảy ra!","danger");}
}
async function deleteHotel(hotelId){
    if(!confirm("Xóa khách sạn này? Tất cả dữ liệu liên quan cũng sẽ bị xóa."))return;
    try{const r=await fetch(`${API_URL}/hotels/${hotelId}`,{method:"DELETE",headers:getAuthHeaders()});
        if(r.ok){showAlert("Xóa khách sạn thành công!","success");loadHotels();}
        else{const d=await r.json();showAlert(d.message||"Có lỗi!","danger");}
    }catch(e){showAlert("Có lỗi xảy ra!","danger");}
}
function setupImageUpload(hotelId){
    const uz=document.getElementById("uploadZone"),ii=document.getElementById("imageInput"),ub=document.getElementById("uploadBtn");
    if(!uz||!ii||!ub)return;
    let selectedFiles=[];
    uz.onclick=()=>ii.click();
    ii.onchange=(e)=>{selectedFiles=Array.from(e.target.files);const preview=document.getElementById("uploadPreview");preview.innerHTML=selectedFiles.length>0?`<h6 class="mt-3">Ảnh đã chọn (${selectedFiles.length}):</h6>`:"";selectedFiles.forEach(f=>{const reader=new FileReader();reader.onload=e=>{const div=document.createElement("div");div.className="d-flex align-items-center mb-2 p-2 border rounded";div.innerHTML=`<img src="${e.target.result}" style="width:50px;height:50px;object-fit:cover;" class="rounded me-2"><small class="text-muted">${f.name}</small>`;preview.appendChild(div);};reader.readAsDataURL(f);});ub.disabled=selectedFiles.length===0;};
    ub.onclick=async()=>{if(!selectedFiles.length)return;const orig=ub.innerHTML;ub.disabled=true;ub.innerHTML='<i class="fas fa-spinner fa-spin me-1"></i>Đang upload...';
        try{const fd=new FormData();selectedFiles.forEach(f=>fd.append("images",f));const r=await fetch(`${API_URL}/hotels/${hotelId}/images`,{method:"POST",headers:{Authorization:`Bearer ${localStorage.getItem("token")}`},body:fd});if(!r.ok)throw new Error("Upload failed");const res=await r.json();showAlert(`Upload thành công ${res.count||selectedFiles.length} ảnh!`,"success");selectedFiles=[];ii.value="";document.getElementById("uploadPreview").innerHTML="";ub.disabled=true;ub.innerHTML=orig;await loadHotelImages(hotelId);await loadHotels();}
        catch(e){showAlert(`Lỗi upload: ${e.message}`,"danger");ub.disabled=false;ub.innerHTML=orig;}};
}
function previewImage(url,id){const pi=document.getElementById("previewImage"),db=document.getElementById("deleteImageBtn");if(pi&&db){pi.src=url;db.onclick=()=>deleteHotelImage(id);new bootstrap.Modal(document.getElementById("imagePreviewModal")).show();}}
async function deleteHotelImage(imageId,imageUrl){
    if(!confirm("Xóa ảnh này?"))return;
    try{const hotelId=document.getElementById("editHotelId").value;const imagePath=imageUrl?imageUrl.replace("http://localhost:5233",""):"";
        const r=await fetch(`${API_URL}/hotels/${hotelId}/images`,{method:"DELETE",headers:getAuthHeaders(),body:JSON.stringify({imagePath})});
        if(r.ok){showAlert("Xóa ảnh thành công!","success");const m=bootstrap.Modal.getInstance(document.getElementById("imagePreviewModal"));if(m)m.hide();setTimeout(async()=>{await loadHotelImages(hotelId);await loadHotels();},500);}
        else showAlert("Có lỗi khi xóa ảnh!","danger");
    }catch(e){showAlert(`Có lỗi: ${e.message}`,"danger");}
}
async function loadRoomsList(roomTypeId){
    try{const r=await fetch(`${API_URL}/rooms/type/${roomTypeId}`,{headers:getAuthHeaders()});if(r.ok){const data=await r.json();displayRoomsList(data.success&&data.data?data.data:[]);}}catch(e){}
}
function displayRoomsList(rooms){
    const c=document.getElementById("currentRoomsList");
    if(!rooms||rooms.length===0){c.innerHTML='<p class="text-muted mb-0">Chưa có phòng nào.</p>';return;}
    const sClass=s=>s==="Available"?"bg-success":s==="Occupied"?"bg-warning text-dark":"bg-info text-dark";
    const sText=s=>s==="Available"?"Có thể đặt":s==="Occupied"?"Đã có khách":"Bảo trì";
    c.innerHTML=rooms.map(r=>`<div class="d-flex justify-content-between align-items-center border-bottom py-2">
        <div><strong>Phòng ${r.soPhong}</strong> <span class="badge ${sClass(r.trangThai)} ms-2" id="sb-${r.maPhong}">${sText(r.trangThai)}</span></div>
        <div><select class="form-select form-select-sm me-1" style="width:120px;display:inline-block;" onchange="updateRoomStatusDirect(${r.maPhong},this.value)">
            <option value="Available" ${r.trangThai==="Available"?"selected":""}>Có thể đặt</option>
            <option value="Occupied" ${r.trangThai==="Occupied"?"selected":""}>Đã có khách</option>
            <option value="Maintenance" ${r.trangThai==="Maintenance"?"selected":""}>Bảo trì</option>
        </select><button class="btn btn-sm btn-outline-danger" onclick="deleteRoom(${r.maPhong})"><i class="fas fa-trash"></i></button></div>
    </div>`).join("");
}
async function addRoomToType(){
    const num=document.getElementById("newRoomNumber").value.trim(),status=document.getElementById("newRoomStatus").value,rtId=document.getElementById("editRoomTypeId").value;
    if(!num){showModalAlert("Vui lòng nhập số phòng!","danger","editRoomTypeModal");return;}
    try{const r=await fetch(`${API_URL}/rooms`,{method:"POST",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify({maLoaiPhong:parseInt(rtId),soPhong:num,trangThai:status})});
        if(r.ok){showModalAlert("Thêm phòng thành công!","success","editRoomTypeModal");document.getElementById("newRoomNumber").value="";loadRoomsList(rtId);}
        else{const e=await r.json();showModalAlert(e.message||"Có lỗi!","danger","editRoomTypeModal");}
    }catch(e){showModalAlert("Có lỗi xảy ra!","danger","editRoomTypeModal");}
}
async function updateRoomStatusDirect(roomId,newStatus){
    try{const gr=await fetch(`${API_URL}/rooms/${roomId}`,{headers:getAuthHeaders()});const rd=await gr.json();const room=rd.success&&rd.data?rd.data:rd;
        const r=await fetch(`${API_URL}/rooms/${roomId}`,{method:"PUT",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify({soPhong:room.soPhong,trangThai:newStatus})});
        if(r.ok){const sb=document.getElementById(`sb-${roomId}`);const sText=newStatus==="Available"?"Có thể đặt":newStatus==="Occupied"?"Đã có khách":"Bảo trì";const sClass=newStatus==="Available"?"bg-success":newStatus==="Occupied"?"bg-warning text-dark":"bg-info text-dark";if(sb){sb.className=`badge ${sClass} ms-2`;sb.textContent=sText;}}
    }catch(e){console.error("Error:",e);}
}
async function deleteRoom(id){
    if(!confirm("Xóa phòng này?"))return;
    try{const r=await fetch(`${API_URL}/rooms/${id}`,{method:"DELETE",headers:getAuthHeaders()});if(r.ok){showModalAlert("Xóa phòng thành công!","success","editRoomTypeModal");const rtId=document.getElementById("editRoomTypeId").value;loadRoomsList(rtId);}else showModalAlert("Có lỗi xảy ra!","danger","editRoomTypeModal");}
    catch(e){showModalAlert("Có lỗi xảy ra!","danger","editRoomTypeModal");}
}
function showModalAlert(message,type="danger",modalId){
    const modal=document.getElementById(modalId); if(!modal)return;
    let alertDiv=modal.querySelector(".modal-alert");
    if(!alertDiv){alertDiv=document.createElement("div");alertDiv.className="modal-alert";const b=modal.querySelector(".modal-body");if(b)b.insertBefore(alertDiv,b.firstChild);}
    alertDiv.innerHTML=`<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
    setTimeout(()=>{if(alertDiv)alertDiv.innerHTML="";},5000);
}
function showAlert(m,t="danger"){const a=document.getElementById("alertMessage");if(a){a.innerHTML=`<div class="alert alert-${t} alert-dismissible fade show">${m}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;setTimeout(()=>{a.innerHTML="";},5000);}}
