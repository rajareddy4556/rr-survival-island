import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

// ========================================
// RR SURVIVAL ISLAND V2
// ========================================

const MODEL_PATH = './assets/characters/survivor.glb';

const $ = id => document.getElementById(id);

const canvas = $('gameCanvas');
const loadingScreen = $('loadingScreen');
const loadingText = $('loadingText');
const joystick = $('joystick');
const stick = $('stick');
const sprintButton = $('sprintButton');
const healthBar = $('healthBar');
const staminaBar = $('staminaBar');

if (!canvas) throw new Error('Missing gameCanvas');

const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// ========================================
// SCENE
// ========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8c3);
scene.fog = new THREE.FogExp2(0x9bb8c3, 0.0085);

const camera = new THREE.PerspectiveCamera(
  62,
  innerWidth / innerHeight,
  0.1,
  650
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const world = new THREE.Group();
scene.add(world);

// ========================================
// LIGHTING
// ========================================

const hemisphere = new THREE.HemisphereLight(
  0xc9e4f0,
  0x34402d,
  1.65
);
scene.add(hemisphere);

const sunlight = new THREE.DirectionalLight(0xffe1b5, 2.7);
sunlight.position.set(-45, 70, 35);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
sunlight.shadow.camera.left = -75;
sunlight.shadow.camera.right = 75;
sunlight.shadow.camera.top = 75;
sunlight.shadow.camera.bottom = -75;
sunlight.shadow.bias = -0.00025;
scene.add(sunlight);

// ========================================
// GAME UI
// ========================================

const uiStyle = document.createElement('style');

uiStyle.textContent = `
#rrExtraUI {
  position:fixed;
  inset:0;
  pointer-events:none;
  z-index:8;
  font-family:Arial,sans-serif;
  color:white;
}
#rrStats {
  position:absolute;
  top:86px;
  left:14px;
  display:flex;
  gap:7px;
  flex-direction:column;
  text-shadow:0 2px 5px #000;
}
.rr-pill {
  background:rgba(8,17,20,.76);
  border:1px solid rgba(255,255,255,.18);
  border-radius:8px;
  padding:7px 10px;
  font-size:11px;
  letter-spacing:1px;
  min-width:105px;
}
#rrInventory {
  position:absolute;
  top:14px;
  right:12px;
  background:rgba(7,15,18,.8);
  border:1px solid #ffffff35;
  border-radius:10px;
  padding:9px 11px;
  font-size:11px;
  line-height:1.7;
}
#rrMessage {
  position:absolute;
  left:50%;
  top:22%;
  transform:translateX(-50%);
  background:#071216e8;
  border:1px solid #ffffff35;
  border-radius:8px;
  padding:10px 15px;
  font-size:12px;
  letter-spacing:1px;
  opacity:0;
  transition:opacity .2s;
  white-space:nowrap;
}
#rrActions {
  position:absolute;
  right:15px;
  bottom:100px;
  display:flex;
  flex-direction:column;
  gap:9px;
  pointer-events:auto;
}
.rr-action {
  border:1px solid #ffffff66;
  background:linear-gradient(145deg,#243b3e,#101b20);
  color:white;
  border-radius:50%;
  width:55px;
  height:55px;
  font-weight:700;
  font-size:10px;
  touch-action:none;
}
#rrDay {
  position:absolute;
  left:50%;
  top:14px;
  transform:translateX(-50%);
  font-size:11px;
  letter-spacing:2px;
  text-shadow:0 2px 5px #000;
}
#rrHint {
  position:absolute;
  left:50%;
  bottom:18px;
  transform:translateX(-50%);
  font-size:10px;
  text-shadow:0 2px 5px #000;
  white-space:nowrap;
}
@media(max-width:600px) {
  #rrStats {top:78px;left:8px}
  .rr-pill {font-size:10px;padding:6px 8px;min-width:90px}
  #rrInventory {top:10px;right:8px;font-size:10px}
  .rr-action {width:51px;height:51px}
}
`;

document.head.appendChild(uiStyle);

const extraUI = document.createElement('div');
extraUI.id = 'rrExtraUI';

extraUI.innerHTML = `
  <div id="rrDay">DAY 01 · 08:00</div>

  <div id="rrStats">
    <div class="rr-pill">HUNGER <b id="rrHunger">100</b>%</div>
    <div class="rr-pill">THIRST <b id="rrThirst">100</b>%</div>
    <div class="rr-pill">WOOD <b id="rrWood">0</b> · STONE <b id="rrStone">0</b></div>
    <div class="rr-pill">BERRIES <b id="rrBerries">0</b></div>
  </div>

  <div id="rrInventory">
    SURVIVAL KIT<br>
    Wood: <b id="rrInvWood">0</b><br>
    Stone: <b id="rrInvStone">0</b><br>
    Berries: <b id="rrInvBerries">0</b>
  </div>

  <div id="rrMessage"></div>

  <div id="rrActions">
    <button class="rr-action" id="rrJump">JUMP</button>
    <button class="rr-action" id="rrUse">INTERACT</button>
    <button class="rr-action" id="rrCraft">CAMPFIRE</button>
  </div>

  <div id="rrHint">
    MOVE · ROTATE CAMERA · COLLECT · SURVIVE
  </div>
`;

document.body.appendChild(extraUI);

const msgEl = $('rrMessage');
let messageTimer = 0;

function message(text) {
  msgEl.textContent = text;
  msgEl.style.opacity = '1';
  messageTimer = 2.3;
}

// ========================================
// TERRAIN
// ========================================

function terrainHeight(x, z) {
  const r = Math.hypot(x, z);

  const hills =
    Math.sin(x * 0.115) * 1.15 +
    Math.cos(z * 0.13) * 0.85 +
    Math.sin((x + z) * 0.075) +
    Math.cos((x - z) * 0.045) * 0.7;

  const center = Math.max(0, 1 - r / 39) * 3.3;
  const beach = r > 37 ? -Math.min(1.1, (r - 37) * 0.13) : 0;

  return Math.max(-0.25, hills * 0.34 + center + beach);
}

const terrainGeometry = new THREE.PlaneGeometry(
  104, 104, 100, 100
);

terrainGeometry.rotateX(-Math.PI / 2);

const terrainPositions = terrainGeometry.attributes.position;

for (let i = 0; i < terrainPositions.count; i++) {
  const x = terrainPositions.getX(i);
  const z = terrainPositions.getZ(i);

  terrainPositions.setY(
    i,
    Math.hypot(x, z) <= 49 ? terrainHeight(x, z) : -1.5
  );
}

terrainGeometry.computeVertexNormals();

const terrain = new THREE.Mesh(
  terrainGeometry,
  new THREE.MeshStandardMaterial({
    color: 0x59664a,
    roughness: 1
  })
);

terrain.receiveShadow = true;
world.add(terrain);

// Beach

const beach = new THREE.Mesh(
  new THREE.RingGeometry(37.5, 50.5, 128),
  new THREE.MeshStandardMaterial({
    color: 0xb8a17b,
    roughness: 1,
    side: THREE.DoubleSide
  })
);

beach.rotation.x = -Math.PI / 2;
beach.position.y = -0.05;
world.add(beach);

// ========================================
// OCEAN
// ========================================

const waterGeometry = new THREE.PlaneGeometry(
  650, 650, 65, 65
);

waterGeometry.rotateX(-Math.PI / 2);

const waterMaterial = new THREE.MeshStandardMaterial({
  color: 0x14536a,
  roughness: 0.25,
  metalness: 0.15
});

const water = new THREE.Mesh(
  waterGeometry,
  waterMaterial
);

water.position.y = -0.62;
scene.add(water);

const originalWaterPositions =
  waterGeometry.attributes.position.array.slice();

// ========================================
// TREES
// ========================================

const trunkMaterial = new THREE.MeshStandardMaterial({
  color: 0x493322,
  roughness: 1
});

const leafMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x1d3928 }),
  new THREE.MeshStandardMaterial({ color: 0x2b4a2d }),
  new THREE.MeshStandardMaterial({ color: 0x3d5a34 })
];

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(.17, .31, 4.3, 8),
    trunkMaterial
  );

  trunk.position.y = 2.1;
  trunk.castShadow = true;
  tree.add(trunk);

  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(2.15 - i * .35, 3.2, 8),
      leafMaterials[i]
    );

    crown.position.y = 4.15 + i * 1.15;
    crown.castShadow = true;
    tree.add(crown);
  }

  tree.position.set(x, terrainHeight(x, z), z);
  tree.scale.setScalar(scale);
  tree.rotation.y = Math.random() * Math.PI * 2;

  world.add(tree);
}

