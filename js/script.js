// Configuration Tailwind (doit être exécuté en premier)
tailwind.config = {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "primary": "#228B22",
        "background-light": "#F8F9FA",
        "background-dark": "#102216",
        "text-light": "#212529",
        "text-dark": "#E8E6E3",
        "text-secondary-light": "#6C757D",
        "text-secondary-dark": "#A5A3A0",
        "card-light": "#FFFFFF",
        "card-dark": "#1A2E20",
        "border-light": "#E9ECEF",
        "border-dark": "#2C3E32",
        "input-light": "#F1F3F5",
        "input-dark": "#213426",
      },
      fontFamily: {
        "display": ["Inter", "sans-serif"]
      },
      borderRadius: {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      }
    }
  }
};

// Données de l'application
let tasks = [];
let categories = ['Travail', 'Personnel', 'Courses'];
let currentFilter = 'all';
let nextTaskId = 1;

// Couleurs pour les catégories
const categoryColors = {
  'Travail': { bg: 'bg-blue-100 dark:bg-blue-900/50', text: 'text-blue-800 dark:text-blue-200' },
  'Personnel': { bg: 'bg-green-100 dark:bg-green-900/50', text: 'text-green-800 dark:text-green-200' },
  'Courses': { bg: 'bg-purple-100 dark:bg-purple-900/50', text: 'text-purple-800 dark:text-purple-200' },
  'default': { bg: 'bg-gray-100 dark:bg-gray-900/50', text: 'text-gray-800 dark:text-gray-200' }
};

// --- NOUVELLE FONCTION : GÉNÉRER LES DONNÉES DE DÉMO ---
function generateDemoData() {
    const now = new Date();

    const demoTasks = [
        {
            id: nextTaskId++,
            title: 'Finaliser la documentation du stage',
            description: 'Relecture et mise en forme professionnelle du rapport d\'activités de stage. Mettre à jour les schémas UML.',
            category: 'Travail',
            completed: false,
            createdAt: new Date(now.getTime() - 86400000).toISOString() // Il y a 1 jour
        },
        {
            id: nextTaskId++,
            title: 'Analyse vidéo du dernier match (Football)',
            description: 'Revoir les 15 dernières minutes du match de dimanche pour identifier les erreurs de placement défensif et les schémas d\'attaque ratés.',
            category: 'Personnel',
            completed: false,
            createdAt: new Date(now.getTime() - 172800000).toISOString() // Il y a 2 jours
        },
        {
            id: nextTaskId++,
            title: 'Acheter matériel PC / Rentrée',
            description: 'Récupérer un nouveau SSD NVMe de 1 To et un nouveau carnet de notes pour les cours de SLAM/SISR.',
            category: 'Courses',
            completed: false,
            createdAt: new Date(now.getTime() - 3600000).toISOString() // Il y a 1 heure
        },
        {
            id: nextTaskId++,
            title: 'Séance d\'escalade / Bloc',
            description: 'Entraînement de force sur le mur de bloc : travailler les voies cotées 6A+ et les mouvements dynamiques.',
            category: 'Personnel',
            completed: true, // Tâche complétée
            createdAt: new Date(now.getTime() - 604800000).toISOString() // Il y a 1 semaine
        },
        {
            id: nextTaskId++,
            title: 'Préparer l\'examen d\'Anglais Technique',
            description: 'Réviser le vocabulaire spécifique aux réseaux et à la sécurité.',
            category: 'Travail',
            completed: false,
            createdAt: new Date(now.getTime()).toISOString()
        }
    ];

    tasks = demoTasks;
    categories = ['Travail', 'Personnel', 'Courses']; // Les catégories par défaut
}
// --------------------------------------------------------

// Initialisation au chargement de la page
document.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage();
  renderCategories();
  renderCategoryOptions();
  renderTasks();
  updateTaskCounter();
  setupEventListeners();
});

// Configuration des écouteurs d'événements
function setupEventListeners() {
// ... (le reste de la fonction setupEventListeners reste inchangé)
  // Ajout de tâche
  document.getElementById('addTaskBtn').addEventListener('click', addTask);
  document.getElementById('taskTitle').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
  });

  // Ajout de catégorie
  document.getElementById('addCategoryBtn').addEventListener('click', addCategory);
  document.getElementById('newCategoryInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addCategory();
  });

  // Filtres
  document.querySelectorAll('input[name="task-filter"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      currentFilter = e.target.value;
      renderTasks();
    });
  });
}

