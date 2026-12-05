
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
const CIVILIAN_RADIUS = 12;
const MAX_RESOURCES = 6;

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

// SOUND EFFECTS
let audioContext = null;

function playSound(type) {
    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const soundSettings = {
            click: { frequency: 500, duration: 0.08 },
            rescue: { frequency: 850, duration: 0.25 },
            switch: { frequency: 650, duration: 0.3 },
            win: { frequency: 1000, duration: 0.6 },
            lose: { frequency: 180, duration: 0.6 }
        };

        const sound = soundSettings[type];
        if (!sound) return;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.type = "sine";

        oscillator.frequency.setValueAtTime(
            sound.frequency,
            audioContext.currentTime
        );

        gain.gain.setValueAtTime(0.2, audioContext.currentTime);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + sound.duration
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + sound.duration);

    } catch (error) {
        console.warn("Sound playback unavailable:", error);
    }
}

function createCivilian(x, y) {
    return {
        x,
        y,
        radius: CIVILIAN_RADIUS,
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

        resources = 5;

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
            {
                x: 350,
                y: 400,
                activated: false,
                label: "MAIN SWITCH"
            }
        ];

        gates = [
            {
                x: 450,
                y: 100,
                w: 50,
                h: 50,
                open: false,
                label: "MAIN GATE"
            }
        ];

        resources = 4;
    }

    updateHUD();
}

function updateHUD() {
    levelText.textContent = level;
    scoreText.textContent = score.toLocaleString();

    const minutes = Math.floor(time / 60);
    const seconds = time % 60;

    timerText.textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");

    const rescued = civilians.filter(
        civilian => civilian.rescued
    ).length;

    rescuedText.textContent =
        rescued + "/" + civilians.length;

    resourcesText.textContent =
        level === 2
            ? resources + "/" + MAX_RESOURCES
            : resources;

    resourcesText.style.color =
        resources <= 1 ? "#e74c3c" : "#2ecc71";
}

function useResource() {
    if (resources <= 0) {
        message.textContent =
            "No resources remaining! Rescue a civilian to recover one resource.";
        return false;
    }

    resources--;
    updateHUD();

    return true;
}

function recoverResource() {
    const previousResources = resources;

    resources = Math.min(
        resources + 1,
        MAX_RESOURCES
    );

    updateHUD();

    if (resources > previousResources) {
        message.textContent =
            "Resource recovered! +1 resource. Current resources: " +
            resources + "/" + MAX_RESOURCES;
    }
}

function drawEnvironmentStatus() {
    if (level !== 2) return;

    const panelX = canvas.width - 190;
    const panelY = canvas.height - 92;

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(panelX, panelY, 180, 82);

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX, panelY, 180, 82);

    const switchActive = switches.some(sw => sw.activated);
    const gateOpen = gates.length > 0 &&
        gates.every(gate => gate.open);

    ctx.textAlign = "left";
    ctx.font = "bold 11px Arial";
    ctx.fillStyle = "white";
    ctx.fillText("MISSION STATUS", panelX + 10, panelY + 15);

    ctx.font = "11px Arial";
    ctx.fillStyle = switchActive ? "#2ecc71" : "#f1c40f";

    ctx.fillText(
        "Switch: " + (switchActive ? "ACTIVATED" : "INACTIVE"),
        panelX + 10,
        panelY + 33
    );

    ctx.fillStyle = gateOpen ? "#2ecc71" : "#e74c3c";

    ctx.fillText(
        "Gate: " + (gateOpen ? "OPEN" : "CLOSED"),
        panelX + 10,
        panelY + 49
    );

    ctx.fillStyle =
        resources <= 1 ? "#e74c3c" : "#2ecc71";

    ctx.fillText(
        "Resources: " + resources + "/" + MAX_RESOURCES,
        panelX + 10,
        panelY + 66
    );
}