for (let i = 0; i < 92; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 12 + Math.random() * 25;

  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;

  if (Math.hypot(x, z) > 10) {
    createTree(x, z, .72 + Math.random() * .65);
  }
}

// ========================================
// ROCKS
// ========================================

const rockMaterial = new THREE.MeshStandardMaterial({
  color: 0x666960,
  roughness: 1
});

for (let i = 0; i < 58; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 10 + Math.random() * 38;
  const size = .45 + Math.random() * 1.35;

  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(size, 1),
    rockMaterial
  );

  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;

  rock.position.set(
    x,
    terrainHeight(x, z) + size * .35,
    z
  );

  rock.rotation.set(
    Math.random() * 2,
    Math.random() * 3,
    Math.random() * 2
  );

  rock.castShadow = true;
  rock.receiveShadow = true;

  world.add(rock);
}

// ========================================
// FOLIAGE
// ========================================

const plantMaterial = new THREE.MeshStandardMaterial({
  color: 0x345331,
  roughness: 1
});

for (let i = 0; i < 100; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 8 + Math.random() * 29;

  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;

  const plant = new THREE.Group();

  for (let j = 0; j < 5; j++) {
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(.13, 1.05, 5),
      plantMaterial
    );

    leaf.position.set(
      Math.cos(j * 1.25) * .28,
      .48,
      Math.sin(j * 1.25) * .28
    );

    leaf.rotation.z = -.35;
    plant.add(leaf);
  }

  plant.position.set(x, terrainHeight(x, z), z);
  plant.rotation.y = Math.random() * 6.28;

  world.add(plant);
}

