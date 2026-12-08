const sceneCopy = {
  door: {
    chapter: 'The door', title: ['At Kapi’s', 'pace.'],
    description: 'You’re at the door. There’s a little dog on the other side.',
    instruction: 'Knock to let him know you’re here.', action: 'Knock softly',
    caption: 'Kapi at home'
  },
  scent: {
    chapter: 'Scent', title: ['Follow the', 'scent.'],
    description: 'A smell can bring back a whole afternoon.',
    instruction: 'Drag the circle to all three scent marks. Arrow keys also move it.',
    alternate: 'Find a scent by tapping', caption: 'Kapi as a puppy'
  },
  listen: {
    chapter: 'Listen', title: ['What was', 'that?'],
    description: 'A small sound is enough to make Kapi turn his head.',
    instruction: 'Catch the pulse twice. You can follow the rings with sound off.',
    action: 'Catch the pulse', caption: 'Kapi at home'
  },
  pet: {
    chapter: 'Pet Kapi', title: ['Give him', 'a little pet.'],
    description: 'Kapi is close enough to reach now.',
    instruction: 'Move your mouse back and forth over Kapi’s head, or swipe with a finger.',
    action: 'Give a gentle pet', caption: 'Pet Kapi here'
  },
  happy: {
    chapter: 'Happy Kapi', title: ['Happy', 'Kapi!'],
    description: 'Kapi leans in for more. Look how happy he is to see you!',
    instruction: '', action: 'Start again', caption: 'Kapi is happy'
  }
};

const scenes = Object.keys(sceneCopy);
const experience = document.querySelector('#experience');
const story = document.querySelector('#story');
const title = document.querySelector('#title');
const action = document.querySelector('#action');
const alternate = document.querySelector('#alternate');
const status = document.querySelector('#status');
const frame = document.querySelector('.frame');
const nose = document.querySelector('#nose');
const echo = document.querySelector('#echo');
const sound = document.querySelector('#sound');
const petArea = document.querySelector('#pet-area');
const petProgress = document.querySelector('#pet-progress');
const marks = [...document.querySelectorAll('.scent-marks i')];
const scentSpots = [[28, 37], [72, 52], [36, 77]];
const pulseSpots = [[66, 46], [33, 64]];
const petsToHappy = 3;

let scene = 'door';
let position = [50, 66];
let foundScents = new Set();
let capturedPointer = null;
let heard = 0;
let pets = 0;
let strokeStart = null;
let strokeDirection = 0;
let audio;
let soundOn = false;

function moveElement(element, [x, y]) {
  element.style.left = x + '%';
  element.style.top = y + '%';
}

scentSpots.forEach((spot, index) => moveElement(marks[index], spot));

function setScene(next, moveFocus = true, preventScroll = false) {
  scene = next;
  experience.dataset.scene = scene;
  const current = sceneCopy[scene];
  const index = scenes.indexOf(scene);
  document.querySelector('#chapter').innerHTML =
    `0${index + 1} / 05 <span>${current.chapter}</span>`;
  title.innerHTML = `${current.title[0]}<br><em>${current.title[1]}</em>`;
  document.querySelector('#description').textContent = current.description;
  document.querySelector('#instruction').textContent = current.instruction;
  document.querySelector('#caption').textContent = current.caption;
  document.querySelector('.baby').setAttribute('aria-hidden', String(scene !== 'scent'));
  document.querySelector('.now').setAttribute('aria-hidden', String(scene === 'scent'));
  action.hidden = !current.action;
  action.textContent = current.action || '';
  action.disabled = false;
  alternate.hidden = !current.alternate;
  alternate.textContent = current.alternate || '';
  nose.hidden = scene !== 'scent';
  echo.hidden = scene !== 'listen';
  petArea.hidden = scene !== 'pet';
  petProgress.hidden = scene !== 'pet';
  petProgress.value = 0;
  pets = 0;
  strokeStart = null;
  strokeDirection = 0;
  frame.style.setProperty('--warmth', '0');
  status.textContent = scene === 'pet' ? '0 of 3 pets.' : '';

  if (capturedPointer !== null && nose.hasPointerCapture(capturedPointer)) {
    nose.releasePointerCapture(capturedPointer);
  }
  capturedPointer = null;

  if (scene === 'scent') {
    position = [50, 66];
    foundScents = new Set();
    marks.forEach(mark => mark.classList.remove('found'));
    moveElement(nose, position);
    status.textContent = '0 of 3 scents found.';
  }

  if (scene === 'listen') {
    heard = 0;
    placePulse();
    status.textContent = '0 of 2 pulses caught.';
  }

  document.querySelectorAll('.steps li').forEach((step, i) => {
    if (i === index) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
  story.classList.remove('enter');
  void story.offsetWidth;
  story.classList.add('enter');
  if (moveFocus) title.focus({ preventScroll });
}

function registerScent(index) {
  if (scene !== 'scent' || foundScents.has(index)) return;
  foundScents.add(index);
  marks[index].classList.add('found');
  tone(360 + foundScents.size * 95);
  status.textContent = `${foundScents.size} of 3 scents found.`;
  if (foundScents.size === 3) setScene('listen');
}

function moveNose(x, y) {
  position = [Math.max(8, Math.min(92, x)), Math.max(8, Math.min(92, y))];
  moveElement(nose, position);
  const bounds = frame.getBoundingClientRect();
  const index = scentSpots.findIndex(([sx, sy]) =>
    Math.hypot((sx - position[0]) * bounds.width, (sy - position[1]) * bounds.height) / 100 < 25
  );
  if (index !== -1) registerScent(index);
}

nose.addEventListener('pointerdown', event => {
  if (event.button !== 0 || capturedPointer !== null) return;
  nose.setPointerCapture(event.pointerId);
  capturedPointer = event.pointerId;
});

function updateDrag(event) {
  if (event.pointerId !== capturedPointer || scene !== 'scent') return;
  const bounds = frame.getBoundingClientRect();
  moveNose(100 * (event.clientX - bounds.left) / bounds.width,
    100 * (event.clientY - bounds.top) / bounds.height);
}

nose.addEventListener('pointermove', updateDrag);
nose.addEventListener('pointerup', updateDrag);

nose.addEventListener('lostpointercapture', event => {
  if (event.pointerId === capturedPointer) capturedPointer = null;
});

nose.addEventListener('keydown', event => {
  const offsets = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] };
  if (!Object.hasOwn(offsets, event.key)) return;
  event.preventDefault();
  const [dx, dy] = offsets[event.key];
  moveNose(position[0] + dx, position[1] + dy);
});

