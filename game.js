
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

/* =========================
   SCORE + HUD SYSTEM
========================= */

function updateHUD() {
    levelText.textContent = level;

    // Format large scores with commas.
    scoreText.textContent = score.toLocaleString();

    timerText.textContent = time;

    const rescued = civilians.filter(
        civilian => civilian.rescued
    ).length;

    rescuedText.textContent =
        rescued + "/" + civilians.length;

    resourcesText.textContent = resources;

    // Show current game progress in browser console.
    console.log(
        `Level: ${level} | Score: ${score} | Rescued: ${rescued}/${civilians.length}`
    );
}

function drawMap() {
    ctx.fillStyle = "#263746";
    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    ctx.strokeStyle =
        "rgba(255, 255, 255, 0.08)";

    ctx.lineWidth = 1;

    const gridSize = 40;

    for (
        let x = 0;
        x <= canvas.width;
        x += gridSize
    ) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (
        let y = 0;
        y <= canvas.height;
        y += gridSize
    ) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    ctx.strokeStyle = "#465d70";
    ctx.lineWidth = 2;

    for (
        let x = 0;
        x <= canvas.width;
        x += TILE
    ) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (
        let y = 0;
        y <= canvas.height;
        y += TILE
    ) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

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

        ctx.fillText(
            "SAFE",
            zone.x,
            zone.y + 4
        );
    });

    switches.forEach(sw => {
        ctx.fillStyle =
            sw.activated
                ? "#2ecc71"
                : "#f1c40f";

        ctx.fillRect(
            sw.x - 15,
            sw.y - 15,
            30,
            30
        );

        ctx.fillStyle = "#17212b";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            "SW",
            sw.x,
            sw.y + 4
        );
    });

    gates.forEach(gate => {
        ctx.fillStyle =
            gate.open
                ? "#2ecc71"
                : "#8e44ad";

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
        if (
            civilian.route.length === 0 ||
            civilian.rescued
        ) {
            return;
        }

        ctx.beginPath();

        ctx.moveTo(
            civilian.x,
            civilian.y
        );

        civilian.route.forEach(point => {
            ctx.lineTo(
                point.x,
                point.y
            );
        });

        ctx.strokeStyle = "#f1c40f";
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";

        ctx.setLineDash([8, 5]);
        ctx.stroke();

        ctx.setLineDash([]);

        const destination =
            civilian.route[
                civilian.route.length - 1
            ];

        ctx.beginPath();

        ctx.arc(
            destination.x,
            destination.y,
            5,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#f1c40f";
        ctx.fill();
    });
}

