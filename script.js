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
        // استخدم الحدث هنا إذا أردت عرض prompt مخصص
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
    
    // Haptic feedback على الهاتف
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
          // Swipe left - next column
          this.swipeColumn(1);
        } else if (diffX < -50) {
          // Swipe right - prev column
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
    
    console.log(`✨ إنجاز Pro جاهز! (${DeviceInfo.getDeviceType()})`);
  },

  setupAllEvents() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        this.view = item.dataset.view;
        this.render();
        
        // Scroll to top
        document.getElementById('content').scrollTop = 0;
      });
    });

    // Modal Events
    const modal = document.getElementById('modal');
    const form = document.getElementById('form');
    const openBtn = document.getElementById('add-btn');
    const closeBtn = document.getElementById('modal-close');

    openBtn.addEventListener('click', () => this.openModal());
    closeBtn.addEventListener('click', () => this.closeModal());
    modal.addEventListener('click', (e) => {
      if (e.target === modal.querySelector('.modal-backdrop')) {
        this.closeModal();
      }
    });

    form.addEventListener('submit', (e) => this.handleFormSubmit(e));

    // Search
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', (e) => {
      this.searchTerm = e.target.value.toLowerCase();
      this.render();
    });

    // Filter & Sort buttons
    document.getElementById('filter-btn')?.addEventListener('click', () => {
      this.showFilterMenu();
    });
    
    document.getElementById('sort-btn')?.addEventListener('click', () => {
      this.showSortMenu();
    });

    // Delegate card events
    document.addEventListener('click', (e) => this.handleCardEvents(e));
  },

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+K أو Cmd+K = Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.showCommandPalette();
      }
      // Ctrl+N = مهمة جديدة
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        this.openModal();
      }
      // Escape = إغلاق Modal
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
        <div class="bento-card">
          <h3>📊 المجموع</h3>
          <p>${tasks.length}</p>
        </div>
        <div class="bento-card">
          <h3>✅ مكتملة</h3>
          <p>${completed.length}</p>
        </div>
        <div class="bento-card">
          <h3>⏳ جارية</h3>
          <p>${inProgress.length}</p>
        </div>
        <div class="bento-card">
          <h3>📈 النسبة</h3>
          <p>${completionRate}%</p>
        </div>
        <div class="bento-card">
          <h3>🔴 حرجة</h3>
          <p>${highPriority.length}</p>
        </div>
        <div class="bento-card">
          <h3>⏱️ الوقت</h3>
          <p>${((tasks.length * 0.5).toFixed(1))}h</p>
        </div>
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
            `<div style="padding: 0.5rem 0; display: flex; justify-content: space-between;">
              <span>${cat}</span>
              <strong>${count}</strong>
            </div>`
          ).join('')}
        </div>
        <div class="stat-card">
          <h3>🎯 الأولويات</h3>
          ${Object.entries(byPriority).map(([pri, count]) => 
            `<div style="padding: 0.5rem 0; display: flex; justify-content: space-between;">
              <span>${pri}</span>
              <strong>${count}</strong>
            </div>`
          ).join('')}
        </div>
      </div>
    `;
  },

  renderFocusMode(el) {
    const tasks = Store.get().filter(t => (t.priority === 'high' || t.priority === 'critical') && t.status !== 'done');
    
    if (tasks.length === 0) {
      el.innerHTML = `<div style="text-align: center; padding: 2rem; color: var(--text-muted);"><p style="font-size: 3rem; margin-bottom: 1rem;">🎉</p><h2>بلا مهام حرجة!</h2></div>`;
      return;
    }

    el.innerHTML = `
      <div style="padding: 1.5rem;">
        <h3 style="margin-bottom: 1rem; color: #dc2626;">🎯 المهام الحرجة (${tasks.length})</h3>
        ${tasks.map(t => `
          <div style="background: rgba(220, 38, 38, 0.1); border: 2px solid #dc2626; border-radius: 12px; padding: 1rem; margin-bottom: 0.8rem; cursor: pointer;" onclick="document.querySelector('.card-check[data-id=\"${t.id}\"]')?.click()">
            <h4 style="margin: 0; font-size: 1rem;">${this.escape(t.title)}</h4>
            <p style="margin: 0.3rem 0 0 0; color: var(--text-muted); font-size: 0.9rem;">${t.description || ''}</p>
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
          <button class="card-check ${isDone ? 'checked' : ''}" data-id="${task.id}">
            ${isDone ? '✓' : ''}
          </button>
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
    // Disabled on mobile for better UX
  },

  showFilterMenu() {
    Toast.show('قريباً', 'success', 1500);
  },

  showSortMenu() {
    Toast.show('قريباً', 'success', 1500);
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
});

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
    Toast.show(isLight ? '🌅 الوضع الفاتح مُفعّل' : '🌙 الوضع المظلم مُفعّل', 'success', 1500);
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
  },

  setupAllEvents() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        this.view = item.dataset.view;
        this.render();
      });
    });

    // Modal Events
    const modal = document.getElementById('modal');
    const form = document.getElementById('form');
    const openBtn = document.getElementById('add-btn');
    const closeBtn = document.getElementById('modal-close');

    openBtn.addEventListener('click', () => this.openModal());
    closeBtn.addEventListener('click', () => this.closeModal());
    modal.addEventListener('click', (e) => {
      if (e.target === modal.querySelector('.modal-backdrop')) {
        this.closeModal();
      }
    });

    form.addEventListener('submit', (e) => this.handleFormSubmit(e));

    // Search
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', (e) => {
      this.searchTerm = e.target.value.toLowerCase();
      this.render();
    });

    // Filter & Sort buttons
    document.getElementById('filter-btn')?.addEventListener('click', () => {
      this.showFilterMenu();
    });
    
    document.getElementById('sort-btn')?.addEventListener('click', () => {
      this.showSortMenu();
    });

    // Delegate card events
    document.addEventListener('click', (e) => this.handleCardEvents(e));
  },

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+K أو Cmd+K = Command Palette
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.showCommandPalette();
      }
      // Ctrl+N = مهمة جديدة
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        this.openModal();
      }
      // Escape = إغلاق Modal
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
      Toast.show('✏️ تم تحديث المهمة', 'success');
    } else {
      Store.add(task);
      Toast.show('✨ تم إضافة مهمة جديدة', 'success');
    }

    this.closeModal();
    this.render();
    this.updateStats();
  },

  openModal() {
    this.editingId = null;
    document.getElementById('form').reset();
    document.getElementById('modal').classList.remove('hidden');
    document.getElementById('inp-title').focus();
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
        document.getElementById('inp-title').focus();
      }
      return;
    }

    // Delete button
    const delBtn = e.target.closest('.btn-del');
    if (delBtn) {
      const id = delBtn.dataset.id;
      if (confirm('هل تريد حذف هذه المهمة؟')) {
        Store.delete(id);
        this.render();
        this.updateStats();
        Toast.show('🗑️ تم الحذف', 'success', 1500);
      }
      return;
    }

    // Drag & drop
    const dragCard = e.target.closest('.kanban-card[draggable]');
    if (dragCard && e.buttons === 1) {
      // Handled by drag events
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
      kanban: 'مدير المهام',
      analytics: 'الإحصائيات',
      focus: 'وضع التركيز'
    }[this.view];

    document.getElementById('view-subtitle').textContent = {
      dashboard: 'مرحباً بك! إليك ملخص يومك',
      kanban: 'نظم مهامك بكفاءة عالية',
      analytics: 'تحليل شامل لإنتاجيتك',
      focus: 'ركز على مهمة واحدة فقط'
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
        <div class="bento-card">
          <h3>📊 إجمالي المهام</h3>
          <p>${tasks.length}</p>
        </div>
        <div class="bento-card">
          <h3>✅ المكتملة</h3>
          <p>${completed.length}</p>
        </div>
        <div class="bento-card">
          <h3>⏳ قيد الإنجاز</h3>
          <p>${inProgress.length}</p>
        </div>
        <div class="bento-card">
          <h3>📈 معدل الإنجاز</h3>
          <p>${completionRate}%</p>
        </div>
        <div class="bento-card">
          <h3>🔴 مهام حرجة</h3>
          <p>${highPriority.length}</p>
        </div>
        <div class="bento-card">
          <h3>🎯 إجمالي وقتك</h3>
          <p>${((tasks.length * 0.5).toFixed(1))} ساعة</p>
        </div>
      </div>
    `;
  },

  renderKanban(el) {
    const tasks = this.getFilteredTasks();
    const cols = [
      { id: 'todo', label: 'في الانتظار', icon: '📋' },
      { id: 'progress', label: 'قيد الإنجاز', icon: '⚙️' },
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
          <h3>📂 المهام حسب الفئة</h3>
          ${Object.entries(byCategory).map(([cat, count]) => 
            `<div style="padding: 0.5rem 0; display: flex; justify-content: space-between;">
              <span>${cat}</span>
              <strong>${count}</strong>
            </div>`
          ).join('')}
        </div>
        <div class="stat-card">
          <h3>🎯 المهام حسب الأولوية</h3>
          ${Object.entries(byPriority).map(([pri, count]) => 
            `<div style="padding: 0.5rem 0; display: flex; justify-content: space-between;">
              <span>${pri}</span>
              <strong>${count}</strong>
            </div>`
          ).join('')}
        </div>
        <div class="stat-card">
          <h3>📅 الإحصائيات</h3>
          <div style="padding: 0.5rem 0; display: flex; justify-content: space-between;">
            <span>معدل الإنجاز</span>
            <strong>${tasks.length ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100) : 0}%</strong>
          </div>
          <div style="padding: 0.5rem 0; display: flex; justify-content: space-between;">
            <span>متوسط المهام</span>
            <strong>${(tasks.length / 7).toFixed(1)}/يوم</strong>
          </div>
        </div>
      </div>
    `;
  },

  renderFocusMode(el) {
    const tasks = Store.get().filter(t => (t.priority === 'high' || t.priority === 'critical') && t.status !== 'done');
    
    if (tasks.length === 0) {
      el.innerHTML = `
        <div style="text-align: center; padding: 3rem; color: var(--text-muted);">
          <p style="font-size: 3rem; margin-bottom: 1rem;">🎉</p>
          <h2>لا توجد مهام حرجة!</h2>
          <p>أنت بحالة جيدة جداً</p>
        </div>
      `;
      return;
    }

    el.innerHTML = `
      <div style="padding: 2rem;">
        <h3 style="margin-bottom: 1.5rem; color: var(--danger); font-size: 1.3rem;">
          🎯 المهام الحرجة (${tasks.length})
        </h3>
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          ${tasks.map(t => `
            <div style="
              background: rgba(220, 38, 38, 0.1);
              border: 2px solid #dc2626;
              border-radius: 14px;
              padding: 1.5rem;
              cursor: pointer;
              transition: all 0.3s ease;
            " onclick="document.querySelector('.card-check[data-id=\"${t.id}\"]')?.click()">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <h4 style="margin: 0; font-size: 1.1rem;">${this.escape(t.title)}</h4>
                <span style="color: #dc2626; font-weight: 700;">🔴 ${t.priority}</span>
              </div>
              <p style="margin: 0.5rem 0 0 0; color: var(--text-muted);">${t.description || 'بدون وصف'}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  createCard(task) {
    const isDone = task.status === 'done';
    const isOverdue = task.dueDate && task.dueDate < new Date().toISOString().split('T')[0] && !isDone;
    
    return `
      <div class="kanban-card card-${task.priority}" data-id="${task.id}" draggable="true">
        <div class="card-top">
          <button class="card-check ${isDone ? 'checked' : ''}" data-id="${task.id}">
            ${isDone ? '✓' : ''}
          </button>
          <div style="flex: 1">
            <p class="card-title ${isDone ? 'line-through' : ''}">${this.escape(task.title)}</p>
            ${task.description ? `<p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.3rem;">${this.escape(task.description.substring(0, 50))}</p>` : ''}
          </div>
        </div>
        <div class="card-tags">
          <span class="tag">${task.category}</span>
          ${isOverdue ? '<span class="tag" style="background: rgba(239, 68, 68, 0.2); color: #ef4444;">متأخرة</span>' : ''}
          ${task.dueDate ? `<span class="tag">${task.dueDate}</span>` : ''}
        </div>
        <div class="card-actions">
          <span style="font-size: 0.75rem; color: var(--text-muted)">${task.priority}</span>
          <div style="display: flex; gap: 0.3rem">
            <button class="action-btn btn-edit" data-id="${task.id}" title="تعديل">✏️</button>
            <button class="action-btn btn-del" data-id="${task.id}" title="حذف">🗑️</button>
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
    palette.classList.toggle('hidden');
    
    if (!palette.classList.contains('hidden')) {
      const input = document.getElementById('command-input');
      input.focus();
      this.updateCommandList('');
    }
  },

  updateCommandList(query) {
    const commands = [
      { label: '➕ مهمة جديدة', action: () => this.openModal() },
      { label: '📊 عرض لوحة التحكم', action: () => { this.view = 'dashboard'; this.render(); } },
      { label: '📋 عرض المهام', action: () => { this.view = 'kanban'; this.render(); } },
      { label: '📈 عرض الإحصائيات', action: () => { this.view = 'analytics'; this.render(); } },
      { label: '🎯 وضع التركيز', action: () => { this.view = 'focus'; this.render(); } },
      { label: '🌙 تبديل الوضع', action: () => ThemeManager.toggle() },
    ];

    const filtered = commands.filter(cmd => cmd.label.toLowerCase().includes(query.toLowerCase()));
    const list = document.getElementById('command-list');
    list.innerHTML = filtered.map((cmd, i) => 
      `<div class="command-item ${i === 0 ? 'active' : ''}" onclick="${cmd.action.toString()}">${cmd.label}</div>`
    ).join('');
  },

  showFilterMenu() {
    Toast.show('التصفية غير متوفرة حالياً', 'success', 1500);
  },

  showSortMenu() {
    Toast.show('الترتيب غير متوفر حالياً', 'success', 1500);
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


