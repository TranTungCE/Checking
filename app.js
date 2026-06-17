let systemSessions = []; 
let currentSessionId = null;

document.addEventListener("DOMContentLoaded", () => {
    initSystemData();
    checkLoginStatus();

    document.getElementById("btnLogin").addEventListener("click", handleLogin);
    document.getElementById("btnLogout").addEventListener("click", handleLogout);
    
    document.getElementById("btnCreateSession").addEventListener("click", createNewSession);
    document.getElementById("btnBackToDashboard").addEventListener("click", backToDashboard);
    
    document.getElementById("btnManageAccounts").addEventListener("click", openAccountManager);
    document.getElementById("btnBackFromAccount").addEventListener("click", backToDashboardFromAccount);
    document.getElementById("btnCreateAccount").addEventListener("click", createAccount);

    document.getElementById("btnImportClick").addEventListener("click", () => document.getElementById("fileImport").click());
    document.getElementById("fileImport").addEventListener("change", handleFileImport);
    document.getElementById("txtSearch").addEventListener("input", filterStudents);
    document.getElementById("btnExport").addEventListener("click", exportToExcel);
});

// ================= PHẦN QUẢN TRỊ TÀI KHOẢN & ĐĂNG NHẬP =================

function initSystemData() {
    if (!localStorage.getItem("sys_accounts")) {
        const defaultAccounts = [{ username: "admin", password: "admin123", name: "Quản trị viên cấp cao" }];
        localStorage.setItem("sys_accounts", JSON.stringify(defaultAccounts));
    }
    if (localStorage.getItem("sys_sessions")) {
        systemSessions = JSON.parse(localStorage.getItem("sys_sessions"));
    }
}

function checkLoginStatus() {
    const loggedInUserName = localStorage.getItem("sys_current_user_name");
    
    document.getElementById("screenLogin").classList.add("hidden");
    document.getElementById("screenDashboard").classList.add("hidden");
    document.getElementById("screenAccount").classList.add("hidden");
    document.getElementById("screenAttendance").classList.add("hidden");

    if (loggedInUserName) {
        document.getElementById("screenDashboard").classList.remove("hidden");
        document.getElementById("lblAdminName").innerText = loggedInUserName;
        renderSessions();
    } else {
        document.getElementById("screenLogin").classList.remove("hidden");
    }
}

function handleLogin() {
    const userIn = document.getElementById("txtUsername").value.trim();
    const passIn = document.getElementById("txtPassword").value.trim();
    
    const accounts = JSON.parse(localStorage.getItem("sys_accounts"));
    const matchedUser = accounts.find(acc => acc.username === userIn && acc.password === passIn);
    
    if (matchedUser) {
        localStorage.setItem("sys_current_user_name", matchedUser.name);
        localStorage.setItem("sys_current_username", matchedUser.username);
        
        document.getElementById("txtUsername").value = "";
        document.getElementById("txtPassword").value = "";
        checkLoginStatus();
    } else {
        alert("Tài khoản hoặc mật khẩu không chính xác!");
    }
}

function handleLogout() {
    localStorage.removeItem("sys_current_user_name");
    localStorage.removeItem("sys_current_username");
    currentSessionId = null;
    checkLoginStatus();
}

function openAccountManager() {
    document.getElementById("screenDashboard").classList.add("hidden");
    document.getElementById("screenAccount").classList.remove("hidden");
    renderAccounts();
}

function backToDashboardFromAccount() {
    document.getElementById("screenAccount").classList.add("hidden");
    document.getElementById("screenDashboard").classList.remove("hidden");
}

function renderAccounts() {
    const accounts = JSON.parse(localStorage.getItem("sys_accounts")) || [];
    const tbody = document.getElementById("tblAccountBody");
    const currentUsername = localStorage.getItem("sys_current_username");

    tbody.innerHTML = accounts.map((acc, index) => {
        const isCurrentUser = acc.username === currentUsername;
        const isRootAdmin = acc.username === 'admin';
        
        let actionBtn = '';
        if (isCurrentUser) {
            actionBtn = `<span class="text-xs font-semibold text-emerald-500 bg-emerald-50 px-2 py-1 rounded">Đang dùng</span>`;
        } else if (isRootAdmin) {
            actionBtn = `<span class="text-xs font-semibold text-indigo-500 bg-indigo-50 px-2 py-1 rounded">Root Admin</span>`;
        } else {
            actionBtn = `<button onclick="deleteAccount('${acc.username}')" class="text-rose-500 hover:bg-rose-50 px-2 py-1 rounded transition"><i class="fa-solid fa-trash"></i> Xóa</button>`;
        }

        return `
            <tr class="hover:bg-gray-50 transition">
                <td class="p-4 text-center font-medium text-gray-400">${index + 1}</td>
                <td class="p-4 font-bold text-gray-800">${acc.name}</td>
                <td class="p-4 text-gray-600 font-mono text-xs"><i class="fa-solid fa-user text-gray-400 mr-1"></i> ${acc.username}</td>
                <td class="p-4 text-center">${actionBtn}</td>
            </tr>
        `;
    }).join('');
}

