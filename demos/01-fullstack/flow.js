(() => {
  // These local scenarios illustrate API outcomes without sending network requests.
  const scenarios = {
    get: {
      method: 'GET', path: '/api/projects', headers: { Accept: 'application/json' }, body: null,
      detail: 'The client asks for project data. The API route reads the collection and returns JSON for the interface.',
      status: 200, statusText: 'OK', response: { projects: [{ id: 1, title: 'Portfolio refresh' }, { id: 2, title: 'Weather dashboard' }] }
    },
    post: {
      method: 'POST', path: '/api/projects', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer demo-token' },
      body: { title: 'Accessibility audit', status: 'planned' },
      detail: 'The API verifies the route and input, then creates a record. A real server would persist this in its database.',
      status: 201, statusText: 'Created', response: { id: 3, title: 'Accessibility audit', status: 'planned' }
    },
    invalid: {
      method: 'POST', path: '/api/projects', headers: { 'Content-Type': 'application/json' },
      body: { title: '', status: 'planned' },
      detail: 'Validation rejects the empty title before the database is changed. The API returns a client error with a useful message.',
      status: 400, statusText: 'Bad Request', response: { error: 'Project title is required.' }
    },
    unauthorized: {
      method: 'GET', path: '/api/projects/private', headers: { Accept: 'application/json' }, body: null,
      detail: 'The route requires a signed-in user. No valid authentication is present, so the API denies access.',
      status: 401, statusText: 'Unauthorized', response: { error: 'Authentication required.' }
    }
  };
  const stageDescriptions = [
    'A user action begins in the client. The UI collects an intent and prepares the request.',
    'The browser sends an HTTP method, path, headers and—when needed—a JSON body.',
    'The API matches a route, checks authentication and validates untrusted input.',
    'Only an approved operation reaches storage. Reads return records; writes change records.',
    'The server sends an HTTP status and a response body, commonly JSON.',
    'The client handles the result and updates the visible interface.'
  ];
  const scenarioSelect = document.querySelector('#scenario');
  const requestLine = document.querySelector('#request-line');
  const requestBody = document.querySelector('#request-body');
  const nextButton = document.querySelector('#next-step');
  const resetButton = document.querySelector('#reset-flow');
  const stageDetail = document.querySelector('#stage-detail');
  const responseOutput = document.querySelector('#response-output');
  const stepStatus = document.querySelector('#step-status');
  const steps = [...document.querySelectorAll('.flow-step')];
  let currentStep = -1;

  function selectedScenario() {
    return scenarios[scenarioSelect.value] || scenarios.get;
  }

  function updatePreview() {
    const scenario = selectedScenario();
    requestLine.textContent = `${scenario.method} ${scenario.path}`;
    requestBody.textContent = JSON.stringify({ headers: scenario.headers, body: scenario.body }, null, 2);
    reset();
  }

  // Restore the selected scenario's initial request and response state.
  function reset() {
    currentStep = -1;
    stageDetail.textContent = 'The browser UI starts an action. Select a scenario above to see the request shape.';
    steps.forEach((step) => {
      step.classList.remove('is-active', 'is-done', 'is-skipped');
    });
    steps[3].querySelector('small').textContent = 'Read / write';
    nextButton.disabled = false;
    nextButton.innerHTML = 'Start simulation <span aria-hidden="true">→</span>';
    stepStatus.textContent = 'Ready. Choose a request, then start the simulation.';
    responseOutput.textContent = `No response yet. The browser has not sent ${selectedScenario().method} ${selectedScenario().path}.`;
  }

  function formatHttpResponse(scenario) {
    return `HTTP/1.1 ${scenario.status} ${scenario.statusText}\nContent-Type: application/json\n\n${JSON.stringify(scenario.response, null, 2)}`;
  }

  // Advance one layer at a time; rejected requests visibly bypass the database.
  function advance() {
    if (currentStep >= steps.length - 1) return;
    currentStep += 1;
    const scenario = selectedScenario();
    steps.forEach((step, index) => {
      const skipped = index === 3 && scenario.status >= 400 && currentStep >= 3;
      step.classList.toggle('is-active', index === currentStep && !skipped);
      step.classList.toggle('is-done', index < currentStep && !skipped);
      step.classList.toggle('is-skipped', skipped);
    });
    stageDetail.textContent = stageDescriptions[currentStep];

    if (currentStep === 0) {
      responseOutput.textContent = `Client action started: ${scenario.method} ${scenario.path}.\nNo HTTP response yet; the request has not left the browser.`;
    } else if (currentStep === 1) {
      responseOutput.textContent = `Request sent: ${scenario.method} ${scenario.path}.\nWaiting for the API to route and process it…`;
    } else if (currentStep === 2) {
      stageDetail.textContent = scenario.detail;
      responseOutput.textContent = scenario.status >= 400
        ? `API rejected this request. Planned status: ${scenario.status} ${scenario.statusText}.\nThe response body appears at the response stage.`
        : 'API route accepted. The response is pending the database operation.';
    } else if (currentStep === 3 && scenario.status >= 400) {
      steps[3].querySelector('small').textContent = 'Not reached';
      stageDetail.textContent = 'The database is not changed because this request did not pass API checks.';
      responseOutput.textContent = `Database skipped. The API will return ${scenario.status} ${scenario.statusText}.\nResponse body is shown in the next step.`;
    } else if (currentStep === 3) {
      const action = scenario.method === 'GET' ? 'Database read completed.' : 'Database record created.';
      responseOutput.textContent = `${action}\nThe API is preparing an HTTP response.`;
    } else if (currentStep === 4) {
      responseOutput.textContent = formatHttpResponse(scenario);
    } else if (currentStep === 5) {
      const outcome = scenario.status < 400 ? 'Success shown in the interface.' : 'Error shown in the interface; no data was changed.';
      responseOutput.textContent = `UI update: ${outcome}\n\n${formatHttpResponse(scenario)}`;
      nextButton.disabled = true;
      nextButton.textContent = 'Simulation complete';
    }
    if (currentStep < steps.length - 1) {
      nextButton.innerHTML = `Next step <span aria-hidden="true">→</span>`;
    }
    const stepName = steps[currentStep].querySelector('strong').textContent;
    stepStatus.textContent = `Step ${currentStep + 1} of ${steps.length}: ${stepName}${currentStep === 3 && scenario.status >= 400 ? ' skipped; the API rejected the request' : ''}`;
  }

  scenarioSelect.addEventListener('change', updatePreview);
  nextButton.addEventListener('click', advance);
  resetButton.addEventListener('click', reset);
  updatePreview();
})();