function drawMap() {
    ctx.fillStyle = "#263746";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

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

    walls.forEach(wall => {
        ctx.fillStyle = "#17212b";
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

        ctx.strokeStyle = "#64748b";
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    });

    fires.forEach(fire => {
        ctx.fillStyle = "#e74c3c";
        ctx.beginPath();
        ctx.arc(fire.x, fire.y, fire.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffb347";
        ctx.beginPath();
        ctx.arc(fire.x, fire.y, fire.radius / 2, 0, Math.PI * 2);
        ctx.fill();
    });

    safeZones.forEach((zone, index) => {
        ctx.fillStyle = "#20bf6b";
        ctx.beginPath();
        ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "white";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.fillText("SAFE", zone.x, zone.y + 4);

        if (level === 2) {
            ctx.font = "10px Arial";
            ctx.fillText("ZONE " + (index + 1), zone.x, zone.y + 18);
        }
    });

    switches.forEach(sw => {
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 23, 0, Math.PI * 2);

        ctx.fillStyle = sw.activated
            ? "rgba(46, 204, 113, 0.2)"
            : "rgba(241, 196, 15, 0.2)";

        ctx.fill();

        ctx.fillStyle = sw.activated ? "#2ecc71" : "#f1c40f";
        ctx.fillRect(sw.x - 15, sw.y - 15, 30, 30);

        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.strokeRect(sw.x - 15, sw.y - 15, 30, 30);

        ctx.fillStyle = "#17212b";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";
        ctx.fillText("SW", sw.x, sw.y + 4);

        ctx.fillStyle = "white";
        ctx.font = "bold 10px Arial";

        ctx.fillText(
            sw.activated ? "ACTIVATED" : "SWITCH",
            sw.x,
            sw.y + 29
        );
    });

    gates.forEach(gate => {
        ctx.fillStyle = gate.open ? "#2ecc71" : "#8e44ad";
        ctx.fillRect(gate.x, gate.y, gate.w, gate.h);

        ctx.strokeStyle = gate.open ? "#a7f3d0" : "#d8b4fe";
        ctx.lineWidth = 2;
        ctx.strokeRect(gate.x, gate.y, gate.w, gate.h);

        ctx.fillStyle = "white";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            gate.open ? "OPEN" : "CLOSED",
            gate.x + gate.w / 2,
            gate.y + gate.h / 2 + 4
        );
    });

    drawEnvironmentStatus();
}

