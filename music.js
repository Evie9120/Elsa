const track = document.body.dataset.music;
const player = new Audio(track);
player.loop = true;
player.volume = 0.35;

const positionKey = "birthday-position:" + track;
const pauseKey = "birthday-music-paused";

function readMusicState(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function saveMusicState(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* Playback works without storage. */ }
}

let pausedByUser = readMusicState(pauseKey) === "yes";

const button = document.createElement("button");
button.type = "button";
button.className = "music-toggle";
button.textContent = "Play music";
document.body.append(button);

function syncMusicButton() {
  button.textContent = player.paused ? "Play music" : "Pause music";
}

function playMusic() {
  if (!pausedByUser && player.paused) player.play().catch(syncMusicButton);
}

function resumeMusic() {
  const position = Number(readMusicState(positionKey));
  if (position > 0 && position < player.duration) player.currentTime = position;
}

player.addEventListener("loadedmetadata", resumeMusic);
player.addEventListener("play", syncMusicButton);
player.addEventListener("pause", syncMusicButton);
player.addEventListener("error", () => {
  button.disabled = true;
  button.textContent = "Music unavailable";
});

button.addEventListener("click", () => {
  if (player.paused) {
    pausedByUser = false;
    saveMusicState(pauseKey, "no");
    playMusic();
  } else {
    pausedByUser = true;
    saveMusicState(pauseKey, "yes");
    player.pause();
  }
});

document.addEventListener("click", event => {
  if (event.target === button) return;
  const link = event.target.closest("a");
  // Capture the old page's playback time before a same-tab link navigates.
  if (link) saveMusicState(positionKey, String(player.currentTime));
  playMusic();
});

addEventListener("pagehide", () => {
  saveMusicState(positionKey, String(player.currentTime));
  player.pause();
});

addEventListener("pageshow", event => {
  if (event.persisted) {
    pausedByUser = readMusicState(pauseKey) === "yes";
    resumeMusic();
    playMusic();
  }
});

playMusic();
