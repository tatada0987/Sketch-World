export function initDrawing({
    onOpen,
    onClose,
    onSubmit
}) {

    // 1. HTML 요소 가져오기
    const dialog =
        document.getElementById('sketch-dialog');

    const canvas =
        document.getElementById('sketch-canvas');

    const ctx = canvas.getContext('2d');

    const openButton =
        document.getElementById('open-sketch');

    const closeButton =
        document.getElementById('close-sketch');

    const clearButton =
        document.getElementById('clear-sketch');

    const undoButton =
        document.getElementById('undo-sketch');

    const submitButton =
        document.getElementById('submit-sketch');

    const message =
        document.getElementById('sketch-message');

    const result =
        document.getElementById('sketch-result');

    const preview =
        document.getElementById('sketch-preview');

    const download =
        document.getElementById('download-sketch');

    // 2. 그림 데이터 관리
    const strokes = [];

    const BRUSH_SIZE = 8;

    let activePointer = null;

    // 3. 이미지 변환 결과 초기화
    function clearResult() {

        result.hidden = true;

        preview.removeAttribute('src');
        download.removeAttribute('href');

        message.textContent = '그림을 그려주세요.';
    }

    // 4. 마우스 좌표 계산
    function getPosition(event) {

        const rect = canvas.getBoundingClientRect();

        const x =
            (event.clientX - rect.left)
            * canvas.width / rect.width;

        const y =
            (event.clientY - rect.top)
            * canvas.height / rect.height;

        return {
            x: Math.max(0, Math.min(canvas.width, x)),
            y: Math.max(0, Math.min(canvas.height, y))
        };
    }

    // 5. 전체 그림 다시 그리기
    function redraw() {

        // 흰색 배경 생성
        ctx.fillStyle = '#ffffff';

        ctx.fillRect(
            0, 0,
            canvas.width,
            canvas.height
        );

        // 브러시 설정
        ctx.strokeStyle = '#000000';
        ctx.fillStyle = '#000000';

        ctx.lineWidth = BRUSH_SIZE;

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 저장된 모든 획 그리기
        for (const stroke of strokes) {

            if (stroke.length === 0) {
                continue;
            }

            // 점 하나만 찍었을 경우
            if (stroke.length === 1) {

                ctx.beginPath();

                ctx.arc(
                    stroke[0].x,
                    stroke[0].y,
                    BRUSH_SIZE / 2,
                    0,
                    Math.PI * 2
                );

                ctx.fill();

                continue;
            }

            // 선 그리기 시작
            ctx.beginPath();

            ctx.moveTo(
                stroke[0].x,
                stroke[0].y
            );

            // 나머지 좌표 연결
            for (let i = 1; i < stroke.length; i++) {

                ctx.lineTo(
                    stroke[i].x,
                    stroke[i].y
                );
            }

            ctx.stroke();
        }
    }

    // 6. 그림판 열기
    function openDrawing() {

        if (dialog.open) {
            return;
        }

        dialog.showModal();

        onOpen?.();
    }

    // 7. 그림판 닫기
    function closeDrawing() {

        dialog.close();
    }

    dialog.addEventListener('close', () => {

        const pointerId = activePointer;
        activePointer = null;

        if (
            pointerId !== null &&
            canvas.hasPointerCapture(pointerId)
        ) {
            canvas.releasePointerCapture(pointerId);
        }

        onClose?.();
    });

    // 8. 그림 그리기 시작
    canvas.addEventListener('pointerdown', (event) => {

        if (
            event.button !== 0 ||
            activePointer !== null
        ) {
            return;
        }

        event.preventDefault();

        activePointer = event.pointerId;

        canvas.setPointerCapture(event.pointerId);

        // 새로운 획 생성
        strokes.push([
            getPosition(event)
        ]);

        clearResult();

        redraw();
    });

    // 9. 그림 그리기
    canvas.addEventListener('pointermove', (event) => {

        if (activePointer !== event.pointerId) {
            return;
        }

        const currentStroke =
            strokes[strokes.length - 1];

        currentStroke.push(
            getPosition(event)
        );

        redraw();
    });

    // 10. 그림 그리기 종료
    function stopDrawing(event) {

        if (activePointer === event.pointerId) {
            activePointer = null;
        }
    }

    canvas.addEventListener(
        'pointerup', stopDrawing
    );

    canvas.addEventListener(
        'pointercancel', stopDrawing
    );

    canvas.addEventListener(
        'lostpointercapture', stopDrawing
    );

    // 11. 그림 전체 지우기
    clearButton.addEventListener('click', () => {

        if (activePointer !== null) {
            return;
        }

        strokes.length = 0;

        clearResult();
        redraw();
    });

    // 12. 실행 취소
    undoButton.addEventListener('click', () => {

        if (activePointer !== null) {
            return;
        }

        strokes.pop();

        clearResult();
        redraw();
    });

    // 13. 그림 제출 및 PNG 변환
    submitButton.addEventListener('click', () => {

        if (activePointer !== null) {
            return;
        }

        if (strokes.length === 0) {

            message.textContent =
                '먼저 그림을 그려주세요!';

            return;
        }

        // Canvas를 PNG 이미지로 변환
        const imageData = canvas.toDataURL(
            'image/png'
        );

        // 이미지 미리보기
        preview.src = imageData;

        // 이미지 다운로드 연결
        download.href = imageData;

        result.hidden = false;

        message.textContent =
            '이미지 변환 완료! AI 연결 예정';

        // main.js에 이미지 데이터 전달
        onSubmit?.(imageData);
    });

    // 14. 그림판 버튼 연결
    openButton.addEventListener(
        'click', openDrawing
    );

    closeButton.addEventListener(
        'click', closeDrawing
    );

    // 15. E 키로 그림판 열기
    window.addEventListener('keydown', (event) => {

        if (
            event.code === 'KeyE' &&
            !event.repeat &&
            !dialog.open
        ) {

            event.preventDefault();

            openDrawing();
        }
    });

    // 16. 그림판 초기화
    redraw();
}