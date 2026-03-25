async function uploadHotelImages(hotelId, images) {
    try {
        const formData = new FormData();
        for (let i = 0; i < images.length; i++) formData.append("images", images[i]);
        const response = await fetch(`${API_URL}/hotels/${hotelId}/images`, {
            method: "POST",
            headers: { Authorization: localStorage.getItem("token") ? `Bearer ${localStorage.getItem("token")}` : "" },
            body: formData
        });
        if (response.ok) { const result = await response.json(); showAlert(`Đã upload ${result.count} ảnh thành công!`, "success"); }
        else showAlert("Có lỗi khi upload ảnh!", "warning");
    } catch (error) { showAlert("Có lỗi khi upload ảnh!", "warning"); }
}

// Add hotel form handler
document.addEventListener("DOMContentLoaded", function() {
    const addHotelForm = document.getElementById("addHotelForm");
    if (addHotelForm) {
        addHotelForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const hotelData = {
                tenKhachSan: document.getElementById("name").value,
                thanhPho: document.getElementById("city").value,
                diaChi: document.getElementById("address").value,
                danhGiaTrungBinh: parseFloat(document.getElementById("rating").value || 4.0),
                moTa: document.getElementById("description").value,
                tienNghi: document.getElementById("amenities").value,
            };
            try {
                const response = await fetch(`${API_URL}/hotels`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
                    body: JSON.stringify(hotelData)
                });
                if (response.ok) {
                    const result = await response.json();
                    const hotelId = result.data.maKhachSan || result.data.id;
                    showAlert("Thêm khách sạn thành công!", "success");
                    const images = document.getElementById("images").files;
                    if (images.length > 0) await uploadHotelImages(hotelId, images);
                    setTimeout(() => { window.location.href = "/Admin/Hotels"; }, 2000);
                } else {
                    const data = await response.json();
                    showAlert(data.message || "Có lỗi xảy ra!", "danger");
                }
            } catch (error) { showAlert("Có lỗi xảy ra. Vui lòng thử lại!", "danger"); }
        });
    }
});
