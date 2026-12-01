import base64
import csv
import json
import time
import math

from pathlib import Path
from statistics import mean
from urllib.request import Request, urlopen


# 1. 기본 설정
BASE_DIR = Path(__file__).resolve().parent.parent

TEST_DIR = BASE_DIR / "training" / "game_test"

RESULT_DIR = BASE_DIR / "training" / "results"

RESULT_DIR.mkdir(
    parents=True,
    exist_ok=True
)

API_URL = "http://127.0.0.1:5000/predict"

CLASSES = [
    "bridge",
    "flashlight",
    "key"
]


# 2. 이미지 인식 요청
def predict_image(image_path):

    image_bytes = image_path.read_bytes()

    encoded = base64.b64encode(
        image_bytes
    ).decode("ascii")

    image_data = (
        "data:image/png;base64," + encoded
    )

    body = json.dumps({
        "image": image_data
    }).encode("utf-8")

    request = Request(

        API_URL,

        data=body,

        headers={
            "Content-Type": "application/json"
        },

        method="POST"
    )

    # 응답 시간 측정 시작
    start = time.perf_counter()

    with urlopen(request, timeout=60) as response:

        result = json.loads(
            response.read()
        )

    elapsed = (
        time.perf_counter() - start
    ) * 1000

    return result, elapsed


# 3. 테스트 이미지 목록 수집
samples = []

for label in CLASSES:

    for path in sorted(
        (TEST_DIR / label).glob("*.png")
    ):

        samples.append((label, path))


if not samples:

    raise SystemExit(
        "테스트 이미지가 없습니다."
    )


# 4. 모델 워밍업
print("AI 모델 워밍업...")

try:

    predict_image(samples[0][1])

except Exception as error:

    raise SystemExit(
        f"API 연결 실패: {error}"
    )


# 5. 실제 성능 평가
results = []

for expected, path in samples:

    try:

        result, elapsed = predict_image(path)

        predicted = result["label"]

        confidence = result["confidence"]

        accepted = result["accepted"]

        correct = predicted == expected

        success = correct and accepted

        row = {

            "file": path.name,

            "expected": expected,

            "predicted": predicted,

            "confidence": round(
                confidence, 4
            ),

            "accepted": accepted,

            "correct": correct,

            "success": success,

            "response_ms": round(
                elapsed, 2
            ),

            "error": ""
        }

        results.append(row)

        print(

            path.name,

            "->",

            predicted,

            f"{confidence * 100:.2f}%",

            f"{elapsed:.2f}ms",

            "SUCCESS" if success else "FAIL"
        )

    except Exception as error:

        results.append({

            "file": path.name,

            "expected": expected,

            "predicted": "",

            "confidence": "",

            "accepted": False,

            "correct": False,

            "success": False,

            "response_ms": "",

            "error": str(error)
        })

        print(
            path.name,
            "ERROR",
            error
        )


# 6. 클래스별 성능 집계
summary = []

for label in CLASSES + ["ALL"]:

    rows = [

        row for row in results

        if label == "ALL"
        or row["expected"] == label
    ]

    if not rows:
        continue

    valid = [
        row for row in rows
        if not row["error"]
    ]

    count = len(rows)

    correct = sum(
        row["correct"] for row in valid
    )

    success = sum(
        row["success"] for row in valid
    )

    latency = sorted(

        row["response_ms"]

        for row in valid
    )

    average = mean(latency) if latency else None

    p95 = (

        latency[
            math.ceil(len(latency) * 0.95) - 1
        ]

        if latency else None
    )

    summary.append({

        "class": label,

        "samples": count,

        "valid_responses": len(valid),

        "api_errors": count - len(valid),

        "classification_accuracy": (

            round(correct / len(valid) * 100, 2)

            if valid else None
        ),

        "game_success_rate":
            round(success / count * 100, 2),

        "average_ms": (

            round(average, 2)

            if average is not None else None
        ),

        "p95_ms": p95
    })


# 7. 결과 파일 저장
def save_csv(path, rows):

    with open(

        path,

        "w",

        newline="",

        encoding="utf-8-sig"

    ) as file:

        writer = csv.DictWriter(

            file,

            fieldnames=rows[0].keys()
        )

        writer.writeheader()

        writer.writerows(rows)


save_csv(

    RESULT_DIR / "game_benchmark.csv",

    results
)

save_csv(

    RESULT_DIR / "game_benchmark_summary.csv",

    summary
)


# 8. 최종 결과 출력
print("\n===== BENCHMARK RESULTS =====")

for row in summary:

    print(
        json.dumps(
            row,
            ensure_ascii=False
        )
    )

print("\n성능 평가 완료!")