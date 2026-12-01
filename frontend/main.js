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
    createMap,
    destroyMap,
    solvePuzzle
} from './map.js';

import {
    initDrawing
} from './drawing.js';

import {
    predictSketch
} from './api.js';

import {
    GameState
} from './gameState.js';

import {
    loadStages
} from './stageLoader.js';


// 1. Scene 생성
const scene = new THREE.Scene();

scene.background = new THREE.Color(
    0x87ceeb
);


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


// 3. 조명 생성
const ambientLight = new THREE.AmbientLight(
    0xffffff, 0.6
);

scene.add(ambientLight);

const directionalLight =
    new THREE.DirectionalLight(
        0xffffff, 2
    );

directionalLight.position.set(
    5, 10, 5
);

scene.add(directionalLight);


// 4. 플레이어 생성
const player = createPlayer(scene);

setMovementEnabled(false);


// 5. 게임 상태 변수
let stages = [];

let currentStageIndex = 0;

let currentStage = null;

let map = null;

let gameState = null;

let camera = null;

let startTime = 0;

const clock = new THREE.Clock();


// 6. UI 요소 가져오기
const stageTitle =
    document.getElementById('stage-title');

const questText =
    document.getElementById('quest-text');

const gameStatus =
    document.getElementById('game-status');

const clearScreen =
    document.getElementById('clear-screen');

const clearHeading =
    document.getElementById('clear-heading');

const clearStageName =
    document.getElementById('clear-stage-name');

const clearDescription =
    document.getElementById('clear-description');

const clearTime =
    document.getElementById('clear-time');

const clearAttempts =
    document.getElementById('clear-attempts');

const nextButton =
    document.getElementById('next-stage');

const restartButton =
    document.getElementById('restart-game');

const openSketchButton =
    document.getElementById('open-sketch');

const sketchDialog =
    document.getElementById('sketch-dialog');

openSketchButton.disabled = true;


// 7. 스테이지별 성공 메시지
const successMessages = {

    river: '다리가 생성되었습니다!',

    cave: '손전등이 생성되었습니다!',

    gate: '열쇠가 생성되어 문이 열렸습니다!'
};


// 8. 스테이지 조명 설정
function updateStageLighting() {

    // 동굴 스테이지
    if (currentStage.type === "cave") {

        scene.background.set(0x151923);

        if (gameState.isSolved()) {

            // 손전등 생성 후 밝기 증가
            ambientLight.intensity = 0.65;

            directionalLight.intensity = 1.5;

        } else {

            // 손전등 생성 전 어두운 상태
            ambientLight.intensity = 0.12;

            directionalLight.intensity = 0.2;
        }

    } else {

        // 일반 스테이지 조명
        scene.background.set(0x87ceeb);

        ambientLight.intensity = 0.6;

        directionalLight.intensity = 2;
    }
}


// 9. 스테이지 시작
function startStage(index) {

    if (index < 0 || index >= stages.length) {
        return;
    }

    // 이전 스테이지 제거
    if (map) {
        destroyMap(scene, map);
    }

    // 새로운 스테이지 선택
    currentStageIndex = index;

    currentStage = stages[index];

    // 새로운 맵 생성
    map = createMap(
        scene,
        currentStage
    );

    // 게임 상태 초기화
    gameState = new GameState(
        currentStage.id
    );

    // XML에 지정된 플레이어 시작 위치
    player.position.set(

        currentStage.start.x,

        0.5,

        currentStage.start.z
    );

    // 카메라 위치 초기화
    camera = createCamera(player);

    // 조명 설정
    updateStageLighting();

    // 플레이 시간 초기화
    startTime = performance.now();

    clock.getDelta();

    // 그림판 초기화
    drawing.reset();

    // UI 초기화
    stageTitle.textContent =
        `Stage ${currentStage.id} - ${currentStage.name}`;

    questText.textContent =
        `목표: ${currentStage.objective}`;

    gameStatus.textContent =
        currentStage.hint;

    gameStatus.style.color = '#ffd966';

    clearScreen.hidden = true;

    openSketchButton.disabled = false;

    // 플레이어 이동 허용
    setMovementEnabled(true);

    console.log(
        "스테이지 시작:",
        currentStage.name
    );
}


