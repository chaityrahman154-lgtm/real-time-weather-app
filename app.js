const API_KEY = "9f841ed3768f8f0572ebc332587187e7";
const WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";
const UV_URL = "https://api.openweathermap.org/data/2.5/uvi";

const elements = {
  searchForm: document.getElementById("search-form"),
  cityInput: document.getElementById("city-input"),
  location: document.getElementById("location"),
  localTime: document.getElementById("local-time"),
  weatherCondition: document.getElementById("weather-condition"),
  temperature: document.getElementById("temperature"),
  feelsLike: document.getElementById("feels-like"),
  weatherDescription: document.getElementById("weather-description"),
  extraSummary: document.getElementById("extra-summary"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  uvIndex: document.getElementById("uv-index"),
  sunTimes: document.getElementById("sun-times"),
  pressure: document.getElementById("pressure"),
  forecastStrip: document.getElementById("forecast-strip"),
  historyList: document.getElementById("history-list"),
  errorMessage: document.getElementById("error-message"),
  statsRow: document.getElementById("stats-row"),
  scene: document.getElementById("scene"),
};

let clockInterval = null;
let currentTimezoneOffset = 0;

function formatTime(date, opts = {}) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: opts.includeSeconds ? "2-digit" : undefined,
    hour12: false,
    timeZone: "UTC",
    ...opts,
  }).format(date);
}

function formatDay(timestamp, timezoneOffset = 0) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date((timestamp + timezoneOffset) * 1000));
}

function showError(message) {
  elements.errorMessage.textContent = message;
  setTimeout(() => {
    elements.errorMessage.textContent = "";
  }, 4000);
}

const faviconIcons = {
  sunny: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="12" fill="#FFD93D"/><path d="M32 4v8M32 52v8M4 32h8M52 32h8M11 11l5 5M48 48l5 5M11 53l5-5M48 11l5-5" stroke="#FFD93D" stroke-width="4" stroke-linecap="round"/></svg>')}`,
  cloudy: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M16 44h32a10 10 0 0 0 0-20 14 14 0 0 0-27.3-3.1A10 10 0 0 0 16 44z" fill="#d8e2ef" stroke="#b0bed9" stroke-width="2"/></svg>')}`,
  rainy: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M16 30h32a10 10 0 0 0 0-20 14 14 0 0 0-27.3-3.1A10 10 0 0 0 16 30z" fill="#cad7ea" stroke="#9fb4d0" stroke-width="2"/><path d="M24 38l-4 8M32 38l-4 8M40 38l-4 8" stroke="#86b3ff" stroke-width="4" stroke-linecap="round"/></svg>')}`,
  stormy: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M16 30h32a10 10 0 0 0 0-20 14 14 0 0 0-27.3-3.1A10 10 0 0 0 16 30z" fill="#b8c3d3" stroke="#8b9ab1" stroke-width="2"/><path d="M34 30l-6 12h8l-4 10" fill="#ffdc54" stroke="#faa72d" stroke-width="2"/></svg>')}`,
  night: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M38 10a14 14 0 0 0-17 18 12 12 0 1 1 17-18z" fill="#f8f2df"/><circle cx="28" cy="18" r="3" fill="#ece2bc"/></svg>')}`,
};

function setFavicon(theme) {
  const favicon = document.getElementById("favicon");
  if (!favicon) return;
  favicon.href = faviconIcons[theme] || faviconIcons.sunny;
}

function updateScene(weatherId, icon) {
  ["sunny", "cloudy", "rainy", "stormy", "night"].forEach((name) => elements.scene.classList.remove(name));

  const isNight = icon.endsWith("n");
  let sceneType = "cloudy";

  if (weatherId >= 200 && weatherId < 300) {
    sceneType = "stormy";
  } else if (weatherId >= 300 && weatherId < 600) {
    sceneType = "rainy";
  } else if (weatherId === 800) {
    sceneType = isNight ? "night" : "sunny";
  } else if (weatherId > 800) {
    sceneType = "cloudy";
  }

  if (isNight && weatherId !== 800) {
    elements.scene.classList.add("night");
  }

  elements.scene.classList.add(sceneType);
  setFavicon(sceneType === "night" ? "night" : sceneType);
}

function updateClock() {
  const now = Date.now();
  const localTime = new Date(now + currentTimezoneOffset * 1000);
  elements.localTime.textContent = formatTime(localTime, { includeSeconds: true });
}

function scheduleClock() {
  if (clockInterval) clearInterval(clockInterval);
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
}

function setStatsReveal() {
  elements.statsRow.classList.remove("reveal");
  void elements.statsRow.offsetWidth;
  elements.statsRow.classList.add("reveal");
}

