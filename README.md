# Waiting Room Clicker / Игра-кликер в зону ожидания

**Live demo:** https://girls.impulsekb.ru

A browser-based idle clicker game designed for the waiting area of a children's sports center. Players train virtual athletes, unlock upgrades, collect bonuses, and level up — all in a colorful, mobile-friendly interface with no backend required.

---

Браузерная idle-кликер игра для зоны ожидания детского спортивного центра. Тренируй виртуальных спортсменов, открывай улучшения, собирай бонусы — без серверной части, работает прямо в браузере.

## Features / Возможности

- **Idle clicker mechanics** — tap to earn points, buy upgrades, auto-earn over time
- **Upgrade tree** — unlockable training improvements
- **Achievements** — milestone rewards
- **Animations & particles** — smooth Phaser 3 game engine
- **Mobile-friendly** — responsive layout, touch support
- **Zero backend** — pure client-side, deploy as static files
- **Offline capable** — works without internet after first load

## Tech Stack

- **Game engine:** Phaser 3
- **Language:** Vanilla JS (ES6+)
- **Rendering:** Canvas 2D

## Deploy

No build step required — just serve the files:

```bash
# Any static file server
npx serve .

# Or with Python
python -m http.server 8080

# Or copy to nginx/Apache web root
```

Open `index.html` in a browser.

## Structure

```
index.html      — entry point, loads Phaser and game modules
module 2.js     — GameScene: main game loop, rendering, input
module 3.js     — upgrade logic, achievements, idle calculations
```
