/**
 * Venba Studio — react.js (Pure Vanilla JavaScript)
 * All interactive behaviour for the premium photography website.
 */

'use strict';

/* ─────────────────────────────────────────────────────────
   UTILITIES
   ───────────────────────────────────────────────────────── */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function debounce(fn, ms = 100) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/* ─────────────────────────────────────────────────────────
   LOADER
   ───────────────────────────────────────────────────────── */

(function initLoader() {
  const loader = $('#loader');
  if (!loader) return;

  document.body.classList.add('loading');

  // Hide loader after fill animation completes (2s) + short buffer
  const hideDelay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 2200;

  setTimeout(() => {
    loader.classList.add('hidden');
    document.body.classList.remove('loading');

    // Trigger hero entrance animations
    document.querySelector('.hero')?.classList.add('hero-animated');
  }, hideDelay);
})();


/* ─────────────────────────────────────────────────────────
   NAVBAR — sticky scroll + hamburger
   ───────────────────────────────────────────────────────── */

(function initNavbar() {
  const navbar = $('#navbar');
  const hamburger = $('#hamburger');
  const navMenu = $('#navMenu');
  const navLinks = $$('.navbar__link', navMenu);

  if (!navbar) return;

  // Sticky scroll
  const onScroll = debounce(() => {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }, 40);

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hamburger toggle
  function openMenu() {
    navMenu.classList.add('open');
    hamburger.classList.add('active');
    hamburger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    navMenu.classList.remove('open');
    hamburger.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', () => {
    const isOpen = navMenu.classList.contains('open');
    isOpen ? closeMenu() : openMenu();
  });

  // Close on nav link click
  navLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navMenu.classList.contains('open')) closeMenu();
  });

  // Active link highlight on scroll
  const sections = $$('section[id], div[id]');

  function updateActiveLink() {
    const scrollPos = window.scrollY + 100;

    sections.forEach(section => {
      if (!section.id) return;
      const top = section.offsetTop;
      const height = section.offsetHeight;

      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach(link => {
          link.classList.remove('active');
          if (link.getAttribute('data-nav') === section.id) {
            link.classList.add('active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', debounce(updateActiveLink, 80), { passive: true });
})();


/* ─────────────────────────────────────────────────────────
   SCROLL REVEAL (IntersectionObserver)
   ───────────────────────────────────────────────────────── */

(function initScrollReveal() {
  const elements = $$('.scroll-reveal');
  if (!elements.length) return;

  if (!window.IntersectionObserver) {
    // Fallback: just reveal everything
    elements.forEach(el => el.classList.add('revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  elements.forEach(el => observer.observe(el));
})();


/* ─────────────────────────────────────────────────────────
   ANIMATED COUNTERS (Stats Section)
   ───────────────────────────────────────────────────────── */

(function initCounters() {
  const statNumbers = $$('.stat-item__number[data-target]');
  if (!statNumbers.length) return;

  function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || '';
    const duration = 2000; // ms
    const step = 16; // ~60fps
    const totalSteps = duration / step;
    let currentStep = 0;

    // Easing function (ease-out quad)
    function easeOutQuad(t) {
      return t * (2 - t);
    }

    const timer = setInterval(() => {
      currentStep++;
      const progress = Math.min(currentStep / totalSteps, 1);
      const value = Math.round(easeOutQuad(progress) * target);

      // Format large numbers with commas
      el.textContent = value.toLocaleString('en-IN') + suffix;

      if (currentStep >= totalSteps) {
        clearInterval(timer);
        el.textContent = target.toLocaleString('en-IN') + suffix;
      }
    }, step);
  }

  if (!window.IntersectionObserver) {
    statNumbers.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.3 }
  );

  statNumbers.forEach(el => observer.observe(el));
})();


/* ─────────────────────────────────────────────────────────
   PORTFOLIO FILTERS + LIGHTBOX
   ───────────────────────────────────────────────────────── */

(function initPortfolio() {
  const filterBtns = $$('.filter-btn');
  const items = $$('.portfolio__item');
  const lightbox = $('#lightbox');
  const lightboxClose = $('#lightboxClose');
  const lightboxPrev = $('#lightboxPrev');
  const lightboxNext = $('#lightboxNext');
  const lightboxPlaceholder = $('#lightboxPlaceholder');
  const lightboxCaption = $('#lightboxCaption');

  // Lightbox data (categories matched to portfolio items)
  const lightboxData = [
    { emoji: '💍', caption: 'Wedding Portrait — Coimbatore 2024', color: '#1A1008' },
    { emoji: '👶', caption: 'Newborn Session — Salem 2024',       color: '#08101A' },
    { emoji: '🌼', caption: 'Yellow Bathing Ceremony — Madurai',  color: '#1A1A08' },
    { emoji: '🖼️', caption: 'Premium Frame Work — Chennai 2024',  color: '#100A1A' },
    { emoji: '💍', caption: 'Mehendi Morning — Tirupur 2023',     color: '#1A0808' },
    { emoji: '🎂', caption: 'Birthday Milestone — Coimbatore',    color: '#081A0A' },
    { emoji: '🌼', caption: 'Seemantham Ritual — Erode 2024',     color: '#1A1008' },
    { emoji: '🖼️', caption: 'Canvas Wall Art — Salem 2024',       color: '#1A1A08' },
  ];

  let currentLightbox = 0;

  /* ── Filters ── */
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.remove('filter-btn--active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('filter-btn--active');
      btn.setAttribute('aria-selected', 'true');

      const filter = btn.dataset.filter;

      items.forEach(item => {
        const category = item.dataset.category;
        if (filter === 'all' || category === filter) {
          item.classList.remove('hidden');
          // Re-trigger reveal
          setTimeout(() => item.style.opacity = '', 10);
        } else {
          item.classList.add('hidden');
        }
      });
    });
  });

  /* ── Lightbox open ── */
  function openLightbox(index) {
    currentLightbox = index;
    updateLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  function updateLightbox() {
    const data = lightboxData[currentLightbox];
    if (!data) return;
    lightboxPlaceholder.innerHTML = `<span style="font-size:5rem;">${data.emoji}</span>`;
    lightboxPlaceholder.style.background = `linear-gradient(135deg, ${data.color} 0%, #0A0A0A 100%)`;
    lightboxCaption.textContent = data.caption;
  }

  // Attach open handlers to expand buttons
  $$('.portfolio__expand').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const index = parseInt(btn.dataset.lightbox, 10);
      openLightbox(index);
    });
  });

  lightboxClose?.addEventListener('click', closeLightbox);

  lightboxPrev?.addEventListener('click', () => {
    currentLightbox = (currentLightbox - 1 + lightboxData.length) % lightboxData.length;
    updateLightbox();
  });

  lightboxNext?.addEventListener('click', () => {
    currentLightbox = (currentLightbox + 1) % lightboxData.length;
    updateLightbox();
  });

  // Close on backdrop click
  lightbox?.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });

  // Keyboard navigation
  document.addEventListener('keydown', e => {
    if (lightbox?.hidden) return;
    if (e.key === 'Escape')     closeLightbox();
    if (e.key === 'ArrowLeft')  { currentLightbox = (currentLightbox - 1 + lightboxData.length) % lightboxData.length; updateLightbox(); }
    if (e.key === 'ArrowRight') { currentLightbox = (currentLightbox + 1) % lightboxData.length; updateLightbox(); }
  });
})();


