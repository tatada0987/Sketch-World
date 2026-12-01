import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import { moveWithCollision } from './collision.js';

// 이동 속도
const MOVE_SPEED = 5;

// 플레이어 이동 가능 상태
let movementEnabled = true;

// 키보드 입력 상태
const keys = new Set();

// 이동 방향
const direction = new THREE.Vector3();

// 이동 활성화 및 비활성화
export function setMovementEnabled(enabled) {

    movementEnabled = enabled;

    // 이전에 눌린 키 초기화
    keys.clear();
}

// 키보드 입력 처리
window.addEventListener('keydown', (event) => {

    if (!movementEnabled) {
        return;
    }

    keys.add(event.code);
});

window.addEventListener('keyup', (event) => {

    keys.delete(event.code);
});

window.addEventListener('blur', () => {

    keys.clear();
});

// 플레이어 생성
export function createPlayer(scene) {

    const geometry = new THREE.BoxGeometry(
        1, 1, 1
    );

    const material = new THREE.MeshStandardMaterial({
        color: 0xffcc00
    });

    const player = new THREE.Mesh(
        geometry, material
    );

    player.position.set(-7, 0.5, 0);

    scene.add(player);

    return player;
}

// 플레이어 이동
export function updatePlayer(
    player,
    deltaTime,
    colliders,
    bounds
) {

    // 그림판이 열려 있다면 이동하지 않음
    if (!movementEnabled) {
        return;
    }

    direction.set(0, 0, 0);

    if (keys.has('KeyW')) {
        direction.z -= 1;
    }

    if (keys.has('KeyS')) {
        direction.z += 1;
    }

    if (keys.has('KeyA')) {
        direction.x -= 1;
    }

    if (keys.has('KeyD')) {
        direction.x += 1;
    }

    if (direction.lengthSq() === 0) {
        return;
    }

    direction.normalize();

    const deltaX =
        direction.x * MOVE_SPEED * deltaTime;

    const deltaZ =
        direction.z * MOVE_SPEED * deltaTime;

    moveWithCollision(
        player,
        deltaX,
        deltaZ,
        colliders,
        bounds
    );
}