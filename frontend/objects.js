import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 직육면체 생성 함수
function createBox(
    width, height, depth,
    color, x, y, z
) {

    const geometry = new THREE.BoxGeometry(
        width, height, depth
    );

    const material = new THREE.MeshStandardMaterial({
        color: color
    });

    const mesh = new THREE.Mesh(
        geometry,
        material
    );

    mesh.position.set(x, y, z);

    return mesh;
}

// 나무다리 생성
export function createBridge(scene, map) {

    // 이미 다리가 생성되었는지 확인
    const colliderIndex = map.colliders.indexOf(
        map.riverMiddle
    );

    if (colliderIndex === -1) {
        return null;
    }

    // 다리를 구성하는 물체들을 하나로 묶기
    const bridge = new THREE.Group();

    bridge.name = "Bridge";

    // 1. 다리 바닥
    const base = createBox(
        4.4, 0.15, 3.4,
        0x795548,
        0, -0.075, 0
    );

    bridge.add(base);

    // 2. 나무 판자 생성
    const plankCount = 11;

    for (let i = 0; i < plankCount; i++) {

        const x = -2 + i * 0.4;

        const color = i % 2 === 0
            ? 0xc69c6d
            : 0xb58b5b;

        const plank = createBox(
            0.38, 0.08, 3.4,
            color,
            x, 0, 0
        );

        bridge.add(plank);
    }

    // 3. 양쪽 난간 생성
    for (const z of [-1.62, 1.62]) {

        const rail = createBox(
            4.4, 0.12, 0.12,
            0x69472e,
            0, 0.65, z
        );

        bridge.add(rail);

        // 난간 기둥 생성
        for (const x of [-2, -1, 0, 1, 2]) {

            const post = createBox(
                0.12, 0.7, 0.12,
                0x795548,
                x, 0.35, z
            );

            bridge.add(post);
        }
    }

    // 4. 게임 월드에 다리 추가
    scene.add(bridge);

    // 5. 강 중앙의 충돌 영역만 제거
    map.colliders.splice(
        colliderIndex,
        1
    );

    console.log("다리 생성 완료");

    console.log(
        "남은 충돌 영역:",
        map.colliders.length
    );

    return bridge;
}
// 손전등 생성
export function createFlashlight(scene) {

    const flashlight = new THREE.Group();

    flashlight.name = "Flashlight";

    // 손전등 몸체
    const body = new THREE.Mesh(

        new THREE.CylinderGeometry(
            0.12, 0.12, 0.5, 16
        ),

        new THREE.MeshStandardMaterial({
            color: 0x555555
        })
    );

    body.rotation.z = Math.PI / 2;

    flashlight.add(body);

    // 손전등 머리
    const head = new THREE.Mesh(

        new THREE.CylinderGeometry(
            0.19, 0.12, 0.2, 16
        ),

        new THREE.MeshStandardMaterial({
            color: 0xffcc00
        })
    );

    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.3;

    flashlight.add(head);

    // 주변을 밝히는 조명
    const light = new THREE.PointLight(
        0xffedba,
        24,
        12,
        2
    );

    light.position.set(0.45, 0.3, 0);

    flashlight.add(light);

    scene.add(flashlight);

    return flashlight;
}
// 열쇠 생성
export function createKey(scene) {

    const key = new THREE.Group();

    key.name = "Key";

    // 열쇠 손잡이
    const ring = new THREE.Mesh(

        new THREE.TorusGeometry(
            0.22, 0.055, 8, 24
        ),

        new THREE.MeshStandardMaterial({
            color: 0xffd700,
            metalness: 0.6,
            roughness: 0.3
        })
    );

    key.add(ring);

    // 열쇠 몸체
    const shaft = createBox(
        0.55, 0.1, 0.1,
        0xffd700,
        0.48, 0, 0
    );

    key.add(shaft);

    // 열쇠 이빨
    const tooth1 = createBox(
        0.1, 0.2, 0.1,
        0xffd700,
        0.65, -0.12, 0
    );

    const tooth2 = createBox(
        0.1, 0.15, 0.1,
        0xffd700,
        0.48, -0.1, 0
    );

    key.add(tooth1);
    key.add(tooth2);

    scene.add(key);

    return key;
}