function createAccount() {
    const name = document.getElementById("txtNewName").value.trim();
    const user = document.getElementById("txtNewUsername").value.trim();
    const pass = document.getElementById("txtNewPassword").value.trim();

    if (!name || !user || !pass) return alert("Vui lòng nhập đầy đủ thông tin tài khoản!");

    let accounts = JSON.parse(localStorage.getItem("sys_accounts")) || [];
    if (accounts.some(acc => acc.username === user)) {
        return alert("Tên đăng nhập này đã tồn tại, vui lòng chọn tên khác!");
    }

    accounts.push({ username: user, password: pass, name: name });
    localStorage.setItem("sys_accounts", JSON.stringify(accounts));

    document.getElementById("txtNewName").value = "";
    document.getElementById("txtNewUsername").value = "";
    document.getElementById("txtNewPassword").value = "";
    
    renderAccounts();
    alert("Tạo tài khoản thành công!");
}

function deleteAccount(username) {
    if (confirm(`Bạn có chắc chắn muốn xóa tài khoản "${username}" không?`)) {
        let accounts = JSON.parse(localStorage.getItem("sys_accounts"));
        accounts = accounts.filter(acc => acc.username !== username);
        localStorage.setItem("sys_accounts", JSON.stringify(accounts));
        renderAccounts();
    }
}


// ================= PHẦN QUẢN TRỊ ĐỢT ĐIỂM DANH =================

