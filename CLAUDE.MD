# CLAUDE.md

## Project Overview

This project is an educational AI demo called "Air Draw AI".

Children use their index finger to draw shapes in the air while looking at a camera.

The system tracks hand movement in real time, converts the finger path into a virtual drawing, and asks Gemini Vision to guess what the child intended to draw.

The experience should feel magical, playful, and easy to understand.

This is a demo application intended for hackathons, classrooms, exhibitions, and STEM activities.

---

## Core Experience

Children should feel like they are drawing with an invisible magic wand.

Flow:

Camera
→ Detect hand
→ Track finger movement
→ Draw virtual ink
→ Ask AI
→ AI guesses the drawing
→ Encourage the child

The focus is delight and engagement rather than perfect recognition accuracy.

---

## Technology Stack

Frontend:

* HTML
* CSS
* Vanilla JavaScript
* HTML5 Canvas
* MediaPipe Tasks Vision (Hand Landmarker)

Backend:

* Node.js
* Fastify

AI:

* Gemini 2.5 Flash-Lite Vision

---

## Functional Requirements

### 1. Camera Mode

* Request camera permission.
* Display live video preview.
* Mirror the video feed for a natural experience.
* Support desktop and tablet browsers.

---

### 2. Hand Tracking

Use MediaPipe Hand Landmarker.

Track:

* Index finger tip
* Thumb tip

Run detection continuously.

Target performance:

* 20–60 FPS.

---

### 3. Drawing Mechanism

Use pinch gestures.

Pen Down:
Thumb tip and index tip are close together.

Pen Up:
Thumb tip and index tip separate.

When Pen Down:

* Record finger coordinates.
* Draw virtual ink on canvas.

When Pen Up:

* Stop drawing.

---

### 4. Virtual Canvas

Requirements:

* Transparent overlay above the video.
* Smooth drawing lines.
* Clear button.
* Undo last stroke.
* Start over button.

The child should immediately see what they are drawing.

---

### 5. Ask AI Mode

When the child presses "Ask AI":

1. Export only the drawing layer.
2. Convert the drawing to PNG.
3. Send the image to Gemini Vision.
4. Receive structured JSON.
5. Display results.

---

### 6. Free Draw Mode

The child can draw anything.

Gemini should guess what the child intended to draw.

Display:

* Guess
* Confidence score
* Friendly feedback

Example:

Guess:
Tree

Confidence:
91

Feedback:
"I love the fluffy top! This looks like a wonderful tree."

---

### 7. Draw What AI Says Mode

The system randomly chooses a target.

Examples:

* Sun
* Fish
* House
* Cat
* Star
* Car
* Tree

The child attempts to draw it.

Gemini evaluates the result.

Return:

* Match result
* Score
* Feedback

Example:

Target:
Fish

Score:
87

Feedback:
"Excellent! I can clearly see the tail and fins."

---

## Gemini Prompting Rules

Assume the drawing was created by children aged 4–8 years old.

Focus on intent rather than artistic quality.

Be generous.

Never criticize.

Never use negative language such as:

* "I cannot recognize this."
* "This is incorrect."
* "Wrong."

Instead use encouraging phrases such as:

* "I think this might be..."
* "Interesting drawing!"
* "I can see what you were trying to create."
* "Wonderful imagination!"

Return JSON only.

---

## API Design

POST /api/guess

Request:
multipart/form-data

Fields:

* image

Response:

{
"guess": "tree",
"confidence": 91,
"feedback": "Wonderful drawing!"
}

---

POST /api/evaluate

Request:
multipart/form-data

Fields:

* image
* target

Response:

{
"match": true,
"score": 87,
"feedback": "Excellent work!"
}

---

## User Experience Principles

Prioritize delight over precision.

Children should feel successful.

Recognition does not need to be perfect.

A slightly generous interpretation is preferred.

The demo should encourage creativity and experimentation.

The system should feel like a magical teacher rather than an examiner.

---

## Accessibility

* Large buttons
* High contrast UI
* Touch-friendly controls
* Minimal text
* Clear visual feedback

Support:

* Mouse
* Touch
* Webcam

---

## Error Handling

If no hand is detected:

Display:

"Show me your hand so we can draw together!"

If camera permission is denied:

Display clear instructions explaining how to enable the camera.

If Gemini fails:

Display:

"My guessing brain needs a quick rest. Please try again!"

Allow retry without losing the drawing.

---

## Code Guidelines

* Favor simplicity over abstraction.

* Avoid unnecessary frameworks.

* Separate concerns:

  * Camera logic
  * Hand tracking
  * Drawing engine
  * API client
  * UI rendering

* Use descriptive variable names.

* Comment non-obvious decisions.

* Optimize for readability.

This demo should be understandable by educators and maintainable by developers unfamiliar with the project.

---

## Success Criteria

The project is successful if:

* Children understand how to use it within 30 seconds.
* Finger tracking feels responsive.
* Drawing in the air feels magical.
* AI guesses are usually reasonable.
* The experience creates excitement and laughter.
* The demo can be presented confidently during a hackathon or classroom activity.
