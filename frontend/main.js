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

import {
    createBridge
} from './objects.js';

import {
    GameState
} from './gameState.js';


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

const startTime = performance.now();


// 9. 게임 상태 생성
const gameState = new GameState();


// 10. UI 요소 가져오기
const questText =
    document.getElementById('quest-text');

const gameStatus =
    document.getElementById('game-status');

const clearScreen =
    document.getElementById('clear-screen');

const clearTime =
    document.getElementById('clear-time');

const clearAttempts =
    document.getElementById('clear-attempts');

const restartButton =
    document.getElementById('restart-game');

const openSketchButton =
    document.getElementById('open-sketch');


// 최근 제출한 이미지
let latestSketch = null;


// 11. AI 인식 결과 처리
function handlePrediction(result) {

    // AI 인식 기준을 통과하지 못한 경우
    if (!result.accepted) {

        gameStatus.textContent =
            '그림을 다시 그려보세요.';

        return "인식 기준에 미달했습니다.";
    }

    // 첫 번째 스테이지에서는
    // 다리만 사용할 수 있음
    if (result.label !== "bridge") {

        gameStatus.textContent =
            '강을 건널 수 있는 물체가 필요합니다.';

        return "현재 스테이지에서는 사용할 수 없는 물체입니다.";
    }

    // 이미 다리가 생성되었는지 확인
    if (gameState.hasBridge()) {

        return "이미 다리가 생성되어 있습니다.";
    }

    // 실제 3D 다리 생성
    const bridge = createBridge(
        scene,
        map
    );

    if (!bridge) {

        return "다리 생성에 실패했습니다.";
    }

    // 게임 상태 변경
    gameState.markBridgeCreated();

    // 게임 UI 변경
    questText.textContent =
        '목표: 다리를 건너 탈출구로 이동하세요.';

    gameStatus.textContent =
        '다리 생성 완료! 강을 건너세요.';

    gameStatus.style.color = '#6ee7a0';

    console.log("현재 게임 상태:", gameState.phase);

    return "다리가 생성되었습니다!";

}


// 12. 그림판 초기화
initDrawing({

    // 클리어 후 그림판 열기 방지
    canOpen: () => {

        return !gameState.isCleared();
    },

    // 그림판 열기
    onOpen: () => {

        setMovementEnabled(false);
    },

    // 그림판 닫기
    onClose: () => {

        setMovementEnabled(
            !gameState.isCleared()
        );
    },

    // 그림 제출
    onSubmit: async (imageData) => {

        latestSketch = imageData;

        // 제출 횟수 기록
        gameState.recordAttempt();

        // Flask AI 서버에 이미지 전송
        const result = await predictSketch(
            latestSketch
        );

        console.log("AI 인식 결과:", result);

        // 인식 결과를 게임에 적용
        const gameMessage =
            handlePrediction(result);

        // 그림판으로 결과 전달
        return {
            ...result,
            gameMessage: gameMessage
        };
    }
});


// 13. 스테이지 클리어 화면 출력
function showStageClear() {

    // 플레이어 이동 정지
    setMovementEnabled(false);

    // 그림판 버튼 비활성화
    openSketchButton.disabled = true;

    // 플레이 시간 계산
    const elapsedSeconds = Math.floor(

        (performance.now() - startTime) / 1000
    );

    // 플레이 기록 표시
    clearTime.textContent =
        `플레이 시간: ${elapsedSeconds}초`;

    clearAttempts.textContent =
        `그림 제출 횟수: ${gameState.attempts}회`;

    questText.textContent =
        '목표 달성!';

    gameStatus.textContent =
        '스테이지 클리어!';

    // 클리어 화면 표시
    clearScreen.hidden = false;

    console.log("STAGE CLEAR!");
}


// 14. 다시 시작 기능
restartButton.addEventListener('click', () => {

    window.location.reload();
});


// 15. 브라우저 크기 변경
window.addEventListener('resize', () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});


// 16. 게임 반복 실행
function animate() {

    requestAnimationFrame(animate);

    const deltaTime = Math.min(
        clock.getDelta(), 0.05
    );

    // 클리어하지 않았을 때만
    // 게임 진행
    if (!gameState.isCleared()) {

        // 플레이어 이동
        updatePlayer(
            player,
            deltaTime,
            map.colliders,
            map.bounds
        );

        // 목표 지점 도착 여부 확인
        if (
            gameState.checkGoal(
                player,
                map.goal
            )
        ) {

            showStageClear();
        }
    }

    // 카메라 추적
    updateCamera(
        camera,
        player,
        deltaTime
    );

    // 화면 출력
    renderer.render(scene, camera);
}

animate();