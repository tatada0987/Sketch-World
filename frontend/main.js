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

import { initDrawing } from './drawing.js';
import { predictSketch } from './api.js';
import { GameState } from './gameState.js';
import { loadStages } from './stageLoader.js';

import {
    decorateEnvironment
} from './environment.js';

import { createEffects } from './effects.js';
import { GameAudio } from './audio.js';


// 1. Scene
const scene = new THREE.Scene();

scene.background = new THREE.Color(0xb9e0ef);


// 2. Renderer
const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.5)
);

renderer.setSize(
    window.innerWidth,
    window.innerHeight
);

// 그림자 활성화
renderer.shadowMap.enabled = true;

renderer.shadowMap.type =
    THREE.PCFSoftShadowMap;

document
    .getElementById('game-container')
    .appendChild(renderer.domElement);


// 3. 조명
const ambientLight =
    new THREE.AmbientLight(
        0xffffff, 0.6
    );

scene.add(ambientLight);

const directionalLight =
    new THREE.DirectionalLight(
        0xfff0d5, 2
    );

directionalLight.position.set(
    7, 16, 10
);

directionalLight.castShadow = true;

directionalLight.shadow.mapSize.set(
    1024, 1024
);

directionalLight.shadow.camera.left = -16;
directionalLight.shadow.camera.right = 16;
directionalLight.shadow.camera.top = 16;
directionalLight.shadow.camera.bottom = -16;

directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 60;

directionalLight.shadow.normalBias = 0.03;

directionalLight.shadow.camera
    .updateProjectionMatrix();

scene.add(directionalLight);


// 4. 플레이어
const player = createPlayer(scene);

player.traverse(object => {

    if (object.isMesh) {

        object.castShadow = true;

        object.receiveShadow = true;
    }
});

setMovementEnabled(false);


// 5. 게임 변수
let stages = [];

let currentStageIndex = 0;

let currentStage = null;

let gameState = null;

let map = null;

let camera = null;

let effects = null;

// 게임 화면 상태
let mode = 'loading';

// 시간 측정
let stageElapsedMs = 0;

let playingStartedAt = null;

// 완료한 스테이지의 기록
let records = [];

const clock = new THREE.Clock();

const audio = new GameAudio();


// 6. HTML 요소
function getUI(id) {

    const element =
        document.getElementById(id);

    if (!element) {

        throw new Error(
            `HTML 요소가 없습니다: ${id}`
        );
    }

    return element;
}

const ui = {

    hud: getUI('game-ui'),

    stageTitle: getUI('stage-title'),

    progress: getUI('stage-progress'),

    quest: getUI('quest-text'),

    status: getUI('game-status'),

    sketch: getUI('open-sketch'),

    sketchDialog: getUI('sketch-dialog'),

    title: getUI('title-screen'),

    titleStatus: getUI('title-status'),

    start: getUI('start-game'),

    pause: getUI('pause-screen'),

    pauseButton: getUI('pause-game'),

    resume: getUI('resume-game'),

    restartStage: getUI('restart-stage'),

    returnTitle: getUI('return-title'),

    sound: getUI('sound-toggle'),

    clear: getUI('clear-screen'),

    clearHeading: getUI('clear-heading'),

    clearStageName: getUI('clear-stage-name'),

    clearDescription: getUI('clear-description'),

    clearTime: getUI('clear-time'),

    clearAttempts: getUI('clear-attempts'),

    totalTime: getUI('total-time'),

    totalAttempts: getUI('total-attempts'),

    next: getUI('next-stage'),

    restart: getUI('restart-game')
};


// 7. 스테이지별 메시지
const successMessages = {

    river:
        '다리가 생성되었습니다!',

    cave:
        '손전등이 동굴을 밝힙니다!',

    gate:
        '열쇠가 잠긴 문을 열었습니다!'
};

const objectNames = {

    bridge: '다리',

    flashlight: '손전등',

    key: '열쇠'
};


// 8. 플레이어 입력 상태 관리
function syncControls() {

    const enabled =

        mode === 'playing' &&

        gameState !== null &&

        !gameState.isCleared() &&

        !ui.sketchDialog.open;

    setMovementEnabled(enabled);

    ui.sketch.disabled = !enabled;

    ui.pauseButton.disabled = !enabled;
}


