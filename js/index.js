 //КНОПКИ НОВИНИ І ОБРАТИ КНИГУ
 
 document.addEventListener('DOMContentLoaded', () => {
  const navButtons = document.querySelectorAll('.js-scroll-btn, .hero-buttons a, .hero-buttons button');

  navButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      // Отримуємо ID цільової секції з href або data-target
      const targetId = btn.getAttribute('href') || btn.dataset.target;

      if (targetId && targetId.startsWith('#')) {
        const targetSection = document.querySelector(targetId);

        if (targetSection) {
          e.preventDefault();

          // Плавна прокрутка до потрібної секції
          targetSection.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });

          // Оновлюємо хеш у адресному рядку без різкого стрибка
          history.pushState(null, '', targetId);
        }
      }
    });
  });
});
  //ПОШУК

document.addEventListener('DOMContentLoaded', () => {
  const searchBox = document.querySelector('.search-box');
  const searchForm = document.getElementById('siteSearchForm');
  const searchInput = document.getElementById('siteSearchInput');
  const searchDropdown = document.getElementById('searchDropdown');

  if (!searchForm || !searchInput || !searchDropdown) return;

  let highlightedMarks = [];
  let currentMatchIndex = -1;
  let lastQuery = '';

  // Екранування спецсимволів для безпечного пошуку
  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Очищення попереднього підсвічування слів на сторінці
  function clearHighlights() {
    document.querySelectorAll('mark.site-search-mark').forEach((mark) => {
      const parent = mark.parentNode;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
    highlightedMarks = [];
    currentMatchIndex = -1;
  }

  // Підсвічування всіх збігів тексту на сторінці
  function highlightMatches(query) {
    clearHighlights();
    const cleanQuery = query.trim();
    if (!cleanQuery) return 0;

    const regex = new RegExp(`(${escapeRegExp(cleanQuery)})`, 'gi');
    const searchRoot = document.querySelector('main') || document.body;

    const walker = document.createTreeWalker(searchRoot, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;

        // Не чіпаємо шапку, скрипти, стилі, SVG-ілюстрації та поля вводу
        if (parent.closest('header, script, style, svg, input, textarea, #searchDropdown')) {
          return NodeFilter.FILTER_REJECT;
        }

        return regex.test(node.nodeValue)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });

    const nodesToProcess = [];
    let currentNode;
    while ((currentNode = walker.nextNode())) {
      nodesToProcess.push(currentNode);
    }

    nodesToProcess.forEach((node) => {
      const fragment = document.createDocumentFragment();
      const parts = node.nodeValue.split(regex);

      parts.forEach((part) => {
        if (part.toLowerCase() === cleanQuery.toLowerCase()) {
          const mark = document.createElement('mark');
          mark.className = 'site-search-mark';
          mark.textContent = part;
          fragment.appendChild(mark);
        } else if (part) {
          fragment.appendChild(document.createTextNode(part));
        }
      });

      node.parentNode.replaceChild(fragment, node);
    });

    highlightedMarks = Array.from(document.querySelectorAll('mark.site-search-mark'));
    return highlightedMarks.length;
  }

  // Плавна прокрутка до конкретного знайденого слова
  function goToMatch(index) {
    if (highlightedMarks.length === 0) return;

    highlightedMarks.forEach((el) => el.classList.remove('active'));
    currentMatchIndex = (index + highlightedMarks.length) % highlightedMarks.length;

    const activeMark = highlightedMarks[currentMatchIndex];
    activeMark.classList.add('active');
    activeMark.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });
  }

  // Збір швидких підказок по секціях, книгах і новинах сторінки
  function getSuggestions(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const suggestions = [];
    const targets = document.querySelectorAll('section[id], article, .book-card, .news-card');

    targets.forEach((el) => {
      const heading = el.querySelector('h1, h2, h3, h4');
      if (!heading) return;

      const title = heading.textContent.trim();
      const text = el.textContent.toLowerCase();

      if (title.toLowerCase().includes(q) || text.includes(q)) {
        const parentSection = el.closest('section[id]');
        const label = el.tagName === 'SECTION'
          ? 'Розділ'
          : (parentSection?.querySelector('h2')?.textContent.trim() || 'На сторінці');

        if (!suggestions.some((item) => item.title === title)) {
          suggestions.push({ title, label, element: el });
        }
      }
    });

    return suggestions.slice(0, 6);
  }

  // Оновлення випадаючого списку #searchDropdown
  function updateDropdown(query) {
    const results = getSuggestions(query);
    searchDropdown.innerHTML = '';

    if (!query.trim()) {
      searchDropdown.classList.remove('active');
      return;
    }

    if (results.length === 0) {
      const li = document.createElement('li');
      li.className = 'search-dropdown-empty';
      li.textContent = 'Натисніть «Знайти» для пошуку по тексту';
      searchDropdown.appendChild(li);
    } else {
      results.forEach((item) => {
        const li = document.createElement('li');
        li.innerHTML = `
          <span>${item.title}</span>
          <small>${item.label}</small>
        `;
        li.addEventListener('click', () => {
          searchInput.value = item.title;
          searchDropdown.classList.remove('active');
          highlightMatches(item.title);
          item.element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
        searchDropdown.appendChild(li);
      });
    }

    searchDropdown.classList.add('active');
  }

  // Обробка введення тексту
  searchInput.addEventListener('input', (e) => {
    const value = e.target.value;
    if (!value.trim()) {
      clearHighlights();
      lastQuery = '';
    }
    updateDropdown(value);
  });

  // Обробка натискання кнопки "Знайти" або Enter
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    searchDropdown.classList.remove('active');

    if (!query) {
      clearHighlights();
      lastQuery = '';
      return;
    }

    // Повторне натискання "Знайти" перемикає до наступного збігу на сторінці
    if (query.toLowerCase() === lastQuery.toLowerCase() && highlightedMarks.length > 0) {
      goToMatch(currentMatchIndex + 1);
      return;
    }

    lastQuery = query;
    const foundCount = highlightMatches(query);

    if (foundCount > 0) {
      goToMatch(0);
    } else {
      alert(`За запитом «${query}» на сторінці нічого не знайдено.`);
    }
  });

  // Закриття списку підказок при кліку поза формою пошуку або натисканні Escape
  document.addEventListener('click', (e) => {
    if (searchBox && !searchBox.contains(e.target)) {
      searchDropdown.classList.remove('active');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchDropdown.classList.remove('active');
    }
  });
});



   //МОДАЛЬНЕ ВІКНО НОВИН

