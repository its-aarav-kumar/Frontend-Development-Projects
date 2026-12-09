const STORAGE_KEY = "taskflowTasks";
const ACTIVITY_KEY = "taskflowActivity";
const STATUSES = ["todo", "in-progress", "completed", "overdue"];
const STATUS_LABELS = {
  todo: "To Do",
  "in-progress": "In Progress",
  completed: "Completed",
  overdue: "Overdue"
};
const PRIORITIES = ["high", "medium", "low"];
const PRIORITY_LABELS = {
  high: "High",
  medium: "Medium",
  low: "Low"
};

const taskDialog = document.getElementById("taskDialog");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskError = document.getElementById("taskError");
const projectInput = document.getElementById("projectInput");
const dueDateInput = document.getElementById("dueDate");
const priorityInput = document.getElementById("priorityInput");
const statusInput = document.getElementById("statusInput");
const searchInput = document.getElementById("searchInput");
const projectFilter = document.getElementById("projectFilter");
const priorityFilter = document.getElementById("priorityFilter");
const createTaskButton = document.getElementById("createTaskButton");
const clearCompletedButton = document.getElementById("clearCompleted");
const navLinks = document.querySelectorAll("[data-view]");
const overviewSection = document.getElementById("overview");
const boardSection = document.getElementById("taskBoard");

let tasks = loadTasks();
let activities = loadActivities();
let editingTaskId = null;
let searchTerm = "";

function loadTasks() {
  const savedTasks = localStorage.getItem(STORAGE_KEY);
  if (!savedTasks) return [];

  const parsedTasks = JSON.parse(savedTasks);
  if (!Array.isArray(parsedTasks)) {
    throw new TypeError("Saved tasks must be an array.");
  }

  return parsedTasks.map((task, index) => {
    if (!task || typeof task !== "object") {
      throw new TypeError(`Saved task at index ${index} is invalid.`);
    }

    const status = STATUSES.includes(task.status)
      ? task.status
      : task.completed
        ? "completed"
        : "todo";
    const priority = PRIORITIES.includes(task.priority) ? task.priority : "medium";

    return {
      id: String(task.id || `legacy-${index}`),
      title: typeof task.title === "string" ? task.title : "",
      project: typeof task.project === "string" && task.project.trim()
        ? task.project.trim()
        : "General",
      dueDate: typeof task.dueDate === "string" ? task.dueDate : "",
      priority,
      status,
      createdAt: typeof task.createdAt === "string" ? task.createdAt : new Date().toISOString()
    };
  });
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadActivities() {
  const savedActivities = localStorage.getItem(ACTIVITY_KEY);
  if (!savedActivities) return [];

  const parsedActivities = JSON.parse(savedActivities);
  if (!Array.isArray(parsedActivities)) {
    throw new TypeError("Saved activity must be an array.");
  }
  return parsedActivities;
}

function recordActivity(action, task) {
  activities.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    action,
    title: task.title,
    project: task.project,
    date: new Date().toISOString()
  });
  activities = activities.slice(0, 40);
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activities));
}

function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isTaskOverdue(task) {
  return task.status === "overdue" ||
    (task.status !== "completed" && task.dueDate && task.dueDate < getTodayDateString());
}

function formatDueDate(dateString) {
  if (!dateString) return "No due date";

  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Invalid due date";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function getFilteredTasks() {
  const selectedProject = projectFilter.value;
  const selectedPriority = priorityFilter.value;

  return tasks.filter(task => {
    const matchesSearch = `${task.title} ${task.project}`.toLowerCase().includes(searchTerm);
    const matchesProject = selectedProject === "all" || task.project === selectedProject;
    const matchesPriority = selectedPriority === "all" || task.priority === selectedPriority;
    return matchesSearch && matchesProject && matchesPriority;
  });
}

function renderProjectFilter() {
  const selectedProject = projectFilter.value;
  const projects = [...new Set(tasks.map(task => task.project))]
    .sort((first, second) => first.localeCompare(second));

  projectFilter.replaceChildren(new Option("All projects", "all"));
  projects.forEach(project => projectFilter.add(new Option(project, project)));

  projectFilter.value = projects.includes(selectedProject) ? selectedProject : "all";
}

