let allHotels = [];
let currentView = "grid";
let currentHotelId = null;

document.addEventListener("DOMContentLoaded", function() {
    checkAdminAccess();
    loadHotels();
    setupEventListeners();
});

function setupEventListeners() {
    document.getElementById("searchInput").addEventListener("input", filterHotels);
    const editHotelForm = document.getElementById("editHotelForm");
    if (editHotelForm) editHotelForm.addEventListener("submit", function(e) { e.preventDefault(); updateHotel(); });
    const addRoomTypeForm = document.getElementById("addRoomTypeForm");
    if (addRoomTypeForm) addRoomTypeForm.addEventListener("submit", function(e) { e.preventDefault(); addRoomType(); });
    const editRoomTypeForm = document.getElementById("editRoomTypeForm");
    if (editRoomTypeForm) editRoomTypeForm.addEventListener("submit", function(e) { e.preventDefault(); updateRoomType(); });
}

function switchView(view) { currentView = "grid"; displayHotels(); }
function truncateText(text, maxLength) { if (!text || text.length <= maxLength) return text; return text.substring(0, maxLength) + "..."; }

async function loadHotels() {
    try {
        const url = `${API_URL}/hotels`;
        const response = await fetch(url, { method: "GET", headers: { "Content-Type": "application/json", ...getAuthHeaders() } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        allHotels = data.success && data.data ? data.data : Array.isArray(data) ? data : [];
        displayHotels();
    } catch (error) {
        showAlert(`Không thể tải danh sách khách sạn: ${error.message}`, "danger");
        const container = document.getElementById("hotelsGridView");
        if (container) container.innerHTML = `<div class="col-12 text-center"><div class="alert alert-warning"><h4>Không thể tải dữ liệu</h4><button class="btn btn-primary" onclick="loadHotels()">Thử lại</button></div></div>`;
    }
}

function displayHotels() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase();
    const filtered = allHotels.filter(hotel => {
        const name = (hotel.tenKhachSan || hotel.name || "").toLowerCase();
        const city = (hotel.thanhPho || hotel.city || "").toLowerCase();
        const address = (hotel.diaChi || hotel.address || "").toLowerCase();
        return name.includes(searchTerm) || city.includes(searchTerm) || address.includes(searchTerm);
    });
    displayGridView(filtered);
}

function displayGridView(hotels) {
    const container = document.getElementById("hotelsGridView");
    if (!container) return;
    container.innerHTML = "";
    if (hotels.length === 0) { container.innerHTML = `<div class="col-12 text-center"><div class="alert alert-info"><h4>Không có khách sạn nào</h4><a href="/Admin/AddHotel" class="btn btn-primary">Thêm khách sạn mới</a></div></div>`; return; }
    hotels.forEach(hotel => { const hotelData = mapHotelData(hotel); container.innerHTML += createHotelCard(hotelData); });
}

function mapHotelData(hotel) {
    return {
        id: hotel.maKhachSan || hotel.id,
        name: hotel.tenKhachSan || hotel.name || "Không có tên",
        address: hotel.diaChi || hotel.address || "Không có địa chỉ",
        city: hotel.thanhPho || hotel.city || "",
        description: hotel.moTa || hotel.description || "",
        rating: hotel.danhGiaTrungBinh || hotel.rating || 0,
        price: hotel.giaPhongThapNhat || hotel.price || 0,
        createdAt: hotel.ngayTao || hotel.createdAt || new Date(),
        amenities: hotel.tienNghi || hotel.amenities || "",
        images: hotel.hinhAnhs || hotel.images || [],
        roomTypes: hotel.loaiPhongs || hotel.roomTypes || [],
    };
}

function createHotelCard(hotel) {
    const minPrice = hotel.roomTypes && hotel.roomTypes.length > 0 ? Math.min(...hotel.roomTypes.map(r => r.giaMotDem || r.price || 0).filter(p => p > 0)) : hotel.price || 0;
    let imageUrl = "http://localhost:5233/uploads/temp/hotel-placeholder.jpg";
    if (hotel.images && hotel.images.length > 0) imageUrl = getImageUrl(hotel.images[0]);
    return `
        <div class="col-md-6 col-lg-4 mb-4">
            <div class="card hotel-card h-100">
                <div class="position-relative">
                    <img src="${imageUrl}" class="card-img-top" alt="${hotel.name}" style="height:250px;object-fit:cover;" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'">
                    <div class="position-absolute top-0 end-0 m-2"><span class="badge" style="background:linear-gradient(45deg,#667eea,#764ba2);color:white;"><i class="fas fa-star me-1"></i>${hotel.rating.toFixed(1)}</span></div>
                    ${hotel.images && hotel.images.length > 0 ? `<div class="position-absolute top-0 start-0 m-2"><span class="badge bg-info"><i class="fas fa-images me-1"></i>${hotel.images.length} ảnh</span></div>` : `<div class="position-absolute top-0 start-0 m-2"><span class="badge bg-warning"><i class="fas fa-exclamation-triangle me-1"></i>Chưa có ảnh</span></div>`}
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title" title="${hotel.name}">${hotel.name.substring(0,30)}${hotel.name.length>30?"...":""}</h5>
                    <div class="mb-2"><small class="text-muted"><i class="fas fa-map-marker-alt me-1"></i>${hotel.city}</small></div>
                    <div class="mb-3">
                        <div class="row">
                            <div class="col-6"><small class="text-muted d-block">Giá từ:</small><span class="fw-bold" style="color:#28a745;">${minPrice > 0 ? formatCurrency(minPrice) : "Chưa có"}</span></div>
                            <div class="col-6"><small class="text-muted d-block">Đánh giá:</small><span class="text-warning fw-bold"><i class="fas fa-star"></i> ${hotel.rating.toFixed(1)}</span></div>
                        </div>
                    </div>
                    <div class="mt-auto">
                        <div class="row g-2">
                            <div class="col-12"><button type="button" class="btn btn-outline-info btn-sm w-100" onclick="viewHotelDetails(${hotel.id})"><i class="fas fa-eye me-1"></i>Xem Chi Tiết & Phòng</button></div>
                            <div class="col-6"><button type="button" class="btn btn-outline-warning btn-sm w-100" onclick="editHotel(${hotel.id})"><i class="fas fa-edit me-1"></i>Sửa</button></div>
                            <div class="col-6"><button type="button" class="btn btn-outline-danger btn-sm w-100" onclick="deleteHotel(${hotel.id})"><i class="fas fa-trash me-1"></i>Xóa</button></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>`;
}

function getImageUrl(image) {
    const baseUrl = "http://localhost:5233";
    const placeholder = `${baseUrl}/uploads/temp/hotel-placeholder.jpg`;
    if (!image) return placeholder;
    let imagePath = typeof image === "string" ? image.trim() : (image.duongDanAnh || image.url || image.path || "");
    if (!imagePath) return placeholder;
    if (imagePath.startsWith("http")) return imagePath;
    if (imagePath.startsWith("/uploads/")) return `${baseUrl}/${imagePath.substring(1)}`;
    if (imagePath.startsWith("uploads/")) return `${baseUrl}/${imagePath}`;
    return `${baseUrl}/uploads/hotels/${imagePath}`;
}

function formatCurrency(a) { return new Intl.NumberFormat("vi-VN", { style:"currency", currency:"VND" }).format(a); }
function filterHotels() { displayHotels(); }

async function loadHotelImages(hotelId) {
    try {
        const response = await fetch(`${API_URL}/hotels/${hotelId}`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const hotelData = await response.json();
        const hotel = hotelData.success && hotelData.data ? hotelData.data : hotelData;
        const images = hotel.hinhAnhs || [];
        const container = document.getElementById("currentHotelImages");
        container.innerHTML = "";
        if (images && images.length > 0) {
            images.forEach((image, index) => {
                const imageId = image.maAnh || image.maHinhAnh || index;
                const imagePath = image.duongDanAnh || "";
                if (imagePath) {
                    const imgUrl = `http://localhost:5233${imagePath}`;
                    container.innerHTML += `
                        <div class="col-md-6 col-lg-4">
                            <div class="image-item position-relative">
                                <img src="${imgUrl}" class="img-fluid rounded" style="height:150px;object-fit:cover;width:100%;cursor:pointer;" onclick="previewImage('${imgUrl}', '${imageId}')" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'">
                                <button class="btn btn-danger btn-sm position-absolute top-0 end-0 m-1" onclick="deleteHotelImage('${imageId}', '${imgUrl}')"><i class="fas fa-times"></i></button>
                            </div>
                        </div>`;
                }
            });
        } else container.innerHTML = `<div class="col-12"><div class="alert alert-info">Khách sạn này chưa có ảnh nào.</div></div>`;
    } catch (error) { console.error("Error loading hotel images:", error); }
}

async function viewHotelDetails(hotelId) {
    try {
        currentHotelId = hotelId;
        const modal = new bootstrap.Modal(document.getElementById("hotelDetailsModal"));
        const hotelResponse = await fetch(`${API_URL}/hotels/${hotelId}`, { headers: getAuthHeaders() });
        if (!hotelResponse.ok) throw new Error(`HTTP ${hotelResponse.status}`);
        const hotelData = await hotelResponse.json();
        const hotel = hotelData.success && hotelData.data ? hotelData.data : hotelData;
        let roomTypesResponse;
        try { roomTypesResponse = await fetch(`${API_URL}/roomtypes/hotel/${hotelId}`, { headers: getAuthHeaders() }); }
        catch (e) { roomTypesResponse = null; }
        let roomTypes = [];
        if (roomTypesResponse && roomTypesResponse.ok) {
            const rtData = await roomTypesResponse.json();
            roomTypes = rtData.success && rtData.data ? rtData.data : Array.isArray(rtData) ? rtData : [];
        }
        let imagesHtml = hotel.hinhAnhs && hotel.hinhAnhs.length > 0
            ? `<div class="mb-4"><h6>Hình Ảnh (${hotel.hinhAnhs.length})</h6><div class="row">${hotel.hinhAnhs.map(img => `<div class="col-md-3 mb-2"><img src="${getImageUrl(img)}" class="img-fluid rounded" style="height:100px;object-fit:cover;width:100%;cursor:pointer;" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'"></div>`).join("")}</div></div>`
            : `<div class="mb-4"><h6>Hình Ảnh</h6><div class="alert alert-info"><p class="mb-0">Chưa có hình ảnh nào.</p></div></div>`;
        let roomTypesHtml = roomTypes && roomTypes.length > 0
            ? `<div class="mb-4"><div class="d-flex justify-content-between align-items-center mb-3"><h6>Loại Phòng (${roomTypes.length})</h6><button class="btn btn-primary btn-sm" onclick="showAddRoomTypeModal(${hotelId})"><i class="fas fa-plus me-1"></i>Thêm Loại Phòng</button></div><div class="row">${roomTypes.map(rt => `<div class="col-md-6 mb-3"><div class="card border"><div class="card-body"><div class="d-flex justify-content-between align-items-start mb-2"><h6 class="card-title mb-0">${rt.tenLoaiPhong}</h6><div class="btn-group btn-group-sm"><button class="btn btn-outline-warning btn-sm" onclick="editRoomType(${rt.maLoaiPhong})"><i class="fas fa-edit"></i></button><button class="btn btn-outline-danger btn-sm" onclick="deleteRoomType(${rt.maLoaiPhong})"><i class="fas fa-trash"></i></button></div></div><p class="text-primary fw-bold mb-1">${formatCurrency(rt.giaMotDem)}/đêm</p><p class="text-muted mb-1"><i class="fas fa-users"></i> Sức chứa: ${rt.sucChua} người</p>${rt.moTa ? `<p class="text-muted small mb-0">${rt.moTa}</p>` : ""}</div></div></div>`).join("")}</div></div>`
            : `<div class="mb-4"><div class="d-flex justify-content-between align-items-center mb-3"><h6>Loại Phòng</h6><button class="btn btn-primary btn-sm" onclick="showAddRoomTypeModal(${hotelId})"><i class="fas fa-plus me-1"></i>Thêm Loại Phòng</button></div><div class="alert alert-info"><p class="mb-0">Chưa có loại phòng nào.</p></div></div>`;
        document.getElementById("hotelDetailsContent").innerHTML = `
            <div class="row mb-3">
                <div class="col-md-6">
                    <p><strong>Địa chỉ:</strong> ${hotel.diaChi}</p>
                    <p><strong>Thành phố:</strong> ${hotel.thanhPho}</p>
                    <p><strong>Đánh giá:</strong> <span class="text-warning"><i class="fas fa-star"></i> ${hotel.danhGiaTrungBinh?.toFixed(1)||"Chưa có"}</span></p>
                </div>
                <div class="col-md-6">
                    <p><strong>Tiện ích:</strong> ${hotel.tienNghi || "Chưa cập nhật"}</p>
                    <p><strong>Ngày tạo:</strong> ${new Date(hotel.ngayTao||hotel.createdAt).toLocaleDateString("vi-VN")}</p>
                </div>
            </div>
            ${hotel.moTa ? `<div class="mb-4"><h6>Mô tả</h6><p>${hotel.moTa}</p></div>` : ""}
            ${imagesHtml}
            ${roomTypesHtml}
            <div class="text-end"><button class="btn btn-primary" onclick="editHotel(${hotel.maKhachSan||hotel.id})"><i class="fas fa-edit me-1"></i>Sửa thông tin</button></div>`;
        modal.show();
    } catch (error) { console.error("Error:", error); showAlert("Không thể tải chi tiết khách sạn", "danger"); }
}

function showAddRoomTypeModal(hotelId) {
    document.getElementById("roomTypeHotelId").value = hotelId;
    if (document.getElementById("addRoomTypeForm")) document.getElementById("addRoomTypeForm").reset();
    new bootstrap.Modal(document.getElementById("addRoomTypeModal")).show();
}

async function addRoomType() {
    const hotelId = document.getElementById("roomTypeHotelId").value;
    const name = document.getElementById("roomTypeName").value.trim();
    const price = document.getElementById("roomTypePrice").value;
    const capacity = document.getElementById("roomTypeCapacity").value;
    const desc = document.getElementById("roomTypeDescription").value.trim();
    if (!name || !price || !capacity) { showModalAlert("Vui lòng điền đầy đủ thông tin!", "danger", "addRoomTypeModal"); return; }
    try {
        const response = await fetch(`${API_URL}/roomtypes`, { method: "POST", headers: { "Content-Type": "application/json", ...getAuthHeaders() }, body: JSON.stringify({ maKhachSan: parseInt(hotelId), tenLoaiPhong: name, giaMotDem: parseFloat(price), sucChua: parseInt(capacity), moTa: desc }) });
        if (response.ok) {
            showModalAlert("Thêm loại phòng thành công!", "success", "addRoomTypeModal");
            setTimeout(() => { bootstrap.Modal.getInstance(document.getElementById("addRoomTypeModal")).hide(); if (currentHotelId) viewHotelDetails(currentHotelId); loadHotels(); }, 1500);
        } else { const err = await response.json(); showModalAlert(err.message || "Có lỗi xảy ra!", "danger", "addRoomTypeModal"); }
    } catch (error) { showModalAlert(`Lỗi kết nối: ${error.message}`, "danger", "addRoomTypeModal"); }
}

async function editRoomType(roomTypeId) {
    try {
        const response = await fetch(`${API_URL}/roomtypes/${roomTypeId}`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const rt = data.success && data.data ? data.data : data;
        document.getElementById("editRoomTypeId").value = rt.maLoaiPhong;
        document.getElementById("editRoomTypeName").value = rt.tenLoaiPhong;
        document.getElementById("editRoomTypePrice").value = rt.giaMotDem;
        document.getElementById("editRoomTypeCapacity").value = rt.sucChua;
        document.getElementById("editRoomTypeDescription").value = rt.moTa || "";
        loadRoomsList(roomTypeId);
        new bootstrap.Modal(document.getElementById("editRoomTypeModal")).show();
    } catch (error) { showAlert("Không thể tải thông tin loại phòng", "danger"); }
}

async function updateRoomType() {
    const id = document.getElementById("editRoomTypeId").value;
    try {
        const response = await fetch(`${API_URL}/roomtypes/${id}`, { method: "PUT", headers: { "Content-Type": "application/json", ...getAuthHeaders() }, body: JSON.stringify({ tenLoaiPhong: document.getElementById("editRoomTypeName").value, giaMotDem: parseFloat(document.getElementById("editRoomTypePrice").value), sucChua: parseInt(document.getElementById("editRoomTypeCapacity").value), moTa: document.getElementById("editRoomTypeDescription").value }) });
        if (response.ok) { showAlert("Cập nhật loại phòng thành công!", "success"); bootstrap.Modal.getInstance(document.getElementById("editRoomTypeModal")).hide(); viewHotelDetails(currentHotelId); loadHotels(); }
        else { const data = await response.json(); showAlert(data.message || "Có lỗi xảy ra!", "danger"); }
    } catch (error) { showAlert("Có lỗi xảy ra!", "danger"); }
}

async function deleteRoomType(roomTypeId) {
    if (!confirm("Bạn có chắc chắn muốn xóa loại phòng này?")) return;
    try {
        const response = await fetch(`${API_URL}/roomtypes/${roomTypeId}`, { method: "DELETE", headers: getAuthHeaders() });
        if (response.ok) { showAlert("Xóa loại phòng thành công!", "success"); if (currentHotelId) viewHotelDetails(currentHotelId); loadHotels(); }
        else { const err = await response.json(); showAlert(err.message || "Có lỗi xảy ra!", "danger"); }
    } catch (error) { showAlert(`Có lỗi xảy ra: ${error.message}`, "danger"); }
}

async function editHotel(hotelId) {
    try {
        const response = await fetch(`${API_URL}/hotels/${hotelId}`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const hotel = data.success && data.data ? data.data : data;
        const hd = mapHotelData(hotel);
        document.getElementById("editHotelId").value = hd.id;
        document.getElementById("editName").value = hd.name;
        document.getElementById("editCity").value = hd.city;
        document.getElementById("editAddress").value = hd.address;
        document.getElementById("editRating").value = hd.rating;
        document.getElementById("editDescription").value = hd.description;
        document.getElementById("editAmenities").value = hd.amenities;
        await loadHotelImages(hd.id);
        setupImageUpload(hd.id);
        new bootstrap.Modal(document.getElementById("editHotelModal")).show();
    } catch (error) { showAlert("Không thể tải thông tin khách sạn", "danger"); }
}

async function updateHotel() {
    const id = document.getElementById("editHotelId").value;
    try {
        const response = await fetch(`${API_URL}/hotels/${id}`, { method: "PUT", headers: { "Content-Type": "application/json", ...getAuthHeaders() }, body: JSON.stringify({ tenKhachSan: document.getElementById("editName").value, thanhPho: document.getElementById("editCity").value, diaChi: document.getElementById("editAddress").value, danhGiaTrungBinh: parseFloat(document.getElementById("editRating").value), moTa: document.getElementById("editDescription").value, tienNghi: document.getElementById("editAmenities").value }) });
        if (response.ok) { showAlert("Cập nhật khách sạn thành công!", "success"); bootstrap.Modal.getInstance(document.getElementById("editHotelModal")).hide(); loadHotels(); }
        else { const data = await response.json(); showAlert(data.message || "Có lỗi xảy ra!", "danger"); }
    } catch (error) { showAlert("Có lỗi xảy ra!", "danger"); }
}

async function deleteHotel(hotelId) {
    if (!confirm("Bạn có chắc chắn muốn xóa khách sạn này?")) return;
    try {
        const response = await fetch(`${API_URL}/hotels/${hotelId}`, { method: "DELETE", headers: getAuthHeaders() });
        if (response.ok) { showAlert("Xóa khách sạn thành công!", "success"); loadHotels(); }
        else { const data = await response.json(); showAlert(data.message || "Có lỗi xảy ra!", "danger"); }
    } catch (error) { showAlert("Có lỗi xảy ra!", "danger"); }
}

function setupImageUpload(hotelId) {
    const uploadZone = document.getElementById("uploadZone");
    const imageInput = document.getElementById("imageInput");
    const uploadBtn = document.getElementById("uploadBtn");
    if (!uploadZone || !imageInput || !uploadBtn) return;
    let selectedFiles = [];
    uploadZone.onclick = () => imageInput.click();
    imageInput.onchange = (e) => {
        selectedFiles = Array.from(e.target.files);
        const preview = document.getElementById("uploadPreview");
        preview.innerHTML = selectedFiles.length > 0 ? `<h6 class="mt-3">Ảnh đã chọn (${selectedFiles.length}):</h6>` : "";
        selectedFiles.forEach((file, i) => {
            const reader = new FileReader();
            reader.onload = e => { const div = document.createElement("div"); div.className = "d-flex align-items-center mb-2 p-2 border rounded"; div.innerHTML = `<img src="${e.target.result}" style="width:50px;height:50px;object-fit:cover;" class="rounded me-2"><div class="flex-grow-1"><small class="text-muted">${file.name}</small></div>`; preview.appendChild(div); };
            reader.readAsDataURL(file);
        });
        uploadBtn.disabled = selectedFiles.length === 0;
    };
    uploadBtn.onclick = async () => {
        if (selectedFiles.length === 0) return;
        const orig = uploadBtn.innerHTML;
        uploadBtn.disabled = true; uploadBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang upload...';
        try {
            const formData = new FormData();
            selectedFiles.forEach(f => formData.append("images", f));
            const response = await fetch(`${API_URL}/hotels/${hotelId}/images`, { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }, body: formData });
            if (!response.ok) throw new Error("Upload failed");
            const result = await response.json();
            showAlert(`Upload thành công ${result.count || selectedFiles.length} ảnh!`, "success");
            selectedFiles = []; imageInput.value = ""; document.getElementById("uploadPreview").innerHTML = ""; uploadBtn.disabled = true; uploadBtn.innerHTML = orig;
            await loadHotelImages(hotelId); await loadHotels();
        } catch (error) { showAlert(`Có lỗi khi upload ảnh: ${error.message}`, "danger"); uploadBtn.disabled = false; uploadBtn.innerHTML = orig; }
    };
}

function previewImage(imageUrl, imageId) {
    const previewImg = document.getElementById("previewImage");
    const deleteBtn = document.getElementById("deleteImageBtn");
    if (previewImg && deleteBtn) { previewImg.src = imageUrl; deleteBtn.onclick = () => deleteHotelImage(imageId); new bootstrap.Modal(document.getElementById("imagePreviewModal")).show(); }
}

async function deleteHotelImage(imageId, imageUrl) {
    if (!confirm("Bạn có chắc chắn muốn xóa ảnh này?")) return;
    try {
        const hotelId = document.getElementById("editHotelId").value;
        const imagePath = imageUrl ? imageUrl.replace("http://localhost:5233", "") : "";
        const response = await fetch(`${API_URL}/hotels/${hotelId}/images`, { method: "DELETE", headers: getAuthHeaders(), body: JSON.stringify({ imagePath }) });
        if (response.ok) { showAlert("Xóa ảnh thành công!", "success"); const m = bootstrap.Modal.getInstance(document.getElementById("imagePreviewModal")); if (m) m.hide(); setTimeout(async () => { await loadHotelImages(hotelId); await loadHotels(); }, 500); }
        else showAlert("Có lỗi khi xóa ảnh!", "danger");
    } catch (error) { showAlert(`Có lỗi khi xóa ảnh: ${error.message}`, "danger"); }
}

async function loadRoomsList(roomTypeId) {
    try {
        const response = await fetch(`${API_URL}/rooms/type/${roomTypeId}`, { headers: getAuthHeaders() });
        if (response.ok) { const data = await response.json(); displayRoomsList(data.success && data.data ? data.data : []); }
    } catch (error) { console.error("Error loading rooms:", error); }
}

function displayRoomsList(rooms) {
    const container = document.getElementById("currentRoomsList");
    if (!rooms || rooms.length === 0) { container.innerHTML = '<p class="text-muted mb-0">Chưa có phòng nào.</p>'; return; }
    container.innerHTML = rooms.map(room => {
        const sClass = room.trangThai === "Available" ? "bg-success" : room.trangThai === "Occupied" ? "bg-warning text-dark" : "bg-info text-dark";
        const sText = room.trangThai === "Available" ? "Có thể đặt" : room.trangThai === "Occupied" ? "Đã có khách" : "Bảo trì";
        return `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2" id="room-${room.maPhong}">
                <div><strong>Phòng ${room.soPhong}</strong> <span class="badge ${sClass} ms-2" id="status-badge-${room.maPhong}">${sText}</span></div>
                <div>
                    <select class="form-select form-select-sm me-1" style="width:120px;display:inline-block;" onchange="updateRoomStatusDirect(${room.maPhong}, this.value)" id="status-select-${room.maPhong}">
                        <option value="Available" ${room.trangThai==="Available"?"selected":""}>Có thể đặt</option>
                        <option value="Occupied" ${room.trangThai==="Occupied"?"selected":""}>Đã có khách</option>
                        <option value="Maintenance" ${room.trangThai==="Maintenance"?"selected":""}>Bảo trì</option>
                    </select>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteRoom(${room.maPhong})"><i class="fas fa-trash"></i></button>
                </div>
            </div>`;
    }).join("");
}

async function addRoomToType() {
    const roomNumber = document.getElementById("newRoomNumber").value.trim();
    const roomStatus = document.getElementById("newRoomStatus").value;
    const roomTypeId = document.getElementById("editRoomTypeId").value;
    if (!roomNumber) { showModalAlert("Vui lòng nhập số phòng!", "danger", "editRoomTypeModal"); return; }
    try {
        const response = await fetch(`${API_URL}/rooms`, { method: "POST", headers: { "Content-Type": "application/json", ...getAuthHeaders() }, body: JSON.stringify({ maLoaiPhong: parseInt(roomTypeId), soPhong: roomNumber, trangThai: roomStatus }) });
        if (response.ok) { showModalAlert("Thêm phòng thành công!", "success", "editRoomTypeModal"); document.getElementById("newRoomNumber").value = ""; loadRoomsList(roomTypeId); }
        else { const err = await response.json(); showModalAlert(err.message || "Có lỗi xảy ra!", "danger", "editRoomTypeModal"); }
    } catch (error) { showModalAlert("Có lỗi xảy ra!", "danger", "editRoomTypeModal"); }
}

async function updateRoomStatusDirect(roomId, newStatus) {
    try {
        const getRoomResp = await fetch(`${API_URL}/rooms/${roomId}`, { headers: getAuthHeaders() });
        if (!getRoomResp.ok) return;
        const roomData = await getRoomResp.json();
        const room = roomData.success && roomData.data ? roomData.data : roomData;
        const response = await fetch(`${API_URL}/rooms/${roomId}`, { method: "PUT", headers: { "Content-Type": "application/json", ...getAuthHeaders() }, body: JSON.stringify({ soPhong: room.soPhong, trangThai: newStatus }) });
        if (response.ok) {
            const badge = document.getElementById(`status-badge-${roomId}`);
            const sText = newStatus === "Available" ? "Có thể đặt" : newStatus === "Occupied" ? "Đã có khách" : "Bảo trì";
            const sClass = newStatus === "Available" ? "bg-success" : newStatus === "Occupied" ? "bg-warning text-dark" : "bg-info text-dark";
            if (badge) { badge.className = `badge ${sClass} ms-2`; badge.textContent = sText; }
        }
    } catch (error) { console.error("Error updating room:", error); }
}

async function deleteRoom(roomId) {
    if (!confirm("Bạn có chắc chắn muốn xóa phòng này?")) return;
    try {
        const response = await fetch(`${API_URL}/rooms/${roomId}`, { method: "DELETE", headers: getAuthHeaders() });
        if (response.ok) { showModalAlert("Xóa phòng thành công!", "success", "editRoomTypeModal"); const id = document.getElementById("editRoomTypeId").value; loadRoomsList(id); }
        else showModalAlert("Có lỗi xảy ra!", "danger", "editRoomTypeModal");
    } catch (error) { showModalAlert("Có lỗi xảy ra!", "danger", "editRoomTypeModal"); }
}

function showModalAlert(message, type = "danger", modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    let alertDiv = modal.querySelector(".modal-alert");
    if (!alertDiv) { alertDiv = document.createElement("div"); alertDiv.className = "modal-alert"; const body = modal.querySelector(".modal-body"); if (body) body.insertBefore(alertDiv, body.firstChild); }
    alertDiv.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
    setTimeout(() => { if (alertDiv) alertDiv.innerHTML = ""; }, 5000);
}

function showAlert(message, type = "danger") {
    const alertDiv = document.getElementById("alertMessage");
    if (alertDiv) { alertDiv.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`; setTimeout(() => { alertDiv.innerHTML = ""; }, 5000); }
}
