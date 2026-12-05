const offer = document.querySelector('#sc-home-offer');

document.querySelector('[data-home-offer]').addEventListener('click', (event) => {
  event.preventDefault();
  offer.showModal();
});

offer.querySelector('.sc-home-offer-close').addEventListener('click', () => offer.close());
offer.querySelector('form').addEventListener('submit', (event) => {
  event.preventDefault();
  event.currentTarget.reset();
  offer.querySelector('[role="status"]').textContent = 'Preview complete. No request was sent.';
});

const heroSlides = document.querySelector('.sc-home-hero-slides');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function rotateHomepageHero() {
  if (!heroSlides || reducedMotion.matches) return;
  const photos = [
    ['chimney-inspection-branded.jpg', '54% 32%'],
    ['flashing-repair-branded.jpg', '48% 39%'],
    ['chimney-sweeping-branded.jpg', '45% 36%'],
    ['masonry-repair-branded.jpg', '48% 40%'],
    ['leak-assessment.webp', '53% 44%'],
    ['fireplace-repair.jpg', '51% 45%'],
    ['animal-nest-removal-branded.jpg', '55% 42%'],
  ];
  const slides = photos.map(([filename, position]) => {
    const image = new Image();
    image.alt = '';
    image.decoding = 'async';
    image.style.objectPosition = position;
    return { image, filename };
  });

  function preload(index) {
    const slide = slides[index];
    if (!slide || slide.image.hasAttribute('src')) return;
    slide.image.src = 'assets/images/homepage-photos/' + slide.filename;
    heroSlides.append(slide.image);
  }

  preload(0);

  let index = 0;
  let current;
  setInterval(() => {
    if (document.hidden || reducedMotion.matches) return;
    const next = slides[index]?.image;
    if (next && !next.complete) return;
    index = (index + 1) % (slides.length + 1);
    preload(index);
    if (next && !next.naturalWidth) return;
    current?.classList.remove('is-current');
    next?.classList.add('is-current');
    current = next;
  }, 3000);
}
if (document.readyState === 'complete') rotateHomepageHero();
else window.addEventListener('load', rotateHomepageHero, { once: true });
