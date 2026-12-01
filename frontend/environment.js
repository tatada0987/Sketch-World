import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// 로우폴리 오브젝트 생성
function mesh(root, geometry, color, x, y, z) {

    const material = new THREE.MeshStandardMaterial({
        color,
        flatShading: true,
        roughness: 0.85
    });

    const object = new THREE.Mesh(geometry, material);

    object.position.set(x, y, z);

    object.castShadow = true;
    object.receiveShadow = true;

    root.add(object);

    return object;
}


// 일정한 랜덤 배치
function createRandom(seed) {

    return function () {

        seed = (
            seed * 1664525 + 1013904223
        ) >>> 0;

        return seed / 4294967296;
    };
}


// 1. 나무 생성
function createTree(root, x, z, scale) {

    const tree = new THREE.Group();

    // 나무 기둥
    mesh(
        tree,
        new THREE.CylinderGeometry(
            0.13, 0.22, 1.5, 6
        ),
        0x795548,
        0, 0.75, 0
    );

    // 나뭇잎
    for (let i = 0; i < 3; i++) {

        mesh(
            tree,
            new THREE.ConeGeometry(
                1.05 - i * 0.22,
                1.35,
                7
            ),
            i % 2 === 0
                ? 0x286849
                : 0x43865a,
            0,
            1.5 + i * 0.65,
            0
        );
    }

    tree.position.set(x, 0, z);

    tree.scale.setScalar(scale);

    root.add(tree);
}


// 2. 바위 생성
function createRock(root, x, z, size, color) {

    const rock = mesh(

        root,

        new THREE.DodecahedronGeometry(size, 0),

        color,

        x, size * 0.45, z
    );

    rock.scale.set(1.2, 0.75, 1);

    rock.rotation.y = x;
}


// 3. 빛나는 수정 생성
function createCrystal(root, x, z, size, color) {

    const crystal = mesh(

        root,

        new THREE.CylinderGeometry(
            0, 0.35 * size, 1.5 * size, 5
        ),

        color,

        x, 0.75 * size, z
    );

    crystal.rotation.z = 0.15;

    crystal.material.emissive.set(color);

    crystal.material.emissiveIntensity = 0.65;
}


// 4. 유적 기둥 생성
function createPillar(root, x, z) {

    mesh(
        root,
        new THREE.BoxGeometry(1, 0.35, 1),
        0x777b80,
        x, 0.175, z
    );

    mesh(
        root,
        new THREE.CylinderGeometry(
            0.32, 0.42, 2.5, 6
        ),
        0xa3a59d,
        x, 1.6, z
    );

    mesh(
        root,
        new THREE.BoxGeometry(0.9, 0.3, 0.9),
        0x858980,
        x, 3, z
    );
}


// 5. Stage 1 - 숲
function decorateForest(root, random) {

    for (const side of [-1, 1]) {

        for (let i = 0; i < 7; i++) {

            const x = -9 + i * 3;

            // 강 영역에는 나무를 만들지 않음
            if (Math.abs(x) < 2.5) {
                continue;
            }

            createTree(

                root,

                x,

                side * 10.8,

                0.8 + random() * 0.5
            );

            createRock(

                root,

                x + 0.8,

                side * 10.4,

                0.3 + random() * 0.25,

                0x929b91
            );
        }
    }

    // 맵 가장자리 바위
    for (let i = 0; i < 6; i++) {

        createRock(

            root,

            -10.5,

            -8 + i * 3,

            0.35 + random() * 0.3,

            0x818980
        );
    }
}


// 6. Stage 2 - 동굴
function decorateCave(root, random) {

    for (const side of [-1, 1]) {

        for (let i = 0; i < 8; i++) {

            const x = -8.5 + i * 2.4;

            createCrystal(

                root,

                x,

                side * 9.5,

                0.7 + random() * 0.8,

                i % 2 === 0
                    ? 0x48bce8
                    : 0x9966ee
            );

            // 불규칙한 동굴 바위
            createRock(

                root,

                x,

                side * 10.2,

                0.8 + random() * 0.5,

                0x353744
            );

            // 종유석 장식
            const stalactite = mesh(

                root,

                new THREE.ConeGeometry(
                    0.45,
                    1.5 + random(),
                    5
                ),

                0x555866,

                x, 3.7, side * 9.3
            );

            stalactite.rotation.z = Math.PI;
        }
    }
}


// 7. Stage 3 - 유적
function decorateRuins(root, random) {

    for (const side of [-1, 1]) {

        for (const x of [-8, -4, 4, 8]) {

            createPillar(
                root,
                x,
                side * 10.5
            );

            createRock(
                root,
                x + 1,
                side * 10.2,
                0.4 + random() * 0.3,
                0x777c75
            );
        }
    }

    // 바닥 석재 타일
    for (let x = -8; x <= 8; x += 2) {

        mesh(

            root,

            new THREE.BoxGeometry(
                1.7, 0.025, 1.7
            ),

            0x858b83,

            x, 0.0125, 0
        );
    }
}


// 8. 스테이지 환경 생성
export function decorateEnvironment(map) {

    const random = createRandom(map.stage.id * 100);

    const environment = new THREE.Group();

    environment.name = 'Environment';

    switch (map.stage.type) {

        case 'river':
            decorateForest(environment, random);
            break;

        case 'cave':
            decorateCave(environment, random);
            break;

        case 'gate':
            decorateRuins(environment, random);
            break;
    }

    map.root.add(environment);

    // 기존 맵에도 그림자 적용
    map.root.traverse(object => {

        if (object.isMesh) {

            object.receiveShadow = true;

            object.castShadow = true;
        }
    });

    return environment;
}