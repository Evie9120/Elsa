const track = document.body.dataset.music;
const embeddedTree = window.parent !== window &&
  document.body.classList.contains("tree") &&
  new URLSearchParams(location.search).has("embedded");
const player = embeddedTree ? null : new Audio(track);
const positionKey = "birthday-position:" + track;

function playMusic() {
  if (player?.paused) player.play().catch(() => {
    // Audible autoplay can require a gesture after opening or refreshing the site.
  });
}

function resumeMusic() {
  try {
    const position = Number(sessionStorage.getItem(positionKey));
    if (position > 0 && position < player.duration) player.currentTime = position;
  } catch { /* Playback also works without storage. */ }
}

function saveMusicPosition() {
  if (player.readyState === 0) return;
  try {
    sessionStorage.setItem(positionKey, String(player.currentTime));
  } catch { /* Playback also works without storage. */ }
}

if (embeddedTree) {
  for (const gesture of ["click", "keydown"]) {
    document.addEventListener(gesture, () => {
      try {
        window.parent.document.dispatchEvent(new Event("birthday-tree-gesture"));
      } catch { /* The tree can be displayed in a separate origin. */ }
    }, true);
  }
} else {
  player.loop = true;
  player.autoplay = true;
  player.volume = 0.35;

  player.addEventListener("loadedmetadata", resumeMusic);
  for (const gesture of ["click", "keydown", "birthday-tree-gesture"]) {
    document.addEventListener(gesture, playMusic, true);
  }

  addEventListener("pagehide", () => {
    saveMusicPosition();
    player.pause();
  });
  addEventListener("pageshow", event => {
    if (event.persisted) {
      resumeMusic();
      playMusic();
    }
  });

  playMusic();
}
