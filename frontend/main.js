import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import {
    createPlayer,
    updatePlayer
} from './player.js';

import {
    createCamera,
    updateCamera
} from './camera.js';

// 1. Scene 생성
const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87ceeb);

// 2. Renderer 생성
const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(
    window.innerWidth,
    window.innerHeight
);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

document
    .getElementById('game-container')
    .appendChild(renderer.domElement);

// 3. 전체 조명
const ambientLight = new THREE.AmbientLight(
    0xffffff, 0.6
);

scene.add(ambientLight);

// 4. 방향 조명
const directionalLight = new THREE.DirectionalLight(
    0xffffff, 2
);

directionalLight.position.set(5, 10, 5);

scene.add(directionalLight);

// 5. 바닥 생성
const groundGeometry = new THREE.BoxGeometry(
    20, 1, 20
);

const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x79b85a
});

const ground = new THREE.Mesh(
    groundGeometry,
    groundMaterial
);

ground.position.y = -0.5;

scene.add(ground);

// 6. 플레이어 생성
const player = createPlayer(scene);

// 7. 카메라 생성
const camera = createCamera(player);

// 8. 테스트 장애물 생성
const obstacleGeometry = new THREE.BoxGeometry(
    3, 2, 1
);

const obstacleMaterial = new THREE.MeshStandardMaterial({
    color: 0x888888
});

const obstacle = new THREE.Mesh(
    obstacleGeometry,
    obstacleMaterial
);

obstacle.position.set(4, 1, 0);

scene.add(obstacle);

// 9. 바닥 격자 생성
const grid = new THREE.GridHelper(
    20, 20, 0x446633, 0x669944
);

grid.position.y = 0.01;

scene.add(grid);

// 10. 시간 측정
const clock = new THREE.Clock();

// 11. 브라우저 크기 변경 처리
window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// 12. 게임 반복 실행
function animate() {

    requestAnimationFrame(animate);

    // 프레임 사이의 시간 계산
    const deltaTime = Math.min(
        clock.getDelta(), 0.05
    );

    // 플레이어 이동
    updatePlayer(player, deltaTime);

    // 카메라 이동
    updateCamera(camera, player, deltaTime);

    // 게임 화면 출력
    renderer.render(scene, camera);
}

animate();