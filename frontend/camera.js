import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 카메라와 플레이어 사이의 거리
const cameraOffset = new THREE.Vector3(
    0, 12, 15
);

// 카메라가 추적할 위치
const cameraTarget = new THREE.Vector3();

// 카메라 추적 속도
const FOLLOW_SPEED = 5;

// 카메라 생성
export function createCamera(player) {

    const camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );

    cameraTarget.copy(player.position);

    camera.position
        .copy(cameraTarget)
        .add(cameraOffset);

    camera.lookAt(cameraTarget);

    return camera;
}

// 카메라 이동
export function updateCamera(
    camera, player, deltaTime
) {

    const alpha = 1 - Math.exp(
        -FOLLOW_SPEED * deltaTime
    );

    // 플레이어 위치를 부드럽게 추적
    cameraTarget.lerp(
        player.position,
        alpha
    );

    // 카메라 위치 갱신
    camera.position
        .copy(cameraTarget)
        .add(cameraOffset);

    // 플레이어 주변을 바라보도록 설정
    camera.lookAt(cameraTarget);
}