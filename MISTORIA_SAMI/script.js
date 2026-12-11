// MISTORIA — Sami's personal forest.
const cursorGlow = document.querySelector(".cursor-glow");
window.addEventListener("pointermove", (event) => {
  if (cursorGlow) {
    cursorGlow.style.left = `${event.clientX}px`;
    cursorGlow.style.top = `${event.clientY}px`;
  }
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

const menuToggle = document.getElementById("menuToggle");
const nav = document.getElementById("nav");
menuToggle?.addEventListener("click", () => {
  const opened = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(opened));
});
nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  nav.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
}));

// Lightweight canvas snowfall. Respects reduced-motion settings.
const canvas = document.getElementById("snow");
const ctx = canvas?.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let flakes = [], width = 0, height = 0, dpr = 1;

function resizeSnow() {
  if (!canvas || !ctx) return;
  dpr = Math.min(window.devicePixelRatio || 1, 1.7);
  width = window.innerWidth; height = window.innerHeight;
  canvas.width = width * dpr; canvas.height = height * dpr;
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  flakes = Array.from({ length: Math.min(95, Math.floor(width / 11)) }, () => ({
    x: Math.random() * width, y: Math.random() * height,
    r: Math.random() * 1.7 + .35, speed: Math.random() * .55 + .18,
    drift: (Math.random() - .5) * .35, alpha: Math.random() * .45 + .2
  }));
}
function drawSnow() {
  if (!ctx || reducedMotion) return;
  ctx.clearRect(0, 0, width, height);
  for (const flake of flakes) {
    ctx.beginPath(); ctx.fillStyle = `rgba(235,245,239,${flake.alpha})`;
    ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2); ctx.fill();
    flake.y += flake.speed; flake.x += flake.drift + Math.sin(flake.y * .009) * .12;
    if (flake.y > height + 5) { flake.y = -5; flake.x = Math.random() * width; }
    if (flake.x < -5) flake.x = width + 5;
    if (flake.x > width + 5) flake.x = -5;
  }
  requestAnimationFrame(drawSnow);
}
window.addEventListener("resize", resizeSnow);
resizeSnow();
if (!reducedMotion) drawSnow();


// Ambient sound mixer — files are stored locally in assets/audio/.
const soundToggle = document.getElementById("soundToggle");
const soundLabel = document.getElementById("soundLabel");

const soundPanel = document.getElementById("soundPanel");
const soundClose = document.getElementById("soundClose");
const soundPlay = document.getElementById("soundPlay");
const soundHint = document.getElementById("soundHint");
const soundTracks = {
  forest: document.getElementById("forestAudio"),
  wolf: document.getElementById("wolfAudio"),
  pigeon: document.getElementById("pigeonAudio")
};
const volumeControls = {
  forest: document.getElementById("forestVolume"),
  wolf: document.getElementById("wolfVolume"),
  pigeon: document.getElementById("pigeonVolume")
};
let ambienceOn = false;
let wildlifeTimers = [];

function applyVolumes() {
  Object.entries(soundTracks).forEach(([name, audio]) => {
    if (audio && volumeControls[name]) audio.volume = Number(volumeControls[name].value) / 100;
  });
}
Object.values(volumeControls).forEach((control) => control?.addEventListener("input", applyVolumes));
applyVolumes();

soundToggle?.addEventListener("click", () => {
  const isOpen = !soundPanel.hidden;
  soundPanel.hidden = isOpen;
  soundToggle.setAttribute("aria-expanded", String(!isOpen));
});
soundClose?.addEventListener("click", () => {
  soundPanel.hidden = true;
  soundToggle?.setAttribute("aria-expanded", "false");
});

function scheduleWildlife() {
  wildlifeTimers.forEach(clearTimeout);
  wildlifeTimers = [];
  if (!ambienceOn) return;

  const playOccasional = (key, minDelay, maxDelay) => {
    const audio = soundTracks[key];
    const delay = minDelay + Math.random() * (maxDelay - minDelay);
    const timer = setTimeout(async () => {
      if (ambienceOn && audio && audio.volume > 0) {
        try {
          audio.currentTime = 0;
          await audio.play();
        } catch (error) {
          soundHint.textContent = "Could not load a sound file. Check the assets/audio folder.";
        }
      }
      if (ambienceOn) playOccasional(key, minDelay, maxDelay);
    }, delay);
    wildlifeTimers.push(timer);
  };

  // Wildlife is deliberately sparse and quiet to preserve the peaceful mood.
  playOccasional("wolf", 65000, 115000);
  playOccasional("pigeon", 38000, 76000);
}

async function startAmbience() {
  applyVolumes();
  const forest = soundTracks.forest;
  try {
    await forest.play();
    ambienceOn = true;
    soundPlay.innerHTML = "<span>Ⅱ</span> PAUSE AMBIENCE";
    soundLabel.textContent = "SOUND ON";
    soundHint.textContent = "The forest is alive. Adjust each layer to your taste.";
    scheduleWildlife();
  } catch (error) {
    ambienceOn = false;
    soundHint.textContent = "Audio files not found yet. Add forest.mp3, wolves.mp3 and pigeons.mp3 to assets/audio.";
  }
}

function stopAmbience() {
  ambienceOn = false;
  wildlifeTimers.forEach(clearTimeout);
  wildlifeTimers = [];
  Object.values(soundTracks).forEach((audio) => {
    if (audio) { audio.pause(); audio.currentTime = 0; }
  });
  soundPlay.innerHTML = "<span>▶</span> PLAY AMBIENCE";
  soundLabel.textContent = "SOUND OFF";
  soundHint.textContent = "Press play to enter the forest. Audio starts only after your click.";
}

soundPlay?.addEventListener("click", () => {
  if (ambienceOn) stopAmbience();
  else startAmbience();
});

// Welcome screen: a click unlocks audio playback in the browser.
const enterForestButton = document.getElementById("enterForest");
const soundEntryOverlay = document.getElementById("soundEntry");

enterForestButton?.addEventListener("click", async () => {
  // Hide the welcome screen immediately so the visitor can enter the site.
  if (soundEntryOverlay) soundEntryOverlay.hidden = true;

  // Audio is attempted after the real user click (browser autoplay requirement).
  await startAmbience();

  if (!ambienceOn && soundHint) {
    soundHint.textContent =
      "The site opened, but audio files are missing. Add forest.mp3, wolves.mp3 and pigeons.mp3 to assets/audio.";
    if (soundPanel) soundPanel.hidden = false;
  }
});