/* ─────────────────────────────────────────────────────────
   TESTIMONIALS SLIDER
   ───────────────────────────────────────────────────────── */

(function initTestimonials() {
  const track = $('#testimonialTrack');
  const prevBtn = $('#sliderPrev');
  const nextBtn = $('#sliderNext');
  const dotsContainer = $('#sliderDots');
  const cards = $$('.testimonial-card', track);

  if (!track || !cards.length) return;

  let currentIndex = 0;
  let autoplayTimer;
  let startX = 0;
  let isDragging = false;

  // Calculate visible cards based on viewport
  function getVisibleCount() {
    if (window.innerWidth <= 640)  return 1;
    if (window.innerWidth <= 1024) return 1.3;
    return 2.2;
  }

  // Build dots
  function buildDots() {
    dotsContainer.innerHTML = '';
    cards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'slider-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Go to review ${i + 1}`);
      dot.addEventListener('click', () => goTo(i));
      dotsContainer.appendChild(dot);
    });
  }

  function updateDots() {
    $$('.slider-dot', dotsContainer).forEach((dot, i) => {
      dot.classList.toggle('active', i === currentIndex);
    });
  }

  function updateCards() {
    cards.forEach((card, i) => {
      card.classList.toggle('active', i === currentIndex);
    });
  }

  function getOffset() {
    if (!cards[0]) return 0;
    const cardWidth = cards[0].offsetWidth;
    const gap = 24; // matches CSS gap
    return currentIndex * (cardWidth + gap);
  }

  function goTo(index) {
    currentIndex = Math.max(0, Math.min(index, cards.length - 1));
    track.style.transform = `translateX(-${getOffset()}px)`;
    updateDots();
    updateCards();
  }

  function next() { goTo((currentIndex + 1) % cards.length); }
  function prev() { goTo((currentIndex - 1 + cards.length) % cards.length); }

  prevBtn?.addEventListener('click', () => { prev(); resetAutoplay(); });
  nextBtn?.addEventListener('click', () => { next(); resetAutoplay(); });

  // Touch / drag support
  track.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX;
    isDragging = true;
  }, { passive: true });

  track.addEventListener('touchend', e => {
    if (!isDragging) return;
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) { diff > 0 ? next() : prev(); }
    isDragging = false;
    resetAutoplay();
  }, { passive: true });

  // Autoplay
  function startAutoplay() {
    autoplayTimer = setInterval(next, 5000);
  }

  function resetAutoplay() {
    clearInterval(autoplayTimer);
    startAutoplay();
  }

  // Pause on hover
  const sliderEl = $('#testimonialSlider');
  sliderEl?.addEventListener('mouseenter', () => clearInterval(autoplayTimer));
  sliderEl?.addEventListener('mouseleave', startAutoplay);

  // Resize handler
  window.addEventListener('resize', debounce(() => {
    track.style.transform = `translateX(-${getOffset()}px)`;
  }, 150));

  buildDots();
  updateCards();
  startAutoplay();
})();


