(() => {
  const modal = document.querySelector('#opportunityModal');
  modal?.addEventListener('show.bs.modal', (event) => {
    // Use textContent so card-provided details are displayed as text, not markup.
    const trigger = event.relatedTarget;
    if (!(trigger instanceof HTMLElement)) return;
    const title = trigger.dataset.title || 'Opportunity details';
    const detail = trigger.dataset.detail || 'No details are available.';
    modal.querySelector('#modalTitle').textContent = title;
    modal.querySelector('#modalDetail').textContent = detail;
  });
})();
