class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.currentSort = 'created';
        this.editingTaskId = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
        this.updateStats();
        this.setDefaultDate();
    }

    bindEvents() {
        // Add task
        document.getElementById('addTaskBtn').addEventListener('click', () => this.addTask());

        // Enter key to add task
        ['taskTitle', 'taskDescription', 'taskCategory'].forEach(id => {
            document.getElementById(id).addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.addTask();
            });
        });

        // Filter tasks
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const button = e.currentTarget;
                this.setFilter(button.dataset.filter);
            });
        });

        // Sort tasks
        document.getElementById('sortSelect').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.render();
        });

        // Modal events
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('cancelEdit').addEventListener('click', () => this.closeModal());
        document.getElementById('editTaskForm').addEventListener('submit', (e) => this.saveEdit(e));

        // Close modal on outside click
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') this.closeModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
            if (e.ctrlKey && e.key === 'Enter') this.addTask();
        });
    }

    loadTasks() {
        try {
            return JSON.parse(localStorage.getItem('taskmaster_tasks')) || [];
        } catch (error) {
            console.error('Error loading tasks:', error);
            return [];
        }
    }

    saveTasks() {
        try {
            localStorage.setItem('taskmaster_tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Error saving tasks:', error);
            this.showNotification('Erro ao salvar tarefas', 'error');
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }

    setDefaultDate() {
        const today = new Date();
        today.setDate(today.getDate() + 1); // Tomorrow as default
        document.getElementById('taskDueDate').value = today.toISOString().split('T')[0];
    }

    addTask() {
        const title = document.getElementById('taskTitle').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const priority = document.getElementById('taskPriority').value;
        const category = document.getElementById('taskCategory').value.trim();
        const dueDate = document.getElementById('taskDueDate').value;

        if (!title) {
            this.showNotification('✏️ Por favor, insira um título para a tarefa', 'error');
            document.getElementById('taskTitle').focus();
            return;
        }

        const task = {
            id: this.generateId(),
            title,
            description,
            priority,
            category: category || 'Geral',
            dueDate,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.clearForm();
        this.render();
        this.updateStats();
        this.showNotification('🎉 Tarefa adicionada com sucesso!', 'success');
    }

    clearForm() {
        document.getElementById('taskTitle').value = '';
        document.getElementById('taskDescription').value = '';
        document.getElementById('taskPriority').value = 'medium';
        document.getElementById('taskCategory').value = '';
        this.setDefaultDate();
        document.getElementById('taskTitle').focus();
    }

    deleteTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task && confirm(`🗑️ Tem certeza que deseja excluir "${task.title}"?`)) {
            this.tasks = this.tasks.filter(task => task.id !== id);
            this.saveTasks();
            this.render();
            this.updateStats();
            this.showNotification('🗑️ Tarefa excluída com sucesso!', 'success');
        }
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            this.saveTasks();
            this.render();
            this.updateStats();

            const message = task.completed ? '✅ Tarefa concluída! Parabéns!' : '↩️ Tarefa reaberta!';
            this.showNotification(message, 'success');
        }
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            this.editingTaskId = id;
            document.getElementById('editTitle').value = task.title;
            document.getElementById('editDescription').value = task.description;
            document.getElementById('editPriority').value = task.priority;
            document.getElementById('editCategory').value = task.category;
            document.getElementById('editDueDate').value = task.dueDate;
            this.openModal();
        }
    }

    saveEdit(e) {
        e.preventDefault();

        const title = document.getElementById('editTitle').value.trim();
        if (!title) {
            this.showNotification('✏️ Por favor, insira um título para a tarefa', 'error');
            document.getElementById('editTitle').focus();
            return;
        }

        const task = this.tasks.find(t => t.id === this.editingTaskId);
        if (task) {
            task.title = title;
            task.description = document.getElementById('editDescription').value.trim();
            task.priority = document.getElementById('editPriority').value;
            task.category = document.getElementById('editCategory').value.trim() || 'Geral';
            task.dueDate = document.getElementById('editDueDate').value;

            this.saveTasks();
            this.render();
            this.updateStats();
            this.closeModal();
            this.showNotification('💾 Tarefa atualizada com sucesso!', 'success');
        }
    }

    openModal() {
        document.getElementById('editModal').classList.add('active');
        document.body.style.overflow = 'hidden';
        document.getElementById('editTitle').focus();
    }

    closeModal() {
        document.getElementById('editModal').classList.remove('active');
        document.body.style.overflow = 'auto';
        this.editingTaskId = null;
    }

    setFilter(filter) {
        this.currentFilter = filter;

        // Update active filter button
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');

        this.render();
    }

    getFilteredTasks() {
        let filtered = [...this.tasks];
        const now = new Date();
        now.setHours(23, 59, 59, 999); // End of today

        switch (this.currentFilter) {
            case 'pending':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'completed':
                filtered = filtered.filter(task => task.completed);
                break;
            case 'high':
                filtered = filtered.filter(task => task.priority === 'high' && !task.completed);
                break;
            case 'overdue':
                filtered = filtered.filter(task => {
                    if (!task.dueDate || task.completed) return false;
                    return new Date(task.dueDate + 'T23:59:59') < now;
                });
                break;
        }

        return this.sortTasks(filtered);
    }

    sortTasks(tasks) {
        return tasks.sort((a, b) => {
            switch (this.currentSort) {
                case 'title':
                    return a.title.localeCompare(b.title, 'pt-BR');
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'category':
                    return a.category.localeCompare(b.category, 'pt-BR');
                case 'dueDate':
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                default: // created
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });
    }

    render() {
        const container = document.getElementById('tasksContainer');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            container.innerHTML = this.getEmptyState();
            return;
        }

        container.innerHTML = filteredTasks.map(task => this.createTaskHTML(task)).join('');
        this.bindTaskEvents();
    }

    bindTaskEvents() {
        const container = document.getElementById('tasksContainer');

        // Checkbox events
        container.querySelectorAll('.task-checkbox').forEach(checkbox => {
            checkbox.addEventListener('click', (e) => {
                const taskId = e.target.closest('.task-item').dataset.taskId;
                this.toggleTask(taskId);
            });
        });

        // Edit button events
        container.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = e.target.closest('.task-item').dataset.taskId;
                this.editTask(taskId);
            });
        });

        // Delete button events
        container.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const taskId = e.target.closest('.task-item').dataset.taskId;
                this.deleteTask(taskId);
            });
        });
    }

    createTaskHTML(task) {
        const isOverdue = task.dueDate && !task.completed && new Date(task.dueDate + 'T23:59:59') < new Date();
        const formattedDate = task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : '';

        const priorityConfig = {
            high: { icon: 'fas fa-fire', label: 'Alta', emoji: '🔴' },
            medium: { icon: 'fas fa-flag', label: 'Média', emoji: '🟡' },
            low: { icon: 'fas fa-minus-circle', label: 'Baixa', emoji: '🟢' }
        };

        const config = priorityConfig[task.priority];

        return `
                    <div class="task-item ${task.completed ? 'completed' : ''} priority-${task.priority}" data-task-id="${task.id}">
                        <div class="task-content">
                            <div class="task-checkbox ${task.completed ? 'checked' : ''}"></div>
                            <div class="task-info">
                                <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                                ${task.description ? `<p class="task-description">${this.escapeHtml(task.description)}</p>` : ''}
                                <div class="task-meta">
                                    <div class="task-priority">
                                        <i class="${config.icon}"></i>
                                        ${config.emoji} ${config.label}
                                    </div>
                                    <div class="task-category">
                                        <i class="fas fa-tag"></i>
                                        📁 ${this.escapeHtml(task.category)}
                                    </div>
                                    ${task.dueDate ? `
                                        <div class="task-date ${isOverdue ? 'overdue' : ''}">
                                            <i class="fas fa-calendar${isOverdue ? '-times' : '-check'}"></i>
                                            📅 ${formattedDate} ${isOverdue ? '⚠️ Atrasada' : ''}
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="task-actions">
                                <button class="task-action-btn edit-btn" title="Editar tarefa">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="task-action-btn delete-btn" title="Excluir tarefa">
                                    <i class="fas fa-trash-alt"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
    }

    getEmptyState() {
        const states = {
            all: {
                icon: 'fas fa-clipboard-list',
                title: '📋 Nenhuma tarefa encontrada',
                message: 'Que tal começar adicionando sua primeira tarefa? É só preencher o formulário acima!'
            },
            pending: {
                icon: 'fas fa-trophy',
                title: '🎉 Parabéns! Todas as tarefas concluídas!',
                message: 'Você está arrasando! Não há tarefas pendentes no momento.'
            },
            completed: {
                icon: 'fas fa-hourglass-start',
                title: '⏳ Nenhuma tarefa concluída ainda',
                message: 'Complete suas tarefas para vê-las aqui e celebrar suas conquistas!'
            },
            high: {
                icon: 'fas fa-fire-alt',
                title: '😎 Sem tarefas urgentes!',
                message: 'Ótimo! Você não tem tarefas de alta prioridade pendentes.'
            },
            overdue: {
                icon: 'fas fa-calendar-check',
                title: '✨ Nada atrasado!',
                message: 'Perfeito! Você está em dia com todas as suas tarefas.'
            }
        };

        const state = states[this.currentFilter] || states.all;

        return `
                    <div class="empty-state">
                        <i class="${state.icon}"></i>
                        <h3>${state.title}</h3>
                        <p>${state.message}</p>
                    </div>
                `;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        document.getElementById('totalTasks').textContent = total;
        document.getElementById('pendingTasks').textContent = pending;
        document.getElementById('completedTasks').textContent = completed;
        document.getElementById('completionRate').textContent = `${completionRate}%`;

        // Add some visual feedback based on completion rate
        const rateElement = document.getElementById('completionRate');
        if (completionRate >= 80) {
            rateElement.style.color = 'var(--success-color)';
        } else if (completionRate >= 50) {
            rateElement.style.color = 'var(--warning-color)';
        } else {
            rateElement.style.color = 'var(--text-primary)';
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notification => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        });

        // Create new notification
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;

        const iconMap = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        notification.innerHTML = `
        <div class="notification-content">
            <i class="${iconMap[type] || iconMap.info}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close">
            <i class="fas fa-times"></i>
        </button>
    `;

        // ⬇️ ALTERAÇÃO: agora vai para o container fixo no topo
        let container = document.getElementById('notification-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notification-container';
            container.style.position = 'fixed';
            container.style.top = '20px';
            container.style.right = '20px';
            container.style.zIndex = '9999';
            container.style.display = 'flex';
            container.style.flexDirection = 'column';
            container.style.gap = '10px';
            document.body.appendChild(container);
        }
        container.appendChild(notification);

        // Close button functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        });

        // Auto-remove after 4 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }
        }, 4000);
    }

}

// Initialize the TaskManager when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
});

// Add some helpful keyboard shortcuts info
console.log(`
🚀 TaskMaster Pro - Atalhos do Teclado:
• Ctrl + Enter: Adicionar nova tarefa
• Enter (nos campos): Adicionar nova tarefa  
• Esc: Fechar modal
• Tab: Navegar entre campos

💡 Dica: Use emojis nos títulos e descrições para deixar suas tarefas mais divertidas!
        `);