function createStatusSelect(task) {
  const select = document.createElement("select");
  select.className = "status-select";
  select.setAttribute("aria-label", `Change status for ${task.title}`);

  STATUSES.forEach(status => {
    const option = new Option(STATUS_LABELS[status], status);
    option.selected = task.status === status;
    select.add(option);
  });

  select.addEventListener("change", () => {
    updateTask(task.id, { status: select.value });
  });

  return select;
}

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";

  const cardTop = document.createElement("div");
  cardTop.className = "task-card-top";

  const project = document.createElement("span");
  project.className = "project-tag";
  project.textContent = task.project;

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const editButton = document.createElement("button");
  editButton.className = "card-action";
  editButton.type = "button";
  editButton.setAttribute("aria-label", `Edit ${task.title}`);
  editButton.title = "Edit task";
  editButton.textContent = "✎";
  editButton.addEventListener("click", () => openTaskDialog(task));

  const deleteButton = document.createElement("button");
  deleteButton.className = "card-action";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete ${task.title}`);
  deleteButton.title = "Delete task";
  deleteButton.textContent = "×";
  deleteButton.addEventListener("click", () => deleteTask(task.id));

  actions.append(editButton, deleteButton);
  cardTop.append(project, actions);

  const title = document.createElement("h4");
  title.className = "task-card-title";
  title.textContent = task.title;

  const cardMeta = document.createElement("div");
  cardMeta.className = "task-card-meta";

  const dueDate = document.createElement("span");
  dueDate.className = `due-date${isTaskOverdue(task) ? " is-overdue" : ""}`;
  dueDate.textContent = task.dueDate
    ? `${isTaskOverdue(task) ? "Overdue · " : ""}${formatDueDate(task.dueDate)}`
    : "No due date";

  const priority = document.createElement("span");
  priority.className = `priority-tag priority-${task.priority}`;
  priority.textContent = PRIORITY_LABELS[task.priority];

  cardMeta.append(dueDate, priority);

  const status = createStatusSelect(task);
  card.append(cardTop, title, cardMeta, status);
  return card;
}

function renderBoard(filteredTasks) {
  STATUSES.forEach(status => {
    const column = document.getElementById(`column-${status}`);
    const columnTasks = filteredTasks.filter(task => task.status === status);
    column.replaceChildren();

    document.getElementById(`count-${status}`).textContent = columnTasks.length;

    if (columnTasks.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "column-empty";
      emptyMessage.textContent = "No tasks here";
      column.append(emptyMessage);
      return;
    }

    columnTasks.forEach(task => column.append(createTaskCard(task)));
  });
}

function renderDashboard() {
  renderProjectFilter();
  const filteredTasks = getFilteredTasks();
  renderBoard(filteredTasks);

  const total = tasks.length;
  const completed = tasks.filter(task => task.status === "completed").length;
  const inProgress = tasks.filter(task => task.status === "in-progress").length;
  const overdue = tasks.filter(isTaskOverdue).length;
  const pending = total - completed;

  document.getElementById("totalCount").textContent = total;
  document.getElementById("progressCount").textContent = inProgress;
  document.getElementById("completedCount").textContent = completed;
  document.getElementById("overdueCount").textContent = overdue;
  document.getElementById("taskSummary").textContent =
    `${pending} ${pending === 1 ? "task" : "tasks"} pending`;
  document.getElementById("boardTaskCount").textContent =
    `${filteredTasks.length} ${filteredTasks.length === 1 ? "task" : "tasks"}`;
  clearCompletedButton.disabled = completed === 0;
  renderWorkspacePages();
}

function showEmptyPage(container, heading, description) {
  const emptyState = document.createElement("div");
  emptyState.className = "empty-page-state";

  const title = document.createElement("h2");
  title.textContent = heading;
  const message = document.createElement("p");
  message.textContent = description;
  emptyState.append(title, message);
  container.replaceChildren(emptyState);
}

function renderProjects() {
  const projectsGrid = document.getElementById("projectsGrid");
  const projectNames = [...new Set(tasks.map(task => task.project))]
    .sort((first, second) => first.localeCompare(second));
  projectsGrid.replaceChildren();

  if (projectNames.length === 0) {
    showEmptyPage(projectsGrid, "No projects yet", "Create a task and assign it to a project to see that project here.");
    return;
  }

  projectNames.forEach(projectName => {
    const projectTasks = tasks.filter(task => task.project === projectName);
    const completed = projectTasks.filter(task => task.status === "completed").length;
    const projectCard = document.createElement("article");
    projectCard.className = "project-card";

    const title = document.createElement("h2");
    title.textContent = projectName;
    const count = document.createElement("p");
    count.textContent = `${projectTasks.length} ${projectTasks.length === 1 ? "task" : "tasks"}`;
    const progress = document.createElement("p");
    progress.textContent = `${completed} completed`;

    const openButton = document.createElement("button");
    openButton.className = "secondary-button";
    openButton.type = "button";
    openButton.textContent = "View tasks";
    openButton.addEventListener("click", () => {
      projectFilter.value = projectName;
      renderDashboard();
      setActiveView("my-tasks");
    });

    projectCard.append(title, count, progress, openButton);
    projectsGrid.append(projectCard);
  });
}

function renderCalendar() {
  const calendarList = document.getElementById("calendarList");
  const datedTasks = tasks
    .filter(task => task.dueDate)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate));
  calendarList.replaceChildren();

  if (datedTasks.length === 0) {
    showEmptyPage(calendarList, "No deadlines scheduled", "Add a due date to a task and it will appear here.");
    return;
  }

  datedTasks.forEach(task => {
    const row = document.createElement("article");
    row.className = "calendar-row";

    const date = document.createElement("span");
    date.className = `calendar-date${isTaskOverdue(task) ? " is-overdue" : ""}`;
    date.textContent = formatDueDate(task.dueDate);

    const details = document.createElement("div");
    details.className = "calendar-details";
    const title = document.createElement("h2");
    title.textContent = task.title;
    const project = document.createElement("p");
    project.textContent = `${task.project} · ${STATUS_LABELS[task.status]}`;
    details.append(title, project);

    const editButton = document.createElement("button");
    editButton.className = "secondary-button";
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => openTaskDialog(task));

    row.append(date, details, editButton);
    calendarList.append(row);
  });
}

function renderAnalytics() {
  const analyticsGrid = document.getElementById("analyticsGrid");
  analyticsGrid.replaceChildren();
  const total = tasks.length;

  STATUSES.forEach(status => {
    const count = tasks.filter(task => task.status === status).length;
    const row = document.createElement("div");
    row.className = "analytics-row";

    const label = document.createElement("span");
    label.textContent = STATUS_LABELS[status];
    const track = document.createElement("div");
    track.className = "analytics-track";
    const bar = document.createElement("span");
    bar.className = "analytics-bar";
    bar.style.width = `${total ? Math.round((count / total) * 100) : 0}%`;
    track.append(bar);
    const value = document.createElement("strong");
    value.textContent = count;
    row.append(label, track, value);
    analyticsGrid.append(row);
  });

  const priorityHeading = document.createElement("h2");
  priorityHeading.className = "analytics-subheading";
  priorityHeading.textContent = "Priority breakdown";
  analyticsGrid.append(priorityHeading);

  PRIORITIES.forEach(priority => {
    const count = tasks.filter(task => task.priority === priority).length;
    const row = document.createElement("p");
    row.className = "priority-breakdown";
    row.textContent = `${PRIORITY_LABELS[priority]} priority: ${count}`;
    analyticsGrid.append(row);
  });
}

function formatActivityDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function renderActivity() {
  const activityList = document.getElementById("activityList");
  activityList.replaceChildren();

  if (activities.length === 0) {
    showEmptyPage(activityList, "No recent activity", "Task updates will appear here as you work.");
    return;
  }

  activities.forEach(activity => {
    const item = document.createElement("article");
    item.className = "activity-item";

    const marker = document.createElement("span");
    marker.className = "activity-marker";
    const details = document.createElement("div");
    details.className = "activity-details";
    const action = document.createElement("strong");
    action.textContent = activity.action;
    const task = document.createElement("p");
    task.textContent = `${activity.title} · ${activity.project}`;
    details.append(action, task);

    const date = document.createElement("time");
    date.textContent = formatActivityDate(activity.date);
    date.dateTime = activity.date;
    item.append(marker, details, date);
    activityList.append(item);
  });
}

function renderWorkspacePages() {
  renderProjects();
  renderCalendar();
  renderAnalytics();
  renderActivity();
}

function setActiveView(view) {
  const showDashboard = view === "dashboard";
  overviewSection.hidden = !(showDashboard || view === "overview");
  boardSection.hidden = !(showDashboard || view === "my-tasks" || view === "tasks");

  document.querySelectorAll("[data-page]").forEach(page => {
    page.hidden = page.dataset.page !== view;
  });
  navLinks.forEach(link => {
    link.classList.toggle("active", link.dataset.view === view);
  });

  if (view === "projects") renderProjects();
  if (view === "calendar") renderCalendar();
  if (view === "analytics") renderAnalytics();
  if (view === "activity") renderActivity();
}

function openTaskDialog(task = null) {
  editingTaskId = task ? task.id : null;
  taskForm.reset();
  taskError.hidden = true;
  taskInput.removeAttribute("aria-invalid");

  document.getElementById("dialogTitle").textContent = task ? "Edit task" : "Create a task";
  document.getElementById("saveTaskButton").textContent = task ? "Save changes" : "Create task";
  taskInput.value = task ? task.title : "";
  projectInput.value = task ? task.project : "";
  dueDateInput.value = task ? task.dueDate : "";
  priorityInput.value = task ? task.priority : "medium";
  statusInput.value = task ? task.status : "todo";

  taskDialog.showModal();
  taskInput.focus();
}

function closeTaskDialog() {
  taskDialog.close();
}

function updateTask(id, changes) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;

  const updatedTask = { ...task, ...changes };
  const action = changes.status && changes.status !== task.status
    ? `Moved to ${STATUS_LABELS[changes.status]}`
    : "Updated task";
  recordActivity(action, updatedTask);
  tasks = tasks.map(item => item.id === id ? updatedTask : item);
  saveTasks();
  renderDashboard();
}

function deleteTask(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;

  recordActivity("Deleted task", task);
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderDashboard();
}

function handleTaskSubmit(event) {
  event.preventDefault();
  const title = taskInput.value.trim();

  if (!title) {
    taskError.hidden = false;
    taskInput.setAttribute("aria-invalid", "true");
    taskInput.focus();
    return;
  }

  const taskData = {
    title,
    project: projectInput.value.trim() || "General",
    dueDate: dueDateInput.value,
    priority: priorityInput.value,
    status: statusInput.value
  };

  if (editingTaskId) {
    updateTask(editingTaskId, taskData);
  } else {
    tasks.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...taskData,
      createdAt: new Date().toISOString()
    });
    recordActivity("Created task", tasks[0]);
    saveTasks();
    renderDashboard();
  }

  closeTaskDialog();
}

createTaskButton.addEventListener("click", () => openTaskDialog());
document.getElementById("closeDialog").addEventListener("click", closeTaskDialog);
document.getElementById("cancelDialog").addEventListener("click", closeTaskDialog);
taskForm.addEventListener("submit", handleTaskSubmit);
document.getElementById("exportTasksButton").addEventListener("click", () => {
  const exportFile = new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(exportFile);
  const downloadLink = document.createElement("a");
  downloadLink.href = downloadUrl;
  downloadLink.download = "taskflow-tasks.json";
  downloadLink.click();
  URL.revokeObjectURL(downloadUrl);
});

taskDialog.addEventListener("close", () => {
  taskForm.reset();
  taskError.hidden = true;
  taskInput.removeAttribute("aria-invalid");
  editingTaskId = null;
});

document.querySelector(".brand").addEventListener("click", event => {
  event.preventDefault();
  setActiveView("dashboard");
});

taskInput.addEventListener("input", () => {
  if (taskInput.value.trim()) {
    taskError.hidden = true;
    taskInput.removeAttribute("aria-invalid");
  }
});

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  renderDashboard();
});

projectFilter.addEventListener("change", renderDashboard);
priorityFilter.addEventListener("change", renderDashboard);

clearCompletedButton.addEventListener("click", () => {
  const completedTasks = tasks.filter(task => task.status === "completed");
  if (completedTasks.length > 0) {
    recordActivity(`Cleared ${completedTasks.length} completed tasks`, {
      title: "Completed tasks",
      project: "Workspace"
    });
  }
  tasks = tasks.filter(task => task.status !== "completed");
  saveTasks();
  renderDashboard();
});

navLinks.forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    setActiveView(link.dataset.view);
  });
});

renderDashboard();
setActiveView("dashboard");
