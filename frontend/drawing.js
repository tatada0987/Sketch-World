export function initDrawing({
    onOpen,
    onClose,
    onSubmit,
    canOpen = () => true
}) {
    // 1. HTML 요소 가져오기
    const dialog = document.getElementById('sketch-dialog');
    const canvas = document.getElementById('sketch-canvas');
    const ctx = canvas.getContext('2d');
    const openButton = document.getElementById('open-sketch');
    const closeButton = document.getElementById('close-sketch');
    const clearButton = document.getElementById('clear-sketch');
    const undoButton = document.getElementById('undo-sketch');
    const submitButton = document.getElementById('submit-sketch');
    const message = document.getElementById('sketch-message');
    const result = document.getElementById('sketch-result');
    const preview = document.getElementById('sketch-preview');
    const download = document.getElementById('download-sketch');

    // 2. 그림 데이터 및 상태
    const strokes = [];
    const BRUSH_SIZE = 8;
    const koreanNames = {
        bridge: '다리',
        flashlight: '손전등',
        key: '열쇠'
    };
    let activePointer = null;
    let isSubmitting = false;

    // 3. 메시지 및 결과 초기화
    function setMessage(text, color = '#3478c4') {
        message.textContent = text;
        message.style.color = color;
    }

    function clearResult() {
        result.hidden = true;
        preview.removeAttribute('src');
        download.removeAttribute('href');
        setMessage('그림을 그려주세요.');
    }

    // 4. 화면 좌표를 Canvas 좌표로 변환
    function getPosition(event) {
        const rect = canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * canvas.width / rect.width;
        const y = (event.clientY - rect.top) * canvas.height / rect.height;
        return {
            x: Math.max(0, Math.min(canvas.width, x)),
            y: Math.max(0, Math.min(canvas.height, y))
        };
    }

    // 5. 저장된 모든 획 다시 그리기
    function redraw() {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#000000';
        ctx.fillStyle = '#000000';
        ctx.lineWidth = BRUSH_SIZE;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (const stroke of strokes) {
            if (stroke.length === 0) continue;
            ctx.beginPath();
            if (stroke.length === 1) {
                ctx.arc(stroke[0].x, stroke[0].y,
                    BRUSH_SIZE / 2, 0, Math.PI * 2);
                ctx.fill();
                continue;
            }
            ctx.moveTo(stroke[0].x, stroke[0].y);
            for (let i = 1; i < stroke.length; i++) {
                ctx.lineTo(stroke[i].x, stroke[i].y);
            }
            ctx.stroke();
        }
    }

    // 6. 그림판 열기 및 닫기
    function openDrawing() {
        if (dialog.open || isSubmitting || !canOpen()) return;
        dialog.showModal();
        onOpen?.();
    }

    function closeDrawing() {
        if (!dialog.open || isSubmitting) return;
        dialog.close();
    }

    dialog.addEventListener('cancel', (event) => {
        if (isSubmitting) event.preventDefault();
    });

    dialog.addEventListener('close', () => {
        const pointerId = activePointer;
        activePointer = null;
        if (pointerId !== null && canvas.hasPointerCapture(pointerId)) {
            canvas.releasePointerCapture(pointerId);
        }
        if (!dialog.open) onClose?.();
    });

    // 7. 그림 그리기
    canvas.addEventListener('pointerdown', (event) => {
        if (isSubmitting || event.button !== 0 || activePointer !== null) return;
        event.preventDefault();
        activePointer = event.pointerId;
        canvas.setPointerCapture(event.pointerId);
        strokes.push([getPosition(event)]);
        clearResult();
        redraw();
    });

    canvas.addEventListener('pointermove', (event) => {
        if (isSubmitting || activePointer !== event.pointerId) return;
        strokes[strokes.length - 1].push(getPosition(event));
        redraw();
    });

    function stopDrawing(event) {
        if (activePointer === event.pointerId) activePointer = null;
    }

    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointercancel', stopDrawing);
    canvas.addEventListener('lostpointercapture', stopDrawing);

    // 8. 전체 지우기 및 실행 취소
    clearButton.addEventListener('click', () => {
        if (isSubmitting || activePointer !== null) return;
        strokes.length = 0;
        clearResult();
        redraw();
    });

    undoButton.addEventListener('click', () => {
        if (isSubmitting || activePointer !== null) return;
        strokes.pop();
        clearResult();
        redraw();
    });

    // 9. AI 분석 중 버튼 상태 관리
    function setSubmitting(value) {
        isSubmitting = value;
        for (const button of [submitButton, clearButton, undoButton, closeButton]) {
            button.disabled = value;
        }
    }

    // 10. 그림 제출 및 AI 인식 (한 번만 등록)
    submitButton.addEventListener('click', async () => {
        if (isSubmitting || activePointer !== null) return;
        if (strokes.length === 0) {
            setMessage('먼저 그림을 그려주세요!', '#e67e22');
            return;
        }

        setSubmitting(true);
        setMessage('AI가 그림을 분석하고 있습니다...');

        try {
            const imageData = canvas.toDataURL('image/png');
            preview.src = imageData;
            download.href = imageData;
            result.hidden = false;

            // main.js의 콜백을 통해 Flask 서버 호출 및 물체 생성
            const prediction = await onSubmit(imageData);
            const label = koreanNames[prediction.label] || prediction.label;
            const confidence = (prediction.confidence * 100).toFixed(2);

            let text = prediction.accepted
                ? `인식 성공: ${label} (${confidence}%)`
                : `인식 실패: ${label} (${confidence}%) - 다시 그려주세요.`;

            // 8단계: 다리 생성 및 게임 진행 메시지 표시
            if (prediction.gameMessage) {
                text += ' | ' + prediction.gameMessage;
            }

            setMessage(text, prediction.accepted ? '#16a34a' : '#e67e22');
        } catch (error) {
            setMessage(error.message || '이미지 인식 중 오류가 발생했습니다.', '#dc2626');
            console.error(error);
        } finally {
            setSubmitting(false);
        }
    });

    // 11. 버튼 및 키보드 연결
    openButton.addEventListener('click', openDrawing);
    closeButton.addEventListener('click', closeDrawing);

    window.addEventListener('keydown', (event) => {
        if (event.code === 'KeyE' && !event.repeat && !dialog.open && canOpen()) {
            event.preventDefault();
            openDrawing();
        }
    });

    // 12. 그림판 초기화
clearResult();
redraw();

// 13. 외부에서 그림판 초기화
return {

    reset() {

        if (
            isSubmitting ||
            activePointer !== null ||
            dialog.open
        ) {
            return;
        }

        strokes.length = 0;

        clearResult();

        redraw();
    }
};


}
