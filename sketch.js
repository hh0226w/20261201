// 宣告 Three.js 場景、透視攝影機與 WebGL 渲染器
let scene, camera, renderer;

// 宣告控制攝影機縮放視距的 viewSize 變數
let viewSize = 54;

// 宣告攝影機觀察與旋轉的中心點
const lookAtTarget = new THREE.Vector3(0, 1, 2);

// 宣告球座標角度（左鍵拖曳旋轉、右鍵拖曳平移、滾輪縮放）
let camYaw = 0.78;

// 宣告攝影機仰角（弧度）
let camPitch = 0.68;

// 宣告是否為第一人稱視角（按 I 鍵切換）
let isFirstPerson = false;

// 宣告第一人稱水平朝向（弧度，0 表示朝 +Z，Math.PI 表示朝 -Z）
let fpYaw = Math.PI;

// 宣告第一人稱上下俯仰角（弧度，正值向上看、負值向下看）
let fpPitch = -0.05;

// 宣告是否正在拖曳旋轉或平移
let isDraggingRotate = false;

// 宣告是否正在拖曳平移
let isDraggingPan = false;

// 宣告上一次滑鼠座標
let lastMouseX = 0;

// 宣告上一次滑鼠 Y 座標
let lastMouseY = 0;

// 宣告調色盤物件 C（修改 C.orange 可讓所有引用它的物件一起變色）
const C = {
  // 淡藍色水面顏色
  water: 0x7dd3fc,
  // 淡藍天空背景顏色
  skyDay: 0xdbeafe,
  // 夜晚深藍天空顏色
  skyNight: 0x0f172a,
  // 橘色系（改這裡會讓樹冠、長椅、路燈、屋頂等一起變色）
  orange: 0xf97316,
  // 平台頂面淺灰材質色
  platformTop: 0xe2e8f0,
  // 黃色欄杆與集章點色
  yellow: 0xfacc15
};

// 宣告放大後的天安門島邊界設定（中心 x=14, z=-40, w=26, d=24，留邊距確保不離開島嶼）
const TIANANMEN_BOUNDS = {
  minX: 2.5,
  maxX: 25.5,
  minZ: -49.5,
  maxZ: -29.5
};

// 宣告摩天輪島位置、摩天輪狀態與煙火粒子陣列
const FERRIS_ISLAND = { x: -44, z: -22, w: 22, d: 22 };
let ferrisWheelGroup = null;
let ferrisRotorGroup = null;
let ferrisCabins = [];
let ferrisAngle = 0;
let isRidingFerris = false;
let fireworkBursts = [];
let fireworkSpawnTimer = 0;

// 宣告平台陣列
let platforms = [];

// 宣告橋樑線段陣列（用於判斷角色是否走在橋上）
let bridges = [];

// 宣告集章點陣列
let stampPoints = [];

// 宣告路燈燈頭陣列（按 N 鍵可發光）
let lampHeads = [];

// 宣告走路路人陣列（walkers）
let walkers = [];

// 宣告所有動態移動物件
let movingAgents = [];

// 宣告所有敞篷跑車清單（供玩家靠近按 Y 鍵乘坐）
let convertibleCars = [];

// 宣告高空捷運車站、車廂與搭乘狀態
const METRO_FARE = 5;
const METRO_ELEVATION = 11.5;
let metroStations = [];
let metroTrainGroup = null;
let metroTrainProgress = 0;
let metroTrainSpeed = 0.0022;
let metroPassengers = []; // 儲存 { kind: 'player' | 'npc', agent: ..., destStationIndex: number, boardCooldown: number }
let stationPickerEl = null;
let pendingFromStation = null;

// 宣告玩家生命值、受傷冷卻與抗議賺幣冷卻
let playerHp = 100;
let hurtCooldown = 0;
let protestCoinCooldown = 0;
let statusBannerEl = null;

// 宣告玩家控制物件狀態
let playerState = {
  mesh: null,
  leftLeg: null,
  rightLeg: null,
  leftArm: null,
  rightArm: null,
  baseY: 1.2,
  walkSpeed: 0.18,
  driveSpeed: 0.3,
  animPhase: 0,
  drivingCar: null
};

// 宣告目前按下的按鍵集合（同時存 e.key 與 e.code 避免卡鍵）
const pressedKeys = new Set();

// 宣告空中飛機群組與螺旋槳參考
let airplaneGroup, airplanePropeller;

// 宣告飛機盤旋角度
let airplaneAngle = 0;

// 宣告金幣陣列
let coins = [];

// 宣告得分與集章集合（起始給 20 分方便體驗 5 元搭捷運）
let score = 20;

// 宣告已集章平台名稱集合
let stampedPlatforms = new Set();

// 宣告是否為晚上模式
let isNightMode = false;

// 宣告環境光與太陽光
let ambientLight, dirLight;

// 宣告左上角 HUD 與錯誤提示元素
let hudEl, errEl;

// 宣告上一幀時間戳記
let lastFrameTime = 0;

// 顯示短暫提示訊息
function showBanner(text, bgColor = 'rgba(15, 23, 42, 0.88)') {
  // 若尚未建立提示框則建立
  if (!statusBannerEl) {
    // 建立 div
    statusBannerEl = document.createElement('div');
    // 固定定位
    statusBannerEl.style.position = 'fixed';
    // 底部偏上
    statusBannerEl.style.bottom = '54px';
    // 水平置中
    statusBannerEl.style.left = '50%';
    // 置中位移
    statusBannerEl.style.transform = 'translateX(-50%)';
    // 內距
    statusBannerEl.style.padding = '8px 16px';
    // 圓角
    statusBannerEl.style.borderRadius = '999px';
    // 文字色
    statusBannerEl.style.color = '#ffffff';
    // 字級
    statusBannerEl.style.fontSize = '13px';
    // 字型
    statusBannerEl.style.fontFamily = 'sans-serif';
    // 層級
    statusBannerEl.style.zIndex = '40';
    // 不擋點擊
    statusBannerEl.style.pointerEvents = 'none';
    // 加入頁面
    document.body.appendChild(statusBannerEl);
  }
  // 設定背景
  statusBannerEl.style.background = bgColor;
  // 設定文字
  statusBannerEl.textContent = text;
  // 顯示
  statusBannerEl.style.display = 'block';
  // 清除舊計時器
  if (statusBannerEl._hideTimer) clearTimeout(statusBannerEl._hideTimer);
  // 2.6 秒後隱藏
  statusBannerEl._hideTimer = setTimeout(() => {
    // 隱藏提示
    if (statusBannerEl) statusBannerEl.style.display = 'none';
  }, 2600);
}

// 在畫面上顯示錯誤訊息（避免發生例外時畫面全黑看不出原因）
function showError(msg) {
  // 若尚未建立錯誤框則建立
  if (!errEl) {
    // 建立 div
    errEl = document.createElement('div');
    // 固定定位
    errEl.style.position = 'fixed';
    // 底部間距
    errEl.style.bottom = '14px';
    // 左側間距
    errEl.style.left = '14px';
    // 紅色背景
    errEl.style.background = 'rgba(185, 28, 28, 0.92)';
    // 白色文字
    errEl.style.color = '#ffffff';
    // 內距
    errEl.style.padding = '10px 14px';
    // 圓角
    errEl.style.borderRadius = '8px';
    // 字型
    errEl.style.fontFamily = 'monospace';
    // 字級
    errEl.style.fontSize = '13px';
    // 最高層級
    errEl.style.zIndex = '9999';
    // 加入頁面
    document.body.appendChild(errEl);
  }
  // 填入錯誤文字
  errEl.textContent = '錯誤：' + msg;
}

// 捕捉全域未處理的 JS 錯誤並顯示在畫面上
window.addEventListener('error', (e) => {
  // 顯示錯誤
  showError(e.message || String(e));
});

// 數值夾制輔助函式（確保 val 落在 min 與 max 之間）
function clamp(val, min, max) {
  // 回傳限制後的數值
  return Math.max(min, Math.min(max, val));
}

// 計算點 (px, pz) 到線段 (ax, az)-(bx, bz) 的最短距離
function distToSegment2D(px, pz, ax, az, bx, bz) {
  // 線段 X 分量
  const vx = bx - ax;
  // 線段 Z 分量
  const vz = bz - az;
  // 起點到點 X 分量
  const wx = px - ax;
  // 起點到點 Z 分量
  const wz = pz - az;
  // 線段長度平方
  const lenSq = vx * vx + vz * vz;
  // 退化為單點情況
  if (lenSq === 0) return Math.hypot(px - ax, pz - az);
  // 投影比例 t 限制在 [0, 1]
  const t = clamp((wx * vx + wz * vz) / lenSq, 0, 1);
  // 最近點 X
  const projX = ax + t * vx;
  // 最近點 Z
  const projZ = az + t * vz;
  // 回傳距離
  return Math.hypot(px - projX, pz - projZ);
}

// 判斷座標 (x, z) 是否在平台陸地或橋樑上（避免人與車走在水面上）
function isOnWalkableSurface(x, z, margin = 0.45) {
  // 1. 檢查是否在任一島嶼／平台頂面範圍內
  for (let i = 0; i < platforms.length; i++) {
    // 平台資料
    const p = platforms[i];
    // 半寬（扣掉邊緣緩衝）
    const halfW = Math.max(0.5, p.w / 2 - margin);
    // 半深（扣掉邊緣緩衝）
    const halfD = Math.max(0.5, p.d / 2 - margin);
    // 判斷是否在矩形範圍內
    if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
      // 在陸地上
      return true;
    }
  }
  // 2. 檢查是否在任一座橋樑橋面上
  for (let i = 0; i < bridges.length; i++) {
    // 橋樑資料
    const b = bridges[i];
    // 點到橋中心線距離
    const d = distToSegment2D(x, z, b.start.x, b.start.z, b.end.x, b.end.z);
    // 橋面可走半寬
    const halfBridgeW = Math.max(0.45, b.width / 2 - 0.3);
    // 判斷是否在橋面上
    if (d <= halfBridgeW) {
      // 在橋樑上
      return true;
    }
  }
  // 既不在島上也不在橋上，視為水面不可走
  return false;
}

// 產生天安門島內合法的隨機目標點
function randomTiananmenPoint(y = 1.2) {
  // 隨機 X
  const rx = TIANANMEN_BOUNDS.minX + Math.random() * (TIANANMEN_BOUNDS.maxX - TIANANMEN_BOUNDS.minX);
  // 隨機 Z
  const rz = TIANANMEN_BOUNDS.minZ + Math.random() * (TIANANMEN_BOUNDS.maxZ - TIANANMEN_BOUNDS.minZ);
  // 回傳向量座標
  return new THREE.Vector3(rx, y, rz);
}

// 建立黃黑斜條紋 Canvas 貼圖
function createHazardStripeTexture() {
  // 建立離屏畫布
  const canvas = document.createElement('canvas');
  // 寬度
  canvas.width = 256;
  // 高度
  canvas.height = 256;
  // 2D 環境
  const ctx = canvas.getContext('2d');
  // 黃色底色
  ctx.fillStyle = '#facc15';
  // 填滿背景
  ctx.fillRect(0, 0, 256, 256);
  // 黑色條紋
  ctx.fillStyle = '#1e293b';
  // 繪製斜條紋
  for (let i = -256; i < 512; i += 64) {
    // 開始路徑
    ctx.beginPath();
    // 左上
    ctx.moveTo(i, 0);
    // 右上
    ctx.lineTo(i + 32, 0);
    // 右下
    ctx.lineTo(i + 32 - 256, 256);
    // 左下
    ctx.lineTo(i - 256, 256);
    // 封閉路徑
    ctx.closePath();
    // 填滿黑色
    ctx.fill();
  }
  // 建立紋理
  const tex = new THREE.CanvasTexture(canvas);
  // 水平重複
  tex.wrapS = THREE.RepeatWrapping;
  // 垂直重複
  tex.wrapT = THREE.RepeatWrapping;
  // 重複次數
  tex.repeat.set(4, 0.5);
  // 回傳
  return tex;
}

// 幾何體輔助函式：方塊（避開 p5.js 的 box() 名稱）
function makeBox(w, h, d, color, flat = true, roughness = 0.7) {
  // 材質
  const mat = new THREE.MeshStandardMaterial({
    color: color,
    roughness: roughness,
    flatShading: flat
  });
  // 方塊網格
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  // 投射陰影
  mesh.castShadow = true;
  // 接收陰影
  mesh.receiveShadow = true;
  // 回傳
  return mesh;
}

// 幾何體輔助函式：圓柱
function makeCyl(rTop, rBot, h, seg, color, flat = true, roughness = 0.7) {
  // 材質
  const mat = new THREE.MeshStandardMaterial({
    color: color,
    roughness: roughness,
    flatShading: flat
  });
  // 圓柱網格
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
  // 投射陰影
  mesh.castShadow = true;
  // 接收陰影
  mesh.receiveShadow = true;
  // 回傳
  return mesh;
}

// 幾何體輔助函式：球體
function makeBall(r, detail, color, flat = true, roughness = 0.6) {
  // 材質
  const mat = new THREE.MeshStandardMaterial({
    color: color,
    roughness: roughness,
    flatShading: flat
  });
  // 球體網格
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), mat);
  // 投射陰影
  mesh.castShadow = true;
  // 接收陰影
  mesh.receiveShadow = true;
  // 回傳
  return mesh;
}

// 為角色群組加上左右手與左右腳的輔助函式
function attachLimbs(group, options = {}) {
  // 腿色
  const legColor = options.legColor || 0x1e293b;
  // 手臂色
  const armColor = options.armColor || 0xfdba74;
  // 軀幹中心高度
  const bodyY = options.bodyY || 0.75;
  // 腿高
  const legH = options.legH || 0.46;
  // 手高
  const armH = options.armH || 0.42;

  // 左腳
  const leftLeg = makeBox(0.14, legH, 0.14, legColor);
  // 位置
  leftLeg.position.set(-0.11, legH / 2, 0);
  // 加入群組
  group.add(leftLeg);

  // 右腳
  const rightLeg = makeBox(0.14, legH, 0.14, legColor);
  // 位置
  rightLeg.position.set(0.11, legH / 2, 0);
  // 加入群組
  group.add(rightLeg);

  // 左手
  const leftArm = makeBox(0.12, armH, 0.12, armColor);
  // 位置
  leftArm.position.set(-0.29, bodyY, 0);
  // 加入群組
  group.add(leftArm);

  // 右手
  const rightArm = makeBox(0.12, armH, 0.12, armColor);
  // 位置
  rightArm.position.set(0.29, bodyY, 0);
  // 加入群組
  group.add(rightArm);

  // 回傳四肢參考
  return { leftLeg, rightLeg, leftArm, rightArm };
}

// 建立摩天輪島上的大型摩天輪（可搭乘、晚上發光）
function buildFerrisWheel(x, y, z) {
  // 摩天輪總群組
  ferrisWheelGroup = new THREE.Group();
  // 定位於摩天輪島
  ferrisWheelGroup.position.set(x, y, z);

  // 輪軸高度與半徑
  const hubY = 7.2;
  const wheelR = 5.4;

  // 左右 A 字支撐架
  [-1.35, 1.35].forEach((sideZ) => {
    // 前支撐柱
    const legA = makeBox(0.32, 8.2, 0.32, 0xe2e8f0, false, 0.4);
    // 位置
    legA.position.set(2.4, 3.8, sideZ);
    // 傾斜
    legA.rotation.z = 0.31;
    // 加入群組
    ferrisWheelGroup.add(legA);

    // 後支撐柱
    const legB = makeBox(0.32, 8.2, 0.32, 0xe2e8f0, false, 0.4);
    // 位置
    legB.position.set(-2.4, 3.8, sideZ);
    // 傾斜
    legB.rotation.z = -0.31;
    // 加入群組
    ferrisWheelGroup.add(legB);
  });

  // 中央橫軸
  const axle = makeCyl(0.26, 0.26, 3.2, 10, 0x94a3b8, false, 0.3);
  // 橫向
  axle.rotation.x = Math.PI / 2;
  // 位置
  axle.position.set(0, hubY, 0);
  // 加入群組
  ferrisWheelGroup.add(axle);

  // 轉輪群組
  ferrisRotorGroup = new THREE.Group();
  // 定位於輪軸中心
  ferrisRotorGroup.position.set(0, hubY, 0);

  // 夜間會發光的輪框燈光材質陣列
  const glowMats = [];
  const lampColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0xa855f7, 0x4ade80, 0xf97316];

  // 前後雙輪圈與輻條
  [-1.05, 1.05].forEach((rimZ, rimIdx) => {
    // 輪圈方塊段構成多邊形圓環
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      // 角度
      const ang = (i / segs) * Math.PI * 2;
      // 位置
      const rx = Math.cos(ang) * wheelR;
      const ry = Math.sin(ang) * wheelR;
      // 發光材質
      const lightMat = new THREE.MeshStandardMaterial({
        color: lampColors[(i + rimIdx) % lampColors.length],
        emissive: lampColors[(i + rimIdx) % lampColors.length],
        emissiveIntensity: 0.25,
        roughness: 0.2
      });
      // 存入發光材質
      glowMats.push(lightMat);
      // 燈段網格
      const segMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.22), lightMat);
      // 定位
      segMesh.position.set(rx, ry, rimZ);
      // 切線旋轉
      segMesh.rotation.z = ang + Math.PI / 2;
      // 陰影
      segMesh.castShadow = true;
      // 加入轉輪
      ferrisRotorGroup.add(segMesh);
    }

    // 8 根輻條
    for (let s = 0; s < 8; s++) {
      // 輻條角度
      const spokeAng = (s / 8) * Math.PI * 2;
      // 輻條
      const spoke = makeBox(0.12, wheelR * 2, 0.12, 0xf8fafc, false, 0.35);
      // 旋轉
      spoke.rotation.z = spokeAng;
      // 定位於輪圈平面
      spoke.position.set(0, 0, rimZ);
      // 加入轉輪
      ferrisRotorGroup.add(spoke);
    }
  });

  // 8 座吊掛座艙（保持垂直不隨轉輪翻轉）
  ferrisCabins = [];
  for (let c = 0; c < 8; c++) {
    // 座艙角度
    const ang = (c / 8) * Math.PI * 2;
    // 座艙群組
    const cabin = new THREE.Group();
    // 定位於輪圈邊緣
    cabin.position.set(Math.cos(ang) * wheelR, Math.sin(ang) * wheelR, 0);

    // 座艙本體
    const cabBody = makeBox(1.35, 1.1, 1.45, lampColors[c % lampColors.length], false, 0.3);
    // 高度
    cabBody.position.y = -0.65;
    // 加入座艙
    cabin.add(cabBody);

    // 座艙窗戶發光帶
    const cabWinMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.25,
      roughness: 0.2
    });
    // 存入發光材質
    glowMats.push(cabWinMat);
    // 窗戶網格
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 1.5), cabWinMat);
    // 高度
    cabWin.position.y = -0.45;
    // 加入座艙
    cabin.add(cabWin);

    // 加入轉輪與座艙清單
    ferrisRotorGroup.add(cabin);
    ferrisCabins.push({ group: cabin, baseAngle: ang });
  }

  // 將摩天輪發光材質登錄到 lampHeads，按 N 鍵切換日夜時同步發光
  glowMats.forEach((m) => {
    lampHeads.push({ cap: null, bulb: null, bulbMat: m });
  });

  // 加入轉輪與摩天輪至場景
  ferrisWheelGroup.add(ferrisRotorGroup);
  scene.add(ferrisWheelGroup);
}

