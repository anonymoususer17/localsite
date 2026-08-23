# Local site

## Content folders

The `resources/` folder contains local content and is intentionally excluded from Git. Create and populate its subfolders manually on every machine or deployment:

- `resources/files/` contains downloadable or browser-viewable documents. The current site expects `resources/files/CV.pdf`, which is served at `/files/CV.pdf` and used by the CV page.
- `resources/gifs/` contains the animated images scattered across the homepage background. The site discovers the files automatically and assigns them to the available background positions.
- `resources/inspo/` supplies the Inspiration Derivation gallery.
- `resources/life/` supplies the Life Inspo gallery.
- `resources/loading/` contains gallery loading-screen assets. Both galleries expect `resources/loading/dpt_flat.png`, which rotates while their images load and the mosaic is calculated.

Both gallery folders support JPG, JPEG, PNG, GIF, WebP, BMP, and AVIF. Images are discovered automatically, shuffled on each request, packed into the responsive mosaic, and expandable when clicked.

Because these directories are ignored, their contents will not be included in commits or clones.

## Start the site

Start the Cloudflare tunnel:

```powershell
cloudflared tunnel run my-flask-tunnel
```

Then start Flask through Waitress:

```powershell
waitress-serve --host 127.0.0.1 --port 5000 --call flaskr:create_app
```
