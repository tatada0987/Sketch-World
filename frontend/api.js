// AI 이미지 인식 요청
export async function predictSketch(imageData) {

    const controller = new AbortController();

    // 최대 요청 대기 시간: 60초
    const timer = setTimeout(() => {

        controller.abort();

    }, 60000);

    try {

        // Flask 서버에 이미지 전송
        const response = await fetch('/predict', {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({

                image: imageData
            }),

            signal: controller.signal
        });

        // 서버 응답을 JSON으로 변환
        const result = await response.json();

        // 서버 오류 확인
        if (!response.ok) {

            throw new Error(

                result.error ||
                'AI 서버 오류가 발생했습니다.'
            );
        }

        return result;

    } catch (error) {

        if (error.name === 'AbortError') {

            throw new Error(
                'AI 응답 시간이 초과되었습니다.'
            );
        }

        if (error instanceof TypeError) {

            throw new Error(
                'AI 서버에 연결할 수 없습니다.'
            );
        }

        throw error;

    } finally {

        clearTimeout(timer);
    }
}