from flask import Flask, render_template


def create_app():
    app = Flask(__name__, template_folder="templates", static_folder="static")

    @app.route("/")
    def home():
        return render_template("home.html")

    @app.route("/project1")
    def project1():
        return render_template("project1.html")

    return app


app = create_app()