// 切換玩家搭乘／離開摩天輪（按 F 鍵觸發）
function toggleFerrisWheelRide() {
  // 若尚未建立摩天輪或玩家則略過
  if (!ferrisWheelGroup || !playerState.mesh) return;

  // 若目前正在搭摩天輪，則返回摩天輪島地面
  if (isRidingFerris) {
    // 離開摩天輪
    isRidingFerris = false;
    // 顯示玩家角色
    playerState.mesh.visible = true;
    // 放回摩天輪島安全地面
    playerState.mesh.position.set(FERRIS_ISLAND.x + 2.5, playerState.baseY, FERRIS_ISLAND.z + 4.5);
    // 更新鏡頭
    updateCameraFromAngles();
    // 更新 HUD
    updateHud();
    // 提示
    showBanner('已離開摩天輪，回到摩天輪島！', '#16a34a');
    // 結束
    return;
  }

  // 檢查玩家是否在摩天輪附近
  const distToWheel = Math.hypot(
    playerState.mesh.position.x - FERRIS_ISLAND.x,
    playerState.mesh.position.z - FERRIS_ISLAND.z
  );
  // 若距離太遠則提示
  if (distToWheel > 9.5) {
    // 提示靠近摩天輪
    showBanner('請走到摩天輪島的摩天輪附近再按 F 搭乘！', '#f59e0b');
    // 結束
    return;
  }

  // 若正在開車則先下車
  if (playerState.drivingCar) {
    // 解除駕駛
    playerState.drivingCar.isPlayerDriven = false;
    // 恢復巡航
    playerState.drivingCar.manualDrive = false;
    // 清空
    playerState.drivingCar = null;
  }

  // 開始搭乘摩天輪
  isRidingFerris = true;
  // 隱藏步行角色
  playerState.mesh.visible = false;
  // 自動切入第一人稱高空景觀視角
  if (!isFirstPerson) isFirstPerson = true;
  // 鎖定滑鼠游標
  requestFpPointerLock();
  // 更新 HUD
  updateHud();
  // 提示
  showBanner('已登上摩天輪！欣賞高空景色與煙火，再按 F 下車。', '#a855f7');
}

// 更新摩天輪轉動、吊艙保持水平與玩家乘車鏡頭
function updateFerrisWheel(dtSeconds) {
  // 若尚未建立則略過
  if (!ferrisRotorGroup) return;

  // 緩慢轉動摩天輪
  const stepAng = 0.28 * clamp(dtSeconds, 0.004, 0.08);
  ferrisAngle += stepAng;
  ferrisRotorGroup.rotation.z = ferrisAngle;

  // 讓每個吊艙保持垂直水平（抵銷轉輪自轉）
  for (let i = 0; i < ferrisCabins.length; i++) {
    // 吊艙
    const cab = ferrisCabins[i];
    // 反向旋轉維持 upright
    cab.group.rotation.z = -ferrisAngle;
  }

  // 若玩家正在搭乘摩天輪
  if (isRidingFerris && playerState.mesh) {
    // 取得第一號座艙的世界座標
    const hubWorld = new THREE.Vector3(FERRIS_ISLAND.x, 1.2 + 7.2, FERRIS_ISLAND.z);
    const wheelR = 5.4;
    const cabX = hubWorld.x + Math.cos(ferrisAngle) * wheelR;
    const cabY = hubWorld.y + Math.sin(ferrisAngle) * wheelR - 0.35;
    const cabZ = hubWorld.z;

    // 同步玩家位置
    playerState.mesh.position.set(cabX, cabY, cabZ);

    // 第一人稱模式下將視角置於摩天輪座艙內
    if (isFirstPerson && camera) {
      // 座艙眼位
      const eyeY = cabY + 0.65;
      // 鏡頭定位
      camera.position.set(cabX, eyeY, cabZ);
      // 水平分量
      const cosPitch = Math.cos(fpPitch);
      // 觀察點
      const lookPt = new THREE.Vector3(
        cabX + Math.sin(fpYaw) * cosPitch * 14,
        eyeY + Math.sin(fpPitch) * 14,
        cabZ + Math.cos(fpYaw) * cosPitch * 14
      );
      // 朝向
      camera.lookAt(lookPt);
    }
  }
}

// 施放一團煙火粒子（於摩天輪島上空綻放）
function spawnFerrisFirework() {
  // 煙火綻放中心點（摩天輪島上方高空）
  const bx = FERRIS_ISLAND.x + (Math.random() - 0.5) * 14;
  const by = 14 + Math.random() * 8;
  const bz = FERRIS_ISLAND.z + (Math.random() - 0.5) * 14;

  // 煙火顏色清單
  const palette = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xa855f7, 0x4ade80, 0xfb923c];
  const col = palette[Math.floor(Math.random() * palette.length)];

  // 粒子數量
  const count = 22;
  const particles = [];

  for (let i = 0; i < count; i++) {
    // 球面均勻分布方向
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const spd = 3.2 + Math.random() * 4.5;

    // 速度向量
    const vx = Math.sin(phi) * Math.cos(theta) * spd;
    const vy = Math.abs(Math.cos(phi)) * spd * 0.85 + 1.5;
    const vz = Math.sin(phi) * Math.sin(theta) * spd;

    // 發光粒子材質
    const pMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: isNightMode ? 3.2 : 1.5,
      roughness: 0.2
    });
    // 粒子網格
    const pMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), pMat);
    // 初始位置
    pMesh.position.set(bx, by, bz);
    // 加入場景
    scene.add(pMesh);

    particles.push({
      mesh: pMesh,
      mat: pMat,
      vx: vx,
      vy: vy,
      vz: vz,
      life: 1.35 + Math.random() * 0.45
    });
  }

  // 存入煙火群組陣列
  fireworkBursts.push({ particles: particles, age: 0 });
}

// 更新摩天輪島煙火表演（白天也有、晚上更密集明亮）
function updateFireworks(dtSeconds) {
  // 累加計時器
  fireworkSpawnTimer += dtSeconds;
  // 施放間隔（夜晚 0.65 秒一發、白天 1.4 秒一發）
  const interval = isNightMode ? 0.65 : 1.4;

  if (fireworkSpawnTimer >= interval) {
    // 重置計時器
    fireworkSpawnTimer = 0;
    // 施放煙火
    spawnFerrisFirework();
    // 夜晚偶爾雙發齊放
    if (isNightMode && Math.random() < 0.45) {
      spawnFerrisFirework();
    }
  }

  // 更新所有煙火粒子
  for (let b = fireworkBursts.length - 1; b >= 0; b--) {
    // 煙火團
    const burst = fireworkBursts[b];
    burst.age += dtSeconds;
    let aliveCount = 0;

    for (let p = 0; p < burst.particles.length; p++) {
      // 粒子
      const pt = burst.particles[p];
      if (pt.life <= 0) continue;
      pt.life -= dtSeconds;
      if (pt.life <= 0) {
        pt.mesh.visible = false;
        continue;
      }
      aliveCount++;
      // 重力下墜與空氣阻力
      pt.vy -= 5.2 * dtSeconds;
      pt.vx *= 0.985;
      pt.vz *= 0.985;
      // 更新位置
      pt.mesh.position.x += pt.vx * dtSeconds;
      pt.mesh.position.y += pt.vy * dtSeconds;
      pt.mesh.position.z += pt.vz * dtSeconds;
      // 隨生命值縮小
      const s = clamp(pt.life * 0.8, 0.1, 1.2);
      pt.mesh.scale.set(s, s, s);
      // 發光強度隨夜晚切換
      pt.mat.emissiveIntensity = isNightMode ? 3.2 : 1.4;
    }

    // 全部消散則從場景移除並釋放
    if (aliveCount === 0) {
      for (let p = 0; p < burst.particles.length; p++) {
        scene.remove(burst.particles[p].mesh);
        burst.particles[p].mesh.geometry.dispose();
        burst.particles[p].mat.dispose();
      }
      fireworkBursts.splice(b, 1);
    }
  }
}

// 建立每座島嶼的高空捷運站與精緻化高空雙軌軌道系統
function buildElevatedMetroSystem() {
  // 依平台順序建立高空車站
  for (let i = 0; i < platforms.length; i++) {
    // 島嶼資料
    const p = platforms[i];
    // 車站座標（位於島嶼上方高空 METRO_ELEVATION）
    const sx = p.x;
    // 車站高度
    const sy = METRO_ELEVATION;
    // 車站 Z
    const sz = p.z;

    // 1. 地面支撐柱（從島面 1.2 延伸至高空月台）
    const pillarH = sy - 1.2;
    // 柱子
    const pillar = makeCyl(0.32, 0.42, pillarH, 8, 0x475569);
    // 位置
    pillar.position.set(sx, 1.2 + pillarH / 2, sz);
    // 加入場景
    scene.add(pillar);

    // 2. 地面候車亭入口標誌（方便玩家靠近按 M 搭捷運）
    const groundKiosk = new THREE.Group();
    // 位置
    groundKiosk.position.set(sx - 2.2, 1.2, sz + 2.2);
    // 柱子
    const gkPole = makeCyl(0.12, 0.14, 2.4, 8, 0x0284c7);
    // 高度
    gkPole.position.y = 1.2;
    // 加入群組
    groundKiosk.add(gkPole);
    // 捷運燈箱頂牌
    const gkSign = makeBox(1.5, 0.55, 0.35, 0x0284c7);
    // 高度
    gkSign.position.y = 2.55;
    // 加入群組
    groundKiosk.add(gkSign);
    // 加入場景
    scene.add(groundKiosk);

    // 3. 高空月台與遮雨棚
    const stationGroup = new THREE.Group();
    // 位置
    stationGroup.position.set(sx, sy, sz);
    // 月台底座
    const deck = makeBox(5.2, 0.45, 5.2, 0x334155);
    // 高度
    deck.position.y = -0.22;
    // 加入群組
    stationGroup.add(deck);
    // 月台頂棚
    const roof = makeBox(4.8, 0.25, 4.8, 0x0284c7);
    // 高度
    roof.position.y = 2.6;
    // 加入群組
    stationGroup.add(roof);
    // 四角支柱
    [
      [-2.1, -2.1],
      [2.1, -2.1],
      [-2.1, 2.1],
      [2.1, 2.1]
    ].forEach(([cx, cz]) => {
      // 柱
      const col = makeCyl(0.1, 0.1, 2.6, 6, 0xe2e8f0);
      // 位置
      col.position.set(cx, 1.3, cz);
      // 加入群組
      stationGroup.add(col);
    });
    // 加入場景
    scene.add(stationGroup);

    // 記錄車站資訊
    metroStations.push({
      index: i,
      name: p.name + '站',
      platformName: p.name,
      x: sx,
      y: sy,
      z: sz
    });
  }

  // 4. 依序連接各高空車站形成精緻化高空雙軌與枕木結構
  for (let i = 0; i < metroStations.length; i++) {
    // 起點站
    const a = metroStations[i];
    // 終點站（循環連接回起點）
    const b = metroStations[(i + 1) % metroStations.length];
    // 起點向量
    const pA = new THREE.Vector3(a.x, a.y - 0.32, a.z);
    // 終點向量
    const pB = new THREE.Vector3(b.x, b.y - 0.32, b.z);
    // 軌道長度
    const spanLen = pA.distanceTo(pB);
    // 中點
    const mid = new THREE.Vector3().addVectors(pA, pB).multiplyScalar(0.5);

    // 軌道區段群組
    const trackSeg = new THREE.Group();
    // 定位到中點
    trackSeg.position.copy(mid);
    // 面向終點
    trackSeg.lookAt(pB);

    // 下方鋼構箱型樑
    const girder = makeBox(1.3, 0.24, spanLen, 0x334155, false, 0.5);
    // 位置
    girder.position.y = -0.14;
    // 加入區段
    trackSeg.add(girder);

    // 左右雙鋼軌（銀灰色金屬感）
    [-0.48, 0.48].forEach((rx) => {
      // 鋼軌
      const rail = makeBox(0.11, 0.12, spanLen, 0xcbd5e1, false, 0.25);
      // 位置
      rail.position.set(rx, 0.04, 0);
      // 加入區段
      trackSeg.add(rail);
    });

    // 側邊藍色導軌護欄與發光導引條
    [-0.68, 0.68].forEach((gx) => {
      // 導軌護欄
      const guide = makeBox(0.08, 0.18, spanLen, 0x0284c7, false, 0.35);
      // 位置
      guide.position.set(gx, 0.06, 0);
      // 加入區段
      trackSeg.add(guide);
    });

    // 沿軌道每隔約 2.4 單位加入枕木
    const sleeperCount = Math.max(2, Math.floor(spanLen / 2.4));
    // 建立枕木
    for (let s = 1; s < sleeperCount; s++) {
      // 沿 Z 軸分布位置
      const szLocal = -spanLen / 2 + (spanLen / sleeperCount) * s;
      // 枕木方塊
      const sleeper = makeBox(1.18, 0.07, 0.24, 0x64748b, true, 0.8);
      // 位置
      sleeper.position.set(0, -0.02, szLocal);
      // 加入區段
      trackSeg.add(sleeper);
    }

    // 中段加入高架支撐柱（跨距較長時加強支撐）
    if (spanLen > 18) {
      // 支撐柱高度
      const midPierH = Math.max(2, mid.y);
      // 支撐柱
      const midPier = makeCyl(0.18, 0.24, midPierH, 8, 0x475569);
      // 轉回世界座標定位支撐柱
      const pierWorldPos = new THREE.Vector3(mid.x, midPierH / 2 - 0.35, mid.z);
      // 定位
      midPier.position.copy(pierWorldPos);
      // 加入場景
      scene.add(midPier);
    }

    // 加入場景
    scene.add(trackSeg);
  }

  // 5. 建立高空捷運列車（兩節流線車廂＋車頂空調＋頭燈）
  metroTrainGroup = new THREE.Group();
  // 車廂 1
  const car1 = makeBox(2.24, 1.48, 4.2, 0x0284c7, false, 0.3);
  // 高度
  car1.position.set(0, 0.86, 1.6);
  // 加入列車
  metroTrainGroup.add(car1);
  // 車廂 1 窗戶帶
  const win1 = makeBox(2.3, 0.46, 3.5, 0xe0f2fe, false, 0.15);
  // 高度
  win1.position.set(0, 1.08, 1.6);
  // 加入列車
  metroTrainGroup.add(win1);
  // 車廂 1 車頭擋風玻璃（+Z 車頭）
  const frontGlass = makeBox(1.9, 0.56, 0.12, 0xf0f9ff, false, 0.1);
  // 位置
  frontGlass.position.set(0, 1.04, 3.72);
  // 加入列車
  metroTrainGroup.add(frontGlass);
  // 車廂 1 車頂冷氣機組
  const ac1 = makeBox(1.2, 0.2, 2.2, 0xcbd5e1, false, 0.5);
  // 位置
  ac1.position.set(0, 1.68, 1.6);
  // 加入列車
  metroTrainGroup.add(ac1);

  // 車廂 2
  const car2 = makeBox(2.24, 1.48, 4.2, 0x0369a1, false, 0.3);
  // 位置
  car2.position.set(0, 0.86, -3.0);
  // 加入列車
  metroTrainGroup.add(car2);
  // 車廂 2 窗戶帶
  const win2 = makeBox(2.3, 0.46, 3.5, 0xe0f2fe, false, 0.15);
  // 高度
  win2.position.set(0, 1.08, -3.0);
  // 加入列車
  metroTrainGroup.add(win2);
  // 車廂 2 車頂冷氣機組
  const ac2 = makeBox(1.2, 0.2, 2.2, 0xcbd5e1, false, 0.5);
  // 位置
  ac2.position.set(0, 1.68, -3.0);
  // 加入列車
  metroTrainGroup.add(ac2);

  // 初始位置
  metroTrainGroup.position.set(metroStations[0].x, metroStations[0].y + 0.05, metroStations[0].z);
  // 加入場景
  scene.add(metroTrainGroup);
}

// 取得高空捷運目前插值座標（progress 為 0 ~ metroStations.length）
function getMetroPositionAtProgress(prog) {
  // 若無車站則回傳原點
  if (metroStations.length === 0) return new THREE.Vector3(0, METRO_ELEVATION, 0);
  // 總站數
  const n = metroStations.length;
  // 正規化進度至 [0, n)
  const wrapped = ((prog % n) + n) % n;
  // 目前區段起點索引
  const idxA = Math.floor(wrapped);
  // 下一站索引
  const idxB = (idxA + 1) % n;
  // 區段內插值比例
  const frac = wrapped - idxA;
  // 起點站
  const sA = metroStations[idxA];
  // 終點站
  const sB = metroStations[idxB];
  // 回傳插值座標
  return new THREE.Vector3(
    sA.x + (sB.x - sA.x) * frac,
    METRO_ELEVATION + 0.05,
    sA.z + (sB.z - sA.z) * frac
  );
}

// 尋找距離指定座標最近的捷運站
function findNearestMetroStation(x, z, maxDist = 6.5) {
  // 最佳車站
  let best = null;
  // 最短距離
  let bestDist = maxDist;
  // 遍歷車站
  for (let i = 0; i < metroStations.length; i++) {
    // 車站
    const st = metroStations[i];
    // 水平距離
    const d = Math.hypot(st.x - x, st.z - z);
    // 更新最近站
    if (d <= bestDist) {
      // 最短距離
      bestDist = d;
      // 車站
      best = st;
    }
  }
  // 回傳結果
  return best;
}

