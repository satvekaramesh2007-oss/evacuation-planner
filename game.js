
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelText = document.getElementById("level");
const scoreText = document.getElementById("score");
const timerText = document.getElementById("timer");
const rescuedText = document.getElementById("rescued");
const resourcesText = document.getElementById("resources");
const message = document.getElementById("message");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const nextBtn = document.getElementById("nextBtn");

const TILE = 50;
const COLS = 16;
const ROWS = 10;

let level = 1;
let score = 0;
let time = 90;
let resources = 5;

let gameStarted = false;
let gameOver = false;
let gameWon = false;

let selectedCivilian = null;
let civilians = [];
let safeZones = [];
let fires = [];
let walls = [];
let switches = [];
let gates = [];

let lastTime = 0;
let timerAccumulator = 0;

function createCivilian(x, y) {
    return {
        x,
        y,
        radius: 12,
        route: [],
        rescued: false,
        moving: false,
        speed: 90
    };
}

function setupLevel() {

    civilians = [];
    safeZones = [];
    fires = [];
    walls = [];
    switches = [];
    gates = [];

    selectedCivilian = null;

    if (level === 1) {

        civilians = [
            createCivilian(75, 75),
            createCivilian(75, 175),
            createCivilian(75, 275),
            createCivilian(175, 75),
            createCivilian(175, 175)
        ];

        safeZones = [
            { x: 700, y: 400, radius: 35 }
        ];

        fires = [
            { x: 400, y: 150, radius: 30 },
            { x: 550, y: 300, radius: 30 }
        ];

        walls = [
            { x: 300, y: 50, w: 50, h: 100 },
            { x: 450, y: 200, w: 100, h: 50 }
        ];

    } else {

        civilians = [
            createCivilian(75, 75),
            createCivilian(75, 175),
            createCivilian(75, 275),
            createCivilian(175, 75),
            createCivilian(175, 175),
            createCivilian(175, 275)
        ];

        safeZones = [
            { x: 700, y: 100, radius: 35 },
            { x: 700, y: 400, radius: 35 }
        ];

        fires = [
            { x: 300, y: 200, radius: 35 },
            { x: 500, y: 300, radius: 35 },
            { x: 550, y: 100, radius: 30 }
        ];

        walls = [
            { x: 250, y: 100, w: 50, h: 150 },
            { x: 400, y: 300, w: 100, h: 50 },
            { x: 550, y: 200, w: 50, h: 100 }
        ];

        switches = [
            { x: 350, y: 400, activated: false }
        ];

        gates = [
            { x: 450, y: 100, w: 50, h: 50, open: false }
        ];

        resources = 3;
    }

    updateHUD();
}

function updateHUD() {

    levelText.textContent = level;
    scoreText.textContent = score;
    timerText.textContent = time;

    const rescued = civilians.filter(c => c.rescued).length;

    rescuedText.textContent =
        rescued + "/" + civilians.length;

    resourcesText.textContent = resources;
}

