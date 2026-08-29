import os
import random
from . import db
from . import auth
from . import blog
from flask import Flask, render_template, send_from_directory


def create_app(test_config=None):
    app = Flask(__name__, instance_relative_config=True)
    app.config.from_mapping(
        SECRET_KEY='dev',
        DATABASE=os.path.join(app.instance_path, 'flaskr.sqlite'),
    )

    if test_config is None:
        app.config.from_pyfile('config.py', silent=True)
    else:
        app.config.from_mapping(test_config)

    os.makedirs(app.instance_path, exist_ok=True)

    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), os.pardir))
    resources_dir = os.path.join(project_root, 'resources')
    gifs_dir = os.path.join(resources_dir, 'gifs')
    files_dir = os.path.join(resources_dir, 'files')
    loading_dir = os.path.join(resources_dir, 'loading')
    inspiration_dir = os.path.join(resources_dir, 'inspo')
    life_dir = os.path.join(resources_dir, 'life')
    space_impact_dir = os.path.join(project_root, 'space-impact-web')

    def build_gif_layout():
        gif_names = sorted(os.listdir(gifs_dir))
        positions = [
            (8, 10, 130, -8),
            (22, 62, 150, 10),
            (18, 18, 120, 12),
            (40, 8, 160, -14),
            (57, 70, 140, 6),
            (54, 24, 180, -10),
            (70, 48, 120, 18),
            (11, 80, 110, -20),
            (33, 82, 140, 12),
            (68, 10, 130, 16),
            (48, 55, 160, -8),
            (76, 22, 110, 9),
            (26, 52, 150, -5),
            (60, 68, 125, 14),
            (12, 42, 115, 10),
            (82, 60, 120, -12),
        ]

        layout = []
        for idx, name in enumerate(gif_names[:len(positions)]):
            top, left, size, rotate = positions[idx]
            layout.append({
                'filename': name,
                'top': top,
                'left': left,
                'size': size,
                'rotate': rotate,
            })
        return layout

    @app.route('/')
    def home():
        gifs = build_gif_layout()
        return render_template('home.html', gifs=gifs)

    @app.route('/game/')
    def game_page():
        return render_template('game.html')

    @app.route('/dice/')
    def dice_page():
        return render_template('dice.html')

    @app.route('/space-impact-web/')
    def space_impact_page():
        return send_from_directory(space_impact_dir, 'index.html')

    @app.route('/space-impact-web/<path:filename>')
    def space_impact_asset(filename):
        return send_from_directory(space_impact_dir, filename)

    def gallery_images(directory):
        supported_extensions = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.avif'}
        images = [
            name for name in os.listdir(directory)
            if os.path.isfile(os.path.join(directory, name))
            and os.path.splitext(name)[1].lower() in supported_extensions
        ]
        random.shuffle(images)
        return images

    @app.route('/inspiration-derivation/')
    def inspiration_derivation_page():
        return render_template(
            'inspiration_derivation.html',
            title='Inspiration Derivation',
            images=gallery_images(inspiration_dir),
            image_endpoint='serve_inspiration_image',
        )

    @app.route('/life-inspo/')
    def life_inspo_page():
        return render_template(
            'inspiration_derivation.html',
            title='Life Inspo',
            images=gallery_images(life_dir),
            image_endpoint='serve_life_image',
        )

    @app.route('/inspo/<path:filename>')
    def serve_inspiration_image(filename):
        return send_from_directory(inspiration_dir, filename)

    @app.route('/life/<path:filename>')
    def serve_life_image(filename):
        return send_from_directory(life_dir, filename)

    @app.route('/loading/<path:filename>')
    def serve_loading_asset(filename):
        return send_from_directory(loading_dir, filename)

    @app.route('/cv')
    def cv_page():
        return render_template('cv.html')

    @app.route('/files/CV.pdf')
    def serve_cv():
        return send_from_directory(files_dir, 'CV.pdf', as_attachment=False)

    @app.route('/gifs/<path:filename>')
    def serve_gif(filename):
        return send_from_directory(gifs_dir, filename)

    db.init_app(app)
    app.register_blueprint(auth.bp, url_prefix='/auth')
    app.register_blueprint(blog.bp, url_prefix='/blog')

    return app
