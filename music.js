const track = document.body.dataset.music;
const player = new Audio(track);
player.loop = true;
player.autoplay = true;
player.volume = 0.35;

const positionKey = "birthday-position:" + track;

function readMusicState(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function saveMusicState(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* Playback works without storage. */ }
}

function playMusic() {
  if (player.paused) player.play().catch(() => {
    // A browser can require a gesture before allowing audible playback.
  });
}
function resumeMusic() {
  const position = Number(readMusicState(positionKey));
  if (position > 0 && position < player.duration) player.currentTime = position;
}

player.addEventListener("loadedmetadata", resumeMusic);
document.addEventListener("click", event => {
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
    resumeMusic();
    playMusic();
  }
});

playMusic();
