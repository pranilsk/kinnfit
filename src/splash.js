// BUG-002 (v6.4.3): if the app never starts, take the splash screen away after 9 s. Was inline; the CSP now blocks inline scripts.
setTimeout(function(){var s=document.getElementById('splash');if(s)s.remove();},9000);
