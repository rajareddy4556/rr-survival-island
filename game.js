import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

// ========================================
// RR SURVIVAL ISLAND
// ========================================

const MODEL_PATH = './assets/characters/survivor.glb';

const canvas = document.getElementById('gameCanvas');
const loadingScreen = document.getElementById('loadingScreen');
const loadingText = document.getElementById('loadingText');

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
const sprintButton = document.getElementById('sprintButton');

const healthBar = document.getElementById('healthBar');
const staminaBar = document.getElementById('staminaBar');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eafb0);
scene.fog = new THREE.Fog(0x9eafb0, 45, 180);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

// ========================================
// LIGHTING
// ========================================

scene.add(
  new THREE.HemisphereLight(0xc9d9e3, 0x35412c, 1.8)
);

const sunlight = new THREE.DirectionalLight(0xffdfb0, 2.8);
sunlight.position.set(-35, 55, 25);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(1024, 1024);
sunlight.shadow.camera.left = -65;
sunlight.shadow.camera.right = 65;
sunlight.shadow.camera.top = 65;
sunlight.shadow.camera.bottom = -65;
sunlight.shadow.bias = -0.0003;
scene.add(sunlight);

// ========================================
// ISLAND ENVIRONMENT
// ========================================

const world = new THREE.Group();
scene.add(world);

// Main island ground
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(52, 96),
  new THREE.MeshStandardMaterial({
    color: 0x526047,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.05;
ground.receiveShadow = true;
world.add(ground);

// Beach ring
const beach = new THREE.Mesh(
  new THREE.RingGeometry(38, 52, 96),
  new THREE.MeshStandardMaterial({
    color: 0xb5a17b,
    roughness: 1
  })
);

beach.rotation.x = -Math.PI / 2;
beach.position.y = 0.02;
world.add(beach);

// Water surrounding island
const waterMaterial = new THREE.MeshStandardMaterial({
  color: 0x174e64,
  roughness: 0.25,
  metalness: 0.12
});

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  waterMaterial
);

water.rotation.x = -Math.PI / 2;
water.position.y = -0.4;
scene.add(water);

// Underwater island edge
const islandEdge = new THREE.Mesh(
  new THREE.CylinderGeometry(39, 47, 7, 64, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0x554a39,
    roughness: 1,
    side: THREE.DoubleSide
  })
);

islandEdge.position.y = -3.5;
world.add(islandEdge);

// ========================================
// TREES
// ========================================

const trunkMaterial = new THREE.MeshStandardMaterial({
  color: 0x493321,
  roughness: 1
});

const leafMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x263d28, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x344c2c, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x405534, roughness: 1 })
];

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.32, 4.2, 9),
    trunkMaterial
  );

  trunk.position.y = 2.1;
  trunk.castShadow = true;
  tree.add(trunk);

  for (let i = 0; i < 3; i++) {
    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(2.2 - i * 0.35, 3.2, 9),
      leafMaterials[i]
    );

    leaves.position.y = 4.2 + i * 1.25;
    leaves.castShadow = true;
    tree.add(leaves);
  }

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  world.add(tree);
}

// Keep trees away from the beach and starting point
for (let i = 0; i < 65; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 13 + Math.random() * 23;

  const x = Math.cos(angle) * distance;
  const z = Math.sin(angle) * distance;

  if (Math.sqrt(x * x + z * z) > 10) {
    createTree(x, z, 0.75 + Math.random() * 0.7);
  }
}

// ========================================
// ROCKS
// ========================================

const rockMaterial = new THREE.MeshStandardMaterial({
  color: 0x62645c,
  roughness: 1
});

for (let i = 0; i < 45; i++) {
  const size = 0.5 + Math.random() * 1.6;

  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(size, 1),
    rockMaterial
  );

  const angle = Math.random() * Math.PI * 2;
  const distance = 12 + Math.random() * 35;

  rock.position.set(
    Math.cos(angle) * distance,
    size * 0.35,
    Math.sin(angle) * distance
  );

  rock.rotation.set(
    Math.random() * 2,
    Math.random() * 2,
    Math.random() * 2
  );

  rock.castShadow = true;
  rock.receiveShadow = true;

  world.add(rock);
}

