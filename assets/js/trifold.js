// Tri-fold brochure viewer: a real roll fold in CSS 3D.
// The sheet has three hinged panels: the middle panel is the base, the inside flap folds over it
// from the right, and the front cover folds over everything from the left. Each panel is double-sided:
// its front face shows the inside sheet, its back face the outside sheet (mirrored the way paper is).
//
//   outside sheet: [ inside flap | back panel | front cover ]
//   inside sheet:  [ inside left | inside mid | inside right ]
//
// Steps: 0 closed (front cover) -> 1 cover opened -> 2 fully open (inside) -> 3 turned over (outside).
(function() {
	const STEPS = [
		{ label: 'Front cover', left: 180, right: -180, turn: 0, shift: 0 },
		{ label: 'Opening', left: 0, right: -180, turn: 0, shift: 0.5 },
		{ label: 'Inside', left: 0, right: 0, turn: 0, shift: 0 },
		{ label: 'Outside', left: 0, right: 0, turn: 180, shift: 0 }
	];

	function face(src, position, back) {
		const el = document.createElement('div');
		el.className = 'tf-face' + (back ? ' tf-back' : '');
		el.style.backgroundImage = 'url("' + src + '")';
		el.style.backgroundPosition = position + ' 0';
		const shade = document.createElement('span');
		shade.className = 'tf-shade';
		el.appendChild(shade);
		return el;
	}

	function panel(cls, insidePos, outsidePos, insideSrc, outsideSrc) {
		const el = document.createElement('div');
		el.className = 'tf-panel ' + cls;
		el.appendChild(face(insideSrc, insidePos, false));
		el.appendChild(face(outsideSrc, outsidePos, true));
		return el;
	}

	// opts: { outside, inside: image urls, width, height: full sheet px, onChange(step) }
	function create(stage, opts) {
		const scene = document.createElement('div');
		scene.className = 'trifold';
		const sheet = document.createElement('div');
		sheet.className = 'tf-sheet';

		// A panel's back face is the outside panel directly behind it on the printed sheet,
		// which is the mirror position (left <-> right).
		const mid = panel('tf-mid', '50%', '50%', opts.inside, opts.outside);
		const right = panel('tf-right', '100%', '0%', opts.inside, opts.outside); // inside flap
		const left = panel('tf-left', '0%', '100%', opts.inside, opts.outside);   // front cover
		mid.appendChild(right);
		mid.appendChild(left);
		sheet.appendChild(mid);
		scene.appendChild(sheet);
		stage.appendChild(scene);

		let step = 0;

		let shown = STEPS[0];

		function apply() {
			const s = STEPS[step];
			// When both hinges move, unfold the cover before the flap and fold the flap before the cover.
			const both = s.left !== shown.left && s.right !== shown.right;
			const opening = s.left === 0;
			const folds = s.left !== shown.left || s.right !== shown.right;
			// Turning back to the front happens first, then the folding; turning over waits for unfolding.
			const turnFirst = s.turn < shown.turn && folds;
			const base = turnFirst ? 1.0 : 0;
			left.style.transitionDelay = (base + (both && !opening ? 0.55 : 0)) + 's';
			right.style.transitionDelay = (base + (both && opening ? 0.55 : 0)) + 's';
			sheet.style.transitionDelay = s.turn > shown.turn && folds ? '0.7s' : '0s';
			shown = s;
			left.style.transform = 'translateZ(2px) rotateY(' + s.left + 'deg)';
			right.style.transform = 'translateZ(1px) rotateY(' + s.right + 'deg)';
			sheet.style.transform = 'translateX(' + (s.shift * 100) + '%) rotateY(' + s.turn + 'deg)';
			scene.dataset.step = step;
			if (opts.onChange) opts.onChange(step);
		}

		function go(n) {
			step = Math.max(0, Math.min(STEPS.length - 1, n));
			apply();
		}

		// Panel size so the fully open sheet fits the available box.
		function fit(availW, availH) {
			const panelRatio = (opts.width / 3) / opts.height;
			let h = Math.min(availH, availW / (panelRatio * 3));
			const w = Math.floor(h * panelRatio);
			h = Math.floor(h);
			scene.style.setProperty('--tf-w', w + 'px');
			scene.style.setProperty('--tf-h', h + 'px');
			return w * 3;
		}

		// Click the brochure to keep unfolding; from the last step it folds back up.
		scene.addEventListener('click', function() {
			go(step === STEPS.length - 1 ? 0 : step + 1);
		});

		// Swipe on touch screens.
		let touchX = null;
		scene.addEventListener('touchstart', function(e) { touchX = e.touches[0].clientX; }, { passive: true });
		scene.addEventListener('touchend', function(e) {
			if (touchX === null) return;
			const dx = e.changedTouches[0].clientX - touchX;
			touchX = null;
			if (Math.abs(dx) > 30) go(step + (dx < 0 ? 1 : -1));
		});

		apply();

		return {
			steps: STEPS.length,
			get step() { return step; },
			label: function() { return STEPS[step].label; },
			go: go,
			next: function() { go(step + 1); },
			prev: function() { go(step - 1); },
			fit: fit,
			// Front cover and outside views zoom into the outside sheet; open views into the inside sheet.
			zoomSrc: function() { return step === 0 || step === 3 ? opts.outside : opts.inside; },
			destroy: function() { scene.remove(); }
		};
	}

	window.TriFold = { create: create };
})();
