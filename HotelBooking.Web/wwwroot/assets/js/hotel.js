let allHotels = [];
let currentPage = 1;
const itemsPerPage = 6;

async function loadHotels() {
    try {
        const response = await fetch(`${API_URL}/hotels`);
        const data = await response.json();
        allHotels = data.success && data.data ? data.data : data;
        const locations = [...new Set(allHotels.map(h => h.thanhPho).filter(Boolean))];
        const locationFilter = document.getElementById("locationFilter");
        locationFilter.innerHTML = '<option value="">Tất cả địa điểm</option>';
        locations.forEach(loc => { locationFilter.innerHTML += `<option value="${loc}">${loc}</option>`; });
        displayHotels();
    } catch (error) {
        document.getElementById("hotelsList").innerHTML = `<div class="col-12 text-center"><p class="text-danger">Có lỗi xảy ra khi tải danh sách khách sạn.</p></div>`;
    }
}
function getMinPriceFromHotel(hotel) {
    if (hotel.loaiPhongs && hotel.loaiPhongs.length > 0) {
        const prices = hotel.loaiPhongs.map(r => r.giaMotDem).filter(p => p > 0);
        return prices.length > 0 ? Math.min(...prices) : 0;
    }
    return hotel.giaPhongThapNhat || 0;
}
function displayHotels() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase();
    const selectedLocation = document.getElementById("locationFilter").value;
    const priceRange = document.getElementById("priceFilter").value;
    let filtered = allHotels.filter(hotel => {
        const name = (hotel.tenKhachSan || "").toLowerCase();
        const city = (hotel.thanhPho || "").toLowerCase();
        const address = (hotel.diaChi || "").toLowerCase();
        const minPrice = getMinPriceFromHotel(hotel);
        const matchSearch = name.includes(searchTerm) || city.includes(searchTerm) || address.includes(searchTerm);
        const matchLocation = !selectedLocation || hotel.thanhPho === selectedLocation;
        let matchPrice = true;
        if (priceRange && minPrice > 0) { const [min, max] = priceRange.split("-").map(Number); matchPrice = minPrice >= min && minPrice <= max; }
        return matchSearch && matchLocation && matchPrice;
    });
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    displayHotelList(filtered.slice(start, start + itemsPerPage));
    displayPagination(totalPages);
}
function displayHotelList(hotels) {
    const container = document.getElementById("hotelsList");
    if (hotels.length === 0) { container.innerHTML = `<div class="col-12 text-center"><p>Không tìm thấy khách sạn nào.</p></div>`; return; }
    container.innerHTML = hotels.map(hotel => {
        const rating = hotel.danhGiaTrungBinh || 0;
        const minPrice = getMinPriceFromHotel(hotel);
        let imageUrl = getImageUrl(null);
        if (hotel.hinhAnhs && hotel.hinhAnhs.length > 0) imageUrl = getImageUrl(hotel.hinhAnhs[0]);
        return `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card hotel-card h-100">
                    <div class="position-relative">
                        <img src="${imageUrl}" class="card-img-top" alt="${hotel.tenKhachSan}" style="height:250px;object-fit:cover;" onerror="this.src='${getImageUrl(null)}'">
                        <div class="position-absolute top-0 end-0 m-2"><span class="badge" style="background:linear-gradient(45deg,#667eea,#764ba2);color:white;">${rating.toFixed(1)} ⭐</span></div>
                    </div>
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${hotel.tenKhachSan}</h5>
                        <p class="card-text text-muted"><i class="fas fa-map-marker-alt"></i> ${hotel.thanhPho || ""}</p>
                        <p class="card-text">${(hotel.moTa||"").substring(0,100)}${(hotel.moTa||"").length > 100 ? "..." : ""}</p>
                        <div class="mt-auto d-flex justify-content-between align-items-center">
                            <span class="fw-bold" style="color:#28a745;">${minPrice > 0 ? `Từ ${formatCurrency(minPrice)}/đêm` : "Liên hệ"}</span>
                            <button class="btn btn-outline-primary" onclick="window.location.href='hotel-detail.html?id=${hotel.maKhachSan}'">Xem chi tiết</button>
                        </div>
                    </div>
                </div>
            </div>`;
    }).join("");
}
function formatCurrency(a) { return new Intl.NumberFormat("vi-VN", { style:"currency", currency:"VND" }).format(a); }
function displayPagination(totalPages) {
    const container = document.getElementById("pagination");
    container.innerHTML = "";
    if (totalPages <= 1) return;
    container.innerHTML += `<li class="page-item ${currentPage===1?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage-1});return false;">Trước</a></li>`;
    for (let i = 1; i <= totalPages; i++) container.innerHTML += `<li class="page-item ${currentPage===i?"active":""}"><a class="page-link" href="#" onclick="changePage(${i});return false;">${i}</a></li>`;
    container.innerHTML += `<li class="page-item ${currentPage===totalPages?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage+1});return false;">Sau</a></li>`;
}
function changePage(page) { if (page < 1) return; currentPage = page; displayHotels(); }
document.addEventListener("DOMContentLoaded", function() {
    loadHotels();
    document.getElementById("searchInput").addEventListener("input", () => { currentPage = 1; displayHotels(); });
    document.getElementById("locationFilter").addEventListener("change", () => { currentPage = 1; displayHotels(); });
    document.getElementById("priceFilter").addEventListener("change", () => { currentPage = 1; displayHotels(); });
});
