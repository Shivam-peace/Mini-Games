const boardElement = document.querySelector("#board");
const cells = [...document.querySelectorAll(".cell")];
const turnLabel = document.querySelector("#turn-label");
const playerXCard = document.querySelector("#player-x");
const playerOCard = document.querySelector("#player-o");
const playerXName = document.querySelector("#player-x-name");
const playerOName = document.querySelector("#player-o-name");
const scoreXElement = document.querySelector("#score-x");
const scoreOElement = document.querySelector("#score-o");
const modeButtons = [...document.querySelectorAll(".mode-button")];
const soundButton = document.querySelector(".sound-button");
const toast = document.querySelector("#toast");
const difficultyPicker = document.querySelector("#difficulty-picker");
const difficultyButtons = [...document.querySelectorAll(".difficulty-button")];
const difficultyHint = document.querySelector("#difficulty-hint");
const outcomeOverlay = document.querySelector("#outcome-overlay");
const outcomeCard = document.querySelector("#outcome-card");
const outcomeVisual = document.querySelector("#outcome-visual");
const outcomeEyebrow = document.querySelector("#outcome-eyebrow");
const outcomeTitle = document.querySelector("#outcome-title");
const outcomeMessage = document.querySelector("#outcome-message");
const confetti = document.querySelector("#confetti");
const playAgainButton = document.querySelector("#play-again");

const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

let board = Array(9).fill("");
let currentPlayer = "X";
let gameOver = false;
let mode = "cpu";
let scores = { X: 0, O: 0 };
let cpuThinking = false;
let muted = false;
let cpuDifficulty = "medium";
let toastTimer;

const difficultyDescriptions = {
  easy: "Random moves",
  medium: "Tactics with occasional misses",
  hard: "Plans ahead, but can slip"
};

function getWinningLine() {
  return winningLines.find(([a, b, c]) =>
    board[a] && board[a] === board[b] && board[a] === board[c]
  );
}

function updateStatus() {
  playerXCard.classList.toggle("active", currentPlayer === "X" && !gameOver);
  playerOCard.classList.toggle("active", currentPlayer === "O" && !gameOver);

  turnLabel.className = "turn-label";
  if (gameOver) return;

  if (mode === "cpu") {
    turnLabel.textContent = currentPlayer === "X" ? "YOUR TURN" : "CPU THINKING";
  } else {
    turnLabel.textContent = currentPlayer === "X" ? "PLAYER X TURN" : "PLAYER O TURN";
  }
}

function playTone(frequency, duration = 0.08) {
  if (muted) return;
  try {
    const context = playTone.context || (playTone.context = new AudioContext());
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.06, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch (_) {}
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1500);
}

function finishGame(winner) {
  gameOver = true;
  cpuThinking = false;
  const line = getWinningLine();

  if (line) {
    line.forEach(index => cells[index].classList.add("winning"));
    scores[winner]++;
    scoreXElement.textContent = scores.X;
    scoreOElement.textContent = scores.O;
    turnLabel.textContent = mode === "cpu"
      ? (winner === "X" ? "YOU WIN!" : "CPU WINS!")
      : `PLAYER ${winner} WINS!`;
    turnLabel.className = "turn-label win";
    playTone(winner === "X" ? 660 : 440, 0.2);
  } else {
    turnLabel.textContent = "IT'S A DRAW";
    turnLabel.className = "turn-label draw";
    playTone(300, 0.12);
  }

  playerXCard.classList.remove("active");
  playerOCard.classList.remove("active");
  showOutcome(winner);
}