// Ajouter une tâche
function addTask() {
// ... (reste inchangé)
  const titleInput = document.getElementById('taskTitle');
  const descriptionInput = document.getElementById('taskDescription');
  const categorySelect = document.getElementById('taskCategory');

  const title = titleInput.value.trim();
  
  if (!title) {
    alert('Veuillez entrer un titre pour la tâche');
    return;
  }

  const task = {
    id: nextTaskId++,
    title: title,
    description: descriptionInput.value.trim(),
    category: categorySelect.value,
    completed: false,
    createdAt: new Date().toISOString()
  };

  tasks.push(task);
  
  // Réinitialiser les champs
  titleInput.value = '';
  descriptionInput.value = '';
  categorySelect.value = '';

  saveToLocalStorage();
  renderTasks();
  updateTaskCounter();
}

// Supprimer une tâche
function deleteTask(taskId) {
// ... (reste inchangé)
  if (confirm('Êtes-vous sûr de vouloir supprimer cette tâche ?')) {
    tasks = tasks.filter(task => task.id !== taskId);
    saveToLocalStorage();
    renderTasks();
    updateTaskCounter();
  }
}

// Basculer l'état de complétion d'une tâche
function toggleTask(taskId) {
// ... (reste inchangé)
  const task = tasks.find(t => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    saveToLocalStorage();
    renderTasks();
    updateTaskCounter();
  }
}