// 關閉捷運選站視窗
function closeStationPicker() {
  // 若存在則移除
  if (stationPickerEl && stationPickerEl.parentNode) {
    // 移除節點
    stationPickerEl.parentNode.removeChild(stationPickerEl);
  }
  // 清空參考
  stationPickerEl = null;
  // 清空起點站
  pendingFromStation = null;
}

// 玩家搭乘捷運前往指定車站（扣 5 元金幣）
function boardMetroToStation(fromStation, destStation) {
  // 檢查玩家是否已在搭乘中
  const alreadyRiding = metroPassengers.some((mp) => mp.kind === 'player');
  // 已在車上則略過
  if (alreadyRiding) {
    // 提示
    showBanner('你已在高空捷運上囉！', '#0284c7');
    // 結束
    return;
  }
  // 檢查同一站
  if (fromStation.index === destStation.index) {
    // 提示
    showBanner('你已經在 ' + destStation.name + ' 啦！', '#f59e0b');
    // 結束
    return;
  }
  // 檢查金幣是否足夠支付 5 元車資
  if (score < METRO_FARE) {
    // 提示金幣不足
    showBanner(`金幣不足！搭乘捷運一趟需要 ${METRO_FARE} 元，快去天安門抗議賺金幣吧！`, '#dc2626');
    // 結束
    return;
  }
  // 扣除 5 元車資
  score -= METRO_FARE;
  // 若正在開車則先下車
  if (playerState.drivingCar) {
    // 解除駕駛
    playerState.drivingCar.isPlayerDriven = false;
    // 恢復巡航
    playerState.drivingCar.manualDrive = false;
    // 清空駕駛車
    playerState.drivingCar = null;
    // 顯示玩家
    if (playerState.mesh) playerState.mesh.visible = true;
  }
  // 離開摩天輪狀態
  isRidingFerris = false;
  // 加入玩家捷運乘客
  metroPassengers.push({
    kind: 'player',
    agent: null,
    destStationIndex: destStation.index,
    boardCooldown: 0
  });
  // 自動切入第一人稱車廂觀景視角並維持指標鎖定（不叫出滑鼠游標）
  if (!isFirstPerson) {
    // 開啟第一人稱
    isFirstPerson = true;
  }
  // 鎖定滑鼠游標避免呼叫出系統游標
  requestFpPointerLock();
  // 關閉選站面板
  closeStationPicker();
  // 立即更新捷運與第一人稱鏡頭位置
  updateMetroSystem(0.016);
  // 更新 HUD
  updateHud();
  // 顯示乘車提示
  showBanner(`已支付 ${METRO_FARE} 元，搭乘高空捷運前往【${destStation.name}】！`, '#0284c7');
}

// 開啟高空捷運選站面板（玩家靠近任一車站按 M 鍵觸發，不釋放指標鎖定）
function openStationPicker(nearStation) {
  // 若已開啟則先關閉
  closeStationPicker();
  // 記錄起點站
  pendingFromStation = nearStation;
  // 維持第一人稱滑鼠鎖定不跳出滑鼠游標
  if (isFirstPerson) requestFpPointerLock();

  // 建立面板
  stationPickerEl = document.createElement('div');
  // 固定定位
  stationPickerEl.style.position = 'fixed';
  // 置中
  stationPickerEl.style.top = '50%';
  // 置中
  stationPickerEl.style.left = '50%';
  // 偏移
  stationPickerEl.style.transform = 'translate(-50%, -50%)';
  // 背景
  stationPickerEl.style.background = 'rgba(15, 23, 42, 0.92)';
  // 邊框
  stationPickerEl.style.border = '2px solid #38bdf8';
  // 圓角
  stationPickerEl.style.borderRadius = '12px';
  // 內距
  stationPickerEl.style.padding = '16px 20px';
  // 文字色
  stationPickerEl.style.color = '#f8fafc';
  // 字型
  stationPickerEl.style.fontFamily = 'sans-serif';
  // 層級
  stationPickerEl.style.zIndex = '60';
  // 最小寬度
  stationPickerEl.style.minWidth = '300px';

  // 標題
  const title = document.createElement('div');
  // 文字
  title.innerHTML = `<b style="font-size:16px;color:#38bdf8;">高空捷運選站（目前：${nearStation.name}）</b><div style="font-size:12px;color:#fde047;margin-top:4px;">票價：一趟 ${METRO_FARE} 元 ｜ 金幣：${score} 元 ｜ 按數字鍵 1~${metroStations.length} 選站</div>`;
  // 加入面板
  stationPickerEl.appendChild(title);

  // 車站按鈕容器
  const btnList = document.createElement('div');
  // 彈性排列
  btnList.style.display = 'grid';
  // 兩欄
  btnList.style.gridTemplateColumns = '1fr 1fr';
  // 間距
  btnList.style.gap = '8px';
  // 上距
  btnList.style.marginTop = '12px';

  // 建立各站按鈕
  metroStations.forEach((st, idx) => {
    // 按鈕
    const btn = document.createElement('button');
    // 文字
    btn.textContent = st.index === nearStation.index ? `${idx + 1}. ${st.name}（目前）` : `${idx + 1}. ${st.name}（-${METRO_FARE}元）`;
    // 禁用目前站
    btn.disabled = st.index === nearStation.index;
    // 樣式
    btn.style.padding = '8px 10px';
    // 圓角
    btn.style.borderRadius = '8px';
    // 邊框
    btn.style.border = 'none';
    // 游標
    btn.style.cursor = btn.disabled ? 'default' : 'pointer';
    // 背景
    btn.style.background = btn.disabled ? '#334155' : '#0284c7';
    // 文字色
    btn.style.color = '#ffffff';
    // 字級
    btn.style.fontSize = '13px';
    // 點擊事件
    btn.addEventListener('click', () => {
      // 搭乘前往目標站
      boardMetroToStation(nearStation, st);
    });
    // 加入容器
    btnList.appendChild(btn);
  });

  // 加入按鈕容器
  stationPickerEl.appendChild(btnList);

  // 取消按鈕
  const cancelBtn = document.createElement('button');
  // 文字
  cancelBtn.textContent = '取消（ESC）';
  // 樣式
  cancelBtn.style.marginTop = '12px';
  // 全寬
  cancelBtn.style.width = '100%';
  // 內距
  cancelBtn.style.padding = '7px';
  // 圓角
  cancelBtn.style.borderRadius = '8px';
  // 邊框
  cancelBtn.style.border = '1px solid #64748b';
  // 背景
  cancelBtn.style.background = 'transparent';
  // 文字色
  cancelBtn.style.color = '#cbd5e1';
  // 游標
  cancelBtn.style.cursor = 'pointer';
  // 點擊關閉
  cancelBtn.addEventListener('click', closeStationPicker);
  // 加入面板
  stationPickerEl.appendChild(cancelBtn);

  // 加入頁面
  document.body.appendChild(stationPickerEl);
}

// 觸發捷運搭車互動（按 M 鍵）
function triggerMetroInteraction() {
  // 若選站視窗已開啟則關閉
  if (stationPickerEl) {
    // 關閉
    closeStationPicker();
    // 結束
    return;
  }
  // 若玩家尚未建立則略過
  if (!playerState.mesh) return;
  // 尋找附近捷運站
  const nearStation = findNearestMetroStation(playerState.mesh.position.x, playerState.mesh.position.z, 6.5);
  // 若不在車站附近則提示
  if (!nearStation) {
    // 提示
    showBanner('請走到任一座島嶼的捷運站牌附近再按 M 搭車！', '#f59e0b');
    // 結束
    return;
  }
  // 開啟選站面板
  openStationPicker(nearStation);
}

// 安排 NPC 搭乘高空捷運（天安門島內人員與武裝軍人一律禁止搭捷運）
function assignNpcMetroRider() {
  // 最多同時 3 位 NPC 搭捷運
  const npcRiders = metroPassengers.filter((mp) => mp.kind === 'npc');
  // 若已達上限或無人或無車站則略過
  if (npcRiders.length >= 3 || walkers.length === 0 || metroStations.length < 2) return;
  // 挑選一位未在搭車、未倒下、非軍人且非天安門島內人員的 NPC
  const candidates = walkers.filter((w) => {
    // 排除天安門島內人員、軍人與已倒下者
    if (w.confinedToIsland || w.isSoldier || w.knockedDown) return false;
    // 排除已在捷運上的 NPC
    return !metroPassengers.some((mp) => mp.kind === 'npc' && mp.agent === w);
  });
  // 若無候選人則略過
  if (candidates.length === 0) return;
  // 隨機選一位
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  // 找最近車站
  const startSt = findNearestMetroStation(chosen.mesh.position.x, chosen.mesh.position.z, 18) || metroStations[0];
  // 隨機挑不同目的地站
  let destIdx = Math.floor(Math.random() * metroStations.length);
  // 確保不同站
  if (destIdx === startSt.index) destIdx = (destIdx + 1) % metroStations.length;
  // 將 NPC 移動到起點高空站並加入乘客清單
  chosen.mesh.position.set(startSt.x, METRO_ELEVATION + 0.15, startSt.z);
  // 加入捷運乘客
  metroPassengers.push({
    kind: 'npc',
    agent: chosen,
    destStationIndex: destIdx,
    boardCooldown: 0
  });
}

// 更新高空捷運列車、NPC 搭車與玩家搭車到站下車（含自然車廂第一人稱視角）
function updateMetroSystem(dtSeconds) {
  // 若尚未建立列車則略過
  if (!metroTrainGroup || metroStations.length === 0) return;

  // 推進列車進度
  metroTrainProgress += metroTrainSpeed * clamp(dtSeconds * 60, 0.4, 2.2);

  // 列車位置
  const trainPos = getMetroPositionAtProgress(metroTrainProgress);
  // 更新列車座標
  metroTrainGroup.position.copy(trainPos);

  // 列車面向下一站
  const nextPos = getMetroPositionAtProgress(metroTrainProgress + 0.05);
  // 面向
  metroTrainGroup.lookAt(nextPos.x, trainPos.y, nextPos.z);

  // 計算列車目前行進方向向量
  const trainFwd = new THREE.Vector3().subVectors(nextPos, trainPos).setY(0).normalize();
  // 行進水平方位角
  const trainYaw = Math.atan2(trainFwd.x, trainFwd.z);

  // 偶爾指派 NPC 搭捷運
  if (Math.random() < 0.015) {
    // 安排 NPC 搭車
    assignNpcMetroRider();
  }

  // 更新車上乘客與檢查是否抵達各自目的地車站
  for (let i = metroPassengers.length - 1; i >= 0; i--) {
    // 乘客資料
    const mp = metroPassengers[i];
    // 目標車站
    const destSt = metroStations[mp.destStationIndex];
    // 計算列車與目標車站距離
    const distToDest = Math.hypot(trainPos.x - destSt.x, trainPos.z - destSt.z);

    // 玩家在捷運上
    if (mp.kind === 'player' && playerState.mesh) {
      // 搭車期間隱藏外部人形避免穿幫干擾視角
      playerState.mesh.visible = false;
      // 定位在車廂前方觀景座位區
      playerState.mesh.position.set(
        trainPos.x + trainFwd.x * 1.1,
        trainPos.y + 0.95,
        trainPos.z + trainFwd.z * 1.1
      );
      // 同步朝向車頭前方
      playerState.mesh.rotation.y = trainYaw;

      // 第一人稱模式下將攝影機置於車廂窗邊眼位並朝向行進前方
      if (isFirstPerson && camera) {
        // 眼位座標（車廂內舒適高度）
        const eyeX = trainPos.x + trainFwd.x * 1.25;
        // 眼位高度
        const eyeY = trainPos.y + 1.35;
        // 眼位 Z
        const eyeZ = trainPos.z + trainFwd.z * 1.25;
        // 鏡頭位置
        camera.position.set(eyeX, eyeY, eyeZ);
        // 鏡頭看向列車前方軌道與沿途島嶼
        const lookX = eyeX + trainFwd.x * 14;
        // 看向高度
        const lookY = eyeY - 0.6;
        // 看向 Z
        const lookZ = eyeZ + trainFwd.z * 14;
        // 設定朝向
        camera.lookAt(lookX, lookY, lookZ);
      }

      // 抵達目的地車站則自動下車
      if (distToDest < 2.2) {
        // 下車落地位置
        const dropX = destSt.x + 1.4;
        // 下車 Z
        const dropZ = destSt.z + 1.4;
        // 設定玩家位置
        playerState.mesh.position.set(dropX, playerState.baseY, dropZ);
        // 恢復顯示玩家角色
        playerState.mesh.visible = true;
        // 同步第一人稱轉向到下車朝向
        fpYaw = trainYaw;
        // 移除乘客紀錄
        metroPassengers.splice(i, 1);
        // 更新攝影機
        updateCameraFromAngles();
        // 更新 HUD
        updateHud();
        // 提示抵達
        showBanner(`已抵達【${destSt.name}】，歡迎下車！`, '#16a34a');
      }
    } else if (mp.kind === 'npc' && mp.agent) {
      // 若為天安門島內人員則立即踢出捷運清單並送回天安門島內
      if (mp.agent.confinedToIsland) {
        const safePt = randomTiananmenPoint(mp.agent.baseY);
        mp.agent.mesh.position.copy(safePt);
        metroPassengers.splice(i, 1);
        continue;
      }
      // NPC 坐在車廂中段位置
      mp.agent.mesh.position.set(trainPos.x, trainPos.y + 0.72, trainPos.z);
      // 抵達目的地車站則下車回到島上
      if (distToDest < 2.2) {
        // 島上安全點
        const landX = clamp(destSt.x + 1.2, -48, 48);
        // Z
        const landZ = clamp(destSt.z + 1.2, -48, 36);
        // 放回島面
        mp.agent.mesh.position.set(landX, mp.agent.baseY, landZ);
        // 移除乘客紀錄
        metroPassengers.splice(i, 1);
      }
    }
  }
}

// 請求鎖定滑鼠游標（第一人稱視角時收起滑鼠並用滑鼠滑動控制轉向）
function requestFpPointerLock() {
  // 檢查 renderer 與支援度
  if (!renderer || !renderer.domElement) return;
  // 若已鎖定則略過
  if (document.pointerLockElement === renderer.domElement) return;
  // 請求鎖定
  if (renderer.domElement.requestPointerLock) {
    // 呼叫並捕捉可能的 Promise 例外
    const promise = renderer.domElement.requestPointerLock();
    // 若回傳 Promise 則掛載 catch
    if (promise && typeof promise.catch === 'function') {
      // 忽略使用者取消或瀏覽器限制錯誤
      promise.catch(() => {});
    }
  }
}

// 解除滑鼠游標鎖定
function exitFpPointerLock() {
  // 若目前有鎖定元素則解除
  if (document.pointerLockElement && document.exitPointerLock) {
    // 解除鎖定
    document.exitPointerLock();
  }
}

// 更新攝影機（支援第一人稱視角與斜俯視自由相機）
function updateCameraFromAngles() {
  // 若尚未建立攝影機則略過
  if (!camera) return;
  // 若玩家正在搭捷運或搭摩天輪且處於第一人稱，由各自系統控制車廂／座艙觀景視角
  if (isFirstPerson && (metroPassengers.some((mp) => mp.kind === 'player') || isRidingFerris)) return;

  // 第一人稱視角模式
  if (isFirstPerson && playerState.mesh) {
    // 基準中心點
    const basePos = playerState.drivingCar ? playerState.drivingCar.mesh.position : playerState.mesh.position;
    // 眼位高度（開車時稍高）
    const eyeY = playerState.drivingCar ? basePos.y + 1.55 : basePos.y + 1.32;
    // 眼睛位置
    const eyePos = new THREE.Vector3(basePos.x, eyeY, basePos.z);
    // 水平分量長度
    const cosPitch = Math.cos(fpPitch);
    // 前方觀察點
    const lookPt = new THREE.Vector3(
      eyePos.x + Math.sin(fpYaw) * cosPitch * 10,
      eyeY + Math.sin(fpPitch) * 10,
      eyePos.z + Math.cos(fpYaw) * cosPitch * 10
    );
    // 設定攝影機位置
    camera.position.copy(eyePos);
    // 看向前方
    camera.lookAt(lookPt);
    // 結束
    return;
  }

  // 斜俯視攝影機模式：水平半徑
  const horizDist = Math.cos(camPitch) * viewSize;
  // X
  const cx = lookAtTarget.x + Math.sin(camYaw) * horizDist;
  // Y
  const cy = lookAtTarget.y + Math.sin(camPitch) * viewSize;
  // Z
  const cz = lookAtTarget.z + Math.cos(camYaw) * horizDist;
  // 定位
  camera.position.set(cx, cy, cz);
  // 對準中心
  camera.lookAt(lookAtTarget);
}

// 切換第一人稱 / 斜俯視視角（按 I 鍵觸發）
function toggleFirstPersonView() {
  // 切換旗標
  isFirstPerson = !isFirstPerson;
  // 切入第一人稱時同步朝向並收起滑鼠（Pointer Lock）
  if (isFirstPerson && playerState.mesh) {
    // 來源物件
    const srcObj = playerState.drivingCar ? playerState.drivingCar.mesh : playerState.mesh;
    // 取得目前朝向角度
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(srcObj.quaternion);
    // 計算水平角度
    fpYaw = Math.atan2(fwd.x, fwd.z);
    // 重設俯仰微角
    fpPitch = -0.05;
    // 請求鎖定滑鼠游標
    requestFpPointerLock();
  } else {
    // 離開第一人稱時解除滑鼠鎖定
    exitFpPointerLock();
  }
  // 更新攝影機
  updateCameraFromAngles();
  // 更新 HUD
  updateHud();
}

// 尋找距離指定座標最近的敞篷跑車
function findNearestConvertible(pos, maxDist = 3.5) {
  // 最佳跑車
  let bestCar = null;
  // 最短距離
  let bestDist = maxDist;
  // 遍歷所有敞篷跑車
  for (let i = 0; i < convertibleCars.length; i++) {
    // 跑車物件
    const car = convertibleCars[i];
    // 計算水平距離
    const d = Math.hypot(car.mesh.position.x - pos.x, car.mesh.position.z - pos.z);
    // 距離更近則更新
    if (d <= bestDist) {
      // 更新最短距離
      bestDist = d;
      // 更新最佳跑車
      bestCar = car;
    }
  }
  // 回傳結果
  return bestCar;
}

