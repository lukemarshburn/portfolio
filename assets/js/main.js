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

document.querySelectorAll('.project-artwork a').forEach(function(link) {
	link.addEventListener('click', function(event) {
		event.preventDefault();

		const image = link.querySelector('img');
		imagePreviewContent.src = link.href;
		imagePreviewContent.alt = image.alt;
		imagePreview.showModal();
	});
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