/* ─────────────────────────────────────────────────────────
   CONTACT FORM VALIDATION
   ───────────────────────────────────────────────────────── */

(function initContactForm() {
  const form = $('#contactForm');
  if (!form) return;

  const fields = {
    name:    { el: $('#name', form),    error: $('#nameError', form),    validate: v => v.trim().length >= 2 ? '' : 'Please enter your full name.' },
    phone:   { el: $('#phone', form),   error: $('#phoneError', form),   validate: v => /^[+\d\s\-()]{8,15}$/.test(v.trim()) ? '' : 'Enter a valid phone number.' },
    service: { el: $('#service', form), error: $('#serviceError', form), validate: v => v ? '' : 'Please select a service.' },
  };

  const submitBtn = $('#submitBtn', form);
  const btnText = submitBtn?.querySelector('.btn__text');
  const btnLoader = submitBtn?.querySelector('.btn__loader');
  const formSuccess = $('#formSuccess', form);

  // Live validation on blur
  Object.values(fields).forEach(({ el, error, validate }) => {
    el?.addEventListener('blur', () => {
      const msg = validate(el.value);
      error.textContent = msg;
      el.classList.toggle('error', !!msg);
    });
    el?.addEventListener('input', () => {
      if (el.classList.contains('error')) {
        const msg = validate(el.value);
        error.textContent = msg;
        el.classList.toggle('error', !!msg);
      }
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();

    // Validate all required fields
    let isValid = true;

    Object.values(fields).forEach(({ el, error, validate }) => {
      const msg = validate(el.value);
      error.textContent = msg;
      el.classList.toggle('error', !!msg);
      if (msg) isValid = false;
    });

    if (!isValid) return;

    // Simulate async submission
    submitBtn.disabled = true;
    btnText.hidden = true;
    btnLoader.hidden = false;

    setTimeout(() => {
      submitBtn.disabled = false;
      btnText.hidden = false;
      btnLoader.hidden = true;

      formSuccess.hidden = false;
      form.reset();

      // Hide success after 5s
      setTimeout(() => { formSuccess.hidden = true; }, 5000);

      // Analytics event (if GA exists)
      if (typeof gtag === 'function') {
        gtag('event', 'form_submit', { event_category: 'Contact', event_label: 'Booking Enquiry' });
      }
    }, 1800);
  });
})();


/* ─────────────────────────────────────────────────────────
   BACK TO TOP BUTTON
   ───────────────────────────────────────────────────────── */

(function initBackToTop() {
  const btn = $('#backToTop');
  if (!btn) return;

  const onScroll = debounce(() => {
    btn.hidden = window.scrollY < 400;
  }, 80);

  window.addEventListener('scroll', onScroll, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();


/* ─────────────────────────────────────────────────────────
   FOOTER YEAR
   ───────────────────────────────────────────────────────── */

(function updateYear() {
  const el = $('#footerYear');
  if (el) el.textContent = new Date().getFullYear();
})();


/* ─────────────────────────────────────────────────────────
   SMOOTH SCROLL for anchor links
   ───────────────────────────────────────────────────────── */

(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;

      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();

      const navbarHeight = document.getElementById('navbar')?.offsetHeight || 70;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - navbarHeight;

      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    });
  });
})();


/* ─────────────────────────────────────────────────────────
   CURSOR GLOW on service cards (desktop only)
   ───────────────────────────────────────────────────────── */

(function initCardGlow() {
  if (window.matchMedia('(pointer: coarse)').matches) return; // skip on touch

  $$('.service-card').forEach(card => {
    const glow = card.querySelector('.service-card__glow');
    if (!glow) return;

    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      glow.style.left = `${x - 100}px`;
      glow.style.top  = `${y - 100}px`;
    });
  });
})();


