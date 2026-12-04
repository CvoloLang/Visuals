# 3.19 Embedded images

The `image` primitive places a raster image in an ordinary diagram. It never loads files or URLs during rendering: the author embeds a small PNG or JPEG thumbnail as a base64 data URL in `src`. The `alt` field describes the image for accessibility; `width` and `height` define the viewport.

## Illustrated cards

Images compose with ordinary `group`, `row`, `column`, `grid` and `canvas` layouts. Below are two original thumbnails created for this example. Click an image or activate it with Enter to inspect its description.

```diagram
{
  "title": "Illustrated cards",
  "body": {
    "kind": "row",
    "gap": 16,
    "children": [
      {
        "kind": "group",
        "title": "Forest",
        "width": 196,
        "children": [
          {
            "kind": "image",
            "id": "forest",
            "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=",
            "alt": "Forest landscape",
            "description": "Embedded PNG illustration, 48 × 32 pixels.",
            "width": 160,
            "height": 110,
            "fit": "cover"
          },
          {
            "kind": "text",
            "text": "PNG · 48 × 32",
            "style": {
              "fontSize": 12
            }
          }
        ]
      },
      {
        "kind": "group",
        "title": "Sunset",
        "width": 196,
        "children": [
          {
            "kind": "image",
            "id": "sunset",
            "src": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAAgADADASIAAhEBAxEB/8QAGwAAAgIDAQAAAAAAAAAAAAAAAAUGBwEDBAj/xAAwEAABAgMFBgUEAwAAAAAAAAABAgMABBEFBiExURIVQWOi4RQiMlJxByMkM2Ghwf/EABgBAAMBAQAAAAAAAAAAAAAAAAMEBgEC/8QAIBEAAQQABwEAAAAAAAAAAAAAAQACAxEEBRIUIVKhFf/aAAwDAQACEQMRAD8AuiCCFtp3hs2yJmWlpyZS25MGiR7R7laCuFf8BImQCeAqVMgCTQYmMqQpPqSR8iOqTQnZK6eatPiN60JcSUqGELun0uqkJ0tGktgggg6Kojey/UvZTbsnZziXp8EoUqlUsanQn+OBBrlQ1g44t5xTji1LWslSlKNSonMkwq31yOvtBvrkdfaKCLAvjFAJHfwdvCrOuJftVnKbsy03fxsEtPKP69EqPt0PD4yst2aU4nZA2Qc8c48zb65HX2iQSn1QtWTsVdlto0S2/t+dpHFINPih4Y04UVnyl73a2t5Wb7D3ZPhUxvlfqYbnDZ9kuKZ8O5916mKlpPpAPAEY65ZZu7q31l7wK8K+hMtOgVCNqqXcMSn+/LpxONKT31yOvtBvrkdfaDHLHFuml19CDt4V/9k=",
            "alt": "Sunset above hills",
            "description": "Embedded JPEG illustration, 48 × 32 pixels.",
            "width": 160,
            "height": 110,
            "fit": "cover"
          },
          {
            "kind": "text",
            "text": "JPEG · 48 × 32",
            "style": {
              "fontSize": 12
            }
          }
        ]
      }
    ]
  }
}
```

## Fitting modes

- `contain` preserves the aspect ratio and shows the entire image.
- `cover` preserves the aspect ratio, fills the viewport and crops the edges.
- `stretch` stretches to the specified dimensions.

Change the mode in the example. The viewport remains fixed; only fitting changes.

```diagram
{
  "title": "Image fitting",
  "controls": [
    {
      "kind": "steps",
      "id": "fit",
      "label": "Fit",
      "default": "contain",
      "options": [
        {
          "value": "contain",
          "label": "contain"
        },
        {
          "value": "cover",
          "label": "cover"
        },
        {
          "value": "stretch",
          "label": "stretch"
        }
      ]
    }
  ],
  "body": {
    "kind": "image",
    "id": "preview",
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=",
    "alt": "Forest landscape",
    "description": "Source image 48 × 32. Viewport 240 × 240.",
    "width": 240,
    "height": 240,
    "fit": {
      "$var": "fit"
    }
  }
}
```

## Preparation and limits

Save a small PNG or JPEG thumbnail, strip unnecessary metadata and generate the source string locally:

```sh
node -e "console.log('data:image/png;base64,' + require('node:fs').readFileSync('thumbnail.png').toString('base64'))"
```

For JPEG, change the MIME type and filename. Paste the output into `src`. Each binary image is at most 12,000 bytes and 1024 pixels per dimension. The existing 32,000-character materialized diagram limit also applies. Static PNG and baseline/progressive JPEG are supported. PNG accepts standard critical chunks and common uncompressed ancillary chunks; arbitrary metadata, APNG and SVG are rejected. Container validation does not replace compressed-pixel validation by the browser.

Image styles affect only the frame. `id` preserves identity during movement and resizing; `description` enables inspection. A declared action can be used instead of inspection. SVG and standalone HTML embed the same bytes and need no network access. Pixel morphing is not supported.
