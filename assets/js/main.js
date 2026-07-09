/* v1781178173933 */
/* oc1781174970 */
/* ==========================================================
   OC Refresh — main.js
   Mobile menu · FAQ accordion · Form validation · Animations
   ========================================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* ── Mobile Menu ── */
  const menuBtn  = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', function () {
      const isOpen = mobileMenu.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen);
      const iconMenu  = menuBtn.querySelector('.icon-menu');
      const iconClose = menuBtn.querySelector('.icon-close');
      if (iconMenu)  iconMenu.classList.toggle('hidden', isOpen);
      if (iconClose) iconClose.classList.toggle('hidden', !isOpen);
    });
  }

  /* ── FAQ Accordion ── */
  document.querySelectorAll('.faq-question').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const answer  = btn.nextElementSibling;
      const icon    = btn.querySelector('.faq-icon');
      const isOpen  = answer.classList.contains('open');

      document.querySelectorAll('.faq-answer.open').forEach(function (a) {
        a.classList.remove('open');
        const prevIcon = a.previousElementSibling.querySelector('.faq-icon');
        if (prevIcon) prevIcon.classList.remove('open');
      });

      if (!isOpen) {
        answer.classList.add('open');
        if (icon) icon.classList.add('open');
      }
    });
  });

  /* ── Form Validation & Submission (Netlify Forms) ── */
  document.querySelectorAll('form[data-netlify]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let valid = true;

      form.querySelectorAll('.field-error').forEach(function(el) { el.remove(); });
      form.querySelectorAll('.form-input').forEach(function(el) { el.classList.remove('border-red-500'); });

      form.querySelectorAll('[required]').forEach(function (field) {
        if (!field.value.trim()) {
          valid = false;
          field.classList.add('border-red-500');
          var err = document.createElement('p');
          err.className = 'field-error text-red-500 text-sm mt-1';
          err.textContent = 'This field is required.';
          field.parentNode.appendChild(err);
        }
      });

      var emailField = form.querySelector('[type="email"]');
      if (emailField && emailField.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailField.value)) {
        valid = false;
        emailField.classList.add('border-red-500');
        var err2 = document.createElement('p');
        err2.className = 'field-error text-red-500 text-sm mt-1';
        err2.textContent = 'Please enter a valid email address.';
        emailField.parentNode.appendChild(err2);
      }

      var phoneField = form.querySelector('[type="tel"]');
      if (phoneField && phoneField.value && !/^[\d\s\-\(\)\+]{7,}$/.test(phoneField.value)) {
        valid = false;
        phoneField.classList.add('border-red-500');
        var err3 = document.createElement('p');
        err3.className = 'field-error text-red-500 text-sm mt-1';
        err3.textContent = 'Please enter a valid phone number.';
        phoneField.parentNode.appendChild(err3);
      }

      if (valid) {
        var btn = form.querySelector('[type="submit"]');
        if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }

        var formData = new FormData(form);
        fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(formData).toString()
        })
        .then(function (res) {
          if (res.ok) {
            form.innerHTML = '<div class="text-center py-10"><svg class="mx-auto mb-4" width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#00B8CC" opacity="0.12"/><path d="M18 28l7 7 13-13" stroke="#00B8CC" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><h3 class="text-xl font-bold text-navy mb-2">Request Received!</h3><p class="text-slate-600">We\'ll call you back within 30 minutes during business hours. For faster service, call <a href="tel:+16265902579" class="text-teal font-semibold">(626) 590-2579</a>.</p></div>';
          } else {
            if (btn) { btn.disabled = false; btn.textContent = 'Submit Request'; }
            alert('Something went wrong. Please call us at (626) 590-2579.');
          }
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = 'Submit Request'; }
          alert('Network error. Please call us at (626) 590-2579.');
        });
      }
    });
  });

  /* ── Sticky Header Shadow ── */
  var header = document.querySelector('header');
  if (header) {
    window.addEventListener('scroll', function () {
      header.classList.toggle('shadow-lg', window.scrollY > 10);
    }, { passive: true });
  }

  /* ── Scroll Fade-Up Animations ── */
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('animate-fadeup');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('[data-animate]').forEach(function (el) { observer.observe(el); });

  /* ── Before & After Sliders ── */
  document.querySelectorAll('[data-ba]').forEach(function (slider) {
    var after   = slider.querySelector('.ba-after-img');
    var divider = slider.querySelector('.ba-divider');
    var handle  = slider.querySelector('.ba-handle');
    var dragging = false;

    function setPos(clientX) {
      var rect = slider.getBoundingClientRect();
      var pct  = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
      after.style.clipPath  = 'inset(0 0 0 ' + pct + '%)';
      divider.style.left    = pct + '%';
      handle.style.left     = pct + '%';
    }

    slider.addEventListener('mousedown',  function (e) { dragging = true; setPos(e.clientX); });
    window.addEventListener('mousemove',  function (e) { if (dragging) setPos(e.clientX); });
    window.addEventListener('mouseup',    function () { dragging = false; });
    slider.addEventListener('touchstart', function (e) { dragging = true; setPos(e.touches[0].clientX); }, { passive: true });
    window.addEventListener('touchmove',  function (e) { if (dragging) setPos(e.touches[0].clientX); }, { passive: true });
    window.addEventListener('touchend',   function () { dragging = false; });
  });

  /* ── Phone click tracking ── */
  document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (typeof gtag !== 'undefined') {
        gtag('event', 'phone_call', { event_category: 'Lead', event_label: 'Click to Call' });
      }
    });
  });

});
