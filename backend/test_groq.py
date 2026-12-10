
from groq_service import generate_ai_response

try:
    response = generate_ai_response(
        "Explain what Artificial Intelligence is "
        "in exactly three simple sentences."
    )

    print("\n========== GROQ CONNECTION SUCCESSFUL ==========")
    print(response)
    print("================================================")

except Exception as error:
    print("\nGROQ CONNECTION FAILED")
    print(error)