// ========================================
// DISTANT MOUNTAINS
// ========================================

const mountainMaterial = new THREE.MeshStandardMaterial({
  color: 0x53615c,
  roughness: 1
});

for (let i = 0; i < 18; i++) {
  const angle = i / 18 * Math.PI * 2;

  const mountain = new THREE.Mesh(
    new THREE.ConeGeometry(
      8 + Math.random() * 8,
      18 + Math.random() * 18,
      7
    ),
    mountainMaterial
  );

  mountain.position.set(
    Math.cos(angle) * 90,
    5,
    Math.sin(angle) * 90
  );

  world.add(mountain);
}

// ========================================
// PLAYER
// ========================================

const player = new THREE.Group();
scene.add(player);

player.position.set(0, terrainHeight(0, 0), 0);

let character = null;
let mixer = null;
let playerReady = false;
let currentAction = null;

const animations = {};

function playAnimation(name) {
  const action = animations[name] || animations.idle;

  if (!action || action === currentAction) return;

  if (currentAction) currentAction.fadeOut(.18);

  action.reset();
  action.fadeIn(.18);
  action.play();

  currentAction = action;
}

function setupCharacter(gltf) {
  character = gltf.scene;

  character.traverse(object => {
    if (!object.isMesh) return;

    object.castShadow = true;
    object.receiveShadow = true;
  });

  const bounds = new THREE.Box3().setFromObject(character);
  const size = new THREE.Vector3();

  bounds.getSize(size);

  // Character height: 1.62 units
  character.scale.setScalar(1.25 / Math.max(size.y, .001));

  const fittedBounds = new THREE.Box3().setFromObject(character);
  character.position.y -= fittedBounds.min.y;

  player.add(character);

  mixer = new THREE.AnimationMixer(character);

  gltf.animations.forEach(clip => {
    const name = clip.name.toLowerCase();
    const action = mixer.clipAction(clip);

    if (name.includes('idle')) animations.idle = action;
    else if (name.includes('walk')) animations.walk = action;
    else if (name.includes('run') || name.includes('sprint')) {
      animations.run = action;
    }
    else if (name.includes('jump')) animations.jump = action;
  });

  if (!animations.idle && gltf.animations[0]) {
    animations.idle = mixer.clipAction(gltf.animations[0]);
  }

  if (!animations.walk && gltf.animations[1]) {
    animations.walk = mixer.clipAction(gltf.animations[1]);
  }

  if (!animations.run && gltf.animations[2]) {
    animations.run = mixer.clipAction(gltf.animations[2]);
  }

  playerReady = true;
  playAnimation('idle');

  loadingText.textContent = 'ISLAND READY';

  setTimeout(() => {
    loadingScreen.style.opacity = '0';

    setTimeout(() => {
      loadingScreen.style.display = 'none';
    }, 650);
  }, 500);
}

