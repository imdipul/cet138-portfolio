(() => {
  const storageKey = 'dipul-cet138-project-tasks';
  const initialTasks = [
    { id: 'seed-1', title: 'Sketch the portfolio homepage', project: 'Portfolio', done: true },
    { id: 'seed-2', title: 'Test keyboard navigation on every demo', project: 'Portfolio', done: false },
    { id: 'seed-3', title: 'Write notes on HTTP status codes', project: 'Learning', done: false },
    { id: 'seed-4', title: 'Plan the next small JavaScript feature', project: 'Learning', done: false }
  ];
  const sampleJson = JSON.stringify([
    { id: 'sample-1', title: 'Check the mobile navigation', project: 'Portfolio', done: false },
    { id: 'sample-2', title: 'Review semantic page landmarks', project: 'Learning', done: true }
  ]);
  const list = document.querySelector('#task-list');
  const form = document.querySelector('#task-form');
  const titleInput = document.querySelector('#task-title');
  const projectInput = document.querySelector('#task-project');
  const searchInput = document.querySelector('#task-search');
  const feedback = document.querySelector('#feedback');
  const storageNote = document.querySelector('#storage-note');
  const asyncStatus = document.querySelector('#async-status');
  const filterButtons = [...document.querySelectorAll('.filter-button')];
  const loadButton = document.querySelector('#load-samples');
  const errorButton = document.querySelector('#simulate-error');
  const allowedProjects = ['Portfolio', 'Learning', 'Community'];
  let filter = 'all';
  let search = '';
  let isLoading = false;

  function isTask(value) {
    return value && typeof value.id === 'string' && typeof value.title === 'string'
      && value.title.trim().length >= 2 && value.title.length <= 80
      && allowedProjects.includes(value.project) && typeof value.done === 'boolean';
  }

  // Restore only well-formed records with unique IDs; otherwise use the examples.
  function loadSavedTasks() {
    let saved;
    try {
      saved = localStorage.getItem(storageKey);
    } catch (error) {
      storageNote.textContent = `Storage unavailable (${error.name}); changes stay in this page.`;
      return [...initialTasks];
    }
    if (!saved) {
      storageNote.textContent = 'Example tasks; changes will be saved here.';
      return [...initialTasks];
    }

    let parsed;
    try {
      parsed = JSON.parse(saved);
    } catch {
      storageNote.textContent = 'Saved JSON could not be parsed; examples restored.';
      return [...initialTasks];
    }

    const hasUniqueIds = Array.isArray(parsed) && new Set(parsed.map((task) => task?.id)).size === parsed.length;
    if (hasUniqueIds && parsed.every(isTask)) {
      storageNote.textContent = 'Restored from this browser';
      return parsed;
    }
    storageNote.textContent = 'Saved list did not match the task format; examples restored.';
    return [...initialTasks];
  }

  // Keep the list and its metrics derived from one source of truth.
  let state = loadSavedTasks();

  function saveTasks() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      storageNote.textContent = 'Saved in this browser';
    } catch (error) {
      storageNote.textContent = `Could not save (${error.name}); changes stay in this page.`;
    }
  }

  // Derive every displayed count from state instead of storing duplicate totals.
  function renderMetrics() {
    const totals = state.reduce((result, task) => {
      result.total += 1;
      result.active += Number(!task.done);
      result.complete += Number(task.done);
      return result;
    }, { total: 0, active: 0, complete: 0 });
    const percent = totals.total ? Math.round((totals.complete / totals.total) * 100) : 0;
    document.querySelector('#metric-total').textContent = String(totals.total);
    document.querySelector('#metric-active').textContent = String(totals.active);
    document.querySelector('#metric-done').textContent = String(totals.complete);
    document.querySelector('#metric-percent').textContent = `${percent}%`;
  }

  // Search and filters change the visible view, not the underlying task records.
  function getVisibleTasks() {
    return state.filter((task) => {
      const matchesFilter = filter === 'all' || (filter === 'done' ? task.done : !task.done);
      const matchesSearch = `${task.title} ${task.project}`.toLocaleLowerCase().includes(search);
      return matchesFilter && matchesSearch;
    });
  }

  function renderTasks() {
    const visibleTasks = getVisibleTasks();
    list.replaceChildren();
    if (visibleTasks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-state';
      empty.textContent = state.length === 0 ? 'Your project list is clear. Add a task or load the examples.' : 'No tasks match this view. Try another filter or search.';
      list.append(empty);
    } else {
      visibleTasks.forEach((task) => list.append(createTaskRow(task)));
    }
    document.querySelector('#visible-count').textContent = `${visibleTasks.length} of ${state.length} ${state.length === 1 ? 'task' : 'tasks'} shown`;
    renderMetrics();
  }

  // Build rows with DOM text nodes, then bind completion, delete, and undo actions.
  function createTaskRow(task) {
    const row = document.createElement('li');
    row.className = `task-row${task.done ? ' is-done' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.className = 'task-check';
    checkbox.type = 'checkbox';
    checkbox.checked = task.done;
    checkbox.dataset.id = task.id;
    checkbox.setAttribute('aria-label', `${task.done ? 'Reopen' : 'Complete'} ${task.title}`);
    checkbox.addEventListener('change', () => {
      state = state.map((item) => item.id === task.id ? { ...item, done: checkbox.checked } : item);
      saveTasks();
      renderTasks();
      // Re-rendering replaces the row, so return keyboard focus to the same task.
      [...list.querySelectorAll('.task-check')].find((box) => box.dataset.id === task.id)?.focus();
    });

    const copy = document.createElement('div');
    copy.className = 'task-copy';
    const name = document.createElement('span');
    name.className = 'task-title';
    name.textContent = task.title;
    const project = document.createElement('span');
    project.className = 'task-project';
    project.textContent = task.project;
    copy.append(name, project);

    const date = document.createElement('span');
    date.className = 'task-date';
    date.textContent = task.done ? 'Completed' : 'In progress';

    const remove = document.createElement('button');
    remove.className = 'delete-task';
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Delete ${task.title}`);
    remove.addEventListener('click', () => {
      state = state.filter((item) => item.id !== task.id);
      saveTasks();
      renderTasks();
      feedback.replaceChildren(document.createTextNode(`Removed “${task.title}”. `));
      const undo = document.createElement('button');
      undo.className = 'undo-button';
      undo.type = 'button';
      undo.textContent = 'Undo';
      undo.addEventListener('click', () => {
        state = [...state, task];
        saveTasks();
        renderTasks();
        feedback.textContent = `Restored “${task.title}”.`;
      }, { once: true });
      feedback.append(undo);
    });

    row.append(checkbox, copy, date, remove);
    return row;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = titleInput.value.trim();
    if (title.length < 2 || title.length > 80) {
      feedback.textContent = 'Enter a task between 2 and 80 characters.';
      titleInput.focus();
      return;
    }
    const project = projectInput.value;
    if (!allowedProjects.includes(project)) {
      feedback.textContent = 'Choose a project from the list.';
      projectInput.focus();
      return;
    }
    state.unshift({ id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, project, done: false });
    saveTasks();
    renderTasks();
    form.reset();
    titleInput.focus();
    feedback.textContent = `Added “${title}” to ${project}.`;
  });

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle('is-selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      renderTasks();
    });
  });

  searchInput.addEventListener('input', () => {
    search = searchInput.value.trim().toLocaleLowerCase();
    renderTasks();
  });

  document.querySelector('#reset-tasks').addEventListener('click', () => {
    if (!window.confirm('Restore the example list? Your current task list will be replaced.')) return;
    state = [...initialTasks];
    filter = 'all';
    search = '';
    searchInput.value = '';
    filterButtons.forEach((button) => {
      const selected = button.dataset.filter === 'all';
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    saveTasks();
    renderTasks();
    feedback.textContent = 'Example tasks restored.';
  });

  // Simulate latency and failures locally to exercise loading and cleanup states.
  async function simulateLoad(shouldFail) {
    if (isLoading) return;
    isLoading = true;
    list.setAttribute('aria-busy', 'true');
    loadButton.disabled = true;
    errorButton.disabled = true;
    asyncStatus.className = 'async-status is-loading';
    asyncStatus.textContent = 'Loading simulated JSON…';
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      if (shouldFail) throw new Error('The simulated endpoint returned HTTP 503.');
      const responseText = sampleJson;
      const samples = JSON.parse(responseText);
      if (!Array.isArray(samples) || !samples.every(isTask)) throw new Error('The sample response had an unexpected format.');
      const existingIds = new Set(state.map((task) => task.id));
      const newTasks = samples.filter((task) => !existingIds.has(task.id));
      state = [...newTasks, ...state];
      saveTasks();
      renderTasks();
      asyncStatus.className = 'async-status';
      asyncStatus.textContent = newTasks.length ? `Loaded ${newTasks.length} sample ${newTasks.length === 1 ? 'task' : 'tasks'} from simulated JSON.` : 'Those sample tasks are already in your list.';
    } catch (error) {
      asyncStatus.className = 'async-status is-error';
      asyncStatus.textContent = `Could not load sample tasks: ${error.message}`;
    } finally {
      isLoading = false;
      list.setAttribute('aria-busy', 'false');
      loadButton.disabled = false;
      errorButton.disabled = false;
    }
  }

  loadButton.addEventListener('click', () => simulateLoad(false));
  errorButton.addEventListener('click', () => simulateLoad(true));
  renderTasks();
})();
