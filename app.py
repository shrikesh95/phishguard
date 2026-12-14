
import os
from flask import Flask, render_template, request
from analyzer import analyze_url, analyze_email

app = Flask(__name__)

app.config["MAX_CONTENT_LENGTH"] = 16 * 1024

@app.route("/", methods=["GET", "POST"])
def home():

    result = None
    email_result = None

    if request.method == "POST":

        if "email" in request.form:
            email_text = request.form.get("email", "").strip()

            if email_text:
                email_result = analyze_email(email_text)
                email_text = ""

        else:
            url_text = request.form.get("url", "").strip()

            if url_text:
                result = analyze_url(url_text)
                url_text = ""

    return render_template(
        "index.html",
        result=result,
        email_result=email_result
    )


@app.after_request
def disable_cache(response):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="0.0.0.0", port=port, debug=debug)