function showOutcome(winner) {
  const isDraw = winner === null;
  const playerWon = mode === "friend" || winner === "X";

  outcomeCard.className = `outcome-card ${isDraw ? "draw" : playerWon ? "victory" : "defeat"}`;
  confetti.hidden = !playerWon || isDraw;

  if (isDraw) {
    outcomeVisual.textContent = "🤝";
    outcomeEyebrow.textContent = "EVENLY MATCHED";
    outcomeTitle.textContent = "It's a draw!";
    outcomeMessage.textContent = mode === "cpu"
      ? "No winner this time. The rematch is yours."
      : "Neither player gives an inch. Run it back!";
  } else if (playerWon) {
    outcomeVisual.textContent = "🏆";
    outcomeEyebrow.textContent = mode === "cpu" ? "NICE ONE!" : "BRILLIANT MOVE!";
    outcomeTitle.textContent = mode === "cpu" ? "You win!" : `Player ${winner} wins!`;
    outcomeMessage.textContent = mode === "cpu"
      ? "Great strategy! The CPU wants a rematch."
      : "Criss-cross champion. Ready for another round?";
  } else {
    outcomeVisual.textContent = "🥺";
    outcomeEyebrow.textContent = "SO CLOSE!";
    outcomeTitle.textContent = "CPU got this one";
    outcomeMessage.textContent = "Every loss is a new strategy. You can get them next round!";
  }

  outcomeOverlay.hidden = false;
  playAgainButton.focus();
}

function checkResult() {
  const line = getWinningLine();
  if (line) {
    finishGame(board[line[0]]);
    return true;
  }
  if (board.every(Boolean)) {
    finishGame(null);
    return true;
  }
  return false;
}

function makeMove(index, player) {
  if (board[index] || gameOver) return false;

  board[index] = player;
  const cell = cells[index];
  cell.textContent = player === "X" ? "×" : "○";
  cell.classList.add("filled", player.toLowerCase());
  cell.setAttribute("aria-label", `${cell.getAttribute("aria-label")}, ${player}`);
  playTone(player === "X" ? 520 : 390);

  if (checkResult()) return true;
  currentPlayer = player === "X" ? "O" : "X";
  updateStatus();
  return true;
}

function findRandomMove() {
  const available = board
    .map((cell, index) => cell ? -1 : index)
    .filter(index => index !== -1);
  return chooseRandom(available);
}

function chooseRandom(moves) {
  return moves[Math.floor(Math.random() * moves.length)] ?? null;
}

function getWinningPlayer(state) {
  const line = winningLines.find(([a, b, c]) =>
    state[a] && state[a] === state[b] && state[a] === state[c]
  );
  return line ? state[line[0]] : null;
}

function findWinningMove(player) {
  for (let index = 0; index < board.length; index++) {
    if (board[index]) continue;
    board[index] = player;
    const wins = getWinningPlayer(board) === player;
    board[index] = "";
    if (wins) return index;
  }
  return null;
}

function scoreCpuMoves() {
  function minimax(state, isMaximizing, depth = 0) {
    const winner = getWinningPlayer(state);
    if (winner === "O") return 10 - depth;
    if (winner === "X") return depth - 10;
    if (state.every(Boolean)) return 0;

    if (isMaximizing) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (!state[i]) {
          state[i] = "O";
          best = Math.max(best, minimax(state, false, depth + 1));
          state[i] = "";
        }
      }
      return best;
    }

    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (!state[i]) {
        state[i] = "X";
        best = Math.min(best, minimax(state, true, depth + 1));
        state[i] = "";
      }
    }
    return best;
  }

  let bestScore = -Infinity;
  const scoredMoves = [];
  for (let i = 0; i < 9; i++) {
    if (!board[i]) {
      board[i] = "O";
      const score = minimax(board, false, 1);
      board[i] = "";
      scoredMoves.push({ move: i, score });
      bestScore = Math.max(bestScore, score);
    }
  }
  return {
    bestMoves: scoredMoves.filter(({ score }) => score === bestScore).map(({ move }) => move),
    weakerMoves: scoredMoves.filter(({ score }) => score < bestScore).map(({ move }) => move)
  };
}

