import * as THREE from
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import {
    createPlayer,
    updatePlayer,
    setMovementEnabled
} from './player.js';

import {
    createCamera,
    updateCamera
} from './camera.js';

import {
    createMap
} from './map.js';

import {
    initDrawing
} from './drawing.js';

import { 
    predictSketch 
} from './api.js';

// 1. Scene 생성
const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87ceeb);

// 2. Renderer 생성
const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
    window.innerWidth,
    window.innerHeight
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

// 5. 맵 생성
const map = createMap(scene);

// 6. 플레이어 생성
const player = createPlayer(scene);

// 7. 카메라 생성
const camera = createCamera(player);

// 8. 시간 측정
const clock = new THREE.Clock();

// 최근 제출한 이미지 데이터
let latestSketch = null;

// 9. 그림판 시스템 초기화
// 최근 제출한 이미지 데이터는
// 기존 latestSketch 변수를 사용

initDrawing({

    // 그림판을 열었을 때
    onOpen: () => {

        setMovementEnabled(false);

        console.log('그림판 열림');
    },

    // 그림판을 닫았을 때
    onClose: () => {

        setMovementEnabled(true);

        console.log('그림판 닫힘');
    },

    // 그림 제출 시 AI 모델 호출
    onSubmit: async (imageData) => {

        latestSketch = imageData;

        console.log('AI 이미지 인식 요청');

        // Flask 서버에서 인식 결과 받기
        const result = await predictSketch(
            imageData
        );

        console.log('AI 인식 결과:', result);

        console.log(
            '예측 물체:',
            result.label
        );

        console.log(
            '신뢰도:',
            result.confidence
        );

        // 다음 단계에서 물체 생성 기능 추가

        return result;
    }
});

// 10. 브라우저 크기 변경
window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// 11. 게임 반복 실행
function animate() {

    requestAnimationFrame(animate);

    const deltaTime = Math.min(
        clock.getDelta(), 0.05
    );

    // 플레이어 이동
    updatePlayer(
        player,
        deltaTime,
        map.colliders,
        map.bounds
    );

    // 카메라 추적
    updateCamera(
        camera,
        player,
        deltaTime
    );

    // 게임 화면 출력
    renderer.render(scene, camera);
}

animate();