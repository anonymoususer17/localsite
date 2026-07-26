to start. run this
cloudflared tunnel run my-flask-tunnel

then this:
waitress-serve --host 127.0.0.1 --port 5000 --call flaskr:create_app