alternate.addEventListener('click', () => {
  const index = scentSpots.findIndex((_, i) => !foundScents.has(i));
  if (index === -1) return;
  position = scentSpots[index];
  moveElement(nose, position);
  registerScent(index);
});

function placePulse() {
  const [x, y] = pulseSpots[heard];
  moveElement(echo, [x, y]);
  const rings = document.querySelector('.rings');
  rings.style.left = x + '%';
  rings.style.top = y + '%';
}

function catchPulse() {
  if (scene !== 'listen') return;
  heard += 1;
  tone(heard === 1 ? 530 : 670);
  if (heard === pulseSpots.length) setScene('pet');
  else {
    placePulse();
    status.textContent = '1 of 2 pulses caught.';
  }
}

function givePet(fromGesture = false) {
  if (scene !== 'pet') return;
  pets += 1;
  petProgress.value = pets;
  frame.style.setProperty('--warmth', String(pets / petsToHappy));
  status.textContent = `${pets} of ${petsToHappy} pets.`;
  tone(440 + pets * 110);
  if (pets === petsToHappy) setScene('happy', true, fromGesture);
}

function trackPet(event) {
  if (scene !== 'pet' || !event.isPrimary) return;
  const bounds = petArea.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));

  if (strokeStart === null) {
    strokeStart = x;
    return;
  }

  const travel = x - strokeStart;
  const direction = Math.sign(travel);

  if (strokeDirection !== 0 && direction !== -strokeDirection) {
    strokeStart = x;
    return;
  }

  if (Math.abs(travel) < .18) return;
  strokeDirection = direction;
  strokeStart = x;
  givePet(true);
}

function resetStroke() {
  strokeStart = null;
  strokeDirection = 0;
}

petArea.addEventListener('pointermove', trackPet);
petArea.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse') trackPet(event);
});
petArea.addEventListener('pointerleave', resetStroke);
petArea.addEventListener('pointercancel', resetStroke);

function tone(frequency) {
  if (!soundOn || audio?.state !== 'running') return;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  const now = audio.currentTime;
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(.001, now);
  volume.gain.exponentialRampToValueAtTime(.13, now + .04);
  volume.gain.exponentialRampToValueAtTime(.001, now + .35);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + .36);
}

sound.addEventListener('click', async () => {
  sound.disabled = true;
  try {
    if (!soundOn) {
      audio ??= new AudioContext();
      await audio.resume();
    }
    soundOn = !soundOn;
    sound.setAttribute('aria-pressed', String(soundOn));
    sound.innerHTML = `<span aria-hidden="true">♪</span> Sound ${soundOn ? 'on' : 'off'}`;
    tone(400);
  } catch {
    status.textContent = 'Sound is unavailable in this browser. The visual cues still work.';
  } finally {
    sound.disabled = false;
  }
});

echo.addEventListener('click', catchPulse);
action.addEventListener('click', () => {
  switch (scene) {
    case 'door': tone(180); setScene('scent'); break;
    case 'listen': catchPulse(); break;
    case 'pet': givePet(); break;
    case 'happy': setScene('door'); break;
  }
});

setScene('door', false);