// 9. 게임 화면 상태 변경
function setMode(nextMode) {

    if (nextMode === mode) {

        syncControls();

        return;
    }

    const now = performance.now();

    // 게임 진행 상태에서 벗어날 때
    // 현재까지 플레이한 시간 기록
    if (
        mode === 'playing' &&
        playingStartedAt !== null
    ) {

        stageElapsedMs +=
            now - playingStartedAt;

        playingStartedAt = null;
    }

    mode = nextMode;

    // 게임 진행 시작 또는 재개
    if (mode === 'playing') {

        playingStartedAt = now;
    }

    // 각 화면 표시 여부
    ui.title.hidden = ![
        'title', 'loading', 'error'
    ].includes(mode);

    ui.pause.hidden =
        mode !== 'paused';

    ui.clear.hidden =
        mode !== 'clear';

    ui.hud.hidden = ![
        'playing',
        'paused',
        'clear'
    ].includes(mode);

    syncControls();
}


// 10. 진행률 UI
function updateProgress() {

    ui.progress.replaceChildren();

    for (let i = 0; i < stages.length; i++) {

        const dot =
            document.createElement('div');

        dot.className = 'stage-dot';

        if (records[i]) {

            dot.classList.add('completed');

        } else if (
            i === currentStageIndex
        ) {

            dot.classList.add('active');
        }

        ui.progress.appendChild(dot);
    }
}


// 11. 스테이지별 조명과 안개
function updateStageLighting() {

    if (currentStage.type === 'river') {

        scene.background.set(0xb9e0ef);

        scene.fog = new THREE.Fog(
            0xb9e0ef, 30, 75
        );

        ambientLight.color.set(0xe1f0ff);

        ambientLight.intensity = 0.7;

        directionalLight.color.set(0xffecd2);

        directionalLight.intensity = 2;

    } else if (
        currentStage.type === 'cave'
    ) {

        scene.background.set(0x151923);

        scene.fog = new THREE.Fog(

            0x151923,

            gameState.isSolved() ? 18 : 12,

            gameState.isSolved() ? 50 : 36
        );

        ambientLight.color.set(0xb5c6ff);

        directionalLight.color.set(0x9daaff);

        ambientLight.intensity =

            gameState.isSolved()
                ? 0.65
                : 0.12;

        directionalLight.intensity =

            gameState.isSolved()
                ? 1.5
                : 0.2;

    } else {

        scene.background.set(0xd2c4aa);

        scene.fog = new THREE.Fog(
            0xd2c4aa, 27, 70
        );

        ambientLight.color.set(0xffffff);

        ambientLight.intensity = 0.65;

        directionalLight.color.set(0xffdfae);

        directionalLight.intensity = 2;
    }
}


// 12. 스테이지 시작
function startStage(index, play = true) {

    if (
        index < 0 ||
        index >= stages.length
    ) {
        return;
    }

    setMode('loading');

    // 기존 맵 제거
    if (map) {

        destroyMap(scene, map);
    }

    effects = null;

    currentStageIndex = index;

    currentStage = stages[index];

    // 새로운 맵 및 게임 상태
    map = createMap(
        scene,
        currentStage
    );

    gameState = new GameState(
        currentStage.id
    );

    // 환경 그래픽 생성
    decorateEnvironment(map);

    // 애니메이션 및 파티클 준비
    effects = createEffects(map);

    // 플레이어 위치 초기화
    player.position.set(

        currentStage.start.x,

        0.5,

        currentStage.start.z
    );

    camera = createCamera(player);

    // 조명 초기화
    updateStageLighting();

    // 그림판 초기화
    drawing.reset();

    // 배경 음악 초기화
    audio.resetMusic();

    // 시간 초기화
    stageElapsedMs = 0;

    playingStartedAt = null;

    clock.getDelta();

    // 게임 UI 갱신
    ui.stageTitle.textContent =

        `Stage ${currentStage.id} - ${currentStage.name}`;

    ui.quest.textContent =

        `목표: ${currentStage.objective}`;

    ui.status.textContent =
        currentStage.hint;

    ui.status.style.color = '#f5d577';

    updateProgress();

    setMode(
        play ? 'playing' : 'title'
    );

    console.log(
        '스테이지 시작:',
        currentStage.name
    );
}


// 13. 생성된 물체에 그림자 적용
function enableObjectShadows(object) {

    if (!object) {
        return;
    }

    object.traverse(child => {

        if (child.isMesh) {

            child.castShadow = true;

            child.receiveShadow = true;
        }
    });
}


