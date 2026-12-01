# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Τι είναι το project

Στατικό site επαγγελματικού web design portfolio. Ενότητες στη σελίδα: Hero, Επιλεγμένα Έργα (πρώτο έργο: gaskamaterou.gr), Υπηρεσίες, Φόρμα Επικοινωνίας. Το περιεχόμενο είναι στα ελληνικά (`<html lang="el">`).

## Κανόνες (υποχρεωτικοί)

1. **Μόνο static HTML/CSS/JS, χωρίς βαριά frameworks.** Χωρίς React/Vue/Tailwind build, χωρίς bundler, χωρίς `package.json` και χωρίς βήμα build. Το repo γίνεται deploy αυτούσιο στο **Cloudflare Pages** (build command: κενό, output directory: `/`). Η JS να είναι λίγη vanilla, με `defer`, και η σελίδα να λειτουργεί και χωρίς αυτήν. Προτιμάμε system fonts και καθόλου εξωτερικά scripts.
2. **Mobile-first responsive.** Τα βασικά styles γράφονται για κινητό και μεγαλώνουν μόνο με `@media (min-width: ...)`, όχι με `max-width`. Κάθε αλλαγή layout ελέγχεται σε **375px** (κινητό) και **1440px** (desktop): χωρίς οριζόντιο scroll και με αναγνώσιμο κείμενο.
3. **Ονόματα αρχείων και φακέλων αυστηρά με πεζούς λατινικούς χαρακτήρες** (lowercase a–z, 0–9, `-`), χωρίς ελληνικά, κενά ή κεφαλαία. Π.χ. `images/projects/gaskamaterou.webp`, όχι `Images/Γάσκα Ματέρου.PNG`. Οι Linux servers κάνουν διάκριση πεζών/κεφαλαίων, οπότε κάθε `src`/`href` πρέπει να ταιριάζει ακριβώς με το όνομα του αρχείου.
4. **Πλήρες SEO σε κάθε σελίδα HTML:** μοναδικά `<title>` και `meta description`, `canonical`, `robots`, `theme-color`, Open Graph (`og:title`, `og:description`, `og:type`, `og:url`, `og:image` με **απόλυτο URL**, `og:image:width=1200`, `og:image:height=630`, `og:locale=el_GR`), Twitter card `summary_large_image`, JSON-LD όπου ταιριάζει. Η εικόνα OG είναι ακριβώς **1200×630**. Το favicon είναι **τετράγωνο**: `images/favicon.svg` και ως εφεδρικό το `images/apple-touch-icon.png` (180×180).

## Δομή

- `index.html`: η μοναδική σελίδα. Τα sections έχουν `id` (`#hero`, `#erga`, `#ypiresies`, `#epikoinonia`) που χρησιμοποιούνται ως anchors στο μενού.
- `style.css`: όλα τα styles. Τα χρώματα, τα κενά και τα πλάτη ορίζονται ως custom properties στο `:root`. Breakpoints: `48rem` (768px) και `75rem` (1200px).
- `script.js`: μενού για κινητό, τρέχον έτος στο footer και υποβολή της φόρμας.
- `images/`: favicon, εικόνα OG και `images/projects/` για screenshots έργων (`.webp`, πλάτος ~1200px, με `width`/`height` και `loading="lazy"` στο `<img>`).

## Φόρμα επικοινωνίας

Δεν υπάρχει backend. Η φόρμα στέλνει στο endpoint του attribute `data-endpoint` (π.χ. Formspree ή μια Cloudflare Pages Function στο `functions/api/contact.js`). Όσο το attribute είναι κενό, το `script.js` ανοίγει `mailto:` προς τη διεύθυνση του `data-email`.

## Placeholders προς αντικατάσταση

Στο `index.html` υπάρχουν τα `https://www.example.gr/` (domain), `hello@example.gr` (email) και «Το Όνομά Σου». Όταν αλλάζει το domain, ενημερώνονται μαζί τα `canonical`, `og:url`, `og:image` και JSON-LD.

## Τοπικός έλεγχος

Δεν χρειάζεται build. Για να σερβίρεις το site τοπικά:

```powershell
python -m http.server 8080
```
