// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');
const holdCanvas = document.getElementById('holdCanvas');
const holdCtx = holdCanvas.getContext('2d');

// Game constants
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const PREVIEW_BLOCK_SIZE = 20;

// Colors for each piece type
const COLORS = {
    I: '#00f5ff',
    O: '#ffeb3b',
    T: '#9c27b0',
    S: '#4caf50',
    Z: '#f44336',
    J: '#2196f3',
    L: '#ff9800'
};

// Tetromino shapes
const SHAPES = {
    I: [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    O: [
        [1, 1],
        [1, 1]
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0]
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0]
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0]
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0]
    ]
};

// Wall kick data for SRS (Super Rotation System)
const WALL_KICKS = {
    'JLSTZ': {
        '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
        '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
        '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
        '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
        '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
        '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
        '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
        '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
    },
    'I': {
        '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
        '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
        '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
        '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
        '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
        '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
        '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
        '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
    }
};

// Game state
let board = [];
let currentPiece = null;
let nextPiece = null;
let holdPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameOver = false;
let paused = false;
let dropInterval = 1000;
let lastDropTime = 0;
let animationId = null;

// Piece bag for randomization (7-bag system)
let pieceBag = [];

// Initialize the game
function init() {
    board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
    score = 0;
    level = 1;
    lines = 0;
    gameOver = false;
    paused = false;
    holdPiece = null;
    pieceBag = [];
    dropInterval = 1000;

    updateStats();
    nextPiece = getRandomPiece();
    spawnPiece();

    document.getElementById('gameOver').classList.remove('show');

    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    lastDropTime = performance.now();
    gameLoop();
}

// Get a random piece using 7-bag system
function getRandomPiece() {
    if (pieceBag.length === 0) {
        pieceBag = Object.keys(SHAPES);
        // Fisher-Yates shuffle
        for (let i = pieceBag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pieceBag[i], pieceBag[j]] = [pieceBag[j], pieceBag[i]];
        }
    }
    const type = pieceBag.pop();
    return {
        type: type,
        shape: SHAPES[type].map(row => [...row]),
        color: COLORS[type],
        rotation: 0
    };
}

// Spawn a new piece
function spawnPiece() {
    currentPiece = nextPiece;
    nextPiece = getRandomPiece();

    // Starting position (centered at top)
    currentPiece.x = Math.floor((COLS - currentPiece.shape[0].length) / 2);
    currentPiece.y = 0;

    // Check if game over
    if (!isValidMove(currentPiece, 0, 0)) {
        gameOver = true;
        document.getElementById('gameOver').classList.add('show');
    }

    drawNext();
}

// Check if move is valid
function isValidMove(piece, offsetX, offsetY, newShape = null) {
    const shape = newShape || piece.shape;
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x]) {
                const newX = piece.x + x + offsetX;
                const newY = piece.y + y + offsetY;

                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return false;
                }
                if (newY >= 0 && board[newY][newX]) {
                    return false;
                }
            }
        }
    }
    return true;
}

// Rotate piece
function rotatePiece(direction = 1) {
    const oldRotation = currentPiece.rotation;
    const newRotation = (oldRotation + direction + 4) % 4;

    // Rotate the shape matrix
    const rotated = rotateMatrix(currentPiece.shape, direction);

    // Get wall kick data
    const kickData = currentPiece.type === 'I' ? WALL_KICKS['I'] : WALL_KICKS['JLSTZ'];
    const kickKey = direction === 1 ? `${oldRotation}>${newRotation}` : `${oldRotation}>${newRotation}`;
    const kicks = kickData[kickKey] || [[0, 0]];

    // Try each wall kick
    for (const [kickX, kickY] of kicks) {
        if (isValidMove(currentPiece, kickX, -kickY, rotated)) {
            currentPiece.shape = rotated;
            currentPiece.x += kickX;
            currentPiece.y -= kickY;
            currentPiece.rotation = newRotation;
            return true;
        }
    }

    return false;
}

// Rotate matrix clockwise or counter-clockwise
function rotateMatrix(matrix, direction = 1) {
    const N = matrix.length;
    const rotated = Array(N).fill(null).map(() => Array(N).fill(0));

    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            if (direction === 1) {
                rotated[x][N - 1 - y] = matrix[y][x];
            } else {
                rotated[N - 1 - x][y] = matrix[y][x];
            }
        }
    }

    return rotated;
}

// Move piece
function movePiece(dx, dy) {
    if (isValidMove(currentPiece, dx, dy)) {
        currentPiece.x += dx;
        currentPiece.y += dy;
        return true;
    }
    return false;
}

// Hard drop
function hardDrop() {
    let dropDistance = 0;
    while (isValidMove(currentPiece, 0, 1)) {
        currentPiece.y++;
        dropDistance++;
    }
    score += dropDistance * 2;
    lockPiece();
}