function drawCivilians() {
    civilians.forEach(civilian => {
        if (civilian.rescued) {
            return;
        }

        // Shadow
        ctx.beginPath();

        ctx.arc(
            civilian.x,
            civilian.y + 3,
            civilian.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            "rgba(0, 0, 0, 0.3)";

        ctx.fill();

        // Civilian body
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

        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Eyes
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(
            civilian.x - 4,
            civilian.y - 3,
            1.5,
            0,
            Math.PI * 2
        );
        ctx.fill();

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

        // Label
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
    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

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

// Find the closest point on a rectangle to a circle's centre.
function circleIntersectsRectangle(
    x,
    y,
    radius,
    rectangle
) {
    const closestX = Math.max(
        rectangle.x,
        Math.min(
            x,
            rectangle.x + rectangle.w
        )
    );

    const closestY = Math.max(
        rectangle.y,
        Math.min(
            y,
            rectangle.y + rectangle.h
        )
    );

    const dx = x - closestX;
    const dy = y - closestY;

    return (
        dx * dx + dy * dy <
        radius * radius
    );
}

// Improved collision detection for civilians.
function isBlocked(x, y) {
    const radius = CIVILIAN_RADIUS;

    // Canvas boundary collision.
    if (
        x - radius < 0 ||
        x + radius > canvas.width ||
        y - radius < 0 ||
        y + radius > canvas.height
    ) {
        return true;
    }

    // Wall collision.
    for (const wall of walls) {
        if (
            circleIntersectsRectangle(
                x,
                y,
                radius,
                wall
            )
        ) {
            return true;
        }
    }

    // Closed gate collision.
    for (const gate of gates) {
        if (
            !gate.open &&
            circleIntersectsRectangle(
                x,
                y,
                radius,
                gate
            )
        ) {
            return true;
        }
    }

    // Fire collision.
    for (const fire of fires) {
        const dx = x - fire.x;
        const dy = y - fire.y;

        const minimumDistance =
            radius + fire.radius;

        if (
            dx * dx + dy * dy <
            minimumDistance * minimumDistance
        ) {
            return true;
        }
    }

    return false;
}

// Convert a map position into a grid cell.
function getGridCell(x, y) {
    const col = Math.round(
        (x - TILE / 2) / TILE
    );

    const row = Math.round(
        (y - TILE / 2) / TILE
    );

    if (
        col < 0 ||
        col >= COLS ||
        row < 0 ||
        row >= ROWS
    ) {
        return null;
    }

    return {
        col,
        row
    };
}

// Convert a grid cell into its centre position.
function getCellPosition(cell) {
    return {
        x: cell.col * TILE + TILE / 2,
        y: cell.row * TILE + TILE / 2
    };
}

function cellKey(cell) {
    return (
        cell.col +
        "," +
        cell.row
    );
}

function isSameCell(a, b) {
    return (
        a.col === b.col &&
        a.row === b.row
    );
}

// Check whether a straight movement segment is safe.
function segmentIsSafe(start, end) {
    const steps = Math.max(
        1,
        Math.ceil(
            distance(start, end) / 5
        )
    );

    for (
        let i = 1;
        i <= steps;
        i++
    ) {
        const ratio = i / steps;

        const x =
            start.x +
            (end.x - start.x) * ratio;

        const y =
            start.y +
            (end.y - start.y) * ratio;

        if (isBlocked(x, y)) {
            return false;
        }
    }

    return true;
}

// A* pathfinding: finds a safe route around obstacles.
function findPath(
    civilian,
    destination
) {
    const startCell =
        getGridCell(
            civilian.x,
            civilian.y
        );

    const goalCell =
        getGridCell(
            destination.x,
            destination.y
        );

    if (!startCell || !goalCell) {
        return null;
    }

    const startPosition =
        getCellPosition(startCell);

    const goalPosition =
        getCellPosition(goalCell);

    if (
        isBlocked(
            startPosition.x,
            startPosition.y
        ) ||
        isBlocked(
            goalPosition.x,
            goalPosition.y
        )
    ) {
        return null;
    }

    if (
        !segmentIsSafe(
            civilian,
            startPosition
        )
    ) {
        return null;
    }

    if (
        !segmentIsSafe(
            goalPosition,
            destination
        )
    ) {
        return null;
    }

    const openSet = [startCell];

    const cameFrom = new Map();

    const gScore = new Map();
    const fScore = new Map();

    gScore.set(
        cellKey(startCell),
        0
    );

    fScore.set(
        cellKey(startCell),
        Math.abs(
            startCell.col -
            goalCell.col
        ) +
        Math.abs(
            startCell.row -
            goalCell.row
        )
    );

    const directions = [
        {
            col: 0,
            row: -1
        },
        {
            col: 0,
            row: 1
        },
        {
            col: -1,
            row: 0
        },
        {
            col: 1,
            row: 0
        }
    ];

    while (openSet.length > 0) {
        let bestIndex = 0;

        for (
            let i = 1;
            i < openSet.length;
            i++
        ) {
            const currentScore =
                fScore.get(
                    cellKey(openSet[i])
                ) ?? Infinity;

            const bestScore =
                fScore.get(
                    cellKey(
                        openSet[bestIndex]
                    )
                ) ?? Infinity;

            if (
                currentScore <
                bestScore
            ) {
                bestIndex = i;
            }
        }

        const current =
            openSet.splice(
                bestIndex,
                1
            )[0];

        if (
            isSameCell(
                current,
                goalCell
            )
        ) {
            const path = [];

            let key =
                cellKey(current);

            while (
                cameFrom.has(key)
            ) {
                const cellParts =
                    key.split(",");

                path.unshift(
                    getCellPosition({
                        col: Number(
                            cellParts[0]
                        ),
                        row: Number(
                            cellParts[1]
                        )
                    })
                );

                key =
                    cellKey(
                        cameFrom.get(key)
                    );
            }

            path.push(destination);

            return path;
        }

        for (
            const direction
            of directions
        ) {
            const neighbor = {
                col:
                    current.col +
                    direction.col,

                row:
                    current.row +
                    direction.row
            };

            if (
                neighbor.col < 0 ||
                neighbor.col >= COLS ||
                neighbor.row < 0 ||
                neighbor.row >= ROWS
            ) {
                continue;
            }

            const neighborPosition =
                getCellPosition(
                    neighbor
                );

            const currentPosition =
                getCellPosition(
                    current
                );

            if (
                isBlocked(
                    neighborPosition.x,
                    neighborPosition.y
                ) ||
                !segmentIsSafe(
                    currentPosition,
                    neighborPosition
                )
            ) {
                continue;
            }

            const currentKey =
                cellKey(current);

            const neighborKey =
                cellKey(neighbor);

            const tentativeGScore =
                (
                    gScore.get(
                        currentKey
                    ) ?? Infinity
                ) + 1;

            if (
                tentativeGScore <
                (
                    gScore.get(
                        neighborKey
                    ) ?? Infinity
                )
            ) {
                cameFrom.set(
                    neighborKey,
                    current
                );

                gScore.set(
                    neighborKey,
                    tentativeGScore
                );

                const heuristic =
                    Math.abs(
                        neighbor.col -
                        goalCell.col
                    ) +
                    Math.abs(
                        neighbor.row -
                        goalCell.row
                    );

                fScore.set(
                    neighborKey,
                    tentativeGScore +
                    heuristic
                );

                if (
                    !openSet.some(
                        cell =>
                            isSameCell(
                                cell,
                                neighbor
                            )
                    )
                ) {
                    openSet.push(
                        neighbor
                    );
                }
            }
        }
    }

    return null;
}

function handleClick(event) {
    if (
        !gameStarted ||
        gameOver
    ) {
        return;
    }

    const rect =
        canvas.getBoundingClientRect();

    const scaleX =
        canvas.width /
        rect.width;

    const scaleY =
        canvas.height /
        rect.height;

    const x =
        (event.clientX -
            rect.left) *
        scaleX;

    const y =
        (event.clientY -
            rect.top) *
        scaleY;

    // Select civilian.
    for (
        const civilian
        of civilians
    ) {
        if (
            !civilian.rescued &&
            distance(
                civilian,
                { x, y }
            ) < 25
        ) {
            selectedCivilian =
                civilian;

            message.textContent =
                "Civilian selected! Click a destination for automatic route planning.";

            drawGame();

            return;
        }
    }

    // Activate switches.
    for (
        const sw
        of switches
    ) {
        if (
            !sw.activated &&
            distance(
                sw,
                { x, y }
            ) < 25
        ) {
            sw.activated = true;

            gates.forEach(
                gate => {
                    gate.open = true;
                }
            );

            message.textContent =
                "Switch activated! Gate is now open.";

            drawGame();

            return;
        }
    }

    if (!selectedCivilian) {
        return;
    }

    if (isBlocked(x, y)) {
        message.textContent =
            "Danger! Choose a safe destination.";

        return;
    }

    if (
        level === 2 &&
        resources <= 0
    ) {
        message.textContent =
            "No resources remaining!";

        return;
    }

    const path =
        findPath(
            selectedCivilian,
            { x, y }
        );

    if (
        !path ||
        path.length === 0
    ) {
        message.textContent =
            "No safe route found! Choose another destination.";

        return;
    }

    selectedCivilian.route =
        path;

    selectedCivilian.moving =
        true;

    if (level === 2) {
        resources--;
    }

    selectedCivilian = null;

    updateHUD();
    drawGame();

    message.textContent =
        "Safe route planned successfully!";
}

function moveCivilians(delta) {
    civilians.forEach(
        civilian => {
            if (
                !civilian.moving ||
                civilian.rescued ||
                civilian.route.length === 0
            ) {
                return;
            }

            const target =
                civilian.route[0];

            const dx =
                target.x -
                civilian.x;

            const dy =
                target.y -
                civilian.y;

            const dist =
                Math.hypot(dx, dy);

            if (dist < 4) {
                civilian.x =
                    target.x;

                civilian.y =
                    target.y;

                civilian.route.shift();

                if (
                    civilian.route.length === 0
                ) {
                    civilian.moving = false;
                }

                return;
            }

            const movementSpeed =
                civilian.speed *
                delta;

            const step =
                Math.min(
                    movementSpeed,
                    dist
                );

            const nextX =
                civilian.x +
                (dx / dist) *
                step;

            const nextY =
                civilian.y +
                (dy / dist) *
                step;

            // Check the next position before moving.
            if (
                isBlocked(
                    nextX,
                    nextY
                )
            ) {
                civilian.route = [];
                civilian.moving = false;

                message.textContent =
                    "Route blocked! Please plan another route.";

                return;
            }

            civilian.x = nextX;
            civilian.y = nextY;

            // Activate switches when a civilian reaches them.
            switches.forEach(sw => {
                if (
                    !sw.activated &&
                    distance(
                        civilian,
                        sw
                    ) < 20
                ) {
                    sw.activated = true;

                    gates.forEach(
                        gate => {
                            gate.open = true;
                        }
                    );

                    message.textContent =
                        "Switch activated! Gate opened.";
                }
            });

            // Safe zone rescue detection.
            for (
                const zone
                of safeZones
            ) {
                const rescueDistance =
                    distance(
                        civilian,
                        zone
                    );

                if (
                    !civilian.rescued &&
                    rescueDistance <=
                    zone.radius -
                    civilian.radius
                ) {
                    civilian.rescued =
                        true;

                    civilian.moving =
                        false;

                    civilian.route = [];

                    civilian.x =
                        zone.x;

                    civilian.y =
                        zone.y;

                    // Rescue reward.
                    score += 100;

                    message.textContent =
                        "Civilian successfully rescued! +100 points";

                    updateHUD();

                    break;
                }
            }
        }
    );

    const rescued =
        civilians.filter(
            civilian =>
                civilian.rescued
        ).length;

    if (
        rescued ===
        civilians.length
    ) {
        winGame();
    }
}

function winGame() {
    if (gameOver) {
        return;
    }

    gameOver = true;
    gameWon = true;
    gameStarted = false;

    // Time bonus.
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

    while (
        timerAccumulator >= 1
    ) {
        timerAccumulator--;

        time--;

        updateHUD();

        if (time <= 0) {
            time = 0;

            updateHUD();

            loseGame(
                "TIME OVER! Mission failed."
            );

            return;
        }
    }
}

function gameLoop(timestamp) {
    const delta =
        lastTime
            ? Math.min(
                  (timestamp -
                      lastTime) /
                      1000,
                  0.05
              )
            : 0;

    lastTime = timestamp;

    if (
        gameStarted &&
        !gameOver
    ) {
        updateTimer(delta);
        moveCivilians(delta);
    }

    drawGame();

    requestAnimationFrame(
        gameLoop
    );
}

function startGame() {
    if (gameOver) {
        return;
    }

    gameStarted = true;

    message.textContent =
        "Mission started! Rescue all civilians.";

    startBtn.disabled = true;

    lastTime =
        performance.now();
}

function restartGame() {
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
        "Game restarted! Press Start Game.";

    drawGame();
}

function nextLevel() {
    if (
        level !== 1 ||
        !gameWon
    ) {
        return;
    }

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

canvas.addEventListener(
    "click",
    handleClick
);

startBtn.addEventListener(
    "click",
    startGame
);

restartBtn.addEventListener(
    "click",
    restartGame
);

nextBtn.addEventListener(
    "click",
    nextLevel
);

setupLevel();
drawGame();

requestAnimationFrame(
    gameLoop
);