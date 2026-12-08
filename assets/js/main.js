window.onload = function() {
	document.body.classList.remove('is-preload');
};

window.ontouchmove = function() {
	return false;
};

window.onorientationchange = function() {
	document.body.scrollTop = 0;
};

const backgroundToggle = document.getElementById('background-toggle');
const background = document.getElementById('bg');

backgroundToggle.addEventListener('click', function() {
	const isAlternate = background.classList.toggle('is-alternate');
	backgroundToggle.setAttribute('aria-pressed', isAlternate);
});

const imagePreview = document.getElementById('image-preview');
const imagePreviewContent = document.getElementById('image-preview-content');
const imagePreviewClose = imagePreview.querySelector('.image-preview-close');
const imagePreviewStage = imagePreview.querySelector('.image-preview-stage');

function openImagePreview(src, alt) {
	setPreviewZoom(false);
	imagePreview.classList.remove('can-zoom');
	imagePreview.classList.add('is-loading');
	imagePreviewContent.src = src;
	imagePreviewContent.alt = alt;
	imagePreview.showModal();
}

window.openImagePreview = openImagePreview;

document.querySelectorAll('.project-artwork a').forEach(function(link) {
	link.addEventListener('click', function(event) {
		event.preventDefault();

		const image = link.querySelector('img');

		// Multi-page pieces open in the flipbook viewer (assets/js/flipbook.js).
		if (link.dataset.book && window.openBook) {
			window.openBook(link.dataset.book, parseInt(link.dataset.page, 10) || 1);
			return;
		}

		openImagePreview(link.href, image.alt);
	});
});

// Full-size preview: click the image to view it at 100% and drag (or scroll) to pan.
function previewIsDownscaled() {
	return imagePreviewContent.naturalWidth > imagePreviewContent.clientWidth + 8 ||
		imagePreviewContent.naturalHeight > imagePreviewContent.clientHeight + 8;
}

function setPreviewZoom(zoomed, event) {
	if (!zoomed) {
		imagePreview.classList.remove('is-zoomed');
		imagePreviewStage.scrollTo(0, 0);
		return;
	}

	// Remember where on the image the click landed so that spot stays under the pointer.
	const rect = imagePreviewContent.getBoundingClientRect();
	const fx = event ? (event.clientX - rect.left) / rect.width : 0.5;
	const fy = event ? (event.clientY - rect.top) / rect.height : 0.5;
	const px = event ? event.clientX : rect.left + rect.width / 2;
	const py = event ? event.clientY : rect.top + rect.height / 2;

	imagePreview.classList.add('is-zoomed');

	const box = imagePreviewStage.getBoundingClientRect();
	imagePreviewStage.scrollLeft = fx * imagePreviewContent.offsetWidth - (px - box.left);
	imagePreviewStage.scrollTop = fy * imagePreviewContent.offsetHeight - (py - box.top);
}

imagePreviewContent.addEventListener('load', function() {
	imagePreview.classList.remove('is-loading');
	imagePreview.classList.toggle('can-zoom', previewIsDownscaled());
});

let previewDrag = null;

imagePreviewContent.addEventListener('pointerdown', function(event) {
	if (!imagePreview.classList.contains('is-zoomed') || event.pointerType !== 'mouse') return;
	previewDrag = { x: event.clientX, y: event.clientY, left: imagePreviewStage.scrollLeft, top: imagePreviewStage.scrollTop, moved: false };
	imagePreviewContent.setPointerCapture(event.pointerId);
	event.preventDefault();
});

imagePreviewContent.addEventListener('pointermove', function(event) {
	if (!previewDrag) return;
	const dx = event.clientX - previewDrag.x;
	const dy = event.clientY - previewDrag.y;
	if (Math.abs(dx) + Math.abs(dy) > 4) previewDrag.moved = true;
	imagePreviewStage.scrollLeft = previewDrag.left - dx;
	imagePreviewStage.scrollTop = previewDrag.top - dy;
});

imagePreviewContent.addEventListener('pointerup', function() {
	setTimeout(function() { previewDrag = null; }, 0);
});

imagePreviewContent.addEventListener('click', function(event) {
	if (previewDrag && previewDrag.moved) return;
	if (imagePreview.classList.contains('is-zoomed')) {
		setPreviewZoom(false);
	} else if (imagePreview.classList.contains('can-zoom')) {
		setPreviewZoom(true, event);
	}
});

imagePreview.addEventListener('close', function() {
	setPreviewZoom(false);
});

imagePreviewClose.addEventListener('click', function() {
	imagePreview.close();
});

imagePreview.addEventListener('click', function(event) {
	if (event.target === imagePreview) {
		imagePreview.close();
	}
});

// Logo card: pointer tilt + glare, and a pulse on click.
const featureCard = document.querySelector('.feature-image');

if (featureCard) {
	const featureLogo = featureCard.querySelector('.feature-logo');
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
	const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
	let tiltFrame = null;

	featureCard.addEventListener('pointermove', function(event) {
		if (reduceMotion.matches || !finePointer.matches) return;

		cancelAnimationFrame(tiltFrame);
		tiltFrame = requestAnimationFrame(function() {
			const rect = featureCard.getBoundingClientRect();
			const x = (event.clientX - rect.left) / rect.width - 0.5;
			const y = (event.clientY - rect.top) / rect.height - 0.5;

			featureCard.classList.add('is-tilting');
			featureCard.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
			featureCard.style.setProperty('--rx', (y * -14).toFixed(2) + 'deg');
			featureCard.style.setProperty('--px', (x * 16).toFixed(2) + 'px');
			featureCard.style.setProperty('--py', (y * 16).toFixed(2) + 'px');
			featureCard.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
			featureCard.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
		});
	});

	featureCard.addEventListener('pointerleave', function() {
		cancelAnimationFrame(tiltFrame);
		featureCard.classList.remove('is-tilting');
		['--rx', '--ry', '--px', '--py', '--gx', '--gy'].forEach(function(name) {
			featureCard.style.removeProperty(name);
		});
	});

	featureCard.addEventListener('click', function() {
		if (reduceMotion.matches) return;

		featureCard.classList.remove('is-pulsing');
		void featureCard.offsetWidth;
		featureCard.classList.add('is-pulsing');

		featureLogo.animate(
			[{ scale: 1.05 }, { scale: 0.93 }, { scale: 1.05 }],
			{ duration: 450, easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)' }
		);
	});

	featureCard.addEventListener('animationend', function(event) {
		if (event.animationName === 'feature-pulse') {
			featureCard.classList.remove('is-pulsing');
		}
	});
}

// Looping video cards: click to pause/play; no autoplay for people who prefer reduced motion.
document.querySelectorAll('.project-video video').forEach(function(video) {
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		video.removeAttribute('autoplay');
		video.pause();
		video.controls = true;
	}
	video.addEventListener('click', function() {
		if (video.controls) return;
		if (video.paused) video.play();
		else video.pause();
	});
});
