// 필수 숫자 속성 읽기
function readNumber(element, attribute) {

    if (!element || !element.hasAttribute(attribute)) {
        throw new Error(`XML 속성 누락: ${attribute}`);
    }

    const value = Number(
        element.getAttribute(attribute)
    );

    if (!Number.isFinite(value)) {
        throw new Error(`잘못된 숫자: ${attribute}`);
    }

    return value;
}

// 필수 텍스트 읽기
function readText(element, tag) {

    const value = element
        .querySelector(tag)
        ?.textContent.trim();

    if (!value) {
        throw new Error(`XML 요소 누락: ${tag}`);
    }

    return value;
}

// XML 스테이지 데이터 불러오기
export async function loadStages() {

    // 1. Flask 서버에서 XML 가져오기
    const response = await fetch('/stages.xml', {
        cache: 'no-store'
    });

    if (!response.ok) {
        throw new Error('스테이지 파일을 불러올 수 없습니다.');
    }

    const xmlText = await response.text();

    // 2. XML 파싱
    const parser = new DOMParser();

    const xml = parser.parseFromString(
        xmlText,
        'application/xml'
    );

    // XML 문법 오류 검사
    if (xml.querySelector('parsererror')) {
        throw new Error('XML 문법 오류가 발생했습니다.');
    }

    if (xml.documentElement.tagName !== 'stages') {
        throw new Error('올바른 stages.xml 파일이 아닙니다.');
    }

    // 3. 스테이지 목록 가져오기
    const stageNodes = xml.querySelectorAll(
        'stages > stage'
    );

    const stages = [];

    const supportedTypes = {
        river: 'bridge',
        cave: 'flashlight',
        gate: 'key'
    };

    // 4. 스테이지 데이터 변환
    for (const node of stageNodes) {

        const startNode = node.querySelector('start');
        const goalNode = node.querySelector('goal');

        const obstacles = [];

        // 장애물 정보 읽기
        for (const obstacle of node.querySelectorAll(
            'obstacles > obstacle'
        )) {

            const item = {
                x: readNumber(obstacle, 'x'),
                z: readNumber(obstacle, 'z'),
                width: readNumber(obstacle, 'width'),
                depth: readNumber(obstacle, 'depth')
            };

            if (item.width <= 0 || item.depth <= 0) {
                throw new Error('장애물 크기가 잘못되었습니다.');
            }

            obstacles.push(item);
        }

        const stage = {

            id: readNumber(node, 'id'),

            type: node.getAttribute('type'),

            name: readText(node, 'name'),

            requiredObject:
                readText(node, 'requiredObject'),

            objective:
                readText(node, 'objective'),

            hint:
                readText(node, 'hint'),

            start: {
                x: readNumber(startNode, 'x'),
                z: readNumber(startNode, 'z')
            },

            goal: {
                x: readNumber(goalNode, 'x'),
                z: readNumber(goalNode, 'z')
            },

            obstacles: obstacles
        };

        // 지원하는 맵 유형 및 물체 확인
        if (
            !Object.hasOwn(supportedTypes, stage.type) ||
            supportedTypes[stage.type] !== stage.requiredObject
        ) {
            throw new Error('지원하지 않는 스테이지 설정입니다.');
        }

        if (
            stages.some(item => item.id === stage.id) ||
            !Number.isInteger(stage.id) ||
            stage.id < 1
        ) {
            throw new Error('잘못되거나 중복된 스테이지 번호입니다.');
        }

        for (const point of [stage.start, stage.goal]) {
            if (Math.abs(point.x) > 9.5 ||
                Math.abs(point.z) > 9.5) {
                throw new Error('스테이지 좌표가 맵 범위를 벗어났습니다.');
            }
        }

        stages.push(stage);
    }

    if (stages.length === 0) {
        throw new Error('스테이지 데이터가 없습니다.');
    }

    console.log('스테이지 불러오기 완료:', stages);

    return stages;
}