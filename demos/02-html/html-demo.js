(() => {
  const form = document.querySelector('#idea-form');
  const message = document.querySelector('#form-message');

  // Keep the example local: validate with the browser, then show a preview only.
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const title = String(formData.get('title')).trim();
    const priority = String(formData.get('priority'));
    // minlength counts spaces, so re-check the trimmed value.
    if (title.length < 3) {
      message.textContent = 'Enter a working title with at least 3 characters, not only spaces.';
      document.querySelector('#project-title').focus();
      return;
    }
    message.textContent = `Brief preview ready: “${title}” · ${priority} priority. Nothing was sent or saved.`;
  });
})();
