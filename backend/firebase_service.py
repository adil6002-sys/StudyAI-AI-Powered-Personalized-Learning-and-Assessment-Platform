
import os
import json
import uuid
from datetime import datetime, timezone

import firebase_admin
from firebase_admin import credentials, firestore


# Firebase initialization
db = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SERVICE_ACCOUNT_FILE = os.environ.get(
    "FIREBASE_CREDENTIALS",
    "/etc/secrets/serviceAccountKey.json"
)

LOCAL_DB_FILE = os.path.join(BASE_DIR, "local_db.json")

# Collections containing user-specific StudyAI data
USER_DATA_COLLECTIONS = [
    "materials",
    "summaries",
    "flashcards",
    "quizzes",
    "quiz_results",
    "schedules"
]


try:
    if not firebase_admin._apps:
        if os.path.exists(SERVICE_ACCOUNT_FILE):
            cred = credentials.Certificate(SERVICE_ACCOUNT_FILE)
            firebase_admin.initialize_app(cred)

    if firebase_admin._apps:
        db = firestore.client()

except Exception as e:
    print("Firebase unavailable. Using local JSON storage:", e)


# Local JSON storage
def load_local_db():
    if not os.path.exists(LOCAL_DB_FILE):
        return {}

    try:
        with open(LOCAL_DB_FILE, "r", encoding="utf-8") as file:
            return json.load(file)
    except (json.JSONDecodeError, OSError):
        return {}


def save_local_db(data):
    with open(LOCAL_DB_FILE, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4, ensure_ascii=False, default=str)


# Save data
def save_data(collection, data, document_id=None):
    document_id = document_id or str(uuid.uuid4())

    record = {
        **data,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    if db is not None:
        try:
            db.collection(collection).document(document_id).set(record)
            return document_id
        except Exception as e:
            print("Firestore save failed:", e)

    local_data = load_local_db()
    local_data.setdefault(collection, {})
    local_data[collection][document_id] = record
    save_local_db(local_data)

    return document_id


# Get one document
def get_data(collection, document_id):
    if db is not None:
        try:
            doc = db.collection(collection).document(document_id).get()
            if doc.exists:
                return doc.to_dict()
        except Exception as e:
            print("Firestore read failed:", e)

    local_data = load_local_db()
    return local_data.get(collection, {}).get(document_id)


# Get all documents
def get_all_data(collection, user_id=None):
    if db is not None:
        try:
            query = db.collection(collection)

            if user_id:
                query = query.where("user_id", "==", user_id)

            return [
                {"id": doc.id, **doc.to_dict()}
                for doc in query.stream()
            ]
        except Exception as e:
            print("Firestore query failed:", e)

    local_data = load_local_db()
    records = local_data.get(collection, {})

    results = []

    for document_id, record in records.items():
        if user_id is None or record.get("user_id") == user_id:
            results.append({"id": document_id, **record})

    return results


# Update document
def update_data(collection, document_id, updates):
    if db is not None:
        try:
            db.collection(collection).document(document_id).update(updates)
            return True
        except Exception as e:
            print("Firestore update failed:", e)

    local_data = load_local_db()

    if document_id not in local_data.get(collection, {}):
        return False

    local_data[collection][document_id].update(updates)
    save_local_db(local_data)

    return True


# Delete all data belonging to one user
def delete_user_data(user_id):
    if not user_id:
        raise ValueError("A valid user ID is required.")

    deleted_counts = {}

    # Delete matching Firestore documents
    if db is not None:
        for collection in USER_DATA_COLLECTIONS:
            try:
                query = db.collection(collection).where(
                    "user_id", "==", user_id
                )

                deleted_count = 0

                for document in query.stream():
                    # Extra ownership check before deletion
                    if document.to_dict().get("user_id") == user_id:
                        document.reference.delete()
                        deleted_count += 1

                deleted_counts[collection] = deleted_count

            except Exception as e:
                raise RuntimeError(
                    f"Could not delete user data from {collection}: {e}"
                )

    # Also remove matching records from local JSON storage
    local_data = load_local_db()
    local_changed = False

    for collection in USER_DATA_COLLECTIONS:
        records = local_data.get(collection, {})
        deleted_count = 0

        for document_id, record in list(records.items()):
            if record.get("user_id") == user_id:
                del records[document_id]
                deleted_count += 1
                local_changed = True

        deleted_counts[collection] = (
            deleted_counts.get(collection, 0) + deleted_count
        )

    if local_changed:
        try:
            save_local_db(local_data)
        except Exception as e:
            raise RuntimeError(
                f"Could not update local user data: {e}"
            )

    return deleted_counts