// ========================================
// DISTANT MOUNTAINS
// ========================================

const mountainMaterial = new THREE.MeshStandardMaterial({
  color: 0x46534d,
  roughness: 1
});

for (let i = 0; i < 12; i++) {
  const angle = (i / 12) * Math.PI * 2;

  const mountain = new THREE.Mesh(
    new THREE.ConeGeometry(10 + Math.random() * 7, 20 + Math.random() * 10, 7),
    mountainMaterial
  );

  mountain.position.set(
    Math.cos(angle) * 82,
    8,
    Math.sin(angle) * 82
  );

  mountain.castShadow = true;
  world.add(mountain);
}

// ========================================
// PLAYER CHARACTER
// ========================================

const player = new THREE.Group();
scene.add(player);

let character = null;
let mixer = null;
let currentAction = null;
let playerReady = false;

const animations = {};

function playAnimation(name) {
  const nextAction = animations[name] || animations.idle;

  if (!nextAction || nextAction === currentAction) return;

  if (currentAction) {
    currentAction.fadeOut(0.2);
  }

  nextAction.reset();
  nextAction.fadeIn(0.2);
  nextAction.play();

  currentAction = nextAction;
}

function setupCharacter(gltf) {
  character = gltf.scene;

  character.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;

      if (object.material) {
        object.material.side = THREE.FrontSide;
      }
    }
  });

  // Fit model to approximately 1.8 world units tall
  const originalBounds = new THREE.Box3().setFromObject(character);
  const originalSize = new THREE.Vector3();
  originalBounds.getSize(originalSize);

  const originalHeight = originalSize.y || 1;
  character.scale.setScalar(1.8 / originalHeight);

  const scaledBounds = new THREE.Box3().setFromObject(character);
  character.position.y -= scaledBounds.min.y;

  player.add(character);

  mixer = new THREE.AnimationMixer(character);

  // Identify animations by clip names
  gltf.animations.forEach(clip => {
    const name = clip.name.toLowerCase();
    const action = mixer.clipAction(clip);

    if (name.includes('idle')) {
      animations.idle = action;
    } else if (name.includes('walk')) {
      animations.walk = action;
    } else if (
      name.includes('run') ||
      name.includes('sprint')
    ) {
      animations.run = action;
    }
  });

  // Fallback for differently named animation clips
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

  loadingText.textContent = 'SURVIVAL ISLAND';

  setTimeout(() => {
    loadingScreen.style.opacity = '0';

    setTimeout(() => {
      loadingScreen.style.display = 'none';
    }, 650);
  }, 800);
}

// ========================================
// AUTOMATIC GLB LOADING
// ========================================

