# Sketch-World
AI-based sketch recognition 3D puzzle game using Three.js, Keras, and LLM.
## Dataset

This project uses the Google Quick, Draw! Dataset
for sketch classification.

Selected classes:
- Bridge
- Flashlight
- Key

Total samples: 9,000

The dataset is preprocessed through grayscale
conversion, cropping, resizing, centering,
and normalization.

Source:
https://github.com/googlecreativelab/quickdraw-dataset

Dataset provided by Google, Inc.

Dataset License:
Creative Commons Attribution 4.0 International
(CC BY 4.0)

https://creativecommons.org/licenses/by/4.0/
## Machine Learning Model

Sketch World uses a custom-trained neural network
for sketch classification.

### Model Architectures

- MLP (Multi-Layer Perceptron)
- CNN (Convolutional Neural Network)

### Training Configuration

- Dataset: Google Quick, Draw!
- Total samples: 9,000
- Training samples: 7,200
- Validation samples: 900
- Test samples: 900
- Input size: 28 x 28 x 1
- Number of classes: 3
- Maximum epochs: 20
- Batch size: 64
- Optimizer: Adam
- Learning rate: 0.001
- Dropout: 0.3
- Early stopping: Enabled

### Evaluation

The MLP and CNN models are compared using
accuracy, loss, training time, parameter count,
and confusion matrices.

The final model is selected based on
validation performance.

Experimental results are available in
the training/results directory.

### Model Integration

The selected model is saved as
models/sketch_model.keras.

The trained model will be connected to
the web-based game through a Flask REST API.

## Backend and AI Integration

Sketch World uses a Flask REST API to connect
the Three.js game with a trained Keras model.

### Technologies

- Python
- Flask
- TensorFlow
- Keras
- NumPy
- Pillow
- JavaScript Fetch API

### Installation

Create a Python virtual environment:

    py -3.11 -m venv .venv

Activate the environment:

    .\.venv\Scripts\Activate.ps1

Install dependencies:

    python -m pip install -r requirements.txt

### Running the Game

Start the Flask server:

    python backend/app.py

Open the following URL in a web browser:

    http://127.0.0.1:5000

### API Endpoints

- GET / : Game interface
- GET /health : Server and model status
- POST /predict : Sketch classification

The backend receives a Base64-encoded PNG image,
preprocesses it, and returns the prediction result
in JSON format.