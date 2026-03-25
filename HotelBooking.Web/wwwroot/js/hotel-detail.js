let currentHotelId = null;
let hotelImageSwiper = null;
let currentUserRating = 0;

document.addEventListener("DOMContentLoaded", function() {
    const urlParams = new URLSearchParams(window.location.search);
    const hotelId = urlParams.get("id");
    if (hotelId) loadHotelDetails(hotelId);
    else showError("Không tìm thấy thông tin khách sạn!");
});

function showLoading(show = true) {
    document.getElementById("loadingSpinner").style.display = show ? "block" : "none";
    document.getElementById("hotelDetailsSection").style.display = show ? "none" : "block";
    if (show) document.getElementById("errorSection").style.display = "none";
}

function showError(message) {
    showLoading(false);
    document.getElementById("hotelDetailsSection").style.display = "none";
    document.getElementById("errorSection").style.display = "block";
    setTimeout(() => { window.location.href = "/Hotel"; }, 3000);
}

function generateStarRating(rating) {
    const full = Math.floor(rating);
    const half = rating - full >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return `${'<i class="fas fa-star text-warning"></i>'.repeat(full)}${half ? '<i class="fas fa-star-half-alt text-warning"></i>' : ''}${'<i class="far fa-star text-warning"></i>'.repeat(empty)}`;
}

function getImageUrl(image) {
    const baseUrl = "http://localhost:5233";
    const placeholder = `${baseUrl}/uploads/temp/hotel-placeholder.jpg`;
    if (!image) return placeholder;
    if (typeof image === "string") {
        if (!image.trim()) return placeholder;
        if (image.startsWith("http")) return image;
        if (image.startsWith("/uploads")) return `${baseUrl}${image}`;
        return `${baseUrl}/uploads/hotels/${image}`;
    }
    if (image && image.duongDanAnh) {
        const p = image.duongDanAnh;
        if (!p || !p.trim()) return placeholder;
        if (p.startsWith("http")) return p;
        if (p.startsWith("/uploads")) return `${baseUrl}${p}`;
        return `${baseUrl}/uploads/hotels/${p}`;
    }
    return placeholder;
}