// 切換玩家乘坐／離開敞篷跑車（按 Y 鍵觸發）
function togglePlayerDriveCar() {
  // 若玩家尚未建立或正在搭摩天輪則略過
  if (!playerState.mesh || isRidingFerris) return;

  // 若目前正在開車，則下車
  if (playerState.drivingCar) {
    // 當前跑車
    const car = playerState.drivingCar;
    // 解除駕駛狀態
    car.isPlayerDriven = false;
    // 跑車恢復自動巡航
    car.manualDrive = false;
    // 清空玩家駕駛參考
    playerState.drivingCar = null;

    // 計算下車位置
    const candidateOffsets = [
      new THREE.Vector3(-1.8, 0, 0),
      new THREE.Vector3(1.8, 0, 0),
      new THREE.Vector3(0, 0, -2.0),
      new THREE.Vector3(0, 0, 0)
    ];
    // 選擇合法下車點
    let exitPos = car.mesh.position.clone();
    // 測試候選偏移
    for (let i = 0; i < candidateOffsets.length; i++) {
      // 旋轉偏移向量至跑車世界座標
      const off = candidateOffsets[i].clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), car.mesh.rotation.y);
      // 候選 X
      const tx = car.mesh.position.x + off.x;
      // 候選 Z
      const tz = car.mesh.position.z + off.z;
      // 確認在陸地或橋上
      if (isOnWalkableSurface(tx, tz, 0.35)) {
        // 設定下車點
        exitPos = new THREE.Vector3(tx, playerState.baseY, tz);
        // 停止搜尋
        break;
      }
    }

    // 顯示玩家角色並放到下車點
    playerState.mesh.visible = true;
    // 位置
    playerState.mesh.position.copy(exitPos);
    // 朝向跑車
    playerState.mesh.lookAt(car.mesh.position.x, playerState.baseY, car.mesh.position.z);
    // 更新攝影機
    updateCameraFromAngles();
    // 更新 HUD
    updateHud();
    // 結束
    return;
  }

  // 若目前在步行，尋找附近敞篷跑車上車
  const nearbyCar = findNearestConvertible(playerState.mesh.position, 3.6);
  // 若附近有跑車則上車
  if (nearbyCar) {
    // 標記由玩家駕駛
    nearbyCar.isPlayerDriven = true;
    // 切換為手動駕駛模式
    nearbyCar.manualDrive = true;
    // 記錄玩家正在駕駛的跑車
    playerState.drivingCar = nearbyCar;
    // 隱藏步行角色網格
    playerState.mesh.visible = false;
    // 更新攝影機
    updateCameraFromAngles();
    // 更新 HUD
    updateHud();
  }
}

// 建立左上角 HUD
function createHud() {
  // 若已存在先移除
  if (hudEl && hudEl.parentNode) hudEl.parentNode.removeChild(hudEl);
  // 建立 div
  hudEl = document.createElement('div');
  // 固定定位
  hudEl.style.position = 'fixed';
  // 上方
  hudEl.style.top = '14px';
  // 左側
  hudEl.style.left = '14px';
  // 背景
  hudEl.style.background = 'rgba(15, 23, 42, 0.78)';
  // 文字色
  hudEl.style.color = '#f8fafc';
  // 內距
  hudEl.style.padding = '10px 14px';
  // 圓角
  hudEl.style.borderRadius = '10px';
  // 字型
  hudEl.style.fontFamily = 'sans-serif';
  // 字級
  hudEl.style.fontSize = '14px';
  // 不擋滑鼠
  hudEl.style.pointerEvents = 'none';
  // 層級
  hudEl.style.zIndex = '20';
  // 更新文字
  updateHud();
  // 加入 body
  document.body.appendChild(hudEl);
}

// 更新 HUD
function updateHud() {
  // 若尚未建立則略過
  if (!hudEl) return;
  // 駕駛狀態
  const driveStatus = isRidingFerris
    ? '<span style="color:#c084fc;">搭乘摩天輪中（按 F 下車）</span>'
    : playerState.drivingCar
    ? '<span style="color:#4ade80;">駕駛敞篷跑車中（按 Y 下車）</span>'
    : '步行中（近摩天輪按 <b>F</b> ｜ 跑車按 <b>Y</b>）';
  // 視角狀態
  const viewModeText = isFirstPerson ? '第一人稱視角（滑鼠轉向中，ESC/I 退出）' : '斜俯視視角';
  // 內容
  hudEl.innerHTML =
    `<div><b>金幣：</b>${score} 元 ｜ <b>生命：</b>${playerHp} ｜ <b>集章：</b>${stampedPlatforms.size} / ${platforms.length} ｜ ${driveStatus}</div>` +
    `<div style="margin-top:4px;font-size:12px;color:#fde047;">WASD移動 ｜ <b>M</b> 搭高空捷運（5元可選站）｜ <b>F</b> 摩天輪＆煙火 ｜ 天安門抗議賺金幣（避開軍人與坦克！）｜ <b>I</b> 視角：${viewModeText} ｜ <b>N</b> 日夜：${isNightMode ? '夜晚' : '白天'}</div>`;
}

// 建立玩家可控制的低多邊形角色（有手有腳，支援 WASD / 方向鍵控制）
function createPlayerCharacter(x, y, z) {
  // 角色群組
  const pGroup = new THREE.Group();
  // 初始位置
  pGroup.position.set(x, y, z);

  // 加上左右手與左右腳
  const limbs = attachLimbs(pGroup, {
    legColor: 0x0f172a,
    armColor: 0xfdba74,
    bodyY: 0.75,
    legH: 0.48,
    armH: 0.42
  });

  // 玩家上衣軀幹
  const torso = makeBox(0.44, 0.54, 0.26, 0x0284c7);
  // 高度
  torso.position.y = 0.75;
  // 加入群組
  pGroup.add(torso);

  // 頭部球體
  const head = makeBall(0.22, 0, 0xfdba74);
  // 高度
  head.position.y = 1.22;
  // 加入群組
  pGroup.add(head);

  // 玩家辨識頭盔（使用 C.orange）
  const cap = makeBall(0.26, 0, C.orange);
  // 位置
  cap.position.set(0, 1.28, 0);
  // 加入群組
  pGroup.add(cap);

  // 加入場景
  scene.add(pGroup);

  // 存入 playerState
  playerState.mesh = pGroup;
  // 左腿
  playerState.leftLeg = limbs.leftLeg;
  // 右腿
  playerState.rightLeg = limbs.rightLeg;
  // 左手
  playerState.leftArm = limbs.leftArm;
  // 右手
  playerState.rightArm = limbs.rightArm;
  // 基準高度
  playerState.baseY = y;
}

// 輔助判斷某按鍵是否正被按下（同時支援 code 與 key）
function isKeyDown(codeName, keyLower, keyUpper) {
  // 檢查
  return pressedKeys.has(codeName) || pressedKeys.has(keyLower) || pressedKeys.has(keyUpper);
}

// 根據目前輸入與視角計算世界座標水平移動方向 (dx, dz)
function computeMovementVector(inX, inZ) {
  // 若為第一人稱視角，依照 fpYaw 計算「前/後（inZ 負為前）」與「左/右（inX 負為左、正為右）」
  if (isFirstPerson) {
    // 前進方向向量（朝 fpYaw）
    const fwdX = Math.sin(fpYaw);
    // 前進 Z
    const fwdZ = Math.cos(fpYaw);
    // 右側方向向量（fpYaw - PI/2）
    const rightX = Math.sin(fpYaw - Math.PI / 2);
    // 右側 Z
    const rightZ = Math.cos(fpYaw - Math.PI / 2);
    // 前進量（W 為 -1 -> 向前走 +1 倍 fwd）
    const forwardAmount = -inZ;
    // 合成世界水平方向
    const wx = fwdX * forwardAmount + rightX * inX;
    // Z 分量
    const wz = fwdZ * forwardAmount + rightZ * inX;
    // 回傳歸一化向量
    return new THREE.Vector3(wx, 0, wz).normalize();
  }
  // 斜俯視模式直接使用螢幕軸向
  return new THREE.Vector3(inX, 0, inZ).normalize();
}

// 檢查天安門抗議賺金幣與碰到軍人／坦克受傷
function checkTiananmenEvents(dtSeconds) {
  // 若尚未建立玩家則略過
  if (!playerState.mesh) return;
  // 若玩家正在搭捷運或搭摩天輪則略過
  if (metroPassengers.some((mp) => mp.kind === 'player') || isRidingFerris) return;

  // 冷卻遞減
  if (hurtCooldown > 0) hurtCooldown = Math.max(0, hurtCooldown - dtSeconds);
  // 抗議賺幣冷卻遞減
  if (protestCoinCooldown > 0) protestCoinCooldown = Math.max(0, protestCoinCooldown - dtSeconds);

  // 玩家水平位置
  const px = playerState.mesh.position.x;
  // 玩家 Z
  const pz = playerState.mesh.position.z;

  // 1. 若玩家在天安門島範圍內，靠近抗議學生參與抗議可獲得金幣
  const inTiananmen =
    px >= TIANANMEN_BOUNDS.minX - 1 &&
    px <= TIANANMEN_BOUNDS.maxX + 1 &&
    pz >= TIANANMEN_BOUNDS.minZ - 1 &&
    pz <= TIANANMEN_BOUNDS.maxZ + 1;

  if (inTiananmen && protestCoinCooldown <= 0) {
    // 尋找附近抗議學生（非軍人、非坦克）
    const nearProtestor = walkers.find(
      (w) => !w.isSoldier && !w.knockedDown && Math.hypot(w.mesh.position.x - px, w.mesh.position.z - pz) < 3.2
    );
    // 若在抗議群眾旁參與抗議則獲得金幣
    if (nearProtestor) {
      // 獲得 5 元金幣
      score += 5;
      // 設定 1.4 秒賺幣冷卻
      protestCoinCooldown = 1.4;
      // 更新 HUD
      updateHud();
      // 提示獲得金幣
      showBanner('參加天安門抗議活動，獲得 +5 元金幣！', '#16a34a');
    }
  }

  // 2. 檢查是否碰到軍人或坦克車（會被打傷）
  if (hurtCooldown <= 0) {
    // 檢查所有動態物件
    for (let i = 0; i < movingAgents.length; i++) {
      // 物件
      const ag = movingAgents[i];
      // 僅檢查軍人或坦克
      const isDanger = ag.isSoldier || ag.type === 'tank';
      // 非危險單位略過
      if (!isDanger) continue;
      // 碰撞半徑（坦克較大）
      const hitRadius = ag.type === 'tank' ? 2.0 : 1.15;
      // 水平距離
      const dist = Math.hypot(ag.mesh.position.x - px, ag.mesh.position.z - pz);
      // 碰到則受傷
      if (dist < hitRadius) {
        // 扣血量（坦克 30、軍人 18）
        const dmg = ag.type === 'tank' ? 30 : 18;
        // 扣血
        playerHp = Math.max(0, playerHp - dmg);
        // 扣少量金幣（最低 0）
        score = Math.max(0, score - 5);
        // 1.5 秒無敵冷卻避免連續重疊扣血
        hurtCooldown = 1.5;
        // 提示受傷
        showBanner(
          ag.type === 'tank'
            ? `被坦克車撞傷！生命 -${dmg}，金幣 -5！`
            : `被武裝軍人打傷！生命 -${dmg}，金幣 -5！`,
          '#dc2626'
        );

        // 若生命歸零則送回系館安全區恢復
        if (playerHp <= 0) {
          // 恢復生命
          playerHp = 100;
          // 若在開車先下車
          if (playerState.drivingCar) {
            // 解除駕駛
            playerState.drivingCar.isPlayerDriven = false;
            // 恢復巡航
            playerState.drivingCar.manualDrive = false;
            // 清空
            playerState.drivingCar = null;
            // 顯示玩家
            playerState.mesh.visible = true;
          }
          // 送回系館安全位置
          playerState.mesh.position.set(-16, playerState.baseY, 7);
          // 提示重整
          showBanner('體力耗盡，已送回系館恢復生命（100）！', '#f59e0b');
        }
        // 更新 HUD
        updateHud();
        // 結束本次碰撞判定
        break;
      }
    }
  }
}

// 更新玩家角色步行或駕駛敞篷跑車移動（改善流暢度並同步第一人稱攝影機）
function updatePlayerMovement(dtSeconds) {
  // 若尚未建立則略過
  if (!playerState.mesh) return;
  // 若玩家正在搭捷運或搭摩天輪，由各自系統控制位置
  if (metroPassengers.some((mp) => mp.kind === 'player') || isRidingFerris) return;

  // 幀率正規化倍率（以 60fps 為基準，避免不同螢幕更新率速度差異大）
  const frameScale = clamp(dtSeconds * 60, 0.4, 2.2);

  // 計算輸入方向（WASD 或方向鍵）
  let moveX = 0;
  // Z 方向輸入
  let moveZ = 0;
  // 向前（W / ArrowUp）
  if (isKeyDown('KeyW', 'w', 'W') || isKeyDown('ArrowUp', 'ArrowUp', 'ArrowUp')) moveZ -= 1;
  // 向後（S / ArrowDown）
  if (isKeyDown('KeyS', 's', 'S') || isKeyDown('ArrowDown', 'ArrowDown', 'ArrowDown')) moveZ += 1;
  // 向左（A / ArrowLeft）
  if (isKeyDown('KeyA', 'a', 'A') || isKeyDown('ArrowLeft', 'ArrowLeft', 'ArrowLeft')) moveX -= 1;
  // 向右（D / ArrowRight）
  if (isKeyDown('KeyD', 'd', 'D') || isKeyDown('ArrowRight', 'ArrowRight', 'ArrowRight')) moveX += 1;

  // 若正在駕駛敞篷跑車
  if (playerState.drivingCar) {
    // 駕駛中的跑車
    const car = playerState.drivingCar;
    // 是否有移動輸入
    if (moveX !== 0 || moveZ !== 0) {
      // 計算移動方向
      const dir = computeMovementVector(moveX, moveZ);
      // 步長
      const stepDist = playerState.driveSpeed * frameScale;
      // 候選 X
      const nx = car.mesh.position.x + dir.x * stepDist;
      // 候選 Z
      const nz = car.mesh.position.z + dir.z * stepDist;
      // 僅在陸地或橋樑上行駛
      if (isOnWalkableSurface(nx, nz, 0.5)) {
        // 更新跑車 X
        car.mesh.position.x = nx;
        // 更新跑車 Z
        car.mesh.position.z = nz;
        // 跑車面向行進方向
        const lookPt = new THREE.Vector3(nx + dir.x, car.baseY, nz + dir.z);
        // 轉向
        car.mesh.lookAt(lookPt);
        // 轉動四顆車輪
        if (car.wheels && car.wheels.length > 0) {
          // 滾動輪胎
          car.wheels.forEach((w) => {
            // 旋轉
            w.rotation.x += stepDist * 2.2;
          });
        }
      }
    }
    // 玩家座標同步在跑車上
    playerState.mesh.position.copy(car.mesh.position);
    // 更新攝影機
    if (isFirstPerson) updateCameraFromAngles();
    // 檢查天安門事件
    checkTiananmenEvents(dtSeconds);
    // 結束
    return;
  }

  // 步行模式更新
  if (moveX !== 0 || moveZ !== 0) {
    // 計算移動方向
    const dir = computeMovementVector(moveX, moveZ);
    // 步長
    const stepDist = playerState.walkSpeed * frameScale;
    // 候選 X
    const nx = playerState.mesh.position.x + dir.x * stepDist;
    // 候選 Z
    const nz = playerState.mesh.position.z + dir.z * stepDist;
    // 檢查是否走在陸地或橋樑上（不走在水上）
    if (isOnWalkableSurface(nx, nz, 0.35)) {
      // 更新 X
      playerState.mesh.position.x = nx;
      // 更新 Z
      playerState.mesh.position.z = nz;
      // 面向移動方向
      playerState.mesh.lookAt(nx + dir.x, playerState.baseY, nz + dir.z);
      // 步行手腳擺動
      playerState.animPhase += 0.26 * frameScale;
      // 左腳
      if (playerState.leftLeg) playerState.leftLeg.rotation.x = Math.sin(playerState.animPhase) * 0.65;
      // 右腳
      if (playerState.rightLeg) playerState.rightLeg.rotation.x = -Math.sin(playerState.animPhase) * 0.65;
      // 左手
      if (playerState.leftArm) playerState.leftArm.rotation.x = -Math.sin(playerState.animPhase) * 0.55;
      // 右手
      if (playerState.rightArm) playerState.rightArm.rotation.x = Math.sin(playerState.animPhase) * 0.55;
    }
  } else {
    // 靜止時手腳回正
    if (playerState.leftLeg) playerState.leftLeg.rotation.x = 0;
    // 右腳
    if (playerState.rightLeg) playerState.rightLeg.rotation.x = 0;
    // 左手
    if (playerState.leftArm) playerState.leftArm.rotation.x = 0;
    // 右手
    if (playerState.rightArm) playerState.rightArm.rotation.x = 0;
  }

  // 更新第一人稱攝影機
  if (isFirstPerson) updateCameraFromAngles();

  // 檢查天安門抗議賺金幣與軍人／坦克受傷
  checkTiananmenEvents(dtSeconds);

  // 玩家步行時也可撿金幣
  coins.forEach((coin) => {
    // 已撿跳過
    if (coin.collected) return;
    // 距離判定
    if (Math.hypot(playerState.mesh.position.x - coin.mesh.position.x, playerState.mesh.position.z - coin.mesh.position.z) < 1.3) {
      // 標記已撿
      coin.collected = true;
      // 隱藏
      coin.mesh.visible = false;
      // 加 10 分
      score += 10;
      // 更新 HUD
      updateHud();
    }
  });

  // 玩家步行時也可觸發集章
  stampPoints.forEach((sp) => {
    // 已集章跳過
    if (stampedPlatforms.has(sp.name)) return;
    // 距離判定
    if (Math.hypot(playerState.mesh.position.x - sp.stampGroup.position.x, playerState.mesh.position.z - sp.stampGroup.position.z) < 1.5) {
      // 加入已集章
      stampedPlatforms.add(sp.name);
      // 轉綠
      sp.marker.material.color.setHex(0x22c55e);
      // 更新 HUD
      updateHud();
    }
  });
}

