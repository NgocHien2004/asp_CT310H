document.addEventListener("DOMContentLoaded", function() {
    checkAuth();
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", async function(e) {
            e.preventDefault();
            const email = document.getElementById("email").value.trim();
            const password = document.getElementById("password").value.trim();
            if (!email || !password) { showAlert("Vui lòng nhập đầy đủ thông tin!", "warning"); return; }
            try {
                const response = await fetch(`${API_URL}/auth/login`, {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, matKhau: password })
                });
                const data = await response.json();
                if (response.ok && data.success) {
                    localStorage.setItem("token", data.data.token);
                    localStorage.setItem("user", JSON.stringify(data.data.user));
                    showAlert("Đăng nhập thành công!", "success");
                    setTimeout(() => {
                        if (data.data.user.vaiTro === "Admin") window.location.href = "/admin/hotels.html";
                        else window.location.href = "/index.html";
                    }, 1000);
                } else { showAlert(data.message || "Email hoặc mật khẩu không đúng", "danger"); }
            } catch (error) { showAlert("Không thể kết nối đến server!", "danger"); }
        });
    }
    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
        registerForm.addEventListener("submit", async function(e) {
            e.preventDefault();
            const fullName = document.getElementById("fullName").value.trim();
            const email = document.getElementById("email").value.trim();
            const phone = document.getElementById("phone").value.trim();
            const password = document.getElementById("password").value.trim();
            const confirmPassword = document.getElementById("confirmPassword").value.trim();
            if (!fullName || !email || !phone || !password || !confirmPassword) { showAlert("Vui lòng nhập đầy đủ thông tin!", "warning"); return; }
            if (password !== confirmPassword) { showAlert("Mật khẩu xác nhận không khớp!", "warning"); return; }
            if (password.length < 6) { showAlert("Mật khẩu phải có ít nhất 6 ký tự!", "warning"); return; }
            try {
                const response = await fetch(`${API_URL}/auth/register`, {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ hoTen: fullName, email, soDienThoai: phone, matKhau: password })
                });
                const data = await response.json();
                if (response.ok && data.success) {
                    showAlert("Đăng ký thành công! Vui lòng đăng nhập.", "success");
                    setTimeout(() => { window.location.href = "/login.html"; }, 2000);
                } else { showAlert(data.message || "Đăng ký thất bại!", "danger"); }
            } catch (error) { showAlert("Không thể kết nối đến server!", "danger"); }
        });
    }
});
function checkAdminAccess() {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user.vaiTro || user.vaiTro !== "Admin") {
        alert("Bạn không có quyền truy cập trang này!");
        window.location.href = "/index.html";
        return false;
    }
    return true;
}
function isAuthenticated() { return localStorage.getItem("token") !== null; }
