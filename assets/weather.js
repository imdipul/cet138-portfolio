// Optional seven-day Sunderland forecast.
(() => {
  'use strict';
  const forecast = document.getElementById('forecast');
  if (!forecast) return;
  forecast.className = 'forecast';
  forecast.innerHTML = `
    <div class="forecast-head">
      <div><h3>Sunderland forecast</h3><p>See the next seven days of temperatures and rain chances.</p></div>
      <button class="btn-quiet" type="button">Check forecast</button>
    </div>
    <p class="forecast-status" role="status"></p>
    <ol class="forecast-days" aria-label="Seven-day forecast" hidden></ol>
    <p class="forecast-credit" hidden>Forecast supplied by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.</p>`;
  const button = forecast.querySelector('button');
  const status = forecast.querySelector('[role=status]');
  const days = forecast.querySelector('ol');
  const credit = forecast.querySelector('.forecast-credit');
  const dates = new Intl.DateTimeFormat('en-GB', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'});
  function describe(code) {
    if (code === 0) return 'Clear';
    if (code <= 2) return 'Some cloud';
    if (code === 3) return 'Overcast';
    if (code <= 48) return 'Fog';
    if (code <= 57) return 'Drizzle';
    if (code <= 67) return 'Rain';
    if (code <= 77) return 'Snow';
    if (code <= 82) return 'Showers';
    if (code <= 86) return 'Snow showers';
    return 'Thunderstorms';
  }

  const url = 'https://api.open-meteo.com/v1/forecast?latitude=54.906&longitude=-1.382&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=Europe%2FLondon&forecast_days=7';
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Checking the forecast…';
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch(url, {signal:abort.signal, credentials:'omit', referrerPolicy:'no-referrer'});
      if (!response.ok) throw new Error('Forecast unavailable');
      const {daily} = await response.json();
      if (!Array.isArray(daily?.time) || daily.time.length !== 7) throw new Error('Forecast incomplete');
      const rows = daily.time.map((date, i) => {
        const high = daily.temperature_2m_max[i];
        const low = daily.temperature_2m_min[i];
        const rain = daily.precipitation_probability_max[i];
        const code = daily.weather_code[i];
        if (![high, low, rain, code].every(Number.isFinite)) throw new Error('Forecast values missing');
        const item = document.createElement('li');
        const time = document.createElement('time');
        time.dateTime = date;
        time.textContent = dates.format(new Date(date + 'T12:00:00Z')).replace(',', '');
        const temperature = document.createElement('strong');
        temperature.textContent = Math.round(high) + '° / ' + Math.round(low) + '° C';
        temperature.setAttribute('aria-label', 'High ' + Math.round(high) + ', low ' + Math.round(low) + ' degrees Celsius');
        const detail = document.createElement('span');
        detail.textContent = describe(code);
        const chance = document.createElement('small');
        chance.textContent = rain + '% rain';
        item.append(time, temperature, detail, chance);
        return item;
      });
      days.replaceChildren(...rows);
      days.hidden = credit.hidden = false;
      button.textContent = 'Refresh forecast';
      status.textContent = 'Seven-day forecast loaded.';
    } catch {
      status.textContent = days.hidden
        ? 'The forecast is unavailable. Check your connection and try again.'
        : 'Could not refresh. The last forecast is still shown.';
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
    }
  });
})();
