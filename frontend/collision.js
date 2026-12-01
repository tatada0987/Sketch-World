import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 플레이어 크기: 1 x 1 x 1
const HALF_WIDTH = 0.5;
const HALF_DEPTH = 0.5;

// 특정 위치에서 충돌이 발생하는지 검사
export function checkCollision(x, z, colliders) {

    const playerMinX = x - HALF_WIDTH;
    const playerMaxX = x + HALF_WIDTH;

    const playerMinZ = z - HALF_DEPTH;
    const playerMaxZ = z + HALF_DEPTH;

    for (const box of colliders) {

        const overlapX =
            playerMinX < box.max.x &&
            playerMaxX > box.min.x;

        const overlapZ =
            playerMinZ < box.max.z &&
            playerMaxZ > box.min.z;

        // X축과 Z축이 모두 겹치면 충돌
        if (overlapX && overlapZ) {
            return true;
        }
    }

    return false;
}

// 충돌을 고려한 플레이어 이동
export function moveWithCollision(
    player, deltaX, deltaZ, colliders, bounds
) {

    // 1. X축 이동 예정 위치 계산
    const nextX = THREE.MathUtils.clamp(
        player.position.x + deltaX,
        bounds.minX + HALF_WIDTH,
        bounds.maxX - HALF_WIDTH
    );

    // X축 충돌 검사
    if (!checkCollision(
        nextX,
        player.position.z,
        colliders
    )) {

        player.position.x = nextX;
    }

    // 2. Z축 이동 예정 위치 계산
    const nextZ = THREE.MathUtils.clamp(
        player.position.z + deltaZ,
        bounds.minZ + HALF_DEPTH,
        bounds.maxZ - HALF_DEPTH
    );

    // Z축 충돌 검사
    if (!checkCollision(
        player.position.x,
        nextZ,
        colliders
    )) {

        player.position.z = nextZ;
    }
}