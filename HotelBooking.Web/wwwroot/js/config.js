const API_BASE_URL = "http://localhost:5233";
const API_URL = "http://localhost:5233/api";

function getHotelImageUrl(imagePath) {
    if (!imagePath) return `${API_BASE_URL}/uploads/temp/hotel-placeholder.jpg`;
    if (imagePath.startsWith("http")) return imagePath;
    if (imagePath.startsWith("/uploads")) return `${API_BASE_URL}${imagePath}`;
    return `${API_BASE_URL}/uploads/hotels/${imagePath}`;
}
function getPlaceholderImageUrl() { return `${API_BASE_URL}/uploads/temp/hotel-placeholder.jpg`; }