function buildForecastList(forecastList, timezoneOffset, currentTimestamp) {
  elements.forecastStrip.innerHTML = "";
  const todayKey = new Date((currentTimestamp + timezoneOffset) * 1000).toISOString().slice(0, 10);
  const dailyMap = new Map();

  forecastList.forEach((entry) => {
    const localDate = new Date((entry.dt + timezoneOffset) * 1000);
    const dayKey = localDate.toISOString().slice(0, 10);
    if (dayKey === todayKey) return;

    const existing = dailyMap.get(dayKey);
    if (!existing) {
      dailyMap.set(dayKey, {
        dt: entry.dt,
        temp_min: entry.main.temp_min,
        temp_max: entry.main.temp_max,
        icon: entry.weather[0].icon,
        description: entry.weather[0].description,
      });
      return;
    }

    existing.temp_min = Math.min(existing.temp_min, entry.main.temp_min);
    existing.temp_max = Math.max(existing.temp_max, entry.main.temp_max);
    if (entry.dt_txt.endsWith("12:00:00") || entry.dt_txt.endsWith("15:00:00")) {
      existing.icon = entry.weather[0].icon;
      existing.description = entry.weather[0].description;
    }
  });

  Array.from(dailyMap.values()).slice(0, 5).forEach((day) => {
    const item = document.createElement("article");
    item.className = "forecast-card";
    item.innerHTML = `
      <p class="forecast-day">${formatDay(day.dt, timezoneOffset)}</p>
      <img class="forecast-icon" src="https://openweathermap.org/img/wn/${day.icon}@4x.png" alt="${day.description}" loading="lazy">
      <div class="forecast-values">
        <p class="forecast-temp">${Math.round(day.temp_max)}°</p>
        <p class="forecast-temp" style="opacity:.7">${Math.round(day.temp_min)}°</p>
      </div>
    `;
    elements.forecastStrip.appendChild(item);
  });
}

function saveCityHistory(city) {
  const history = JSON.parse(localStorage.getItem("weather_history") || "[]");
  const normalized = city.trim();
  const existingIndex = history.findIndex((item) => item.toLowerCase() === normalized.toLowerCase());
  if (existingIndex !== -1) history.splice(existingIndex, 1);
  history.unshift(normalized);
  if (history.length > 5) history.pop();
  localStorage.setItem("weather_history", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("weather_history") || "[]");
  elements.historyList.innerHTML = history.length
    ? history.map((city) => `<button class="history-button" type="button" data-city="${city}">${city}</button>`).join("")
    : `<span style="color:rgba(255,255,255,0.7);">No recent searches yet.</span>`;
}

function showWeatherDetails(city, weatherInfo, uvInfo, forecastList) {
  elements.location.textContent = `${city}, ${weatherInfo.sys.country}`;
  elements.weatherCondition.textContent = weatherInfo.weather[0].main;
  elements.temperature.textContent = `${Math.round(weatherInfo.main.temp)}°`;
  elements.feelsLike.textContent = `Feels like ${Math.round(weatherInfo.main.feels_like)}°`;
  elements.weatherDescription.textContent = weatherInfo.weather[0].description.replace(/\b\w/g, (char) => char.toUpperCase());
  elements.extraSummary.textContent = `Humidity, UV index, sunrise, sunset and pressure are refreshed live.`;
  elements.humidity.textContent = `${weatherInfo.main.humidity}%`;
  elements.wind.textContent = `${Math.round(weatherInfo.wind.speed * 3.6)} km/h`;
  elements.uvIndex.textContent = uvInfo?.value ? uvInfo.value.toFixed(1) : "--";
  elements.pressure.textContent = `${weatherInfo.main.pressure} hPa`;
  elements.sunTimes.textContent = `${formatTime(new Date((weatherInfo.sys.sunrise + currentTimezoneOffset) * 1000))} / ${formatTime(new Date((weatherInfo.sys.sunset + currentTimezoneOffset) * 1000))}`;
  buildForecastList(forecastList, currentTimezoneOffset, weatherInfo.dt);
  setStatsReveal();
}

async function fetchWeatherData(city) {
  try {
    elements.errorMessage.textContent = "";
    const [weatherResponse, forecastResponse] = await Promise.all([
      fetch(`${WEATHER_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
      fetch(`${FORECAST_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
    ]);

    if (!weatherResponse.ok) {
      throw new Error("City not found. Please check the spelling and try again.");
    }
    if (!forecastResponse.ok) {
      throw new Error("Unable to fetch forecast data.");
    }

    const weatherInfo = await weatherResponse.json();
    const forecastInfo = await forecastResponse.json();
    const uvResponse = await fetch(`${UV_URL}?lat=${weatherInfo.coord.lat}&lon=${weatherInfo.coord.lon}&appid=${API_KEY}`);
    const uvInfo = uvResponse.ok ? await uvResponse.json() : null;

    currentTimezoneOffset = weatherInfo.timezone;
    updateScene(weatherInfo.weather[0].id, weatherInfo.weather[0].icon);
    scheduleClock();
    showWeatherDetails(city, weatherInfo, uvInfo, forecastInfo.list);
    saveCityHistory(city);
  } catch (error) {
    showError(error.message || "Something went wrong while fetching weather.");
  }
}

elements.searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = elements.cityInput.value.trim();
  if (city) fetchWeatherData(city);
});

elements.historyList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-city]");
  if (!button) return;
  fetchWeatherData(button.dataset.city);
});

window.addEventListener("DOMContentLoaded", () => {
  renderHistory();
  const history = JSON.parse(localStorage.getItem("weather_history") || "[]");
  if (history && history.length) {
    fetchWeatherData(history[0]);
  }
});
