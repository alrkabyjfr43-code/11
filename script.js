/**
 * إنجاز Pro v3.0 - مدير المهام الفائق
 * خرافي على الهاتف والويب! 🚀📱
 */

// ======== DEVICE DETECTION ========
const DeviceInfo = {
  isMobile: /iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
  isIOS: /iPad|iPhone|iPod/.test(navigator.userAgent),
  isAndroid: /Android/.test(navigator.userAgent),

  getDeviceType() {
    if (window.innerWidth < 480) return 'small-mobile';
    if (window.innerWidth < 768) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  }
};

// ======== PWA SETUP ========
const PWA = {
  init() {
    // Install prompt
    if (DeviceInfo.isMobile && 'serviceWorker' in navigator) {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
      });
    }

    // Status bar color
    if (DeviceInfo.isIOS) {
      document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute('content', 'black-translucent');
    }
  }
};

// ======== STORAGE SYSTEM ========
const Store = {
  key: 'injaz_pro_tasks',

  get() {
    try {
      const data = localStorage.getItem(this.key);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('خطأ في قراءة البيانات:', e);
      return [];
    }
  },

  set(tasks) {
    try {
      localStorage.setItem(this.key, JSON.stringify(tasks));
    } catch (e) {
      console.error('خطأ في حفظ البيانات:', e);
    }
  },

  add(task) {
    const tasks = this.get();
    const newTask = {
      id: 't' + Date.now(),
      status: 'todo',
      createdAt: new Date().toISOString(),
      ...task
    };
    tasks.unshift(newTask);
    this.set(tasks);
    return newTask;
  },

  update(id, updates) {
    const tasks = this.get();
    const idx = tasks.findIndex(t => t.id === id);
    if (idx !== -1) {
      tasks[idx] = { ...tasks[idx], ...updates };
      this.set(tasks);
    }
    return tasks;
  },

  delete(id) {
    const tasks = this.get().filter(t => t.id !== id);
    this.set(tasks);
    return tasks;
  }
};

// ======== TOAST NOTIFICATIONS ========
const Toast = {
  show(message, type = 'success', duration = 3000) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);

    if (DeviceInfo.isMobile && navigator.vibrate) {
      navigator.vibrate(type === 'error' ? [50, 30, 50] : 30);
    }

    setTimeout(() => {
      toast.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }
};

// ======== THEME SYSTEM ========
const ThemeManager = {
  init() {
    const btn = document.getElementById('theme-btn');
    const isDark = localStorage.getItem('theme') !== 'light';

    if (!isDark) {
      document.body.classList.add('light-mode');
      btn.textContent = '☀️';
    }

    btn.addEventListener('click', () => this.toggle());
  },

  toggle() {
    const body = document.body;
    const btn = document.getElementById('theme-btn');
    body.classList.toggle('light-mode');

    const isLight = body.classList.contains('light-mode');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    btn.textContent = isLight ? '☀️' : '🌙';
    Toast.show(isLight ? '🌅 الوضع الفاتح' : '🌙 الوضع المظلم', 'success', 1500);
  }
};

// ======== SWIPE GESTURES ========
const Gestures = {
  startX: 0,
  startY: 0,

  init() {
    const content = document.getElementById('content');

    content.addEventListener('touchstart', (e) => {
      this.startX = e.touches[0].clientX;
      this.startY = e.touches[0].clientY;
    }, { passive: true });

    content.addEventListener('touchend', (e) => {
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const diffX = this.startX - endX;
      const diffY = this.startY - endY;

      if (Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 50) {
          this.swipeColumn(1);
        } else if (diffX < -50) {
          this.swipeColumn(-1);
        }
      }
    }, { passive: true });
  },

  swipeColumn(direction) {
    const wrapper = document.querySelector('.kanban-wrapper');
    if (wrapper) {
      const scrollAmount = wrapper.clientWidth * 0.8;
      wrapper.scrollBy({
        left: scrollAmount * direction,
        behavior: 'smooth'
      });
    }
  }
};