// ========================================
// LOAD MODEL
// ========================================

function startGame() {
  loadingText.textContent = 'Loading survivor...';

  const loader = new GLTFLoader();

  loader.load(
    MODEL_PATH,
    setupCharacter,

    progress => {
      if (progress.total > 0) {
        loadingText.textContent =
          `Loading survivor ${Math.round(progress.loaded / progress.total * 100)}%`;
      }
    },

    error => {
      console.error(error);
      loadingText.textContent = 'MODEL LOAD FAILED';
      message('CHECK SURVIVOR GLB FILE');
    }
  );
}

// ========================================
// MOBILE JOYSTICK
// ========================================

let moveX = 0;
let moveY = 0;
let joystickActive = false;
let joystickPointer = null;

function updateJoystick(event) {
  const rect = joystick.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  let dx = event.clientX - centerX;
  let dy = event.clientY - centerY;

  const maxDistance = rect.width * .34;
  const distance = Math.hypot(dx, dy);

  if (distance > maxDistance) {
    dx = dx / distance * maxDistance;
    dy = dy / distance * maxDistance;
  }

  moveX = dx / maxDistance;
  moveY = dy / maxDistance;

  stick.style.transform = `translate(${dx}px, ${dy}px)`;
}

joystick.addEventListener('pointerdown', event => {
  event.preventDefault();

  joystickActive = true;
  joystickPointer = event.pointerId;

  joystick.setPointerCapture(event.pointerId);
  updateJoystick(event);
});

joystick.addEventListener('pointermove', event => {
  if (!joystickActive || event.pointerId !== joystickPointer) return;
  updateJoystick(event);
});

function releaseJoystick(event) {
  if (event.pointerId !== joystickPointer) return;

  joystickActive = false;
  joystickPointer = null;

  moveX = 0;
  moveY = 0;

  stick.style.transform = 'translate(0px,0px)';
}

joystick.addEventListener('pointerup', releaseJoystick);
joystick.addEventListener('pointercancel', releaseJoystick);

// ========================================
// SPRINT
// ========================================

let sprinting = false;

sprintButton.addEventListener('pointerdown', event => {
  event.preventDefault();
  sprinting = true;
});

['pointerup', 'pointercancel', 'pointerleave'].forEach(eventName => {
  sprintButton.addEventListener(eventName, () => {
    sprinting = false;
  });
});

// ========================================
// KEYBOARD
// ========================================

const keys = {};

window.addEventListener('keydown', event => {
  keys[event.key.toLowerCase()] = true;
});

window.addEventListener('keyup', event => {
  keys[event.key.toLowerCase()] = false;
});

// ========================================
// CAMERA DRAG
// ========================================

let cameraYaw = 0;
let cameraPitch = .16;

let lookPointer = null;
let lastLookX = 0;
let lastLookY = 0;

renderer.domElement.addEventListener('pointerdown', event => {
  if (event.clientX < innerWidth * .42) return;

  if (event.target.closest && event.target.closest('button')) return;

  lookPointer = event.pointerId;
  lastLookX = event.clientX;
  lastLookY = event.clientY;

  renderer.domElement.setPointerCapture(event.pointerId);
});

renderer.domElement.addEventListener('pointermove', event => {
  if (lookPointer !== event.pointerId) return;

  const dx = event.clientX - lastLookX;
  const dy = event.clientY - lastLookY;

  lastLookX = event.clientX;
  lastLookY = event.clientY;

  cameraYaw -= dx * .006;

  cameraPitch = THREE.MathUtils.clamp(
    cameraPitch + dy * .003,
    -.05,
    .55
  );
});

function stopCameraDrag(event) {
  if (lookPointer === event.pointerId) {
    lookPointer = null;
  }
}

