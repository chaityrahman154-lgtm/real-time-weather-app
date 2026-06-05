# real-time-weather-app

A modern weather dashboard built with pure HTML, CSS, and JavaScript.

## Features

- **Live city search** using OpenWeather API
- **5-day forecast strip** with scrollable day cards, weather icons, high/low temperatures
- **Local city clock** updated every second using timezone offset
- **UV index + sunrise/sunset** displayed from API data
- **Search history** stores last 5 cities in `localStorage` with clickable quick reuse
- **Dynamic weather scenes** with CSS backgrounds for sunny, cloudy, rainy, stormy, and night
- **Animated weather effects** including sun glow, moon, rain, and lightning
- **Smooth stats reveal** with staggered flip animation
- **Separate HTML/CSS/JS** for a clean, real-world frontend structure

## Files

- `index.html` — main page markup
- `style.css` — responsive layout, animated scene styling, card designs
- `app.js` — weather fetch logic, local time, history, scene switching, favicon handling

## Run locally

1. Open `index.html` in your browser, or serve the folder with a local web server:
   - `python -m http.server 5500`
   - or use VS Code Live Server
2. Search for a city and wait for data to load.

## GitHub Pages deployment

To deploy to GitHub Pages:

1. Push this repository to GitHub.
2. In GitHub repo settings, enable Pages from the `main` branch root.
3. Your site will become available at `https://<username>.github.io/<repository>/`.

## Notes

- The app currently includes an OpenWeather API key in `app.js`.
- If you reuse this project, replace the key with your own OpenWeather API key.
- The browser requires internet access to fetch weather data.

## License

This project is provided as-is for learning and demonstration purposes.
