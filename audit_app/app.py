import os
import json
from flask import Flask, request, jsonify, render_template, Response, stream_with_context
import anthropic
from knowledge.aura_context import get_system_prompt, CATEGORIES

app = Flask(__name__)
client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))

# In-memory session store (use Redis/DB in production)
conversations = {}


@app.route("/")
def index():
    return render_template("index.html", categories=CATEGORIES)


@app.route("/api/categories")
def get_categories():
    return jsonify(CATEGORIES)


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json
    session_id = data.get("session_id", "default")
    category = data.get("category", "general")
    user_message = data.get("message", "")
    image_data = data.get("image_data")
    image_type = data.get("image_type", "image/jpeg")

    if session_id not in conversations:
        conversations[session_id] = {"category": category, "messages": []}

    # If category changed, start fresh context
    session = conversations[session_id]
    if session["category"] != category:
        session["category"] = category
        session["messages"] = []

    # Build content for this turn
    content = []
    if image_data:
        content.append({
            "type": "image",
            "source": {
                "type": "base64",
                "media_type": image_type,
                "data": image_data,
            }
        })
    if user_message:
        content.append({"type": "text", "text": user_message})

    if not content:
        return jsonify({"error": "No message or image provided"}), 400

    session["messages"].append({"role": "user", "content": content})

    system_prompt = get_system_prompt(category)

    def generate():
        full_response = ""
        try:
            with client.messages.stream(
                model="claude-opus-4-8",
                max_tokens=16000,
                thinking={"type": "adaptive"},
                system=system_prompt,
                messages=session["messages"],
            ) as stream:
                for text in stream.text_stream:
                    full_response += text
                    yield f"data: {json.dumps({'text': text})}\n\n"

            session["messages"].append({
                "role": "assistant",
                "content": full_response
            })
            yield f"data: {json.dumps({'done': True})}\n\n"

        except anthropic.APIError as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        }
    )


@app.route("/api/reset", methods=["POST"])
def reset():
    data = request.json
    session_id = data.get("session_id", "default")
    category = data.get("category", "general")
    conversations[session_id] = {"category": category, "messages": []}
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=False, host="0.0.0.0", port=port)
