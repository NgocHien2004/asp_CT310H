async function loadFeaturedHotels() {
    showLoading(true);
    try {
        const response = await fetch(`${API_BASE_URL}/api/hotels`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const result = await response.json();
        if (result.success && result.data) {
            const featuredHotels = result.data.sort((a, b) => b.danhGiaTrungBinh - a.danhGiaTrungBinh).slice(0, 6);
            displayFeaturedHotels(featuredHotels);
        } else throw new Error(result.message || "Không thể tải danh sách khách sạn");
    } catch (error) {
        console.error("Error loading featured hotels:", error);
        showError(`Không thể tải khách sạn: ${error.message}`);
    } finally { showLoading(false); }
}

function displayFeaturedHotels(hotels) {
    const container = document.getElementById("featuredHotels");
    if (!hotels || hotels.length === 0) { container.innerHTML = `<div class="col-12 text-center"><div class="alert alert-info">Hiện tại chưa có khách sạn nào.</div></div>`; return; }
    container.innerHTML = hotels.map(hotel => createFeaturedHotelCard(hotel)).join("");
}

function createFeaturedHotelCard(hotel) {
    let imageUrl = `${API_BASE_URL}/uploads/temp/hotel-placeholder.jpg`;
    if (hotel.hinhAnhs && hotel.hinhAnhs.length > 0) {
        const firstImage = hotel.hinhAnhs[0];
        if (typeof firstImage === "object" && firstImage.duongDanAnh) {
            imageUrl = firstImage.duongDanAnh.startsWith("/") ? `${API_BASE_URL}${firstImage.duongDanAnh}` : `${API_BASE_URL}/uploads/hotels/${firstImage.duongDanAnh}`;
        } else if (typeof firstImage === "string") {
            imageUrl = firstImage.startsWith("/") ? `${API_BASE_URL}${firstImage}` : `${API_BASE_URL}/uploads/hotels/${firstImage}`;
        }
    }
    const rating = hotel.danhGiaTrungBinh || 0;
    const ratingStars = generateStarRating(rating);
    let minPrice = null;
    if (hotel.loaiPhongs && hotel.loaiPhongs.length > 0) minPrice = Math.min(...hotel.loaiPhongs.map(r => r.giaMotDem));
    return `
        <div class="col-lg-4 col-md-6 mb-4">
            <div class="card h-100 hotel-card fade-in">
                <div class="position-relative">
                    <img src="${imageUrl}" class="card-img-top hotel-image" alt="${hotel.tenKhachSan}" style="height:200px;object-fit:cover;" onerror="this.src='${API_BASE_URL}/uploads/temp/hotel-placeholder.jpg'">
                    <div class="position-absolute top-0 end-0 m-2"></div>
                    ${rating >= 4.0 ? `<div class="position-absolute top-0 start-0 m-2"><span class="badge bg-success">Nổi bật</span></div>` : ""}
                </div>
                <div class="card-body d-flex flex-column">
                    <h5 class="card-title">${hotel.tenKhachSan}</h5>
                    <div class="mb-2"><i class="fas fa-map-marker-alt text-muted"></i> <span class="text-muted">${(hotel.diaChi||"").substring(0,50)}</span></div>
                    ${hotel.thanhPho ? `<div class="mb-2"><i class="fas fa-city text-muted"></i> <span class="text-muted">${hotel.thanhPho}</span></div>` : ""}
                    <div class="mb-2">${ratingStars} <span class="text-muted ms-1">(${rating.toFixed(1)})</span></div>
                    ${minPrice ? `<div class="mb-2"><span class="text-success fw-bold"><i class="fas fa-tag"></i> Từ ${formatCurrency(minPrice)}/đêm</span></div>` : ""}
                    <div class="mt-auto"><button class="btn btn-primary w-100" onclick="window.location.href='/Hotel/Detail?id=${hotel.maKhachSan}'"><i class="fas fa-eye"></i> Xem chi tiết</button></div>
                </div>
            </div>
        </div>`;
}

function generateStarRating(rating) {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return `${'<i class="fas fa-star text-warning"></i>'.repeat(full)}${half ? '<i class="fas fa-star-half-alt text-warning"></i>' : ''}${'<i class="far fa-star text-warning"></i>'.repeat(empty)}`;
}

function formatCurrency(amount) { return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount); }
function showLoading(show) {
    const loadingIndicator = document.getElementById("loadingIndicator");
    const featuredHotels = document.getElementById("featuredHotels");
    if (show) { if (loadingIndicator) loadingIndicator.classList.remove("d-none"); if (featuredHotels) featuredHotels.innerHTML = ""; }
    else { if (loadingIndicator) loadingIndicator.classList.add("d-none"); }
}
function showError(message) {
    const container = document.getElementById("featuredHotels");
    if (container) container.innerHTML = `<div class="col-12"><div class="alert alert-danger"><i class="fas fa-exclamation-triangle"></i> ${message}</div></div>`;
}

document.addEventListener("DOMContentLoaded", loadFeaturedHotels);
