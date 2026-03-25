let allUsers=[], currentPage=1;
const itemsPerPage=10;
document.addEventListener("DOMContentLoaded",function(){checkAdminAccess();loadUsers();});
async function loadUsers(){
    try{const r=await fetch(`${API_URL}/users`,{headers:getAuthHeaders()});if(!r.ok)throw new Error("Failed");const data=await r.json();allUsers=data.success&&data.data?data.data:data;displayUsers();}
    catch(e){showAlert("Có lỗi xảy ra khi tải danh sách người dùng!","danger");}
}
function displayUsers(){
    const search=document.getElementById("searchInput").value.toLowerCase();
    const role=document.getElementById("roleFilter").value;
    let filtered=allUsers.filter(u=>{
        const m=(u.hoTen||"").toLowerCase().includes(search)||(u.email||"").toLowerCase().includes(search);
        return m&&(!role||u.vaiTro===role);
    });
    const totalPages=Math.ceil(filtered.length/itemsPerPage);
    const start=(currentPage-1)*itemsPerPage;
    const paged=filtered.slice(start,start+itemsPerPage);
    const tbody=document.getElementById("usersTableBody");
    tbody.innerHTML=paged.length===0?`<tr><td colspan="7" class="text-center">Không tìm thấy người dùng nào</td></tr>`:
        paged.map(u=>`<tr><td>${u.maNguoiDung}</td><td>${u.hoTen}</td><td>${u.email}</td><td>${u.soDienThoai||"N/A"}</td><td><span class="badge bg-${u.vaiTro==="Admin"?"danger":"primary"}">${u.vaiTro}</span></td><td>${new Date(u.ngayTao).toLocaleDateString("vi-VN")}</td><td><button class="btn btn-sm btn-primary" onclick="editUser(${u.maNguoiDung})"><i class="bi bi-pencil"></i></button> <button class="btn btn-sm btn-danger" onclick="deleteUser(${u.maNguoiDung})"><i class="bi bi-trash"></i></button></td></tr>`).join("");
    updatePagination(totalPages);
}
function updatePagination(totalPages){
    const p=document.getElementById("pagination"); p.innerHTML="";
    if(totalPages<=1) return;
    p.innerHTML+=`<li class="page-item ${currentPage===1?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage-1});return false;">Trước</a></li>`;
    for(let i=1;i<=totalPages;i++) p.innerHTML+=`<li class="page-item ${i===currentPage?"active":""}"><a class="page-link" href="#" onclick="changePage(${i});return false;">${i}</a></li>`;
    p.innerHTML+=`<li class="page-item ${currentPage===totalPages?"disabled":""}"><a class="page-link" href="#" onclick="changePage(${currentPage+1});return false;">Sau</a></li>`;
}
function changePage(page){currentPage=page;displayUsers();}
async function addUser(){
    const data={hoTen:document.getElementById("addFullName").value,email:document.getElementById("addEmail").value,matKhau:document.getElementById("addPassword").value,soDienThoai:document.getElementById("addPhone").value,vaiTro:document.getElementById("addRole").value};
    try{const r=await fetch(`${API_URL}/auth/register`,{method:"POST",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify(data)});const res=await r.json();
        if(r.ok){showAlert("Thêm người dùng thành công!","success");bootstrap.Modal.getInstance(document.getElementById("addUserModal")).hide();document.getElementById("addUserForm").reset();loadUsers();}
        else showAlert(res.message||"Có lỗi xảy ra!","danger");
    }catch(e){showAlert("Có lỗi xảy ra!","danger");}
}
async function editUser(id){
    const u=allUsers.find(u=>u.maNguoiDung===id); if(!u) return;
    document.getElementById("editUserId").value=u.maNguoiDung;
    document.getElementById("editFullName").value=u.hoTen;
    document.getElementById("editEmail").value=u.email;
    document.getElementById("editPhone").value=u.soDienThoai||"";
    document.getElementById("editRole").value=u.vaiTro;
    document.getElementById("editPassword").value="";
    new bootstrap.Modal(document.getElementById("editUserModal")).show();
}
async function updateUser(){
    const id=document.getElementById("editUserId").value;
    const data={hoTen:document.getElementById("editFullName").value,email:document.getElementById("editEmail").value,soDienThoai:document.getElementById("editPhone").value,vaiTro:document.getElementById("editRole").value};
    const pwd=document.getElementById("editPassword").value; if(pwd) data.matKhau=pwd;
    try{const r=await fetch(`${API_URL}/users/${id}`,{method:"PUT",headers:{"Content-Type":"application/json",...getAuthHeaders()},body:JSON.stringify(data)});
        if(r.ok){showAlert("Cập nhật thành công!","success");bootstrap.Modal.getInstance(document.getElementById("editUserModal")).hide();loadUsers();}
        else{const d=await r.json();showAlert(d.message||"Có lỗi xảy ra!","danger");}
    }catch(e){showAlert("Có lỗi xảy ra!","danger");}
}
async function deleteUser(id){
    if(!confirm("Bạn có chắc chắn muốn xóa người dùng này?")) return;
    try{const r=await fetch(`${API_URL}/users/${id}`,{method:"DELETE",headers:getAuthHeaders()});
        if(r.ok){showAlert("Xóa thành công!","success");loadUsers();}
        else{const d=await r.json();showAlert(d.message||"Có lỗi xảy ra!","danger");}
    }catch(e){showAlert("Có lỗi xảy ra!","danger");}
}
document.addEventListener("DOMContentLoaded",function(){
    document.getElementById("searchInput").addEventListener("input",()=>{currentPage=1;displayUsers();});
    document.getElementById("roleFilter").addEventListener("change",()=>{currentPage=1;displayUsers();});
});
function showAlert(m,t="danger"){const a=document.getElementById("alertMessage");if(a){a.innerHTML=`<div class="alert alert-${t} alert-dismissible fade show">${m}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;setTimeout(()=>{a.innerHTML="";},5000);}}
