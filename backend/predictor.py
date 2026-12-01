import base64
import binascii
import io
import json

from pathlib import Path

import numpy as np
import tensorflow as tf

from PIL import Image

from sketch_preprocess import preprocess_image


# 1. 프로젝트 기본 경로
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "sketch_model.keras"

LABEL_PATH = BASE_DIR / "data" / "labels.json"

INFO_PATH = BASE_DIR / "data" / "model_info.json"


# 2. 클래스 정보 불러오기
with open(LABEL_PATH, "r", encoding="utf-8") as file:

    CLASSES = json.load(file)


# 3. 모델 설정 정보 불러오기
with open(INFO_PATH, "r", encoding="utf-8") as file:

    MODEL_INFO = json.load(file)


CONFIDENCE_THRESHOLD = MODEL_INFO.get(
    "confidence_threshold",
    0.75
)

MODEL_NAME = MODEL_INFO.get(
    "selected_model",
    "Unknown"
)


# 4. AI 모델 불러오기
print("AI 모델 불러오는 중...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

# 모델과 클래스 정보 확인
if model.output_shape[-1] != len(CLASSES):

    raise RuntimeError(
        "모델 출력과 클래스 개수가 일치하지 않습니다."
    )

if CLASSES != MODEL_INFO["classes"]:

    raise RuntimeError(
        "클래스 정보의 순서가 일치하지 않습니다."
    )

print("AI 모델 로드 완료!")

print("사용 모델:", MODEL_NAME)

print("분류 대상:", CLASSES)


# 5. Base64 이미지 복원
def decode_image(image_data):

    if not isinstance(image_data, str):

        raise ValueError(
            "올바른 이미지 데이터가 아닙니다."
        )

    prefix = "data:image/png;base64,"

    if not image_data.startswith(prefix):

        raise ValueError(
            "PNG 이미지 형식만 지원합니다."
        )

    encoded_data = image_data[len(prefix):]

    try:

        image_bytes = base64.b64decode(
            encoded_data,
            validate=True
        )

    except (ValueError, binascii.Error):

        raise ValueError(
            "Base64 이미지 변환에 실패했습니다."
        )

    with Image.open(
        io.BytesIO(image_bytes)
    ) as image:

        if image.format != "PNG":

            raise ValueError(
                "PNG 파일이 아닙니다."
            )

        if image.size != (280, 280):

            raise ValueError(
                "280x280 이미지가 필요합니다."
            )

        return image.convert("RGB")


# 6. AI 그림 인식
def predict_sketch(image_data):

    # Base64 데이터를 이미지로 변환
    image = decode_image(image_data)

    # 기존 5단계 전처리 함수 사용
    processed = preprocess_image(
        image,
        invert=True
    )

    # 배치 차원 추가
    model_input = np.expand_dims(
        processed,
        axis=0
    )

    # AI 모델 예측
    probabilities = model.predict(
        model_input,
        verbose=0
    )[0]

    # 가장 높은 예측값 선택
    predicted_id = int(
        np.argmax(probabilities)
    )

    confidence = float(
        probabilities[predicted_id]
    )

    predicted_label = CLASSES[predicted_id]

    # 인식 허용 여부
    accepted = (
        confidence >= CONFIDENCE_THRESHOLD
    )

    # 모든 클래스 예측값 정리
    all_probabilities = {

        class_name: float(probabilities[index])

        for index, class_name in enumerate(CLASSES)
    }

    # 최종 결과 반환
    return {

        "label": predicted_label,

        "confidence": confidence,

        "accepted": accepted,

        "probabilities": all_probabilities,

        "model": MODEL_NAME
    }