function chooseMediumMove() {
  const available = board
    .map((cell, index) => cell ? -1 : index)
    .filter(index => index !== -1);
  if (Math.random() < 0.4) return chooseRandom(available);

  const winningMove = findWinningMove("O");
  if (winningMove !== null) return winningMove;

  const blockingMove = findWinningMove("X");
  if (blockingMove !== null) return blockingMove;

  const preferred = [4, 0, 2, 6, 8].filter(index => !board[index]);
  return chooseRandom(preferred.length ? preferred : available);
}

function chooseHardMove() {
  const { bestMoves, weakerMoves } = scoreCpuMoves();
  if (weakerMoves.length && Math.random() < 0.15) {
    return chooseRandom(weakerMoves);
  }
  return chooseRandom(bestMoves);
}

function chooseCpuMove() {
  if (cpuDifficulty === "easy") return findRandomMove();
  if (cpuDifficulty === "medium") return chooseMediumMove();
  return chooseHardMove();
}

function cpuMove() {
  if (gameOver || mode !== "cpu") return;
  cpuThinking = true;
  updateStatus();

  setTimeout(() => {
    if (gameOver || mode !== "cpu" || currentPlayer !== "O") return;
    const move = chooseCpuMove();
    cpuThinking = false;
    if (move !== null) makeMove(move, "O");
  }, { easy: 300, medium: 430, hard: 600 }[cpuDifficulty]);
}

function resetRound(announce = false) {
  board = Array(9).fill("");
  currentPlayer = "X";
  gameOver = false;
  cpuThinking = false;
  outcomeOverlay.hidden = true;

  cells.forEach((cell, index) => {
    cell.textContent = "";
    cell.className = "cell";
    const labels = ["Top left", "Top center", "Top right", "Middle left", "Middle center", "Middle right", "Bottom left", "Bottom center", "Bottom right"];
    cell.setAttribute("aria-label", labels[index]);
  });
  updateStatus();
  if (announce) showToast("New round started");
}

cells.forEach(cell => {
  cell.addEventListener("click", () => {
    if (cpuThinking) return;
    const index = Number(cell.dataset.index);
    if (!makeMove(index, currentPlayer)) return;

    if (!gameOver && mode === "cpu" && currentPlayer === "O") {
      cpuMove();
    }
  });
});

modeButtons.forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.mode === mode) return;
    mode = button.dataset.mode;
    difficultyPicker.hidden = mode !== "cpu";
    modeButtons.forEach(item => item.classList.toggle("active", item === button));
    playerXName.textContent = mode === "cpu" ? "YOU" : "PLAYER X";
    playerOName.textContent = mode === "cpu" ? "CPU" : "PLAYER O";
    scores = { X: 0, O: 0 };
    scoreXElement.textContent = "0";
    scoreOElement.textContent = "0";
    resetRound();
  });
});

document.querySelector("#new-round").addEventListener("click", () => resetRound(true));

document.querySelector("#reset-score").addEventListener("click", () => {
  scores = { X: 0, O: 0 };
  scoreXElement.textContent = "0";
  scoreOElement.textContent = "0";
  resetRound();
  showToast("Score reset");
});

difficultyButtons.forEach(button => {
  button.addEventListener("click", () => {
    const { difficulty } = button.dataset;
    if (difficulty === cpuDifficulty) return;

    cpuDifficulty = difficulty;
    difficultyButtons.forEach(item => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    difficultyHint.textContent = difficultyDescriptions[difficulty];
    resetRound();
    showToast(`${difficulty[0].toUpperCase()}${difficulty.slice(1)} CPU selected`);
  });
});

playAgainButton.addEventListener("click", () => {
  resetRound();
  cells[0].focus();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !outcomeOverlay.hidden) {
    resetRound();
    cells[0].focus();
  }
});

soundButton.addEventListener("click", () => {
  muted = !muted;
  soundButton.setAttribute("aria-pressed", String(muted));
  soundButton.setAttribute("aria-label", muted ? "Turn sound on" : "Mute sound");
  if (!muted) playTone(480);
});

updateStatus();
