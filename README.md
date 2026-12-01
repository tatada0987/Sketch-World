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

## AI-Based Object Generation

Sketch World converts AI sketch classification
results into interactive 3D game objects.

### Stage 1 - The Broken Path

The player must cross a river to reach
the goal point.

When the trained AI model recognizes
a bridge sketch above the confidence
threshold, a wooden bridge is generated
using Three.js.

Only the central river collision area
is removed, allowing the player to
cross through the bridge.

### Implemented Features

- Procedural 3D bridge generation
- AI-based object activation
- Dynamic collision removal
- Duplicate object prevention
- Finite State Machine
- Goal detection using Euclidean distance
- Stage clear screen
- Playtime tracking
- Sketch submission counter
- Game restart system

## XML-Based Stage Management

Sketch World uses an XML-based data-driven
architecture to manage game stages.

Stage information is stored in data/stages.xml
and parsed using the JavaScript DOMParser API.

### Stage Configuration

- Stage ID and name
- Map type
- Required sketch object
- Player starting position
- Goal position
- Obstacle configuration
- Objectives and hints

### Game Stages

1. The Broken Path
   - Generate a bridge and cross the river.

2. Dark Cave
   - Generate a flashlight and illuminate the cave.

3. Locked Gate
   - Generate a key and unlock the gate.

### Implemented Features

- XML parsing
- Data-driven map generation
- Multiple stage management
- Dynamic lighting
- Dynamic collision removal
- Stage transition system
- GPU resource disposal
- Game state initialization
- Final game clear screen

## Game Polish and Final Implementation

Sketch World is a low-poly 3D puzzle adventure
powered by a custom-trained AI sketch classifier.

Players draw objects to solve environmental
puzzles and progress through three stages.

### Final Game Features

- Main title screen
- Procedural low-poly environments
- Stage-specific lighting and fog
- Dynamic shadows
- Object generation animations
- Particle effects
- Animated gate opening
- Procedural background music
- Sound effects using Web Audio API
- Pause and resume system
- Stage restart system
- Stage progress indicators
- Final game completion statistics

### Game Controls

| Key | Action |
| --- | --- |
| W | Move forward |
| A | Move left |
| S | Move backward |
| D | Move right |
| E | Open the sketch pad |
| ESC | Pause or resume |

### Technical Architecture

- Three.js for 3D rendering
- TensorFlow and Keras for sketch classification
- Flask for backend API communication
- XML for data-driven stage management
- Finite State Machine for puzzle logic
- Web Audio API for procedural audio

### Future Improvements

- LLM-based NPC dialogue system
- Additional sketch categories
- Improved unknown-sketch detection
- Additional stages and puzzle mechanics