
import os
import uuid
from functools import wraps

from flask import Flask, request, jsonify, g
from flask_cors import CORS
from dotenv import load_dotenv
from PyPDF2 import PdfReader
from docx import Document
from firebase_admin import auth as firebase_auth

from groq_service import (
    generate_summary,
    generate_flashcards,
    generate_quiz,
    generate_study_schedule,
)

from firebase_service import (
    save_data,
    get_data,
    get_all_data,
    delete_user_data,
)


# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024


# Firebase authentication
def require_auth(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):

        authorization = request.headers.get("Authorization", "")

        if not authorization.startswith("Bearer "):
            return jsonify({
                "error": "Authentication required."
            }), 401

        token = authorization.split(" ", 1)[1]

        try:
            decoded_token = firebase_auth.verify_id_token(token)
            g.user_id = decoded_token["uid"]

        except Exception:
            return jsonify({
                "error": "Invalid or expired authentication token."
            }), 401

        return f(*args, **kwargs)

    return decorated_function


# Get a document only if it belongs to the authenticated user
def get_owned_data(collection, document_id):
    if not document_id:
        return None

    record = get_data(collection, document_id)

    if not record:
        return None

    if record.get("user_id") != g.user_id:
        return None

    return record


# Extract text from uploaded files
def extract_text(file):

    filename = file.filename.lower()

    if filename.endswith(".pdf"):
        reader = PdfReader(file)

        return "\n".join(
            page.extract_text() or ""
            for page in reader.pages
        )

    elif filename.endswith(".docx"):
        document = Document(file)

        return "\n".join(
            paragraph.text
            for paragraph in document.paragraphs
        )

    elif filename.endswith(".txt"):
        return file.read().decode("utf-8", errors="ignore")

    raise ValueError(
        "Only PDF, DOCX and TXT files are supported."
    )


# Health check
@app.route("/api/health", methods=["GET"])
def health():

    return jsonify({
        "status": "success",
        "message": "StudyAI backend is running"
    })