// 14. AI 인식 결과 처리
function handlePrediction(result) {

    if (gameState.isSolved()) {

        return '이미 퍼즐을 해결했습니다.';
    }

    // 인식 기준 미달
    if (!result.accepted) {

        audio.playEffect('failure');

        ui.status.style.color = '#ffb36b';

        ui.status.textContent =
            '그림을 다시 그려보세요.';

        return '인식 기준에 미달했습니다.';
    }

    // 현재 스테이지와 물체 비교
    if (
        result.label !==
        currentStage.requiredObject
    ) {

        audio.playEffect('failure');

        ui.status.style.color = '#ffb36b';

        ui.status.textContent =
            currentStage.hint;

        return '현재 필요한 물체가 아닙니다.';
    }

    // 퍼즐 해결
    if (!solvePuzzle(map)) {

        audio.playEffect('failure');

        return '물체 생성에 실패했습니다.';
    }

    gameState.markSolved();

    updateStageLighting();

    // 파티클 위치
    const effectPosition =
        player.position.clone();

    effectPosition.y = 0.8;


    // Stage 1 - 다리 생성
    if (currentStage.type === 'river') {

        const bridge =
            map.root.getObjectByName('Bridge');

        enableObjectShadows(bridge);

        effects.reveal(bridge);

        effectPosition.set(0, 0.6, 0);
    }


    // Stage 2, 3 - 아이템 생성
    if (map.item) {

        map.item.position.set(

            player.position.x + 0.65,

            0.8,

            player.position.z
        );

        enableObjectShadows(map.item);

        effects.reveal(map.item);
    }


    // Stage 3 - 문 열기
    if (currentStage.type === 'gate') {

        effects.openGate(
            map.puzzleMesh
        );

        effectPosition.copy(
            map.puzzleMesh.position
        );
    }

    // 생성 효과
    effects.burst(

        effectPosition,

        currentStage.type === 'cave'
            ? 0x8ce9ff
            : 0xffd966
    );

    audio.playEffect('success');

    // 성공 메시지
    ui.quest.textContent =
        '목표: 탈출구로 이동하세요.';

    ui.status.style.color = '#6ee7a0';

    ui.status.textContent =

        successMessages[currentStage.type] +

        ' 탈출구로 이동하세요.';

    return successMessages[currentStage.type];
}


// 15. 그림판 시스템
const drawing = initDrawing({

    canOpen: () => {

        return (

            mode === 'playing' &&

            gameState !== null &&

            !gameState.isCleared()
        );
    },

    onOpen: () => {

        audio.playEffect('click');

        syncControls();
    },

    onClose: () => {

        syncControls();
    },

    onSubmit: async imageData => {

        const submittedState = gameState;

        submittedState.recordAttempt();

        try {

            // Flask AI 모델 호출
            const result = await predictSketch(
                imageData
            );

            // 이전 스테이지의 결과가
            // 새로운 맵에 적용되는 것을 방지
            if (submittedState !== gameState) {

                throw new Error(
                    '스테이지가 변경되었습니다.'
                );
            }

            const gameMessage =
                handlePrediction(result);

            console.log(
                'AI 인식 결과:',
                result
            );

            return {

                ...result,

                gameMessage
            };

        } catch (error) {

            audio.playEffect('failure');

            throw error;
        }
    }
});


// 16. 스테이지 클리어
function showStageClear() {

    setMode('clear');

    audio.playEffect('clear');

    // 현재 스테이지 기록 저장
    records[currentStageIndex] = {

        timeMs: stageElapsedMs,

        attempts: gameState.attempts
    };

    const isLastStage =

        currentStageIndex ===
        stages.length - 1;

    // 전체 플레이 기록 계산
    const totals = records.reduce(

        (total, record) => ({

            timeMs:
                total.timeMs + record.timeMs,

            attempts:
                total.attempts + record.attempts
        }),

        {
            timeMs: 0,
            attempts: 0
        }
    );

    ui.clearHeading.textContent =

        isLastStage

            ? 'GAME CLEAR!'

            : 'STAGE CLEAR!';

    ui.clearStageName.textContent =
        currentStage.name;

    ui.clearDescription.textContent =

        isLastStage

            ? '모든 퍼즐을 해결했습니다!'

            : '그림의 힘으로 퍼즐을 해결했습니다!';

    ui.clearTime.textContent =

        `스테이지 시간: ${Math.floor(stageElapsedMs / 1000)}초`;

    ui.clearAttempts.textContent =

        `그림 제출: ${gameState.attempts}회`;

    ui.totalTime.textContent =

        `누적 플레이 시간: ${Math.floor(totals.timeMs / 1000)}초`;

    ui.totalAttempts.textContent =

        `누적 그림 제출: ${totals.attempts}회`;

    ui.next.hidden = isLastStage;

    ui.quest.textContent =
        '목표 달성!';

    ui.status.textContent =

        isLastStage

            ? '게임 클리어!'

            : '스테이지 클리어!';

    updateProgress();

    console.table(records);
}


