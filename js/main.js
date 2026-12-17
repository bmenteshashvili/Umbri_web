/* ============================================
   UMBRI — Main JavaScript
   ============================================ */

(function () {
  'use strict';

  // ---------- Smoke ----------
  // Slow, soft puffs drifting upward. Drawn at half resolution for speed.
  (function () {
    var smokeCanvas = document.getElementById('smoke-canvas');
    if (!smokeCanvas) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var sctx = smokeCanvas.getContext('2d');
    var SCALE = 0.5;
    var isSmall = window.innerWidth < 768;
    var PUFFS = isSmall ? 6 : 10;
    var W, H;

    function resizeSmoke() {
      W = smokeCanvas.width  = Math.round(window.innerWidth  * SCALE);
      H = smokeCanvas.height = Math.round(window.innerHeight * SCALE);
    }
    resizeSmoke();
    window.addEventListener('resize', resizeSmoke);

    // Build one soft, cloudy sprite and reuse it for every puff
    var sprite = document.createElement('canvas');
    sprite.width = sprite.height = 256;
    var g = sprite.getContext('2d');
    for (var k = 0; k < 14; k++) {
      var cx = 128 + (Math.random() - 0.5) * 90;
      var cy = 128 + (Math.random() - 0.5) * 90;
      var r  = 40 + Math.random() * 60;
      var grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, 'rgba(190, 196, 204, 0.10)');
      grad.addColorStop(1, 'rgba(190, 196, 204, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }

    function makePuff(initial) {
      var size = (Math.random() * 1.2 + 0.8) * Math.max(W, H) * 0.4;
      return {
        x: Math.random() * W,
        y: initial ? Math.random() * H : H + size * 0.3,
        size: size,
        vx: (Math.random() - 0.5) * 0.12,
        vy: -(Math.random() * 0.18 + 0.06),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.0015,
        life: initial ? Math.random() * 1500 : 0,
        maxLife: Math.random() * 1500 + 1500,
        maxAlpha: Math.random() * 0.25 + 0.15
      };
    }

    var puffs = [];
    for (var n = 0; n < PUFFS; n++) puffs.push(makePuff(true));

    function drawSmoke() {
      sctx.clearRect(0, 0, W, H);
      for (var i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        var t = p.life / p.maxLife;
        if (t >= 1 || p.y < -p.size) { puffs[i] = makePuff(false); continue; }
        // fade in, hold, fade out
        var a = t < 0.2 ? t / 0.2 : (t > 0.75 ? (1 - t) / 0.25 : 1);
        sctx.globalAlpha = a * p.maxAlpha;
        sctx.save();
        sctx.translate(p.x, p.y);
        sctx.rotate(p.rot);
        sctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
        sctx.restore();
      }
      sctx.globalAlpha = 1;
      requestAnimationFrame(drawSmoke);
    }
    drawSmoke();
  })();

  // ---------- Film scratches ----------
  var canvas = document.getElementById('dust-canvas');
  var ctx = canvas.getContext('2d');
  var scratches = [];
  var scratchCount = 12;
  // Scratch colour comes from the theme (--scratch-rgb in style.css)
  var scratchRGB = getComputedStyle(document.documentElement).getPropertyValue('--scratch-rgb').trim() || '30, 30, 30';

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function createScratch() {
    var isVertical = Math.random() > 0.15; // mostly vertical like old film
    return {
      x: Math.random() * canvas.width,
      y: -canvas.height * Math.random(),
      length: Math.random() * 250 + 80,
      width: Math.random() * 0.8 + 0.2,
      speed: Math.random() * 0.4 + 0.15,
      opacity: 0,
      maxOpacity: Math.random() * 0.18 + 0.04,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: Math.random() * 0.008 + 0.003,
      drift: (Math.random() - 0.5) * 0.15,
      angle: isVertical ? (Math.random() - 0.5) * 0.06 : (Math.random() - 0.5) * 0.3,
      life: 0,
      maxLife: Math.random() * 600 + 200
    };
  }

  for (var i = 0; i < scratchCount; i++) {
    var s = createScratch();
    s.life = Math.random() * s.maxLife; // stagger starts
    scratches.push(s);
  }

  function animateScratches() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < scratches.length; i++) {
      var s = scratches[i];

      s.life++;
      s.x += s.drift;
      s.y += s.speed;
      s.phase += s.phaseSpeed;

      // Fade in and out over life
      var lifePct = s.life / s.maxLife;
      if (lifePct < 0.15) {
        s.opacity = s.maxOpacity * (lifePct / 0.15);
      } else if (lifePct > 0.8) {
        s.opacity = s.maxOpacity * ((1 - lifePct) / 0.2);
      } else {
        s.opacity = s.maxOpacity;
      }

      // Flicker
      var flicker = 0.7 + 0.3 * Math.sin(s.phase);
      var alpha = s.opacity * flicker;

      // Reset when done
      if (s.life >= s.maxLife) {
        scratches[i] = createScratch();
        continue;
      }

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, s.length);
      ctx.strokeStyle = 'rgba(' + scratchRGB + ', ' + alpha + ')';
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    requestAnimationFrame(animateScratches);
  }

  animateScratches();

  // ---------- Navbar scroll effect ----------
  const navbar = document.getElementById('navbar');
  const heroSection = document.getElementById('hero');
  var lastScrollY = window.scrollY;

  function onScroll() {
    var currentY = window.scrollY;
    if (currentY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    // Hide on scroll down, show on scroll up
    if (currentY > lastScrollY && currentY > 80) {
      navbar.classList.add('hidden');
    } else {
      navbar.classList.remove('hidden');
    }
    lastScrollY = currentY;
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  // Show navbar when mouse moves near top of viewport
  document.addEventListener('mousemove', function (e) {
    if (e.clientY < 60) {
      navbar.classList.remove('hidden');
    }
  });

  // ---------- Mobile nav toggle ----------
  const navToggle = document.querySelector('.nav-toggle');
  const allNavLinks = document.querySelectorAll('.nav-links');

  navToggle.addEventListener('click', function () {
    navToggle.classList.toggle('open');
    allNavLinks.forEach(function (ul) { ul.classList.toggle('open'); });
  });

  // Close mobile nav on link click
  allNavLinks.forEach(function (ul) {
    ul.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        navToggle.classList.remove('open');
        allNavLinks.forEach(function (u) { u.classList.remove('open'); });
      });
    });
  });

  // ---------- Active nav link on scroll ----------
  const sections = document.querySelectorAll('section[id]');
  const navItems = document.querySelectorAll('.nav-links a');

  function highlightNav() {
    var scrollPos = window.scrollY + 120;

    sections.forEach(function (section) {
      var top = section.offsetTop;
      var height = section.offsetHeight;
      var id = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navItems.forEach(function (item) {
          item.classList.remove('active');
          if (item.getAttribute('href') === '#' + id) {
            item.classList.add('active');
          }
        });
      }
    });
  }

  window.addEventListener('scroll', highlightNav, { passive: true });

  // ---------- Scroll-reveal animations ----------
  var fadeTargets = document.querySelectorAll(
    '.video-card, .yt-actions, .gallery-carousel, .ig-cta, .show-item, .contact-wrapper, .music-card, .spotify-actions, .spotify-cta'
  );

  fadeTargets.forEach(function (el) {
    el.classList.add('fade-in');
  });

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  fadeTargets.forEach(function (el) {
    observer.observe(el);
  });

  // ---------- Gallery carousel ----------
  var track = document.getElementById('carousel-track');
  var prevBtn = document.getElementById('gallery-prev');
  var nextBtn = document.getElementById('gallery-next');
  var carouselPos = 0;

  // Handle missing images — show placeholder, hide broken img
  var allSlides = document.querySelectorAll('.carousel-slide');
  allSlides.forEach(function (slide) {
    var img = slide.querySelector('img');
    img.addEventListener('load', function () {
      slide.classList.add('has-image');
    });
    img.addEventListener('error', function () {
      img.style.display = 'none';
    });
  });

  var slides = allSlides;

  function getSlidesPerView() {
    var wrapper = document.querySelector('.carousel-track-wrapper');
    var slideW = slides.length ? slides[0].offsetWidth + 16 : 236;
    return Math.max(1, Math.floor(wrapper.offsetWidth / slideW));
  }

  function getSlideWidth() {
    if (slides.length === 0) return 0;
    return slides[0].offsetWidth + 16; // slide width + gap
  }

  function updateCarousel() {
    var perView = getSlidesPerView();
    var maxPos = Math.max(0, slides.length - perView);
    if (carouselPos > maxPos) carouselPos = maxPos;
    if (carouselPos < 0) carouselPos = 0;

    if (slides.length === 0) {
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      return;
    }

    var offset = carouselPos * getSlideWidth();
    track.style.transform = 'translateX(-' + offset + 'px)';
    prevBtn.disabled = carouselPos <= 0;
    nextBtn.disabled = carouselPos >= maxPos;
  }

  prevBtn.addEventListener('click', function () {
    carouselPos--;
    updateCarousel();
  });

  nextBtn.addEventListener('click', function () {
    carouselPos++;
    updateCarousel();
  });

  window.addEventListener('resize', function () {
    updateCarousel();
  });

  // Delay initial update so broken images get hidden first
  updateCarousel();
  setTimeout(updateCarousel, 500);

  // Touch swipe for gallery carousel
  var galleryWrapper = document.querySelector('.carousel-track-wrapper');
  var galleryTouchX = 0;
  galleryWrapper.addEventListener('touchstart', function (e) {
    galleryTouchX = e.touches[0].clientX;
  }, { passive: true });
  galleryWrapper.addEventListener('touchend', function (e) {
    var delta = e.changedTouches[0].clientX - galleryTouchX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) { carouselPos++; } else { carouselPos--; }
      updateCarousel();
    }
  }, { passive: true });

  // ---------- Gallery lightbox ----------
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var currentIndex = 0;

  function openLightbox(index) {
    currentIndex = index;
    var img = slides[index].querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  }

  function prevImage() {
    currentIndex = (currentIndex - 1 + slides.length) % slides.length;
    var img = slides[currentIndex].querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
  }

  function nextImage() {
    currentIndex = (currentIndex + 1) % slides.length;
    var img = slides[currentIndex].querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
  }

  slides.forEach(function (slide) {
    slide.addEventListener('click', function () {
      var index = parseInt(slide.getAttribute('data-index'), 10);
      openLightbox(index);
    });
  });

  document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
  document.querySelector('.lightbox-prev').addEventListener('click', prevImage);
  document.querySelector('.lightbox-next').addEventListener('click', nextImage);

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') prevImage();
    if (e.key === 'ArrowRight') nextImage();
  });

  // ---------- Video carousel ----------
  var videoTrack   = document.getElementById('video-track');
  var videoPrevBtn = document.getElementById('video-prev');
  var videoNextBtn = document.getElementById('video-next');
  var videoCards   = document.querySelectorAll('.video-card');
  var videoPos     = 0;

  function getVideoCardWidth() {
    return videoCards.length ? videoCards[0].offsetWidth + 20 : 480;
  }

  function getVideoPerView() {
    var wrapper = document.querySelector('.video-track-wrapper');
    return Math.max(1, Math.floor(wrapper.offsetWidth / getVideoCardWidth()));
  }

  function updateVideoCarousel() {
    var perView = getVideoPerView();
    var maxPos  = Math.max(0, videoCards.length - perView);
    if (videoPos > maxPos) videoPos = maxPos;
    if (videoPos < 0)      videoPos = 0;
    videoTrack.style.transform = 'translateX(-' + (videoPos * getVideoCardWidth()) + 'px)';
    videoPrevBtn.disabled = videoPos <= 0;
    videoNextBtn.disabled = videoPos >= maxPos;
  }

  videoPrevBtn.addEventListener('click', function () { videoPos--; updateVideoCarousel(); });
  videoNextBtn.addEventListener('click', function () { videoPos++; updateVideoCarousel(); });
  window.addEventListener('resize', updateVideoCarousel);
  updateVideoCarousel();

  // Touch swipe for video carousel
  var videoWrapper = document.querySelector('.video-track-wrapper');
  var videoTouchX = 0;
  videoWrapper.addEventListener('touchstart', function (e) {
    videoTouchX = e.touches[0].clientX;
  }, { passive: true });
  videoWrapper.addEventListener('touchend', function (e) {
    var delta = e.changedTouches[0].clientX - videoTouchX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) { videoPos++; } else { videoPos--; }
      updateVideoCarousel();
    }
  }, { passive: true });

  // ---------- News carousel ----------
  var newsTrack   = document.getElementById('news-track');
  var newsPrevBtn = document.getElementById('news-prev');
  var newsNextBtn = document.getElementById('news-next');
  var newsCards   = newsTrack.querySelectorAll('.news-card');
  var newsPos     = 0;

  function getNewsStep() {
    var gap = parseFloat(getComputedStyle(newsTrack).columnGap) || 0;
    return newsCards.length ? newsCards[0].offsetWidth + gap : 0;
  }

  function getNewsPerView() {
    var step = getNewsStep();
    if (!step) return 1;
    return Math.max(1, Math.round(newsTrack.parentElement.offsetWidth / step));
  }

  function updateNewsCarousel() {
    var maxPos = Math.max(0, newsCards.length - getNewsPerView());
    if (newsPos > maxPos) newsPos = maxPos;
    if (newsPos < 0)      newsPos = 0;
    newsTrack.style.transform = 'translateX(-' + (newsPos * getNewsStep()) + 'px)';
    newsPrevBtn.disabled = newsPos <= 0;
    newsNextBtn.disabled = newsPos >= maxPos;
  }

  newsPrevBtn.addEventListener('click', function () { newsPos--; updateNewsCarousel(); });
  newsNextBtn.addEventListener('click', function () { newsPos++; updateNewsCarousel(); });
  window.addEventListener('resize', updateNewsCarousel);
  updateNewsCarousel();

  // Touch swipe for news carousel
  var newsTouchX = 0;
  newsTrack.parentElement.addEventListener('touchstart', function (e) {
    newsTouchX = e.touches[0].clientX;
  }, { passive: true });
  newsTrack.parentElement.addEventListener('touchend', function (e) {
    var delta = e.changedTouches[0].clientX - newsTouchX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) { newsPos++; } else { newsPos--; }
      updateNewsCarousel();
    }
  }, { passive: true });

  // ---------- Video facades (click-to-embed) ----------
  document.querySelectorAll('.video-facade').forEach(function (facade) {
    facade.addEventListener('click', function () {
      var src = facade.getAttribute('data-src');
      var iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.frameBorder = '0';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      iframe.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;border:0;';
      facade.innerHTML = '';
      facade.appendChild(iframe);
      facade.classList.remove('video-facade');
    });
  });

  // ---------- Contact form ----------
  // TODO: replace the email below with your FormSubmit alias
  // (the random string FormSubmit gives you after confirming your email),
  // so your real address is not visible in the site's code.
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/bmenteshashvili@gmail.com';
  var form = document.getElementById('contact-form');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('.btn-submit');
    btn.textContent = 'Sending…';
    btn.disabled = true;

    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(form)
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        // FormSubmit returns success: "true" (string) or true when the message went through
        if (!data || String(data.success) !== 'true') {
          throw new Error((data && data.message) || 'Send failed');
        }
        btn.textContent = 'Message Sent!';
        btn.style.background = 'var(--accent)';
        btn.style.color = 'var(--bg-darkest)';
        form.reset();
        setTimeout(function () {
          btn.textContent = 'Send Message';
          btn.disabled = false;
          btn.style.background = '';
          btn.style.color = '';
        }, 3500);
      })
      .catch(function () {
        btn.textContent = 'Send Message';
        btn.disabled = false;
        alert('Something went wrong — please try again.');
      });
  });
})();