// Rendre les tâches
function renderTasks() {
// ... (reste inchangé)
  const tasksList = document.getElementById('tasksList');
  const emptyState = document.getElementById('emptyState');
  
  let filteredTasks = tasks;
  
  // Appliquer le filtre
  if (currentFilter === 'active') {
    filteredTasks = tasks.filter(task => !task.completed);
  } else if (currentFilter === 'completed') {
    filteredTasks = tasks.filter(task => task.completed);
  }

  // Afficher l'état vide si aucune tâche
  if (filteredTasks.length === 0) {
    tasksList.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  
  tasksList.innerHTML = filteredTasks.map((task, index) => {
    const categoryColor = categoryColors[task.category] || categoryColors['default'];
    
    return `
      <div class="task-item flex items-start gap-x-3 py-3 group border-b border-border-light dark:border-border-dark last:border-b-0 animate-fade-in-down" style="animation-delay: ${index * 100}ms;">
        <label class="flex-1 flex items-start gap-x-3 cursor-pointer">
          <input 
            type="checkbox" 
            ${task.completed ? 'checked' : ''}
            onchange="toggleTask(${task.id})"
            class="h-5 w-5 rounded-full border-border-light dark:border-border-dark border-2 bg-transparent text-primary checked:bg-primary checked:border-primary focus:ring-0 focus:ring-offset-0 focus:border-border-light dark:focus:border-border-dark shrink-0 mt-1"
            style="--checkbox-tick-svg: url('data:image/svg+xml,%3csvg viewBox=%270 0 16 16%27 fill=%27white%27 xmlns=%27http://www.w3.org/2000/svg%27%3e%3cpath d=%27M12.207 4.793a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L6.5 9.086l4.293-4.293a1 1 0 011.414 0z%27/%3e%3c/svg%3e');"
          />
          <div class="flex flex-col">
            <p class="text-text-light dark:text-text-dark text-base font-medium leading-normal group-has-[:checked]:line-through group-has-[:checked]:text-text-secondary-light dark:group-has-[:checked]:text-text-secondary-dark">
              ${escapeHtml(task.title)}
            </p>
            ${task.description ? `
              <p class="text-text-secondary-light dark:text-text-secondary-dark text-sm font-normal leading-normal mt-1 group-has-[:checked]:line-through">
                ${escapeHtml(task.description)}
              </p>
            ` : ''}
            ${task.category ? `
              <div class="mt-2">
                <span class="inline-flex items-center rounded-full ${categoryColor.bg} px-2.5 py-0.5 text-xs font-medium ${categoryColor.text}">
                  ${escapeHtml(task.category)}
                </span>
              </div>
            ` : ''}
          </div>
        </label>
        <button 
          onclick="deleteTask(${task.id})"
          aria-label="Supprimer la tâche" 
          class="delete-btn opacity-0 group-hover:opacity-100 transition-opacity transform scale-90 group-hover:scale-100 text-text-secondary-light dark:text-text-secondary-dark hover:text-red-500 dark:hover:text-red-400"
        >
          <span class="material-symbols-outlined text-xl">delete</span>
        </button>
      </div>
    `;
  }).join('');
}

// Mettre à jour le compteur de tâches
function updateTaskCounter() {
// ... (reste inchangé)
  const activeTasks = tasks.filter(task => !task.completed).length;
  const counter = document.getElementById('taskCounter');
  counter.textContent = `Vous avez ${activeTasks} tâche(s) active(s) restante(s)`;
}

// Ajouter une catégorie
function addCategory() {
// ... (reste inchangé)
  const input = document.getElementById('newCategoryInput');
  const categoryName = input.value.trim();
  
  if (!categoryName) {
    alert('Veuillez entrer un nom de catégorie');
    return;
  }
  
  if (categories.includes(categoryName)) {
    alert('Cette catégorie existe déjà');
    return;
  }
  
  categories.push(categoryName);
  input.value = '';
  
  saveToLocalStorage();
  renderCategories();
  renderCategoryOptions();
}

// Supprimer une catégorie
function deleteCategory(categoryName) {
// ... (reste inchangé)
  if (confirm(`Êtes-vous sûr de vouloir supprimer la catégorie "${categoryName}" ?`)) {
    categories = categories.filter(cat => cat !== categoryName);
    
    // Retirer la catégorie des tâches existantes
    tasks.forEach(task => {
      if (task.category === categoryName) {
        task.category = '';
      }
    });
    
    saveToLocalStorage();
    renderCategories();
    renderCategoryOptions();
    renderTasks();
  }
}

// Modifier une catégorie
function editCategory(oldName) {
// ... (reste inchangé)
  const newName = prompt('Nouveau nom de la catégorie:', oldName);
  
  if (!newName || newName.trim() === '') {
    return;
  }
  
  const trimmedName = newName.trim();
  
  if (trimmedName === oldName) {
    return;
  }
  
  if (categories.includes(trimmedName)) {
    alert('Cette catégorie existe déjà');
    return;
  }
  
  // Mettre à jour le nom de la catégorie
  const index = categories.indexOf(oldName);
  if (index !== -1) {
    categories[index] = trimmedName;
  }
  
  // Mettre à jour les tâches avec cette catégorie
  tasks.forEach(task => {
    if (task.category === oldName) {
      task.category = trimmedName;
    }
  });
  
  saveToLocalStorage();
  renderCategories();
  renderCategoryOptions();
  renderTasks();
}

// Rendre les catégories
function renderCategories() {
// ... (reste inchangé)
  const categoriesList = document.getElementById('categoriesList');
  
  categoriesList.innerHTML = categories.map(category => `
    <div class="category-item flex items-center justify-between p-2 rounded-lg hover:bg-input-light dark:hover:bg-input-dark">
      <span class="text-text-light dark:text-text-dark text-sm">${escapeHtml(category)}</span>
      <div class="category-actions flex items-center gap-1 opacity-0 transition-opacity">
        <button 
          onclick="editCategory('${escapeHtml(category)}')"
          aria-label="Modifier la catégorie" 
          class="text-text-secondary-light dark:text-text-secondary-dark hover:text-primary dark:hover:text-primary p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-border-dark"
        >
          <span class="material-symbols-outlined text-base">edit</span>
        </button>
        <button 
          onclick="deleteCategory('${escapeHtml(category)}')"
          aria-label="Supprimer la catégorie" 
          class="text-text-secondary-light dark:text-text-secondary-dark hover:text-red-500 dark:hover:text-red-400 p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-border-dark"
        >
          <span class="material-symbols-outlined text-base">delete</span>
        </button>
      </div>
    </div>
  `).join('');
}

// Rendre les options de catégorie dans le select
function renderCategoryOptions() {
// ... (reste inchangé)
  const select = document.getElementById('taskCategory');
  
  select.innerHTML = '<option value="">Aucun</option>' + 
    categories.map(category => 
      `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
    ).join('');
}

// Sauvegarder dans le localStorage
function saveToLocalStorage() {
// ... (reste inchangé)
  const data = {
    tasks,
    categories,
    nextTaskId
  };
  localStorage.setItem('taskflowData', JSON.stringify(data));
}

// --- FONCTION MODIFIÉE : CHARGER DEPUIS LOCALSTORAGE ---
function loadFromLocalStorage() {
  const data = localStorage.getItem('taskflowData');
  
  if (data) {
    // Si des données existent dans localStorage, on les charge
    try {
      const parsed = JSON.parse(data);
      tasks = parsed.tasks || [];
      categories = parsed.categories || ['Travail', 'Personnel', 'Courses'];
      nextTaskId = parsed.nextTaskId || 1;
    } catch (e) {
      console.error('Erreur lors du chargement des données:', e);
      // En cas d'erreur de parsing, on utilise les données de démo
      generateDemoData();
      saveToLocalStorage(); // On les sauvegarde immédiatement
    }
  } else {
    // Si aucune donnée n'existe dans localStorage (première visite)
    generateDemoData();
    saveToLocalStorage(); // On les sauvegarde immédiatement
  }
}
// --------------------------------------------------------

// Fonction utilitaire pour échapper le HTML
function escapeHtml(text) {
// ... (reste inchangé)
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}