// 建立低多邊形天安門建築（紅牆基座 + 拱門洞 + 漢白玉護欄 + 雙層黃色琉璃瓦屋頂）
function createTiananmen(x, y, z, rotationY = 0) {
  // 建立天安門總群組
  const gateGroup = new THREE.Group();
  // 設定位置
  gateGroup.position.set(x, y, z);
  // 設定旋轉
  gateGroup.rotation.y = rotationY;

  // 1. 漢白玉石基座方塊
  const basePlinth = makeBox(9.6, 0.4, 3.6, 0xf8fafc);
  // 高度
  basePlinth.position.y = 0.2;
  // 加入群組
  gateGroup.add(basePlinth);

  // 2. 下層朱紅色城台主體方塊
  const lowerWall = makeBox(9.0, 2.6, 3.0, 0xb91c1c);
  // 高度
  lowerWall.position.y = 1.7;
  // 加入群組
  gateGroup.add(lowerWall);

  // 3. 城台前方五座拱形門洞（方塊門框 + 圓柱上半拱）
  [-3.0, -1.5, 0, 1.5, 3.0].forEach((doorX, idx) => {
    // 門洞寬度
    const doorW = idx === 2 ? 0.85 : 0.65;
    // 門洞高度
    const doorH = idx === 2 ? 1.55 : 1.3;
    // 門洞方塊
    const doorBox = makeBox(doorW, doorH, 3.08, 0x1e1b18);
    // 位置
    doorBox.position.set(doorX, 0.4 + doorH / 2, 0);
    // 加入群組
    gateGroup.add(doorBox);

    // 門洞頂部半圓拱（圓柱橫放）
    const archTop = makeCyl(doorW / 2, doorW / 2, 3.08, 8, 0x1e1b18);
    // 橫向貫穿
    archTop.rotation.x = Math.PI / 2;
    // 位置
    archTop.position.set(doorX, 0.4 + doorH, 0);
    // 加入群組
    gateGroup.add(archTop);
  });

  // 4. 城台前後漢白玉圍欄方塊
  const frontRail = makeBox(9.2, 0.35, 0.18, 0xf8fafc);
  // 前方位置
  frontRail.position.set(0, 3.15, 1.45);
  // 加入群組
  gateGroup.add(frontRail);
  // 後方護欄
  const backRail = makeBox(9.2, 0.35, 0.18, 0xf8fafc);
  // 後方位置
  backRail.position.set(0, 3.15, -1.45);
  // 加入群組
  gateGroup.add(backRail);

  // 5. 上層城樓大殿與前方紅柱
  const upperHall = makeBox(6.8, 1.45, 2.0, 0xb91c1c);
  // 大殿位置
  upperHall.position.set(0, 3.72, 0);
  // 加入群組
  gateGroup.add(upperHall);
  // 大殿前方圓柱紅柱
  for (let px = -3.2; px <= 3.2; px += 0.8) {
    // 紅柱圓柱
    const pillar = makeCyl(0.11, 0.11, 1.45, 6, 0xb91c1c);
    // 位置
    pillar.position.set(px, 3.72, 1.05);
    // 加入群組
    gateGroup.add(pillar);
  }

  // 6. 第一層下屋簷（黃色琉璃瓦方塊）
  const lowerRoof = makeBox(8.2, 0.32, 2.8, 0xeab308);
  // 高度
  lowerRoof.position.set(0, 4.55, 0);
  // 加入群組
  gateGroup.add(lowerRoof);

  // 7. 頂層重簷歇山頂主屋頂（低多邊形四角錐體）
  const upperRoofGeo = new THREE.ConeGeometry(4.8, 1.35, 4);
  // 旋轉 45 度對齊軸向
  upperRoofGeo.rotateY(Math.PI / 4);
  // 頂層屋頂材質
  const upperRoofMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4, flatShading: true });
  // 建立頂層屋頂網格
  const upperRoof = new THREE.Mesh(upperRoofGeo, upperRoofMat);
  // 橫向比例
  upperRoof.scale.set(1.25, 1.0, 0.52);
  // 高度
  upperRoof.position.set(0, 5.35, 0);
  // 陰影
  upperRoof.castShadow = true;
  // 接收陰影
  upperRoof.receiveShadow = true;
  // 加入群組
  gateGroup.add(upperRoof);

  // 8. 屋頂正脊金條方塊
  const roofRidge = makeBox(4.2, 0.22, 0.28, 0xeab308);
  // 高度
  roofRidge.position.set(0, 5.95, 0);
  // 加入群組
  gateGroup.add(roofRidge);

  // 加入場景
  scene.add(gateGroup);
  // 回傳
  return gateGroup;
}

// 建立天安門島上的可移動「抗議學生」（有手有腳、限制在島內走動、不能搭捷運）
function createIslandProtestor(x, y, z, shirtCol = 0xffffff, headbandCol = 0xef4444) {
  // 群組
  const g = new THREE.Group();
  // 初始座標夾制在島內
  const startX = clamp(x, TIANANMEN_BOUNDS.minX, TIANANMEN_BOUNDS.maxX);
  // Z 座標夾制在島內
  const startZ = clamp(z, TIANANMEN_BOUNDS.minZ, TIANANMEN_BOUNDS.maxZ);
  // 設定位置
  g.position.set(startX, y, startZ);

  // 加上左右手與左右腳
  const limbs = attachLimbs(g, { legColor: 0x1e293b, armColor: 0xfdba74, bodyY: 0.72, legH: 0.46, armH: 0.4 });

  // 學生上衣軀幹
  const torso = makeBox(0.42, 0.5, 0.24, shirtCol);
  // 高度
  torso.position.y = 0.72;
  // 加入群組
  g.add(torso);

  // 學生背包方塊
  const bag = makeBox(0.32, 0.36, 0.14, 0x2563eb);
  // 位置
  bag.position.set(0, 0.74, -0.18);
  // 加入群組
  g.add(bag);

  // 頭部球體
  const head = makeBall(0.22, 0, 0xfdba74);
  // 高度
  head.position.y = 1.2;
  // 加入群組
  g.add(head);

  // 抗議頭帶方塊
  const band = makeBox(0.48, 0.08, 0.48, headbandCol);
  // 高度
  band.position.y = 1.26;
  // 加入群組
  g.add(band);

  // 標語牌桿子與牌面
  const pole = makeCyl(0.03, 0.03, 0.75, 6, 0x475569);
  // 位置
  pole.position.set(0.28, 1.38, 0.12);
  // 加入群組
  g.add(pole);
  // 標語牌方塊
  const sign = makeBox(0.55, 0.34, 0.06, 0xfef08a);
  // 位置
  sign.position.set(0.28, 1.78, 0.12);
  // 加入群組
  g.add(sign);

  // 加入場景
  scene.add(g);

  // 存入 movingAgents
  const agentObj = {
    mesh: g,
    type: 'walker',
    isSoldier: false,
    baseY: y,
    waypoints: [new THREE.Vector3(startX, y, startZ), randomTiananmenPoint(y)],
    currentTargetIndex: 1,
    direction: 1,
    loopClosed: false,
    confinedToIsland: true,
    speed: 0.02 + Math.random() * 0.008,
    animPhase: Math.random() * Math.PI * 2,
    leftLeg: limbs.leftLeg,
    rightLeg: limbs.rightLeg,
    leftArm: limbs.leftArm,
    rightArm: limbs.rightArm,
    wheels: [],
    turretGroup: null,
    dogMesh: null,
    knockedDown: false,
    knockdownTimer: 0,
    manualDrive: false,
    isPlayerDriven: false
  };

  // 加入動態陣列
  movingAgents.push(agentObj);
  // 加入 walkers
  walkers.push(agentObj);
  // 回傳
  return agentObj;
}

// 建立天安門島上的可移動「武裝軍人」（有手有腳、限制在島內、不會被坦克撞倒、不能搭捷運）
function createIslandSoldier(x, y, z, rotY = 0) {
  // 群組
  const g = new THREE.Group();
  // X 夾制在島內
  const startX = clamp(x, TIANANMEN_BOUNDS.minX, TIANANMEN_BOUNDS.maxX);
  // Z 夾制在島內
  const startZ = clamp(z, TIANANMEN_BOUNDS.minZ, TIANANMEN_BOUNDS.maxZ);
  // 設定位置
  g.position.set(startX, y, startZ);
  // 設定朝向
  g.rotation.y = rotY;

  // 加上左右手與左右腳
  const limbs = attachLimbs(g, { legColor: 0x14532d, armColor: 0x365314, bodyY: 0.74, legH: 0.46, armH: 0.42 });

  // 軍裝軀幹
  const torso = makeBox(0.44, 0.52, 0.26, 0x365314);
  // 高度
  torso.position.y = 0.74;
  // 加入群組
  g.add(torso);

  // 武裝背心方塊
  const vest = makeBox(0.48, 0.34, 0.3, 0x1e293b);
  // 高度
  vest.position.y = 0.78;
  // 加入群組
  g.add(vest);

  // 頭部
  const head = makeBall(0.21, 0, 0xfdba74);
  // 高度
  head.position.y = 1.2;
  // 加入群組
  g.add(head);

  // 軍用鋼盔球體
  const helmet = makeBall(0.26, 0, 0x1e293b);
  // 高度
  helmet.position.y = 1.26;
  // 加入群組
  g.add(helmet);

  // 步槍方塊
  const rifle = makeBox(0.08, 0.12, 0.85, 0x0f172a);
  // 位置
  rifle.position.set(0.24, 0.8, 0.35);
  // 加入群組
  g.add(rifle);

  // 加入場景
  scene.add(g);

  // 存入 movingAgents（isSoldier: true 軍人不能被撞倒，confinedToIsland: true 限於天安門島）
  const agentObj = {
    mesh: g,
    type: 'walker',
    isSoldier: true,
    baseY: y,
    waypoints: [new THREE.Vector3(startX, y, startZ), randomTiananmenPoint(y)],
    currentTargetIndex: 1,
    direction: 1,
    loopClosed: false,
    confinedToIsland: true,
    speed: 0.018 + Math.random() * 0.006,
    animPhase: Math.random() * Math.PI * 2,
    leftLeg: limbs.leftLeg,
    rightLeg: limbs.rightLeg,
    leftArm: limbs.leftArm,
    rightArm: limbs.rightArm,
    wheels: [],
    turretGroup: null,
    dogMesh: null,
    knockedDown: false,
    knockdownTimer: 0,
    manualDrive: false,
    isPlayerDriven: false
  };

  // 加入動態陣列
  movingAgents.push(agentObj);
  // 加入 walkers
  walkers.push(agentObj);
  // 回傳
  return agentObj;
}

// 建立其他島嶼上的「牽著狗的人」（有手有腳 + 小狗，沿陸地與橋樑走動，不走在水上）
function createDogWalker(waypoints, speed = 0.026) {
  // 群組
  const g = new THREE.Group();
  // 初始位置
  g.position.copy(waypoints[0]);

  // 加上左右手與左右腳
  const limbs = attachLimbs(g, { legColor: 0x1e293b, armColor: 0xfdba74, bodyY: 0.75, legH: 0.48, armH: 0.42 });

  // 上衣軀幹（使用 C.orange 讓換色時一起變色）
  const torso = makeBox(0.42, 0.52, 0.25, C.orange);
  // 高度
  torso.position.y = 0.75;
  // 加入群組
  g.add(torso);

  // 頭部
  const head = makeBall(0.22, 0, 0xfdba74);
  // 高度
  head.position.y = 1.22;
  // 加入群組
  g.add(head);

  // 建立跟著一起走的小狗
  const dog = new THREE.Group();
  // 狗身
  const dogBody = makeBox(0.32, 0.26, 0.58, 0xd97706);
  // 高度
  dogBody.position.y = 0.28;
  // 加入狗群組
  dog.add(dogBody);
  // 狗頭
  const dogHead = makeBall(0.18, 0, 0xb45309);
  // 位置
  dogHead.position.set(0, 0.46, 0.34);
  // 加入狗群組
  dog.add(dogHead);
  // 狗尾巴
  const tail = makeBox(0.08, 0.24, 0.08, 0x92400e);
  // 位置
  tail.position.set(0, 0.42, -0.32);
  // 加入狗群組
  dog.add(tail);
  // 初始跟在角色側後方
  dog.position.set(waypoints[0].x + 0.5, waypoints[0].y, waypoints[0].z + 0.4);

  // 加入場景
  scene.add(g);
  // 加入狗到場景
  scene.add(dog);

  // 存入 movingAgents
  const agentObj = {
    mesh: g,
    type: 'walker',
    isSoldier: false,
    baseY: waypoints[0].y,
    waypoints: waypoints,
    currentTargetIndex: 1,
    direction: 1,
    loopClosed: true,
    confinedToIsland: false,
    speed: speed,
    animPhase: Math.random() * Math.PI * 2,
    leftLeg: limbs.leftLeg,
    rightLeg: limbs.rightLeg,
    leftArm: limbs.leftArm,
    rightArm: limbs.rightArm,
    wheels: [],
    turretGroup: null,
    dogMesh: dog,
    knockedDown: false,
    knockdownTimer: 0,
    manualDrive: false,
    isPlayerDriven: false
  };

  // 加入動態陣列
  movingAgents.push(agentObj);
  // 加入 walkers
  walkers.push(agentObj);
  // 回傳
  return agentObj;
}

// 垃圾桶 trashCan()：用 makeBox、makeCyl、makeBall 拼出
function trashCan(x, y, z, scale = 1.0) {
  // 群組
  const canGroup = new THREE.Group();
  // 位置
  canGroup.position.set(x, y, z);
  // 縮放
  canGroup.scale.set(scale, scale, scale);
  // 桶身圓柱（使用 C.orange）
  const body = makeCyl(0.46, 0.38, 1.05, 8, C.orange);
  // 高度
  body.position.y = 0.525;
  // 加入群組
  canGroup.add(body);
  // 提把方塊
  [-0.46, 0.46].forEach((sideX) => {
    // 方塊
    const handle = makeBox(0.08, 0.14, 0.24, 0x334155);
    // 位置
    handle.position.set(sideX, 0.85, 0);
    // 加入群組
    canGroup.add(handle);
  });
  // 桶蓋圓柱
  const lid = makeCyl(0.5, 0.5, 0.12, 8, 0x1e293b);
  // 高度
  lid.position.y = 1.1;
  // 加入群組
  canGroup.add(lid);
  // 頂部球體把手
  const knob = makeBall(0.11, 0, 0xfacc15);
  // 高度
  knob.position.y = 1.24;
  // 加入群組
  canGroup.add(knob);
  // 加入場景
  scene.add(canGroup);
  // 回傳
  return canGroup;
}

// 角色 makeChibi()：支援戴紅色安全帽、穿白衣服，並加上手與腳
function makeChibi(x, y, z, options = {}) {
  // 上衣色
  const shirtColor = options.shirtColor || 0x3b82f6;
  // 紅帽旗標
  const hasRedHelmet = Boolean(options.redHelmet);
  // 群組
  const chibi = new THREE.Group();
  // 位置
  chibi.position.set(x, y, z);
  // 加上左右手與左右腳
  attachLimbs(chibi, { legColor: 0x1e293b, armColor: shirtColor, bodyY: 0.66, legH: 0.42, armH: 0.36 });
  // 身體
  const body = makeBox(0.42, 0.48, 0.24, shirtColor);
  // 高度
  body.position.y = 0.66;
  // 加入群組
  chibi.add(body);
  // 頭部
  const head = makeBall(0.24, 0, 0xfdba74);
  // 高度
  head.position.y = 1.12;
  // 加入群組
  chibi.add(head);
  // 紅色安全帽
  if (hasRedHelmet) {
    // 安全帽球體
    const helmet = makeBall(0.28, 0, 0xef4444);
    // 位置
    helmet.position.set(0, 1.18, 0);
    // 加入群組
    chibi.add(helmet);
    // 帽簷方塊
    const brim = makeBox(0.34, 0.05, 0.18, 0xdc2626);
    // 位置
    brim.position.set(0, 1.12, 0.22);
    // 加入群組
    chibi.add(brim);
  }
  // 加入場景
  scene.add(chibi);
  // 回傳
  return chibi;
}

// 黃色欄杆橋 bridge()（同時記錄橋樑起終點供地面行走判定使用）
function bridge(startPos, endPos, width = 3.6) {
  // 群組
  const bGroup = new THREE.Group();
  // 長度
  const len = startPos.distanceTo(endPos);
  // 中點
  const mid = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5);
  // 定位
  bGroup.position.copy(mid);
  // 面向終點
  bGroup.lookAt(endPos);
  // 橋面
  const deck = makeBox(width, 0.25, len + 0.6, 0x92400e, false, 0.85);
  // 加入群組
  bGroup.add(deck);
  // 欄杆偏移
  const railX = width / 2 - 0.15;
  // 左右欄杆
  [-1, 1].forEach((side) => {
    // 橫桿
    const topRail = makeBox(0.14, 0.14, len + 0.4, C.yellow, false, 0.4);
    // 高度
    topRail.position.set(side * railX, 0.95, 0);
    // 加入群組
    bGroup.add(topRail);
    // 立柱數
    const posts = Math.max(3, Math.floor(len / 1.5) + 1);
    // 建立圓柱立柱
    for (let i = 0; i < posts; i++) {
      // Z 位置
      const zPos = -len / 2 + (len / (posts - 1)) * i;
      // 立柱
      const post = makeCyl(0.06, 0.06, 0.95, 8, C.yellow, false, 0.4);
      // 位置
      post.position.set(side * railX, 0.475, zPos);
      // 加入群組
      bGroup.add(post);
    }
  });
  // 加入場景
  scene.add(bGroup);
  // 存入 bridges 陣列
  bridges.push({ start: startPos.clone(), end: endPos.clone(), width });
  // 回傳
  return bGroup;
}

