/**
 * ==========================================================================
 * CORE LOGIC - WEB APP QUẢN LÝ CÔNG VĂN & GIAO VIỆC TRUNG TÂM HLDHS
 * ==========================================================================
 */

// 1. DANH SÁCH VỊ TRÍ VIỆC LÀM (VTVL) CHÍNH THỨC CỦA TRUNG TÂM HLDHS
const VTVL_LIST = [
    { id: "GD", name: "Giám đốc trung tâm", email: "giamdoc.hldhs@school.edu.vn" },
    { id: "PGD_TX", name: "Phó giám đốc phụ trách ĐTTX", email: "pgd.dttx@school.edu.vn" },
    { id: "PGD_TV", name: "Phó giám đốc phụ trách Thư viện", email: "pgd.thuvien@school.edu.vn" },
    { id: "CV_TH", name: "Chuyên viên tổng hợp", email: "cv.tonghop@school.edu.vn" },
    { id: "CV_TS", name: "Chuyên viên phụ trách tuyển sinh & CTSV", email: "cv.tuyensinh@school.edu.vn" },
    { id: "CV_DT", name: "Chuyên viên phụ trách quản lý đào tạo", email: "cv.daotao@school.edu.vn" },
    { id: "CV_DHS", name: "Chuyên viên phụ trách dạy học số", email: "cv.dayhocso@school.edu.vn" },
    { id: "CV_QDP", name: "Chuyên viên quay dựng phim bài giảng", email: "cv.quayphim@school.edu.vn" },
    { id: "CV_HTS", name: "Chuyên viên quản trị hệ thống & hạ tầng số", email: "cv.quantri@school.edu.vn" },
    { id: "TVV_NV", name: "Thư viện viên phụ trách nghiệp vụ thư viện", email: "tvv.nghiepvu@school.edu.vn" },
    { id: "TVV_PV", name: "Thư viện viên phục vụ người sử dụng", email: "tvv.phucvu@school.edu.vn" }
];

// Định nghĩa màu sắc biểu đồ
const CHART_COLORS = {
    todo: '#94a3b8',
    doing: '#3b82f6',
    testing: '#f59e0b',
    done: '#10b981',
    overdue: '#ef4444'
};

// 2. KHỞI TẠO STATE
class AppState {
    constructor() {
        this.documents = JSON.parse(localStorage.getItem('hldhs_documents')) || [];
        this.tasks = JSON.parse(localStorage.getItem('hldhs_tasks')) || [];
        this.theme = localStorage.getItem('hldhs_theme') || 'light';
        this.notifications = [];
        this.charts = {};
    }

    save() {
        localStorage.setItem('hldhs_documents', JSON.stringify(this.documents));
        localStorage.setItem('hldhs_tasks', JSON.stringify(this.tasks));
        localStorage.setItem('hldhs_theme', this.theme);
    }

    clear() {
        localStorage.removeItem('hldhs_documents');
        localStorage.removeItem('hldhs_tasks');
        this.documents = [];
        this.tasks = [];
        this.save();
    }
}

const state = new AppState();

// 3. APPLICATION CLASS
class HLDHSApp {
    constructor() {
        this.currentView = 'dashboard';
        this.currentTaskViewMode = 'kanban'; // 'kanban' or 'list'
        this.init();
    }