// 10. AI 인식 결과 처리
function handlePrediction(result) {

    // 이미 퍼즐을 해결한 경우
    if (gameState.isSolved()) {

        return "이미 퍼즐을 해결했습니다.";
    }

    // AI 인식 실패
    if (!result.accepted) {

        gameStatus.textContent =
            '그림을 다시 그려보세요.';

        return "인식 기준에 미달했습니다.";
    }

    // 현재 스테이지에서 필요한 물체 확인
    if (
        result.label !==
        currentStage.requiredObject
    ) {

        gameStatus.textContent =
            currentStage.hint;

        return "현재 스테이지에서는 사용할 수 없는 물체입니다.";
    }

    // 스테이지별 퍼즐 해결
    const success = solvePuzzle(map);

    if (!success) {

        return "물체 생성에 실패했습니다.";
    }

    // 게임 상태 변경
    gameState.markSolved();

    // 조명 상태 갱신
    updateStageLighting();

    // 생성된 아이템의 초기 위치
    if (map.item) {

        map.item.position.set(
            player.position.x + 0.65,
            0.8,
            player.position.z
        );
    }

    // 게임 메시지 변경
    questText.textContent =
        '목표: 탈출구로 이동하세요.';

    gameStatus.textContent =
        successMessages[currentStage.type] +
        ' 탈출구로 이동하세요.';

    gameStatus.style.color = '#6ee7a0';

    return successMessages[currentStage.type];
}


// 11. 그림판 시스템 연결
const drawing = initDrawing({

    canOpen: () => {

        return (
            gameState !== null &&
            !gameState.isCleared()
        );
    },

    onOpen: () => {

        setMovementEnabled(false);
    },

    onClose: () => {

        setMovementEnabled(

            gameState !== null &&
            !gameState.isCleared()
        );
    },

    onSubmit: async (imageData) => {

        // 그림 제출 횟수 증가
        gameState.recordAttempt();

        // Flask AI 서버에 인식 요청
        const result = await predictSketch(
            imageData
        );

        // 게임에 인식 결과 적용
        const gameMessage =
            handlePrediction(result);

        console.log(
            "AI 인식 결과:",
            result
        );

        return {
            ...result,
            gameMessage: gameMessage
        };
    }
});


// 12. 스테이지 클리어 처리
function showStageClear() {

    setMovementEnabled(false);

    openSketchButton.disabled = true;

    // 마지막 스테이지인지 확인
    const isLastStage =

        currentStageIndex ===
        stages.length - 1;

    // 현재 스테이지 플레이 시간
    const elapsedSeconds = Math.floor(

        (performance.now() - startTime) / 1000
    );

    // 클리어 화면 제목
    clearHeading.textContent =

        isLastStage

            ? 'GAME CLEAR!'

            : 'STAGE CLEAR!';

    clearStageName.textContent =
        currentStage.name;

    clearDescription.textContent =

        isLastStage

            ? '모든 스테이지를 완료했습니다!'

            : '퍼즐 해결 완료!';

    clearTime.textContent =
        `스테이지 플레이 시간: ${elapsedSeconds}초`;

    clearAttempts.textContent =
        `그림 제출 횟수: ${gameState.attempts}회`;

    // 마지막 스테이지에서는 다음 버튼 숨기기
    nextButton.hidden = isLastStage;

    questText.textContent =
        '목표 달성!';

    gameStatus.textContent =

        isLastStage

            ? '게임 클리어!'

            : '스테이지 클리어!';

    clearScreen.hidden = false;
}


// 13. 다음 스테이지 이동
nextButton.addEventListener('click', () => {

    if (!gameState || !gameState.isCleared()) {
        return;
    }

    if (currentStageIndex + 1 < stages.length) {

        startStage(
            currentStageIndex + 1
        );
    }
});


// 14. 처음부터 다시 시작
restartButton.addEventListener('click', () => {

    window.location.reload();
});


// 15. 브라우저 크기 변경
window.addEventListener('resize', () => {

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    if (camera) {

        camera.aspect =
            window.innerWidth /
            window.innerHeight;

        camera.updateProjectionMatrix();
    }
});


// 16. 게임 반복 실행
function animate() {

    requestAnimationFrame(animate);

    const deltaTime = Math.min(
        clock.getDelta(), 0.05
    );

    if (!map || !camera || !gameState) {
        return;
    }

    if (!gameState.isCleared()) {

        // 플레이어 이동
        updatePlayer(

            player,

            deltaTime,

            map.colliders,

            map.bounds
        );

        // 생성된 손전등 또는 열쇠가
        // 플레이어를 따라다니도록 설정
        if (map.item) {

            map.item.position.set(

                player.position.x + 0.65,

                0.8,

                player.position.z
            );
        }

        // 목표 지점 도착 확인
        if (
            !sketchDialog.open &&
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

    // 게임 화면 출력
    renderer.render(
        scene,
        camera
    );
}


// 17. 게임 초기 실행
async function initGame() {

    try {

        // XML 스테이지 불러오기
        stages = await loadStages();

        // 첫 번째 스테이지 실행
        startStage(0);

        // 게임 반복 실행 시작
        animate();

    } catch (error) {

        setMovementEnabled(false);

        openSketchButton.disabled = true;

        gameStatus.style.color = '#ff6666';

        gameStatus.textContent =
            error.message;

        console.error(
            "게임 초기화 실패:",
            error
        );
    }
}


// 게임 실행
initGame();