function drawRoutes() {
    civilians.forEach(civilian => {
        if (civilian.route.length === 0 || civilian.rescued) return;

        ctx.beginPath();
        ctx.moveTo(civilian.x, civilian.y);

        civilian.route.forEach(point => {
            ctx.lineTo(point.x, point.y);
        });

        ctx.strokeStyle = "#f1c40f";
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.setLineDash([]);

        const destination = civilian.route[civilian.route.length - 1];

        ctx.beginPath();
        ctx.arc(destination.x, destination.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#f1c40f";
        ctx.fill();
    });
}

function drawCivilians() {
    civilians.forEach(civilian => {
        if (civilian.rescued) return;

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

        ctx.beginPath();
        ctx.arc(
            civilian.x,
            civilian.y,
            civilian.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            civilian === selectedCivilian ? "#f1c40f" : "#3498db";

        ctx.fill();

        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(civilian.x - 4, civilian.y - 3, 1.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(civilian.x + 4, civilian.y - 3, 1.5, 0, Math.PI * 2);
        ctx.fill();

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

        ctx.fillStyle = "white";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";
        ctx.fillText("CIVILIAN", civilian.x, civilian.y + 27);
    });
}

function drawEndScreen() {
    if (!gameOver) return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const panelWidth = 390;
    const panelHeight = 190;

    const panelX = (canvas.width - panelWidth) / 2;
    const panelY = (canvas.height - panelHeight) / 2;

    ctx.fillStyle = "#17212b";
    ctx.fillRect(panelX, panelY, panelWidth, panelHeight);

    ctx.strokeStyle = gameWon ? "#2ecc71" : "#e74c3c";
    ctx.lineWidth = 3;
    ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

    ctx.textAlign = "center";

    ctx.fillStyle = gameWon ? "#2ecc71" : "#e74c3c";
    ctx.font = "bold 30px Arial";

    ctx.fillText(
        gameWon ? "MISSION SUCCESS!" : "GAME OVER",
        canvas.width / 2,
        panelY + 55
    );

    ctx.fillStyle = "white";
    ctx.font = "bold 17px Arial";

    ctx.fillText(
        gameWon
            ? (level === 1 ? "Level 1 Completed!" : "All Levels Completed!")
            : "Mission Failed!",
        canvas.width / 2,
        panelY + 95
    );

    ctx.font = "14px Arial";
    ctx.fillStyle = "#cbd5e1";

    ctx.fillText(
        "Final Score: " + score.toLocaleString(),
        canvas.width / 2,
        panelY + 128
    );

    ctx.fillText(
        gameWon
            ? "Click Next Level or Restart to play again."
            : "Click Restart to try again.",
        canvas.width / 2,
        panelY + 158
    );
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawMap();
    drawRoutes();
    drawCivilians();
    drawEndScreen();
}

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

function circleIntersectsRectangle(x, y, radius, rectangle) {
    const closestX = Math.max(
        rectangle.x,
        Math.min(x, rectangle.x + rectangle.w)
    );

    const closestY = Math.max(
        rectangle.y,
        Math.min(y, rectangle.y + rectangle.h)
    );

    const dx = x - closestX;
    const dy = y - closestY;

    return dx * dx + dy * dy < radius * radius;
}

function isBlocked(x, y) {
    const radius = CIVILIAN_RADIUS;

    if (
        x - radius < 0 ||
        x + radius > canvas.width ||
        y - radius < 0 ||
        y + radius > canvas.height
    ) {
        return true;
    }

    for (const wall of walls) {
        if (circleIntersectsRectangle(x, y, radius, wall)) {
            return true;
        }
    }

    for (const gate of gates) {
        if (
            !gate.open &&
            circleIntersectsRectangle(x, y, radius, gate)
        ) {
            return true;
        }
    }

    for (const fire of fires) {
        const dx = x - fire.x;
        const dy = y - fire.y;
        const minimumDistance = radius + fire.radius;

        if (
            dx * dx + dy * dy <
            minimumDistance * minimumDistance
        ) {
            return true;
        }
    }

    return false;
}

function getGridCell(x, y) {
    const col = Math.round((x - TILE / 2) / TILE);
    const row = Math.round((y - TILE / 2) / TILE);

    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
        return null;
    }

    return { col, row };
}

function getCellPosition(cell) {
    return {
        x: cell.col * TILE + TILE / 2,
        y: cell.row * TILE + TILE / 2
    };
}

function cellKey(cell) {
    return cell.col + "," + cell.row;
}

function isSameCell(a, b) {
    return a.col === b.col && a.row === b.row;
}

function segmentIsSafe(start, end) {
    const steps = Math.max(1, Math.ceil(distance(start, end) / 5));

    for (let i = 1; i <= steps; i++) {
        const ratio = i / steps;
        const x = start.x + (end.x - start.x) * ratio;
        const y = start.y + (end.y - start.y) * ratio;

        if (isBlocked(x, y)) {
            return false;
        }
    }

    return true;
}

function findPath(civilian, destination) {
    const startCell = getGridCell(civilian.x, civilian.y);
    const goalCell = getGridCell(destination.x, destination.y);

    if (!startCell || !goalCell) return null;

    const startPosition = getCellPosition(startCell);
    const goalPosition = getCellPosition(goalCell);

    if (
        isBlocked(startPosition.x, startPosition.y) ||
        isBlocked(goalPosition.x, goalPosition.y)
    ) {
        return null;
    }

    if (!segmentIsSafe(civilian, startPosition)) return null;
    if (!segmentIsSafe(goalPosition, destination)) return null;

    const openSet = [startCell];
    const cameFrom = new Map();
    const gScore = new Map();
    const fScore = new Map();

    gScore.set(cellKey(startCell), 0);

    fScore.set(
        cellKey(startCell),
        Math.abs(startCell.col - goalCell.col) +
        Math.abs(startCell.row - goalCell.row)
    );

    const directions = [
        { col: 0, row: -1 },
        { col: 0, row: 1 },
        { col: -1, row: 0 },
        { col: 1, row: 0 }
    ];

    while (openSet.length > 0) {
        let bestIndex = 0;

        for (let i = 1; i < openSet.length; i++) {
            const currentScore = fScore.get(cellKey(openSet[i])) ?? Infinity;
            const bestScore = fScore.get(cellKey(openSet[bestIndex])) ?? Infinity;

            if (currentScore < bestScore) {
                bestIndex = i;
            }
        }

        const current = openSet.splice(bestIndex, 1)[0];

        if (isSameCell(current, goalCell)) {
            const path = [];
            let key = cellKey(current);

            while (cameFrom.has(key)) {
                const cellParts = key.split(",");

                path.unshift(
                    getCellPosition({
                        col: Number(cellParts[0]),
                        row: Number(cellParts[1])
                    })
                );

                key = cellKey(cameFrom.get(key));
            }

            path.push(destination);
            return path;
        }

        for (const direction of directions) {
            const neighbor = {
                col: current.col + direction.col,
                row: current.row + direction.row
            };

            if (
                neighbor.col < 0 ||
                neighbor.col >= COLS ||
                neighbor.row < 0 ||
                neighbor.row >= ROWS
            ) {
                continue;
            }

            const neighborPosition = getCellPosition(neighbor);
            const currentPosition = getCellPosition(current);

            if (
                isBlocked(neighborPosition.x, neighborPosition.y) ||
                !segmentIsSafe(currentPosition, neighborPosition)
            ) {
                continue;
            }

            const currentKey = cellKey(current);
            const neighborKey = cellKey(neighbor);

            const tentativeGScore =
                (gScore.get(currentKey) ?? Infinity) + 1;

            if (
                tentativeGScore <
                (gScore.get(neighborKey) ?? Infinity)
            ) {
                cameFrom.set(neighborKey, current);
                gScore.set(neighborKey, tentativeGScore);

                const heuristic =
                    Math.abs(neighbor.col - goalCell.col) +
                    Math.abs(neighbor.row - goalCell.row);

                fScore.set(neighborKey, tentativeGScore + heuristic);

                if (!openSet.some(cell => isSameCell(cell, neighbor))) {
                    openSet.push(neighbor);
                }
            }
        }
    }

    return null;
}

function activateSwitch(sw) {
    if (sw.activated || gameOver) return;

    sw.activated = true;

    gates.forEach(gate => {
        gate.open = true;
    });

    playSound("switch");

    updateHUD();
    drawGame();

    message.textContent =
        "Switch activated! Gate opened successfully.";
}

function handleClick(event) {
    if (!gameStarted || gameOver) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    for (const civilian of civilians) {
        if (
            !civilian.rescued &&
            distance(civilian, { x, y }) < 25
        ) {
            selectedCivilian = civilian;

            message.textContent =
                "Civilian selected! Click a safe destination.";

            drawGame();
            return;
        }
    }

    for (const sw of switches) {
        if (
            !sw.activated &&
            distance(sw, { x, y }) < 25
        ) {
            activateSwitch(sw);
            return;
        }
    }

    if (!selectedCivilian) return;

    if (isBlocked(x, y)) {
        message.textContent =
            "Danger! Choose a safe destination.";
        return;
    }

    if (level === 2 && resources <= 0) {
        message.textContent =
            "No resources remaining! Rescue a moving civilian to recover one resource.";
        return;
    }

    const path = findPath(selectedCivilian, { x, y });

    if (!path || path.length === 0) {
        message.textContent =
            "No safe route found! Choose another destination.";
        return;
    }

    if (level === 2 && !useResource()) {
        return;
    }

    selectedCivilian.route = path;
    selectedCivilian.moving = true;
    selectedCivilian = null;

    updateHUD();
    drawGame();

    message.textContent =
        level === 2
            ? "Route planned! 1 resource used. Rescue civilians to recover resources."
            : "Safe route planned successfully!";
}

function moveCivilians(delta) {
    civilians.forEach(civilian => {
        if (
            !civilian.moving ||
            civilian.rescued ||
            civilian.route.length === 0
        ) {
            return;
        }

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

        const movementSpeed = civilian.speed * delta;
        const step = Math.min(movementSpeed, dist);

        const nextX = civilian.x + (dx / dist) * step;
        const nextY = civilian.y + (dy / dist) * step;

        if (isBlocked(nextX, nextY)) {
            civilian.route = [];
            civilian.moving = false;

            message.textContent =
                "Route blocked! Please plan another route.";

            return;
        }

        civilian.x = nextX;
        civilian.y = nextY;

        switches.forEach(sw => {
            if (
                !sw.activated &&
                distance(civilian, sw) < 20
            ) {
                activateSwitch(sw);
            }
        });

        for (const zone of safeZones) {
            const rescueDistance = distance(civilian, zone);

            if (
                !civilian.rescued &&
                rescueDistance <= zone.radius - civilian.radius
            ) {
                civilian.rescued = true;
                civilian.moving = false;
                civilian.route = [];

                civilian.x = zone.x;
                civilian.y = zone.y;

                const rescuePoints = level === 2 ? 200 : 150;
                score += rescuePoints;

                playSound("rescue");

                if (level === 2) {
                    recoverResource();
                }

                message.textContent =
                    `Civilian rescued! +${rescuePoints} points`;

                updateHUD();
                break;
            }
        }
    });

    const rescued = civilians.filter(
        civilian => civilian.rescued
    ).length;

    if (rescued === civilians.length) {
        winGame();
        return;
    }

    if (
        level === 2 &&
        resources <= 0 &&
        !civilians.some(civilian => civilian.moving && !civilian.rescued)
    ) {
        loseGame(
            "MISSION FAILED! No resources or active routes remaining. Restart and try again."
        );
    }
}

function winGame() {
    if (gameOver) return;

    gameOver = true;
    gameWon = true;
    gameStarted = false;
    selectedCivilian = null;

    civilians.forEach(civilian => {
        civilian.moving = false;
        civilian.route = [];
    });

    if (level === 1) {
        score += 250;

        message.textContent =
            "LEVEL 1 COMPLETED! +250 completion bonus! Click Next Level.";

        nextBtn.disabled = false;

    } else {
        score += 500;

        message.textContent =
            "LEVEL 2 COMPLETED! +500 completion bonus! Congratulations!";
    }

    score += time * 5;

    playSound("win");

    startBtn.disabled = true;

    updateHUD();
    drawGame();
}

function loseGame(reason) {
    if (gameOver) return;

    gameOver = true;
    gameWon = false;
    gameStarted = false;
    selectedCivilian = null;

    civilians.forEach(civilian => {
        civilian.moving = false;
        civilian.route = [];
    });

    playSound("lose");

    startBtn.disabled = true;
    nextBtn.disabled = true;

    message.textContent = reason;

    updateHUD();
    drawGame();
}

function updateTimer(delta) {
    timerAccumulator += delta;

    while (timerAccumulator >= 1) {
        timerAccumulator--;

        if (time > 0) {
            time--;
        }

        updateHUD();

        if (time <= 0) {
            time = 0;
            timerAccumulator = 0;

            updateHUD();

            loseGame("TIME OVER! Mission failed. Click Restart to try again.");
            return;
        }
    }
}

function gameLoop(timestamp) {
    const delta = lastTime
        ? Math.min((timestamp - lastTime) / 1000, 0.05)
        : 0;

    lastTime = timestamp;

    if (gameStarted && !gameOver) {
        updateTimer(delta);

        if (gameStarted && !gameOver) {
            moveCivilians(delta);
        }
    }

    drawGame();
    requestAnimationFrame(gameLoop);
}

function startGame() {
    if (gameOver) return;

    playSound("click");

    gameStarted = true;

    message.textContent =
        level === 1
            ? "Level 1 started! Rescue all 5 civilians."
            : "Level 2 started! Rescue all 6 civilians, activate the switch and manage your resources.";

    startBtn.disabled = true;
    lastTime = performance.now();
}

function restartGame() {
    playSound("click");

    level = 1;
    score = 0;
    time = 90;
    resources = 5;

    gameStarted = false;
    gameOver = false;
    gameWon = false;

    timerAccumulator = 0;
    lastTime = 0;

    startBtn.disabled = false;
    nextBtn.disabled = true;

    setupLevel();

    message.textContent =
        "Level 1: Rescue 5 civilians and reach the safe zone.";

    drawGame();
}

function nextLevel() {
    if (level !== 1 || !gameWon || !gameOver) return;

    playSound("click");

    level = 2;
    time = 120;
    resources = 4;

    gameStarted = false;
    gameOver = false;
    gameWon = false;

    timerAccumulator = 0;
    lastTime = 0;

    startBtn.disabled = false;
    nextBtn.disabled = true;

    setupLevel();

    message.textContent =
        "Level 2: Rescue 6 civilians, activate the switch and manage your resources.";

    drawGame();
}

canvas.addEventListener("click", handleClick);

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);
nextBtn.addEventListener("click", nextLevel);

setupLevel();

startBtn.disabled = false;
nextBtn.disabled = true;

message.textContent =
    "Level 1: Rescue 5 civilians, avoid fires and reach the safe zone.";

drawGame();

requestAnimationFrame(gameLoop);
