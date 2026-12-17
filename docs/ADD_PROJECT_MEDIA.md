# Adding Project Media & Live Links

This guide explains how to add screenshots, cover images, and deployed live URLs to your portfolio projects.

## 1. Folder Names per Project

Each project reads its images from a dedicated folder under `public/images/projects/<slug>/` matching its exact slug:

| Project            | Folder Path                                  | Device Frame |
| ------------------ | -------------------------------------------- | ------------ |
| ChatPDF            | `public/images/projects/chatpdf/`            | Laptop       |
| Nova               | `public/images/projects/nova/`               | Phone        |
| Basho by Shivangi  | `public/images/projects/basho-by-shivangi/`  | Laptop       |
| Testimonial Studio | `public/images/projects/testimonial-studio/` | Laptop       |

> Keep the folder name lowercase with hyphens (`^[a-z0-9-]+$`). Folders with uppercase letters or dots are ignored.

## 2. File Naming & Limits

- Supported formats: `.webp`, `.png`, `.jpg`, `.jpeg`, `.avif` (case-insensitive). Dotfiles (such as `.gitkeep`) and non-image files are ignored.
- **Cover image**: Name your primary image `01.webp` (recommended) or `cover.webp` (`cover.*` always sorts first, followed by natural numeric order such as `01.webp`, `02.webp`, `03.webp`).
- **Maximum**: Up to **6 images** per project. Any additional files beyond the first 6 sorted files are skipped.

## 3. Recommended Sizes & Compression

- **Laptop projects** (`chatpdf`, `basho-by-shivangi`, `testimonial-studio`): **`1600×1000`** WebP (16:10 aspect ratio), quality **80**, under **250 KB**.
- **Mobile app screenshots** (`nova`): **`1080×2340`** WebP (9:19.5 aspect ratio), quality **80**, under **250 KB**.
- Files larger than **600 KB** will trigger a size warning when generating the media manifest.

### Converting & Compressing with Squoosh

1. Open [squoosh.app](https://squoosh.app) in your browser and drop in your screenshot.
2. Enable **Resize** on the right panel if needed (`1600×1000` for laptop previews, `1080×2340` for mobile screenshots).
3. Under **Compress**, choose **WebP** and set **Quality** to **80**.
4. Confirm the output file size is under **250 KB** (adjust quality slightly to 75–80 if needed), then download and save it into the project's folder as `01.webp`, `02.webp`, etc.

## 4. Privacy & Security Checklist Before Saving Screenshots

Before committing or adding any screenshot, inspect it carefully and **blur, crop, or redact**:

- API keys, auth tokens, `.env` contents, or database connection strings
- Personal data, real user records, private admin emails, or customer details
- Personal email addresses or private contact details (unless intentionally public)
- Internal URLs, local credentials, or payment test/live secrets

## 5. Adding a Deployed Live Link

To show a **Live** button for a project, open `src/data/projects.ts` and replace `liveUrl: null` for that project with the real `https://` URL:

```ts
liveUrl: "https://your-live-project-domain.vercel.app",
```

(Any placeholder text such as `your-`, `example`, or `todo`, or non-HTTP(S) schemes like `javascript:`, are automatically ignored by `getUsableUrl`.)

## 6. Regenerating the Manifest

The media manifest (`src/data/mediaManifest.generated.ts`) is generated at build/dev startup via `predev` and `prebuild`. After adding, renaming, or removing images in `public/images/projects/`:

- **Restart the dev server** (`npm run dev`), or
- Run `npm run gen:media` manually so the updated file list is picked up immediately.
