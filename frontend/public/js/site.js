(() => {
 const body = document.querySelector('.wu-body');
 if (body) {
   const headings = [...body.querySelectorAll('h2')];
   if (headings.length && !document.querySelector('.article-contents')) {
     const contents = document.createElement('details');
     contents.className = 'article-contents';
     const summary = document.createElement('summary');
     summary.innerHTML = '<span class="contents-icon" aria-hidden="true">≡</span><span class="contents-title">On this page<span class="contents-subtitle">Jump to a section</span></span><span class="contents-count"></span><svg class="contents-chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
     summary.querySelector('.contents-count').textContent = headings.length + ' sections';
     contents.append(summary);
     const nav = document.createElement('nav');
     nav.setAttribute('aria-label', 'Article sections');
     const list = document.createElement('ol');
     const links = headings.map((heading, index) => {
       if (!heading.id) heading.id = 'section-' + (index + 1);
       const item = document.createElement('li');
       const link = document.createElement('a');
       const number = document.createElement('span');
       number.className = 'contents-number';
       number.setAttribute('aria-hidden', 'true');
       number.textContent = String(index + 1).padStart(2, '0');
       const label = document.createElement('span');
       label.textContent = heading.textContent.replace(/^\d+\s*[·.]\s*/, '');
       link.href = '#' + heading.id;
       link.append(number, label);
       link.addEventListener('click', () => {
         if (matchMedia('(max-width:640px)').matches) contents.open = false;
         heading.tabIndex = -1;
         heading.focus({ preventScroll: true });
       });
       item.append(link);
       list.append(item);
       return link;
     });
     nav.append(list);
     contents.append(nav);
     body.before(contents);
     const setCurrent = index => links.forEach((link, i) => {
       if (i === index) link.setAttribute('aria-current', 'location');
       else link.removeAttribute('aria-current');
     });
     setCurrent(0);
     if ('IntersectionObserver' in window) {
       const observer = new IntersectionObserver(entries => {
         const visible = entries.filter(entry => entry.isIntersecting)
           .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
         if (visible.length) setCurrent(headings.indexOf(visible[0].target));
       }, { rootMargin: '-10% 0px -60% 0px', threshold: 0 });
       headings.forEach(heading => observer.observe(heading));
     }
   }
 }
 const filters = document.querySelector('.wu-filter-panel');
 if (filters && matchMedia('(max-width:640px)').matches) {
   filters.open = new URLSearchParams(location.search).has('topic');
 }
 if (document.querySelector('.wu-article')) {
   const back = document.querySelector('.wu-back');
   if (back) back.href = '/writeups/';
   const navLinks = document.getElementById('navLinks');
   const explore = navLinks?.querySelector('a[href="/"], a[href="../../index.html"]');
   if (explore) {
     explore.textContent = 'Dashboard';
     const libraryItem = document.createElement('li');
     const libraryLink = document.createElement('a');
     libraryLink.href = '/writeups/';
     libraryLink.textContent = 'Writeups';
     libraryLink.addEventListener('click', closeMenu);
     libraryItem.append(libraryLink);
     explore.parentElement.after(libraryItem);
   }
   const author = navLinks?.querySelector('a[href="/portfolio/"], a[href="../../about.html"]');
   if (author) {
     author.href = '/author/';
     author.textContent = 'Author';
   }
   const portfolio = navLinks?.querySelector('a[href="/portfolio/#contact"], a[href="../../about.html#contact"]');
   if (portfolio) {
     portfolio.href = '/portfolio/';
     portfolio.textContent = 'Portfolio';
   }
   const footerLibrary = document.querySelector('.footer-links a[href="/"], .footer-links a[href="../../index.html"]');
   if (footerLibrary) footerLibrary.href = '/writeups/';
   const footerAuthor = document.querySelector('.footer-links a[href="/portfolio/"], .footer-links a[href="../../about.html"]');
   if (footerAuthor) footerAuthor.href = '/author/';
 }
})();
