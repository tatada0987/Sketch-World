
import numpy as np
from PIL import Image, ImageOps


def preprocess_image(image, invert=False):

    # 1. 흑백 이미지 변환
    image = image.convert("L")

    # 2. 필요한 경우 색상 반전
    if invert:
        image = ImageOps.invert(image)

    # 3. 그림이 있는 영역 찾기
    pixels = np.array(image)

    rows, cols = np.where(pixels > 20)

    # 빈 이미지 검사
    if len(rows) == 0:
        raise ValueError("그림이 비어 있습니다.")

    # 4. 불필요한 여백 제거
    image = image.crop((
        int(cols.min()),
        int(rows.min()),
        int(cols.max()) + 1,
        int(rows.max()) + 1
    ))

    # 5. 가로세로 비율 유지
    width, height = image.size

    scale = 24 / max(width, height)

    new_width = max(1, round(width * scale))
    new_height = max(1, round(height * scale))

    image = image.resize(
        (new_width, new_height),
        Image.Resampling.LANCZOS
    )

    # 6. 28x28 검은색 배경 생성
    background = Image.new(
        "L",
        (28, 28),
        0
    )

    # 7. 그림 중앙 정렬
    x = (28 - new_width) // 2
    y = (28 - new_height) // 2

    background.paste(
        image,
        (x, y)
    )

    # 8. 정규화
    result = np.array(
        background,
        dtype=np.float32
    ) / 255.0

    # 9. CNN 입력 형태로 변환
    return result.reshape(28, 28, 1)
