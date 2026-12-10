
import os
import json
import re

from groq import Groq
from dotenv import load_dotenv


# Load environment variables
load_dotenv()

# Initialize Groq client
api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY not found in .env file")

client = Groq(api_key=api_key)

# Selected AI model
MODEL = "openai/gpt-oss-120b"


# ----------------------------------------
# COMMON AI RESPONSE FUNCTION
# ----------------------------------------

def generate_ai_response(prompt):

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are StudyAI, an educational AI assistant. "
                    "Generate accurate, clear and structured "
                    "educational content."
                )
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.5,
        max_tokens=4000
    )

    return response.choices[0].message.content


# ----------------------------------------
# CONTENT PROCESSING
# ----------------------------------------

def truncate_content(content):
    """Limit study material to 4000 characters."""
    return content[:4000]


# ----------------------------------------
# JSON EXTRACTION USING REGEX
# ----------------------------------------

def extract_json(response):

    try:
        return json.loads(response)

    except json.JSONDecodeError:
        pass

    # Extract JSON array
    array_match = re.search(
        r'\[[\s\S]*\]',
        response
    )

    if array_match:
        try:
            return json.loads(array_match.group())
        except json.JSONDecodeError:
            pass

    # Extract JSON object
    object_match = re.search(
        r'\{[\s\S]*\}',
        response
    )

    if object_match:
        try:
            return json.loads(object_match.group())
        except json.JSONDecodeError:
            pass

    return None


# ----------------------------------------
# AI SUMMARY GENERATION
# ----------------------------------------

def generate_summary(content):

    content = truncate_content(content)

    prompt = f"""
    Generate a comprehensive educational summary
    from the following study material.

    Include these sections:

    1. Topic Overview
    2. Key Concepts
    3. Important Definitions
    4. Core Principles
    5. Quick Revision Points

    Use clear headings, bullet points and simple
    explanations suitable for college students.

    Study Material:
    {content}

    Return the summary in Markdown format.
    """

    try:
        summary = generate_ai_response(prompt)

        if not summary or not summary.strip():
            raise ValueError("Empty AI summary")

        return summary

    except Exception as error:
        print("Summary generation error:", error)

        return (
            "## Summary Unavailable\n\n"
            "Unable to generate the summary. "
            "Please try again."
        )


# ----------------------------------------
# FLASHCARD GENERATION
# ----------------------------------------

def generate_flashcards(content, count=10):

    content = truncate_content(content)

    prompt = f"""
    Create exactly {count} educational flashcards
    from the following study material.

    Each flashcard must contain:

    - id
    - front: Question
    - back: Answer
    - topic
    - difficulty: easy, medium or hard

    Return ONLY a valid JSON array.

    Example:
    [
        {{
            "id": 1,
            "front": "What is Python?",
            "back": "Python is a programming language.",
            "topic": "Introduction",
            "difficulty": "easy"
        }}
    ]

    Study Material:
    {content}
    """

    try:
        response = generate_ai_response(prompt)
        flashcards = extract_json(response)

        if not isinstance(flashcards, list):
            raise ValueError("Invalid flashcard JSON")

        required_fields = {
            "id", "front", "back", "topic", "difficulty"
        }

        if not all(
            isinstance(card, dict)
            and required_fields.issubset(card.keys())
            for card in flashcards
        ):
            raise ValueError("Invalid flashcard structure")

        return flashcards

    except Exception as error:
        print("Flashcard generation error:", error)
        return []


# ----------------------------------------
# QUIZ GENERATION
# ----------------------------------------

def generate_quiz(content, quiz_type="mcq", count=10):

    content = truncate_content(content)

    prompt = f"""
    Generate exactly {count} quiz questions from
    the following study material.

    Question Type: {quiz_type}

    Supported types:
    - mcq
    - true_false
    - short_answer

    Every question must contain:

    - id
    - type
    - question
    - options
    - correct_answer
    - explanation
    - topic

    For MCQ, provide four answer options.

    For True/False, provide True and False options.

    For Short Answer, provide an appropriate
    expected answer.

    Return ONLY a valid JSON array.

    Example:
    [
        {{
            "id": 1,
            "type": "mcq",
            "question": "What is Python?",
            "options": [
                "Programming language",
                "Database",
                "Operating system",
                "Browser"
            ],
            "correct_answer": "Programming language",
            "explanation": "Python is a programming language.",
            "topic": "Introduction"
        }}
    ]

    Study Material:
    {content}
    """

    try:
        response = generate_ai_response(prompt)
        questions = extract_json(response)

        if not isinstance(questions, list):
            raise ValueError("Invalid quiz JSON")

        required_fields = {
            "id",
            "type",
            "question",
            "options",
            "correct_answer",
            "explanation",
            "topic"
        }

        if not all(
            isinstance(question, dict)
            and required_fields.issubset(question.keys())
            for question in questions
        ):
            raise ValueError("Invalid quiz structure")

        return questions

    except Exception as error:
        print("Quiz generation error:", error)
        return []


# ----------------------------------------
# ADAPTIVE STUDY SCHEDULE GENERATION
# ----------------------------------------

def generate_study_schedule(
    content,
    weak_topics=None,
    exam_date=None
):

    content = truncate_content(content)

    weak_topics = weak_topics or []

    prompt = f"""
    Create a personalized 7-day study schedule
    based on the following study material.

    Prioritize these weak topics:
    {weak_topics}

    Examination Date:
    {exam_date or "Not specified"}

    Generate seven days of study planning.

    Each day must contain:

    - day
    - day_name
    - tasks
    - focus_topic
    - daily_goal
    - tip

    Each task must include:

    - time_slot
    - activity_type
    - priority
    - description

    Supported activity types:
    study, quiz, revision, break.

    Return ONLY a valid JSON array.

    Study Material:
    {content}
    """

    try:
        response = generate_ai_response(prompt)
        schedule = extract_json(response)

        if not isinstance(schedule, list) or len(schedule) != 7:
            raise ValueError("Invalid 7-day schedule")

        required_fields = {
            "day",
            "day_name",
            "tasks",
            "focus_topic",
            "daily_goal",
            "tip"
        }

        if not all(
            isinstance(day, dict)
            and required_fields.issubset(day.keys())
            and isinstance(day["tasks"], list)
            for day in schedule
        ):
            raise ValueError("Invalid schedule structure")

        return schedule

    except Exception as error:
        print("Study schedule generation error:", error)
        return []
