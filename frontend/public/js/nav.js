function toggleMenu() {
 const links = document.getElementById('navLinks');
 const button = document.getElementById('hamburger');
 const navbar = document.getElementById('navbar');
 if (navbar && window.innerWidth > 760) {
  const collapsed = navbar.classList.toggle('nav-collapsed');
  try { localStorage.setItem('nav-collapsed', String(collapsed)); } catch (_) {}
  button.setAttribute('aria-expanded', String(!collapsed));
  button.setAttribute('aria-label', collapsed ? 'Expand navigation' : 'Minimize navigation');
  return;
 }
 const open = links.classList.toggle('open');
 button.setAttribute('aria-expanded', String(open));
 button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
(() => {
 const navbar = document.getElementById('navbar');
 const button = document.getElementById('hamburger');
 if (!navbar || !button || window.innerWidth <= 760) return;
 let collapsed = false;
 try { collapsed = localStorage.getItem('nav-collapsed') === 'true'; } catch (_) {}
 navbar.classList.toggle('nav-collapsed', collapsed);
 button.setAttribute('aria-expanded', String(!collapsed));
 button.setAttribute('aria-label', collapsed ? 'Expand navigation' : 'Minimize navigation');
})();
function closeMenu() {
 const links = document.getElementById('navLinks');
 if (links.classList.contains('open')) toggleMenu();
}
document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if(e.key === 'Escape') { closeMenu(); document.getElementById('hamburger').focus(); } });
window.addEventListener('resize', () => { if(innerWidth > 900) closeMenu(); });