function drawMap() {
// Draw game map background
ctx.fillStyle = "#263746";
ctx.fillRect(0, 0, canvas.width, canvas.height);

// Draw map grid
ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
ctx.lineWidth = 1;

const gridSize = 40;

for (let x = 0; x <= canvas.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
}

for (let y = 0; y <= canvas.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
}

    // Road grid

    ctx.strokeStyle = "#465d70";
    ctx.lineWidth = 2;

    for (let x = 0; x <= canvas.width; x += TILE) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y <= canvas.height; y += TILE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Buildings / blocked roads

    walls.forEach(wall => {

        ctx.fillStyle = "#17212b";
        ctx.fillRect(
            wall.x,
            wall.y,
            wall.w,
            wall.h
        );

        ctx.strokeStyle = "#64748b";
        ctx.strokeRect(
            wall.x,
            wall.y,
            wall.w,
            wall.h
        );
    });

    // Fires

    fires.forEach(fire => {

        ctx.fillStyle = "#e74c3c";
        ctx.beginPath();
        ctx.arc(
            fire.x,
            fire.y,
            fire.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#ffb347";
        ctx.beginPath();
        ctx.arc(
            fire.x,
            fire.y,
            fire.radius / 2,
            0,
            Math.PI * 2
        );
        ctx.fill();
    });

    // Safe zones

    safeZones.forEach(zone => {

        ctx.fillStyle = "#20bf6b";
        ctx.beginPath();
        ctx.arc(
            zone.x,
            zone.y,
            zone.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.fillText("SAFE", zone.x, zone.y + 4);
    });

    // Switches

    switches.forEach(sw => {

        ctx.fillStyle = sw.activated ? "#2ecc71" : "#f1c40f";

        ctx.fillRect(
            sw.x - 15,
            sw.y - 15,
            30,
            30
        );

        ctx.fillStyle = "#17212b";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";
        ctx.fillText("SW", sw.x, sw.y + 4);
    });

    // Gates

    gates.forEach(gate => {

        ctx.fillStyle = gate.open ? "#2ecc71" : "#8e44ad";

        ctx.fillRect(
            gate.x,
            gate.y,
            gate.w,
            gate.h
        );

        ctx.fillStyle = "white";
        ctx.font = "11px Arial";
        ctx.textAlign = "center";
        ctx.fillText(
            gate.open ? "OPEN" : "GATE",
            gate.x + gate.w / 2,
            gate.y + gate.h / 2 + 4
        );
    });
}

function drawRoutes() {

    civilians.forEach(civilian => {

        if (civilian.route.length === 0) return;

        ctx.beginPath();
        ctx.moveTo(civilian.x, civilian.y);

        civilian.route.forEach(point => {
            ctx.lineTo(point.x, point.y);
        });

        ctx.strokeStyle = "#f1c40f";
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.stroke();
    });
}


function drawCivilians() {

    civilians.forEach(civilian => {

        if (civilian.rescued) return;

        // Character shadow
        ctx.beginPath();
        ctx.arc(
            civilian.x,
            civilian.y + 3,
            civilian.radius,
            0,
            Math.PI * 2
        );
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.fill();

        // Character body
        ctx.beginPath();
        ctx.arc(
            civilian.x,
            civilian.y,
            civilian.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            civilian === selectedCivilian
                ? "#f1c40f"
                : "#3498db";

        ctx.fill();

        // Character border
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Character face
        ctx.fillStyle = "#ffffff";

        // Left eye
        ctx.beginPath();
        ctx.arc(
            civilian.x - 4,
            civilian.y - 3,
            1.5,
            0,
            Math.PI * 2
        );
        ctx.fill();

        // Right eye
        ctx.beginPath();
        ctx.arc(
            civilian.x + 4,
            civilian.y - 3,
            1.5,
            0,
            Math.PI * 2
        );
        ctx.fill();

        // Smile
        ctx.beginPath();
        ctx.arc(
            civilian.x,
            civilian.y + 1,
            4,
            0.2,
            Math.PI - 0.2
        );
        ctx.strokeStyle = "white";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Civilian label
        ctx.fillStyle = "white";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            "CIVILIAN",
            civilian.x,
            civilian.y + 27
        );
    });
}


function drawGame() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawMap();
    drawRoutes();
    drawCivilians();
}

function distance(a, b) {

    return Math.hypot(
        a.x - b.x,
        a.y - b.y
    );
}

function isBlocked(x, y) {

    for (const wall of walls) {

        if (
            x > wall.x - 12 &&
            x < wall.x + wall.w + 12 &&
            y > wall.y - 12 &&
            y < wall.y + wall.h + 12
        ) {
            return true;
        }
    }

    for (const gate of gates) {

        if (
            !gate.open &&
            x > gate.x - 12 &&
            x < gate.x + gate.w + 12 &&
            y > gate.y - 12 &&
            y < gate.y + gate.h + 12
        ) {
            return true;
        }
    }

    for (const fire of fires) {

        if (
            Math.hypot(
                x - fire.x,
                y - fire.y
            ) < fire.radius + 12
        ) {
            return true;
        }
    }

    return false;
}

function routeIsSafe(civilian, point) {

    const from = {
        x: civilian.x,
        y: civilian.y
    };

    const steps = Math.ceil(distance(from, point) / 5);

    for (let i = 1; i <= steps; i++) {

        const ratio = i / steps;

        const x = from.x + (point.x - from.x) * ratio;
        const y = from.y + (point.y - from.y) * ratio;

        if (isBlocked(x, y)) {
            return false;
        }
    }

    return true;
}

function handleClick(event) {

    if (!gameStarted || gameOver) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    // Select civilian

    for (const civilian of civilians) {

        if (
            !civilian.rescued &&
            distance(civilian, { x, y }) < 25
        ) {

            selectedCivilian = civilian;

            message.textContent =
                "Civilian selected! Click a safe road destination.";

            return;
        }
    }

    if (!selectedCivilian) return;

    // Activate switches in level 2

    for (const sw of switches) {

        if (
            !sw.activated &&
            distance(sw, { x, y }) < 25
        ) {

            sw.activated = true;

            gates.forEach(gate => {
                gate.open = true;
            });

            message.textContent =
                "Switch activated! Gate is now open.";

            drawGame();
            return;
        }
    }

    // Assign route

    if (
        x < 15 ||
        x > canvas.width - 15 ||
        y < 15 ||
        y > canvas.height - 15
    ) return;

    if (isBlocked(x, y)) {

        message.textContent =
            "Danger! Choose another road.";

        return;
    }

    if (resources <= 0 && level === 2) {

        message.textContent =
            "No resources remaining!";

        return;
    }

    if (!routeIsSafe(selectedCivilian, { x, y })) {

        message.textContent =
            "Route blocked! Choose a safer destination.";

        return;
    }

    selectedCivilian.route = [
        ...selectedCivilian.route,
        { x, y }
    ];

    selectedCivilian.moving = true;

    if (level === 2) {
        resources--;
    }

    selectedCivilian = null;

    updateHUD();
    drawGame();

    message.textContent =
        "Route assigned successfully!";
}

function moveCivilians(delta) {

    civilians.forEach(civilian => {

        if (
            !civilian.moving ||
            civilian.rescued ||
            civilian.route.length === 0
        ) return;

        const target = civilian.route[0];

        const dx = target.x - civilian.x;
        const dy = target.y - civilian.y;

        const dist = Math.hypot(dx, dy);

        if (dist < 4) {

            civilian.x = target.x;
            civilian.y = target.y;

            civilian.route.shift();

            if (civilian.route.length === 0) {
                civilian.moving = false;
            }

            return;
        }

        const step = Math.min(
            civilian.speed * delta,
            dist
        );

        const nextX = civilian.x + dx / dist * step;
        const nextY = civilian.y + dy / dist * step;

        if (isBlocked(nextX, nextY)) {

            civilian.route = [];
            civilian.moving = false;

            message.textContent =
                "Route blocked! Plan another route.";

            return;
        }

        civilian.x = nextX;
        civilian.y = nextY;

        // Switch activation

        switches.forEach(sw => {

            if (
                !sw.activated &&
                distance(civilian, sw) < 20
            ) {

                sw.activated = true;

                gates.forEach(gate => {
                    gate.open = true;
                });

                message.textContent =
                    "Switch activated! Gate opened.";
            }
        });

        // Safe zone check

        safeZones.forEach(zone => {

            if (distance(civilian, zone) < zone.radius) {

                civilian.rescued = true;
                civilian.moving = false;
                civilian.route = [];

                score += 100;

                updateHUD();
            }
        });
    });

    const rescued = civilians.filter(c => c.rescued).length;

    if (rescued === civilians.length) {

        winGame();
    }
}

function winGame() {

    gameOver = true;
    gameWon = true;
    gameStarted = false;

    score += time * 5;

    updateHUD();

    if (level === 1) {

        message.textContent =
            "LEVEL 1 COMPLETED! Click Next Level.";

        nextBtn.disabled = false;

    } else {

        message.textContent =
            "CONGRATULATIONS! ALL LEVELS COMPLETED!";
    }
}

function loseGame(reason) {

    gameOver = true;
    gameStarted = false;

    message.textContent = reason;

    nextBtn.disabled = true;
}

function updateTimer(delta) {

    timerAccumulator += delta;

    while (timerAccumulator >= 1) {

        timerAccumulator--;

        time--;

        updateHUD();

        if (time <= 0) {

            time = 0;

            loseGame("TIME OVER! Mission failed.");

            return;
        }
    }
}

function gameLoop(timestamp) {

    const delta = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    if (gameStarted && !gameOver) {

        updateTimer(delta);
        moveCivilians(delta);
    }

    drawGame();

    requestAnimationFrame(gameLoop);
}

function startGame() {

    if (gameOver) return;

    gameStarted = true;

    message.textContent =
        "Mission started! Rescue all civilians.";

    startBtn.disabled = true;

    lastTime = performance.now();
}

function restartGame() {

    score = 0;
    time = 90;
    resources = 5;

    gameStarted = false;
    gameOver = false;
    gameWon = false;

    timerAccumulator = 0;

    startBtn.disabled = false;
    nextBtn.disabled = true;

    setupLevel();

    message.textContent =
        "Game restarted! Press Start Game.";

    drawGame();
}

function nextLevel() {

    if (level !== 1 || !gameWon) return;

    level = 2;
    time = 120;
    resources = 3;

    gameStarted = false;
    gameOver = false;
    gameWon = false;

    startBtn.disabled = false;
    nextBtn.disabled = true;

    setupLevel();

    message.textContent =
        "Level 2! Activate switches and rescue everyone.";

    drawGame();
}

canvas.addEventListener("click", handleClick);

startBtn.addEventListener("click", startGame);

restartBtn.addEventListener("click", restartGame);

nextBtn.addEventListener("click", nextLevel);

setupLevel();

drawGame();

requestAnimationFrame(gameLoop);