// 17. 게임 시작 버튼
ui.start.addEventListener('click', () => {

    if (
        mode !== 'title' ||
        !stages.length
    ) {
        return;
    }

    audio.unlock().then(() => {

        audio.playEffect('click');
    });

    setMode('playing');
});


// 18. 일시정지
function pauseGame() {

    if (
        mode !== 'playing' ||
        ui.sketchDialog.open
    ) {
        return;
    }

    audio.playEffect('click');

    setMode('paused');
}

function resumeGame() {

    if (mode !== 'paused') {
        return;
    }

    audio.unlock();

    setMode('playing');
}

ui.pauseButton.addEventListener(
    'click', pauseGame
);

ui.resume.addEventListener(
    'click', resumeGame
);


// ESC 키 처리
window.addEventListener(
    'keydown',
    event => {

        if (
            event.code !== 'Escape' ||
            event.repeat ||
            ui.sketchDialog.open
        ) {
            return;
        }

        if (mode === 'playing') {

            event.preventDefault();

            pauseGame();

        } else if (mode === 'paused') {

            event.preventDefault();

            resumeGame();
        }
    }
);


// 19. 현재 스테이지 재시작
ui.restartStage.addEventListener(
    'click',
    () => {

        if (mode !== 'paused') {
            return;
        }

        startStage(currentStageIndex);
    }
);


// 20. 메인 타이틀 이동
ui.returnTitle.addEventListener(
    'click',
    () => {

        if (mode !== 'paused') {
            return;
        }

        records = [];

        startStage(0, false);
    }
);


// 21. 다음 스테이지
ui.next.addEventListener(
    'click',
    () => {

        if (
            mode !== 'clear' ||
            currentStageIndex + 1 >=
                stages.length
        ) {
            return;
        }

        audio.playEffect('click');

        startStage(currentStageIndex + 1);
    }
);


// 22. 처음부터 다시 시작
ui.restart.addEventListener(
    'click',
    () => {

        records = [];

        startStage(0);
    }
);


// 23. 사운드 설정
ui.sound.addEventListener(
    'click',
    () => {

        const muted = audio.toggleMute();

        if (!muted) {

            audio.unlock();
        }

        ui.sound.textContent =

            muted

                ? '사운드 OFF'

                : '사운드 ON';
    }
);


// 24. 브라우저 크기 변경
window.addEventListener(
    'resize',
    () => {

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
    }
);


// 25. 게임 반복 실행
function animate() {

    requestAnimationFrame(animate);

    const dt = Math.min(
        clock.getDelta(),
        0.05
    );

    if (!map || !camera || !gameState) {
        return;
    }

    if (mode === 'playing') {

        // 그림판이 닫혀 있을 때만 이동
        if (!ui.sketchDialog.open) {

            updatePlayer(

                player,

                dt,

                map.colliders,

                map.bounds
            );
        }

        // 손전등 및 열쇠가
        // 플레이어를 따라다니는 기능
        if (map.item) {

            map.item.position.set(

                player.position.x + 0.65,

                0.8,

                player.position.z
            );
        }

        // 애니메이션 및 파티클 갱신
        effects.update(dt);

        // 배경 음악 갱신
        audio.update(
            dt,
            currentStage.type
        );

        // 목표 지점 도착 확인
        if (
            !ui.sketchDialog.open &&

            gameState.checkGoal(
                player,
                map.goal
            )
        ) {

            showStageClear();
        }
    }

    // 카메라 갱신
    updateCamera(
        camera,
        player,
        dt
    );

    renderer.render(
        scene,
        camera
    );
}


// 26. 게임 초기화
async function initGame() {

    try {

        // XML 데이터 로딩
        stages = await loadStages();

        // 타이틀 뒤에 첫 번째 맵 생성
        startStage(0, false);

        ui.titleStatus.textContent =
            '게임 준비 완료!';

        ui.start.disabled = false;

        animate();

    } catch (error) {

        setMode('error');

        ui.start.disabled = true;

        ui.titleStatus.textContent =

            '게임 초기화 실패: ' +
            error.message;

        console.error(error);
    }
}


// 게임 실행
initGame();