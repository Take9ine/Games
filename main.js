const playboard = document.querySelector(".play-board");
const scoreEl = document.querySelector(".score");
const highScoreEl = document.querySelector(".high-score");
const controls = document.querySelectorAll(".controls i");
const levelBtns = document.querySelectorAll(".level-selector button");
const resetBtn = document.querySelector("#resetBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const themeBtn = document.querySelector("#themeBtn");

const boardSize = 30;
let gameOver = false;
let paused = false;
let started = false;
let foodX = 10;
let foodY = 10;
let poisonX = -1;
let poisonY = -1;
let poisonTimer = null;
let snakeX = 5;
let snakeY = 5;
let velocityX = 0;
let velocityY = 0;
let snakeBody = [];
let intervalId = null;
let score = 0;
let speed = 150;
let highScore = Number(localStorage.getItem("high-score")) || 0;

if (highScoreEl) highScoreEl.textContent = "High Score: " + highScore;

function applyTheme(isLight) {
    document.body.classList.toggle("light", isLight);
    if (themeBtn) {
        const icon = themeBtn.querySelector("i");
        if (icon) {
            icon.classList.toggle("fa-moon", !isLight);
            icon.classList.toggle("fa-sun", isLight);
        }
    }
}

applyTheme(localStorage.getItem("theme") === "light");

if (themeBtn) {
    themeBtn.addEventListener("click", function () {
        const isLight = !document.body.classList.contains("light");
        localStorage.setItem("theme", isLight ? "light" : "dark");
        applyTheme(isLight);
    });
}

function onSnake(x, y) {
    return (snakeX === x && snakeY === y) ||
        snakeBody.some(function (segment) {
            return segment[0] === x && segment[1] === y;
        });
}

function isFreeCell(x, y) {
    if (onSnake(x, y) || (x === foodX && y === foodY)) return false;
    return poisonX === -1 || x !== poisonX || y !== poisonY;
}

function randomPosition() {
    const availableCells = [];
    for (let x = 1; x <= boardSize; x++) {
        for (let y = 1; y <= boardSize; y++) {
            if (isFreeCell(x, y)) availableCells.push([x, y]);
        }
    }
    if (availableCells.length === 0) return null;
    return availableCells[Math.floor(Math.random() * availableCells.length)];
}

function placeFood() {
    const position = randomPosition();
    if (!position) {
        finishGame("You filled the board!");
        return;
    }
    foodX = position[0];
    foodY = position[1];
}

function spawnPoison() {
    if (poisonX !== -1) return;
    const position = randomPosition();
    if (!position) return;
    poisonX = position[0];
    poisonY = position[1];
    poisonTimer = setTimeout(function () {
        poisonX = -1;
        poisonY = -1;
        poisonTimer = null;
        draw();
    }, 10000);
}

function clearPoison() {
    if (poisonTimer !== null) clearTimeout(poisonTimer);
    poisonX = -1;
    poisonY = -1;
    poisonTimer = null;
}

function clearTimer() {
    if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
    }
}

function draw() {
    if (!playboard) return;
    let html = '<div class="food-green" style="grid-area:' + foodY + "/" + foodX + '"></div>';
    if (poisonX !== -1) {
        html += '<div class="food-poison" style="grid-area:' + poisonY + "/" + poisonX + '"></div>';
    }
    html += '<div class="head" style="grid-area:' + snakeY + "/" + snakeX + '"></div>';
    for (let i = 0; i < snakeBody.length; i++) {
        html += '<div class="body" style="grid-area:' + snakeBody[i][1] + "/" +
            snakeBody[i][0] + '"></div>';
    }
    playboard.innerHTML = html;
}

function resetGame() {
    clearTimer();
    clearPoison();
    gameOver = false;
    paused = false;
    started = false;
    velocityX = 0;
    velocityY = 0;
    snakeX = 5;
    snakeY = 5;
    snakeBody = [];
    score = 0;
    if (scoreEl) scoreEl.textContent = "Score: 0";
    if (pauseBtn) pauseBtn.textContent = "Pause";
    placeFood();
    draw();
}