// Soft drop
function softDrop() {
    if (movePiece(0, 1)) {
        score += 1;
        return true;
    }
    return false;
}

// Lock piece to board
function lockPiece() {
    for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
            if (currentPiece.shape[y][x]) {
                const boardY = currentPiece.y + y;
                const boardX = currentPiece.x + x;
                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.color;
                }
            }
        }
    }

    clearLines();
    spawnPiece();
}

// Clear completed lines
function clearLines() {
    let linesCleared = 0;

    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            y++; // Check same row again
        }
    }

    if (linesCleared > 0) {
        // Scoring based on lines cleared
        const lineScores = [0, 100, 300, 500, 800];
        score += lineScores[linesCleared] * level;
        lines += linesCleared;

        // Level up every 10 lines
        const newLevel = Math.floor(lines / 10) + 1;
        if (newLevel > level) {
            level = newLevel;
            dropInterval = Math.max(100, 1000 - (level - 1) * 100);
        }

        updateStats();
    }
}

// Hold piece
function hold() {
    if (holdPiece === null) {
        holdPiece = {
            type: currentPiece.type,
            shape: SHAPES[currentPiece.type].map(row => [...row]),
            color: COLORS[currentPiece.type],
            rotation: 0
        };
        spawnPiece();
    } else {
        const temp = holdPiece;
        holdPiece = {
            type: currentPiece.type,
            shape: SHAPES[currentPiece.type].map(row => [...row]),
            color: COLORS[currentPiece.type],
            rotation: 0
        };
        currentPiece = {
            type: temp.type,
            shape: SHAPES[temp.type].map(row => [...row]),
            color: COLORS[temp.type],
            rotation: 0,
            x: Math.floor((COLS - SHAPES[temp.type][0].length) / 2),
            y: 0
        };
    }

    drawHold();
}

// Update stats display
function updateStats() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// Draw functions
function drawBlock(ctx, x, y, color, size = BLOCK_SIZE) {
    const padding = 1;

    // Main block
    ctx.fillStyle = color;
    ctx.fillRect(x * size + padding, y * size + padding, size - padding * 2, size - padding * 2);

    // Highlight (top-left)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(x * size + padding, y * size + padding, size - padding * 2, 3);
    ctx.fillRect(x * size + padding, y * size + padding, 3, size - padding * 2);

    // Shadow (bottom-right)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x * size + padding, y * size + size - padding - 3, size - padding * 2, 3);
    ctx.fillRect(x * size + size - padding - 3, y * size + padding, 3, size - padding * 2);
}

function drawBoard() {
    // Clear canvas
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK_SIZE, 0);
        ctx.lineTo(x * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK_SIZE);
        ctx.lineTo(canvas.width, y * BLOCK_SIZE);
        ctx.stroke();
    }

    // Draw locked pieces
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                drawBlock(ctx, x, y, board[y][x]);
            }
        }
    }
}

function drawGhost() {
    // Find ghost position
    let ghostY = currentPiece.y;
    while (isValidMove(currentPiece, 0, ghostY - currentPiece.y + 1)) {
        ghostY++;
    }

    // Draw ghost piece
    ctx.globalAlpha = 0.3;
    for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
            if (currentPiece.shape[y][x]) {
                drawBlock(ctx, currentPiece.x + x, ghostY + y, currentPiece.color);
            }
        }
    }
    ctx.globalAlpha = 1;
}

function drawCurrentPiece() {
    for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
            if (currentPiece.shape[y][x]) {
                drawBlock(ctx, currentPiece.x + x, currentPiece.y + y, currentPiece.color);
            }
        }
    }
}

function drawNext() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    nextCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    const shape = nextPiece.shape;
    const offsetX = (nextCanvas.width / PREVIEW_BLOCK_SIZE - shape[0].length) / 2;
    const offsetY = (nextCanvas.height / PREVIEW_BLOCK_SIZE - shape.length) / 2;

    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x]) {
                drawBlock(nextCtx, offsetX + x, offsetY + y, nextPiece.color, PREVIEW_BLOCK_SIZE);
            }
        }
    }
}

function drawHold() {
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    holdCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);

    if (!holdPiece) return;

    const shape = holdPiece.shape;
    const offsetX = (holdCanvas.width / PREVIEW_BLOCK_SIZE - shape[0].length) / 2;
    const offsetY = (holdCanvas.height / PREVIEW_BLOCK_SIZE - shape.length) / 2;

    const color = holdPiece.color;

    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x]) {
                drawBlock(holdCtx, offsetX + x, offsetY + y, color, PREVIEW_BLOCK_SIZE);
            }
        }
    }
}