// 加入平台與集章點
function addPlatform(name, x, z, w, d, stripeTex) {
  // 厚度
  const h = 1.6;
  // 側面材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 });
  // 頂面材質
  const topMat = new THREE.MeshStandardMaterial({ color: C.platformTop, roughness: 0.8 });
  // 底面材質
  const botMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
  // 六面材質
  const mats = [sideMat, sideMat, topMat, botMat, sideMat, sideMat];
  // 網格
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  // 頂面高度 1.2
  mesh.position.set(x, h / 2 - 0.4, z);
  // 陰影
  mesh.castShadow = true;
  // 接收陰影
  mesh.receiveShadow = true;
  // 加入場景
  scene.add(mesh);
  // 集章點群組
  const stampGroup = new THREE.Group();
  // 位置
  stampGroup.position.set(x + w * 0.25, 1.2, z + d * 0.25);
  // 集章底座（使用 C.orange）
  const pad = makeCyl(0.75, 0.85, 0.14, 12, C.orange);
  // 高度
  pad.position.y = 0.07;
  // 加入群組
  stampGroup.add(pad);
  // 集章標誌球
  const marker = makeBall(0.28, 0, C.yellow);
  // 高度
  marker.position.y = 0.85;
  // 加入群組
  stampGroup.add(marker);
  // 加入場景
  scene.add(stampGroup);
  // 平台資料
  const pObj = { name, x, z, w, d, topY: 1.2, mesh, stampGroup, marker };
  // 存入 platforms
  platforms.push(pObj);
  // 存入 stampPoints
  stampPoints.push(pObj);
  // 回傳
  return pObj;
}

// 低多邊形樹（圓柱樹幹 + 三顆大小不同的多面體球）
function createLowPolyTree(x, y, z, colorType, scale = 1.0) {
  // 群組
  const g = new THREE.Group();
  // 位置
  g.position.set(x, y, z);
  // 縮放
  g.scale.set(scale, scale, scale);
  // 樹幹
  const trunk = makeCyl(0.22, 0.35, 1.8, 7, 0x78350f, true, 0.9);
  // 高度
  trunk.position.y = 0.9;
  // 加入群組
  g.add(trunk);
  // 色盤
  let palette;
  if (colorType === 'purple') {
    // 紫色
    palette = [0x9333ea, 0xa855f7, 0xc084fc];
  } else if (colorType === 'orange') {
    // 調色盤 C.orange
    palette = [C.orange, C.orange, C.orange];
  } else {
    // 綠色
    palette = [0x16a34a, 0x22c55e, 0x4ade80];
  }
  // 三顆球體規格
  const specs = [
    { r: 1.15, pos: [0, 2.3, 0], col: palette[0] },
    { r: 0.85, pos: [0.65, 1.9, 0.45], col: palette[1] },
    { r: 0.7, pos: [-0.6, 2.05, -0.4], col: palette[2] }
  ];
  // 建立樹冠
  specs.forEach((s) => {
    // 多面體球
    const leaf = makeBall(s.r, 0, s.col, true, 0.75);
    // 位置
    leaf.position.set(s.pos[0], s.pos[1], s.pos[2]);
    // 旋轉
    leaf.rotation.set(Math.random(), Math.random(), Math.random());
    // 加入群組
    g.add(leaf);
  });
  // 加入場景
  scene.add(g);
  // 回傳
  return g;
}

// 長椅
function createBench(x, y, z, rotY = 0) {
  // 群組
  const b = new THREE.Group();
  // 位置
  b.position.set(x, y, z);
  // 旋轉
  b.rotation.y = rotY;
  // 椅面（使用 C.orange）
  const seat = makeBox(2.2, 0.12, 0.75, C.orange, true, 0.8);
  // 高度
  seat.position.set(0, 0.45, 0);
  // 加入群組
  b.add(seat);
  // 椅背（使用 C.orange）
  const back = makeBox(2.2, 0.55, 0.12, C.orange, true, 0.8);
  // 位置
  back.position.set(0, 0.82, -0.32);
  // 微傾
  back.rotation.x = -0.15;
  // 加入群組
  b.add(back);
  // 椅腳
  [-0.85, 0.85].forEach((lx) => {
    // 椅腳方塊
    const leg = makeBox(0.14, 0.45, 0.65, 0x334155, true, 0.5);
    // 位置
    leg.position.set(lx, 0.225, 0);
    // 加入群組
    b.add(leg);
  });
  // 加入場景
  scene.add(b);
  // 回傳
  return b;
}

// 路燈（存入 lampHeads）
function createStreetLamp(x, y, z) {
  // 群組
  const lamp = new THREE.Group();
  // 位置
  lamp.position.set(x, y, z);
  // 底座
  const base = makeCyl(0.22, 0.3, 0.4, 8, 0x1e293b);
  // 高度
  base.position.y = 0.2;
  // 加入群組
  lamp.add(base);
  // 燈柱
  const pole = makeCyl(0.08, 0.12, 3.4, 8, 0x1e293b);
  // 高度
  pole.position.y = 1.9;
  // 加入群組
  lamp.add(pole);
  // 燈罩（使用 C.orange）
  const cap = makeBox(0.55, 0.12, 0.55, C.orange);
  // 高度
  cap.position.y = 3.85;
  // 加入群組
  lamp.add(cap);
  // 燈泡材質
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.2,
    roughness: 0.2
  });
  // 燈泡球體
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
  // 高度
  bulb.position.y = 3.62;
  // 加入群組
  lamp.add(bulb);
  // 存入 lampHeads
  lampHeads.push({ cap, bulb, bulbMat });
  // 加入場景
  scene.add(lamp);
  // 回傳
  return lamp;
}

// 校園地標（系館、圖書館、操場與 06 市場）
function buildCampusLandmarks() {
  // 系館
  const deptGroup = new THREE.Group();
  // 位置
  deptGroup.position.set(-22, 1.2, -4);
  // 本體
  const deptBody = makeBox(5.6, 3.4, 3.2, 0xf1f5f9);
  // 高度
  deptBody.position.y = 1.7;
  // 加入群組
  deptGroup.add(deptBody);
  // 屋頂（使用 C.orange）
  const deptRoof = makeBox(6.0, 0.45, 3.6, C.orange);
  // 高度
  deptRoof.position.y = 3.6;
  // 加入群組
  deptGroup.add(deptRoof);
  // 加入場景
  scene.add(deptGroup);

  // 圖書館
  const libGroup = new THREE.Group();
  // 位置
  libGroup.position.set(13, 1.2, 17);
  // 底座
  const libBase = makeBox(5.2, 2.4, 3.6, 0xe2e8f0);
  // 高度
  libBase.position.y = 1.2;
  // 加入群組
  libGroup.add(libBase);
  // 上層
  const libTop = makeBox(3.6, 1.6, 2.6, 0xcbd5e1);
  // 高度
  libTop.position.y = 3.2;
  // 加入群組
  libGroup.add(libTop);
  // 加入場景
  scene.add(libGroup);

  // 操場
  const trackGroup = new THREE.Group();
  // 位置
  trackGroup.position.set(14, 1.2, -16);
  // 跑道（使用 C.orange）
  const track = makeCyl(6.2, 6.2, 0.12, 16, C.orange);
  // 高度
  track.position.y = 0.06;
  // 橢圓
  track.scale.set(1.25, 1, 0.9);
  // 加入群組
  trackGroup.add(track);
  // 草皮
  const field = makeCyl(4.4, 4.4, 0.16, 16, 0x22c55e);
  // 高度
  field.position.y = 0.08;
  // 橢圓
  field.scale.set(1.25, 1, 0.9);
  // 加入群組
  trackGroup.add(field);
  // 加入場景
  scene.add(trackGroup);

  // 06 市場
  const marketGroup = new THREE.Group();
  // 位置
  marketGroup.position.set(42, 1.2, 8);
  // 遮陽棚（使用 C.orange）
  const canopy = makeBox(5.8, 0.25, 4.2, C.orange);
  // 高度
  canopy.position.y = 2.4;
  // 加入群組
  marketGroup.add(canopy);
  // 支柱
  [
    [-2.4, -1.7],
    [2.4, -1.7],
    [-2.4, 1.7],
    [2.4, 1.7]
  ].forEach(([px, pz]) => {
    // 圓柱支柱
    const p = makeCyl(0.1, 0.1, 2.3, 6, 0x475569);
    // 高度
    p.position.set(px, 1.15, pz);
    // 加入群組
    marketGroup.add(p);
  });
  // 加入場景
  scene.add(marketGroup);
}

// 建立金幣
function createCoin(x, y, z) {
  // 群組
  const coinGroup = new THREE.Group();
  // 位置
  coinGroup.position.set(x, y + 0.7, z);
  // 金幣圓柱
  const coinMesh = makeCyl(0.42, 0.42, 0.12, 12, 0xfacc15, false, 0.3);
  // 直立
  coinMesh.rotation.x = Math.PI / 2;
  // 加入群組
  coinGroup.add(coinMesh);
  // 加入場景
  scene.add(coinGroup);
  // 存入陣列
  coins.push({
    mesh: coinGroup,
    baseY: y + 0.7,
    phase: Math.random() * Math.PI * 2,
    collected: false
  });
}

// 建立飛機
function createAirplane() {
  // 群組
  airplaneGroup = new THREE.Group();
  // 機身
  const fuse = makeCyl(0.55, 0.3, 3.4, 8, 0xf8fafc);
  // 水平
  fuse.rotation.x = Math.PI / 2;
  // 加入群組
  airplaneGroup.add(fuse);
  // 機頭（使用 C.orange）
  const nose = makeBall(0.54, 0, C.orange);
  // 位置
  nose.position.set(0, 0, 1.75);
  // 加入群組
  airplaneGroup.add(nose);
  // 主機翼（使用 C.orange）
  const wing = makeBox(5.2, 0.14, 0.95, C.orange);
  // 位置
  wing.position.set(0, 0.15, 0.35);
  // 加入群組
  airplaneGroup.add(wing);
  // 駕駛艙
  const cabin = makeBox(0.65, 0.45, 0.9, 0x38bdf8);
  // 位置
  cabin.position.set(0, 0.55, 0.2);
  // 加入群組
  airplaneGroup.add(cabin);
  // 水平尾翼（使用 C.orange）
  const tailH = makeBox(1.8, 0.1, 0.5, C.orange);
  // 位置
  tailH.position.set(0, 0.1, -1.55);
  // 加入群組
  airplaneGroup.add(tailH);
  // 垂直尾翼（使用 C.orange）
  const tailV = makeBox(0.12, 0.85, 0.55, C.orange);
  // 位置
  tailV.position.set(0, 0.45, -1.55);
  // 加入群組
  airplaneGroup.add(tailV);
  // 螺旋槳
  airplanePropeller = new THREE.Group();
  // 位置
  airplanePropeller.position.set(0, 0, 2.28);
  // 槳葉
  const blade = makeBox(1.6, 0.14, 0.06, 0x1e293b);
  // 加入螺旋槳
  airplanePropeller.add(blade);
  // 加入飛機
  airplaneGroup.add(airplanePropeller);
  // 初始位置
  airplaneGroup.position.set(0, 15, 0);
  // 加入場景
  scene.add(airplaneGroup);
}

// 更新飛機
function updateAirplane() {
  // 若尚未建立則略過
  if (!airplaneGroup) return;
  // 角度
  airplaneAngle += 0.012;
  // 半徑
  const rx = 34;
  // Z 半徑
  const rz = 26;
  // 座標
  const x = lookAtTarget.x + Math.cos(airplaneAngle) * rx;
  // Z
  const z = lookAtTarget.z + Math.sin(airplaneAngle) * rz;
  // Y
  const y = 14.5 + Math.sin(airplaneAngle * 2) * 1.2;
  // 更新
  airplaneGroup.position.set(x, y, z);
  // 下一刻
  const na = airplaneAngle + 0.05;
  // 下一刻 X
  const nx = lookAtTarget.x + Math.cos(na) * rx;
  // 下一刻 Z
  const nz = lookAtTarget.z + Math.sin(na) * rz;
  // 下一刻 Y
  const ny = 14.5 + Math.sin(na * 2) * 1.2;
  // 朝向
  airplaneGroup.lookAt(nx, ny, nz);
  // 側傾
  airplaneGroup.rotateZ(-0.28);
  // 螺旋槳轉動
  if (airplanePropeller) {
    // 旋轉
    airplanePropeller.rotation.z += 0.45;
  }
}

// 建立移動角色/腳踏車/重機/敞篷跑車/坦克車（所有人形皆有手有腳）
function createMovingAgent(type, waypoints, speed, mainColor, loopClosed = false, confinedToIsland = false) {
  // 群組
  const group = new THREE.Group();
  // 初始座標
  group.position.copy(waypoints[0]);
  // 若限於島內則先夾制初始位置
  if (confinedToIsland) {
    // X
    group.position.x = clamp(group.position.x, TIANANMEN_BOUNDS.minX, TIANANMEN_BOUNDS.maxX);
    // Z
    group.position.z = clamp(group.position.z, TIANANMEN_BOUNDS.minZ, TIANANMEN_BOUNDS.maxZ);
  }
  // 參考變數
  let leftLeg, rightLeg, leftArm, rightArm, turretGroup;
  // 車輪陣列
  const wheels = [];

  if (type === 'convertible') {
    // 敞篷跑車底座與流線車身
    const chassis = makeBox(1.48, 0.36, 2.65, mainColor, true, 0.35);
    // 高度
    chassis.position.set(0, 0.42, 0);
    // 加入群組
    group.add(chassis);

    // 敞篷座艙內裝（深色座椅區，上方無車頂）
    const cockpitFloor = makeBox(1.16, 0.14, 1.15, 0x1e293b);
    // 高度
    cockpitFloor.position.set(0, 0.62, -0.05);
    // 加入群組
    group.add(cockpitFloor);

    // 前擋風玻璃
    const windshield = makeBox(1.18, 0.34, 0.08, 0xbae6fd, false, 0.15);
    // 位置
    windshield.position.set(0, 0.78, 0.52);
    // 傾斜
    windshield.rotation.x = -0.35;
    // 加入群組
    group.add(windshield);

    // 方向盤
    const steering = makeBox(0.34, 0.06, 0.08, 0x0f172a);
    // 位置
    steering.position.set(-0.32, 0.76, 0.32);
    // 加入群組
    group.add(steering);

    // 跑車尾翼
    const spoiler = makeBox(1.52, 0.1, 0.32, 0x0f172a);
    // 位置
    spoiler.position.set(0, 0.85, -1.15);
    // 加入群組
    group.add(spoiler);

    // 四顆車輪
    [
      [-0.78, 0.32, 0.85],
      [0.78, 0.32, 0.85],
      [-0.78, 0.32, -0.85],
      [0.78, 0.32, -0.85]
    ].forEach(([wx, wy, wz]) => {
      // 輪胎圓柱
      const wheel = makeCyl(0.32, 0.32, 0.24, 12, 0x0f172a);
      // 橫向
      wheel.rotation.z = Math.PI / 2;
      // 位置
      wheel.position.set(wx, wy, wz);
      // 加入群組
      group.add(wheel);
      // 存入 wheels
      wheels.push(wheel);
    });
  } else if (type === 'tank') {
    // 車體
    const hull = makeBox(1.5, 0.55, 2.4, mainColor);
    // 高度
    hull.position.set(0, 0.52, 0);
    // 加入群組
    group.add(hull);
    // 履帶與路輪
    [-0.85, 0.85].forEach((sx) => {
      // 履帶
      const track = makeBox(0.32, 0.45, 2.55, 0x1e293b);
      // 位置
      track.position.set(sx, 0.3, 0);
      // 加入群組
      group.add(track);
      // 路輪
      [-0.85, -0.28, 0.28, 0.85].forEach((wz) => {
        // 圓柱輪
        const rw = makeCyl(0.2, 0.2, 0.36, 8, 0x475569);
        // 橫向
        rw.rotation.z = Math.PI / 2;
        // 位置
        rw.position.set(sx, 0.24, wz);
        // 加入群組
        group.add(rw);
        // 存入 wheels
        wheels.push(rw);
      });
    });
    // 砲塔
    turretGroup = new THREE.Group();
    // 高度
    turretGroup.position.set(0, 0.82, -0.1);
    // 砲塔方塊
    const tBox = makeBox(1.05, 0.48, 1.25, mainColor);
    // 高度
    tBox.position.y = 0.24;
    // 加入砲塔
    turretGroup.add(tBox);
    // 砲管
    const barrel = makeCyl(0.08, 0.11, 1.85, 8, 0x1e293b);
    // 水平
    barrel.rotation.x = Math.PI / 2;
    // 位置
    barrel.position.set(0, 0.26, 1.35);
    // 加入砲塔
    turretGroup.add(barrel);
    // 加入坦克群組
    group.add(turretGroup);
  } else {
    // 是否為重機
    const isMoto = type === 'moto';
    // 軀幹
    const torso = makeBox(0.42, 0.55, 0.26, mainColor);
    // 高度
    torso.position.y = type === 'cyclist' || isMoto ? 1.05 : 0.85;
    // 前傾
    if (type === 'cyclist' || isMoto) torso.rotation.x = 0.25;
    // 加入群組
    group.add(torso);
    // 頭部
    const head = makeBall(0.22, 0, 0xfdba74);
    // 高度
    head.position.set(0, type === 'cyclist' || isMoto ? 1.52 : 1.32, type === 'cyclist' || isMoto ? 0.12 : 0);
    // 加入群組
    group.add(head);

    if (type === 'walker') {
      // 加上左右手與左右腳
      const limbs = attachLimbs(group, { legColor: 0x1e293b, armColor: 0xfdba74, bodyY: 0.85, legH: 0.52, armH: 0.44 });
      // 指定參考
      leftLeg = limbs.leftLeg;
      // 右腿
      rightLeg = limbs.rightLeg;
      // 左手
      leftArm = limbs.leftArm;
      // 右手
      rightArm = limbs.rightArm;
    } else if (type === 'cyclist' || isMoto) {
      // 加上雙手扶龍頭與雙腳踩踏板
      const limbs = attachLimbs(group, { legColor: 0x1e293b, armColor: 0xfdba74, bodyY: 1.02, legH: 0.42, armH: 0.36 });
      // 指定參考
      leftLeg = limbs.leftLeg;
      // 右腿
      rightLeg = limbs.rightLeg;
      // 左手
      leftArm = limbs.leftArm;
      // 右手
      rightArm = limbs.rightArm;
      // 手臂向前伸握把手
      leftArm.rotation.x = -0.7;
      // 右手前伸
      rightArm.rotation.x = -0.7;

      // 車架／重機引擎車身
      const frame = makeBox(isMoto ? 0.36 : 0.1, isMoto ? 0.34 : 0.12, isMoto ? 1.45 : 1.15, isMoto ? 0x1e293b : 0xef4444);
      // 位置
      frame.position.set(0, isMoto ? 0.56 : 0.55, 0);
      // 加入群組
      group.add(frame);

      // 重機額外加上車頭罩與排氣管
      if (isMoto) {
        // 車頭罩
        const fairing = makeBox(0.42, 0.36, 0.42, 0xdc2626);
        // 位置
        fairing.position.set(0, 0.86, 0.52);
        // 加入群組
        group.add(fairing);
        // 排氣管
        const exhaust = makeCyl(0.06, 0.08, 0.9, 6, 0x94a3b8);
        // 水平向後
        exhaust.rotation.x = Math.PI / 2;
        // 位置
        exhaust.position.set(0.22, 0.42, -0.45);
        // 加入群組
        group.add(exhaust);
      }

      // 輪胎半徑
      const wheelR = isMoto ? 0.38 : 0.32;
      // 前輪
      const frontWheel = makeCyl(wheelR, wheelR, isMoto ? 0.16 : 0.1, 12, 0x0f172a);
      // 直立
      frontWheel.rotation.z = Math.PI / 2;
      // 位置
      frontWheel.position.set(0, wheelR, 0.58);
      // 加入群組
      group.add(frontWheel);
      // 存入 wheels
      wheels.push(frontWheel);

      // 後輪
      const backWheel = makeCyl(wheelR, wheelR, isMoto ? 0.18 : 0.1, 12, 0x0f172a);
      // 直立
      backWheel.rotation.z = Math.PI / 2;
      // 位置
      backWheel.position.set(0, wheelR, -0.58);
      // 加入群組
      group.add(backWheel);
      // 存入 wheels
      wheels.push(backWheel);
    }
  }

  // 加入場景
  scene.add(group);

  // 狀態物件
  const agentObj = {
    mesh: group,
    type: type,
    isSoldier: false,
    baseY: waypoints[0].y,
    waypoints: waypoints,
    currentTargetIndex: 1,
    direction: 1,
    loopClosed: loopClosed,
    confinedToIsland: confinedToIsland,
    speed: speed,
    animPhase: Math.random() * Math.PI * 2,
    leftLeg: leftLeg,
    rightLeg: rightLeg,
    leftArm: leftArm,
    rightArm: rightArm,
    wheels: wheels,
    turretGroup: turretGroup,
    dogMesh: null,
    knockedDown: false,
    knockdownTimer: 0,
    manualDrive: false,
    isPlayerDriven: false
  };

  // 加入 movingAgents
  movingAgents.push(agentObj);
  // 若為敞篷跑車，存入 convertibleCars 供玩家按 Y 鍵乘坐
  if (type === 'convertible') convertibleCars.push(agentObj);
  // 加入 walkers
  if (type === 'walker') walkers.push(agentObj);
  // 回傳
  return agentObj;
}