renderer.domElement.addEventListener('pointerup', stopCameraDrag);
renderer.domElement.addEventListener('pointercancel', stopCameraDrag);

// ========================================
// SURVIVAL SYSTEM
// ========================================

let health = 100;
let stamina = 100;
let hunger = 100;
let thirst = 100;

const inventory = {
  wood: 0,
  stone: 0,
  berries: 0
};

function updateHUD() {
  if (healthBar) healthBar.style.width = health + '%';
  if (staminaBar) staminaBar.style.width = stamina + '%';

  $('rrHunger').textContent = Math.round(hunger);
  $('rrThirst').textContent = Math.round(thirst);

  $('rrWood').textContent = inventory.wood;
  $('rrStone').textContent = inventory.stone;
  $('rrBerries').textContent = inventory.berries;

  $('rrInvWood').textContent = inventory.wood;
  $('rrInvStone').textContent = inventory.stone;
  $('rrInvBerries').textContent = inventory.berries;
}

// ========================================
// RESOURCES
// ========================================

const resources = [];

const resourceMaterials = {
  wood: new THREE.MeshStandardMaterial({
    color: 0x9a6334,
    roughness: .9
  }),

  stone: new THREE.MeshStandardMaterial({
    color: 0x9a9b91,
    roughness: 1
  }),

  berries: new THREE.MeshStandardMaterial({
    color: 0x9f2438,
    roughness: .55
  })
};

function addResource(type, x, z) {
  const group = new THREE.Group();

  let mesh;

  if (type === 'wood') {
    mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(.12, .15, 1.35, 7),
      resourceMaterials.wood
    );

    mesh.rotation.z = Math.PI / 2;
  }
  else if (type === 'stone') {
    mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(.42, 1),
      resourceMaterials.stone
    );
  }
  else {
    mesh = new THREE.Mesh(
      new THREE.SphereGeometry(.18, 8, 8),
      resourceMaterials.berries
    );

    for (let i = 0; i < 3; i++) {
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(.13, 7, 7),
        resourceMaterials.berries
      );

      berry.position.set((i - 1) * .22, .1, (i % 2) * .15);
      group.add(berry);
    }
  }

  mesh.castShadow = true;
  group.add(mesh);

  const y = terrainHeight(x, z) + .5;

  group.position.set(x, y, z);

  group.userData = {
    type,
    baseY: y,
    phase: Math.random() * 6
  };

  world.add(group);
  resources.push(group);
}

for (let i = 0; i < 24; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 9 + Math.random() * 30;

  addResource('wood', Math.cos(a) * r, Math.sin(a) * r);
}

for (let i = 0; i < 25; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 9 + Math.random() * 32;

  addResource('stone', Math.cos(a) * r, Math.sin(a) * r);
}

for (let i = 0; i < 20; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 8 + Math.random() * 27;

  addResource('berries', Math.cos(a) * r, Math.sin(a) * r);
}

function nearestResource(maxDistance = 2.6) {
  let best = null;
  let bestDistance = maxDistance;

  for (const resource of resources) {
    if (!resource.visible) continue;

    const distance = Math.hypot(
      resource.position.x - player.position.x,
      resource.position.z - player.position.z
    );

    if (distance < bestDistance) {
      best = resource;
      bestDistance = distance;
    }
  }

  return best;
}

function interact() {
  const resource = nearestResource();

  if (!resource) {
    message('MOVE CLOSER TO A RESOURCE');
    return;
  }

  const type = resource.userData.type;

  inventory[type] += type === 'wood' ? 2 : 1;

  world.remove(resource);
  resource.visible = false;

  message(
    type === 'wood'
      ? '+2 WOOD COLLECTED'
      : `+1 ${type.toUpperCase()} COLLECTED`
  );

  updateHUD();
}

// ========================================
// CAMPFIRE CRAFTING
// ========================================

let campfire = null;