async function loadHotelDetails(hotelId) {
    showLoading(true);
    currentHotelId = hotelId;
    try {
        const response = await fetch(`${API_URL}/hotels/${hotelId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const hotel = data.success && data.data ? data.data : data;
        if (!hotel || !hotel.maKhachSan) throw new Error("Dữ liệu không hợp lệ");
        await displayHotelDetails(hotel);
        await loadReviews(hotelId);
        await loadReviewSummary(hotelId);
        await checkCanReview(hotelId);
        showLoading(false);
    } catch (error) { console.error("Error:", error); showError("Không thể tải thông tin khách sạn: " + error.message); }
}

async function displayHotelDetails(hotel) {
    document.title = `${hotel.tenKhachSan} - Hotel Booking`;
    const breadcrumb = document.getElementById("hotelBreadcrumb");
    if (breadcrumb) breadcrumb.textContent = hotel.tenKhachSan;
    document.getElementById("hotelName").textContent = hotel.tenKhachSan;
    document.getElementById("hotelAddress").textContent = hotel.diaChi;
    if (hotel.thanhPho) {
        document.getElementById("hotelCity").textContent = hotel.thanhPho;
        document.getElementById("hotelCityContainer").style.display = "block";
    }
    const rating = hotel.danhGiaTrungBinh || 0;
    document.getElementById("hotelRating").innerHTML = `${generateStarRating(rating)} <span class="text-muted ms-2">(${rating.toFixed(1)} sao)</span>`;
    if (hotel.moTa) document.getElementById("hotelDescription").innerHTML = `<h5>Mô tả</h5><p class="text-muted">${hotel.moTa}</p>`;
    if (hotel.tienNghi) {
        const amenities = hotel.tienNghi.split(",").map(a => a.trim()).filter(a => a);
        if (amenities.length > 0) document.getElementById("hotelAmenities").innerHTML = `<h6>Tiện ích</h6><div>${amenities.map(a => `<span class="amenity-badge">${a}</span>`).join("")}</div>`;
    }
    initializeImageSlider(hotel.hinhAnhs || []);
    await loadRoomTypes(hotel.maKhachSan);
}

function initializeImageSlider(images) {
    const wrapper = document.getElementById("imageSliderWrapper");
    const totalSpan = document.getElementById("totalImages");
    if (!images || images.length === 0) {
        wrapper.innerHTML = `<div class="swiper-slide"><img src="http://localhost:5233/uploads/temp/hotel-placeholder.jpg" alt="No image"></div>`;
        totalSpan.textContent = "1";
    } else {
        wrapper.innerHTML = images.map(img => `<div class="swiper-slide"><img src="${getImageUrl(img)}" alt="${img.moTa||"Hotel"}" onerror="this.src='http://localhost:5233/uploads/temp/hotel-placeholder.jpg'"></div>`).join("");
        totalSpan.textContent = images.length;
    }
    if (hotelImageSwiper) hotelImageSwiper.destroy(true, true);
    hotelImageSwiper = new Swiper(".hotelImageSwiper", {
        slidesPerView: 1, spaceBetween: 0, loop: images && images.length > 1,
        navigation: { nextEl: ".swiper-button-next", prevEl: ".swiper-button-prev" },
        pagination: { el: ".swiper-pagination", clickable: true },
        on: { slideChange: function() { document.getElementById("currentImageIndex").textContent = this.realIndex + 1; } }
    });
}

async function loadRoomTypes(hotelId) {
    try {
        let response = await fetch(`${API_URL}/roomtypes/hotel/${hotelId}`);
        if (!response.ok) response = await fetch(`${API_URL}/hotels/${hotelId}/roomtypes`);
        if (response.ok) {
            const data = await response.json();
            const roomTypes = data.success && data.data ? data.data : Array.isArray(data) ? data : [];
            displayRoomTypes(roomTypes);
        } else displayRoomTypes([]);
    } catch (error) { console.error("Error loading room types:", error); displayRoomTypes([]); }
}

function displayRoomTypes(roomTypes) {
    const container = document.getElementById("roomTypesContainer");
    if (!roomTypes || roomTypes.length === 0) {
        container.innerHTML = `<div class="col-12"><div class="alert alert-info text-center"><p class="mb-0">Hiện tại chưa có thông tin về loại phòng.</p></div></div>`;
        return;
    }
    container.innerHTML = roomTypes.map(rt => {
        const available = rt.phongs ? rt.phongs.filter(r => r.trangThai === "Available").length : 0;
        const total = rt.phongs ? rt.phongs.length : 0;
        return `
            <div class="col-md-6 col-lg-4 mb-4">
                <div class="card room-card h-100">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${rt.tenLoaiPhong}</h5>
                        ${rt.moTa ? `<p class="text-muted small">${rt.moTa}</p>` : ""}
                        <div class="mt-auto">
                            <div class="d-flex justify-content-between align-items-center mb-2">
                                <span class="fw-bold text-success fs-5">${formatCurrency(rt.giaMotDem)}/đêm</span>
                                <small class="text-muted">${available}/${total} phòng trống</small>
                            </div>
                            <button class="btn btn-primary w-100" ${available > 0 ? `onclick="bookRoom(${rt.maLoaiPhong})"` : "disabled"}>
                                <i class="fas fa-bed"></i> ${available > 0 ? "Đặt phòng" : "Hết phòng"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>`;
    }).join("");
}

function formatCurrency(amount) { return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount); }

function bookRoom(roomTypeId) {
    if (!localStorage.getItem("token")) {
        showAlert("Vui lòng đăng nhập để đặt phòng!", "warning");
        setTimeout(() => { window.location.href = "/Account/Login"; }, 2000);
        return;
    }
    window.location.href = `/Booking?hotel=${currentHotelId}&roomType=${roomTypeId}`;
}

function scrollToRooms() { document.getElementById("roomTypesSection").scrollIntoView({ behavior: "smooth" }); }

function showAlert(message, type = "danger") {
    const alertDiv = document.getElementById("alertMessage");
    if (alertDiv) { alertDiv.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`; setTimeout(() => { alertDiv.innerHTML = ""; }, 5000); }
}

function formatDate(dateString) { return new Date(dateString).toLocaleDateString("vi-VN", { year: "numeric", month: "long", day: "numeric" }); }

async function loadReviews(hotelId) {
    try {
        const response = await fetch(`${API_URL}/reviews/hotel/${hotelId}`);
        if (!response.ok) throw new Error(`Failed: ${response.status}`);
        const result = await response.json();
        const reviews = result.success ? result.data : result;
        document.getElementById("reviewsLoading").style.display = "none";
        const reviewsList = document.getElementById("reviewsList");
        const noReviews = document.getElementById("noReviews");
        if (!reviews || reviews.length === 0) { noReviews.style.display = "block"; return; }
        reviewsList.innerHTML = reviews.map(review => `
            <div class="card mb-3 review-card">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start mb-2">
                        <div>
                            <h6 class="card-title mb-1">${review.hoTenNguoiDung}</h6>
                            <div class="mb-2">${generateStarRating(review.diemDanhGia||0)} <span class="text-muted ms-2">${review.diemDanhGia||0}/5</span></div>
                        </div>
                        <small class="text-muted">${formatDate(review.ngayTao)}</small>
                    </div>
                    ${review.binhLuan ? `<p class="card-text">${review.binhLuan}</p>` : ""}
                </div>
            </div>`).join("");
    } catch (error) { console.error("Error loading reviews:", error); document.getElementById("reviewsLoading").style.display = "none"; }
}

async function loadReviewSummary(hotelId) {
    try {
        const response = await fetch(`${API_URL}/reviews/hotel/${hotelId}/summary`);
        if (!response.ok) return;
        const result = await response.json();
        const summary = result.success ? result.data : result;
        document.getElementById("averageRating").textContent = summary.danhGiaTrungBinh ? summary.danhGiaTrungBinh.toFixed(1) : "0.0";
        document.getElementById("averageStars").innerHTML = generateStarRating(summary.danhGiaTrungBinh || 0);
        document.getElementById("totalReviews").textContent = summary.tongSoDanhGia || 0;
        const breakdown = document.getElementById("ratingBreakdown");
        breakdown.innerHTML = "";
        if (summary.phanBoSao) {
            for (let i = 5; i >= 1; i--) {
                const count = summary.phanBoSao[i] || 0;
                const pct = summary.tongSoDanhGia > 0 ? (count / summary.tongSoDanhGia) * 100 : 0;
                breakdown.innerHTML += `<div class="d-flex align-items-center mb-2"><span class="me-2">${i} sao</span><div class="progress flex-grow-1 me-2" style="height:8px;"><div class="progress-bar bg-warning" style="width:${pct}%"></div></div><small class="text-muted">${count}</small></div>`;
            }
        }
    } catch (error) { console.error("Error loading review summary:", error); }
}

async function checkCanReview(hotelId) {
    const token = localStorage.getItem("token");
    if (!token) return;
    const container = document.getElementById("reviewFormContainer");
    if (!container) return;
    try {
        const response = await fetch(`${API_URL}/reviews/can-review/${hotelId}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) { container.style.display = "block"; initializeReviewForm(); return; }
        const result = await response.json();
        const canReview = result.success ? result.data.canReview : false;
        if (canReview) { container.style.display = "block"; initializeReviewForm(); }
        else container.innerHTML = `<div class="alert alert-info"><i class="fas fa-info-circle"></i> Bạn đã đánh giá khách sạn này rồi.</div>`;
        container.style.display = "block";
    } catch (error) { container.style.display = "block"; initializeReviewForm(); }
}

function initializeReviewForm() {
    const stars = document.querySelectorAll(".rating-input i");
    stars.forEach((star, index) => {
        star.addEventListener("mouseover", () => highlightStars(index + 1));
        star.addEventListener("click", () => { currentUserRating = index + 1; document.getElementById("ratingInput").value = currentUserRating; highlightStars(currentUserRating); });
    });
    document.querySelector(".rating-input")?.addEventListener("mouseleave", () => highlightStars(currentUserRating));
    document.getElementById("reviewForm")?.addEventListener("submit", submitReview);
}

function highlightStars(rating) {
    document.querySelectorAll(".rating-input i").forEach((star, index) => {
        star.className = index < rating ? "fas fa-star text-warning" : "far fa-star text-muted";
    });
}

async function submitReview(event) {
    event.preventDefault();
    const rating = document.getElementById("ratingInput").value;
    const comment = document.getElementById("reviewComment").value.trim();
    if (!rating) { showAlert("Vui lòng chọn số sao đánh giá!", "warning"); return; }
    try {
        const token = localStorage.getItem("token");
        const response = await fetch(`${API_URL}/reviews`, {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ maKhachSan: parseInt(currentHotelId), diemDanhGia: parseInt(rating), binhLuan: comment || null })
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "Không thể gửi đánh giá");
        showAlert("Đánh giá của bạn đã được gửi thành công!", "success");
        document.getElementById("reviewFormContainer").style.display = "none";
        currentUserRating = 0;
        await loadReviews(currentHotelId);
        await loadReviewSummary(currentHotelId);
    } catch (error) { showAlert("Không thể gửi đánh giá: " + error.message, "danger"); }
}
