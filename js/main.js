(function () {
  const canvas = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayClear = document.getElementById("overlay-level-clear");
  const overlayEnd = document.getElementById("overlay-end");

  const hudHearts = document.getElementById("hud-hearts");
  const hudScore = document.getElementById("hud-score");
  const hudLevel = document.getElementById("hud-level");
  const hudBugs = document.getElementById("hud-bugs");
  const hudWater = document.getElementById("hud-water");
  const hudTimer = document.getElementById("hud-timer");
  const hudTimerPill = document.getElementById("hud-timer-pill");
  let lastScore = 0;
  const colorButtons = Array.from(document.querySelectorAll(".color-btn"));
  const btnMute = document.getElementById("btn-mute");

  const ui = {
    showScreen(name) {
      hud.classList.toggle("hidden", name === "title");
      overlayTitle.classList.toggle("hidden", name !== "title");
      overlayPause.classList.toggle("hidden", name !== "paused");
      overlayClear.classList.toggle("hidden", name !== "levelClear");
      overlayEnd.classList.toggle("hidden", name !== "end");
    },
    setActiveColor(color) {
      colorButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.color === color);
      });
    },
    updateHUD(data) {
      hudHearts.innerHTML = "";
      for (let i = 0; i < data.maxHealth; i++) {
        const span = document.createElement("span");
        span.className = "heart" + (i >= data.health ? " empty" : "");
        hudHearts.appendChild(span);
      }
      if (data.score !== lastScore) {
        hudScore.classList.remove("score-pop");
        void hudScore.offsetWidth;
        hudScore.classList.add("score-pop");
        lastScore = data.score;
      }
      hudScore.textContent = String(data.score);
      hudLevel.textContent = `${data.level} / ${data.totalLevels}`;
      hudBugs.textContent = `${data.bugsCaught} / ${data.totalBugs}`;
      if (hudWater) {
        hudWater.textContent = `${data.waterFilled || 0} / ${data.waterCapacity || 0}`;
      }
      if (typeof data.timeLeft === "number") {
        const totalSec = Math.ceil(data.timeLeft);
        const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
        const secs = String(totalSec % 60).padStart(2, "0");
        hudTimer.textContent = `${mins}:${secs}`;
        hudTimerPill.classList.toggle("urgent", totalSec <= 15);
      }
      this.setActiveColor(data.color);
    },
    showLevelClear(name, score, bugsCaught, totalBugs) {
      document.getElementById("clear-title").textContent = `${name} Complete!`;
      document.getElementById("clear-stats").textContent = `Score: ${score}  •  Fireflies: ${bugsCaught} / ${totalBugs}`;
      this.showScreen("levelClear");
    },
    showEnd(victory, score, bugsCaught, totalBugs, customTitle) {
      document.getElementById("end-badge").textContent = victory ? "ADVENTURE COMPLETE" : "TRY AGAIN";
      document.getElementById("end-title").textContent =
        customTitle || (victory ? "You Reached the Golden Scroll!" : "Archimedes Ran Out of Hearts");
      document.getElementById("end-stats").textContent = `Final Score: ${score}  •  Fireflies: ${bugsCaught} / ${totalBugs}`;
      this.showScreen("end");
    }
  };

  const game = new window.Game(canvas, ui);

  // Buttons
  document.getElementById("btn-start").addEventListener("click", () => game.startNewGame());
  document.getElementById("btn-resume").addEventListener("click", () => game.togglePause());
  document.getElementById("btn-restart-level").addEventListener("click", () => game.restartLevel());
  document.getElementById("btn-next-level").addEventListener("click", () => game.nextLevel());
  document.getElementById("btn-play-again").addEventListener("click", () => game.startNewGame());
  document.getElementById("btn-pause").addEventListener("click", () => game.togglePause());

  btnMute.addEventListener("click", () => {
    const muted = game.sfx.toggleMute();
    btnMute.textContent = muted ? "OFF" : "SFX";
  });

  colorButtons.forEach((btn) => {
    btn.addEventListener("click", () => game.shiftColor(btn.dataset.color));
  });

  // Mouse tongue aim
  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0) game.shootTongueAtScreen(e.clientX, e.clientY);
  });

  // Keyboard input
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", " ", "spacebar"].includes(key)) {
      e.preventDefault();
    }
    if (key === "a" || key === "arrowleft") game.input.left = true;
    if (key === "d" || key === "arrowright") game.input.right = true;
    if (key === "w" || key === "arrowup") {
      if (!e.repeat) game.input.jumpPressed = true;
      game.input.jumpHeld = true;
    }
    if (key === " " && !e.repeat) game.shootTongueForward();
    if (key === "1") game.shiftColor("green");
    if (key === "2") game.shiftColor("amber");
    if (key === "3") game.shiftColor("blue");
    if (key === "q" && !e.repeat) game.cycleColor(-1);
    if (key === "e" && !e.repeat) game.cycleColor(1);
    if (key === "r" || key === "z") game.rotateNearestMechanism(-0.12);
    if (key === "f" || key === "c") game.rotateNearestMechanism(0.12);
    if ((key === "p" || key === "escape") && !e.repeat) game.togglePause();
    if (key === "m" && !e.repeat) {
      const muted = game.sfx.toggleMute();
      btnMute.textContent = muted ? "OFF" : "SFX";
    }
  });

  window.addEventListener("keyup", (e) => {
    const key = e.key.toLowerCase();
    if (key === "a" || key === "arrowleft") game.input.left = false;
    if (key === "d" || key === "arrowright") game.input.right = false;
    if (key === "w" || key === "arrowup") game.input.jumpHeld = false;
  });
})();