function craftCampfire() {
  if (campfire) {
    message('CAMPFIRE ALREADY BUILT');
    return;
  }

  if (inventory.wood < 5 || inventory.stone < 3) {
    message('NEED 5 WOOD + 3 STONE');
    return;
  }

  inventory.wood -= 5;
  inventory.stone -= 3;

  const x = player.position.x + Math.sin(player.rotation.y) * 2;
  const z = player.position.z + Math.cos(player.rotation.y) * 2;

  const group = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(.65, .8, .16, 10),
    new THREE.MeshStandardMaterial({
      color: 0x48443b,
      roughness: 1
    })
  );

  base.position.y = .08;
  group.add(base);

  for (let i = 0; i < 5; i++) {
    const log = new THREE.Mesh(
      new THREE.CylinderGeometry(.09, .11, 1.15, 7),
      trunkMaterial
    );

    log.rotation.z = Math.PI / 2;
    log.rotation.y = i * Math.PI / 5;
    log.position.y = .22 + (i % 2) * .08;

    group.add(log);
  }

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(.34, 1, 8),
    new THREE.MeshBasicMaterial({
      color: 0xff7a19
    })
  );

  flame.position.y = .78;
  group.add(flame);

  const glow = new THREE.PointLight(0xff8a35, 2.1, 12);
  glow.position.y = 1.2;
  group.add(glow);

  group.position.set(x, terrainHeight(x, z), z);

  group.userData.flame = flame;
  group.userData.glow = glow;

  scene.add(group);
  campfire = group;

  message('CAMPFIRE BUILT');
  updateHUD();
}

// ========================================
// ACTION BUTTONS
// ========================================

let jumpQueued = false;

$('rrJump').addEventListener('pointerdown', event => {
  event.preventDefault();
  jumpQueued = true;
});

$('rrUse').addEventListener('pointerdown', event => {
  event.preventDefault();
  interact();
});

$('rrCraft').addEventListener('pointerdown', event => {
  event.preventDefault();
  craftCampfire();
});

// ========================================
// PLAYER MOVEMENT
// ========================================

const WALK_SPEED = 3.15;
const RUN_SPEED = 5.8;
const TURN_SPEED = 10;

let verticalVelocity = 0;
let grounded = true;

const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const direction = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();
const cameraDesired = new THREE.Vector3();

function updatePlayer(delta) {
  if (!playerReady) return;

  let x = moveX;
  let z = moveY;

  if (keys.w || keys.arrowup) z -= 1;
  if (keys.s || keys.arrowdown) z += 1;
  if (keys.a || keys.arrowleft) x -= 1;
  if (keys.d || keys.arrowright) x += 1;

  const length = Math.hypot(x, z);

  if (length > 1) {
    x /= length;
    z /= length;
  }

  const moving = Math.hypot(x, z) > .08;

  const running =
    moving &&
    (sprinting || keys.shift) &&
    stamina > 1;

  const speed = running ? RUN_SPEED : WALK_SPEED;

  if (moving) {
    forward.set(
      -Math.sin(cameraYaw),
      0,
      -Math.cos(cameraYaw)
    );

    right.set(
      Math.cos(cameraYaw),
      0,
      -Math.sin(cameraYaw)
    );

    direction.copy(right)
      .multiplyScalar(x)
      .addScaledVector(forward, -z)
      .normalize();

    player.position.addScaledVector(direction, speed * delta);

    const targetRotation = Math.atan2(
      direction.x,
      direction.z
    );

    let difference = Math.atan2(
      Math.sin(targetRotation - player.rotation.y),
      Math.cos(targetRotation - player.rotation.y)
    );

    player.rotation.y +=
      difference * Math.min(1, TURN_SPEED * delta);
  }

  if (jumpQueued && grounded) {
    verticalVelocity = 5.4;
    grounded = false;

    if (animations.jump) playAnimation('jump');
  }

  jumpQueued = false;

  verticalVelocity -= 14 * delta;
  player.position.y += verticalVelocity * delta;

  const floor = terrainHeight(
    player.position.x,
    player.position.z
  );

  if (player.position.y <= floor) {
    player.position.y = floor;
    verticalVelocity = 0;
    grounded = true;
  }

  if (running) {
    stamina = Math.max(0, stamina - 24 * delta);
  } else {
    stamina = Math.min(100, stamina + 13 * delta);
  }

  if (grounded) {
    playAnimation(
      moving
        ? (running ? 'run' : 'walk')
        : 'idle'
    );
  }

  const distance = Math.hypot(
    player.position.x,
    player.position.z
  );

  if (distance > 47) {
    const scale = 47 / distance;

    player.position.x *= scale;
    player.position.z *= scale;
  }
}

