// Builds town pages from a district data file.
//   node tools/town-pages/build.mjs tools/town-pages/pathanamthitta.json
// Writes solar-company-in-<district>/<town>/index.html for every town in the file.
// Edit the JSON (facts, FAQs, real projects), not the generated HTML.

import fs from 'fs';
import path from 'path';

const SITE = 'https://www.solisgreenindia.in';
const PHONE = '8301849474';
// Google Business Profile rating shown on every page. Update from the profile (last checked Dec 2026).
const GOOGLE_RATING = { value: '4.4', count: 143, url: 'https://search.google.com/local/reviews?placeid=ChIJh_tWHDglBjsRKhiGuV2BDU4' };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');

const dataFile = process.argv[2];
if (!dataFile) { console.error('Usage: node tools/town-pages/build.mjs <district>.json'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = o => JSON.stringify(o, null, 2).replace(/</g, '\\u003c');

// Typical on-grid prices (same as the district page). Subsidy: ₹30,000/kW for the first 2 kW, ₹18,000 for the 3rd, max ₹78,000.
const PRICES = [
  { kw: '1 kW', gross: '₹75,000', subsidy: '₹30,000', net: '₹45,000', units: '4–5', fit: 'Small homes, 100–150 units/month' },
  { kw: '2 kW', gross: '₹1,40,000', subsidy: '₹60,000', net: '₹80,000', units: '8–10', fit: 'Homes using 150–250 units/month' },
  { kw: '3 kW', gross: '₹1,95,000', subsidy: '₹78,000', net: '₹1,17,000', units: '12–15', fit: 'Most family homes, 250–400 units/month', popular: true, href: '/3kw-solar-system-kerala-price/' },
  { kw: '5 kW', gross: '₹3,10,000', subsidy: '₹78,000', net: '₹2,32,000', units: '20–25', fit: 'Larger homes with ACs or pumps', href: '/5kw-solar-system-kerala-price/' }
];

const business = {
  '@type': 'LocalBusiness', '@id': SITE + '/#business', name: 'Solis Green Energy Solutions', url: SITE + '/',
  telephone: '+91' + PHONE, image: SITE + '/images/logo/logo.png', priceRange: '₹₹',
  address: { '@type': 'PostalAddress', streetAddress: 'Mini Kristal Arcade, 264-1/39, Opposite St. George Orthodox Church, Muthoor Junction, MC Road', addressLocality: 'Thiruvalla', addressRegion: 'Kerala', postalCode: '689107', addressCountry: 'IN' }
};

function nearbyBlock(town, towns) {
  const d = data.districtSlug, dn = data.district;
  const others = [['pathanamthitta', 'Pathanamthitta'], ['kottayam', 'Kottayam'], ['alappuzha', 'Alappuzha'], ['kollam', 'Kollam']]
    .filter(([k]) => k !== d).map(([k, v]) => `<a href="/solar-company-in-${k}/">${v}</a>`).join(' · ');
  const sib = towns.filter(t => t.slug !== town.slug)
    .map(t => `      <li><a href="/solar-company-in-${d}/${t.slug}/">Solar company in ${esc(t.name)}</a></li>`).join('\n');
  return `<!-- nearby-towns:start -->
<section class="nearby-towns" aria-labelledby="nearby-towns-title">
  <div class="container">
    <h2 id="nearby-towns-title">Solar installation near ${esc(town.name)}</h2>
    <p>Our Thiruvalla team also installs rooftop solar across ${dn} district:</p>
    <ul>
${sib}
    </ul>
    <p class="nearby-towns-more"><a href="/solar-company-in-${d}/">All ${dn} district areas</a> · Other districts: ${others} · <a href="/cities/">All areas we serve</a></p>
  </div>
</section>
<!-- nearby-towns:end -->`;
}

function page(town, allTowns) {
  const d = data.districtSlug, dn = data.district;
  const url = `${SITE}/solar-company-in-${d}/${town.slug}/`;
  const hero = `/images/hero/town-hero-${town.hero || 1}.webp`;
  // Sibling list for links includes every town page in the district folder (generated or not).
  const service = { '@context': 'https://schema.org', '@type': 'Service', name: `Rooftop solar installation in ${town.name}`, serviceType: 'Rooftop solar installation', url, description: town.description,
    areaServed: { '@type': 'City', name: town.name, containedInPlace: { '@type': 'AdministrativeArea', name: `${dn} district, Kerala` } }, provider: business };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: `Solar Company in ${dn}`, item: `${SITE}/solar-company-in-${d}/` },
    { '@type': 'ListItem', position: 3, name: `Solar Company in ${town.name}`, item: url }] };
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: town.faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };

  // A town's own installations; otherwise the district's fallback list from the data file.
  const projects = town.projects && town.projects.length ? town.projects : null;
  const shown = projects || data.defaultProjects || [];
  const projectHtml = shown.map(p => `        <figure class="tp-project">
          <img src="${esc(p.image)}" alt="${esc(p.alt || p.title)}" loading="lazy" width="640" height="400">
          <figcaption><strong>${esc(p.title)}</strong>${(p.points || []).map(x => `<span>${esc(x)}</span>`).join('')}</figcaption>
        </figure>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <!-- Generated by tools/town-pages/build.mjs from ${path.basename(dataFile)}. Edit the data file, not this page. -->
  <title>${esc(town.title)}</title>
  <meta name="description" content="${esc(town.description)}">
  <link rel="canonical" href="${url}">
  <link rel="preload" as="image" href="${hero}" fetchpriority="high">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(town.title)}">
  <meta property="og:description" content="${esc(town.description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/images/hero/hero-image-${town.hero || 1}.webp">
  <meta name="twitter:card" content="summary_large_image">

  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-5C2D5BG9');</script>
  <!-- End Google Tag Manager -->

  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"></noscript>
  <style>.tp-hero{background:linear-gradient(rgba(0,0,0,.68),rgba(0,0,0,.68)),url('${hero}') center/cover no-repeat}</style>

<script type="application/ld+json">
${json(service)}
</script>
<script type="application/ld+json">
${json(crumbs)}
</script>
<script type="application/ld+json">
${json(faq)}
</script>
</head>
<body class="tp-page">
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-5C2D5BG9" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <div id="header-placeholder"></div>

  <main>
    <section class="tp-hero">
      <div class="container">
        <nav class="tp-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/solar-company-in-${d}/">${dn}</a> › <span>${esc(town.name)}</span></nav>
        <h1>Solar Company in ${esc(town.name)}</h1>
        <p class="tp-tagline">${esc(town.tagline)}</p>
        <div class="tp-cta">
          <a class="btn btn-primary" href="tel:+91${PHONE}"><i class="fas fa-phone"></i> Call ${PHONE.replace(/(\d{5})(\d{5})/, '$1 $2')}</a>
          <a class="btn btn-whatsapp" href="https://wa.me/91${PHONE}?text=${encodeURIComponent(`Hi, I'd like a solar quote for my home in ${town.name}.`)}" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> WhatsApp</a>
        </div>
        <ul class="tp-badges">
          <li><strong>Up to ₹78,000</strong> PM Surya Ghar subsidy</li>
          <li><strong>KSEB</strong> net metering handled</li>
          <li><strong>5-year</strong> free AMC</li>
          <li><a class="g-rating-link" href="${GOOGLE_RATING.url}" target="_blank" rel="noopener"><span class="g-star" aria-hidden="true">★</span> <strong>${GOOGLE_RATING.value}</strong> on Google · ${GOOGLE_RATING.count} reviews</a></li>
        </ul>
      </div>
    </section>

    <section class="tp-section">
      <div class="container tp-narrow">
        <h2>Rooftop solar in ${esc(town.name)}</h2>
${town.intro.map(p => `        <p>${esc(p)}</p>`).join('\n')}
      </div>
    </section>

    <section class="tp-section tp-alt">
      <div class="container">
        <h2>What we take care of in ${esc(town.name)}</h2>
        <div class="tp-cards">
${town.local.map(c => `          <div class="tp-card"><i class="fas ${esc(c.icon)}" aria-hidden="true"></i><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></div>`).join('\n')}
        </div>
      </div>
    </section>

    <section class="tp-section">
      <div class="container">
        <h2>Solar price in ${esc(town.name)} after subsidy</h2>
        <p class="tp-center">Typical on-grid prices for homes in ${dn} district. Your exact price depends on the roof, panels and inverter; we confirm it after a free site survey.</p>
        <div class="tp-table-wrap">
          <table class="tp-table">
            <thead><tr><th>System</th><th>Approx. price</th><th>Subsidy</th><th>Your cost</th><th>Units / day</th><th>Good for</th></tr></thead>
            <tbody>
${PRICES.map(r => `              <tr${r.popular ? ' class="tp-popular"' : ''}><td><strong>${r.href ? `<a href="${r.href}">${r.kw}</a>` : r.kw}</strong>${r.popular ? ' <span>Most chosen</span>' : ''}</td><td>${r.gross}</td><td>${r.subsidy}</td><td><strong>${r.net}</strong></td><td>${r.units}</td><td>${r.fit}</td></tr>`).join('\n')}
            </tbody>
          </table>
        </div>
        <p class="tp-small">PM Surya Ghar pays ₹30,000 per kW for the first 2 kW and ₹18,000 for the third kW, up to ₹78,000, directly to your bank account after KSEB inspection. Hybrid systems with a battery cost more.</p>
      </div>
    </section>

    <section class="tp-section tp-alt">
      <div class="container">
        <h2>How it works</h2>
        <ol class="tp-steps">
          <li><strong>Free site survey</strong><span>We check your roof, shade and last few KSEB bills in ${esc(town.name)}, and recommend a size.</span></li>
          <li><strong>Subsidy application</strong><span>We register your home on the PM Surya Ghar portal with your KSEB consumer number.</span></li>
          <li><strong>KSEB feasibility</strong><span>Your KSEB electrical section approves the connection. We follow it up.</span></li>
          <li><strong>Installation</strong><span>Our team installs the panels, inverter and safety equipment, usually in one to two days.</span></li>
          <li><strong>Net meter and subsidy</strong><span>KSEB fits the net meter and inspects; the subsidy is then paid to your bank account.</span></li>
        </ol>
      </div>
    </section>

    <section class="tp-section">
      <div class="container">
        <h2>${projects ? `Our installations in ${esc(town.name)}` : esc(data.defaultProjectsHeading || `Recent installations in ${dn} district`)}</h2>
        <div class="tp-projects">
${projectHtml}
        </div>
        <p class="tp-center"><a href="/projects/">See more of our solar projects</a></p>
      </div>
    </section>

    <section class="tp-section tp-alt">
      <div class="container tp-split">
        <div>
          <h2>Areas we cover around ${esc(town.name)}</h2>
          <p>Site visits and service from our Thiruvalla office across ${esc(town.name)} and nearby places, including:</p>
          <ul class="tp-areas">
${town.areas.map(a => `            <li>${esc(a)}</li>`).join('\n')}
          </ul>
        </div>
        <div class="tp-form">
          <h3>Get your ${esc(town.name)} solar quote</h3>
          <form class="quick-quote-form town-quote-form" id="${town.slug}QuoteForm">
            <input type="text" name="name" placeholder="Your name" autocomplete="name" required>
            <input type="tel" name="phone" placeholder="Phone number" autocomplete="tel" required>
            <input type="text" name="consumerNumber" placeholder="KSEB consumer no. (13 digits)*" required pattern="[0-9]{10,13}" inputmode="numeric" title="Please enter your 10 to 13 digit KSEB consumer number">
            <select name="location" required aria-label="Your area">
              <option value="">Your area</option>
${town.areas.map(a => `              <option value="${esc(a)}, ${dn}">${esc(a)}</option>`).join('\n')}
            </select>
            <select name="service" aria-label="System type">
              <option value="On-grid rooftop solar">On-grid rooftop solar</option>
              <option value="Hybrid solar with battery">Hybrid solar with battery</option>
              <option value="Not sure – advise me">Not sure – advise me</option>
            </select>
            <button type="submit" class="btn btn-primary">Get my free quote</button>
          </form>
        </div>
      </div>
    </section>

    <section class="tp-section">
      <div class="container tp-narrow">
        <h2>Questions from ${esc(town.name)} homeowners</h2>
${town.faqs.map(f => `        <details class="tp-faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n')}
      </div>
    </section>
  </main>

${nearbyBlock(town, allTowns)}

  <div id="footer-placeholder"></div>
  <script src="/script.js?v=11"></script>
</body>
</html>
`;
}

// Every town folder in the district (generated or hand-made) for the nearby links.
const distDir = path.join(ROOT, `solar-company-in-${data.districtSlug}`);
const nameOf = slug => (data.towns.find(t => t.slug === slug) || {}).name || slug.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
const allTowns = fs.readdirSync(distDir, { withFileTypes: true })
  .filter(e => e.isDirectory() && fs.existsSync(path.join(distDir, e.name, 'index.html')))
  .map(e => ({ slug: e.name, name: nameOf(e.name) })).sort((a, b) => a.slug.localeCompare(b.slug));

for (const town of data.towns) {
  const out = path.join(distDir, town.slug, 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page(town, allTowns));
  console.log('wrote', path.relative(ROOT, out));
}
