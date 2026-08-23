# Local site

## Content folders

The following folders contain local content and are intentionally excluded from Git. Create and populate them manually on every machine or deployment:

- `files/` contains downloadable or browser-viewable documents. The current site expects `files/CV.pdf`, which is served at `/files/CV.pdf` and used by the CV page.
- `gifs/` contains the animated images scattered across the homepage background. The site discovers the files in this folder automatically and assigns them to the available background positions.
- `pix/` contains the Inspiration Derivation gallery images. Supported formats are JPG, JPEG, PNG, GIF, WebP, BMP, and AVIF. The site discovers every supported image automatically, randomizes their order on each request, and displays them in the gallery.
- `loading/` contains gallery loading-screen assets. The current gallery expects `loading/dpt_flat.png` and rotates it while the gallery images load and the mosaic is calculated.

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