document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('newsModal');
  const modalImg = document.getElementById('newsModalImg');
  const modalMeta = document.getElementById('newsModalMeta');
  const modalTitle = document.getElementById('newsModalTitle');
  const modalText = document.getElementById('newsModalText');
  const closeBtn = document.getElementById('newsModalClose');

  if (!modal) return;

  // Відкриття модального вікна з даними конкретної картки
  function openNewsModal(card) {
    const img = card.querySelector('.news-card__img');
    const meta = card.querySelector('.news-card__meta');
    const title = card.querySelector('.news-card__title');
    const fullContent = card.querySelector('.news-card__full');
    const shortText = card.querySelector('.news-card__text');

    if (img) {
      modalImg.src = img.getAttribute('src');
      modalImg.alt = img.alt || '';
      modalImg.style.display = 'block';
    } else {
      modalImg.style.display = 'none';
    }

    modalMeta.innerHTML = meta ? meta.innerHTML : '';
    modalTitle.textContent = title ? title.textContent.trim() : '';

    if (fullContent) {
      modalText.innerHTML = fullContent.innerHTML;
    } else if (shortText) {
      modalText.innerHTML = `<p>${shortText.textContent.trim()}</p>`;
    } else {
      modalText.innerHTML = '';
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  // Закриття модального вікна
  function closeNewsModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Обробка кліку на кнопку "Читати далі →" у будь-якій картці новин
  document.addEventListener('click', (e) => {
    const link = e.target.closest('.news-card__link');
    if (link) {
      e.preventDefault();
      const card = link.closest('.news-card');
      if (card) {
        openNewsModal(card);
      }
      return;
    }

    // Закриття при кліку на темний фон поза вікном
    if (e.target.hasAttribute('data-close-modal')) {
      closeNewsModal();
    }
  });

  // Закриття по кнопці × та клавіші Escape
  closeBtn?.addEventListener('click', closeNewsModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeNewsModal();
    }
  });
});




    