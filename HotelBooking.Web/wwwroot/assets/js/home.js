async function loadFeaturedHotels() {
    const loadingIndicator = document.getElementById("loadingIndicator");
    const featuredHotels = document.getElementById("featuredHotels");
    if (loadingIndicator) loadingIndicator.classList.remove("d-none");
    if (featuredHotels) featuredHotels.innerHTML = "";
    try {
        const response = await fetch(`${API_BASE_URL}/api/hotels`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const result = await response.json();
        if (result.success && result.data) {
            const hotels = result.data.sort((a, b) => b.danhGiaTrungBinh - a.danhGiaTrungBinh).slice(0, 6);
            displayFeaturedHotels(hotels);
        } else throw new Error("Không thể tải danh sách khách sạn");
    } catch (error) {
        console.error("Error loading hotels:", error);
        if (featuredHotels) featuredHotels.innerHTML = `<div class="col-12"><div class="alert alert-danger"><i class="fas fa-exclamation-triangle"></i> Không thể tải khách sạn: ${error.message}</div></div>`;
    } finally { if (loadingIndicator) loadingIndicator.classList.add("d-none"); }
}
function displayFeaturedHotels(hotels) {
    const container = document.getElementById("featuredHotels");
    if (!hotels || hotels.length === 0) { container.innerHTML = `<div class="col-12 text-center"><div class="alert alert-info">Hiện tại chưa có khách sạn nào.</div></div>`; return; }
    container.innerHTML = hotels.map(hotel => {
        let imageUrl = `${API_BASE_URL}/uploads/temp/hotel-placeholder.jpg`;
        if (hotel.hinhAnhs && hotel.hinhAnhs.length > 0) {
            const img = hotel.hinhAnhs[0];
            if (typeof img === "object" && img.duongDanAnh) imageUrl = img.duongDanAnh.startsWith("/") ? `${API_BASE_URL}${img.duongDanAnh}` : `${API_BASE_URL}/uploads/hotels/${img.duongDanAnh}`;
            else if (typeof img === "string") imageUrl = img.startsWith("/") ? `${API_BASE_URL}${img}` : `${API_BASE_URL}/uploads/hotels/${img}`;
        }
        const rating = hotel.danhGiaTrungBinh || 0;
        const fullStars = Math.floor(rating); const half = rating % 1 >= 0.5; const empty = 5 - fullStars - (half ? 1 : 0);
        const stars = `${'<i class="fas fa-star text-warning"></i>'.repeat(fullStars)}${half ? '<i class="fas fa-star-half-alt text-warning"></i>' : ''}${'<i class="far fa-star text-warning"></i>'.repeat(empty)}`;
        let minPrice = null;
        if (hotel.loaiPhongs && hotel.loaiPhongs.length > 0) minPrice = Math.min(...hotel.loaiPhongs.map(r => r.giaMotDem));
        return `
            <div class="col-lg-4 col-md-6 mb-4">
                <div class="card h-100 hotel-card fade-in">
                    <div class="position-relative">
                        <img src="${imageUrl}" class="card-img-top" alt="${hotel.tenKhachSan}" style="height:200px;object-fit:cover;" onerror="this.src='${API_BASE_URL}/uploads/temp/hotel-placeholder.jpg'">
                        <div class="position-absolute top-0 end-0 m-2"><span class="badge bg-primary">${(hotel.loaiPhongs||[]).length} loại phòng</span></div>
                        ${rating >= 4.0 ? '<div class="position-absolute top-0 start-0 m-2"><span class="badge bg-success">Nổi bật</span></div>' : ''}
                    </div>
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${hotel.tenKhachSan}</h5>
                        <div class="mb-2"><i class="fas fa-map-marker-alt text-muted"></i> <span class="text-muted">${hotel.diaChi ? hotel.diaChi.substring(0,50) : ''}</span></div>
                        ${hotel.thanhPho ? `<div class="mb-2"><i class="fas fa-city text-muted"></i> <span class="text-muted">${hotel.thanhPho}</span></div>` : ''}
                        <div class="mb-2">${stars} <span class="text-muted ms-1">(${rating.toFixed(1)})</span></div>
                        ${minPrice ? `<div class="mb-2"><span class="text-success fw-bold"><i class="fas fa-tag"></i> Từ ${new Intl.NumberFormat("vi-VN",{style:"currency",currency:"VND"}).format(minPrice)}/đêm</span></div>` : ''}
                        <div class="mt-auto"><button class="btn btn-primary w-100" onclick="window.location.href='hotel-detail.html?id=${hotel.maKhachSan}'"><i class="fas fa-eye"></i> Xem chi tiết</button></div>
                    </div>
                </div>
            </div>`;
    }).join("");
}
document.addEventListener("DOMContentLoaded", loadFeaturedHotels);