// ========================================
// THIRD-PERSON CAMERA
// ========================================

const cameraOffset = new THREE.Vector3(0, 4.2, 11);

function updateCamera(delta) {
  if (!playerReady) return;

  cameraDesired.set(
    player.position.x + Math.sin(cameraYaw) * cameraOffset.z,
    player.position.y + cameraOffset.y + cameraPitch * 3,
    player.position.z + Math.cos(cameraYaw) * cameraOffset.z
  );

  camera.position.lerp(
    cameraDesired,
    1 - Math.pow(.001, delta)
  );

  cameraTarget.set(
    player.position.x,
    player.position.y + 1.12,
    player.position.z
  );

  camera.lookAt(cameraTarget);
}

// ========================================
// DAY AND NIGHT
// ========================================

let worldTime = 8 * 60;
let dayCount = 1;

let elapsed = 0;

function updateDayNight(delta) {
  worldTime += delta * 1.25;

  if (worldTime >= 1440) {
    worldTime -= 1440;
    dayCount++;
  }

  const hour = Math.floor(worldTime / 60);
  const minute = Math.floor(worldTime % 60);

  $('rrDay').textContent =
    `DAY ${String(dayCount).padStart(2, '0')} · ` +
    `${String(hour).padStart(2, '0')}:` +
    `${String(minute).padStart(2, '0')}`;

  const daylight = THREE.MathUtils.clamp(
    Math.sin(worldTime / 1440 * Math.PI * 2 - Math.PI / 2) * .5 + .55,
    .12,
    1
  );

  sunlight.intensity = .45 + daylight * 2.35;
  hemisphere.intensity = .55 + daylight * 1.15;

  const night = 1 - daylight;

  scene.background.setRGB(
    .61 - night * .38,
    .73 - night * .42,
    .78 - night * .28
  );

  scene.fog.color.copy(scene.background);

  renderer.toneMappingExposure = .82 + daylight * .34;
}

// ========================================
// GAME LOOP
// ========================================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), .04);

  elapsed += delta;

  if (mixer) mixer.update(delta);

  updatePlayer(delta);
  updateCamera(delta);
  updateDayNight(delta);

  // Ocean waves
  const positions = waterGeometry.attributes.position.array;

  for (
    let i = 0;
    i < waterGeometry.attributes.position.count;
    i++
  ) {
    const x = originalWaterPositions[i * 3];
    const z = originalWaterPositions[i * 3 + 2];

    positions[i * 3 + 1] =
      originalWaterPositions[i * 3 + 1] +
      Math.sin(x * .055 + elapsed * 1.2) * .07 +
      Math.cos(z * .07 + elapsed) * .05;
  }

  waterGeometry.attributes.position.needsUpdate = true;

  // Floating pickups
  for (const resource of resources) {
    if (!resource.visible) continue;

    resource.position.y =
      resource.userData.baseY +
      Math.sin(elapsed * 2 + resource.userData.phase) * .09;

    resource.rotation.y += delta * .35;
  }

  // Campfire animation
  if (campfire) {
    const flame = campfire.userData.flame;

    flame.scale.set(
      1 + Math.sin(elapsed * 14) * .08,
      1 + Math.sin(elapsed * 17) * .13,
      1 + Math.cos(elapsed * 13) * .08
    );

    campfire.userData.glow.intensity =
      1.7 + Math.sin(elapsed * 12) * .35;
  }

  // Survival drain
  hunger = Math.max(0, hunger - delta * .035);
  thirst = Math.max(0, thirst - delta * .055);

  if (hunger <= 0 || thirst <= 0) {
    health = Math.max(0, health - delta * 1.2);
  }

  if (messageTimer > 0) {
    messageTimer -= delta;

    if (messageTimer <= 0) {
      msgEl.style.opacity = '0';
    }
  }

  updateHUD();

  renderer.render(scene, camera);
}

// ========================================
// RESIZE
// ========================================

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
});

// ========================================
// START
// ========================================

camera.position.set(0, 4.2, 9);
camera.lookAt(0, 1, 0);

updateHUD();
startGame();
animate();