# Upload study material
@app.route("/api/upload-material", methods=["POST"])
@require_auth
def upload_material():

    try:
        user_id = g.user_id

        subject = request.form.get("subject", "").strip()
        text = request.form.get("text", "").strip()

        uploaded_file = request.files.get("file")
        filename = "Pasted Text"

        if uploaded_file and uploaded_file.filename:

            filename = uploaded_file.filename

            if not filename.lower().endswith(
                (".pdf", ".docx", ".txt")
            ):
                return jsonify({
                    "error": "Unsupported file format."
                }), 400

            content = extract_text(uploaded_file)

        else:
            content = text

        if not subject:
            return jsonify({
                "error": "Subject is required."
            }), 400

        if len(content.strip()) < 10:
            return jsonify({
                "error": "Study material must contain at least 10 characters."
            }), 400

        material_id = str(uuid.uuid4())

        material = {
            "user_id": user_id,
            "subject": subject,
            "filename": filename,
            "content": content,
            "word_count": len(content.split()),
            "preview": content[:500]
        }

        save_data("materials", material, material_id)

        return jsonify({
            "status": "success",
            "message": "Material uploaded successfully.",
            "material_id": material_id,
            "filename": filename,
            "word_count": len(content.split()),
            "preview": content[:500]
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Generate AI summary
@app.route("/api/generate-summary", methods=["POST"])
@require_auth
def create_summary():

    try:
        data = request.get_json() or {}

        material_id = data.get("material_id")

        material = get_owned_data(
            "materials",
            material_id
        )

        if not material:
            return jsonify({
                "error": "Material not found."
            }), 404

        summary = generate_summary(material["content"])

        summary_id = save_data("summaries", {
            "user_id": g.user_id,
            "material_id": material_id,
            "summary": summary
        })

        return jsonify({
            "status": "success",
            "summary_id": summary_id,
            "summary": summary
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Generate flashcards
@app.route("/api/generate-flashcards", methods=["POST"])
@require_auth
def create_flashcards():

    try:
        data = request.get_json() or {}

        material_id = data.get("material_id")
        count = int(data.get("count", 10))

        if not 1 <= count <= 50:
            return jsonify({
                "error": "Count must be between 1 and 50."
            }), 400

        material = get_owned_data(
            "materials",
            material_id
        )

        if not material:
            return jsonify({
                "error": "Material not found."
            }), 404

        flashcards = generate_flashcards(
            material["content"],
            count
        )

        flashcard_set_id = save_data("flashcards", {
            "user_id": g.user_id,
            "material_id": material_id,
            "flashcards": flashcards
        })

        return jsonify({
            "status": "success",
            "flashcard_set_id": flashcard_set_id,
            "flashcards": flashcards
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Retrieve saved flashcards
@app.route("/api/get-flashcards", methods=["GET"])
@require_auth
def retrieve_flashcards():

    try:
        sets = get_all_data(
            "flashcards",
            g.user_id
        )

        return jsonify({
            "status": "success",
            "flashcard_sets": sets
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Generate quiz
@app.route("/api/generate-quiz", methods=["POST"])
@require_auth
def create_quiz():

    try:
        data = request.get_json() or {}

        material_id = data.get("material_id")
        quiz_type = data.get("quiz_type", "mcq")
        count = int(data.get("count", 10))

        if quiz_type not in [
            "mcq",
            "true_false",
            "short_answer"
        ]:
            return jsonify({
                "error": "Invalid quiz type."
            }), 400

        if not 1 <= count <= 30:
            return jsonify({
                "error": "Count must be between 1 and 30."
            }), 400

        material = get_owned_data(
            "materials",
            material_id
        )

        if not material:
            return jsonify({
                "error": "Material not found."
            }), 404

        questions = generate_quiz(
            material["content"],
            quiz_type,
            count
        )

        quiz_id = save_data("quizzes", {
            "user_id": g.user_id,
            "material_id": material_id,
            "quiz_type": quiz_type,
            "questions": questions
        })

        return jsonify({
            "status": "success",
            "quiz_id": quiz_id,
            "questions": questions
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Submit and evaluate quiz
@app.route("/api/submit-quiz", methods=["POST"])
@require_auth
def submit_quiz():

    try:
        data = request.get_json() or {}

        quiz_id = data.get("quiz_id")
        answers = data.get("answers", {})

        quiz = get_owned_data(
            "quizzes",
            quiz_id
        )

        if not quiz:
            return jsonify({
                "error": "Quiz not found."
            }), 404

        questions = quiz.get("questions", [])

        correct_count = 0
        wrong_topics = []
        results = []

        for index, question in enumerate(questions):

            question_id = str(question.get("id", index))
            user_answer = answers.get(question_id)

            correct_answer = question.get("correct_answer")
            topic = question.get("topic", "General")

            is_correct = (
                str(user_answer).strip().lower()
                == str(correct_answer).strip().lower()
            )

            if is_correct:
                correct_count += 1
            else:
                wrong_topics.append(topic)

            results.append({
                "question": question.get("question"),
                "topic": topic,
                "your_answer": user_answer,
                "correct_answer": correct_answer,
                "is_correct": is_correct,
                "explanation": question.get("explanation", "")
            })

        total = len(questions)

        score = (
            round((correct_count / total) * 100, 2)
            if total else 0
        )

        unique_weak_topics = list(set(wrong_topics))

        result_id = save_data("quiz_results", {
            "user_id": g.user_id,
            "quiz_id": quiz_id,
            "material_id": quiz.get("material_id"),
            "score": score,
            "correct_count": correct_count,
            "total_questions": total,
            "weak_topics": unique_weak_topics,
            "results": results
        })

        return jsonify({
            "status": "success",
            "result_id": result_id,
            "score": score,
            "correct_count": correct_count,
            "total_questions": total,
            "weak_topics": unique_weak_topics,
            "results": results
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Generate seven-day study schedule
@app.route("/api/get-schedule", methods=["POST"])
@require_auth
def create_schedule():

    try:
        data = request.get_json() or {}

        material_id = data.get("material_id")
        exam_date = data.get("exam_date")
        weak_topics = data.get("weak_topics", [])

        material = get_owned_data(
            "materials",
            material_id
        )

        if not material:
            return jsonify({
                "error": "Material not found."
            }), 404

        schedule = generate_study_schedule(
            material["content"],
            weak_topics,
            exam_date
        )

        schedule_id = save_data("schedules", {
            "user_id": g.user_id,
            "material_id": material_id,
            "schedule": schedule
        })

        return jsonify({
            "status": "success",
            "schedule_id": schedule_id,
            "schedule": schedule
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Get authenticated user's progress
@app.route("/api/get-progress", methods=["GET"])
@require_auth
def get_progress():

    try:
        user_id = g.user_id

        results = get_all_data(
            "quiz_results",
            user_id
        )

        materials = get_all_data(
            "materials",
            user_id
        )

        quizzes_taken = len(results)

        average_score = (
            round(
                sum(item.get("score", 0) for item in results)
                / quizzes_taken,
                2
            )
            if quizzes_taken else 0
        )

        weak_topics = []

        # Calculate topic-wise performance
        topic_stats = {}

        for result in results:

            weak_topics.extend(
                result.get("weak_topics", [])
            )

            for answer in result.get("results", []):

                topic = answer.get("topic", "General")

                if topic not in topic_stats:
                    topic_stats[topic] = {
                        "correct": 0,
                        "incorrect": 0
                    }

                if answer.get("is_correct"):
                    topic_stats[topic]["correct"] += 1
                else:
                    topic_stats[topic]["incorrect"] += 1

        topic_progress = []

        for topic, stats in topic_stats.items():

            total = stats["correct"] + stats["incorrect"]

            accuracy = (
                round(
                    (stats["correct"] / total) * 100,
                    2
                )
                if total else 0
            )

            topic_progress.append({
                "topic": topic,
                "correct": stats["correct"],
                "incorrect": stats["incorrect"],
                "total": total,
                "accuracy": accuracy
            })

        # Show topics with lower accuracy first
        topic_progress.sort(
            key=lambda item: item["accuracy"]
        )

        material_list = [
            {
                "id": item.get("id"),
                "subject": item.get("subject", ""),
                "filename": item.get("filename", ""),
                "word_count": item.get("word_count", 0),
                "created_at": item.get("created_at", "")
            }
            for item in materials
        ]

        return jsonify({
            "status": "success",
            "materials_uploaded": len(materials),
            "materials": material_list,
            "quizzes_taken": quizzes_taken,
            "average_score": average_score,
            "weak_topics": list(set(weak_topics)),
            "topic_progress": topic_progress,
            "quiz_history": results
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# Delete authenticated user's account and StudyAI data
@app.route("/api/delete-account", methods=["POST"])
@require_auth
def delete_account():

    try:
        user_id = g.user_id

        # Delete only this user's StudyAI records
        deleted_counts = delete_user_data(user_id)

        # Delete the Firebase Authentication account
        firebase_auth.delete_user(user_id)

        return jsonify({
            "status": "success",
            "message": "Your StudyAI account and data have been deleted.",
            "deleted_records": deleted_counts
        }), 200

    except Exception as e:
        print("Account deletion failed:", e)

        return jsonify({
            "status": "error",
            "error": "Unable to complete account deletion. Please contact support."
        }), 500


if __name__ == "__main__":
    app.run(debug=True, port=5000)
