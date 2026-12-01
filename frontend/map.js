import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import {
    createBridge,
    createFlashlight,
    createKey
} from './objects.js';


// 1. 직육면체 생성
function createBox(
    root, width, height, depth,
    color, x, y, z
) {

    const geometry = new THREE.BoxGeometry(
        width, height, depth
    );

    const material = new THREE.MeshStandardMaterial({
        color: color
    });

    const mesh = new THREE.Mesh(
        geometry, material
    );

    mesh.position.set(x, y, z);

    root.add(mesh);

    return mesh;
}


// 2. 충돌 영역 등록
function addCollider(map, mesh) {

    const collider = new THREE.Box3()
        .setFromObject(mesh);

    map.colliders.push(collider);

    return collider;
}


// 3. 목표 지점 생성
function createGoal(root, stage) {

    const geometry = new THREE.CylinderGeometry(
        0.8, 0.8, 0.15, 32
    );

    const material = new THREE.MeshStandardMaterial({
        color: 0x00ff88,
        emissive: 0x00ff88,
        emissiveIntensity: 0.4
    });

    const goal = new THREE.Mesh(
        geometry, material
    );

    goal.position.set(
        stage.goal.x,
        0.075,
        stage.goal.z
    );

    root.add(goal);

    return goal;
}


// 4. Stage 1 - 강 맵
function createRiverMap(map) {

    const root = map.root;

    // 왼쪽 지형
    createBox(
        root, 8, 1, 20,
        0x79b85a,
        -6, -0.5, 0
    );

    // 오른쪽 지형
    createBox(
        root, 8, 1, 20,
        0x79b85a,
        6, -0.5, 0
    );

    // 강
    createBox(
        root, 4, 0.3, 20,
        0x3498db,
        0, -0.35, 0
    );

    // 강 위쪽 충돌 영역
    const riverTop = new THREE.Box3(
        new THREE.Vector3(-2, -1, -10),
        new THREE.Vector3(2, 2, -1.5)
    );

    // 강 중앙 충돌 영역
    const riverMiddle = new THREE.Box3(
        new THREE.Vector3(-2, -1, -1.5),
        new THREE.Vector3(2, 2, 1.5)
    );

    // 강 아래쪽 충돌 영역
    const riverBottom = new THREE.Box3(
        new THREE.Vector3(-2, -1, 1.5),
        new THREE.Vector3(2, 2, 10)
    );

    map.colliders.push(
        riverTop,
        riverMiddle,
        riverBottom
    );

    map.riverMiddle = riverMiddle;

    // 강물 장식
for (let z = -9; z < 10; z += 2) {

    const wave = createBox(

        root,

        2.5, 0.02, 0.06,

        0x8bd3ff,

        0, -0.18, z
    );

    map.waves.push(wave);
}
}


// 5. Stage 2 - 동굴 맵
function createCaveMap(map) {

    const root = map.root;

    // 동굴 바닥
    createBox(
        root, 20, 1, 20,
        0x454750,
        0, -0.5, 0
    );

    // 동굴 양쪽 벽
    for (const z of [-9.75, 9.75]) {

        const wall = createBox(
            root, 20, 2.5, 0.5,
            0x34363d,
            0, 1.25, z
        );

        addCollider(map, wall);
    }

    // 어둠으로 막혀 있는 통로
    const darkness = createBox(
        root, 0.8, 3, 20,
        0x101018,
        0, 1.5, 0
    );

    map.puzzleMesh = darkness;

    map.puzzleCollider = addCollider(
        map, darkness
    );
}


// 6. Stage 3 - 잠긴 문 맵
function createGateMap(map) {

    const root = map.root;

    // 바닥
    createBox(
        root, 20, 1, 20,
        0x999e96,
        0, -0.5, 0
    );

    // 문 위쪽 벽
    const wallTop = createBox(
        root, 1, 3, 8.5,
        0x656b70,
        0, 1.5, -5.75
    );

    // 문 아래쪽 벽
    const wallBottom = createBox(
        root, 1, 3, 8.5,
        0x656b70,
        0, 1.5, 5.75
    );

    addCollider(map, wallTop);
    addCollider(map, wallBottom);

    // 잠긴 문 생성
    const gate = createBox(
        root, 0.8, 3, 3,
        0x795548,
        0, 1.5, 0
    );

    // 문 손잡이
    const handle = createBox(
        gate, 0.15, 0.2, 0.2,
        0xffd700,
        -0.45, 0, 0.8
    );

    map.puzzleMesh = gate;

    map.puzzleCollider = addCollider(
        map, gate
    );
}


