// Flipbook viewer for multi-page pieces, built on StPageFlip (assets/js/vendor/page-flip.browser.js, MIT).
// Card links with data-book="id" data-page="n" open here; page images + sizes come from assets/portfolio/flip/books.json.
(function() {
	const BASE = 'assets/portfolio/flip/';
	const PORTRAIT_BELOW = 640; // container widths under this show one page at a time

	const viewer = document.getElementById('book-viewer');
	if (!viewer || !window.St) return;

	const stage = viewer.querySelector('.book-stage');
	const titleEl = viewer.querySelector('.book-title');
	const counterEl = viewer.querySelector('.book-counter');
	const prevBtn = viewer.querySelector('.book-prev');
	const nextBtn = viewer.querySelector('.book-next');
	const zoomBtn = viewer.querySelector('.book-zoom');
	const closeBtn = viewer.querySelector('.book-close');
	const hintEl = viewer.querySelector('.book-hint');
	const defaultHint = hintEl.textContent;

	let manifest = null;
	let flip = null;
	let fold = null; // tri-fold brochures (assets/js/trifold.js)
	let book = null;
	let bookId = null;
	let images = [];

	function getManifest() {
		if (!manifest) {
			manifest = fetch(BASE + 'books.json').then(function(r) { return r.json(); });
		}
		return manifest;
	}

	function pageUrl(id, n) {
		return BASE + id + '/' + String(n).padStart(3, '0') + '.webp';
	}

	// Width for the book container so the whole spread (or single page) fits on screen.
	// Wide pages (web mockups, tri-folds) always show one page at a time, at full size.
	function singlePage() {
		return book.width > book.height;
	}

	function fitWidth() {
		const ratio = book.width / book.height;
		const narrow = window.innerWidth < 760;
		const availW = window.innerWidth - (narrow ? 24 : 150);
		const availH = window.innerHeight - (narrow ? 130 : 150);
		if (singlePage()) return Math.max(200, Math.floor(Math.min(availW, availH * ratio)));
		let w = Math.min(availW, availH * ratio * 2);
		if (w < PORTRAIT_BELOW) w = Math.min(availW, availH * ratio, PORTRAIT_BELOW - 1);
		return Math.max(200, Math.floor(w));
	}

	function sizeStage() {
		if (!book) return;
		if (fold) {
			const narrow = window.innerWidth < 760;
			const availW = window.innerWidth - (narrow ? 24 : 150);
			const availH = window.innerHeight - (narrow ? 150 : 170);
			stage.style.width = fold.fit(availW, availH) + 'px';
			return;
		}
		stage.style.width = fitWidth() + 'px';
	}

	function updateFold() {
		counterEl.textContent = fold.label() + ' · ' + (fold.step + 1) + ' / ' + fold.steps;
		prevBtn.disabled = fold.step <= 0;
		nextBtn.disabled = fold.step >= fold.steps - 1;
	}

	// Load pages near the current one; the rest stay unloaded until you get close.
	function loadAround(index) {
		for (let k = index - 2; k <= index + 5; k++) {
			const img = images[k];
			if (img && !img.getAttribute('src')) img.src = img.dataset.src;
		}
	}

	function visiblePages() {
		const i = flip.getCurrentPageIndex();
		const total = flip.getPageCount();
		if (flip.getOrientation() === 'portrait' || i === 0 || i === total - 1) return [i];
		return [i, i + 1];
	}

	function update() {
		const i = flip.getCurrentPageIndex();
		const total = flip.getPageCount();
		const shown = visiblePages();
		counterEl.textContent = shown.map(function(p) { return p + 1; }).join('–') + ' / ' + total;
		// A lone front or back cover sits on one half of the spread; slide the book so it's centered.
		let shift = 0;
		if (flip.getOrientation() === 'landscape' && shown.length === 1) shift = i === 0 ? -25 : 25;
		stage.style.transform = shift ? 'translateX(' + shift + '%)' : '';
		prevBtn.disabled = i <= 0;
		nextBtn.disabled = shown[shown.length - 1] >= total - 1;
		loadAround(i);
	}

	function destroyBook() {
		if (flip) {
			try { flip.destroy(); } catch (e) { /* already gone */ }
		}
		flip = null;
		if (fold) fold.destroy();
		fold = null;
		images = [];
		stage.innerHTML = '';
		stage.style.transform = '';
	}

	function openBook(id, page) {
		getManifest().then(function(all) {
			book = all[id];
			if (!book) return;
			bookId = id;
			destroyBook();

			if ((book.type === 'trifold' || book.type === 'halffold') && window.TriFold) {
				titleEl.textContent = book.title;
				hintEl.textContent = 'Click it or use ← → to unfold it · Zoom for detail';
				fold = window.TriFold.create(stage, {
					outside: pageUrl(id, 1),
					inside: pageUrl(id, 2),
					width: book.width,
					height: book.height,
					panels: book.type === 'halffold' ? 2 : 3,
					onChange: function() { if (fold) updateFold(); }
				});
				viewer.showModal();
				sizeStage();
				updateFold();
				return;
			}
			hintEl.textContent = defaultHint;

			const root = document.createElement('div');
			root.className = 'book-root';
			for (let n = 1; n <= book.pages; n++) {
				const pageEl = document.createElement('div');
				pageEl.className = 'book-page';
				const hard = book.hard === 'all' || (book.hard === 'covers' && (n === 1 || n === book.pages));
				pageEl.dataset.density = hard ? 'hard' : 'soft';
				const img = document.createElement('img');
				img.dataset.src = pageUrl(id, n);
				img.alt = book.title + ', page ' + n;
				img.draggable = false;
				pageEl.appendChild(img);
				root.appendChild(pageEl);
				images.push(img);
			}
			stage.appendChild(root);

			titleEl.textContent = book.title;
			viewer.showModal();
			sizeStage();

			const start = Math.min(Math.max((page || 1) - 1, 0), book.pages - 1);
			loadAround(start);

			flip = new St.PageFlip(root, {
				width: book.width,
				height: book.height,
				size: 'stretch',
				minWidth: singlePage() ? 100000 : PORTRAIT_BELOW / 2,
				maxWidth: 2000,
				minHeight: 100,
				maxHeight: 3000,
				startPage: start,
				showCover: true,
				usePortrait: true,
				drawShadow: true,
				maxShadowOpacity: 0.45,
				flippingTime: 750,
				mobileScrollSupport: false,
				swipeDistance: 20
			});
			flip.on('flip', update);
			flip.on('changeOrientation', update);
			flip.loadFromHTML(root.querySelectorAll('.book-page'));
			update();
		});
	}

	window.openBook = openBook;

	prevBtn.addEventListener('click', function() { if (fold) fold.prev(); else if (flip) flip.flipPrev(); });
	nextBtn.addEventListener('click', function() { if (fold) fold.next(); else if (flip) flip.flipNext(); });

	// Zoom: open the visible page (or the left page of a spread) in the full-size image preview.
	function zoomPage(index) {
		if (!book || !window.openImagePreview) return;
		window.openImagePreview(pageUrl(bookId, index + 1), book.title + ', page ' + (index + 1));
	}

	zoomBtn.addEventListener('click', function() {
		if (fold && window.openImagePreview) window.openImagePreview(fold.zoomSrc(), book.title);
		else if (flip) zoomPage(visiblePages()[0]);
	});

	stage.addEventListener('dblclick', function(event) {
		const img = event.target.closest('.book-page') && event.target.closest('.book-page').querySelector('img');
		const index = images.indexOf(img);
		if (index >= 0) zoomPage(index);
	});

	closeBtn.addEventListener('click', function() { viewer.close(); });

	viewer.addEventListener('click', function(event) {
		if (event.target === viewer) viewer.close();
	});

	viewer.addEventListener('close', destroyBook);

	document.addEventListener('keydown', function(event) {
		if (!viewer.open || (!flip && !fold)) return;
		const preview = document.getElementById('image-preview');
		if (preview && preview.open) return;
		if (fold) {
			if (event.key === 'ArrowRight' || event.key === 'PageDown') { fold.next(); event.preventDefault(); }
			if (event.key === 'ArrowLeft' || event.key === 'PageUp') { fold.prev(); event.preventDefault(); }
			if (event.key === 'Home') fold.go(0);
			if (event.key === 'End') fold.go(fold.steps - 1);
			return;
		}
		if (event.key === 'ArrowRight' || event.key === 'PageDown') { flip.flipNext(); event.preventDefault(); }
		if (event.key === 'ArrowLeft' || event.key === 'PageUp') { flip.flipPrev(); event.preventDefault(); }
		if (event.key === 'Home') { flip.turnToPage(0); update(); }
		if (event.key === 'End') { flip.turnToPage(flip.getPageCount() - 1); update(); }
	});

	// Runs before StPageFlip's own resize handler, so it re-measures against the new width.
	window.addEventListener('resize', sizeStage);
})();