function renderSessions() {
    const container = document.getElementById("divSessionList");
    if (systemSessions.length === 0) {
        container.innerHTML = `<div class="bg-white p-8 rounded-xl text-center text-gray-400 border border-gray-100">Chưa có đợt điểm danh nào được khởi tạo.</div>`;
        return;
    }

    container.innerHTML = systemSessions.map(session => {
        const total = session.students.length;
        const present = session.students.filter(s => s.present).length;
        const pct = total > 0 ? Math.round((present / total) * 100) : 0;

        return `
            <div class="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-indigo-200 transition">
                <div class="flex-1">
                    <h4 class="font-bold text-gray-800 text-base mb-1">${session.name}</h4>
                    <div class="flex flex-wrap gap-4 text-xs text-gray-400">
                        <span><i class="fa-solid fa-users mr-1"></i>Sĩ số: <strong class="text-gray-600">${total}</strong></span>
                        <span><i class="fa-solid fa-circle-check text-emerald-500 mr-1"></i>Tỉ lệ: <strong class="text-emerald-600">${pct}%</strong></span>
                        <span><i class="fa-solid fa-calendar-day mr-1"></i>${session.createdAt}</span>
                    </div>
                </div>
                <div class="flex gap-2 w-full sm:w-auto justify-end">
                    <button onclick="openAttendanceSession('${session.id}')" class="bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white font-semibold text-xs px-4 py-2 rounded-lg transition">
                        Vào Điểm Danh
                    </button>
                    <button onclick="deleteSession('${session.id}')" class="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white font-semibold text-xs p-2 rounded-lg transition">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function createNewSession() {
    const inputName = document.getElementById("txtSessionName").value.trim();
    if (!inputName) return alert("Vui lòng nhập tên đợt!");

    const newSession = {
        id: "session_" + Date.now(),
        name: inputName,
        createdAt: new Date().toLocaleDateString('vi-VN'),
        students: []
    };

    systemSessions.unshift(newSession);
    saveSessionsToStorage();
    renderSessions();
    document.getElementById("txtSessionName").value = "";
}

function deleteSession(id) {
    if (confirm("Bạn chắc chắn muốn xóa toàn bộ danh sách điểm danh của đợt này?")) {
        systemSessions = systemSessions.filter(s => s.id !== id);
        saveSessionsToStorage();
        renderSessions();
    }
}

function openAttendanceSession(id) {
    const session = systemSessions.find(s => s.id === id);
    if (!session) return;

    currentSessionId = id;
    
    // Lưu ID đợt đang mở vào LocalStorage để trang live.html nhận diện được
    localStorage.setItem("sys_active_session_id", id);

    document.getElementById("screenDashboard").classList.add("hidden");
    document.getElementById("screenAttendance").classList.remove("hidden");

    document.getElementById("lblCurrentSessionName").innerText = session.name;
    document.getElementById("lblCurrentSessionBadge").innerText = "Đợt ID: " + session.id.split('_')[1];

    renderStudentTable(session.students);
    updateCounters(session.students);
}

function backToDashboard() {
    currentSessionId = null;
    document.getElementById("screenAttendance").classList.add("hidden");
    document.getElementById("screenDashboard").classList.remove("hidden");
    renderSessions();
}


// ================= PHẦN XỬ LÝ ĐIỂM DANH TRONG LỚP =================

function handleFileImport(e) {
    const file = e.target.files[0];
    if (!file || !currentSessionId) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawData = XLSX.utils.sheet_to_json(worksheet);
        
        if (rawData.length === 0) return alert("File Excel rỗng!");

        const importedStudents = rawData.map(row => {
            const findValue = (keys) => {
                const foundKey = Object.keys(row).find(k => keys.some(key => k.toLowerCase().replace(/\s/g, '').includes(key)));
                return foundKey ? row[foundKey] : '';
            };
            return {
                MSSV: findValue(['mssv', 'mãsố', 'ma_so', 'id', 'stk']),
                HoTen: findValue(['họten', 'hoten', 'họvàtên', 'hovaten', 'name', 'tên']),
                SDT: findValue(['sđt', 'sdt', 'sốđiệnthoại', 'phone']),
                Email: findValue(['email', 'mail', 'thưđiệntử']),
                present: false,
                timestamp: null 
            };
        }).filter(s => s.MSSV);

        const session = systemSessions.find(s => s.id === currentSessionId);
        if (session) {
            session.students = importedStudents;
            saveSessionsToStorage();
            renderStudentTable(session.students);
            updateCounters(session.students);
        }
        document.getElementById("fileImport").value = "";
    };
    reader.readAsArrayBuffer(file);
}

function renderStudentTable(list) {
    const tbody = document.getElementById("tblStudentBody");
    if (!list || list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="p-12 text-center text-gray-400">Đợt này chưa có danh sách sinh viên. Vui lòng import file Excel.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map((student, index) => `
        <tr class="hover:bg-indigo-50/40 transition">
            <td class="p-3 text-center font-medium text-gray-400">${index + 1}</td>
            <td class="p-3 font-bold text-gray-800">${student.MSSV}</td>
            <td class="p-3 font-medium text-gray-900">${student.HoTen || '<Chưa có họ tên>'}</td>
            <td class="p-3 text-gray-400 hidden md:table-cell">${student.SDT || '—'}</td>
            <td class="p-3 text-gray-400 hidden lg:table-cell">${student.Email || '—'}</td>
            <td class="p-3 text-center">
                <label class="relative inline-flex items-center cursor-pointer select-none justify-center w-full">
                    <input type="checkbox" class="sr-only peer" ${student.present ? 'checked' : ''} onchange="toggleAttendance('${student.MSSV}')">
                    <div class="relative w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
            </td>
        </tr>
    `).join('');
}

function toggleAttendance(mssv) {
    const session = systemSessions.find(s => s.id === currentSessionId);
    if (!session) return;

    const student = session.students.find(s => s.MSSV.toString() === mssv.toString());
    if (student) {
        student.present = !student.present;
        
        if (student.present) {
            student.timestamp = Date.now();
        } else {
            student.timestamp = null; 
        }

        saveSessionsToStorage();
        updateCounters(session.students);
    }
}

function updateCounters(list) {
    const total = list.length;
    const present = list.filter(s => s.present).length;
    const absent = total - present;

    document.getElementById("lblTotal").innerText = total;
    document.getElementById("lblPresent").innerText = present;
    document.getElementById("lblAbsent").innerText = absent;

    let percentage = total > 0 ? Math.round((present / total) * 100) : 0;
    const lblPercent = document.getElementById("lblPercentage");
    const progressBar = document.getElementById("progressBar");
    
    lblPercent.innerText = percentage + "%";
    progressBar.style.width = percentage + "%";

    lblPercent.className = "text-2xl font-extrabold transition-all duration-300 ";
    progressBar.className = "h-full transition-all duration-300 ";

    if (percentage < 50) {
        lblPercent.classList.add("text-rose-500");
        progressBar.classList.add("bg-rose-500");
    } else if (percentage >= 50 && percentage < 80) {
        lblPercent.classList.add("text-amber-500");
        progressBar.classList.add("bg-amber-500");
    } else {
        lblPercent.classList.add("text-emerald-500");
        progressBar.classList.add("bg-emerald-500");
    }
}

function filterStudents() {
    const session = systemSessions.find(s => s.id === currentSessionId);
    if (!session) return;
    const keyword = document.getElementById("txtSearch").value.toLowerCase().trim();
    const filtered = session.students.filter(student => 
        (student.HoTen && student.HoTen.toString().toLowerCase().includes(keyword)) || 
        (student.MSSV && student.MSSV.toString().toLowerCase().includes(keyword))
    );
    renderStudentTable(filtered);
}

function saveSessionsToStorage() {
    localStorage.setItem("sys_sessions", JSON.stringify(systemSessions));
}

function exportToExcel() {
    const session = systemSessions.find(s => s.id === currentSessionId);
    if (!session || session.students.length === 0) return alert("Không có dữ liệu!");

    const exportData = session.students.map((s, idx) => ({
        "STT": idx + 1,
        "Mã số sinh viên": s.MSSV,
        "Họ và Tên": s.HoTen || '—',
        "Số điện thoại": s.SDT || '—',
        "Email": s.Email || '—',
        "Trạng thái": s.present ? "Có mặt" : "Vắng"
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    worksheet['!cols'] = [{ wch: 6 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 30 }, { wch: 15 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Kết quả");
    XLSX.writeFile(workbook, `KetQua_${session.name.replace(/\s+/g, '_')}.xlsx`);
}