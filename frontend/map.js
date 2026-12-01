import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 직육면체 생성 함수
function createBox(scene, width, height, depth,
                   color, x, y, z) {

    const geometry = new THREE.BoxGeometry(
        width, height, depth
    );

    const material = new THREE.MeshStandardMaterial({
        color: color
    });

    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    scene.add(mesh);

    return mesh;
}

// 맵 생성
export function createMap(scene) {

    const colliders = [];

    // 1. 왼쪽 지형
    createBox(
        scene,
        8, 1, 20,
        0x79b85a,
        -6, -0.5, 0
    );

    // 2. 오른쪽 지형
    createBox(
        scene,
        8, 1, 20,
        0x79b85a,
        6, -0.5, 0
    );

    // 3. 강 생성
    createBox(
        scene,
        4, 0.3, 20,
        0x3498db,
        0, -0.35, 0
    );

    // 4. 강 충돌 영역 생성
    const riverTop = new THREE.Box3(
        new THREE.Vector3(-2, -1, -10),
        new THREE.Vector3(2, 2, -1.5)
    );

    const riverMiddle = new THREE.Box3(
        new THREE.Vector3(-2, -1, -1.5),
        new THREE.Vector3(2, 2, 1.5)
    );

    const riverBottom = new THREE.Box3(
        new THREE.Vector3(-2, -1, 1.5),
        new THREE.Vector3(2, 2, 10)
    );

    colliders.push(
        riverTop,
        riverMiddle,
        riverBottom
    );

    // 5. 왼쪽 장애물
    const obstacle1 = createBox(
        scene,
        4, 2, 1,
        0x888888,
        -6, 1, -5
    );

    // 6. 오른쪽 장애물
    const obstacle2 = createBox(
        scene,
        4, 2, 1,
        0x888888,
        6, 1, 4
    );

    // 장애물의 충돌 영역 등록
    colliders.push(
        new THREE.Box3().setFromObject(obstacle1)
    );

    colliders.push(
        new THREE.Box3().setFromObject(obstacle2)
    );

    // 7. 목표 지점 생성
    const goalGeometry = new THREE.CylinderGeometry(
        0.8, 0.8, 0.15, 32
    );

    const goalMaterial = new THREE.MeshStandardMaterial({
        color: 0x00ff88,
        emissive: 0x00ff88,
        emissiveIntensity: 0.4
    });

    const goal = new THREE.Mesh(
        goalGeometry,
        goalMaterial
    );

    goal.position.set(7, 0.075, 0);
    scene.add(goal);

    // 8. 강물 장식
    for (let z = -9; z < 10; z += 2) {

        createBox(
            scene,
            2.5, 0.02, 0.06,
            0x8bd3ff,
            0, -0.18, z
        );
    }

    // 9. 맵 데이터 반환
    return {
        colliders: colliders,
        riverMiddle: riverMiddle,
        goal: goal,

        bounds: {
            minX: -10,
            maxX: 10,
            minZ: -10,
            maxZ: 10
        }
    };
}