    init() {
        // Áp dụng Theme
        this.applyTheme();

        // Khởi chạy các icon Lucide
        lucide.createIcons();

        // Gắn sự kiện điều hướng menu (SPA Router)
        document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const view = item.getAttribute('data-view');
                this.setView(view);
            });
        });

        // Gắn sự kiện trong Dashboard
        document.getElementById('link-all-tasks-from-dashboard').addEventListener('click', (e) => {
            e.preventDefault();
            this.setView('tasks');
        });
        document.getElementById('link-all-docs-from-dashboard').addEventListener('click', (e) => {
            e.preventDefault();
            this.setView('documents');
        });

        // Gắn sự kiện đổi giao diện Sáng/Tối
        document.getElementById('theme-toggle').addEventListener('click', () => {
            state.theme = state.theme === 'light' ? 'dark' : 'light';
            state.save();
            this.applyTheme();
        });

        // Gắn sự kiện cho các nút mở Modal
        document.getElementById('btn-add-cv-den').addEventListener('click', () => this.openDocModal('den'));
        document.getElementById('btn-add-cv-di').addEventListener('click', () => this.openDocModal('di'));
        document.getElementById('btn-create-task').addEventListener('click', () => this.openTaskModal());
        document.getElementById('btn-quick-task').addEventListener('click', () => this.openTaskModal());

        // Close buttons cho Modal
        document.getElementById('btn-close-doc-modal').addEventListener('click', () => this.closeModal('modal-document'));
        document.getElementById('btn-cancel-doc').addEventListener('click', () => this.closeModal('modal-document'));
        document.getElementById('btn-close-task-modal').addEventListener('click', () => this.closeModal('modal-task'));
        document.getElementById('btn-cancel-task').addEventListener('click', () => this.closeModal('modal-task'));
        document.getElementById('btn-close-detail-modal').addEventListener('click', () => this.closeModal('modal-detail'));
        document.getElementById('btn-close-detail').addEventListener('click', () => this.closeModal('modal-detail'));

        // Form Submit
        document.getElementById('form-document').addEventListener('submit', (e) => this.handleDocSubmit(e));
        document.getElementById('form-task').addEventListener('submit', (e) => this.handleTaskSubmit(e));

        // Toggles View cho Công việc
        document.getElementById('btn-toggle-kanban').addEventListener('click', () => this.setTaskViewMode('kanban'));
        document.getElementById('btn-toggle-list').addEventListener('click', () => this.setTaskViewMode('list'));

        // Bộ lọc thay đổi
        document.getElementById('filter-doc-type').addEventListener('change', () => this.renderDocumentsTable());
        document.getElementById('filter-doc-status').addEventListener('change', () => this.renderDocumentsTable());
        document.getElementById('filter-doc-date').addEventListener('change', () => this.renderDocumentsTable());
        document.getElementById('filter-doc-search').addEventListener('input', () => this.renderDocumentsTable());

        document.getElementById('filter-task-assignee').addEventListener('change', () => this.renderTasks());
        document.getElementById('filter-task-priority').addEventListener('change', () => this.renderTasks());
        document.getElementById('filter-task-time').addEventListener('change', () => this.renderTasks());
        document.getElementById('filter-task-search').addEventListener('input', () => this.renderTasks());

        // Tìm kiếm nhanh toàn cục (Header)
        document.getElementById('global-search').addEventListener('input', (e) => this.handleGlobalSearch(e.target.value));

        // Nhấp chuông thông báo
        document.getElementById('notification-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('noti-dropdown-list').classList.toggle('show');
        });
        document.addEventListener('click', () => {
            document.getElementById('noti-dropdown-list').classList.remove('show');
        });
        document.getElementById('mark-all-read').addEventListener('click', () => {
            this.clearNotifications();
        });

        // Sao lưu & Tiện ích
        document.getElementById('btn-export-json').addEventListener('click', () => this.exportToJSON());
        document.getElementById('btn-import-trigger').addEventListener('click', () => document.getElementById('import-file').click());
        document.getElementById('import-file').addEventListener('change', (e) => this.importFromJSON(e));
        document.getElementById('btn-load-demo').addEventListener('click', () => this.loadDemoData());
        document.getElementById('btn-clear-data').addEventListener('click', () => this.clearAllData());

        // Báo cáo thống kê
        document.getElementById('report-year').addEventListener('change', () => this.generateReports());
        document.getElementById('report-period').addEventListener('change', () => this.generateReports());
        document.getElementById('btn-export-report-excel').addEventListener('click', () => this.exportReportCSV());

        // Khởi động các Select lists
        this.populateSelectOptions();

        // Load dữ liệu ban đầu
        this.renderAll();

        // Đăng ký dịch vụ Notification của trình duyệt
        if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission();
        }
    }

    applyTheme() {
        const body = document.body;
        const themeBtn = document.getElementById('theme-toggle');
        const themeText = themeBtn.querySelector('.theme-text');
        
        if (state.theme === 'dark') {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            themeText.textContent = "Chế độ sáng";
        } else {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            themeText.textContent = "Chế độ tối";
        }
    }

    // SPA Router giả lập
    setView(viewName) {
        this.currentView = viewName;
        
        // Cập nhật lớp active trên sidebar menu
        document.querySelectorAll('.sidebar-menu .menu-item').forEach(item => {
            if (item.getAttribute('data-view') === viewName) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });

        // Ẩn tất cả view và hiển thị view đích
        document.querySelectorAll('.app-view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(`view-${viewName}`).classList.add('active');

        // Render dữ liệu đặc thù cho từng view khi chuyển trang
        if (viewName === 'reports') {
            this.generateReports();
        } else if (viewName === 'settings') {
            this.renderSettingsView();
        } else {
            this.renderAll();
        }
    }

    setTaskViewMode(mode) {
        this.currentTaskViewMode = mode;
        const btnKanban = document.getElementById('btn-toggle-kanban');
        const btnList = document.getElementById('btn-toggle-list');
        const kanbanArea = document.getElementById('tasks-kanban-view');
        const listArea = document.getElementById('tasks-list-view');

        if (mode === 'kanban') {
            btnKanban.classList.add('active');
            btnList.classList.remove('active');
            kanbanArea.classList.remove('hidden');
            listArea.classList.add('hidden');
        } else {
            btnKanban.classList.remove('active');
            btnList.classList.add('active');
            kanbanArea.classList.add('hidden');
            listArea.classList.remove('hidden');
        }
        this.renderTasks();
    }

    // Đổ danh sách VTVL và Công văn vào form
    populateSelectOptions() {
        const taskAssigneeSelect = document.getElementById('task-assignee');
        const filterAssigneeSelect = document.getElementById('filter-task-assignee');

        // Clear
        taskAssigneeSelect.innerHTML = '<option value="" disabled selected>-- Chọn vị trí nhân sự thực hiện --</option>';
        filterAssigneeSelect.innerHTML = '<option value="all">Tất cả nhân sự</option>';

        VTVL_LIST.forEach(v => {
            // Dropdown trong Form giao việc
            const optionForm = document.createElement('option');
            optionForm.value = v.id;
            optionForm.textContent = `${v.name} (${v.id})`;
            taskAssigneeSelect.appendChild(optionForm);

            // Dropdown trong Bộ lọc
            const optionFilter = document.createElement('option');
            optionFilter.value = v.id;
            optionFilter.textContent = v.name;
            filterAssigneeSelect.appendChild(optionFilter);
        });
    }

    updateTaskLinkedDocOptions() {
        const taskLinkedDocSelect = document.getElementById('task-linked-doc');
        taskLinkedDocSelect.innerHTML = '<option value="">-- Không có liên kết --</option>';

        state.documents.forEach(doc => {
            const option = document.createElement('option');
            option.value = doc.id;
            const prefix = doc.type === 'den' ? '[ĐẾN]' : '[ĐI]';
            option.textContent = `${prefix} ${doc.so_hieu} - ${doc.trich_yeu.substring(0, 50)}...`;
            taskLinkedDocSelect.appendChild(option);
        });
    }

    // ==========================================================================
    // RENDER LOGIC
    // ==========================================================================
    renderAll() {
        this.checkDeadlines();
        this.renderDashboard();
        this.renderDocumentsTable();
        this.renderTasks();
        this.updateTaskLinkedDocOptions();
        lucide.createIcons();
    }

    // Dashboard View
    renderDashboard() {
        // Cập nhật thẻ thống kê tổng quan
        const cvDenList = state.documents.filter(d => d.type === 'den');
        const cvDiList = state.documents.filter(d => d.type === 'di');
        
        document.getElementById('stat-cv-den').textContent = cvDenList.length;
        document.getElementById('stat-cv-den-processing').textContent = `Đang xử lý: ${cvDenList.filter(d => d.trang_thai === 'Đang xử lý').length}`;
        
        document.getElementById('stat-cv-di').textContent = cvDiList.length;
        document.getElementById('stat-cv-di-done').textContent = `Đã xử lý: ${cvDiList.filter(d => d.trang_thai === 'Đã xử lý').length}`;

        const completedJobs = state.tasks.filter(t => t.trang_thai === 'Đã hoàn thành').length;
        const totalJobs = state.tasks.length;
        const completionRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;
        
        document.getElementById('stat-job-total').textContent = totalJobs;
        document.getElementById('stat-job-done').textContent = `Hoàn thành: ${completionRate}%`;

        // Tính toán việc trễ hạn và khẩn cấp
        const now = new Date();
        const overdueTasks = state.tasks.filter(t => {
            if (t.trang_thai === 'Đã hoàn thành') return false;
            return new Date(t.deadline) < now;
        });
        
        const urgentTasks = state.tasks.filter(t => {
            if (t.trang_thai === 'Đã hoàn thành') return false;
            if (t.uu_tien === 'Khẩn cấp') return true;
            // Sắp đến hạn trong 24 giờ
            const hoursLeft = (new Date(t.deadline) - now) / (1000 * 60 * 60);
            return hoursLeft > 0 && hoursLeft <= 24;
        });

        document.getElementById('stat-job-urgent').textContent = urgentTasks.length;
        document.getElementById('stat-job-overdue').textContent = `Trễ hạn: ${overdueTasks.length}`;

        // Render danh sách công việc khẩn lên Dashboard
        const urgentContainer = document.getElementById('dashboard-urgent-tasks');
        const criticalTasks = [...overdueTasks, ...urgentTasks].filter((v, i, self) => self.findIndex(t => t.id === v.id) === i); // Loại bỏ trùng lặp
        
        if (criticalTasks.length === 0) {
            urgentContainer.innerHTML = '<p class="empty-state">Tuyệt vời! Không có công việc nào khẩn cấp hoặc trễ hạn.</p>';
        } else {
            urgentContainer.innerHTML = '';
            // Chỉ lấy tối đa 5 việc khẩn nhất
            criticalTasks.slice(0, 5).forEach(task => {
                const assigneeName = this.getAssigneeName(task.nguoi_thuc_hien);
                const isOverdue = new Date(task.deadline) < now;
                const deadlineStr = this.formatTimeDiff(task.deadline);
                
                const row = document.createElement('div');
                row.className = 'mini-row';
                row.addEventListener('click', () => this.showDetailModal('task', task.id));
                
                row.innerHTML = `
                    <div class="mini-details">
                        <span class="mini-title">${task.tieu_de}</span>
                        <span class="mini-desc">Người thực hiện: ${assigneeName}</span>
                    </div>
                    <span class="mini-meta ${isOverdue ? 'badge-overdue' : 'badge-testing'}">
                        ${isOverdue ? `Trễ: ${deadlineStr}` : `Còn: ${deadlineStr}`}
                    </span>
                `;
                urgentContainer.appendChild(row);
            });
        }

        // Render công văn mới nhận gần đây lên Dashboard
        const recentDocsContainer = document.getElementById('dashboard-recent-docs');
        if (state.documents.length === 0) {
            recentDocsContainer.innerHTML = '<p class="empty-state">Chưa có công văn nào được lưu trữ.</p>';
        } else {
            recentDocsContainer.innerHTML = '';
            // Lấy 5 công văn mới nhất (sắp xếp theo ngày nhận/gửi giảm dần)
            const sortedDocs = [...state.documents].sort((a, b) => new Date(b.ngay_nhan_gui) - new Date(a.ngay_nhan_gui));
            sortedDocs.slice(0, 5).forEach(doc => {
                const row = document.createElement('div');
                row.className = 'mini-row';
                row.addEventListener('click', () => this.showDetailModal('doc', doc.id));
                
                row.innerHTML = `
                    <div class="mini-details">
                        <span class="mini-title">${doc.so_hieu} - ${doc.trich_yeu.substring(0, 60)}...</span>
                        <span class="mini-desc">${doc.co_quan} | Ban hành: ${this.formatDate(doc.ngay_ban_hanh)}</span>
                    </div>
                    <span class="mini-meta ${doc.type === 'den' ? 'badge-den' : 'badge-di'}">
                        ${doc.type === 'den' ? 'Nhận' : 'Gửi'}
                    </span>
                `;
                recentDocsContainer.appendChild(row);
            });
        }
    }

    // Documents Table View
    renderDocumentsTable() {
        const tbody = document.getElementById('documents-list-tbody');
        const emptyState = document.getElementById('documents-empty');
        tbody.innerHTML = '';

        // Thu thập các bộ lọc
        const filterSearch = document.getElementById('filter-doc-search').value.toLowerCase().trim();
        const filterType = document.getElementById('filter-doc-type').value;
        const filterStatus = document.getElementById('filter-doc-status').value;
        const filterDate = document.getElementById('filter-doc-date').value;

        let filteredDocs = state.documents;

        // Áp dụng bộ lọc
        if (filterType !== 'all') {
            filteredDocs = filteredDocs.filter(d => d.type === filterType);
        }
        if (filterStatus !== 'all') {
            filteredDocs = filteredDocs.filter(d => d.trang_thai === filterStatus);
        }
        if (filterDate !== 'all') {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay()); // Chủ nhật tuần này

            filteredDocs = filteredDocs.filter(d => {
                const docDate = new Date(d.ngay_nhan_gui);
                if (filterDate === 'today') {
                    return docDate >= today;
                } else if (filterDate === 'week') {
                    return docDate >= startOfWeek;
                } else if (filterDate === 'month') {
                    return docDate.getMonth() === today.getMonth() && docDate.getFullYear() === today.getFullYear();
                }
                return true;
            });
        }

        // Tìm kiếm từ khóa
        if (filterSearch) {
            filteredDocs = filteredDocs.filter(d => 
                d.so_hieu.toLowerCase().includes(filterSearch) || 
                d.trich_yeu.toLowerCase().includes(filterSearch) || 
                d.co_quan.toLowerCase().includes(filterSearch) || 
                (d.nguoi_ky && d.nguoi_ky.toLowerCase().includes(filterSearch))
            );
        }

        // Hiển thị giao diện rỗng
        if (filteredDocs.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            
            // Sắp xếp ngày mới nhất lên trên
            filteredDocs.sort((a, b) => new Date(b.ngay_nhan_gui) - new Date(a.ngay_nhan_gui));

            filteredDocs.forEach(doc => {
                const tr = document.createElement('tr');
                
                // Trạng thái badge
                let statusBadge = '';
                if (doc.trang_thai === 'Chưa xử lý') statusBadge = 'badge-todo';
                else if (doc.trang_thai === 'Đang xử lý') statusBadge = 'badge-doing';
                else statusBadge = 'badge-done';

                // Tìm công việc liên kết
                const linkedJobs = state.tasks.filter(t => t.cong_van_id === doc.id);
                const linkedJobsBtn = linkedJobs.length > 0 
                    ? `<button class="btn-text" onclick="window.app.filterTasksByDoc('${doc.id}')">${linkedJobs.length} công việc</button>` 
                    : `<button class="btn btn-outline" style="padding: 4px 8px; font-size:11px" onclick="window.app.quickAssignFromDoc('${doc.id}')"><i data-lucide="plus" style="width:12px;height:12px"></i> Giao việc</button>`;

                tr.innerHTML = `
                    <td><span class="badge ${doc.type === 'den' ? 'badge-den' : 'badge-di'}">${doc.type === 'den' ? 'Công văn Đến' : 'Công văn Đi'}</span></td>
                    <td><strong class="text-blue cursor-pointer" onclick="window.app.showDetailModal('doc', '${doc.id}')">${doc.so_hieu}</strong></td>
                    <td>${this.formatDate(doc.ngay_nhan_gui)}</td>
                    <td>${doc.co_quan}</td>
                    <td><div style="max-height: 50px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${doc.trich_yeu}">${doc.trich_yeu}</div></td>
                    <td><span class="badge ${statusBadge}">${doc.trang_thai}</span></td>
                    <td>${linkedJobsBtn}</td>
                    <td>
                        <button class="btn-text mr-2" onclick="window.app.openEditDocModal('${doc.id}')" title="Sửa"><i data-lucide="edit-3" style="width:16px;height:16px"></i></button>
                        <button class="btn-text text-red" onclick="window.app.deleteDocument('${doc.id}')" title="Xóa"><i data-lucide="trash-2" style="width:16px;height:16px"></i></button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
        lucide.createIcons();
    }

    // Tasks & Kanban View
    renderTasks() {
        const filterSearch = document.getElementById('filter-task-search').value.toLowerCase().trim();
        const filterAssignee = document.getElementById('filter-task-assignee').value;
        const filterPriority = document.getElementById('filter-task-priority').value;
        const filterTime = document.getElementById('filter-task-time').value;

        let filteredTasks = state.tasks;

        // Áp dụng bộ lọc
        if (filterAssignee !== 'all') {
            filteredTasks = filteredTasks.filter(t => t.nguoi_thuc_hien === filterAssignee);
        }
        if (filterPriority !== 'all') {
            if (filterPriority === 'Cao') {
                filteredTasks = filteredTasks.filter(t => t.uu_tien === 'Cao' || t.uu_tien === 'Khẩn cấp');
            } else {
                filteredTasks = filteredTasks.filter(t => t.uu_tien === filterPriority);
            }
        }
        if (filterTime !== 'all') {
            const now = new Date();
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - today.getDay());
            const endOfWeek = new Date(startOfWeek);
            endOfWeek.setDate(startOfWeek.getDate() + 7);

            filteredTasks = filteredTasks.filter(t => {
                const deadlineDate = new Date(t.deadline);
                if (filterTime === 'overdue') {
                    return deadlineDate < now && t.trang_thai !== 'Đã hoàn thành';
                } else if (filterTime === 'today') {
                    return deadlineDate >= today && deadlineDate < tomorrow;
                } else if (filterTime === 'week') {
                    return deadlineDate >= startOfWeek && deadlineDate < endOfWeek;
                }
                return true;
            });
        }

        if (filterSearch) {
            filteredTasks = filteredTasks.filter(t => 
                t.tieu_de.toLowerCase().includes(filterSearch) || 
                (t.mo_ta && t.mo_ta.toLowerCase().includes(filterSearch))
            );
        }

        if (this.currentTaskViewMode === 'kanban') {
            this.renderKanban(filteredTasks);
        } else {
            this.renderTaskListTable(filteredTasks);
        }
    }

    renderKanban(tasksList) {
        // Clear all columns
        const columns = {
            'Chưa thực hiện': document.getElementById('kanban-todo'),
            'Đang thực hiện': document.getElementById('kanban-doing'),
            'Chờ đánh giá': document.getElementById('kanban-testing'),
            'Đã hoàn thành': document.getElementById('kanban-done')
        };

        Object.values(columns).forEach(col => col.innerHTML = '');

        // Đếm số lượng
        const counts = { 'Chưa thực hiện': 0, 'Đang thực hiện': 0, 'Chờ đánh giá': 0, 'Đã hoàn thành': 0 };
        const now = new Date();

        tasksList.forEach(task => {
            counts[task.trang_thai]++;
            
            const card = document.createElement('div');
            const isOverdue = new Date(task.deadline) < now && task.trang_thai !== 'Đã hoàn thành';
            
            // Priority Class
            let priorityClass = 'priority-medium';
            let priorityTagClass = 'tag-medium';
            if (task.uu_tien === 'Thấp') { priorityClass = 'priority-low'; priorityTagClass = 'tag-low'; }
            else if (task.uu_tien === 'Cao') { priorityClass = 'priority-high'; priorityTagClass = 'tag-high'; }
            else if (task.uu_tien === 'Khẩn cấp') { priorityClass = 'priority-urgent'; priorityTagClass = 'tag-urgent'; }

            card.className = `task-card ${priorityClass} ${isOverdue ? 'task-overdue' : ''}`;
            card.setAttribute('draggable', 'true');
            card.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', task.id);
            });
            card.addEventListener('click', () => this.showDetailModal('task', task.id));

            const deadlineTimeDiff = this.formatTimeDiff(task.deadline);

            card.innerHTML = `
                <div class="task-card-header">
                    <span class="task-priority-tag ${priorityTagClass}">${task.uu_tien}</span>
                    ${isOverdue ? '<span class="badge badge-overdue">TRỄ HẠN</span>' : ''}
                </div>
                <h4 class="task-card-title">${task.tieu_de}</h4>
                <div class="task-card-footer">
                    <span class="task-assignee-text">${task.nguoi_thuc_hien}</span>
                    <span class="task-deadline-tag ${isOverdue ? 'urgent-deadline' : ''}">
                        <i data-lucide="clock"></i>
                        <span>${isOverdue ? `${deadlineTimeDiff}` : `${deadlineTimeDiff}`}</span>
                    </span>
                </div>
            `;
            
            if (columns[task.trang_thai]) {
                columns[task.trang_thai].appendChild(card);
            }
        });

        // Cập nhật số đếm tiêu đề cột
        document.getElementById('count-todo').textContent = counts['Chưa thực hiện'];
        document.getElementById('count-doing').textContent = counts['Đang thực hiện'];
        document.getElementById('count-testing').textContent = counts['Chờ đánh giá'];
        document.getElementById('count-done').textContent = counts['Đã hoàn thành'];

        // Kéo thả Kanban setup
        document.querySelectorAll('.kanban-col').forEach(col => {
            col.addEventListener('dragover', (e) => {
                e.preventDefault();
                col.style.backgroundColor = 'rgba(2, 132, 199, 0.05)';
            });

            col.addEventListener('dragleave', () => {
                col.style.backgroundColor = '';
            });

            col.addEventListener('drop', (e) => {
                e.preventDefault();
                col.style.backgroundColor = '';
                const taskId = e.dataTransfer.getData('text/plain');
                const newStatus = col.getAttribute('data-status');
                
                this.updateTaskStatus(taskId, newStatus);
            });
        });

        lucide.createIcons();
    }

    renderTaskListTable(tasksList) {
        const tbody = document.getElementById('tasks-list-tbody');
        tbody.innerHTML = '';

        if (tasksList.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">Không có công việc nào</td></tr>`;
            return;
        }

        const now = new Date();

        tasksList.forEach(task => {
            const tr = document.createElement('tr');
            
            // Priority Tag
            let priorityTagClass = 'tag-medium';
            if (task.uu_tien === 'Thấp') priorityTagClass = 'tag-low';
            else if (task.uu_tien === 'Cao') priorityTagClass = 'tag-high';
            else if (task.uu_tien === 'Khẩn cấp') priorityTagClass = 'tag-urgent';

            // Status Badge
            let statusBadge = 'badge-todo';
            if (task.trang_thai === 'Đang thực hiện') statusBadge = 'badge-doing';
            else if (task.trang_thai === 'Chờ đánh giá') statusBadge = 'badge-testing';
            else if (task.trang_thai === 'Đã hoàn thành') statusBadge = 'badge-done';

            const isOverdue = new Date(task.deadline) < now && task.trang_thai !== 'Đã hoàn thành';
            const assigneeName = this.getAssigneeName(task.nguoi_thuc_hien);
            
            let linkedDocText = '--';
            if (task.cong_van_id) {
                const doc = state.documents.find(d => d.id === task.cong_van_id);
                if (doc) {
                    linkedDocText = `<span class="text-blue cursor-pointer" onclick="window.app.showDetailModal('doc', '${doc.id}')">${doc.so_hieu}</span>`;
                }
            }

            tr.innerHTML = `
                <td><span class="task-priority-tag ${priorityTagClass}">${task.uu_tien}</span></td>
                <td><strong class="text-blue cursor-pointer" onclick="window.app.showDetailModal('task', '${task.id}')">${task.tieu_de}</strong></td>
                <td>${assigneeName} (${task.nguoi_thuc_hien})</td>
                <td>
                    <span class="${isOverdue ? 'text-red font-semibold' : ''}">
                        ${this.formatDateTime(task.deadline)} ${isOverdue ? ' (Trễ)' : ''}
                    </span>
                </td>
                <td><span class="badge ${statusBadge}">${task.trang_thai}</span></td>
                <td>${linkedDocText}</td>
                <td>
                    <button class="btn-text mr-2" onclick="window.app.openEditTaskModal('${task.id}')" title="Sửa"><i data-lucide="edit-3" style="width:16px;height:16px"></i></button>
                    <button class="btn-text text-red" onclick="window.app.deleteTask('${task.id}')" title="Xóa"><i data-lucide="trash-2" style="width:16px;height:16px"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        lucide.createIcons();
    }

    renderSettingsView() {
        const vtvlContainer = document.getElementById('vtvl-settings-list');
        vtvlContainer.innerHTML = '';
        
        VTVL_LIST.forEach((v, index) => {
            const item = document.createElement('div');
            item.className = 'vtvl-item';
            item.innerHTML = `
                <div class="vtvl-num">${index + 1}</div>
                <div class="vtvl-details">
                    <h4>${v.name}</h4>
                    <p>Mã VTVL: <strong>${v.id}</strong> | Email: ${v.email}</p>
                </div>
            `;
            vtvlContainer.appendChild(item);
        });
    }

    // ==========================================================================
    // CÁC HÀM CRUD & XỬ LÝ EVENT
    // ==========================================================================

    // Quick filter tasks by Doc
    filterTasksByDoc(docId) {
        this.setView('tasks');
        this.setTaskViewMode('list');
        // Đặt bộ lọc tìm kiếm là Số hiệu của công văn
        const doc = state.documents.find(d => d.id === docId);
        if (doc) {
            document.getElementById('filter-task-search').value = doc.so_hieu;
            this.renderTasks();
        }
    }

    // Giao việc nhanh từ một Công văn
    quickAssignFromDoc(docId) {
        const doc = state.documents.find(d => d.id === docId);
        if (!doc) return;
        this.openTaskModal(null, doc.id);
    }

    // Modal Add/Edit Doc
    openDocModal(type, docId = null) {
        const modal = document.getElementById('modal-document');
        const form = document.getElementById('form-document');
        form.reset();

        document.getElementById('doc-id').value = docId || '';
        document.getElementById('doc-type').value = type;

        const title = document.getElementById('doc-modal-title');
        const lblNgayNhanGui = document.getElementById('lbl-ngay-nhan-gui');
        const lblCoQuan = document.getElementById('lbl-co-quan');

        if (type === 'den') {
            title.textContent = docId ? "Cập nhật Công văn Đến" : "Tiếp nhận Công văn Đến";
            lblNgayNhanGui.textContent = "Ngày nhận";
            lblCoQuan.textContent = "Cơ quan ban hành";
        } else {
            title.textContent = docId ? "Cập nhật Công văn Đi" : "Đăng ký Công văn Đi";
            lblNgayNhanGui.textContent = "Ngày gửi";
            lblCoQuan.textContent = "Cơ quan tiếp nhận";
        }

        // Tự động điền ngày hôm nay
        const todayStr = new Date().toISOString().substring(0, 10);
        document.getElementById('doc-ngay-ban-hanh').value = todayStr;
        document.getElementById('doc-ngay-nhan-gui').value = todayStr;

        if (docId) {
            const doc = state.documents.find(d => d.id === docId);
            if (doc) {
                document.getElementById('doc-so-hieu').value = doc.so_hieu;
                document.getElementById('doc-ngay-ban-hanh').value = doc.ngay_ban_hanh;
                document.getElementById('doc-ngay-nhan-gui').value = doc.ngay_nhan_gui;
                document.getElementById('doc-co-quan').value = doc.co_quan;
                document.getElementById('doc-trich-yeu').value = doc.trich_yeu;
                document.getElementById('doc-nguoi-ky').value = doc.nguoi_ky || '';
                document.getElementById('doc-trang-thai').value = doc.trang_thai;
                document.getElementById('doc-file-name').value = doc.file_name || '';
            }
        }

        modal.classList.add('show');
    }

    openEditDocModal(docId) {
        const doc = state.documents.find(d => d.id === docId);
        if (doc) {
            this.openDocModal(doc.type, docId);
        }
    }

    handleDocSubmit(e) {
        e.preventDefault();
        const docId = document.getElementById('doc-id').value;
        const type = document.getElementById('doc-type').value;

        const docData = {
            id: docId || 'doc_' + Date.now(),
            type: type,
            so_hieu: document.getElementById('doc-so-hieu').value.trim(),
            ngay_ban_hanh: document.getElementById('doc-ngay-ban-hanh').value,
            ngay_nhan_gui: document.getElementById('doc-ngay-nhan-gui').value,
            co_quan: document.getElementById('doc-co-quan').value.trim(),
            trich_yeu: document.getElementById('doc-trich-yeu').value.trim(),
            nguoi_ky: document.getElementById('doc-nguoi-ky').value.trim(),
            trang_thai: document.getElementById('doc-trang-thai').value,
            file_name: document.getElementById('doc-file-name').value.trim()
        };

        if (docId) {
            // Update
            const index = state.documents.findIndex(d => d.id === docId);
            if (index !== -1) {
                state.documents[index] = docData;
            }
        } else {
            // Create
            state.documents.push(docData);
        }

        state.save();
        this.closeModal('modal-document');
        this.renderAll();
    }

    deleteDocument(docId) {
        if (confirm("Bạn có chắc chắn muốn xóa công văn này? Các công việc liên kết sẽ bị hủy bỏ liên kết.")) {
            // Hủy liên kết ở các công việc
            state.tasks.forEach(t => {
                if (t.cong_van_id === docId) {
                    t.cong_van_id = "";
                }
            });
            state.documents = state.documents.filter(d => d.id !== docId);
            state.save();
            this.renderAll();
        }
    }

    // Modal Add/Edit Task
    openTaskModal(taskId = null, linkedDocId = null) {
        const modal = document.getElementById('modal-task');
        const form = document.getElementById('form-task');
        form.reset();

        document.getElementById('task-id').value = taskId || '';

        const title = document.getElementById('task-modal-title');
        title.textContent = taskId ? "Cập nhật công việc" : "Giao việc mới";

        // Tự đặt deadline mặc định là 3 ngày sau
        const deadlineDate = new Date();
        deadlineDate.setDate(deadlineDate.getDate() + 3);
        deadlineDate.setHours(17, 0, 0, 0); // 17h00 chiều
        
        // Định dạng thành YYYY-MM-DDThh:mm
        const tzoffset = (new Date()).getTimezoneOffset() * 60000; // offset in milliseconds
        const localISOTime = (new Date(deadlineDate - tzoffset)).toISOString().slice(0, 16);
        document.getElementById('task-deadline').value = localISOTime;

        // Cập nhật dropdown select list công văn
        this.updateTaskLinkedDocOptions();

        if (linkedDocId) {
            document.getElementById('task-linked-doc').value = linkedDocId;
            const doc = state.documents.find(d => d.id === linkedDocId);
            if (doc) {
                document.getElementById('task-title').value = `Xử lý công văn ${doc.so_hieu}`;
                document.getElementById('task-desc').value = `Theo nội dung trích yếu: ${doc.trich_yeu}`;
            }
        }

        if (taskId) {
            const task = state.tasks.find(t => t.id === taskId);
            if (task) {
                document.getElementById('task-title').value = task.tieu_de;
                document.getElementById('task-desc').value = task.mo_ta || '';
                document.getElementById('task-assignee').value = task.nguoi_thuc_hien;
                document.getElementById('task-priority').value = task.uu_tien;
                document.getElementById('task-deadline').value = task.deadline;
                document.getElementById('task-status').value = task.trang_thai;
                document.getElementById('task-linked-doc').value = task.cong_van_id || '';
            }
        }

        modal.classList.add('show');
    }

    openEditTaskModal(taskId) {
        this.openTaskModal(taskId);
    }

    handleTaskSubmit(e) {
        e.preventDefault();
        const taskId = document.getElementById('task-id').value;
        const linkedDocId = document.getElementById('task-linked-doc').value;

        const taskData = {
            id: taskId || 'task_' + Date.now(),
            tieu_de: document.getElementById('task-title').value.trim(),
            mo_ta: document.getElementById('task-desc').value.trim(),
            nguoi_thuc_hien: document.getElementById('task-assignee').value,
            uu_tien: document.getElementById('task-priority').value,
            deadline: document.getElementById('task-deadline').value,
            trang_thai: document.getElementById('task-status').value,
            cong_van_id: linkedDocId || ""
        };

        if (taskId) {
            // Update
            const index = state.tasks.findIndex(t => t.id === taskId);
            if (index !== -1) {
                // Kiểm tra xem trạng thái có đổi sang Hoàn thành không
                const oldStatus = state.tasks[index].trang_thai;
                state.tasks[index] = taskData;
                
                if (taskData.trang_thai === 'Đã hoàn thành' && oldStatus !== 'Đã hoàn thành') {
                    this.triggerNotification(`Công việc "${taskData.tieu_de}" đã hoàn thành!`, 'blue');
                }
            }
        } else {
            // Create
            state.tasks.push(taskData);
            this.triggerNotification(`Đã giao việc mới cho ${this.getAssigneeName(taskData.nguoi_thuc_hien)}`, 'blue');
        }

        // Tự động đồng bộ trạng thái công văn
        if (linkedDocId) {
            this.syncDocStatusFromTasks(linkedDocId);
        }

        state.save();
        this.closeModal('modal-task');
        this.renderAll();
    }

    // Cập nhật nhanh trạng thái công việc khi kéo thả Kanban
    updateTaskStatus(taskId, newStatus) {
        const taskIndex = state.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            const task = state.tasks[taskIndex];
            const oldStatus = task.trang_thai;
            task.trang_thai = newStatus;
            
            // Tự động đồng bộ trạng thái công văn
            if (task.cong_van_id) {
                this.syncDocStatusFromTasks(task.cong_van_id);
            }

            state.save();
            this.renderAll();

            if (newStatus === 'Đã hoàn thành' && oldStatus !== 'Đã hoàn thành') {
                this.triggerNotification(`Công việc "${task.tieu_de}" đã được đánh giá hoàn thành!`, 'blue');
            }
        }
    }

    // Tự động đồng bộ trạng thái xử lý công văn dựa trên các công việc xử lý nó
    syncDocStatusFromTasks(docId) {
        const docIndex = state.documents.findIndex(d => d.id === docId);
        if (docIndex === -1) return;

        const docTasks = state.tasks.filter(t => t.cong_van_id === docId);
        if (docTasks.length === 0) return;

        const total = docTasks.length;
        const completed = docTasks.filter(t => t.trang_thai === 'Đã hoàn thành').length;
        const doing = docTasks.filter(t => t.trang_thai === 'Đang thực hiện' || t.trang_thai === 'Chờ đánh giá').length;

        let newStatus = 'Chưa xử lý';
        if (completed === total) {
            newStatus = 'Đã xử lý';
        } else if (doing > 0 || completed > 0) {
            newStatus = 'Đang xử lý';
        }

        state.documents[docIndex].trang_thai = newStatus;
    }

    deleteTask(taskId) {
        if (confirm("Bạn có chắc chắn muốn xóa công việc này?")) {
            state.tasks = state.tasks.filter(t => t.id !== taskId);
            state.save();
            this.renderAll();
        }
    }

    // Xem chi tiết
    showDetailModal(type, id) {
        const modal = document.getElementById('modal-detail');
        const title = document.getElementById('detail-title');
        const content = document.getElementById('detail-content');
        const actions = document.getElementById('detail-actions');

        content.innerHTML = '';
        actions.innerHTML = '';

        if (type === 'doc') {
            const doc = state.documents.find(d => d.id === id);
            if (!doc) return;

            title.textContent = doc.type === 'den' ? "Chi tiết Công văn Đến" : "Chi tiết Công văn Đi";
            
            // Danh sách các công việc xử lý liên kết
            const linkedTasks = state.tasks.filter(t => t.cong_van_id === doc.id);
            let tasksListHtml = '';
            if (linkedTasks.length === 0) {
                tasksListHtml = '<p class="text-secondary" style="font-size:13px">Chưa có công việc nào được giao để xử lý công văn này.</p>';
            } else {
                tasksListHtml = `<div class="task-mini-list" style="margin-top:8px">`;
                linkedTasks.forEach(task => {
                    const isOverdue = new Date(task.deadline) < new Date() && task.trang_thai !== 'Đã hoàn thành';
                    tasksListHtml += `
                        <div class="mini-row" onclick="window.app.showDetailModal('task', '${task.id}')">
                            <div class="mini-details">
                                <span class="mini-title">${task.tieu_de}</span>
                                <span class="mini-desc">Người làm: ${this.getAssigneeName(task.nguoi_thuc_hien)}</span>
                            </div>
                            <span class="badge ${task.trang_thai === 'Đã hoàn thành' ? 'badge-done' : (isOverdue ? 'badge-overdue' : 'badge-doing')}">${task.trang_thai}</span>
                        </div>
                    `;
                });
                tasksListHtml += `</div>`;
            }

            content.innerHTML = `
                <div class="detail-grid">
                    <div class="detail-item">
                        <div class="detail-label">Số / Ký hiệu</div>
                        <div class="detail-val"><strong>${doc.so_hieu}</strong></div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Ngày ban hành</div>
                        <div class="detail-val">${this.formatDate(doc.ngay_ban_hanh)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">${doc.type === 'den' ? 'Ngày nhận' : 'Ngày gửi'}</div>
                        <div class="detail-val">${this.formatDate(doc.ngay_nhan_gui)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">${doc.type === 'den' ? 'Đơn vị ban hành' : 'Đơn vị tiếp nhận'}</div>
                        <div class="detail-val">${doc.co_quan}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Người ký</div>
                        <div class="detail-val">${doc.nguoi_ky || '--'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Trạng thái xử lý</div>
                        <div class="detail-val"><span class="badge ${doc.trang_thai === 'Đã xử lý' ? 'badge-done' : (doc.trang_thai === 'Đang xử lý' ? 'badge-doing' : 'badge-todo')}">${doc.trang_thai}</span></div>
                    </div>
                    <div class="detail-item span-full">
                        <div class="detail-label">Trích yếu nội dung</div>
                        <div class="detail-val-rich">${doc.trich_yeu.replace(/\n/g, '<br>')}</div>
                    </div>
                    <div class="detail-item span-full">
                        <div class="detail-label">File đính kèm (giả lập)</div>
                        <div class="detail-val">
                            ${doc.file_name 
                                ? `<a href="#" class="text-blue font-medium" onclick="alert('Đang tải file giả lập: ${doc.file_name}'); return false;"><i data-lucide="paperclip" style="width:14px;height:14px;display:inline-block;vertical-align:middle;margin-right:4px"></i>${doc.file_name}</a>` 
                                : '<span class="text-secondary">Không có file đính kèm</span>'}
                        </div>
                    </div>
                    <div class="detail-section-title">Công việc xử lý liên quan</div>
                    <div class="detail-item span-full">
                        ${tasksListHtml}
                    </div>
                </div>
            `;

            actions.innerHTML = `
                <button class="btn btn-secondary mr-2" onclick="window.app.closeModal('modal-detail'); window.app.openEditDocModal('${doc.id}');">Sửa công văn</button>
                <button class="btn btn-primary" onclick="window.app.closeModal('modal-detail'); window.app.quickAssignFromDoc('${doc.id}');">Giao việc xử lý</button>
            `;

        } else if (type === 'task') {
            const task = state.tasks.find(t => t.id === id);
            if (!task) return;

            title.textContent = "Chi tiết công việc / Nhiệm vụ";
            
            const assigneeName = this.getAssigneeName(task.nguoi_thuc_hien);
            const now = new Date();
            const isOverdue = new Date(task.deadline) < now && task.trang_thai !== 'Đã hoàn thành';
            
            let docInfoHtml = '<span class="text-secondary">Không có liên kết công văn</span>';
            if (task.cong_van_id) {
                const doc = state.documents.find(d => d.id === task.cong_van_id);
                if (doc) {
                    docInfoHtml = `
                        <div class="mini-row" style="margin-top:8px" onclick="window.app.showDetailModal('doc', '${doc.id}')">
                            <div class="mini-details">
                                <span class="mini-title">${doc.so_hieu} - ${doc.trich_yeu.substring(0, 50)}...</span>
                                <span class="mini-desc">${doc.co_quan}</span>
                            </div>
                            <span class="badge ${doc.type === 'den' ? 'badge-den' : 'badge-di'}">${doc.type === 'den' ? 'Nhận' : 'Gửi'}</span>
                        </div>
                    `;
                }
            }

            content.innerHTML = `
                <div class="detail-grid">
                    <div class="detail-item span-full">
                        <div class="detail-label">Tên công việc / Nhiệm vụ</div>
                        <div class="detail-val"><strong>${task.tieu_de}</strong></div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Người thực hiện</div>
                        <div class="detail-val">${assigneeName} (${task.nguoi_thuc_hien})</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Mức độ ưu tiên</div>
                        <div class="detail-val"><span class="task-priority-tag ${task.uu_tien === 'Thấp' ? 'tag-low' : (task.uu_tien === 'Cao' ? 'tag-high' : (task.uu_tien === 'Khẩn cấp' ? 'tag-urgent' : 'tag-medium'))}">${task.uu_tien}</span></div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Hạn hoàn thành</div>
                        <div class="detail-val ${isOverdue ? 'text-red font-semibold' : ''}">${this.formatDateTime(task.deadline)} ${isOverdue ? ' (ĐÃ TRỄ HẠN!)' : ''}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Trạng thái hiện tại</div>
                        <div class="detail-val"><span class="badge ${task.trang_thai === 'Đã hoàn thành' ? 'badge-done' : (task.trang_thai === 'Chờ đánh giá' ? 'badge-testing' : (task.trang_thai === 'Đang thực hiện' ? 'badge-doing' : 'badge-todo'))}">${task.trang_thai}</span></div>
                    </div>
                    <div class="detail-item span-full">
                        <div class="detail-label">Nội dung chi tiết / Hướng dẫn</div>
                        <div class="detail-val-rich">${task.mo_ta ? task.mo_ta.replace(/\n/g, '<br>') : '<span class="text-secondary">Không có mô tả chi tiết</span>'}</div>
                    </div>
                    <div class="detail-section-title">Công văn liên quan</div>
                    <div class="detail-item span-full">
                        ${docInfoHtml}
                    </div>
                </div>
            `;

            // Xử lý các Action đổi trạng thái nhanh
            let actionButtons = '';
            if (task.trang_thai === 'Chưa thực hiện') {
                actionButtons += `<button class="btn btn-secondary mr-2" onclick="window.app.updateTaskStatus('${task.id}', 'Đang thực hiện'); window.app.closeModal('modal-detail');">Bắt đầu thực hiện</button>`;
            } else if (task.trang_thai === 'Đang thực hiện') {
                actionButtons += `<button class="btn btn-secondary mr-2" onclick="window.app.updateTaskStatus('${task.id}', 'Chờ đánh giá'); window.app.closeModal('modal-detail');">Báo cáo hoàn thành</button>`;
            } else if (task.trang_thai === 'Chờ đánh giá') {
                actionButtons += `<button class="btn btn-success mr-2" onclick="window.app.updateTaskStatus('${task.id}', 'Đã hoàn thành'); window.app.closeModal('modal-detail');"><i data-lucide="check" style="width:14px;height:14px;display:inline-block"></i> Phê duyệt hoàn thành</button>`;
                actionButtons += `<button class="btn btn-danger-outline mr-2" onclick="window.app.updateTaskStatus('${task.id}', 'Đang thực hiện'); window.app.closeModal('modal-detail');">Yêu cầu chỉnh sửa</button>`;
            }

            actions.innerHTML = `
                ${actionButtons}
                <button class="btn btn-primary" onclick="window.app.closeModal('modal-detail'); window.app.openEditTaskModal('${task.id}');">Chỉnh sửa</button>
            `;
        }

        modal.classList.add('show');
        lucide.createIcons();
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('show');
    }

    // Tìm kiếm toàn cục từ Header
    handleGlobalSearch(query) {
        query = query.toLowerCase().trim();
        if (!query) {
            this.renderAll();
            return;
        }

        // Tự động chuyển sang view phù hợp
        if (this.currentView === 'documents') {
            document.getElementById('filter-doc-search').value = query;
            this.renderDocumentsTable();
        } else if (this.currentView === 'tasks') {
            document.getElementById('filter-task-search').value = query;
            this.renderTasks();
        } else {
            // Ở Dashboard, lọc đồng thời
            // (Thực tế chỉ cần hiển thị kết quả lọc trên Dashboard)
            this.renderDashboard();
            // Lọc cục bộ các dòng
            const dashboardTasks = document.querySelectorAll('#dashboard-urgent-tasks .mini-row');
            dashboardTasks.forEach(row => {
                const title = row.querySelector('.mini-title').textContent.toLowerCase();
                if (title.includes(query)) row.classList.remove('hidden');
                else row.classList.add('hidden');
            });
            const dashboardDocs = document.querySelectorAll('#dashboard-recent-docs .mini-row');
            dashboardDocs.forEach(row => {
                const title = row.querySelector('.mini-title').textContent.toLowerCase();
                if (title.includes(query)) row.classList.remove('hidden');
                else row.classList.add('hidden');
            });
        }
    }

    // ==========================================================================
    // HỆ THỐNG NHẮC VIỆC & THÔNG BÁO (ALERTS)
    // ==========================================================================
    checkDeadlines() {
        const now = new Date();
        state.notifications = [];

        state.tasks.forEach(task => {
            if (task.trang_thai === 'Đã hoàn thành') return;

            const deadlineDate = new Date(task.deadline);
            const timeDiff = deadlineDate - now; // Miliseconds
            const hoursLeft = timeDiff / (1000 * 60 * 60);

            if (timeDiff < 0) {
                // Trễ hạn
                const daysOver = Math.floor(Math.abs(hoursLeft) / 24);
                const hoursOver = Math.floor(Math.abs(hoursLeft) % 24);
                const desc = daysOver > 0 ? `${daysOver} ngày ${hoursOver} giờ` : `${hoursOver} giờ`;
                
                state.notifications.push({
                    taskId: task.id,
                    type: 'danger', // Đỏ
                    title: `TRỄ HẠN: ${task.tieu_de}`,
                    message: `Công việc giao cho ${this.getAssigneeName(task.nguoi_thuc_hien)} đã quá hạn ${desc}.`,
                    time: deadlineDate
                });
            } else if (hoursLeft <= 24) {
                // Hạn chót < 24 giờ (Khẩn cấp)
                state.notifications.push({
                    taskId: task.id,
                    type: 'warning', // Vàng
                    title: `SẮP ĐẾN HẠN (GẤP): ${task.tieu_de}`,
                    message: `Công việc cần hoàn thành trong vòng ${Math.floor(hoursLeft)} giờ tới.`,
                    time: deadlineDate
                });
            } else if (task.uu_tien === 'Khẩn cấp' && hoursLeft <= 72) {
                // Việc khẩn cấp hạn dưới 3 ngày
                state.notifications.push({
                    taskId: task.id,
                    type: 'info', // Xanh
                    title: `NHẮC VIỆC KHẨN: ${task.tieu_de}`,
                    message: `Công việc ưu tiên khẩn cấp có hạn hoàn thành vào ngày ${this.formatDateTime(task.deadline)}.`,
                    time: deadlineDate
                });
            }
        });

        // Cập nhật Badge
        const badge = document.getElementById('noti-badge');
        if (state.notifications.length > 0) {
            badge.textContent = state.notifications.length;
            badge.classList.remove('hidden');
            // Nhấp nháy chuông
            document.getElementById('notification-btn').classList.add('pulse');
        } else {
            badge.classList.add('hidden');
            document.getElementById('notification-btn').classList.remove('pulse');
        }

        // Render notifications dropdown list
        const notiContainer = document.getElementById('noti-items-container');
        if (state.notifications.length === 0) {
            notiContainer.innerHTML = '<p class="empty-noti">Không có nhắc nhở nào mới</p>';
        } else {
            notiContainer.innerHTML = '';
            
            // Sắp xếp mức độ ưu tiên: danger trước, rồi warning, info
            const sortedNotis = [...state.notifications].sort((a, b) => {
                const priority = { 'danger': 1, 'warning': 2, 'info': 3 };
                return priority[a.type] - priority[b.type];
            });

            sortedNotis.forEach(noti => {
                const item = document.createElement('div');
                item.className = 'noti-item unread';
                item.addEventListener('click', () => {
                    this.showDetailModal('task', noti.taskId);
                    document.getElementById('noti-dropdown-list').classList.remove('show');
                });

                let iconColor = 'blue';
                let iconName = 'info';
                if (noti.type === 'danger') { iconColor = 'red'; iconName = 'alert-triangle'; }
                else if (noti.type === 'warning') { iconColor = 'orange'; iconName = 'clock'; }

                item.innerHTML = `
                    <div class="noti-icon ${iconColor}">
                        <i data-lucide="${iconName}" style="width:16px;height:16px"></i>
                    </div>
                    <div class="noti-details">
                        <div class="noti-text"><strong>${noti.title}</strong><br>${noti.message}</div>
                        <div class="noti-time"><i data-lucide="calendar" style="width:10px;height:10px"></i> Hạn: ${this.formatDateTime(noti.time)}</div>
                    </div>
                `;
                notiContainer.appendChild(item);
            });
            lucide.createIcons();
        }
    }

    // Hiển thị thông báo đẩy trình duyệt (Browser Push Notification)
    triggerNotification(title, iconColor = 'blue') {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification("HLDHS Admin", {
                body: title,
                icon: "favicon.ico"
            });
        }
    }

    clearNotifications() {
        state.notifications = [];
        const badge = document.getElementById('noti-badge');
        badge.classList.add('hidden');
        document.getElementById('noti-items-container').innerHTML = '<p class="empty-noti">Không có nhắc nhở nào mới</p>';
    }

    // ==========================================================================
    // BÁO CÁO & THỐNG KÊ (QUÝ, THÁNG, NĂM)
    // ==========================================================================
    generateReports() {
        const year = parseInt(document.getElementById('report-year').value);
        const period = document.getElementById('report-period').value;

        let filteredTasks = state.tasks;
        let filteredDocs = state.documents;

        // Lọc theo năm
        filteredTasks = filteredTasks.filter(t => new Date(t.deadline).getFullYear() === year);
        filteredDocs = filteredDocs.filter(d => new Date(d.ngay_nhan_gui).getFullYear() === year);

        // Lọc theo Quý / Tháng
        if (period !== 'year') {
            let months = []; // Các tháng cần lọc (0-indexed)
            if (period === 'q1') months = [0, 1, 2];
            else if (period === 'q2') months = [3, 4, 5];
            else if (period === 'q3') months = [6, 7, 8];
            else if (period === 'q4') months = [9, 10, 11];
            else if (period.startsWith('m')) {
                const m = parseInt(period.substring(1)) - 1;
                months = [m];
            }

            filteredTasks = filteredTasks.filter(t => months.includes(new Date(t.deadline).getMonth()));
            filteredDocs = filteredDocs.filter(d => months.includes(new Date(d.ngay_nhan_gui).getMonth()));
        }

        // Cập nhật số liệu Cards
        const totalTasks = filteredTasks.length;
        const completedTasks = filteredTasks.filter(t => t.trang_thai === 'Đã hoàn thành').length;
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        
        const now = new Date();
        const overdueTasks = filteredTasks.filter(t => t.trang_thai !== 'Đã hoàn thành' && new Date(t.deadline) < now).length;
        const processedDocs = filteredDocs.filter(d => d.trang_thai === 'Đã xử lý').length;

        document.getElementById('report-total-tasks').textContent = totalTasks;
        document.getElementById('report-completion-rate').textContent = `${completionRate}%`;
        document.getElementById('report-overdue-tasks').textContent = overdueTasks;
        document.getElementById('report-processed-docs').textContent = processedDocs;

        // Vẽ biểu đồ
        this.renderStatusChart(filteredTasks);
        this.renderWorkloadChart(filteredTasks);
    }

    // Biểu đồ hình tròn: Trạng thái công việc
    renderStatusChart(tasksList) {
        const counts = { 'Chưa thực hiện': 0, 'Đang thực hiện': 0, 'Chờ đánh giá': 0, 'Đã hoàn thành': 0 };
        tasksList.forEach(t => counts[t.trang_thai]++);

        const ctx = document.getElementById('chart-task-status').getContext('2d');
        
        if (this.charts.statusChart) {
            this.charts.statusChart.destroy();
        }

        this.charts.statusChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(counts),
                datasets: [{
                    data: Object.values(counts),
                    backgroundColor: [
                        CHART_COLORS.todo,
                        CHART_COLORS.doing,
                        CHART_COLORS.testing,
                        CHART_COLORS.done
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: state.theme === 'dark' ? '#cbd5e1' : '#1e293b',
                            font: { family: 'Inter' }
                        }
                    }
                }
            }
        });
    }

    // Biểu đồ cột ngang: Khối lượng công việc theo VTVL
    renderWorkloadChart(tasksList) {
        // Gom nhóm theo VTVL
        const workload = {};
        VTVL_LIST.forEach(v => {
            workload[v.id] = { name: v.name, done: 0, active: 0 };
        });

        tasksList.forEach(t => {
            const vtvlId = t.nguoi_thuc_hien;
            if (workload[vtvlId]) {
                if (t.trang_thai === 'Đã hoàn thành') {
                    workload[vtvlId].done++;
                } else {
                    workload[vtvlId].active++;
                }
            }
        });

        // Chỉ hiển thị các VTVL có công việc hoặc tất cả? Ta lấy top những người có việc
        const labels = [];
        const activeData = [];
        const doneData = [];

        VTVL_LIST.forEach(v => {
            labels.push(v.name);
            activeData.push(workload[v.id].active);
            doneData.push(workload[v.id].done);
        });

        const ctx = document.getElementById('chart-assignee-workload').getContext('2d');

        if (this.charts.workloadChart) {
            this.charts.workloadChart.destroy();
        }

        this.charts.workloadChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Chưa hoàn thành',
                        data: activeData,
                        backgroundColor: CHART_COLORS.doing
                    },
                    {
                        label: 'Đã hoàn thành',
                        data: doneData,
                        backgroundColor: CHART_COLORS.done
                    }
                ]
            },
            options: {
                indexAxis: 'y', // Cột ngang
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        stacked: true,
                        grid: { color: state.theme === 'dark' ? '#334155' : '#e2e8f0' },
                        ticks: {
                            color: state.theme === 'dark' ? '#cbd5e1' : '#1e293b',
                            stepSize: 1
                        }
                    },
                    y: {
                        stacked: true,
                        grid: { display: false },
                        ticks: {
                            color: state.theme === 'dark' ? '#cbd5e1' : '#1e293b',
                            font: { size: 10 }
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: state.theme === 'dark' ? '#cbd5e1' : '#1e293b',
                            font: { family: 'Inter' }
                        }
                    }
                }
            }
        });
    }

    // Xuất báo cáo hiệu suất ra file CSV
    exportReportCSV() {
        const year = document.getElementById('report-year').value;
        const period = document.getElementById('report-period').value;
        
        let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // Thêm BOM để hiển thị tiếng Việt UTF-8
        csvContent += `BÁO CÁO HIỆU SUẤT CÔNG VIỆC - TRUNG TÂM HLDHS (Kỳ báo cáo: ${period.toUpperCase()}/${year})\n\n`;
        
        // Bảng 1: Thống kê trạng thái
        csvContent += "THÔNG SỐ TỔNG QUAN\n";
        csvContent += `Tổng số công việc,${document.getElementById('report-total-tasks').textContent}\n`;
        csvContent += `Tỷ lệ hoàn thành,${document.getElementById('report-completion-rate').textContent}\n`;
        csvContent += `Số việc trễ hạn,${document.getElementById('report-overdue-tasks').textContent}\n`;
        csvContent += `Công văn đã xử lý xong,${document.getElementById('report-processed-docs').textContent}\n\n`;

        // Bảng 2: Chi tiết theo Vị trí việc làm
        csvContent += "CHI TIẾT KHỐI LƯỢNG CÔNG VIỆC THEO VỊ TRÍ VIỆC LÀM\n";
        csvContent += "STT,Vị trí việc làm,Đang thực hiện,Đã hoàn thành,Tổng số việc\n";
        
        // Gom dữ liệu
        let index = 1;
        VTVL_LIST.forEach(v => {
            const vTasks = state.tasks.filter(t => {
                const taskYear = new Date(t.deadline).getFullYear();
                if (taskYear !== parseInt(year)) return false;
                
                // Lọc theo Quý/Tháng
                if (period !== 'year') {
                    let months = [];
                    if (period === 'q1') months = [0, 1, 2];
                    else if (period === 'q2') months = [3, 4, 5];
                    else if (period === 'q3') months = [6, 7, 8];
                    else if (period === 'q4') months = [9, 10, 11];
                    else if (period.startsWith('m')) months = [parseInt(period.substring(1)) - 1];
                    
                    if (!months.includes(new Date(t.deadline).getMonth())) return false;
                }
                return t.nguoi_thuc_hien === v.id;
            });

            const done = vTasks.filter(t => t.trang_thai === 'Đã hoàn thành').length;
            const active = vTasks.length - done;
            csvContent += `${index},${v.name},${active},${done},${vTasks.length}\n`;
            index++;
        });

        // Tạo link download
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Bao_cao_HLDHS_${period}_${year}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // ==========================================================================
    // SAO LƯU & TIỆN ÍCH
    // ==========================================================================
    exportToJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
            documents: state.documents,
            tasks: state.tasks
        }, null, 2));
        
        const dlAnchorElem = document.createElement('a');
        dlAnchorElem.setAttribute("href", dataStr);
        dlAnchorElem.setAttribute("download", `Backup_Data_HLDHS_${new Date().toISOString().slice(0,10)}.json`);
        dlAnchorElem.click();
    }

    importFromJSON(e) {
        const fileReader = new FileReader();
        fileReader.onload = (event) => {
            try {
                const parsedData = JSON.parse(event.target.result);
                if (parsedData.documents && parsedData.tasks) {
                    state.documents = parsedData.documents;
                    state.tasks = parsedData.tasks;
                    state.save();
                    alert("Khôi phục dữ liệu thành công!");
                    this.renderAll();
                } else {
                    alert("Cấu trúc file sao lưu không hợp lệ.");
                }
            } catch (err) {
                alert("Lỗi đọc file: " + err.message);
            }
        };
        if (e.target.files[0]) {
            fileReader.readAsText(e.target.files[0]);
        }
    }

    clearAllData() {
        if (confirm("CẢNH BÁO: Hành động này sẽ xóa toàn bộ dữ liệu công văn và công việc trên trình duyệt của bạn! Bạn có chắc chắn muốn thực hiện?")) {
            state.clear();
            alert("Đã xóa sạch dữ liệu hệ thống.");
            this.renderAll();
        }
    }

    // Nạp dữ liệu mẫu dựa trên VTVL của Trung tâm HLDHS và RULE
    loadDemoData() {
        // Tạo công văn mẫu
        const demoDocs = [
            {
                id: "doc_demo_1",
                type: "den",
                so_hieu: "1897/HD-TCNS",
                ngay_ban_hanh: "2026-06-15",
                ngay_nhan_gui: "2026-06-16",
                co_quan: "Phòng Tổ chức - Nhân sự",
                trich_yeu: "Hướng dẫn số 1 về việc thực hiện xây dựng danh mục vị trí việc làm và bản mô tả công việc giai đoạn 2026-2030",
                nguoi_ky: "Trưởng phòng Nguyễn Văn A",
                trang_thai: "Đang xử lý",
                file_name: "1897_Huong_dan_VTVL_2026_2030.pdf"
            },
            {
                id: "doc_demo_2",
                type: "den",
                so_hieu: "700/KH-BGH",
                ngay_ban_hanh: "2026-06-20",
                ngay_nhan_gui: "2026-06-20",
                co_quan: "Ban Giám hiệu Trường",
                trich_yeu: "Kế hoạch xây dựng Đề án Vị trí việc làm giai đoạn 2026-2030 (V3) - Đã ký duyệt",
                nguoi_ky: "Hiệu trưởng Trần Đức B",
                trang_thai: "Đang xử lý",
                file_name: "700_KH_xay_dung_DA_VTVL_gd_2026_2030.pdf"
            },
            {
                id: "doc_demo_3",
                type: "di",
                so_hieu: "120/TTr-HLDHS",
                ngay_ban_hanh: "2026-06-28",
                ngay_nhan_gui: "2026-06-28",
                co_quan: "Ban Giám hiệu Trường",
                trich_yeu: "Tờ trình phê duyệt Đề án Vị trí việc làm và danh mục công việc của Trung tâm Học liệu và Dạy học số",
                nguoi_ky: "Giám đốc Lê Văn C",
                trang_thai: "Đã xử lý",
                file_name: "To_Trinh_Phe_Duyet_VTVL_HLDHS.pdf"
            },
            {
                id: "doc_demo_4",
                type: "den",
                so_hieu: "55/TB-BGH",
                ngay_ban_hanh: "2026-07-01",
                ngay_nhan_gui: "2026-07-02",
                co_quan: "Ban Giám hiệu Trường",
                trich_yeu: "Thông báo điều chỉnh kế hoạch trình chuyển văn bản điện tử có sử dụng ký số trong toàn trường",
                nguoi_ky: "Phó Hiệu trưởng Phạm Văn D",
                trang_thai: "Chưa xử lý",
                file_name: "TB_dieu_chinh_VB_dien_tu_co_ky_so.pdf"
            },
            {
                id: "doc_demo_5",
                type: "den",
                so_hieu: "88/KH-ĐTTX",
                ngay_ban_hanh: "2026-06-10",
                ngay_nhan_gui: "2026-06-11",
                co_quan: "Phòng Quản lý Đào tạo",
                trich_yeu: "Kế hoạch tổ chức thi đánh giá năng lực ngoại ngữ đầu ra cho sinh viên hệ Đào tạo từ xa đợt 2 năm 2026",
                nguoi_ky: "Trưởng phòng Hoàng Văn E",
                trang_thai: "Đang xử lý",
                file_name: "KH_thi_ngoai_ngu_dau_ra_DTTX.pdf"
            }
        ];

        // Tạo công việc mẫu
        const today = new Date();
        
        // 1 ngày sau
        const d1 = new Date(); d1.setDate(today.getDate() + 1); d1.setHours(17,0,0,0);
        // 5 ngày sau
        const d5 = new Date(); d5.setDate(today.getDate() + 5); d5.setHours(17,0,0,0);
        // Đã qua 2 ngày (Trễ hạn)
        const d_overdue = new Date(); d_overdue.setDate(today.getDate() - 2); d_overdue.setHours(17,0,0,0);

        const formatIsoLocal = (date) => {
            const tzoffset = date.getTimezoneOffset() * 60000;
            return new Date(date - tzoffset).toISOString().slice(0, 16);
        };

        const demoTasks = [
            {
                id: "task_demo_1",
                tieu_de: "Dự thảo Bản mô tả công việc của Chuyên viên Tổng hợp Trung tâm",
                mo_ta: "Căn cứ Hướng dẫn 1897 và Kế hoạch 700. Tiến hành soạn thảo Mẫu 2 cho vị trí Chuyên viên tổng hợp của Trung tâm Học liệu và Dạy học số.",
                nguoi_thuc_hien: "CV_TH",
                uu_tien: "Cao",
                deadline: formatIsoLocal(d1),
                trang_thai: "Đang thực hiện",
                cong_van_id: "doc_demo_1"
            },
            {
                id: "task_demo_2",
                tieu_de: "Tổng hợp Mẫu 1 - Danh mục vị trí việc làm toàn Trung tâm HLDHS",
                mo_ta: "Tổng hợp danh mục VTVL của tất cả các tổ và chuyên viên trong trung tâm để Giám đốc duyệt gửi tờ trình lên BGH.",
                nguoi_thuc_hien: "CV_TH",
                uu_tien: "Khẩn cấp",
                deadline: formatIsoLocal(d_overdue), // Gây ra cảnh báo trễ hạn
                trang_thai: "Chờ đánh giá",
                cong_van_id: "doc_demo_2"
            },
            {
                id: "task_demo_3",
                tieu_de: "Quản trị hạ tầng và kiểm tra hệ thống LMS phục vụ thi ĐTTX",
                mo_ta: "Kiểm tra hạ tầng phần cứng, phần mềm, băng thông hệ thống E-learning để bảo đảm an toàn thông tin và bảo mật dữ liệu thi ngoại ngữ.",
                nguoi_thuc_hien: "CV_HTS",
                uu_tien: "Khẩn cấp",
                deadline: formatIsoLocal(d1),
                trang_thai: "Đang thực hiện",
                cong_van_id: "doc_demo_5"
            },
            {
                id: "task_demo_4",
                tieu_de: "Phối hợp xây dựng, số hóa học liệu đa phương tiện kỳ II",
                mo_ta: "Làm việc với các giảng viên để tiếp nhận bài giảng, tiến hành quay dựng phim bài giảng trực tuyến chất lượng cao.",
                nguoi_thuc_hien: "CV_QDP",
                uu_tien: "Trung bình",
                deadline: formatIsoLocal(d5),
                trang_thai: "Chưa thực hiện",
                cong_van_id: ""
            },
            {
                id: "task_demo_5",
                tieu_de: "Xây dựng kế hoạch bồi dưỡng năng lực số cho giảng viên",
                mo_ta: "Soạn thảo kế hoạch tập huấn thiết kế học liệu số và phương pháp dạy - học, đánh giá trên môi trường số cho cán bộ, giảng viên trường.",
                nguoi_thuc_hien: "CV_DHS",
                uu_tien: "Trung bình",
                deadline: formatIsoLocal(d5),
                trang_thai: "Chưa thực hiện",
                cong_van_id: ""
            },
            {
                id: "task_demo_6",
                tieu_de: "Kiểm duyệt, thu nhận các tài liệu luận văn thạc sĩ đợt 1",
                mo_ta: "Tiếp nhận bản số và bản cứng các luận văn thạc sĩ của học viên đã bảo vệ xong trong tháng 6/2026 để lưu trữ vào thư viện số.",
                nguoi_thuc_hien: "TVV_PV",
                uu_tien: "Thấp",
                deadline: formatIsoLocal(d5),
                trang_thai: "Đã hoàn thành",
                cong_van_id: ""
            },
            {
                id: "task_demo_7",
                tieu_de: "Rà soát quy trình tuyển sinh đào tạo từ xa đợt 2",
                mo_ta: "Rà soát hồ sơ tuyển sinh, danh sách thí sinh đăng ký, chuẩn bị các mẫu quyết định tuyển sinh hệ từ xa gửi BGH phê duyệt.",
                nguoi_thuc_hien: "CV_TS",
                uu_tien: "Cao",
                deadline: formatIsoLocal(d1),
                trang_thai: "Đang thực hiện",
                cong_van_id: ""
            },
            {
                id: "task_demo_8",
                tieu_de: "Biên mục nghiệp vụ kho học liệu mở mới nhập",
                mo_ta: "Số hóa, biên mục nghiệp vụ theo chuẩn DDC cho 200 đầu giáo trình và tài liệu học thuật vừa được trao tặng từ các đối tác liên kết.",
                nguoi_thuc_hien: "TVV_NV",
                uu_tien: "Trung bình",
                deadline: formatIsoLocal(d_overdue), // Gây ra cảnh báo trễ hạn
                trang_thai: "Chưa thực hiện",
                cong_van_id: ""
            }
        ];

        state.documents = demoDocs;
        state.tasks = demoTasks;
        state.save();

        alert("Đã nạp 5 Công văn và 8 Công việc mẫu của Trung tâm HLDHS thành công!");
        this.renderAll();
    }

    // ==========================================================================
    // CÁC TIỆN ÍCH ĐỊNH DẠNG THỜI GIAN
    // ==========================================================================
    formatDate(dateStr) {
        if (!dateStr) return '--';
        const d = new Date(dateStr);
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    formatDateTime(dateTimeStr) {
        if (!dateTimeStr) return '--';
        const d = new Date(dateTimeStr);
        return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ngày ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    formatTimeDiff(targetDateStr) {
        const target = new Date(targetDateStr);
        const now = new Date();
        const diffMs = target - now;
        const diffMins = Math.round(diffMs / (1000 * 60));
        
        if (Math.abs(diffMins) < 60) {
            return `${Math.abs(diffMins)} phút`;
        }
        
        const diffHours = Math.round(diffMs / (1000 * 60 * 60));
        if (Math.abs(diffHours) < 24) {
            return `${Math.abs(diffHours)} giờ`;
        }
        
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        return `${Math.abs(diffDays)} ngày`;
    }

    getAssigneeName(assigneeId) {
        const staff = VTVL_LIST.find(v => v.id === assigneeId);
        return staff ? staff.name : assigneeId;
    }
}

// 4. KHỞI CHẠY ỨNG DỤNG KHI DOM READY
document.addEventListener('DOMContentLoaded', () => {
    window.app = new HLDHSApp();
});