// 更新移動物件、禁止走水上、天安門島內嚴格禁出島與禁搭捷運、軍人免疫碰撞與坦克壓倒 30 秒
function updateMovingAgents(dtSeconds) {
  // 坦克清單（僅保留天安門島坦克）
  const tanks = movingAgents.filter((a) => a.type === 'tank');

  // 檢查坦克壓到人（軍人 isSoldier === true 不會被撞倒）
  movingAgents.forEach((person) => {
    // 坦克、軍人或已倒下者略過
    if (person.type === 'tank' || person.isSoldier || person.knockedDown) return;
    // 比對坦克距離
    tanks.forEach((tank) => {
      // X 差值
      const dx = person.mesh.position.x - tank.mesh.position.x;
      // Z 差值
      const dz = person.mesh.position.z - tank.mesh.position.z;
      // 壓到判定
      if (Math.hypot(dx, dz) < 1.55) {
        // 倒下 30 秒
        person.knockedDown = true;
        // 30 秒倒數
        person.knockdownTimer = 30.0;
        // 躺倒
        person.mesh.rotation.z = Math.PI / 2;
        // 抬高防穿模
        person.mesh.position.y = person.baseY + 0.25;
      }
    });
  });

  // 更新每個物件
  movingAgents.forEach((agent) => {
    // 若屬於天安門島內人員，絕不允許搭捷運且永遠鎖定在天安門島內
    if (agent.confinedToIsland) {
      agent.mesh.position.x = clamp(agent.mesh.position.x, TIANANMEN_BOUNDS.minX, TIANANMEN_BOUNDS.maxX);
      agent.mesh.position.z = clamp(agent.mesh.position.z, TIANANMEN_BOUNDS.minZ, TIANANMEN_BOUNDS.maxZ);
    } else if (metroPassengers.some((mp) => mp.kind === 'npc' && mp.agent === agent)) {
      // 其他島嶼 NPC 若正在搭高空捷運，由 updateMetroSystem 控制位置
      return;
    }

    // 若由玩家手動駕駛中，跳過自動巡航路線更新
    if (agent.manualDrive) return;

    // 倒下中倒數 30 秒
    if (agent.knockedDown) {
      // 扣減秒數
      agent.knockdownTimer -= dtSeconds;
      // 滿 30 秒自己站起來
      if (agent.knockdownTimer <= 0) {
        // 解除倒下
        agent.knockedDown = false;
        // 重置計時
        agent.knockdownTimer = 0;
        // 恢復直立
        agent.mesh.rotation.z = 0;
        // 恢復高度
        agent.mesh.position.y = agent.baseY;
      }
      // 倒下不移動
      return;
    }

    // 目標點
    const target = agent.waypoints[agent.currentTargetIndex];
    // 位移向量
    const diff = new THREE.Vector3().subVectors(target, agent.mesh.position);
    // 距離
    const dist = diff.length();

    // 切換下一個點
    if (dist < agent.speed * 1.5) {
      if (agent.confinedToIsland) {
        // 天安門島內單位抵達目標後重新挑一個島內目標點繼續走動
        agent.waypoints[1] = randomTiananmenPoint(agent.baseY);
        // 指向新目標點
        agent.currentTargetIndex = 1;
      } else if (agent.loopClosed) {
        // 封閉路線繞圈
        agent.currentTargetIndex = (agent.currentTargetIndex + 1) % agent.waypoints.length;
      } else {
        // 折返
        agent.currentTargetIndex += agent.direction;
        // 到尾折返
        if (agent.currentTargetIndex >= agent.waypoints.length) {
          // 反向
          agent.direction = -1;
          // 前一點
          agent.currentTargetIndex = agent.waypoints.length - 2;
        } else if (agent.currentTargetIndex < 0) {
          // 正向
          agent.direction = 1;
          // 第二點
          agent.currentTargetIndex = 1;
        }
      }
    } else {
      // 計算下一步位移
      const step = diff.clone().normalize().multiplyScalar(agent.speed);
      // 候選位置
      const nextX = agent.mesh.position.x + step.x;
      // 候選 Z
      const nextZ = agent.mesh.position.z + step.z;

      // 坦克以外的角色與敞篷跑車嚴格檢查：不能走在水面上
      if (agent.type !== 'tank' && !isOnWalkableSurface(nextX, nextZ)) {
        // 遇到水面邊緣時切換下一個路線點或反向，絕不踩進水裡
        if (agent.confinedToIsland) {
          // 島內換新目標
          agent.waypoints[1] = randomTiananmenPoint(agent.baseY);
          // 索引
          agent.currentTargetIndex = 1;
        } else if (agent.loopClosed) {
          // 換下一個點
          agent.currentTargetIndex = (agent.currentTargetIndex + 1) % agent.waypoints.length;
        } else {
          // 折返方向
          agent.direction *= -1;
          // 更新目標索引
          agent.currentTargetIndex = clamp(agent.currentTargetIndex + agent.direction, 0, agent.waypoints.length - 1);
        }
      } else {
        // 更新座標
        agent.mesh.position.add(step);
        // 面向目標
        agent.mesh.lookAt(target);
      }
    }

    // 若屬於天安門島單位，嚴格夾制在島嶼邊界內，絕不離開島嶼
    if (agent.confinedToIsland) {
      // 記錄是否碰到邊界
      let hitEdge = false;
      // 夾制 X
      const clampedX = clamp(agent.mesh.position.x, TIANANMEN_BOUNDS.minX, TIANANMEN_BOUNDS.maxX);
      // 夾制 Z
      const clampedZ = clamp(agent.mesh.position.z, TIANANMEN_BOUNDS.minZ, TIANANMEN_BOUNDS.maxZ);
      // 判斷是否越界被拉回
      if (clampedX !== agent.mesh.position.x || clampedZ !== agent.mesh.position.z) {
        // 標記觸邊
        hitEdge = true;
      }
      // 套用夾制座標
      agent.mesh.position.x = clampedX;
      // 套用 Z
      agent.mesh.position.z = clampedZ;
      // 碰到島嶼邊界時立即換一個島內方向走
      if (hitEdge) {
        // 重新產生島內目標點
        agent.waypoints[1] = randomTiananmenPoint(agent.baseY);
        // 目標索引
        agent.currentTargetIndex = 1;
      }
    }

    // 若有牽著的小狗，讓小狗跟隨主人且同樣不走在水面上
    if (agent.dogMesh) {
      // 狗的期望位置在主人側後方
      let dogX = agent.mesh.position.x + 0.55;
      // 狗的期望 Z
      let dogZ = agent.mesh.position.z + 0.35;
      // 若期望位置在水上，則靠向主人位置確保在陸地或橋上
      if (!isOnWalkableSurface(dogX, dogZ, 0.25)) {
        // 靠向主人 X
        dogX = agent.mesh.position.x;
        // 靠向主人 Z
        dogZ = agent.mesh.position.z;
      }
      // 平滑跟隨
      agent.dogMesh.position.lerp(new THREE.Vector3(dogX, agent.baseY, dogZ), 0.12);
      // 狗面向主人前進方向
      agent.dogMesh.lookAt(agent.mesh.position.x + diff.x * 20, agent.baseY, agent.mesh.position.z + diff.z * 20);
    }

    // 相位
    agent.animPhase += agent.speed * 4.5;

    // 手腳擺動、車輪轉動與坦克砲塔轉動
    if (agent.type === 'walker') {
      // 左右腳擺動
      if (agent.leftLeg && agent.rightLeg) {
        // 左腳
        agent.leftLeg.rotation.x = Math.sin(agent.animPhase) * 0.6;
        // 右腳
        agent.rightLeg.rotation.x = -Math.sin(agent.animPhase) * 0.6;
      }
      // 左右手反向擺動
      if (agent.leftArm && agent.rightArm) {
        // 左手
        agent.leftArm.rotation.x = -Math.sin(agent.animPhase) * 0.5;
        // 右手
        agent.rightArm.rotation.x = Math.sin(agent.animPhase) * 0.5;
      }
    } else if (agent.type === 'cyclist' || agent.type === 'moto' || agent.type === 'convertible') {
      // 轉動所有車輪
      if (agent.wheels && agent.wheels.length > 0) {
        // 滾動
        agent.wheels.forEach((w) => {
          // 旋轉
          w.rotation.x += agent.speed * 3.5;
        });
      }
      // 腳踏車與重機騎士踩踏擺動
      if ((agent.type === 'cyclist' || agent.type === 'moto') && agent.leftLeg && agent.rightLeg) {
        // 左腳
        agent.leftLeg.rotation.x = Math.sin(agent.animPhase * 1.4) * 0.25;
        // 右腳
        agent.rightLeg.rotation.x = -Math.sin(agent.animPhase * 1.4) * 0.25;
      }
    } else if (agent.type === 'tank' && agent.turretGroup) {
      // 砲塔掃描
      agent.turretGroup.rotation.y = Math.sin(agent.animPhase * 0.5) * 0.35;
    }

    // 撿金幣加分
    coins.forEach((coin) => {
      // 已撿跳過
      if (coin.collected) return;
      // 距離判定
      if (Math.hypot(agent.mesh.position.x - coin.mesh.position.x, agent.mesh.position.z - coin.mesh.position.z) < 1.2) {
        // 標記已撿
        coin.collected = true;
        // 隱藏
        coin.mesh.visible = false;
        // 加 10 分
        score += 10;
        // 更新 HUD
        updateHud();
      }
    });

    // 集章點判定
    stampPoints.forEach((sp) => {
      // 已集章跳過
      if (stampedPlatforms.has(sp.name)) return;
      // 距離判定
      if (Math.hypot(agent.mesh.position.x - sp.stampGroup.position.x, agent.mesh.position.z - sp.stampGroup.position.z) < 1.4) {
        // 加入已集章
        stampedPlatforms.add(sp.name);
        // 轉綠
        sp.marker.material.color.setHex(0x22c55e);
        // 更新 HUD
        updateHud();
      }
    });
  });
}

// 更新金幣
function updateCoins() {
  // 遍歷金幣
  coins.forEach((coin) => {
    // 已撿跳過
    if (coin.collected) return;
    // 相位
    coin.phase += 0.05;
    // 自轉
    coin.mesh.rotation.y += 0.05;
    // 浮動
    coin.mesh.position.y = coin.baseY + Math.sin(coin.phase) * 0.18;
  });
}

// 切換白天 / 晚上模式（按 N 鍵）
function toggleNightMode() {
  // 切換狀態
  isNightMode = !isNightMode;
  // 天空色
  const skyHex = isNightMode ? C.skyNight : C.skyDay;
  // 背景
  if (scene && scene.background) scene.background.setHex(skyHex);
  // 霧氣
  if (scene && scene.fog) {
    // 顏色
    scene.fog.color.setHex(skyHex);
    // 濃度
    scene.fog.density = isNightMode ? 0.012 : 0.008;
  }
  // 燈光強度
  if (ambientLight) ambientLight.intensity = isNightMode ? 0.28 : 0.75;
  // 太陽光強度
  if (dirLight) dirLight.intensity = isNightMode ? 0.2 : 0.9;
  // lampHeads（含路燈與摩天輪夜間燈飾）發光
  lampHeads.forEach((lh) => {
    // 發光強度
    lh.bulbMat.emissiveIntensity = isNightMode ? 2.8 : 0.25;
  });
  // 更新 HUD
  updateHud();
}

