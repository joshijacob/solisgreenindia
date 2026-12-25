/* Solis January campaign: portal notice, form checks and lead details.
   Load this file BEFORE script.min.js. */
(function () {
  'use strict';

  // Change false to true ONLY after someone has seen the PM Surya Ghar portal accepting applications.
  var PORTAL_OPEN = false;

  // From this time, pages stop saying "will reopen on 4 January" even if nobody has edited this file.
  var ANNOUNCED = Date.parse('2027-01-04T16:00:00+05:30');

  function portalState() {
    if (PORTAL_OPEN) return 'open';
    return Date.now() >= ANNOUNCED ? 'check' : 'before';
  }

  function showPortalState() {
    var state = portalState();
    document.querySelectorAll('[data-portal]').forEach(function (el) {
      el.hidden = el.getAttribute('data-portal').split(' ').indexOf(state) === -1;
    });
  }

  // "+91 98765 43210", "098765 43210" and "9876543210" all become 9876543210
  function cleanMobile(value) {
    var n = String(value || '').replace(/\D/g, '');
    if (n.length === 12 && n.indexOf('91') === 0) n = n.slice(2);
    if (n.length === 11 && n.charAt(0) === '0') n = n.slice(1);
    return n;
  }

  function isRealMobile(n) {
    if (!/^[6-9]\d{9}$/.test(n)) return false;
    if (/(\d)\1{6}/.test(n)) return false; // the same digit seven times in a row
    return ['9876543210', '9123456789', '9123456780'].indexOf(n) === -1;
  }

  function campaignForm(el) {
    return el && el.closest ? el.closest('form[data-campaign-form]') : null;
  }

  function showError(form, text) {
    var box = form.querySelector('.cf-error');
    if (box) { box.textContent = text; box.hidden = !text; }
  }

  function stop(e) { e.preventDefault(); e.stopImmediatePropagation(); }

  // Tidy the number before the site's own check sees it
  window.addEventListener('blur', function (e) {
    if (e.target && e.target.type === 'tel' && campaignForm(e.target)) {
      var n = cleanMobile(e.target.value);
      if (n.length === 10) e.target.value = n;
    }
  }, true);

  // Runs before the site's own form code, which then saves the lead as usual
  window.addEventListener('submit', function (e) {
    var form = campaignForm(e.target);
    if (!form) return;

    // Hidden box: people never see it, simple bots fill it in
    if (form.elements.company_site && form.elements.company_site.value) { stop(e); return; }

    var phone = form.elements.phone;
    var n = cleanMobile(phone.value);
    if (!isRealMobile(n)) {
      stop(e);
      showError(form, 'Please enter your own 10-digit mobile number, so we can call you.');
      phone.focus();
      return;
    }
    if (!form.elements.consent.checked) {
      stop(e);
      showError(form, 'Please tick the box so we may call or WhatsApp you.');
      return;
    }
    phone.value = n;
    showError(form, '');
    form.elements.message.value =
      'Owns the house: ' + form.elements.house_owner.value +
      ' | Monthly KSEB bill: ' + form.elements.kseb_bill.value +
      ' | Agreed to call/WhatsApp: Yes';
  }, true);

  // "Check my home" links from other pages should land on the form itself
  window.addEventListener('load', function () {
    if (window.location.hash !== '#check-my-home') return;
    setTimeout(function () {
      var target = document.getElementById('check-my-home');
      if (target && window.scrollY < 200) target.scrollIntoView({ behavior: 'instant', block: 'start' });
    }, 400);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showPortalState);
  else showPortalState();
})();