/* ─────────────────────────────────────────────────────────
   PARALLAX — hero grain subtle shift on scroll
   ───────────────────────────────────────────────────────── */

(function initParallax() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const heroGrain = document.querySelector('.hero__grain');
  const heroBadge = document.querySelector('.hero__badge');

  function onScroll() {
    const scrolled = window.scrollY;
    if (heroGrain) {
      heroGrain.style.transform = `translate(${-scrolled * 0.02}px, ${scrolled * 0.04}px)`;
    }
    if (heroBadge) {
      heroBadge.style.transform = `translateY(${scrolled * 0.15}px) rotate(${scrolled * 0.05}deg)`;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
})();


/* ─────────────────────────────────────────────────────────
   PERFORMANCE: Lazy-load images on viewport entry
   (Ready for real images when added to portfolio items)
   ───────────────────────────────────────────────────────── */

(function initLazyImages() {
  if (!('IntersectionObserver' in window)) return;

  const lazyImgs = $$('img[data-src]');
  if (!lazyImgs.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
        observer.unobserve(img);
      }
    });
  }, { rootMargin: '200px 0px' });

  lazyImgs.forEach(img => observer.observe(img));
})();


/* ─────────────────────────────────────────────────────────
   HERO — staggered word-by-word animation on first load
   ───────────────────────────────────────────────────────── */

(function initHeroTextShimmer() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Add subtle shimmer to gold text after reveal
  const goldTitle = document.querySelector('.hero__title-line--gold em');
  if (!goldTitle) return;

  setTimeout(() => {
    goldTitle.style.backgroundImage = 'linear-gradient(90deg, #C9A84C 0%, #E8C87A 40%, #C9A84C 60%, #9A7A34 100%)';
    goldTitle.style.backgroundSize = '200% auto';
    goldTitle.style.webkitBackgroundClip = 'text';
    goldTitle.style.backgroundClip = 'text';
    goldTitle.style.webkitTextFillColor = 'transparent';
    goldTitle.style.animation = 'shimmer 4s linear infinite';
  }, 2500);

  // Inject shimmer keyframes
  const style = document.createElement('style');
  style.textContent = `@keyframes shimmer { from { background-position: 0% center; } to { background-position: 200% center; } }`;
  document.head.appendChild(style);
})();


/* ─────────────────────────────────────────────────────────
   NAV LINK ACTIVE STYLE (inject once)
   ───────────────────────────────────────────────────────── */

(function injectActiveNavStyle() {
  const style = document.createElement('style');
  style.textContent = `
    .navbar__link.active {
      color: var(--gold) !important;
    }
    .navbar__link.active::after {
      transform: scaleX(1) !important;
    }
  `;
  document.head.appendChild(style);
})();


/* ─────────────────────────────────────────────────────────
   WHATSAPP FAB — show after a brief delay
   ───────────────────────────────────────────────────────── */

(function initFabDelay() {
  const fab = $('#fabWhatsapp');
  if (!fab) return;

  fab.style.opacity = '0';
  fab.style.transform = 'translateY(20px)';
  fab.style.transition = 'opacity 0.5s ease, transform 0.5s ease';

  setTimeout(() => {
    fab.style.opacity = '1';
    fab.style.transform = 'translateY(0)';
  }, 3000);
})();


/* ─────────────────────────────────────────────────────────
   TOUCH SWIPE GESTURE UTILITY (for testimonials track)
   Already integrated in testimonials section above.
   Additional gesture handler for mobile drag on portfolio.
   ───────────────────────────────────────────────────────── */

// (portfolio uses filter tabs which work natively on touch — no additional swipe needed)


/* ─────────────────────────────────────────────────────────
   FOCUS TRAP for mobile navigation
   ───────────────────────────────────────────────────────── */

(function initFocusTrap() {
  const navMenu = $('#navMenu');
  if (!navMenu) return;

  document.addEventListener('keydown', e => {
    if (!navMenu.classList.contains('open') || e.key !== 'Tab') return;

    const focusable = [...navMenu.querySelectorAll(
      'a, button, [tabindex]:not([tabindex="-1"])'
    )].filter(el => !el.disabled);

    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  });
})();


/* ─────────────────────────────────────────────────────────
   INITIALISATION LOG (development)
   ───────────────────────────────────────────────────────── */

console.log(
  '%cVenba Studio%c — Website loaded ✦ Capturing Emotions Forever',
  'color:#C9A84C;font-family:Georgia,serif;font-size:14px;font-style:italic;font-weight:bold;',
  'color:#8A8070;font-size:11px;'
);