function startGame() {
  loadingText.textContent = 'Loading survivor...';

  const loader = new GLTFLoader();

  loader.load(
    MODEL_PATH,

    gltf => {
      setupCharacter(gltf);
    },

    progress => {
      if (progress.total > 0) {
        const percent = Math.round(
          (progress.loaded / progress.total) * 100
        );

        loadingText.textContent = `Loading survivor ${percent}%`;
      }
    },

    error => {
      console.error('GLB loading error:', error);
      loadingText.textContent =
        'MODEL LOAD FAILED — Check assets/characters/survivor.glb';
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

  const maxDistance = rect.width * 0.34;
  const distance = Math.hypot(dx, dy);

  if (distance > maxDistance) {
    dx = (dx / distance) * maxDistance;
    dy = (dy / distance) * maxDistance;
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

  stick.style.transform = 'translate(0px, 0px)';
}

joystick.addEventListener('pointerup', releaseJoystick);
joystick.addEventListener('pointercancel', releaseJoystick);

// ========================================
// SPRINT BUTTON
// ========================================

let sprinting = false;

sprintButton.addEventListener('pointerdown', event => {
  event.preventDefault();
  sprinting = true;
});

sprintButton.addEventListener('pointerup', () => {
  sprinting = false;
});

sprintButton.addEventListener('pointercancel', () => {
  sprinting = false;
});

sprintButton.addEventListener('pointerleave', () => {
  sprinting = false;
});

// ========================================
// KEYBOARD CONTROLS
// ========================================

const keys = {};

window.addEventListener('keydown', event => {
  keys[event.key.toLowerCase()] = true;
});

window.addEventListener('keyup', event => {
  keys[event.key.toLowerCase()] = false;
});

// ========================================
// PLAYER MOVEMENT
// ========================================

const WALK_SPEED = 3.2;
const RUN_SPEED = 6.2;
const TURN_SPEED = 9;

let health = 100;
let stamina = 100;

const direction = new THREE.Vector3();
const cameraForward = new THREE.Vector3();
const cameraRight = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);

function updatePlayer(delta) {
  if (!playerReady) return;

  let x = moveX;
  let z = moveY;

  if (keys['w'] || keys['arrowup']) z -= 1;
  if (keys['s'] || keys['arrowdown']) z += 1;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;

  const inputLength = Math.hypot(x, z);

  if (inputLength > 1) {
    x /= inputLength;
    z /= inputLength;
  }

  const moving = inputLength > 0.08;
  const wantsRun = sprinting || keys['shift'];
  const isRunning = moving && wantsRun && stamina > 1;

  const speed = isRunning ? RUN_SPEED : WALK_SPEED;

  if (moving) {
    camera.getWorldDirection(cameraForward);
    cameraForward.y = 0;
    cameraForward.normalize();

    cameraRight.crossVectors(cameraForward, worldUp).normalize();

    direction.set(0, 0, 0);
    direction.addScaledVector(cameraRight, x);
    direction.addScaledVector(cameraForward, -z);
    direction.normalize();

    player.position.addScaledVector(direction, speed * delta);

    // Face movement direction
    const targetRotation = Math.atan2(direction.x, direction.z);

    let difference = targetRotation - player.rotation.y;

    difference = Math.atan2(
      Math.sin(difference),
      Math.cos(difference)
    );

    player.rotation.y += difference * Math.min(1, TURN_SPEED * delta);
  }

  // Stamina management
  if (isRunning) {
    stamina = Math.max(0, stamina - 22 * delta);
  } else {
    stamina = Math.min(100, stamina + 12 * delta);
  }

  if (moving) {
    playAnimation(isRunning ? 'run' : 'walk');
  } else {
    playAnimation('idle');
  }

  healthBar.style.width = health + '%';
  staminaBar.style.width = stamina + '%';
}

// ========================================
// THIRD-PERSON CAMERA
// ========================================

const cameraOffset = new THREE.Vector3(0, 3.2, 6.5);
const cameraTarget = new THREE.Vector3();

camera.position.set(0, 4, 9);
camera.lookAt(0, 1, 0);

function updateCamera(delta) {
  if (!playerReady) return;

  const desiredPosition = cameraOffset.clone();

  desiredPosition.applyAxisAngle(worldUp, player.rotation.y);
  desiredPosition.add(player.position);

  camera.position.lerp(
    desiredPosition,
    1 - Math.pow(0.001, delta)
  );

  cameraTarget.copy(player.position);
  cameraTarget.y += 1.35;

  camera.lookAt(cameraTarget);
}

// ========================================
// WORLD BOUNDARY
// ========================================

function keepPlayerOnIsland() {
  const distance = Math.hypot(player.position.x, player.position.z);
  const maxDistance = 48;

  if (distance > maxDistance) {
    const scale = maxDistance / distance;

    player.position.x *= scale;
    player.position.z *= scale;
  }
}

// ========================================
// RESIZE
// ========================================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});

// ========================================
// GAME LOOP
// ========================================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (mixer) {
    mixer.update(delta);
  }

  updatePlayer(delta);
  keepPlayerOnIsland();
  updateCamera(delta);

  renderer.render(scene, camera);
}

// ========================================
// START GAME
// ========================================

startGame();
animate();