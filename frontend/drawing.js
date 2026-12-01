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

    let isSubmitting = false;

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
    // AI 분석 중 ESC 키로 그림판 닫기 방지
    dialog.addEventListener('cancel', (event) => {

    if (isSubmitting) {

        event.preventDefault();
    }
    });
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
        if (isSubmitting) {
            return;
        }   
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
    // 13. 그림 제출 및 AI 인식
submitButton.addEventListener('click', async () => {

    // 그림 작성 중이거나 분석 중이면 종료
    if (
        activePointer !== null ||
        isSubmitting
    ) {
        return;
    }

    // 빈 그림 제출 방지
    if (strokes.length === 0) {

        message.textContent =
            '먼저 그림을 그려주세요!';

        return;
    }

    // PNG 이미지 변환
    const imageData = canvas.toDataURL(
        'image/png'
    );

    // 기존 미리보기 및 저장 기능 유지
    preview.src = imageData;

    download.href = imageData;

    result.hidden = false;

    // AI 분석 시작
    isSubmitting = true;

    submitButton.disabled = true;
    clearButton.disabled = true;
    undoButton.disabled = true;
    closeButton.disabled = true;

    message.style.color = '#3478c4';

    message.textContent =
        'AI가 그림을 분석하고 있습니다...';

    try {

        // main.js를 통해 Flask 서버에 요청
        const prediction = await onSubmit(
            imageData
        );

        // 영어 클래스 이름을 한글로 변환
        const koreanNames = {

            bridge: '다리',

            flashlight: '손전등',

            key: '열쇠'
        };

        const label =
            koreanNames[prediction.label] ||
            prediction.label;

        const confidence = (
            prediction.confidence * 100
        ).toFixed(2);

        // AI 인식 성공
        if (prediction.accepted) {

            message.style.color = '#16a34a';

            message.textContent =
                `인식 성공: ${label} (${confidence}%)`;

        } else {

            // 인식값이 기준보다 낮은 경우
            message.style.color = '#e67e22';

            message.textContent =
                `인식 실패: ${label} (${confidence}%) - 다시 그려주세요.`;
        }

    } catch (error) {

        // 서버 및 AI 모델 오류 처리
        message.style.color = '#dc2626';

        message.textContent =
            error.message ||
            '이미지 인식 중 오류가 발생했습니다.';

        console.error(error);

    } finally {

        // 분석 완료 후 버튼 다시 활성화
        isSubmitting = false;

        submitButton.disabled = false;
        clearButton.disabled = false;
        undoButton.disabled = false;
        closeButton.disabled = false;
    }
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
    // 13. 그림 제출 및 AI 인식
submitButton.addEventListener('click', async () => {

    // 그림 작성 중이거나 분석 중이면 종료
    if (
        activePointer !== null ||
        isSubmitting
    ) {
        return;
    }

    // 빈 그림 제출 방지
    if (strokes.length === 0) {

        message.textContent =
            '먼저 그림을 그려주세요!';

        return;
    }

    // PNG 이미지 변환
    const imageData = canvas.toDataURL(
        'image/png'
    );

    // 기존 미리보기 및 저장 기능 유지
    preview.src = imageData;

    download.href = imageData;

    result.hidden = false;

    // AI 분석 시작
    isSubmitting = true;

    submitButton.disabled = true;
    clearButton.disabled = true;
    undoButton.disabled = true;
    closeButton.disabled = true;

    message.style.color = '#3478c4';

    message.textContent =
        'AI가 그림을 분석하고 있습니다...';

    try {

        // main.js를 통해 Flask 서버에 요청
        const prediction = await onSubmit(
            imageData
        );

        // 영어 클래스 이름을 한글로 변환
        const koreanNames = {

            bridge: '다리',

            flashlight: '손전등',

            key: '열쇠'
        };

        const label =
            koreanNames[prediction.label] ||
            prediction.label;

        const confidence = (
            prediction.confidence * 100
        ).toFixed(2);

        // AI 인식 성공
        if (prediction.accepted) {

            message.style.color = '#16a34a';

            message.textContent =
                `인식 성공: ${label} (${confidence}%)`;

        } else {

            // 인식값이 기준보다 낮은 경우
            message.style.color = '#e67e22';

            message.textContent =
                `인식 실패: ${label} (${confidence}%) - 다시 그려주세요.`;
        }

    } catch (error) {

        // 서버 및 AI 모델 오류 처리
        message.style.color = '#dc2626';

        message.textContent =
            error.message ||
            '이미지 인식 중 오류가 발생했습니다.';

        console.error(error);

    } finally {

        // 분석 완료 후 버튼 다시 활성화
        isSubmitting = false;

        submitButton.disabled = false;
        clearButton.disabled = false;
        undoButton.disabled = false;
        closeButton.disabled = false;
    }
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