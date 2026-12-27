# Sumit K C — Personal Portfolio

Live Demo: [sumitkc74.com.np](https://sumitkc74.com.np/) (also available on [sumitkc.netlify.app](https://sumitkc.netlify.app/))

A responsive, accessible, and performance-optimized personal portfolio showcasing full-stack projects, teaching experience, and technical skills. Built entirely with vanilla web technologies for fast load times and clean delivery.

---

## Highlights

- **Fast & Lightweight:** Zero build tools or heavy JavaScript bundles; loads instantly with optimized Google Fonts preconnecting.
- **Accessibility (a11y):** Screen-reader accessible buttons, explicit `aria-label` tags, skip-to-content navigation, and high-contrast WCAG AA compliant colors.
- **SEO & Social Sharing:** Comprehensive OpenGraph tags, JSON-LD Schema structured data, dynamic progress tracking, and sitemap support.
- **Project depth:** Featured project cards and a visible project grid, expandable screenshots in a lightbox, and dedicated technical case studies for Learn to Drive, CarePolicyGuard and Parallax-Eval covering architecture, database design, testing and engineering decisions.
- **Security-First:** Hardened HTTP response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).

---

## Built With

- **HTML5:** Semantic markup, Schema.org JSON-LD
- **CSS3:** Custom properties (CSS variables), CSS Grid, Flexbox, media queries for responsive layouts
- **JavaScript (ES6+):** Intersection Observer API for stat animations, Clipboard API for direct link sharing, screenshot lightbox, robot FAQ chat
- **Deployment:** Netlify with automated edge distribution

---

## Project Structure

```text
.
|-- images/                  # Backgrounds, logos, favicons, badges, and social preview
|-- _headers                 # Netlify HTTP security and cache headers
|-- index.html               # Main site markup and styles (featured cards + project grid)
|-- main.js                  # Interactions, lightbox, and accessibility handlers
|-- case-study.css           # Shared stylesheet for case studies and the article
|-- learn-to-drive-case-study.html      # Technical case study
|-- carepolicyguard-case-study.html     # Technical case study
|-- parallax-eval-case-study.html       # Technical case study
|-- article-evidence-verification.html  # Technical article
|-- game.html / game.js      # Portfolio Quest game
|-- README.md                # Project documentation
|-- robots.txt               # Search engine crawler directives
|-- sitemap.xml              # Search engine sitemap
`-- Sumit_KC_Resume.pdf       # Embeddable/downloadable PDF resume
```

---

## Local Development

No package installations, node dependencies, or build commands required.

1. **Clone the repository:**
```bash
git clone https://github.com/Sumitkc74/portfolio.git
cd portfolio
```

2. **Run locally:**
* Double-click `index.html` to open directly in any browser, or
* Use VS Code **Live Server**, or run a local Python HTTP server:

```bash
python -m http.server 8000
```

---

## Contact & Connect

* **Website:** [sumitkc74.com.np](https://sumitkc74.com.np/)
* **LinkedIn:** [linkedin.com/in/sumitkc74](https://www.linkedin.com/in/sumitkc74/)
* **GitHub:** [github.com/Sumitkc74](https://github.com/Sumitkc74)
* **Email:** [sumitkc74@gmail.com](mailto:sumitkc74@gmail.com)