// 7. 전체 맵 생성
export function createMap(scene, stage) {

    // 스테이지 전체 오브젝트를 그룹으로 관리
    const root = new THREE.Group();

    root.name = `Stage_${stage.id}`;

    const map = {

        root: root,

        stage: stage,

        colliders: [],

        waves: [],

        riverMiddle: null,

        puzzleMesh: null,

        puzzleCollider: null,

        item: null,

        goal: null,

        bounds: {
            minX: -10,
            maxX: 10,
            minZ: -10,
            maxZ: 10
        }
    };

    // 스테이지 종류에 따른 맵 생성
    switch (stage.type) {

        case "river":
            createRiverMap(map);
            break;

        case "cave":
            createCaveMap(map);
            break;

        case "gate":
            createGateMap(map);
            break;

        default:
            throw new Error('지원하지 않는 맵입니다.');
    }
    // 외곽 장식용 지형
for (const z of [-11, 11]) {

    if (stage.type === 'river') {

        for (const x of [-6, 6]) {

            createBox(
                root, 8, 1, 2,
                0x79b85a,
                x, -0.5, z
            );
        }

    } else {

        createBox(
            root, 20, 1, 2,

            stage.type === 'cave'
                ? 0x454750
                : 0x999e96,

            0, -0.5, z
        );
    }
}

if (stage.type === 'river') {

    createBox(
        root, 2, 1, 20,
        0x79b85a,
        -11, -0.5, 0
    );
}
    // XML에 작성된 장애물 생성
    for (const obstacle of stage.obstacles) {

        const mesh = createBox(

            root,

            obstacle.width,
            2,
            obstacle.depth,

            0x888888,

            obstacle.x,
            1,
            obstacle.z
        );

        addCollider(map, mesh);
    }

    // XML에 지정된 목표 지점 생성
    map.goal = createGoal(
        root,
        stage
    );

    scene.add(root);

    return map;
}


// 8. 퍼즐 충돌 영역 제거
function removePuzzleCollider(
    map,
    hideMesh = true
) {

    const index = map.colliders.indexOf(
        map.puzzleCollider
    );

    if (index === -1) {
        return false;
    }

    map.colliders.splice(index, 1);

    if (map.puzzleMesh && hideMesh) {

        map.puzzleMesh.visible = false;
    }

    return true;
}


// 9. AI 인식 결과에 따른 퍼즐 해결
export function solvePuzzle(map) {

    switch (map.stage.type) {

        // 다리 생성
        case "river":

            return Boolean(
                createBridge(
                    map.root,
                    map
                )
            );

        // 손전등 생성
        case "cave":

            if (!removePuzzleCollider(map)) {
                return false;
            }

            map.item = createFlashlight(
                map.root
            );

            return true;

        // 열쇠 생성 및 문 열기
        // 열쇠 생성 및 문 열기
case "gate":

    if (!removePuzzleCollider(map, false)) {
        return false;
    }

    map.item = createKey(
        map.root
    );

    return true;

        default:
            return false;
    }
}


// 10. 이전 스테이지 맵 제거
export function destroyMap(scene, map) {

    if (!map) {
        return;
    }

    scene.remove(map.root);

    // 사용하지 않는 그래픽 리소스 해제
    map.root.traverse((object) => {

        if (object.geometry) {
            object.geometry.dispose();
        }

        if (object.material) {

            const materials = Array.isArray(
                object.material
            )
                ? object.material
                : [object.material];

            for (const material of materials) {
                material.dispose();
            }
        }
    });

    map.root.clear();

    map.colliders.length = 0;
}