// Game loop
function gameLoop(timestamp = 0) {
    if (gameOver) return;

    if (!paused) {
        // Auto drop
        if (timestamp - lastDropTime > dropInterval) {
            if (!movePiece(0, 1)) {
                lockPiece();
            }
            lastDropTime = timestamp;
        }

        // Draw everything
        drawBoard();
        drawGhost();
        drawCurrentPiece();
    }

    animationId = requestAnimationFrame(gameLoop);
}

// Input handling
document.addEventListener('keydown', (e) => {
    if (gameOver) {
        if (e.key === 'Enter') {
            init();
        }
        return;
    }

    if (e.key === 'p' || e.key === 'P') {
        paused = !paused;
        return;
    }

    if (paused) return;

    switch (e.key) {
        case 'ArrowLeft':
            movePiece(-1, 0);
            break;
        case 'ArrowRight':
            movePiece(1, 0);
            break;
        case 'ArrowDown':
            softDrop();
            break;
        case 'ArrowUp':
            rotatePiece(1);
            break;
        case 'z':
        case 'Z':
            rotatePiece(-1);
            break;
        case ' ':
            e.preventDefault();
            hardDrop();
            break;
        case 'c':
        case 'C':
            hold();
            break;
    }

    updateStats();
});

// Touch controls
function setupTouchControls() {
    const touchLeft = document.getElementById('touchLeft');
    const touchRight = document.getElementById('touchRight');
    const touchDown = document.getElementById('touchDown');
    const touchRotate = document.getElementById('touchRotate');
    const touchHardDrop = document.getElementById('touchHardDrop');
    const touchHold = document.getElementById('touchHold');
    const gameOverElement = document.getElementById('gameOver');

    // Prevent default touch behavior to avoid scrolling
    document.querySelectorAll('.touch-btn').forEach(btn => {
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
        }, { passive: false });
    });

    // Helper for handling touch with repeat for movement
    let moveInterval = null;

    function startMove(direction) {
        if (gameOver || paused) return;
        movePiece(direction, 0);
        moveInterval = setInterval(() => {
            if (!gameOver && !paused) {
                movePiece(direction, 0);
            }
        }, 100);
    }

    function stopMove() {
        if (moveInterval) {
            clearInterval(moveInterval);
            moveInterval = null;
        }
    }

    // Left button
    touchLeft.addEventListener('touchstart', () => startMove(-1));
    touchLeft.addEventListener('touchend', stopMove);
    touchLeft.addEventListener('touchcancel', stopMove);
    touchLeft.addEventListener('mousedown', () => startMove(-1));
    touchLeft.addEventListener('mouseup', stopMove);
    touchLeft.addEventListener('mouseleave', stopMove);

    // Right button
    touchRight.addEventListener('touchstart', () => startMove(1));
    touchRight.addEventListener('touchend', stopMove);
    touchRight.addEventListener('touchcancel', stopMove);
    touchRight.addEventListener('mousedown', () => startMove(1));
    touchRight.addEventListener('mouseup', stopMove);
    touchRight.addEventListener('mouseleave', stopMove);

    // Soft drop button with repeat
    let dropInterval = null;

    function startDrop() {
        if (gameOver || paused) return;
        softDrop();
        dropInterval = setInterval(() => {
            if (!gameOver && !paused) {
                softDrop();
            }
        }, 50);
    }

    function stopDrop() {
        if (dropInterval) {
            clearInterval(dropInterval);
            dropInterval = null;
        }
    }

    touchDown.addEventListener('touchstart', startDrop);
    touchDown.addEventListener('touchend', stopDrop);
    touchDown.addEventListener('touchcancel', stopDrop);
    touchDown.addEventListener('mousedown', startDrop);
    touchDown.addEventListener('mouseup', stopDrop);
    touchDown.addEventListener('mouseleave', stopDrop);

    // Rotate button
    function handleRotate() {
        if (gameOver || paused) return;
        rotatePiece(1);
    }
    touchRotate.addEventListener('touchstart', handleRotate);
    touchRotate.addEventListener('mousedown', handleRotate);

    // Hard drop button
    function handleHardDrop() {
        if (gameOver || paused) return;
        hardDrop();
    }
    touchHardDrop.addEventListener('touchstart', handleHardDrop);
    touchHardDrop.addEventListener('mousedown', handleHardDrop);

    // Hold button
    function handleHold() {
        if (gameOver || paused) return;
        hold();
    }
    touchHold.addEventListener('touchstart', handleHold);
    touchHold.addEventListener('mousedown', handleHold);

    // Restart on game over tap
    gameOverElement.addEventListener('touchstart', () => {
        if (gameOver) {
            init();
        }
    });
    gameOverElement.addEventListener('click', () => {
        if (gameOver) {
            init();
        }
    });
}

// Initialize touch controls
setupTouchControls();

// Start the game
init();
