import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 플레이어 이동 속도
const MOVE_SPEED = 5;

// 키보드 입력 상태
const keys = new Set();

// 이동 방향 벡터
const direction = new THREE.Vector3();

// 키보드를 눌렀을 때
window.addEventListener('keydown', (event) => {
    keys.add(event.code);
});

// 키보드에서 손을 뗐을 때
window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
});

// 브라우저 포커스를 잃었을 때
window.addEventListener('blur', () => {
    keys.clear();
});

// 플레이어 생성
export function createPlayer(scene) {

    const geometry = new THREE.BoxGeometry(1, 1, 1);

    const material = new THREE.MeshStandardMaterial({
        color: 0xffcc00
    });

    const player = new THREE.Mesh(geometry, material);

    player.position.set(0, 0.5, 0);

    scene.add(player);

    return player;
}

// 플레이어 이동
export function updatePlayer(player, deltaTime) {

    direction.set(0, 0, 0);

    // 앞쪽 이동
    if (keys.has('KeyW')) {
        direction.z -= 1;
    }

    // 뒤쪽 이동
    if (keys.has('KeyS')) {
        direction.z += 1;
    }

    // 왼쪽 이동
    if (keys.has('KeyA')) {
        direction.x -= 1;
    }

    // 오른쪽 이동
    if (keys.has('KeyD')) {
        direction.x += 1;
    }

    // 이동 방향 정규화
    if (direction.lengthSq() > 0) {

        direction.normalize();

        player.position.addScaledVector(
            direction,
            MOVE_SPEED * deltaTime
        );
    }

    // 맵 외부 이동 제한
    player.position.x = THREE.MathUtils.clamp(
        player.position.x, -9.5, 9.5
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z, -9.5, 9.5
    );
}