// ======== APP CORE ========
const App = {
  view: 'kanban',
  editingId: null,
  filter: 'all',
  searchTerm: '',
  sortBy: 'recent',

  init() {
    this.setupAllEvents();
    this.updateStats();
    this.render();
    ThemeManager.init();
    this.setupKeyboardShortcuts();

    if (DeviceInfo.isMobile) {
      Gestures.init();
      PWA.init();
    }
  },

  setupAllEvents() {
    const self = this;

    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', function () {
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        this.classList.add('active');
        self.view = this.dataset.view;
        self.render();
        document.getElementById('content').scrollTop = 0;
      });
    });

    // Modal Events
    const modal = document.getElementById('modal');
    const form = document.getElementById('form');
    const openBtn = document.getElementById('add-btn');
    const closeBtn = document.getElementById('modal-close');

    if (openBtn) openBtn.addEventListener('click', () => self.openModal());
    if (closeBtn) closeBtn.addEventListener('click', () => self.closeModal());
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal.querySelector('.modal-backdrop')) {
          self.closeModal();
        }
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => self.handleFormSubmit(e));
    }

    // Search
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        self.searchTerm = e.target.value.toLowerCase();
        self.render();
      });
    }

    // Filter & Sort buttons
    const filterBtn = document.getElementById('filter-btn');
    const sortBtn = document.getElementById('sort-btn');

    if (filterBtn) {
      filterBtn.addEventListener('click', () => self.showFilterMenu());
    }

    if (sortBtn) {
      sortBtn.addEventListener('click', () => self.showSortMenu());
    }

    // Delegate card events
    document.addEventListener('click', (e) => self.handleCardEvents(e));

    // Dropdown Items
    document.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const parentId = item.parentElement.id;
        const val = item.dataset.value;

        if (parentId === 'filter-menu') {
          self.filter = val;
          Toast.show(`تصفية: ${item.textContent}`, 'success');
        } else if (parentId === 'sort-menu') {
          self.sortBy = val;
          Toast.show(`ترتيب: ${item.textContent}`, 'success');
        }

        self.render();
        item.parentElement.classList.add('hidden');
      });
    });

    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.dropdown-wrapper')) {
        document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.add('hidden'));
      }
    });
  },

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.showCommandPalette();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        this.openModal();
      }
      if (e.key === 'Escape') {
        this.closeModal();
        const palette = document.getElementById('command-palette');
        if (!palette.classList.contains('hidden')) {
          palette.classList.add('hidden');
        }
      }
    });
  },

  handleFormSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('inp-title').value.trim();

    if (!title) {
      Toast.show('❌ أدخل عنوان المهمة', 'error');
      return;
    }

    const task = {
      title,
      category: document.getElementById('inp-cat').value,
      priority: document.getElementById('inp-pri').value,
      dueDate: document.getElementById('inp-date').value,
      description: document.getElementById('inp-desc').value || ''
    };

    if (this.editingId) {
      Store.update(this.editingId, task);
      Toast.show('✏️ تم التحديث', 'success');
    } else {
      Store.add(task);
      Toast.show('✨ مهمة جديدة!', 'success');
    }

    this.closeModal();
    this.render();
    this.updateStats();
  },

  openModal() {
    this.editingId = null;
    document.getElementById('form').reset();
    document.getElementById('modal').classList.remove('hidden');
    setTimeout(() => {
      document.getElementById('inp-title').focus();
    }, 100);
  },

  closeModal() {
    document.getElementById('modal').classList.add('hidden');
  },

  handleCardEvents(e) {
    // Check button
    const checkBtn = e.target.closest('.card-check');
    if (checkBtn) {
      const id = checkBtn.dataset.id;
      const tasks = Store.get();
      const task = tasks.find(t => t.id === id);
      if (task) {
        const newStatus = task.status === 'done' ? 'todo' : 'done';
        Store.update(id, { status: newStatus });
        this.render();
        this.updateStats();
        Toast.show(newStatus === 'done' ? '✅ مكتملة!' : '⏳ جارية', 'success', 1500);
      }
      return;
    }

    // Edit button
    const editBtn = e.target.closest('.btn-edit');
    if (editBtn) {
      const id = editBtn.dataset.id;
      const tasks = Store.get();
      const task = tasks.find(t => t.id === id);
      if (task) {
        this.editingId = id;
        document.getElementById('inp-title').value = task.title;
        document.getElementById('inp-cat').value = task.category;
        document.getElementById('inp-pri').value = task.priority;
        document.getElementById('inp-date').value = task.dueDate || '';
        document.getElementById('inp-desc').value = task.description || '';
        document.getElementById('modal').classList.remove('hidden');
        setTimeout(() => {
          document.getElementById('inp-title').focus();
        }, 100);
      }
      return;
    }

    // Delete button
    const delBtn = e.target.closest('.btn-del');
    if (delBtn) {
      const id = delBtn.dataset.id;
      if (confirm('حذف المهمة؟')) {
        Store.delete(id);
        this.render();
        this.updateStats();
        Toast.show('🗑️ تم الحذف', 'success', 1500);
      }
      return;
    }
  },

  getFilteredTasks() {
    let tasks = Store.get();

    // Filter by search
    if (this.searchTerm) {
      tasks = tasks.filter(t =>
        t.title.toLowerCase().includes(this.searchTerm) ||
        t.description.toLowerCase().includes(this.searchTerm)
      );
    }

    // Filter by status
    if (this.filter !== 'all') {
      tasks = tasks.filter(t => t.status === this.filter);
    }

    // Sort
    if (this.sortBy === 'priority') {
      const priorityMap = { critical: 0, high: 1, medium: 2, low: 3 };
      tasks.sort((a, b) => priorityMap[a.priority] - priorityMap[b.priority]);
    } else if (this.sortBy === 'date') {
      tasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    }

    return tasks;
  },

  updateStats() {
    const tasks = Store.get();
    const today = new Date().toISOString().split('T')[0];
    const todayCount = tasks.filter(t => t.dueDate === today && t.status !== 'done').length;

    const overdue = tasks.filter(t => {
      const dueDate = t.dueDate;
      return dueDate && dueDate < today && t.status !== 'done';
    }).length;

    document.getElementById('today-count').textContent = todayCount;
    document.getElementById('overdue-count').textContent = overdue;
  },

  render() {
    const content = document.getElementById('content');

    if (this.view === 'dashboard') {
      this.renderDashboard(content);
    } else if (this.view === 'kanban') {
      this.renderKanban(content);
    } else if (this.view === 'analytics') {
      this.renderAnalytics(content);
    } else if (this.view === 'focus') {
      this.renderFocusMode(content);
    }

    document.getElementById('view-title').textContent = {
      dashboard: 'لوحة التحكم',
      kanban: 'المهام',
      analytics: 'الإحصائيات',
      focus: 'التركيز'
    }[this.view];

    document.getElementById('view-subtitle').textContent = {
      dashboard: 'ملخص يومك',
      kanban: 'نظم مهامك',
      analytics: 'تحليل إنتاجيتك',
      focus: 'التركيز على المهم'
    }[this.view];
  },

  renderDashboard(el) {
    const tasks = Store.get();
    const completed = tasks.filter(t => t.status === 'done');
    const inProgress = tasks.filter(t => t.status === 'progress');
    const highPriority = tasks.filter(t => (t.priority === 'high' || t.priority === 'critical') && t.status !== 'done');

    const completionRate = tasks.length ? Math.round((completed.length / tasks.length) * 100) : 0;

    el.innerHTML = `
      <div class="bento-grid">
        <div class="bento-card"><h3>📊 المجموع</h3><p>${tasks.length}</p></div>
        <div class="bento-card"><h3>✅ مكتملة</h3><p>${completed.length}</p></div>
        <div class="bento-card"><h3>⏳ جارية</h3><p>${inProgress.length}</p></div>
        <div class="bento-card"><h3>📈 النسبة</h3><p>${completionRate}%</p></div>
        <div class="bento-card"><h3>🔴 حرجة</h3><p>${highPriority.length}</p></div>
        <div class="bento-card"><h3>⏱️ الوقت</h3><p>${((tasks.length * 0.5).toFixed(1))}h</p></div>
      </div>
    `;
  },

  renderKanban(el) {
    const tasks = this.getFilteredTasks();
    const cols = [
      { id: 'todo', label: 'الانتظار', icon: '📋' },
      { id: 'progress', label: 'الإنجاز', icon: '⚙️' },
      { id: 'done', label: 'مكتملة', icon: '✅' }
    ];

    el.innerHTML = `
      <div class="kanban-wrapper">
        ${cols.map(col => `
          <div class="kanban-col" data-status="${col.id}">
            <div class="kanban-header">
              <strong>${col.icon} ${col.label}</strong>
              <span>${tasks.filter(t => t.status === col.id).length}</span>
            </div>
            <div class="kanban-items">
              ${tasks.filter(t => t.status === col.id).map(t => this.createCard(t)).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    this.setupDragDrop();
  },

  renderAnalytics(el) {
    const tasks = Store.get();
    const byCategory = {};
    const byPriority = {};

    tasks.forEach(t => {
      byCategory[t.category] = (byCategory[t.category] || 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    });

    el.innerHTML = `
      <div class="analytics-grid">
        <div class="stat-card">
          <h3>📂 الفئات</h3>
          ${Object.entries(byCategory).map(([cat, count]) =>
      `<div style="padding: 0.5rem 0; display: flex; justify-content: space-between;"><span>${cat}</span><strong>${count}</strong></div>`
    ).join('')}
        </div>
        <div class="stat-card">
          <h3>🎯 الأولويات</h3>
          ${Object.entries(byPriority).map(([pri, count]) =>
      `<div style="padding: 0.5rem 0; display: flex; justify-content: space-between;"><span>${pri}</span><strong>${count}</strong></div>`
    ).join('')}
        </div>
      </div>
    `;
  },

  renderFocusMode(el) {
    const tasks = Store.get().filter(t => (t.priority === 'high' || t.priority === 'critical') && t.status !== 'done');

    if (tasks.length === 0) {
      el.innerHTML = `<div style="text-align: center; padding: 2rem;"><p style="font-size: 3rem; margin-bottom: 1rem;">🎉</p><h2>بلا مهام حرجة!</h2></div>`;
      return;
    }

    el.innerHTML = `
      <div style="padding: 1.5rem;">
        <h3 style="margin-bottom: 1rem; color: #dc2626;">🎯 المهام الحرجة (${tasks.length})</h3>
        ${tasks.map(t => `
          <div style="background: rgba(220, 38, 38, 0.1); border: 2px solid #dc2626; border-radius: 12px; padding: 1rem; margin-bottom: 0.8rem; cursor: pointer;">
            <h4 style="margin: 0; font-size: 1rem;">${this.escape(t.title)}</h4>
            <p style="margin: 0.3rem 0 0 0; font-size: 0.9rem;">${t.description || ''}</p>
          </div>
        `).join('')}
      </div>
    `;
  },

  createCard(task) {
    const isDone = task.status === 'done';
    const isOverdue = task.dueDate && task.dueDate < new Date().toISOString().split('T')[0] && !isDone;

    return `
      <div class="kanban-card card-${task.priority}" data-id="${task.id}" draggable="true">
        <div class="card-top">
          <button class="card-check ${isDone ? 'checked' : ''}" data-id="${task.id}">${isDone ? '✓' : ''}</button>
          <div style="flex: 1">
            <p class="card-title ${isDone ? 'line-through' : ''}">${this.escape(task.title)}</p>
          </div>
        </div>
        <div class="card-tags">
          <span class="tag">${task.category}</span>
          ${isOverdue ? '<span class="tag" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;">متأخرة</span>' : ''}
        </div>
        <div class="card-actions">
          <span style="font-size: 0.75rem;">${task.priority}</span>
          <div style="display: flex; gap: 0.3rem">
            <button class="action-btn btn-edit" data-id="${task.id}">✏️</button>
            <button class="action-btn btn-del" data-id="${task.id}">🗑️</button>
          </div>
        </div>
      </div>
    `;
  },

  setupDragDrop() {
    const cards = document.querySelectorAll('.kanban-card');
    const cols = document.querySelectorAll('.kanban-col');

    cards.forEach(card => {
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.effectAllowed = 'move';
        card.style.opacity = '0.5';
        e.dataTransfer.setData('taskId', card.dataset.id);
      });

      card.addEventListener('dragend', () => {
        card.style.opacity = '1';
      });
    });

    cols.forEach(col => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        col.style.background = 'rgba(99, 102, 241, 0.15)';
      });

      col.addEventListener('dragleave', () => {
        col.style.background = '';
      });

      col.addEventListener('drop', (e) => {
        e.preventDefault();
        const taskId = e.dataTransfer.getData('taskId');
        const newStatus = col.dataset.status;
        Store.update(taskId, { status: newStatus });
        this.render();
        this.updateStats();
        col.style.background = '';
      });
    });
  },

  showCommandPalette() {
    const palette = document.getElementById('command-palette');
    const input = document.getElementById('command-input');
    const list = document.getElementById('command-list');

    // Commands List
    const commands = [
      { icon: '✨', text: 'مهمة جديدة', action: () => this.openModal() },
      { icon: '🌙', text: 'تبديل المظهر', action: () => ThemeManager.toggle() },
      { icon: '📊', text: 'لوحة التحكم', action: () => { this.view = 'dashboard'; this.render(); } },
      { icon: '📋', text: 'كانبان', action: () => { this.view = 'kanban'; this.render(); } },
      { icon: '📈', text: 'الإحصائيات', action: () => { this.view = 'analytics'; this.render(); } },
      { icon: '🎯', text: 'وضع التركيز', action: () => { this.view = 'focus'; this.render(); } }
    ];

    const renderList = (term = '') => {
      list.innerHTML = commands
        .filter(c => c.text.includes(term))
        .map((c, i) => `
          <div class="command-item" data-index="${i}">
            <span style="margin-left: 10px; font-size: 1.2rem;">${c.icon}</span>
            <span style="font-weight: 600;">${c.text}</span>
          </div>
        `).join('');

      list.querySelectorAll('.command-item').forEach(item => {
        item.addEventListener('click', () => {
          const cmd = commands.find(c => c.text === item.innerText.trim()); // simple match
          // Better to use index from map if possible, but let's regenerate for safety or use closure
          // Re-mapping based on filter might mess up index if not careful.
          // actually let's just lookup by text or better, re-find.
          // Since I used data-index from the filtered list, I need to know which command that corresponds to if I used index.
          // But wait, the filter returns a subset. The index 'i' in map is the index within the SUBSET.
          // So commands[i] would be wrong if filtered.

          // Correct approach:
          const clickedText = item.querySelector('span:last-child').innerText;
          const command = commands.find(c => c.text === clickedText);
          if (command) command.action();

          palette.classList.add('hidden');
        });
      });
    };

    if (palette.classList.contains('hidden')) {
      palette.classList.remove('hidden');
      input.value = '';
      input.focus();
      renderList();

      input.oninput = (e) => renderList(e.target.value);

      // Close on backdrop click (if clicking purely on palette background, not children)
      palette.onclick = (e) => {
        if (e.target === palette) palette.classList.add('hidden');
      };
    } else {
      palette.classList.add('hidden');
    }
  },

  showFilterMenu() {
    const menu = document.getElementById('filter-menu');
    const isHidden = menu.classList.contains('hidden');
    document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.add('hidden'));
    if (isHidden) menu.classList.remove('hidden');
  },

  showSortMenu() {
    const menu = document.getElementById('sort-menu');
    const isHidden = menu.classList.contains('hidden');
    document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.add('hidden'));
    if (isHidden) menu.classList.remove('hidden');
  },

  escape(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
};

// ======== INITIALIZATION ========
document.addEventListener('DOMContentLoaded', () => {
  App.init();
  console.log('✨ إنجاز Pro v3.0 جاهز للعمل!');
});


