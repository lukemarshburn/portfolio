// Folded-piece viewer in CSS 3D: tri-fold brochures (roll fold) and half-fold newsletters/cards.
// Each panel is double-sided: its front face shows the inside sheet, its back face the outside
// sheet, mirrored the way paper is (the outside panel printed behind an inside panel sits at the
// mirror position on the outside sheet).
//
// Tri-fold (panels: 3)                         Half-fold (panels: 2)
//   outside: [ inside flap | back | cover ]      outside: [ back cover | front cover ]
//   inside:  [ left | middle | right ]          inside:  [ left | right ]
//   base = middle; flap folds in from the        base = right half; the front cover
//   right, then the cover over it from the left. swings over it from the left (spine).
//
// Tri-fold steps: front cover -> cover opened -> inside -> turned over (outside)
// Half-fold steps: front cover -> inside -> back cover (closed and turned over)
(function() {
	const LAYOUTS = {
		3: [
			{ label: 'Front cover', left: 180, right: -180, turn: 0, shift: 0 },
			{ label: 'Opening', left: 0, right: -180, turn: 0, shift: 0.5 },
			{ label: 'Inside', left: 0, right: 0, turn: 0, shift: 0 },
			{ label: 'Outside', left: 0, right: 0, turn: 180, shift: 0 }
		],
		2: [
			{ label: 'Front cover', left: 180, right: null, turn: 0, shift: 0 },
			{ label: 'Inside', left: 0, right: null, turn: 0, shift: 0.5 },
			{ label: 'Back cover', left: 180, right: null, turn: 180, shift: 0 }
		]
	};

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

	// opts: { outside, inside: image urls, width, height: full sheet px, panels: 2 | 3, onChange(step) }
	function create(stage, opts) {
		const n = opts.panels === 2 ? 2 : 3;
		const STEPS = LAYOUTS[n];

		const scene = document.createElement('div');
		scene.className = 'trifold' + (n === 2 ? ' tf-halffold' : '');
		scene.style.setProperty('--tf-n', n);
		const sheet = document.createElement('div');
		sheet.className = 'tf-sheet';

		let base, left, right = null;
		if (n === 3) {
			base = panel('tf-mid', '50%', '50%', opts.inside, opts.outside);
			right = panel('tf-right', '100%', '0%', opts.inside, opts.outside); // inside flap
			left = panel('tf-left', '0%', '100%', opts.inside, opts.outside);   // front cover
			base.appendChild(right);
		} else {
			base = panel('tf-mid', '100%', '0%', opts.inside, opts.outside);    // inside right / back cover
			left = panel('tf-left', '0%', '100%', opts.inside, opts.outside);   // inside left / front cover
		}
		base.appendChild(left);
		sheet.appendChild(base);
		scene.appendChild(sheet);
		stage.appendChild(scene);

		let step = 0;
		let shown = STEPS[0];

		function apply() {
			const s = STEPS[step];
			const leftMoves = s.left !== shown.left;
			const rightMoves = right && s.right !== shown.right;
			const folds = leftMoves || rightMoves;
			// When both hinges move, unfold the cover before the flap and fold the flap before the cover.
			const both = leftMoves && rightMoves;
			const opening = s.left === 0;
			// Turning back to the front happens before any folding; turning over waits for the folding.
			const turnFirst = s.turn < shown.turn && folds;
			const delay = turnFirst ? 1.0 : 0;
			left.style.transitionDelay = (delay + (both && !opening ? 0.55 : 0)) + 's';
			if (right) right.style.transitionDelay = (delay + (both && opening ? 0.55 : 0)) + 's';
			sheet.style.transitionDelay = s.turn > shown.turn && folds ? '0.85s' : '0s';
			shown = s;
			left.style.transform = 'translateZ(2px) rotateY(' + s.left + 'deg)';
			if (right) right.style.transform = 'translateZ(1px) rotateY(' + s.right + 'deg)';
			sheet.style.transform = 'translateX(' + (s.shift * 100) + '%) rotateY(' + s.turn + 'deg)';
			scene.dataset.step = step;
			if (opts.onChange) opts.onChange(step);
		}

		function go(k) {
			step = Math.max(0, Math.min(STEPS.length - 1, k));
			apply();
		}

		// Panel size so the fully open sheet fits the available box.
		function fit(availW, availH) {
			const panelRatio = (opts.width / n) / opts.height;
			let h = Math.min(availH, availW / (panelRatio * n));
			const w = Math.floor(h * panelRatio);
			h = Math.floor(h);
			scene.style.setProperty('--tf-w', w + 'px');
			scene.style.setProperty('--tf-h', h + 'px');
			return w * n;
		}

		// Click the piece to keep unfolding; from the last step it folds back up.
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
			// Closed and turned-over views zoom into the outside sheet; open views into the inside sheet.
			zoomSrc: function() { return step === 0 || step === STEPS.length - 1 ? opts.outside : opts.inside; },
			destroy: function() { scene.remove(); }
		};
	}

	window.TriFold = { create: create };
})();
