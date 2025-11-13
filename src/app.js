import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const stores = {
  default: {
    texture:
      'https://images.unsplash.com/photo-1490111718993-d98654ce6cf7?auto=format&fit=crop&w=2400&q=80',
    description:
      '旗舰店以明亮的中庭空间为核心，通过镜面陈列与金属线条凸显现代感，适合展示品牌主线系列。'
  },
  loft: {
    texture:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2400&q=80',
    description:
      '都市体验店以黑灰色调打造沉浸式体验，Loft 区域保留粗粝材质，与高端运动支线相呼应。'
  },
  boho: {
    texture:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=2400&q=80',
    description:
      '波西米亚主题店采用柔和暖色灯光，搭配藤编与植物装置，营造假日度假氛围，展示度假系列。'
  }
};

const sceneContainer = document.getElementById('sceneContainer');
const storeSelect = document.getElementById('storeSelect');
const storeDescription = document.getElementById('storeDescription');
const autoRotateBtn = document.getElementById('autoRotateBtn');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 2, 0.1, 1000);
camera.position.set(0, 0, 0.01);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(sceneContainer.clientWidth, sceneContainer.clientHeight);
sceneContainer.appendChild(renderer.domElement);

const geometry = new THREE.SphereGeometry(500, 60, 40);
geometry.scale(-1, 1, 1);

const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin('anonymous');

const sphereMaterial = new THREE.MeshBasicMaterial();
const sphere = new THREE.Mesh(geometry, sphereMaterial);
scene.add(sphere);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enableZoom = true;
controls.rotateSpeed = -0.25;
controls.dampingFactor = 0.08;
controls.minDistance = 0.2;
controls.maxDistance = 5;
controls.enablePan = false;
controls.target.set(0, 0, 0);

let autoRotate = false;
let activeStoreKey = 'default';
let pendingStoreKey = null;
const textureCache = new Map();

function loadStoreTexture(key) {
  if (textureCache.has(key)) {
    return Promise.resolve(textureCache.get(key));
  }

  return new Promise((resolve, reject) => {
    const store = stores[key];
    if (!store) {
      reject(new Error(`未知门店：${key}`));
      return;
    }

    textureLoader.load(
      store.texture,
      (loadedTexture) => {
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        textureCache.set(key, loadedTexture);
        resolve(loadedTexture);
      },
      undefined,
      (error) => {
        reject(error);
      }
    );
  });
}

async function updateMaterial(key) {
  if (!stores[key]) {
    console.warn(`尝试切换到未配置的门店：${key}`);
    return;
  }

  pendingStoreKey = key;
  storeDescription.textContent = stores[key].description;
  storeSelect.value = key;

  try {
    const texture = await loadStoreTexture(key);
    if (pendingStoreKey !== key) {
      return;
    }

    sphereMaterial.map = texture;
    sphereMaterial.needsUpdate = true;
    activeStoreKey = key;
  } catch (error) {
    console.error('加载门店全景失败：', error);
    if (pendingStoreKey === key) {
      storeDescription.textContent = '图片加载失败，请检查网络后重试。';
    }
  }
}

function handleStoreChange(event) {
  const key = event.target.value;
  if (key === activeStoreKey) {
    return;
  }
  updateMaterial(key);
}

storeSelect.addEventListener('change', handleStoreChange);
storeSelect.addEventListener('input', handleStoreChange);

autoRotateBtn.addEventListener('click', () => {
  autoRotate = !autoRotate;
  autoRotateBtn.textContent = autoRotate ? '关闭自动旋转' : '开启自动旋转';
});

renderer.domElement.addEventListener('dblclick', () => {
  controls.reset();
});

function animate() {
  requestAnimationFrame(animate);
  if (autoRotate) {
    sphere.rotation.y += 0.0008 * renderer.getPixelRatio();
  }
  controls.update();
  renderer.render(scene, camera);
}

function onWindowResize() {
  const { clientWidth, clientHeight } = sceneContainer;
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(clientWidth, clientHeight);
}

window.addEventListener('resize', onWindowResize);

autoRotateBtn.textContent = '开启自动旋转';
updateMaterial('default');
animate();
