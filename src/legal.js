// BUG-002 (v6.4.3): fills the contact address on privacy, terms and guidelines from config.js. Was inline; the CSP now blocks inline scripts.
(function(){var c=window.KINN_CONFIG||{};document.querySelectorAll('[data-c]').forEach(function(el){var v=c[el.getAttribute('data-c')];if(!v)return;if(el.tagName==='A'){el.href='mailto:'+v;}el.textContent=v;});})();
