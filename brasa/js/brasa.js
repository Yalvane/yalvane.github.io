(() => {
  'use strict';

  const { dishes, gallery, socials, whatsapp } = globalThis.brasaContent;
  const { reservationLink, deliveryLink } = globalThis.brasaReservations;
  const find = (selector, root = document) => root.querySelector(selector);
  const icon = (name) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    svg.classList.add('icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#icon-' + name);
    svg.append(use);
    return svg;
  };
  const text = (tag, value, className) => {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    return element;
  };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const reservation = reservationLink(whatsapp);

  function makePhoto(photo, sizes, priority = 'lazy') {
    const image = document.createElement('img');
    image.width = photo.width;
    image.height = photo.height;
    image.alt = photo.alt;
    image.decoding = 'async';
    image.loading = priority;
    if (priority === 'eager') image.fetchPriority = 'high';
    if (photo.position) image.style.setProperty('--photo-position', photo.position);
    if (photo.srcset) {
      image.sizes = sizes;
      image.srcset = photo.srcset;
    }
    image.src = photo.src;
    return image;
  }

  function initHero() {
    const visual = find('[data-hero-visual]');
    const video = find('.hero-motion', visual);
    const control = find('[data-video-control]', visual);
    let inView = false;
    let paused = false;

    video.muted = true;
    video.autoplay = !reducedMotion.matches;

    function setControl(wantsPause) {
      control.setAttribute('aria-label', wantsPause ? 'Reproducir video' : 'Pausar video');
      find('use', control).setAttribute('href', wantsPause ? '#icon-play' : '#icon-pause');
    }

    function sync() {
      const shouldPlay = inView && !paused && !reducedMotion.matches && !document.hidden;
      video.autoplay = shouldPlay;
      if (shouldPlay) {
        video.play().catch((error) => {
          if (error.name !== 'NotAllowedError') return;
          paused = true;
          setControl(true);
          control.hidden = false;
        });
      } else {
        video.pause();
      }
    }

    video.addEventListener('playing', () => {
      visual.classList.add('is-playing');
      control.hidden = false;
    });
    video.addEventListener('error', () => {
      visual.classList.remove('is-playing');
      control.hidden = true;
    });
    control.addEventListener('click', () => {
      paused = !paused;
      setControl(paused);
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.2;
      sync();
    }, { threshold: 0.2 });
    observer.observe(visual);
    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) visual.classList.remove('is-playing');
      sync();
    });
  }

  function initNavigation() {
    const header = find('[data-header]');
    const nav = find('#navegacion');
    const toggle = find('.nav-toggle');
    const breakpoint = matchMedia('(max-width: 790px)');
    const links = [...nav.querySelectorAll('a')];
    const setMenu = (open) => {
      toggle.hidden = !breakpoint.matches;
      toggle.setAttribute('aria-expanded', String(open));
      find('.sr-only', toggle).textContent = open ? 'Cerrar menú' : 'Abrir menú';
      nav.hidden = breakpoint.matches && !open;
    };
    const setActive = (id) => {
      for (const link of links) {
        if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
    setMenu(false);
    breakpoint.addEventListener('change', () => setMenu(false));
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (!link) return;
      setActive(link.hash.slice(1));
      if (breakpoint.matches) setMenu(false);
    });
    document.addEventListener('click', (event) => {
      if (breakpoint.matches && !header.contains(event.target)) setMenu(false);
    });
    header.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener('hashchange', () => {
      if (links.some((link) => link.hash === location.hash)) setActive(location.hash.slice(1));
    });

    const heroSection = find('#inicio');
    const sentinel = document.createElement('div');
    sentinel.className = 'nav-sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    heroSection.prepend(sentinel);
    const headerObserver = new IntersectionObserver(([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    });
    headerObserver.observe(sentinel);

    const sectionObserver = new IntersectionObserver((entries) => {
      const current = entries.find((entry) => entry.isIntersecting);
      if (current) setActive(current.target.id);
    }, { rootMargin: '-22% 0px -72% 0px' });
    for (const link of links) sectionObserver.observe(find(link.hash));

    const footer = find('#contacto');
    const footerObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setActive(footer.id);
    }, { threshold: 0.5 });
    footerObserver.observe(footer);
  }

  function initSocials() {
    const dock = find('[data-social-dock]');
    const toggle = find('.social-toggle', dock);
    const rail = find('[data-social-rail]');
    const footer = find('[data-footer-socials]');
    const whatsappContact = reservation.example ? '' : reservation.url;
    let hasExample = false;
    for (const social of socials) {
      const official = social.icon === 'whatsapp' ? whatsappContact : social.url;
      const label = official ? social.name : social.name + ' (ejemplo)';
      const link = document.createElement('a');
      link.href = official || social.example;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', label + ', se abre en otra pestaña');
      footer.append(link.cloneNode());
      footer.lastElementChild.textContent = label;
      link.className = 'social-link';
      const tooltip = text('span', label, 'tooltip');
      tooltip.setAttribute('aria-hidden', 'true');
      link.append(icon(social.icon), tooltip);
      rail.append(link);
      hasExample ||= !official;
    }
    function setOpen(open) {
      rail.inert = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Ocultar redes sociales' : 'Mostrar redes sociales');
      find('use', toggle).setAttribute('href', open ? '#icon-close' : '#icon-share');
      dock.classList.toggle('is-open', open);
    }

    toggle.addEventListener('click', () => setOpen(rail.inert));
    dock.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !rail.inert) {
        setOpen(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (!rail.inert && !dock.contains(event.target)) setOpen(false);
    });
    dock.hidden = false;
    find('#aviso-redes').hidden = !hasExample;
  }

  function initDialogs() {
    for (const dialog of document.querySelectorAll('dialog')) {
      find('[data-close]', dialog).addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) dialog.close();
      });
    }
  }

  function initDishes() {
    const container = find('[data-dishes]');
    const features = find('[data-specialties]');
    const template = find('#dish-template');
    const dialog = find('#dish-dialog');
    const dialogMedia = find('[data-dish-dialog-media]');
    const cards = [];
    const priceFormatter = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 2 });

    function makePrice(price) {
      const line = text('p', '', 'dish-price');
      if (!price) {
        line.textContent = 'Precio por confirmar';
        return line;
      }
      const amount = priceFormatter.format(price.amount);
      const display = price.maximum ? amount + '–' + priceFormatter.format(price.maximum) : amount;
      line.append(text('strong', 'Bs ' + display), text('span', price.label ?? 'Precio referencial'));
      return line;
    }

    function showDetails(dish, photo, trigger) {
      find('#dish-dialog-title').textContent = dish.name;
      const priceDetails = find('[data-dish-price]');
      priceDetails.replaceChildren(makePrice(dish.price));
      if (dish.price) {
        const [label, url] = dish.price.source;
        const source = text('a', label);
        source.href = url;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        priceDetails.append(text('p', dish.price.note, 'price-note'), source);
      }
      find('[data-dish-context]').textContent = dish.context;
      find('[data-dish-ingredients]').textContent = dish.ingredients;
      find('[data-dish-sides]').textContent = dish.sides;
      find('[data-dish-preparation]').textContent = dish.preparation;
      dialogMedia.hidden = !photo;
      dialogMedia.replaceChildren();
      const dialogSources = find('[data-dish-sources]');
      dialogSources.replaceChildren();
      for (const [label, url] of dish.sources) {
        const source = text('a', label);
        source.href = url;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        dialogSources.append(source);
      }
      const origin = photo && find('img', trigger.closest('article'));
      if (photo) dialogMedia.append(makePhoto(photo, '(max-width: 720px) 90vw, 680px', 'eager'));
      dialog.showModal();
      if (origin && !reducedMotion.matches) {
        const from = origin.getBoundingClientRect();
        const to = dialogMedia.getBoundingClientRect();
        const dx = Math.max(-22, Math.min(22, (from.x - to.x) * 0.12));
        const dy = Math.max(-22, Math.min(22, (from.y - to.y) * 0.12));
        dialogMedia.animate([
          { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(.97)', opacity: .45 },
          { transform: 'none', opacity: 1 },
        ], { duration: 280, easing: 'cubic-bezier(.23, 1, .32, 1)' });
      }
    }

    function addSpecialty(dish, photo) {
      const feature = document.createElement('article');
      feature.className = 'specialty';
      feature.dataset.reveal = '';
      const media = document.createElement('div');
      media.className = 'specialty-media';
      media.dataset.reveal = '';
      if (photo) media.append(makePhoto(photo, '(max-width: 740px) 88vw, min(44vw, 34rem)'));
      else media.append(text('span', dish.specialty.word, 'specialty-word'));
      const copy = document.createElement('div');
      copy.className = 'specialty-copy';
      const action = text('button', 'Conocer el plato', 'text-link');
      action.type = 'button';
      action.append(icon('arrow'));
      action.addEventListener('click', () => showDetails(dish, photo, action));
      copy.append(text('h3', dish.specialty.heading), text('p', dish.specialty.text), makePrice(dish.price), action);
      feature.append(media, copy);
      features.append(feature);
    }

    const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
    for (const [index, dish] of dishes.entries()) {
      const photo = gallery.find((entry) => entry?.dishId === dish.id);
      const card = template.content.firstElementChild.cloneNode(true);
      card.style.setProperty('--reveal-delay', (index % 3) * 55 + 'ms');
      find('[data-dish-mark]', card).textContent = dish.label ?? (dish.heritage ? 'Patrimonio gastronómico de Oruro' : 'Cocina orureña');
      find('[data-dish-name]', card).textContent = dish.name;
      find('[data-dish-description]', card).textContent = dish.description;
      find('[data-card-ingredients]', card).textContent = dish.ingredients;
      if (photo) {
        const media = find('[data-dish-media]', card);
        media.hidden = false;
        media.dataset.reveal = '';
        media.append(makePhoto(photo, '(max-width: 640px) 90vw, (max-width: 900px) 44vw, 29vw'));
      }
      const button = find('[data-discover]', card);
      find('.dish-actions', card).prepend(makePrice(dish.price));
      button.setAttribute('aria-label', 'Descubrir plato: ' + dish.name);
      button.addEventListener('click', () => showDetails(dish, photo, button));
      cards.push({ card, searchText: normalize([dish.name, dish.description, dish.ingredients].join(' ')) });
      container.append(card);
      if (dish.specialty) addSpecialty(dish, photo);
    }
    find('[data-search-box]').hidden = false;
    find('[data-search]').addEventListener('input', (event) => {
      const terms = normalize(event.target.value).split(/\s+/);
      let count = 0;
      for (const { card, searchText } of cards) {
        card.hidden = !terms.every((term) => searchText.includes(term));
        if (!card.hidden) count++;
      }
      find('[data-results]').textContent = count === 1 ? '1 plato encontrado' : count + ' platos encontrados';
      find('[data-empty]').hidden = count > 0;
    });
  }

  function initGallery() {
    const grid = find('[data-gallery]');
    const lightbox = find('#lightbox');
    const previous = find('[data-previous]', lightbox);
    const next = find('[data-next]', lightbox);
    const photos = gallery.filter(Boolean);
    let activeIndex = 0;
    let swipeStart;

    function showPhoto(newIndex) {
      activeIndex = (newIndex + photos.length) % photos.length;
      const photo = photos[activeIndex];
      find('[data-lightbox-image]').replaceChildren(makePhoto(photo, '(max-width: 1060px) 94vw, 1000px', 'eager'));
      find('[data-lightbox-caption]').textContent = (activeIndex + 1) + ' / ' + photos.length + ' · ' + photo.alt;
    }

    for (const [index, photo] of gallery.entries()) {
      if (!photo) {
        const placeholder = text('div', '', 'gallery-slot');
        placeholder.append(icon('image'), text('span', 'Foto ' + (index + 1) + ' pendiente'));
        grid.append(placeholder);
        continue;
      }
      const button = text('button', '', 'gallery-photo');
      button.type = 'button';
      button.dataset.reveal = '';
      button.style.setProperty('--reveal-delay', (index % 3) * 55 + 'ms');
      button.setAttribute('aria-label', 'Ampliar: ' + photo.alt);
      const mobileSize = index === 0 ? '90vw' : '45vw';
      const desktopSize = index < 3 ? '44vw' : '22vw';
      button.append(makePhoto(photo, '(max-width: 640px) ' + mobileSize + ', ' + desktopSize));
      button.addEventListener('click', () => {
        showPhoto(photos.indexOf(photo));
        lightbox.showModal();
      });
      grid.append(button);
    }
    if (photos.length === gallery.length) find('[data-gallery-note]').hidden = true;
    previous.hidden = next.hidden = photos.length < 2;
    if (photos.length < 2) return;
    previous.addEventListener('click', () => showPhoto(activeIndex - 1));
    next.addEventListener('click', () => showPhoto(activeIndex + 1));
    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') showPhoto(activeIndex - 1);
      if (event.key === 'ArrowRight') showPhoto(activeIndex + 1);
    });
    const imageFrame = find('[data-lightbox-image]');
    imageFrame.addEventListener('touchstart', (event) => {
      swipeStart = event.changedTouches[0];
    }, { passive: true });
    imageFrame.addEventListener('touchend', (event) => {
      if (!swipeStart) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - swipeStart.clientX;
      const dy = end.clientY - swipeStart.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) showPhoto(activeIndex - Math.sign(dx));
      swipeStart = undefined;
    }, { passive: true });
    imageFrame.addEventListener('touchcancel', () => { swipeStart = undefined; });
  }

  function initRequests() {
    const example = find('#whatsapp-ejemplo');
    const delivery = deliveryLink(whatsapp);
    example.hidden = !reservation.example;
    const buttons = document.querySelectorAll('[data-reserve-whatsapp], [data-delivery-whatsapp]');
    for (const button of buttons) {
      button.href = button.hasAttribute('data-delivery-whatsapp') ? delivery.url : reservation.url;
      if (reservation.example) button.setAttribute('aria-describedby', example.id);
    }
  }

  function initMotion() {
    document.documentElement.classList.add('m-enter');
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting || entry.intersectionRatio === 0) {
          entry.target.classList.toggle('is-visible', entry.isIntersecting);
        }
      }
    }, { threshold: [0, 0.12] });
    document.querySelectorAll('[data-reveal]').forEach((element) => reveal.observe(element));
  }

  initHero();
  initNavigation();
  initSocials();
  initDialogs();
  initDishes();
  initGallery();
  initRequests();
  initMotion();
})();
