# Ximanta — On Record

A cassette-themed developer portfolio by Ximanta. It brings together 12 Android, web, automation, and developer-tool projects, with a six-second Three.js opening. There’s a video fallback when WebGL is unavailable and a still image for visitors who prefer reduced motion.

**[Open the live site](https://realximanta.github.io/ximanta-on-record/)** · [Ximanta’s main portfolio](https://www.ximanta.xyz)

## Run locally

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000`. No dependency installation or build step is needed.

- `index.html`: page content and projects
- `style.css`: visual layout and typography
- `app.js`: intro playback and project filters
- `media/`: cassette model, artwork, and fallback film
- `vendor/`: bundled Three.js runtime and its license

GitHub Pages serves the root of `main` directly. The site's sitemap is at [sitemap.xml](https://realximanta.github.io/ximanta-on-record/sitemap.xml). Crawlers read `robots.txt` at the hostname root; submit the project sitemap directly in Search Console for the site's URL prefix.

## License

The original site code is [MIT licensed](LICENSE). The Ximanta branding, project artwork, cassette model, and fallback film are not covered by that grant. Third-party project names and marks belong to their respective owners. Three.js is included under its [own MIT license](vendor/THREE-LICENSE.txt).
