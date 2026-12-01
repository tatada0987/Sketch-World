from pathlib import Path

from flask import send_file

from flask import (
    Flask,
    request,
    jsonify
)

from predictor import (
    predict_sketch,
    CLASSES,
    MODEL_NAME
)


# 1. 프로젝트 기본 경로
BASE_DIR = Path(__file__).resolve().parent.parent

FRONTEND_DIR = BASE_DIR / "frontend"


# 2. Flask 서버 생성
app = Flask(

    __name__,

    static_folder=str(FRONTEND_DIR),

    static_url_path=""
)

# 요청 데이터 최대 크기 제한
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024


# 3. 게임 화면 제공
@app.get("/")
def index():

    return app.send_static_file("index.html")


# 4. 서버 상태 확인
@app.get("/health")
def health():

    return jsonify({

        "status": "ok",

        "message": "Sketch World AI server is running",

        "model": MODEL_NAME,

        "classes": CLASSES
    })


# 5. AI 이미지 인식 API
@app.post("/predict")
def predict():

    try:

        # JavaScript에서 전송한 JSON 데이터
        data = request.get_json(silent=True)

        if not isinstance(data, dict):

            return jsonify({

                "error": "JSON 데이터가 필요합니다."

            }), 400

        image_data = data.get("image")

        if not image_data:

            return jsonify({

                "error": "이미지가 없습니다."

            }), 400

        # AI 모델에 이미지 전달
        result = predict_sketch(image_data)

        print("인식 결과:", result["label"])

        print(
            "신뢰도:",
            result["confidence"]
        )

        # JavaScript에 예측 결과 반환
        return jsonify(result)

    except (ValueError, OSError) as error:

        return jsonify({

            "error": str(error)

        }), 400

    except Exception:

        app.logger.exception("AI prediction failed")

        return jsonify({

            "error": "AI 모델 처리 중 오류가 발생했습니다."

        }), 500


# 6. 요청 크기 초과 처리
@app.errorhandler(413)
def too_large(error):

    return jsonify({

        "error": "이미지 데이터가 너무 큽니다."

    }), 413

# XML 스테이지 데이터 제공
@app.get("/stages.xml")
def get_stages():

    return send_file(
        BASE_DIR / "data" / "stages.xml",
        mimetype="application/xml"
    )

# 7. 서버 실행
if __name__ == "__main__":

    app.run(

        host="127.0.0.1",

        port=5000,

        debug=False
    )