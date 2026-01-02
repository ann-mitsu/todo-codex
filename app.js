const STORAGE_KEY = "todo-atelier-v1";

const todoForm = document.getElementById("todoForm");
const todoList = document.getElementById("todoList");
const todoTemplate = document.getElementById("todoItemTemplate");
const meterFill = document.getElementById("meterFill");
const meterValue = document.getElementById("meterValue");
const filterButtons = document.querySelectorAll(".chip");
const editDialog = document.getElementById("editDialog");
const editTitle = document.getElementById("editTitle");
const editNote = document.getElementById("editNote");
const editDue = document.getElementById("editDue");
const editPriority = document.getElementById("editPriority");

const state = {
  todos: [],
  filter: "all",
  editingId: null,
  draggingId: null,
};

const priorityLabels = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH",
};

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}

function loadTodos() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return;
  try {
    state.todos = JSON.parse(stored);
  } catch (error) {
    console.warn("Failed to parse todos", error);
    state.todos = [];
  }
}

function createTodo(payload) {
  return {
    id: crypto.randomUUID(),
    title: payload.title.trim(),
    note: payload.note.trim(),
    due: payload.due || "",
    priority: payload.priority || "medium",
    done: false,
    createdAt: Date.now(),
  };
}

function filteredTodos() {
  if (state.filter === "open") {
    return state.todos.filter((todo) => !todo.done);
  }
  if (state.filter === "done") {
    return state.todos.filter((todo) => todo.done);
  }
  return state.todos;
}

function updateProgress() {
  const total = state.todos.length;
  const done = state.todos.filter((todo) => todo.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  meterFill.style.width = `${percent}%`;
  meterValue.textContent = `${percent}%`;
}

function renderTodos() {
  todoList.innerHTML = "";
  const todos = filteredTodos();

  if (todos.length === 0) {
    const empty = document.createElement("li");
    empty.className = "todo-card";
    empty.innerHTML =
      "<div class=\"content\"><div class=\"title\">まだタスクがありません</div><div class=\"note\">左のフォームから追加できます。</div></div>";
    todoList.appendChild(empty);
    updateProgress();
    return;
  }

  todos.forEach((todo, index) => {
    const node = todoTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = todo.id;
    node.style.animationDelay = `${index * 50}ms`;

    if (todo.done) node.classList.add("done");

    node.querySelector(".title").textContent = todo.title;
    node.querySelector(".note").textContent = todo.note || "メモなし";

    const dueLabel = todo.due
      ? `Due: ${new Date(todo.due).toLocaleDateString("ja-JP")}`
      : "No due";
    node.querySelector(".due").textContent = dueLabel;

    const priority = node.querySelector(".priority");
    priority.textContent = priorityLabels[todo.priority] || "MEDIUM";
    priority.classList.add(todo.priority);

    node.querySelector(".status").addEventListener("click", () => {
      todo.done = !todo.done;
      saveTodos();
      renderTodos();
    });

    node.querySelector(".delete").addEventListener("click", () => {
      state.todos = state.todos.filter((item) => item.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    node.querySelector(".edit").addEventListener("click", () => {
      openEditDialog(todo.id);
    });

    node.addEventListener("dblclick", () => {
      openEditDialog(todo.id);
    });

    attachDragHandlers(node, todo.id);
    todoList.appendChild(node);
  });

  updateProgress();
}

function openEditDialog(id) {
  const todo = state.todos.find((item) => item.id === id);
  if (!todo) return;
  state.editingId = id;
  editTitle.value = todo.title;
  editNote.value = todo.note;
  editDue.value = todo.due || "";
  editPriority.value = todo.priority;
  editDialog.showModal();
}

editDialog.addEventListener("close", () => {
  if (editDialog.returnValue !== "confirm") {
    state.editingId = null;
    return;
  }

  const todo = state.todos.find((item) => item.id === state.editingId);
  if (!todo) return;

  todo.title = editTitle.value.trim();
  todo.note = editNote.value.trim();
  todo.due = editDue.value;
  todo.priority = editPriority.value;
  state.editingId = null;
  saveTodos();
  renderTodos();
});

function attachDragHandlers(node, id) {
  node.addEventListener("dragstart", () => {
    state.draggingId = id;
    node.classList.add("dragging");
  });

  node.addEventListener("dragend", () => {
    state.draggingId = null;
    node.classList.remove("dragging");
  });

  node.addEventListener("dragover", (event) => {
    event.preventDefault();
    const targetId = node.dataset.id;
    if (!state.draggingId || targetId === state.draggingId) return;

    const visible = filteredTodos().map((todo) => todo.id);
    const fromIndex = visible.indexOf(state.draggingId);
    const toIndex = visible.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = visible.slice();
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const reorderMap = new Map();
    reordered.forEach((todoId, index) => {
      reorderMap.set(todoId, index);
    });

    state.todos.sort((a, b) => {
      const aIndex = reorderMap.has(a.id) ? reorderMap.get(a.id) : Number.MAX_SAFE_INTEGER;
      const bIndex = reorderMap.has(b.id) ? reorderMap.get(b.id) : Number.MAX_SAFE_INTEGER;
      return aIndex - bIndex;
    });

    saveTodos();
    renderTodos();
  });
}

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const payload = {
    title: document.getElementById("todoTitle").value,
    note: document.getElementById("todoNote").value,
    due: document.getElementById("todoDue").value,
    priority: document.getElementById("todoPriority").value,
  };

  if (!payload.title.trim()) return;
  state.todos.unshift(createTodo(payload));
  saveTodos();
  todoForm.reset();
  renderTodos();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    state.filter = button.dataset.filter;
    renderTodos();
  });
});

loadTodos();
renderTodos();