// p5.js 初始化
function setup() {
  try {
    // 隱藏 p5 預設 2D 畫布
    noCanvas();

    // 確認 THREE 已載入
    if (typeof THREE === 'undefined') {
      // 顯示錯誤
      showError('THREE 未載入，請檢查 index.html 的 three.min.js 路徑或網路連線');
      // 結束
      return;
    }

    // 初始化時間戳
    lastFrameTime = performance.now();

    // 建立場景
    scene = new THREE.Scene();
    // 背景色
    scene.background = new THREE.Color(C.skyDay);
    // 霧氣
    scene.fog = new THREE.FogExp2(C.skyDay, 0.008);

    // 視窗寬高
    const w = window.innerWidth || 800;
    // 高度
    const h = window.innerHeight || 600;

    // 透視攝影機
    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 500);
    // 初始斜俯視
    updateCameraFromAngles();

    // 渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    // 尺寸
    renderer.setSize(w, h);
    // 像素比
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // 開啟陰影
    renderer.shadowMap.enabled = true;
    // 柔和陰影
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // 固定鋪滿全螢幕
    renderer.domElement.style.position = 'fixed';
    // 頂部
    renderer.domElement.style.top = '0';
    // 左側
    renderer.domElement.style.left = '0';
    // 寬度
    renderer.domElement.style.width = '100vw';
    // 高度
    renderer.domElement.style.height = '100vh';
    // 層級
    renderer.domElement.style.zIndex = '1';
    // 加入頁面
    document.body.appendChild(renderer.domElement);

    // 環境光
    ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    // 加入場景
    scene.add(ambientLight);

    // 平行太陽光
    dirLight = new THREE.DirectionalLight(0xfffbeb, 0.9);
    // 位置
    dirLight.position.set(-25, 45, 25);
    // 陰影
    dirLight.castShadow = true;
    // 貼圖寬度
    dirLight.shadow.mapSize.width = 2048;
    // 貼圖高度
    dirLight.shadow.mapSize.height = 2048;
    // 陰影範圍
    const sr = 65;
    // 左界
    dirLight.shadow.camera.left = -sr;
    // 右界
    dirLight.shadow.camera.right = sr;
    // 上界
    dirLight.shadow.camera.top = sr;
    // 下界
    dirLight.shadow.camera.bottom = -sr;
    // 近平面
    dirLight.shadow.camera.near = 1;
    // 遠平面
    dirLight.shadow.camera.far = 160;
    // 偏移
    dirLight.shadow.bias = -0.0005;
    // 加入場景
    scene.add(dirLight);

    // 淡藍色水面
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({ color: C.water, roughness: 0.25, metalness: 0.1 })
    );
    // 水平躺平
    water.rotation.x = -Math.PI / 2;
    // 高度 0
    water.position.y = 0;
    // 接收陰影
    water.receiveShadow = true;
    // 加入場景
    scene.add(water);

    // 黃黑斜條紋貼圖
    const stripeTex = createHazardStripeTexture();

    // 加入平台（系館、圖書館、操場、水岸區、交通區、06 市場、觀景島、天安門島、摩天輪島）
    addPlatform('系館', -18, 4, 26, 26, stripeTex);
    // 圖書館
    addPlatform('圖書館', 13, 16, 24, 24, stripeTex);
    // 操場
    addPlatform('操場', 14, -16, 24, 24, stripeTex);
    // 水岸區
    addPlatform('水岸區', -18, 30, 20, 18, stripeTex);
    // 交通區
    addPlatform('交通區', 29, 14, 18, 18, stripeTex);
    // 06 市場
    addPlatform('06 市場', 42, 8, 18, 18, stripeTex);
    // 觀景島
    addPlatform('觀景島', -15, -20, 16, 16, stripeTex);
    // 天安門廣場島
    addPlatform('天安門島', 14, -40, 26, 24, stripeTex);
    // 摩天輪島
    addPlatform('摩天輪島', FERRIS_ISLAND.x, FERRIS_ISLAND.z, FERRIS_ISLAND.w, FERRIS_ISLAND.d, stripeTex);

    // 建立摩天輪島上的摩天輪
    buildFerrisWheel(FERRIS_ISLAND.x, 1.2, FERRIS_ISLAND.z);

    // 建立每座島嶼的高空捷運站與高空軌道系統
    buildElevatedMetroSystem();

    // 橋樑連接各平台
    bridge(new THREE.Vector3(-5, 1.2, 10), new THREE.Vector3(1, 1.2, 12), 3.8);
    // 圖書館到操場
    bridge(new THREE.Vector3(13, 1.2, 4), new THREE.Vector3(14, 1.2, -4), 3.8);
    // 系館到水岸區
    bridge(new THREE.Vector3(-18, 1.2, 17), new THREE.Vector3(-18, 1.2, 21), 3.6);
    // 交通區連到「06 市場」
    bridge(new THREE.Vector3(38, 1.2, 12), new THREE.Vector3(33, 1.2, 10), 3.6);
    // 系館到觀景島
    bridge(new THREE.Vector3(-16, 1.2, -9), new THREE.Vector3(-15.5, 1.2, -12), 3.4);
    // 觀景島連到「摩天輪島」
    bridge(new THREE.Vector3(-23, 1.2, -20), new THREE.Vector3(-33, 1.2, -22), 3.6);
    // 操場連接到「天安門島」
    bridge(new THREE.Vector3(14, 1.2, -28), new THREE.Vector3(14, 1.2, -28.2), 3.8);

    // 在「天安門島」建立低多邊形天安門城樓
    createTiananmen(14, 1.2, -46.5, 0);

    // 在「天安門島」建立可移動的抗議學生（有手有腳、限制在島內、不能搭捷運）
    createIslandProtestor(8.5, 1.2, -35.5, 0xffffff, 0xef4444);
    // 抗議學生 2
    createIslandProtestor(10.8, 1.2, -34.8, 0xe0f2fe, 0xf97316);
    // 抗議學生 3
    createIslandProtestor(13.0, 1.2, -35.2, 0xffffff, 0xef4444);
    // 抗議學生 4
    createIslandProtestor(15.2, 1.2, -34.6, 0xfef9c3, 0xef4444);
    // 抗議學生 5
    createIslandProtestor(17.5, 1.2, -35.6, 0xffffff, 0xf97316);

    // 在「天安門島」建立可移動的武裝軍人（有手有腳、限制在島內、不會被坦克撞倒、不能搭捷運）
    createIslandSoldier(5.2, 1.2, -39.5, 0.4);
    // 武裝軍人 2
    createIslandSoldier(7.5, 1.2, -39.5, 0.2);
    // 武裝軍人 3
    createIslandSoldier(20.5, 1.2, -39.5, -0.3);
    // 武裝軍人 4
    createIslandSoldier(22.8, 1.2, -39.5, -0.5);
    // 武裝軍人 5
    createIslandSoldier(9.5, 1.2, -42.0, 0);
    // 武裝軍人 6
    createIslandSoldier(18.5, 1.2, -42.0, 0);

    // 校園地標
    buildCampusLandmarks();

    // 低多邊形樹（綠、紫、C.orange）
    createLowPolyTree(-26, 1.2, 0, 'green', 1.2);
    // 紫樹
    createLowPolyTree(-25, 1.2, 10, 'purple', 1.1);
    // 橘樹
    createLowPolyTree(-11, 1.2, -2, 'orange', 1.05);
    // 綠樹
    createLowPolyTree(18, 1.2, 22, 'green', 1.15);
    // 紫樹
    createLowPolyTree(5, 1.2, 22, 'purple', 0.95);
    // 橘樹
    createLowPolyTree(7, 1.2, -22, 'orange', 1.05);
    // 紫樹
    createLowPolyTree(21, 1.2, -10, 'purple', 0.95);
    // 橘樹
    createLowPolyTree(-18, 1.2, -23, 'orange', 1.1);

    // 長椅
    createBench(-13, 1.2, 5, 0);
    // 長椅 2
    createBench(8, 1.2, 12, -Math.PI / 2);
    // 長椅 3
    createBench(8, 1.2, -12, Math.PI / 2);

    // 路燈（存入 lampHeads）
    createStreetLamp(-8, 1.2, 6);
    // 路燈 2
    createStreetLamp(4, 1.2, 14);
    // 路燈 3
    createStreetLamp(9, 1.2, 6);
    // 路燈 4
    createStreetLamp(15, 1.2, -8);
    // 路燈 5
    createStreetLamp(-13, 1.2, 26);
    // 路燈 6
    createStreetLamp(38, 1.2, 4);
    // 路燈 7（天安門島）
    createStreetLamp(5.2, 1.2, -31.5);
    // 路燈 8（天安門島）
    createStreetLamp(22.8, 1.2, -31.5);
    // 路燈 9（摩天輪島）
    createStreetLamp(FERRIS_ISLAND.x - 6.5, 1.2, FERRIS_ISLAND.z + 5.5);

    // 垃圾桶 trashCan()
    trashCan(-11, 1.2, 10, 1.05);
    // 垃圾桶 2
    trashCan(7, 1.2, 18, 1.05);
    // 垃圾桶 3
    trashCan(46, 1.2, 4, 1.1);

    // 新角色 makeChibi()：戴紅色安全帽、穿白衣服，放在水岸區
    makeChibi(-18, 1.2, 30, { shirtColor: 0xffffff, redHelmet: true });

    // 新增玩家可控制角色（放在系館廣場，靠近敞篷跑車方便按 Y 鍵乘坐）
    createPlayerCharacter(-16, 1.2, 7);

    // 其他島嶼角色 1：牽著狗的人（有手有腳 + 小狗，走系館 <-> 橋 <-> 圖書館）
    createDogWalker(
      [
        new THREE.Vector3(-16, 1.2, 9),
        new THREE.Vector3(-5, 1.2, 10),
        new THREE.Vector3(1, 1.2, 12),
        new THREE.Vector3(12, 1.2, 15)
      ],
      0.026
    );

    // 其他島嶼角色 2：騎重機的人（有手有腳，走圖書館 <-> 交通區 <-> 06 市場）
    createMovingAgent(
      'moto',
      [
        new THREE.Vector3(13, 1.2, 15),
        new THREE.Vector3(29, 1.2, 14),
        new THREE.Vector3(35, 1.2, 11),
        new THREE.Vector3(42, 1.2, 8)
      ],
      0.06,
      0x1e293b,
      false,
      false
    );

    // walkers 陣列新增一位路人在操場繞一圈（有手有腳）
    createMovingAgent(
      'walker',
      [
        new THREE.Vector3(8, 1.2, -10),
        new THREE.Vector3(20, 1.2, -10),
        new THREE.Vector3(20, 1.2, -22),
        new THREE.Vector3(8, 1.2, -22)
      ],
      0.028,
      0x38bdf8,
      true,
      false
    );

    // 其他路人與騎腳踏車的人（皆有手有腳，路線都在放大後的陸地與橋上）
    createMovingAgent(
      'walker',
      [
        new THREE.Vector3(-23, 1.2, 11),
        new THREE.Vector3(-12, 1.2, 2)
      ],
      0.022,
      0xdb2777,
      false,
      false
    );
    // 路人 2
    createMovingAgent(
      'walker',
      [
        new THREE.Vector3(-15, 1.2, 4),
        new THREE.Vector3(-15, 1.2, 12)
      ],
      0.022,
      0xf59e0b,
      false,
      false
    );
    // 騎腳踏車的人
    createMovingAgent(
      'cyclist',
      [
        new THREE.Vector3(-21, 1.2, 8),
        new THREE.Vector3(-5, 1.2, 10),
        new THREE.Vector3(1, 1.2, 12),
        new THREE.Vector3(13, 1.2, 16)
      ],
      0.05,
      0x2563eb,
      false,
      false
    );

    // 敞篷跑車 1（玩家靠近按 Y 鍵可乘坐）
    createMovingAgent(
      'convertible',
      [
        new THREE.Vector3(-18, 1.2, 8.5),
        new THREE.Vector3(-5, 1.2, 10),
        new THREE.Vector3(1, 1.2, 12),
        new THREE.Vector3(10, 1.2, 14)
      ],
      0.048,
      0xef4444,
      false,
      false
    );
    // 敞篷跑車 2
    createMovingAgent(
      'convertible',
      [
        new THREE.Vector3(14, 1.2, -16),
        new THREE.Vector3(13, 1.2, -4),
        new THREE.Vector3(13, 1.2, 4),
        new THREE.Vector3(12, 1.2, 12)
      ],
      0.045,
      0x0ea5e9,
      false,
      false
    );
    // 天安門島上的巡邏坦克（保留在天安門島內巡邏）
    createMovingAgent(
      'tank',
      [
        new THREE.Vector3(5.0, 1.2, -37.0),
        new THREE.Vector3(23.0, 1.2, -37.0)
      ],
      0.024,
      0x365314,
      false,
      true
    );

    // 金幣收集物
    createCoin(-16, 1.2, 9);
    // 金幣 2
    createCoin(-12, 1.2, 3);
    // 金幣 3
    createCoin(10, 1.2, 14);
    // 金幣 4
    createCoin(14, 1.2, -14);
    // 金幣 5
    createCoin(-18, 1.2, 27);
    // 金幣 6
    createCoin(42, 1.2, 10);
    // 金幣 7（天安門島）
    createCoin(14, 1.2, -33);
    // 金幣 8（摩天輪島）
    createCoin(FERRIS_ISLAND.x + 4, 1.2, FERRIS_ISLAND.z + 4);

    // 飛機
    createAirplane();

    // HUD
    createHud();

    // 滑鼠事件：左鍵旋轉、右鍵平移；第一人稱時支援 Pointer Lock 隱藏游標與滑動轉向
    const dom = renderer.domElement;
    // 禁用右鍵選單
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    // 按下
    dom.addEventListener('mousedown', (e) => {
      // 第一人稱模式下點擊畫布確保游標鎖定並隱藏
      if (isFirstPerson) {
        // 請求鎖定
        requestFpPointerLock();
        // 結束
        return;
      }
      // X
      lastMouseX = e.clientX;
      // Y
      lastMouseY = e.clientY;
      // 左鍵
      if (e.button === 0) isDraggingRotate = true;
      // 右鍵
      if (e.button === 2) isDraggingPan = true;
    });

    // 監聽 Pointer Lock 狀態變更（搭捷運或搭摩天輪期間不因鎖定狀態中斷第一人稱）
    document.addEventListener('pointerlockchange', () => {
      // 玩家是否在搭捷運或摩天輪
      const ridingSpecial = metroPassengers.some((mp) => mp.kind === 'player') || isRidingFerris;
      // 若已退出鎖定、不在特殊搭乘中且仍在第一人稱模式，切回斜俯視並顯示游標
      if (document.pointerLockElement !== dom && isFirstPerson && !ridingSpecial) {
        // 切回斜俯視
        isFirstPerson = false;
        // 更新攝影機
        updateCameraFromAngles();
        // 更新 HUD
        updateHud();
      }
    });

    // 移動（第一人稱 Pointer Lock 下用 movementX / movementY 控制轉向與俯仰）
    window.addEventListener('mousemove', (e) => {
      if (isFirstPerson) {
        // 指標鎖定模式下直接用滑鼠位移控制轉向
        if (document.pointerLockElement === dom) {
          // 靈敏度
          const sens = 0.0024;
          // 水平轉向
          fpYaw -= (e.movementX || 0) * sens;
          // 上下俯仰（限制在 -75° ~ +75° 之間）
          fpPitch = clamp(fpPitch - (e.movementY || 0) * sens, -Math.PI * 0.42, Math.PI * 0.42);
          // 非特殊搭乘時更新攝影機
          if (!metroPassengers.some((mp) => mp.kind === 'player') && !isRidingFerris) {
            updateCameraFromAngles();
          }
        } else if (isDraggingRotate) {
          // 備援：若瀏覽器未成功鎖定指標，左鍵拖曳仍可轉向
          const dx = e.clientX - lastMouseX;
          // dy
          const dy = e.clientY - lastMouseY;
          // 更新 X
          lastMouseX = e.clientX;
          // 更新 Y
          lastMouseY = e.clientY;
          // 水平轉向
          fpYaw -= dx * 0.006;
          // 上下俯仰
          fpPitch = clamp(fpPitch - dy * 0.006, -Math.PI * 0.42, Math.PI * 0.42);
          // 更新攝影機
          if (!metroPassengers.some((mp) => mp.kind === 'player') && !isRidingFerris) {
            updateCameraFromAngles();
          }
        }
        // 結束
        return;
      }

      // dx
      const dx = e.clientX - lastMouseX;
      // dy
      const dy = e.clientY - lastMouseY;
      // 更新 X
      lastMouseX = e.clientX;
      // 更新 Y
      lastMouseY = e.clientY;

      if (isDraggingRotate) {
        // 水平旋轉
        camYaw -= dx * 0.008;
        // 俯仰角限制
        camPitch = Math.max(0.15, Math.min(Math.PI / 2 - 0.05, camPitch + dy * 0.008));
        // 更新攝影機
        updateCameraFromAngles();
      } else if (isDraggingPan) {
        // 右向量
        const right = new THREE.Vector3();
        // 方向
        camera.getWorldDirection(right);
        // 叉積
        right.cross(camera.up).normalize();
        // 比例
        const panScale = viewSize * 0.0018;
        // 平移
        lookAtTarget.addScaledVector(right, -dx * panScale);
        // Z 平移
        lookAtTarget.z += dy * panScale;
        // 更新攝影機
        updateCameraFromAngles();
      }
    });

    // 放開
    window.addEventListener('mouseup', () => {
      // 結束旋轉
      isDraggingRotate = false;
      // 結束平移
      isDraggingPan = false;
    });

    // 滾輪縮放
    window.addEventListener(
      'wheel',
      (e) => {
        // 第一人稱時不縮放 viewSize
        if (isFirstPerson) return;
        // 阻止預設捲動
        e.preventDefault();
        // 調整 viewSize
        viewSize += e.deltaY * 0.03;
        // 限制範圍
        viewSize = Math.max(16, Math.min(140, viewSize));
        // 更新攝影機
        updateCameraFromAngles();
      },
      { passive: false }
    );

    // 鍵盤按下事件：WASD / 方向鍵移動、I 鍵切換第一人稱、Y 鍵乘坐/下車跑車、F 鍵搭摩天輪、M 鍵搭捷運、N 鍵切換日夜
    window.addEventListener('keydown', (e) => {
      // 若選站視窗開啟，支援數字鍵 1~9 直接選站與 ESC 取消
      if (stationPickerEl) {
        // ESC 關閉選站面板
        if (e.key === 'Escape') {
          // 阻止瀏覽器預設 ESC 行為
          e.preventDefault();
          // 關閉選站面板
          closeStationPicker();
          // 重新鎖定滑鼠游標（若在第一人稱）
          if (isFirstPerson) requestFpPointerLock();
          // 結束
          return;
        }
        // 數字鍵 1~9 快捷選站
        const num = parseInt(e.key, 10);
        // 檢查範圍
        if (!isNaN(num) && num >= 1 && num <= metroStations.length && pendingFromStation) {
          // 阻止預設
          e.preventDefault();
          // 目標站
          const targetSt = metroStations[num - 1];
          // 搭乘
          boardMetroToStation(pendingFromStation, targetSt);
          // 結束
          return;
        }
      }

      // 避免方向鍵與空白鍵觸發頁面捲動造成卡頓
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key) ||
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
      ) {
        // 阻止預設捲動
        e.preventDefault();
      }

      // 記錄 key 與 code
      if (e.key) pressedKeys.add(e.key);
      // 記錄 code
      if (e.code) pressedKeys.add(e.code);

      // 判斷 I 鍵切換第一人稱視角（避免長按重複觸發）
      if (!e.repeat && (e.key === 'i' || e.key === 'I' || e.code === 'KeyI')) {
        // 切換第一人稱
        toggleFirstPersonView();
      }

      // 判斷 F 鍵搭乘／離開摩天輪
      if (!e.repeat && (e.key === 'f' || e.key === 'F' || e.code === 'KeyF')) {
        // 切換摩天輪搭乘
        toggleFerrisWheelRide();
      }

      // 判斷 M 鍵搭乘高空捷運（5 元可選站）
      if (!e.repeat && (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')) {
        // 觸發捷運互動
        triggerMetroInteraction();
      }

      // 判斷 N 鍵切換晚上模式
      if (!e.repeat && (e.key === 'n' || e.key === 'N' || e.code === 'KeyN')) {
        // 切換
        toggleNightMode();
      }

      // 判斷 Y 鍵乘坐／離開敞篷跑車
      if (!e.repeat && (e.key === 'y' || e.key === 'Y' || e.code === 'KeyY')) {
        // 乘坐或下車
        togglePlayerDriveCar();
      }
    });

    // 鍵盤放開事件
    window.addEventListener('keyup', (e) => {
      // 移除 key
      if (e.key) pressedKeys.delete(e.key);
      // 移除 code
      if (e.code) pressedKeys.delete(e.code);
    });

    // 視窗失去焦點時清空按鍵狀態，避免按鍵殘留卡住
    window.addEventListener('blur', () => {
      // 清空已按下的鍵
      pressedKeys.clear();
    });

    // 視窗縮放
    window.addEventListener('resize', () => {
      // 若尚未建立則略過
      if (!camera || !renderer) return;
      // 新寬度
      const nw = window.innerWidth || 800;
      // 新高度
      const nh = window.innerHeight || 600;
      // 更新長寬比
      camera.aspect = nw / nh;
      // 更新投影矩陣
      camera.updateProjectionMatrix();
      // 更新渲染器尺寸
      renderer.setSize(nw, nh);
    });
  } catch (err) {
    // 顯示 setup 錯誤
    showError(err && err.message ? err.message : String(err));
  }
}

// p5.js 主繪圖迴圈
function draw() {
  try {
    // 若尚未初始化則略過
    if (!renderer || !scene || !camera) return;

    // 時間差
    const now = performance.now();
    // 秒數差
    const dtSeconds = Math.min((now - lastFrameTime) / 1000, 0.1);
    // 更新時間戳
    lastFrameTime = now;

    // 更新玩家角色步行或駕駛敞篷跑車
    updatePlayerMovement(dtSeconds);
    // 更新移動物件、禁止走水上、天安門島內嚴格禁出島與禁搭捷運、軍人免疫碰撞與坦克壓倒 30 秒
    updateMovingAgents(dtSeconds);
    // 更新高空捷運列車與玩家／NPC 乘車狀態
    updateMetroSystem(dtSeconds);
    // 更新摩天輪轉動與玩家乘車視角
    updateFerrisWheel(dtSeconds);
    // 更新摩天輪島煙火表演
    updateFireworks(dtSeconds);
    // 更新金幣
    updateCoins();
    // 更新飛機
    updateAirplane();

    // 渲染 3D 畫面
    renderer.render(scene, camera);
  } catch (err) {
    // 顯示 draw 錯誤
    showError(err && err.message ? err.message : String(err));
  }
}