function finishGame(message) {
    if (gameOver) return;
    gameOver = true;
    clearTimer();
    clearPoison();
    if (window.Swal) {
        window.Swal.fire({
            title: "Game Over",
            text: message || "Score: " + score,
            icon: "error",
            confirmButtonText: "OK",
            buttonsStyling: false,
            customClass: {
                popup: "swal-popup-custom",
                title: "swal-title-custom",
                htmlContainer: "swal-html-custom",
                confirmButton: "swal-confirm-custom"
            }
        }).then(resetGame);
    } else {
        window.alert((message || "Game Over") + "\nScore: " + score);
        resetGame();
    }
}

function changeDirection(key) {
    if (paused || gameOver) return;
    if (key === "ArrowUp" && velocityY !== 1) {
        velocityX = 0;
        velocityY = -1;
    } else if (key === "ArrowDown" && velocityY !== -1) {
        velocityX = 0;
        velocityY = 1;
    } else if (key === "ArrowLeft" && velocityX !== 1) {
        velocityX = -1;
        velocityY = 0;
    } else if (key === "ArrowRight" && velocityX !== -1) {
        velocityX = 1;
        velocityY = 0;
    } else {
        return;
    }

    if (!started) {
        started = true;
        intervalId = setInterval(step, speed);
    }
}

function step() {
    if (gameOver || paused || !started) return;

    const nextX = snakeX + velocityX;
    const nextY = snakeY + velocityY;
    const ateFood = nextX === foodX && nextY === foodY;
    const hitsTail = !ateFood && snakeBody.length > 0 &&
        snakeBody[snakeBody.length - 1][0] === nextX &&
        snakeBody[snakeBody.length - 1][1] === nextY;

    if (nextX < 1 || nextX > boardSize || nextY < 1 || nextY > boardSize ||
        (poisonX !== -1 && nextX === poisonX && nextY === poisonY) ||
        (onSnake(nextX, nextY) && !hitsTail)) {
        finishGame();
        return;
    }

    const previousHead = [snakeX, snakeY];
    const previousTail = snakeBody.length > 0
        ? snakeBody[snakeBody.length - 1].slice()
        : previousHead;
    for (let i = snakeBody.length - 1; i > 0; i--) {
        snakeBody[i] = snakeBody[i - 1];
    }
    if (snakeBody.length > 0) snakeBody[0] = previousHead;
    snakeX = nextX;
    snakeY = nextY;

    if (ateFood) {
        snakeBody.push(previousTail);
        score++;
        if (scoreEl) scoreEl.textContent = "Score: " + score;
        if (score > highScore) {
            highScore = score;
            localStorage.setItem("high-score", String(highScore));
            if (highScoreEl) highScoreEl.textContent = "High Score: " + highScore;
        }
        placeFood();
        if (!gameOver && poisonX === -1 && Math.random() < 0.35) spawnPoison();
    }
    draw();
}

controls.forEach(function (control) {
    control.addEventListener("click", function () {
        changeDirection(control.dataset.key);
    });
});

levelBtns.forEach(function (button) {
    button.addEventListener("click", function () {
        speed = Number(button.dataset.speed);
        levelBtns.forEach(function (levelButton) {
            levelButton.classList.remove("active");
        });
        button.classList.add("active");
        if (started && !paused && !gameOver) {
            clearTimer();
            intervalId = setInterval(step, speed);
        }
    });
});

if (resetBtn) resetBtn.addEventListener("click", resetGame);

if (pauseBtn) {
    pauseBtn.addEventListener("click", function () {
        if (!started || gameOver) return;
        paused = !paused;
        pauseBtn.textContent = paused ? "Resume" : "Pause";
        clearTimer();
        if (!paused) intervalId = setInterval(step, speed);
    });
}

document.addEventListener("keydown", function (event) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(event.key) !== -1) {
        event.preventDefault();
        changeDirection(event.key);
    }
});

const savedLevel = document.querySelector('.level-selector button[data-speed="150"]');
if (savedLevel) savedLevel.classList.add("active");
placeFood();
draw();
