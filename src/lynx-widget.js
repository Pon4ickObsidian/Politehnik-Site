/* Зимняя рысь колледжа */

(function (global) {
	'use strict';

	const DISMISSED_KEY = 'bx_lynx_dismissed_v1';

	const WINTER_WISHES = [
		'Пусть этот день принесёт приятный сюрприз!',
		'Удачи во всех делах и лёгких задач!',
		'Тепла, уюта и отличного настроения!',
		'Пусть всё задуманное легко сбывается!',
		'Побольше поводов для искренней улыбки!',
		'Вдохновения, энергии и классных идей!',
		'Пусть рядом всегда будут близкие люди!',
		'Волшебного настроения и зимней сказки!',
	];

	const STATE_LABELS = {
		HIDDEN_IN_DEN: 'Спит в снежной норке',
		PEEKING: 'Выглядывает из снежной норки',
		LEAVING_DEN: 'Выходит из норки',
		RESTING: 'Отдыхает',
		RETURNING_TO_DEN: 'Уходит в снежную норку',
		BUILD_SNOWMAN: 'Лепит снеговика!',
		DECORATE_TREE: 'Наряжает ёлочку!',
		THROW_SNOWBALL: 'Кидает снежок в экран!',
		CHASE_FLAKE: 'Бегает за снежинкой!',
		MOUSE_HUNT: 'Мышкует в сугробе!',
		FLEEING: 'Убегает от вашего курсора!',
		CAUGHT: 'Мурчит от удовольствия',
		IDLE_ACTIVITY: 'Гуляет по снегу',
		BITRIX_PAUSED: 'Пауза (режим правки Битрикс)',
	};

	const DEFAULTS = {
		speed: 5.2,
		pageIdleTimeoutMs: 12000,
		denSide: 'right',
		showBubbles: true,
		snowfallEnabled: true,
		idleActivitiesEnabled: true,
		soundEnabled: false,
		respectTouchDevices: true,
		onStateChange: null,
		onCatchCountChange: null,
	};

	function safeStorageGet(key) {
		try {
			return global.localStorage.getItem(key);
		} catch (e) {
			return null;
		}
	}

	function safeStorageSet(key, val) {
		try {
			global.localStorage.setItem(key, val);
		} catch (e) {}
	}

	/* Простой синтезатор мягких зимних звуков через Web Audio API */
	class LynxAudio {
		constructor() {
			this.ctx = null;
			this.enabled = false;
		}
		ensure() {
			if (!this.enabled) return null;
			if (!this.ctx) {
				const AC = global.AudioContext || global.webkitAudioContext;
				if (AC) this.ctx = new AC();
			}
			if (this.ctx && this.ctx.state === 'suspended') {
				this.ctx.resume().catch(function () {});
			}
			return this.ctx;
		}
		close() {
			if (this.ctx && typeof this.ctx.close === 'function') {
				this.ctx.close().catch(function () {});
				this.ctx = null;
			}
		}
		play(type) {
			const ctx = this.ensure();
			if (!ctx) return;
			const now = ctx.currentTime;
			const osc = ctx.createOscillator();
			const gain = ctx.createGain();
			osc.connect(gain);
			gain.connect(ctx.destination);

			if (type === 'pounce') {
				osc.type = 'triangle';
				osc.frequency.setValueAtTime(260, now);
				osc.frequency.exponentialRampToValueAtTime(620, now + 0.14);
				gain.gain.setValueAtTime(0.07, now);
				gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
				osc.start(now);
				osc.stop(now + 0.19);
			} else if (type === 'steal') {
				osc.type = 'sine';
				osc.frequency.setValueAtTime(660, now);
				osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
				osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);
				gain.gain.setValueAtTime(0.08, now);
				gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
				osc.start(now);
				osc.stop(now + 0.25);
			} else if (type === 'pop') {
				osc.type = 'sine';
				osc.frequency.setValueAtTime(440, now);
				osc.frequency.exponentialRampToValueAtTime(840, now + 0.08);
				gain.gain.setValueAtTime(0.06, now);
				gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
				osc.start(now);
				osc.stop(now + 0.11);
			} else if (type === 'den') {
				osc.type = 'triangle';
				osc.frequency.setValueAtTime(340, now);
				osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
				gain.gain.setValueAtTime(0.06, now);
				gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
				osc.start(now);
				osc.stop(now + 0.21);
			} else if (type === 'splat') {
				osc.type = 'sawtooth';
				osc.frequency.setValueAtTime(180, now);
				osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
				gain.gain.setValueAtTime(0.09, now);
				gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
				osc.start(now);
				osc.stop(now + 0.26);
			}
		}
	}

	/* Зимняя рысь */
	function buildLynxSvg() {
		return (
			'' +
			'<svg viewBox="0 0 184 142" width="110" height="84" xmlns="http://www.w3.org/2000/svg">' +
			'<defs>' +
			'<linearGradient id="lynx-coat" x1="0%" y1="0%" x2="0%" y2="100%">' +
			'<stop offset="0%" stop-color="#efa967" />' +
			'<stop offset="100%" stop-color="#d98744" />' +
			'</linearGradient>' +
			'<linearGradient id="lynx-coat-dark" x1="0%" y1="0%" x2="0%" y2="100%">' +
			'<stop offset="0%" stop-color="#c97d3f" />' +
			'<stop offset="100%" stop-color="#a8622d" />' +
			'</linearGradient>' +
			'<linearGradient id="lynx-ruff" x1="0%" y1="0%" x2="0%" y2="100%">' +
			'<stop offset="0%" stop-color="#fbf5eb" />' +
			'<stop offset="100%" stop-color="#ebe0ce" />' +
			'</linearGradient>' +
			'<linearGradient id="lynx-spine" x1="0%" y1="0%" x2="0%" y2="100%">' +
			'<stop offset="0%" stop-color="#68b5ff" />' +
			'<stop offset="55%" stop-color="#4895ef" />' +
			'<stop offset="100%" stop-color="#3176cf" />' +
			'</linearGradient>' +
			'<radialGradient id="lynx-anime-iris" cx="45%" cy="45%" r="55%">' +
			'<stop offset="0%" stop-color="#fde047" />' +
			'<stop offset="65%" stop-color="#d97706" />' +
			'<stop offset="100%" stop-color="#78350f" />' +
			'</radialGradient>' +
			'<linearGradient id="lynx-scarf-grad" x1="0%" y1="0%" x2="0%" y2="100%">' +
			'<stop offset="0%" stop-color="#539bf5" />' +
			'<stop offset="100%" stop-color="#2b6cb0" />' +
			'</linearGradient>' +
			'</defs>' +
			'<g class="lynx-flip-group" transform="translate(92,71) scale(1,1) translate(-92,-71)">' +
			'<ellipse class="lynx-shadow" cx="92" cy="134" rx="54" ry="5.5" fill="rgba(15,23,42,0.16)" />' +
			'<g class="lynx-leg-back-far" transform="translate(56,76)">' +
			'<path d="M-4,0 C-5,9 -2,16 -8,26 C-12,31 -12,34 -9,39 L-6,49 L6,49 C4,42 3,36 5,29 C8,22 12,16 12,8 C12,4 10,0 8,0 Z" fill="url(#lynx-coat-dark)" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<circle cx="4" cy="12" r="2.0" fill="#4a2c1d" /><circle cx="-2" cy="24" r="2.0" fill="#4a2c1d" /><circle cx="-4" cy="35" r="1.8" fill="#4a2c1d" /><circle cx="0" cy="42" r="1.7" fill="#4a2c1d" />' +
			'<path d="M-7,49 C-6,44 1,43 8,44 C13,45 16,49 14,54 C12,57 -2,57 -7,55 C-8,54 -8,51 -7,49 Z" fill="#e6d9c5" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<path d="M2,47 C3,50 3,53 3,56 M8,47 C9,50 9,53 9,56" stroke="#2d201a" stroke-width="1.3" stroke-linecap="round" />' +
			'</g>' +
			'<g class="lynx-leg-front-far" transform="translate(115,82)">' +
			'<path d="M0,10 C0,22 1,35 1,45 L14,45 C15,35 15,22 14,10 Z" fill="url(#lynx-coat-dark)" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<circle cx="5" cy="22" r="1.9" fill="#4a2c1d" /><circle cx="10" cy="31" r="2.0" fill="#4a2c1d" /><circle cx="6" cy="38" r="1.7" fill="#4a2c1d" />' +
			'<rect x="-2" y="6" width="18" height="6.5" rx="2.4" fill="#3b82f6" stroke="#2d201a" stroke-width="1.7" />' +
			'<path d="M-1,45 C0,39 7,38 15,39 C20,40 23,45 21,50 C19,53 4,53 -1,51 C-2,50 -2,47 -1,45 Z" fill="#e6d9c5" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<path d="M8,42 C9,46 9,49 9,52 M15,42 C16,46 16,49 16,52" stroke="#2d201a" stroke-width="1.3" stroke-linecap="round" />' +
			'</g>' +
			'<g class="lynx-tail" transform="translate(32,66)">' +
			'<path d="M6,2 C-4,-2 -14,-7 -20,-2 C-24,3 -21,12 -14,15 C-6,17 2,13 7,9 Z" fill="url(#lynx-coat)" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M-16,9 C-10,15 -2,15 5,10 C1,7 -7,6 -16,9 Z" fill="#f8f1e5" />' +
			'<path d="M-20,-2 C-25,2 -22,11 -16,13 C-12,10 -12,1 -16,-3 Z" fill="#1f1917" />' +
			'<path class="lynx-snow-tail" d="M-19,-3 C-14,-7 -5,-5 3,-1 C0,2 -7,2 -14,0 C-17,-1 -19,-1 -19,-3 Z" fill="#ffffff" stroke="#bae6fd" stroke-width="0.9" opacity="0" />' +
			'</g>' +
			'<g class="lynx-body">' +
			'<path d="M31,67 C34,57 48,55 68,58 L68,94 C54,96 40,91 34,82 C31,77 30,72 31,67 Z" fill="url(#lynx-coat)" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M48,91 C56,95 64,95 70,92 L66,85 C58,87 52,88 48,91 Z" fill="#f8f1e5" />' +
			'<circle cx="43" cy="68" r="2.6" fill="#4a2c1d" /><circle cx="53" cy="65" r="2.4" fill="#4a2c1d" />' +
			'<circle cx="49" cy="77" r="2.8" fill="#4a2c1d" /><circle cx="60" cy="75" r="2.5" fill="#4a2c1d" />' +
			'<circle cx="56" cy="85" r="2.2" fill="#4a2c1d" />' +
			'<path d="M62,55 C74,49 94,48 114,53 C124,57 128,67 126,80 C123,93 111,99 94,99 C79,99 66,95 59,89 C57,76 58,64 62,55 Z" fill="url(#lynx-spine)" stroke="#2d201a" stroke-width="2" stroke-linejoin="round" />' +
			'<path d="M74,52 C70,66 69,80 72,94" fill="none" stroke="#235390" stroke-width="1.5" opacity="0.7" />' +
			'<path d="M88,50 C85,66 85,82 88,97" fill="none" stroke="#235390" stroke-width="1.5" opacity="0.7" />' +
			'<path d="M102,51 C100,66 100,82 103,97" fill="none" stroke="#235390" stroke-width="1.5" opacity="0.7" />' +
			'<path d="M62,84 C77,92 103,93 122,84" fill="none" stroke="#1e40af" stroke-width="1.4" opacity="0.55" />' +
			'<path d="M92,42 C102,38 115,43 121,54 C113,60 101,60 91,54 Z" fill="#539bf5" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M102,34 L108,39 L114,34 L117,42 L123,41 L122,49 L127,54 L121,59 L124,66 L116,67 L111,61 L107,50 L102,42 Z" fill="url(#lynx-ruff)" stroke="#2d201a" stroke-width="1.7" stroke-linejoin="round" />' +
			'<g class="lynx-scarf-tails" transform="translate(128,72)">' +
			'<path d="M-9,-2 L-14,26 L-1,28 L4,0 Z" fill="#3176cf" stroke="#2d201a" stroke-width="1.7" stroke-linejoin="round" />' +
			'<path d="M-2,-1 L-3,31 L12,31 L11,-1 Z" fill="url(#lynx-scarf-grad)" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<path d="M-13,27 L-15,36 M-9,28 L-10,37 M-5,28 L-6,37 M-2,31 L-3,40 M2,31 L2,40 M6,31 L6,40 M10,31 L11,40" stroke="#2b6cb0" stroke-width="2.2" stroke-linecap="round" />' +
			'<path d="M-13,27 L-15,36 M-9,28 L-10,37 M-2,31 L-3,40 M2,31 L2,40 M6,31 L6,40 M10,31 L11,40" stroke="#2d201a" stroke-width="0.9" stroke-linecap="round" />' +
			'<g stroke="#ffffff" stroke-width="1.2" stroke-linecap="round">' +
			'<path d="M5,10 L5,18 M1,14 L9,14 M2,11 L8,17 M8,11 L2,17" />' +
			'<path d="M-8,12 L-8,18 M-11,15 L-5,15 M-10,13 L-6,17 M-6,13 L-10,17" />' +
			'</g>' +
			'</g>' +
			'<path d="M112,59 C121,56 135,57 142,64 C138,74 123,76 112,70 Z" fill="url(#lynx-scarf-grad)" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M116,65 C124,68 133,67 139,64" fill="none" stroke="#1e40af" stroke-width="1.3" stroke-linecap="round" />' +
			'<g stroke="#ffffff" stroke-width="1.2" stroke-linecap="round">' +
			'<path d="M124,62 L124,68 M121,65 L127,65 M122,63 L126,67 M126,63 L122,67" />' +
			'</g>' +
			'<g class="lynx-snow-body" opacity="0">' +
			'<path d="M62,55 C74,47 93,46 112,51 C106,55 92,56 76,57 C68,57 64,57 62,55 Z" fill="#ffffff" stroke="#bae6fd" stroke-width="1" stroke-linejoin="round" />' +
			'<path d="M35,61 C42,55 54,54 65,57 C59,61 48,62 39,63 C36,63 35,62 35,61 Z" fill="#ffffff" stroke="#bae6fd" stroke-width="0.9" />' +
			'<path d="M93,42 C101,36 112,37 119,43 C112,45 103,45 96,44 Z" fill="#ffffff" stroke="#bae6fd" stroke-width="0.9" />' +
			'<circle cx="79" cy="63" r="1.8" fill="#ffffff" opacity="0.9" /><circle cx="95" cy="60" r="1.5" fill="#ffffff" opacity="0.9" />' +
			'<circle cx="52" cy="64" r="1.4" fill="#ffffff" opacity="0.85" />' +
			'</g>' +
			'</g>' +
			'<g class="lynx-leg-back-near" transform="translate(44,72)">' +
			'<path d="M-6,0 C-8,10 -4,18 -11,29 C-15,34 -15,38 -11,43 L-8,52 L6,52 C4,44 3,38 6,31 C10,23 16,17 16,8 C16,4 14,0 11,0 Z" fill="url(#lynx-coat)" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<circle cx="5" cy="11" r="2.5" fill="#4a2c1d" /><circle cx="-1" cy="18" r="2.3" fill="#4a2c1d" /><circle cx="-4" cy="28" r="2.2" fill="#4a2c1d" /><circle cx="-6" cy="37" r="2.0" fill="#4a2c1d" /><circle cx="0" cy="44" r="1.9" fill="#4a2c1d" />' +
			'<path d="M-9,52 C-8,46 0,44 9,45 C15,46 18,51 16,56 C13,60 -4,60 -9,58 C-11,56 -11,54 -9,52 Z" fill="#f8f1e5" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M1,49 C2,52 2,56 2,59 M8,49 C9,52 9,56 9,59" stroke="#2d201a" stroke-width="1.45" stroke-linecap="round" />' +
			'</g>' +
			'<g class="lynx-leg-front-near" transform="translate(97,74)">' +
			'<path d="M2,27 C2,36 2,44 3,51 L17,51 C18,44 18,36 17,27 Z" fill="url(#lynx-coat)" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<circle cx="7" cy="35" r="2.0" fill="#4a2c1d" /><circle cx="12" cy="42" r="2.0" fill="#4a2c1d" /><circle cx="7" cy="46" r="1.7" fill="#4a2c1d" />' +
			'<path d="M-2,0 C-4,9 -4,19 0,25 L19,25 C23,19 23,9 21,0 Z" fill="url(#lynx-spine)" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M-2,13 C5,15 14,15 21,13" fill="none" stroke="#235390" stroke-width="1.4" />' +
			'<circle cx="9.5" cy="6.5" r="6.6" fill="#ffffff" stroke="#2d201a" stroke-width="1.3" />' +
			'<path d="M6.3,6.7 L8.9,9.3 L13.4,4.3" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />' +
			'<path d="M8.9,10.2 L14.1,5.5" fill="none" stroke="#f97316" stroke-width="1.6" stroke-linecap="round" />' +
			'<rect x="0" y="24" width="19" height="6.2" rx="2.2" fill="#4b8fe8" stroke="#2d201a" stroke-width="1.7" />' +
			'<path d="M5,24.5 L5,29.5 M10,24.5 L10,29.5 M15,24.5 L15,29.5" stroke="#1e40af" stroke-width="1" />' +
			'<path d="M1,51 C2,44 9,42 18,43 C24,44 27,49 25,55 C23,59 6,59 1,57 C-1,56 -1,53 1,51 Z" fill="#f8f1e5" stroke="#2d201a" stroke-width="1.9" stroke-linejoin="round" />' +
			'<path d="M10,46 C11,50 11,54 11,58 M17,46 C18,50 18,54 18,58" stroke="#2d201a" stroke-width="1.45" stroke-linecap="round" />' +
			'</g>' +
			'<g class="lynx-head" transform="translate(130,45)"><g id="lynx-face">' +
			'<g class="lynx-pompom">' +
			'<path d="M-14,-29 C-16,-35 -12,-40 -6,-39 C-2,-42 4,-41 7,-37 C12,-36 14,-30 11,-25 C12,-20 7,-17 2,-19 C-4,-17 -11,-19 -13,-24 C-16,-25 -16,-28 -14,-29 Z" fill="#68b5ff" stroke="#2d201a" stroke-width="1.7" stroke-linejoin="round" />' +
			'<path d="M-9,-33 Q-4,-37 2,-33 M-8,-27 Q-3,-30 3,-27" fill="none" stroke="#3b82f6" stroke-width="1.15" stroke-linecap="round" opacity="0.7" />' +
			'</g>' +
			'<g class="lynx-ear-far">' +
			'<path d="M10,-19 L16,-36 L22,-16 Z" fill="#efa967" stroke="#2d201a" stroke-width="1.7" stroke-linejoin="round" />' +
			'<path d="M13,-21 L16,-31 L19,-19 Z" fill="#fbf5eb" />' +
			'<path d="M14.5,-34 C15,-39 17,-43 20,-44 L18.5,-39 L22,-42 C20,-38 18.5,-34 17.5,-30 Z" fill="#1f1917" />' +
			'</g>' +
			'<path d="M-21,-3 C-22,-19 -10,-30 5,-29 C17,-28 24,-20 25,-9 Z" fill="url(#lynx-spine)" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<path d="M-12,-24 C-11,-17 -11,-11 -13,-5 M-1,-28 C0,-21 0,-15 -1,-9 M10,-27 C11,-21 11,-16 10,-11" fill="none" stroke="#235390" stroke-width="1.25" opacity="0.72" />' +
			'<g class="lynx-ear-near">' +
			'<path d="M-15,-12 C-17,-20 -16,-29 -12,-35 C-6,-30 -1,-23 0,-15 Z" fill="#1f1917" stroke="#2d201a" stroke-width="1.6" stroke-linejoin="round" />' +
			'<path d="M-13,-14 C-14,-21 -13,-28 -10,-32 C-6,-28 -3,-22 -2,-15 Z" fill="#fbf5eb" />' +
			'<path d="M-11,-26 L-8,-24 L-11,-21 L-7,-19 L-10,-16" fill="none" stroke="#c8b39a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" />' +
			'<path d="M-13.5,-33 C-16,-38 -19,-42 -21,-43 L-18,-38 L-22,-39 C-19,-35 -16,-32 -14,-28 Z" fill="#1f1917" />' +
			'</g>' +
			'<path d="M-18,-2 L-23,5 L-17,8 L-21,15 L-13,15 L-14,21 L-5,18 L0,22 L6,17 L13,17 L18,10 L14,-3 Z" fill="url(#lynx-ruff)" stroke="#2d201a" stroke-width="1.7" stroke-linejoin="round" />' +
			'<path d="M-9,12 L-4,15 L-6,17 L-10,14 Z" fill="#2d201a" />' +
			'<circle cx="-13" cy="10" r="1.4" fill="#2d201a" /><circle cx="-10" cy="17" r="1.2" fill="#2d201a" />' +
			'<path d="M-14,-5 C-6,-13 13,-14 21,-7 L25,0 L29,5 C30,8 27,12 22,14 C16,17 9,17 2,13 C-6,10 -14,3 -14,-5 Z" fill="url(#lynx-coat)" stroke="#2d201a" stroke-width="1.75" stroke-linejoin="round" />' +
			'<path d="M-23,1 C-11,-8 8,-14 25,-9 L25,-16 C9,-21 -11,-16 -22,-6 Z" fill="#4b8fe8" stroke="#2d201a" stroke-width="1.8" stroke-linejoin="round" />' +
			'<path d="M-17,-5 L-16,0 M-11,-9 L-10,-3 M-5,-11 L-4,-6 M11,-15 L11,-10 M21,-14 L21,-9" stroke="#1e40af" stroke-width="1.05" opacity="0.68" />' +
			'<g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round">' +
			'<path d="M17,-15.5 L17,-10.2 M14.4,-12.8 L19.6,-12.8 M15.2,-14.6 L18.8,-11.0 M18.8,-14.6 L15.2,-11.0" />' +
			'</g>' +
			'<circle cx="4.5" cy="-12.2" r="5.1" fill="#ffffff" stroke="#2d201a" stroke-width="1.15" />' +
			'<path d="M2.0,-12.2 L4.0,-10.1 L7.4,-13.7" fill="none" stroke="#2563eb" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" />' +
			'<path d="M4.2,-9.4 L7.9,-12.8" fill="none" stroke="#f97316" stroke-width="1.3" stroke-linecap="round" />' +
			'<path d="M3,-5.5 C7,-8.5 14,-8 16,-4 C16,0 13,4 8,4 C3,4 1,0 3,-5.5 Z" fill="#fdf6eb" opacity="0.92" />' +
			'<circle cx="15" cy="-7.5" r="0.9" fill="#4a2c1d" /><circle cx="18.5" cy="-6.8" r="0.9" fill="#4a2c1d" />' +
			'<circle cx="4" cy="5.5" r="1.15" fill="#4a2c1d" /><circle cx="7.5" cy="4.2" r="1.05" fill="#4a2c1d" />' +
			'<circle cx="10.5" cy="6.2" r="1.1" fill="#4a2c1d" /><circle cx="6.2" cy="7.8" r="1.0" fill="#4a2c1d" />' +
			'<path d="M13,8 C15,5.5 21,5 27,6.5 C29.5,8 28.5,12.5 24,14.2 C18,16 12,13.5 13,8 Z" fill="#fdf6eb" />' +
			'<path d="M16,13.8 C20,16.8 25.5,16 27.5,12.8" fill="#fdf6eb" stroke="#2d201a" stroke-width="1.5" stroke-linecap="round" />' +
			'<g class="lynx-eyes">' +
			'<path d="M20.2,-2.2 C21.2,-5.6 24.4,-5.4 25.0,-2.0 C24.0,1.0 21.0,1.0 20.2,-2.2 Z" fill="url(#lynx-anime-iris)" stroke="#2d201a" stroke-width="1.5" />' +
			'<path d="M24.2,-4.4 L26.5,-5.0" stroke="#2d201a" stroke-width="1.5" stroke-linecap="round" />' +
			'<path d="M4.2,-1.6 C6.0,-5.8 11.8,-5.8 14.0,-1.8 C12.0,1.6 6.2,1.6 4.2,-1.6 Z" fill="url(#lynx-anime-iris)" stroke="#2d201a" stroke-width="1.6" />' +
			'<path d="M3.2,-1.8 C5.5,-6.6 12.2,-6.6 14.6,-2.0" fill="none" stroke="#1f1917" stroke-width="2.1" stroke-linecap="round" />' +
			'<path d="M4.2,-1.6 C0.5,0.2 -2.2,4.2 -3.5,9.2" fill="none" stroke="#1f1917" stroke-width="2.0" stroke-linecap="round" />' +
			'<path d="M7.5,-6.8 Q10.5,-8.0 13.0,-6.6" fill="none" stroke="#2d201a" stroke-width="1.5" stroke-linecap="round" />' +
			'<ellipse class="lynx-pupil-l" cx="9.6" cy="-1.7" rx="1.7" ry="2.5" fill="#1f1917" />' +
			'<ellipse class="lynx-pupil-r" cx="22.8" cy="-1.8" rx="1.2" ry="2.3" fill="#1f1917" />' +
			'<circle cx="8.1" cy="-2.9" r="1.15" fill="#ffffff" />' +
			'<circle cx="21.9" cy="-2.9" r="0.95" fill="#ffffff" />' +
			'</g>' +
			'<g class="lynx-snow-head" opacity="0">' +
			'<path d="M-13,-35 C-9,-42 1,-43 8,-37 C5,-33 -4,-32 -11,-33 Z" fill="#ffffff" stroke="#bae6fd" stroke-width="0.9" />' +
			'<path d="M-15,-22 C-5,-31 11,-31 22,-21 C15,-19 3,-19 -11,-19 Z" fill="#ffffff" stroke="#bae6fd" stroke-width="0.9" />' +
			'<circle cx="9" cy="-16" r="1.4" fill="#ffffff" /><circle cx="-5" cy="-16" r="1.3" fill="#ffffff" />' +
			'</g>' +
			'<g class="lynx-eyes-happy" style="display:none">' +
			'<path d="M4.2,-1.2 Q9.0,-5.4 13.8,-1.2" fill="none" stroke="#1f1917" stroke-width="2.1" stroke-linecap="round" />' +
			'<path d="M4.2,-1.2 C0.5,0.6 -2.2,4.4 -3.5,9.2" fill="none" stroke="#1f1917" stroke-width="1.9" stroke-linecap="round" />' +
			'<path d="M20.2,-1.6 Q22.8,-4.8 25.2,-1.6" fill="none" stroke="#1f1917" stroke-width="1.9" stroke-linecap="round" />' +
			'</g>' +
			'<path d="M24.2,4.4 C26.4,3.8 28.8,4.2 29.8,5.4 L27.4,8.2 C25.6,7.6 24.4,6.2 24.2,4.4 Z" fill="#c4685c" stroke="#2d201a" stroke-width="1.35" stroke-linejoin="round" />' +
			'<path d="M27.4,8.2 L26.6,10.5 M17.5,11.0 C21.2,13.6 25.0,12.8 27.6,10.2" fill="none" stroke="#2d201a" stroke-width="1.5" stroke-linecap="round" />' +
			'<circle cx="17.8" cy="8.2" r="0.65" fill="#2d201a" /><circle cx="20.0" cy="8.6" r="0.65" fill="#2d201a" /><circle cx="22.2" cy="8.8" r="0.65" fill="#2d201a" />' +
			'<circle cx="18.6" cy="9.9" r="0.65" fill="#2d201a" /><circle cx="20.8" cy="10.2" r="0.65" fill="#2d201a" />' +
			'<path d="M17,9.0 L7,8.4 M17,10.4 L6,12.2 M28.5,8.0 L37,7.5 M28.5,9.4 L37.5,11.2" stroke="#2d201a" stroke-width="0.95" stroke-linecap="round" opacity="0.82" />' +
			'</g></g></g>' +
			`<g class="lynx-lift" transform="translate(92 12)">
			  <g stroke="#2d201a" stroke-width="2" stroke-linejoin="round" fill="url(#lynx-coat)">
			    <path d="M-15 119 Q-49 140 -32 154 Q-19 159 -7 135Z"/>
			    <path d="M-33 142 Q-42 156 -28 155 L-20 151Z" fill="#241916"/>
			    <path d="M0 0 Q-31 34 -35 104 Q-39 141 0 145 Q39 141 35 104 Q31 34 0 0Z"/>
			    <ellipse cy="110" rx="23" ry="31" fill="url(#lynx-ruff)" stroke="none"/>
			    <g id="lynx-haunch">
			      <path d="M-19 106 Q-43 111 -32 139 L-26 158 Q-18 167 -10 155 L-12 139 Q-4 116 -19 106Z"/>
			      <ellipse cx="-18" cy="156" rx="12" ry="10" fill="#fbf5eb"/>
			      <path d="M-22 165v-6m7 6v-6"/>
			      <circle cx="-26" cy="121" r="2"/><circle cx="-20" cy="132" r="2"/>
			    </g>
			    <use href="#lynx-haunch" transform="scale(-1 1)"/>
			    <path d="M0 0 Q-36 37 -31 99 Q0 113 31 99 Q36 37 0 0Z" fill="url(#lynx-spine)"/>
			    <path d="M0 62v41m-10-13 20-15m-20 0 20 15" stroke="white"/>
			    <g id="lynx-paw" class="lynx-paw">
			      <path d="M-34 74 L-30 110 Q-17 120 -13 104 L-12 76Z"/>
			      <path d="M-14 52 Q-40 42 -36 84 L-12 86 Q-6 68 -14 52Z" fill="url(#lynx-spine)"/>
			      <path d="M-36 77 L-11 79" stroke="#235390"/>
			      <ellipse cx="-21" cy="109" rx="12" ry="11" fill="#fbf5eb"/>
			      <path d="M-25 119v-6m8 6v-6"/>
			      <circle cx="-25" cy="91" r="1.7"/><circle cx="-19" cy="96" r="1.7"/>
			    </g>
			    <use href="#lynx-paw" transform="scale(-1 1) translate(0 -5)"/>
			    <path d="M-27 44 Q0 60 27 44 L25 60 Q0 73 -25 60Z" fill="url(#lynx-scarf-grad)"/>
			  </g>
			  <path class="lynx-lift-snow" fill="white" stroke="#bae6fd" d="M-36 60 Q-34 46 -20 51 L-15 58 Q-23 55 -29 62 Q-35 67 -36 60 M17 54 Q31 43 36 58 Q34 64 28 58 L20 60Z"/>
			  <use href="#lynx-face" transform="translate(-5 34) rotate(12) scale(1.3)"/>
			</g></svg>`
		);
	}

	/* SVG сугроба-норки */
	function buildDenSvg() {
		return (
			'' +
			'<svg viewBox="0 0 172 124" width="120" height="88" xmlns="http://www.w3.org/2000/svg">' +
			'<path d="M20,82 L4,64 L22,66 L10,48 L30,54 L20,38 L42,46 L42,82 Z" fill="#0f766e" />' +
			'<path d="M152,82 L168,64 L150,66 L162,48 L142,54 L152,38 L130,46 L130,82 Z" fill="#115e59" />' +
			'<path d="M12,50 L24,54 L16,64 M160,50 L148,54 L156,64" fill="none" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round" opacity="0.85" />' +
			'<path d="M4,114 C4,80 22,66 48,68 C62,70 68,90 68,114 Z" fill="#cbd5e1" />' +
			'<path d="M7,113 C8,83 24,70 48,72 C60,73 65,90 66,113 Z" fill="#f1f5f9" />' +
			'<path d="M168,114 C168,80 150,66 124,68 C110,70 104,90 104,114 Z" fill="#cbd5e1" />' +
			'<path d="M165,113 C164,83 148,70 124,72 C112,73 107,90 106,113 Z" fill="#f1f5f9" />' +
			'<path d="M18,114 C18,46 46,16 86,16 C126,16 154,46 154,114 Z" fill="#cbd5e1" />' +
			'<path d="M23,112 C25,50 49,19 86,19 C123,19 147,50 149,112 Z" fill="#f8fafc" />' +
			'<path d="M36,52 C48,26 66,19 86,19 C108,19 126,28 136,52 C121,44 104,49 87,42 C68,35 50,48 36,52 Z" fill="#ffffff" />' +
			'<path d="M12,92 C20,76 34,72 48,74 C38,79 26,84 12,92 Z" fill="#ffffff" opacity="0.9" />' +
			'<path d="M160,92 C152,76 138,72 124,74 C134,79 146,84 160,92 Z" fill="#ffffff" opacity="0.9" />' +
			'<defs><clipPath id="bx-lynx-den-hole-clip"><path d="M44,112 C44,68 62,54 86,54 C110,54 128,68 128,112 Z" /></clipPath></defs>' +
			'<path d="M44,114 C44,68 62,54 86,54 C110,54 128,68 128,114 Z" fill="#0f172a" />' +
			'<g clip-path="url(#bx-lynx-den-hole-clip)">' +
			'<g class="lynx-den-peek" transform="translate(0, 18)" style="transition: transform 0.35s ease, opacity 0.3s ease;">' +
			'<g transform="translate(86,88) scale(1.22) translate(-64,-67)">' +
			'<circle cx="64" cy="43" r="6" fill="#68b5ff" stroke="#2d201a" stroke-width="1.4" />' +
			'<path d="M46,57 L47,40 L57,53 Z" fill="#efa967" stroke="#2d201a" stroke-width="1.4" stroke-linejoin="round" />' +
			'<path d="M46,43 L47,33 L50,42 Z" fill="#1f1917" />' +
			'<path d="M82,57 L81,40 L71,53 Z" fill="#efa967" stroke="#2d201a" stroke-width="1.4" stroke-linejoin="round" />' +
			'<path d="M82,43 L81,33 L78,42 Z" fill="#1f1917" />' +
			'<path d="M47,58 C48,48 56,45 64,45 C72,45 80,48 81,58 Z" fill="#4895ef" stroke="#2d201a" stroke-width="1.4" />' +
			'<rect x="45" y="55" width="38" height="6" rx="2.5" fill="#3b82f6" stroke="#2d201a" stroke-width="1.4" />' +
			'<circle cx="64" cy="58" r="2.6" fill="#ffffff" stroke="#2d201a" stroke-width="0.9" />' +
			'<path d="M43,69 L36,76 L46,79 L82,79 L92,76 L85,69 Z" fill="#fbf5eb" stroke="#2d201a" stroke-width="1.4" stroke-linejoin="round" />' +
			'<ellipse cx="64" cy="69" rx="18" ry="11.5" fill="#efa967" stroke="#2d201a" stroke-width="1.4" />' +
			'<ellipse cx="64" cy="74" rx="8" ry="4.5" fill="#fbf5eb" />' +
			'<path d="M52,67.5 C54,65 58.5,65 60,67.5 C58.5,69.8 54,69.8 52,67.5 Z" fill="#f59e0b" stroke="#2d201a" stroke-width="1.2" />' +
			'<path d="M68,67.5 C69.5,65 74,65 76,67.5 C74,69.8 69.5,69.8 68,67.5 Z" fill="#f59e0b" stroke="#2d201a" stroke-width="1.2" />' +
			'<ellipse class="den-eye-l" cx="56" cy="67.5" rx="1.3" ry="2.0" fill="#1f1917" />' +
			'<ellipse class="den-eye-r" cx="72" cy="67.5" rx="1.3" ry="2.0" fill="#1f1917" />' +
			'<circle cx="54.8" cy="66.5" r="0.85" fill="#ffffff" />' +
			'<circle cx="70.8" cy="66.5" r="0.85" fill="#ffffff" />' +
			'<path d="M61.5,72.5 L66.5,72.5 L64,75 Z" fill="#c26b5c" stroke="#2d201a" stroke-width="1" stroke-linejoin="round" />' +
			'</g>' +
			'</g>' +
			'</g>' +
			'<path d="M58,60 L61,74 L65,58 Z" fill="#bae6fd" opacity="0.92" />' +
			'<path d="M74,55 L77,67 L80,55 Z" fill="#e0f2fe" opacity="0.95" />' +
			'<path d="M94,55 L97,70 L101,56 Z" fill="#bae6fd" opacity="0.92" />' +
			'<path d="M110,61 L113,72 L116,63 Z" fill="#7dd3fc" opacity="0.88" />' +
			'<ellipse cx="86" cy="114" rx="80" ry="7" fill="#e0f2fe" />' +
			'</svg>'
		);
	}

	function buildTargetFlakeSvg() {
		return (
			'' +
			'<svg viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">' +
			'<g stroke="#ffffff" stroke-width="1.9" stroke-linecap="round">' +
			'<line x1="12" y1="2" x2="12" y2="22" />' +
			'<line x1="2" y1="12" x2="22" y2="12" />' +
			'<line x1="4.9" y1="4.9" x2="19.1" y2="19.1" />' +
			'<line x1="19.1" y1="4.9" x2="4.9" y2="19.1" />' +
			'</g>' +
			'<circle cx="12" cy="12" r="2.6" fill="#38bdf8" />' +
			'</svg>'
		);
	}

	/* SVG круглого снежка, прилипшего к экрану */
	function buildSnowSplatSvg() {
		return (
			'' +
			'<svg viewBox="0 0 220 220" width="220" height="220" xmlns="http://www.w3.org/2000/svg">' +
			'<defs>' +
			'<radialGradient id="bx-splat-grad" cx="38%" cy="34%" r="65%">' +
			'<stop offset="0%" stop-color="#ffffff" />' +
			'<stop offset="68%" stop-color="#f0f9ff" />' +
			'<stop offset="100%" stop-color="#bae6fd" />' +
			'</radialGradient>' +
			'</defs>' +
			'<circle cx="42" cy="54" r="9" fill="#ffffff" stroke="#bae6fd" stroke-width="1.5" opacity="0.95" />' +
			'<circle cx="178" cy="48" r="7" fill="#ffffff" stroke="#bae6fd" stroke-width="1.4" opacity="0.92" />' +
			'<circle cx="188" cy="146" r="10" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1.5" opacity="0.92" />' +
			'<circle cx="38" cy="162" r="8" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1.4" opacity="0.9" />' +
			'<circle cx="114" cy="24" r="6" fill="#ffffff" stroke="#bae6fd" stroke-width="1.2" opacity="0.9" />' +
			'<circle cx="152" cy="188" r="6.5" fill="#e0f2fe" stroke="#bae6fd" stroke-width="1.2" opacity="0.88" />' +
			'<circle cx="72" cy="192" r="5" fill="#ffffff" stroke="#bae6fd" stroke-width="1.2" opacity="0.88" />' +
			'<circle cx="110" cy="110" r="68" fill="url(#bx-splat-grad)" stroke="#7dd3fc" stroke-width="2.5" />' +
			'<ellipse cx="88" cy="84" rx="22" ry="15" transform="rotate(-24 88 84)" fill="#ffffff" opacity="0.9" />' +
			'<path d="M62,134 C76,162 142,166 160,132 C142,152 84,152 62,134 Z" fill="#e0f2fe" opacity="0.85" />' +
			'<circle cx="136" cy="96" r="6" fill="#ffffff" opacity="0.65" />' +
			'<circle cx="102" cy="138" r="4.5" fill="#bae6fd" opacity="0.55" />' +
			'</svg>'
		);
	}

	/* SVG новогодней ёлочки */
	function buildTreeSvg(decorated) {
		const op = decorated ? '1' : '0';
		return (
			'' +
			'<svg viewBox="0 0 76 96" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
			'<ellipse cx="38" cy="89" rx="22" ry="4.5" fill="rgba(14,116,144,0.2)" />' +
			'<rect x="33" y="75" width="10" height="14" rx="2" fill="#78350f" stroke="#451a03" stroke-width="1.4" />' +
			'<polygon points="38,34 10,77 66,77" fill="#15803d" stroke="#14532d" stroke-width="1.6" stroke-linejoin="round" />' +
			'<polygon points="38,22 15,57 61,57" fill="#16a34a" stroke="#14532d" stroke-width="1.6" stroke-linejoin="round" />' +
			'<polygon points="38,11 21,39 55,39" fill="#22c55e" stroke="#14532d" stroke-width="1.6" stroke-linejoin="round" />' +
			'<path d="M23,36 Q30,41 38,36 Q46,41 53,36" fill="none" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round" opacity="0.85" />' +
			'<path d="M17,55 Q27,60 38,55 Q49,60 59,55" fill="none" stroke="#e0f2fe" stroke-width="2.2" stroke-linecap="round" opacity="0.85" />' +
			'<g class="tree-ornaments-1" style="opacity:' +
			op +
			';transition:opacity 0.35s ease">' +
			'<circle cx="31" cy="31" r="3.2" fill="#ef4444" stroke="#ffffff" stroke-width="0.7" />' +
			'<circle cx="46" cy="45" r="3.4" fill="#38bdf8" stroke="#ffffff" stroke-width="0.7" />' +
			'<circle cx="27" cy="50" r="3.2" fill="#facc15" stroke="#ffffff" stroke-width="0.7" />' +
			'<circle cx="52" cy="67" r="3.6" fill="#ef4444" stroke="#ffffff" stroke-width="0.7" />' +
			'<circle cx="24" cy="69" r="3.4" fill="#a855f7" stroke="#ffffff" stroke-width="0.7" />' +
			'<circle cx="39" cy="64" r="3.2" fill="#facc15" stroke="#ffffff" stroke-width="0.7" />' +
			'</g>' +
			'<g class="tree-ornaments-2" style="opacity:' +
			op +
			';transition:opacity 0.35s ease">' +
			'<path d="M25,35 Q38,44 50,36" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round" />' +
			'<path d="M19,53 Q38,64 56,54" fill="none" stroke="#f472b6" stroke-width="2.2" stroke-dasharray="3 3" stroke-linecap="round" />' +
			'<path d="M14,72 Q38,81 62,72" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="3 3" stroke-linecap="round" />' +
			'</g>' +
			'<g class="tree-star" style="opacity:' +
			op +
			';transition:opacity 0.35s ease">' +
			'<polygon points="38,2 40.6,8.2 47.4,8.6 42.1,13 43.8,19.6 38,16 32.2,19.6 33.9,13 28.6,8.6 35.4,8.2" fill="#facc15" stroke="#ca8a04" stroke-width="1.1" stroke-linejoin="round" />' +
			'</g>' +
			'</svg>'
		);
	}

	/* SVG подарочной коробки */
	function buildGiftSvg() {
		return (
			'' +
			'<svg viewBox="0 0 56 56" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">' +
			'<ellipse cx="28" cy="50" rx="18" ry="4" fill="rgba(14,116,144,0.2)" />' +
			'<rect x="10" y="22" width="36" height="26" rx="4" fill="#ef4444" stroke="#991b1b" stroke-width="1.8" />' +
			'<rect x="7" y="16" width="42" height="9" rx="3" fill="#f87171" stroke="#991b1b" stroke-width="1.8" />' +
			'<rect x="24" y="16" width="8" height="32" fill="#facc15" stroke="#ca8a04" stroke-width="1.2" />' +
			'<rect x="10" y="31" width="36" height="6" fill="#facc15" stroke="#ca8a04" stroke-width="1.1" />' +
			'<path d="M28,16 C22,6 13,9 16,15 C18,17 24,17 28,16 Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.4" stroke-linejoin="round" />' +
			'<path d="M28,16 C34,6 43,9 40,15 C38,17 32,17 28,16 Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.4" stroke-linejoin="round" />' +
			'<circle cx="28" cy="16" r="3.2" fill="#facc15" stroke="#ca8a04" stroke-width="1.2" />' +
			'</svg>'
		);
	}

	/* SVG снеговика */
	function buildSnowmanSvg() {
		return (
			'' +
			'<svg viewBox="0 0 84 98" width="60" height="70" xmlns="http://www.w3.org/2000/svg">' +
			'<ellipse cx="42" cy="91" rx="28" ry="5" fill="rgba(14,116,144,0.18)" />' +
			'<g class="snowman-stage-1" style="opacity:0;transition:opacity 0.35s ease">' +
			'<circle cx="42" cy="72" r="20" fill="#ffffff" stroke="#bae6fd" stroke-width="1.8" />' +
			'<path d="M27,77 C32,86 52,86 57,77 C50,82 34,82 27,77 Z" fill="#e0f2fe" />' +
			'</g>' +
			'<g class="snowman-stage-2" style="opacity:0;transition:opacity 0.35s ease">' +
			'<path d="M27,52 L11,42 M15,44 L12,38 M27,52 L13,49" stroke="#78350f" stroke-width="2.4" stroke-linecap="round" />' +
			'<path d="M57,52 L73,42 M69,44 L72,38 M57,52 L71,49" stroke="#78350f" stroke-width="2.4" stroke-linecap="round" />' +
			'<circle cx="42" cy="49" r="14.5" fill="#ffffff" stroke="#bae6fd" stroke-width="1.6" />' +
			'<circle cx="42" cy="45" r="1.8" fill="#0f172a" />' +
			'<circle cx="42" cy="51" r="1.8" fill="#0f172a" />' +
			'<circle cx="42" cy="57" r="1.8" fill="#0f172a" />' +
			'<path d="M31,37 Q42,42 53,37" fill="none" stroke="#0284c7" stroke-width="4.2" stroke-linecap="round" />' +
			'<path d="M48,38 L52,49" stroke="#0369a1" stroke-width="3.4" stroke-linecap="round" />' +
			'</g>' +
			'<g class="snowman-stage-3" style="opacity:0;transition:opacity 0.35s ease">' +
			'<circle cx="42" cy="27" r="11" fill="#ffffff" stroke="#bae6fd" stroke-width="1.5" />' +
			'<circle cx="38" cy="24" r="1.5" fill="#0f172a" />' +
			'<circle cx="46" cy="24" r="1.5" fill="#0f172a" />' +
			'<polygon points="42,26 54,28.5 42,30" fill="#f97316" />' +
			'<path d="M37,31 Q42,34.5 47,31" fill="none" stroke="#334155" stroke-width="1.3" stroke-linecap="round" />' +
			'<polygon points="34,18 50,18 48,6 36,6" fill="#0284c7" stroke="#0c4a6e" stroke-width="1.3" stroke-linejoin="round" />' +
			'<line x1="33" y1="18" x2="51" y2="18" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" />' +
			'</g>' +
			'</svg>'
		);
	}

	class BitrixLynx {
		constructor(options) {
			this.opts = Object.assign({}, DEFAULTS, options || {});
			this.audio = new LynxAudio();
			this.audio.enabled = !!this.opts.soundEnabled;

			this.state = 'PEEKING';
			this.disabled = true;
			this.dismissed = safeStorageGet(DISMISSED_KEY) === '1';
			this.bitrixEditPaused = false;
			this.catchCount = 0;

			this.pos = { x: 0, y: 0 };
			this.facing = -1;
			this.mouse = {
				x: global.innerWidth * 0.5,
				y: global.innerHeight * 0.45,
				clientX: global.innerWidth * 0.5,
				clientY: global.innerHeight * 0.45,
				trail: [],
				chasing: false,
				active: false,
				lastMoveAt: Date.now(),
			};
			this.fleeTarget = { x: 0, y: 0 };
			this.fleeTimer = 0;
			this.caughtTimer = 0;
			this.lastFleeAt = 0;

			this.walkCycle = 0;
			this.rafId = null;
			this.lastFrameTime = 0;
			this.bubbleTimeout = null;
			this.wishTimeout = null;
			this.bxCheckInterval = null;
			this.splatTimeout = null;
			this.splatCleanupTimeout = null;

			/* Снеговик */
			this.snowmanStage = 0;
			this.buildPhase = 'GATHER';
			this.buildTarget = { x: 0, y: 0 };
			this.forceSnowmanRequested = false;

			/* Ёлочки и подарки */
			this.placedTrees = [];
			this.placedGifts = [];
			this.treeAction = {
				phase: 'GO_DEN',
				timer: 0,
				mainTree: null,
				targets: [],
				targetIdx: 0,
				carrying: false,
				collectMode: false,
			};

			/* Бросок снежка в экран */
			this.snowballThrow = {
				phase: 'WINDUP',
				timer: 0,
				startX: 0,
				startY: 0,
			};

			this.idleTimer = 0;
			this.idleKind = 'WANDER';
			this.idleSubTimer = 0;
			this.idleTarget = { x: 0, y: 0 };
			this.idleShake = 0;
			this.idleHopY = 0;
			this.snowCover = 0;
			this.groomDuration = 2.4;
			this.actorTiltDeg = 0;
			this.lastIdleActionAt = Date.now();
			this.lastPageActivityAt = Date.now();

			/* Ловля снежинки и мышкование */
			this.targetFlake = { x: 0, y: 0, vx: 0, vy: 0, phase: 0, timer: 0 };
			this.mouseHunt = {
				phase: 'STALK',
				timer: 0,
				start: { x: 0, y: 0 },
				spot: { x: 0, y: 0 },
			};

			this._boundMouseMove = this._onMouseMove.bind(this);
			this._boundScroll = this._onScroll.bind(this);
			this._boundResize = this._onResize.bind(this);
			this._boundPageActivity = this._onPageActivity.bind(this);
			this._boundDenClick = this._onDenClick.bind(this);
			this._boundCloseClick = this._onCloseClick.bind(this);
			this._boundSnowmanClick = this._onSnowmanClick.bind(this);
			this._boundActorClick = this._onActorClick.bind(this);
		}

		init() {
			if (this.dismissed) {
				return this;
			}
			if (
				this.opts.respectTouchDevices &&
				global.matchMedia &&
				global.matchMedia('(pointer: coarse)').matches
			) {
				return this;
			}
			this.pageScroller = document.getElementById('page-scroll');
			this.motion = matchMedia('(prefers-reduced-motion: reduce)');
			this._mountDom();
			this._onResize();
			this.observer = new ResizeObserver(this._boundResize);
			this.observer.observe(this.pageScroller);
			this._syncSnowfall();
			this._bindEvents();

			this._setState('HIDDEN_IN_DEN');
			this.actorEl.style.opacity = '0';

			this.lastFrameTime = performance.now();
			this._loop(this.lastFrameTime);
			return this;
		}

		_mountDom() {
			this.rootEl = document.createElement('div');
			this.rootEl.className = 'bx-lynx-root';

			this.snowLayerEl = document.createElement('div');
			this.snowLayerEl.className = 'bx-lynx-snow-layer';

			this.actorEl = document.createElement('button');
			this.actorEl.type = 'button';
			this.actorEl.setAttribute('aria-label', 'Погладить рысь. Перемещайте стрелками или перетащите.');
			this.actorEl.className = 'bx-lynx-actor';
			this.actorEl.innerHTML = buildLynxSvg();

			this.bubbleEl = document.createElement('div');
			this.bubbleEl.className = 'bx-lynx-bubble';

			this.wishEl = document.createElement('div');
			this.wishEl.className = 'bx-lynx-wish';

			this.denEl = document.createElement('div');
			this.denEl.className = 'bx-lynx-den';
			this.denEl.dataset.side = this.opts.denSide;
			this.denEl.innerHTML =
				buildDenSvg() +
				'<span class="bx-lynx-den-badge">Спрятать рысь</span>' +
				'<button type="button" class="bx-lynx-close" title="Скрыть виджет с рысью" aria-label="Скрыть виджет с рысью">&times;</button>';
			this.closeEl = this.denEl.querySelector('.bx-lynx-close');

			this.snowmanEl = document.createElement('div');
			this.snowmanEl.className = 'bx-lynx-snowman';
			this.snowmanEl.dataset.side = this.opts.denSide;
			this.snowmanEl.title = 'Кликните, чтобы рассыпать снеговика';
			this.snowmanEl.innerHTML = buildSnowmanSvg();

			this.snowballCarryEl = document.createElement('div');
			this.snowballCarryEl.className = 'bx-lynx-snowball-carry';

			this.treeCarryEl = document.createElement('div');
			this.treeCarryEl.className = 'bx-lynx-tree-carry';
			this.treeCarryEl.innerHTML = buildTreeSvg(true);

			this.snowballFlyEl = document.createElement('div');
			this.snowballFlyEl.className = 'bx-lynx-snowball-fly';

			this.snowSplatEl = document.createElement('div');
			this.snowSplatEl.className = 'bx-lynx-snow-splat';
			this.snowSplatEl.innerHTML = buildSnowSplatSvg();

			this.targetFlakeEl = document.createElement('div');
			this.targetFlakeEl.className = 'bx-lynx-target-flake';
			this.targetFlakeEl.innerHTML = buildTargetFlakeSvg();

			this.mouseMoundEl = document.createElement('div');
			this.mouseMoundEl.className = 'bx-lynx-mouse-mound';

			this.rootEl.appendChild(this.snowLayerEl);
			this.rootEl.appendChild(this.snowmanEl);
			this.rootEl.appendChild(this.mouseMoundEl);
			this.rootEl.appendChild(this.targetFlakeEl);
			this.rootEl.appendChild(this.snowballCarryEl);
			this.rootEl.appendChild(this.treeCarryEl);
			this.rootEl.appendChild(this.actorEl);
			this.rootEl.appendChild(this.bubbleEl);
			this.rootEl.appendChild(this.wishEl);
			this.rootEl.appendChild(this.denEl);
			this.rootEl.appendChild(this.snowballFlyEl);
			this.rootEl.appendChild(this.snowSplatEl);
			document.body.appendChild(this.rootEl);

			this.svgParts = {
				flip: this.actorEl.querySelector('.lynx-flip-group'),
				legBF: this.actorEl.querySelector('.lynx-leg-back-far'),
				legFF: this.actorEl.querySelector('.lynx-leg-front-far'),
				legBN: this.actorEl.querySelector('.lynx-leg-back-near'),
				legFN: this.actorEl.querySelector('.lynx-leg-front-near'),
				shadow: this.actorEl.querySelector('.lynx-shadow'),
				tail: this.actorEl.querySelector('.lynx-tail'),
				head: this.actorEl.querySelector('.lynx-head'),
				body: this.actorEl.querySelector('.lynx-body'),
				scarfTails: this.actorEl.querySelector('.lynx-scarf-tails'),
				pompom: this.actorEl.querySelector('.lynx-pompom'),
				earNear: this.actorEl.querySelector('.lynx-ear-near'),
				earFar: this.actorEl.querySelector('.lynx-ear-far'),
				eyes: this.actorEl.querySelector('.lynx-eyes'),
				eyesHappy: this.actorEl.querySelector('.lynx-eyes-happy'),
				snowBody: this.actorEl.querySelector('.lynx-snow-body'),
				liftSnow: this.actorEl.querySelector('.lynx-lift-snow'),
				snowHead: this.actorEl.querySelector('.lynx-snow-head'),
				snowTail: this.actorEl.querySelector('.lynx-snow-tail'),
				pupilL: this.actorEl.querySelector('.lynx-pupil-l'),
				pupilR: this.actorEl.querySelector('.lynx-pupil-r'),
				denPeek: this.denEl.querySelector('.lynx-den-peek'),
				denBadge: this.denEl.querySelector('.bx-lynx-den-badge'),
				snowmanS1: this.snowmanEl.querySelector('.snowman-stage-1'),
				snowmanS2: this.snowmanEl.querySelector('.snowman-stage-2'),
				snowmanS3: this.snowmanEl.querySelector('.snowman-stage-3'),
			};
		}

		_syncSnowfall() {
			if (!this.snowLayerEl) return;
			const active = !!this.opts.snowfallEnabled && !this.bitrixEditPaused;
			this.snowLayerEl.innerHTML = '';
			if (!active) return;

			const count = 26;
			for (let i = 0; i < count; i++) {
				const flake = document.createElement('span');
				flake.className = 'bx-lynx-snowflake';
				const size = 3 + Math.random() * 5;
				const left = Math.random() * 100;
				const duration = 7 + Math.random() * 9;
				const delay = -Math.random() * duration;
				const drift = Math.round((Math.random() - 0.5) * 70);
				flake.style.width = size.toFixed(1) + 'px';
				flake.style.height = size.toFixed(1) + 'px';
				flake.style.left = left.toFixed(1) + '%';
				flake.style.animationDuration = duration.toFixed(1) + 's';
				flake.style.animationDelay = delay.toFixed(1) + 's';
				flake.style.setProperty('--snow-drift', drift + 'px');
				this.snowLayerEl.appendChild(flake);
			}
		}

		_bindEvents() {
			this.pageScroller.addEventListener('scroll', this._boundScroll, { passive: true });
			global.addEventListener('pointermove', this._boundMouseMove, { passive: true });
			global.addEventListener('resize', this._boundResize, { passive: true });
			global.addEventListener('mousedown', this._boundPageActivity, {
				passive: true,
			});
			global.addEventListener('keydown', this._boundPageActivity, {
				passive: true,
			});
			global.addEventListener('wheel', this._boundPageActivity, {
				passive: true,
			});
			this.denEl.addEventListener('click', this._boundDenClick);
			if (this.closeEl)
				this.closeEl.addEventListener('click', this._boundCloseClick);
			this.snowmanEl.addEventListener('click', this._boundSnowmanClick);
			this.actorEl.addEventListener('click', this._boundActorClick);
			this.actorEl.addEventListener('pointerdown', e => {
				if (!e.isPrimary || e.button !== 0 || this.grip) return;
				this.actorEl.setPointerCapture(e.pointerId);
				this.wasDragged = false;
				this.grip = { id: e.pointerId, x: e.clientX, y: e.clientY,
					peak: e.clientX, peakTime: e.timeStamp, direction: 0, strokes: 0 };
				this.holdTimer = setTimeout(() => this._lift(), 180);
			});
			this.actorEl.addEventListener('pointermove', e => {
				const grip = this.grip;
				if (!grip || grip.id !== e.pointerId) return;
				if (!this.wasDragged && Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 5) return;
				grip.x = e.clientX;
				grip.y = e.clientY;
				if (!this.wasDragged) this._lift();
				if (this.snowCover > 0) this._checkShake(e.timeStamp);
			});
			for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
				this.actorEl.addEventListener(name, e => {
					if (this.grip?.id === e.pointerId) this._release(e.type === 'pointerup' ? e : null);
				});
			}
			this.actorEl.addEventListener('contextmenu', e => e.preventDefault());
			this.actorEl.addEventListener('keydown', e => {
				const step = { ArrowLeft: [-32,0], ArrowRight: [32,0], ArrowUp: [0,-32], ArrowDown: [0,32] }[e.key];
				if (!step || this.grip) return;
				e.preventDefault();
				this._restAt(this.pos.x - this._pageX + step[0], this.pos.y - this._pageY + step[1]);
			});
		}

		_restAt(x, y) {
			this._clearActivityProps();
			this.pos.x = this._pageX + Math.max(55, Math.min(innerWidth - 55, x));
			this.pos.y = this._pageY + Math.max(this.top + 46, Math.min(this.bottom - 42, y));
			this.actorEl.style.opacity = '1';
			this._setState('RESTING');
			this.lastPageActivityAt = Date.now();
			this.restUntil = Date.now() + 5000;
		}

		_welcome() {
			const den = this._getDenCenter();
			this.facing = this.opts.denSide === 'right' ? -1 : 1;
			this._restAt(den.x + this.facing * 155, den.y - 36);
			if (!this.motion.matches) {
				this.exit = { from: den, to: { ...this.pos }, elapsed: 0 };
				Object.assign(this.pos, den);
				this.actorEl.style.opacity = '0';
				this._setState('LEAVING_DEN');
			}
			try {
				if (sessionStorage.getItem('lynx-welcome')) return;
				sessionStorage.setItem('lynx-welcome', '1');
			} catch {}
			this._say('Привет! Давай погуляем? Зажми меня и перетащи.', 3400, true);
		}

		_lift() {
			clearTimeout(this.holdTimer);
			this.wasDragged = true;
			this.grip.previousX = this.grip.x;
			this.grip.angularSpeed = 75 * this.facing;
			this._restAt(this.grip.x, this.grip.y + 46);
			this.actorEl.classList.add('is-held');
			this._reply('lift', ['Ой! А лапы куда девать?', 'Так вот как летают птицы…', 'Везите меня в столовую, пожалуйста!']);
		}

		_checkShake(time) {
			const g = this.grip;
			const dx = g.x - g.peak;
			const direction = Math.sign(dx);
			if (time - g.peakTime > 300) {
				g.strokes = 0;
				g.direction = 0;
			} else if (direction !== g.direction) {
				if (Math.abs(dx) < 64) return;
				g.direction = direction;
				g.strokes++;
			}
			g.peak = g.x;
			g.peakTime = time;
			if (g.strokes < 3) return;
			const count = Math.ceil(8 + this.snowCover * 18);
			this.snowCover = 0;
			g.shaken = true;
			for (const side of [-1, 1]) {
				this._spawnParticle(this.pos.x + side * 22, this.pos.y - 14, '#e0f2fe', count);
			}
			this._say('Апчхи! Весь снег слетел!', 2400, true);
		}

		_swing(dt) {
			const grip = this.grip;
			const dx = grip.x - grip.previousX;
			grip.previousX = grip.x;
			// Смещение точки подвеса отклоняет тело, затем тяжесть и трение гасят колебания.
			let angle = Math.max(-40, Math.min(40, this.actorTiltDeg + dx * 0.48));
			grip.angularSpeed -= (65 * angle + 4.5 * grip.angularSpeed) * dt;
			angle += grip.angularSpeed * dt;
			this.actorTiltDeg = this.motion.matches || (Math.abs(angle) < 0.05 && Math.abs(grip.angularSpeed) < 0.2) ? 0 : angle;
			this.actorEl.style.setProperty('--paw-angle', `${this.actorTiltDeg * 0.4}deg`);
		}

		_release(event) {
			clearTimeout(this.holdTimer);
			const grip = this.grip;
			this.grip = null;
			if (!this.wasDragged) return;
			this.actorEl.classList.remove('is-held');
			this.mouse.active = false;
			this.mouse.trail.length = 0;
			this.mouse.chasing = false;
			this.lastFleeAt = Date.now();
			this._restAt(event?.clientX ?? grip.x, (event?.clientY ?? grip.y) + 60);
			if (!event) this.bubbleEl.style.opacity = '0';
			else if (!grip.shaken) this._reply('land', ['Все четыре лапы на месте!', 'Мур-р. Отсюда лучше видно.', 'А можно ещё кружок?']);
		}
		get _pageX() {
		    return this.pageScroller === window
		        ? window.scrollX
		        : this.pageScroller.scrollLeft;
		}
		
		get _pageY() {
		    return this.pageScroller === window
		        ? window.scrollY
		        : this.pageScroller.scrollTop;
		}
		_getDocBounds() {
			if (this.pageScroller !== window) {
			    return {
			        width: this.pageScroller.scrollWidth,
			        height: this.pageScroller.scrollHeight
			            + this.pageScroller.getBoundingClientRect().top
			    };
			}
			
			const docEl = document.documentElement;
			const body = document.body;
			return {
				width: Math.max(
					global.innerWidth,
					docEl ? docEl.scrollWidth : 0,
					body ? body.scrollWidth : 0,
				),
				height: Math.max(
					global.innerHeight,
					docEl ? docEl.scrollHeight : 0,
					body ? body.scrollHeight : 0,
				),
			};
		}

		_getDenCenter() {
			const rect = this.denEl.getBoundingClientRect();
			return {
				x: rect.left + rect.width * 0.5 + this._pageX,
				y: rect.top + rect.height * 0.62 + this._pageY,
			};
		}

		_getSnowmanCenter() {
			const rect = this.snowmanEl.getBoundingClientRect();
			return {
				x: rect.left + rect.width * 0.5 + this._pageX,
				y: rect.top + rect.height * 0.7 + this._pageY,
			};
		}

		_syncSnowmanVisual() {
			if (!this.snowmanEl || !this.svgParts) return;
			this.snowmanEl.classList.toggle('is-visible', this.snowmanStage > 0);
			this.svgParts.snowmanS1.style.opacity =
				this.snowmanStage >= 1 ? '1' : '0';
			this.svgParts.snowmanS2.style.opacity =
				this.snowmanStage >= 2 ? '1' : '0';
			this.svgParts.snowmanS3.style.opacity =
				this.snowmanStage >= 3 ? '1' : '0';
		}

		_syncDenPosition() {
			this.denEl.dataset.side = this.opts.denSide;
			if (this.snowmanEl) {
				this.snowmanEl.dataset.side = this.opts.denSide;
			}
			const den = this._getDenCenter();
			if (
				this.state === 'HIDDEN_IN_DEN' ||
				this.state === 'PEEKING' ||
				this.state === 'BITRIX_PAUSED'
			) {
				this.pos.x = den.x;
				this.pos.y = den.y;
			}
		}

		_setState(next) {
			if (this.state === next) return;
			const prev = this.state;
			this.state = next;

			if (prev === 'DECORATE_TREE' && next !== 'DECORATE_TREE') {
				this._scheduleTreesAutoFade(6500);
			}

			if (this.actorEl) {
				const hidden =
					next === 'PEEKING' ||
					next === 'HIDDEN_IN_DEN' ||
					next === 'BITRIX_PAUSED';
				this.actorEl.style.pointerEvents = hidden ? 'none' : 'auto';
				this.actorEl.disabled = hidden;
			}
			if (this.svgParts && this.svgParts.denPeek) {
				if (next === 'PEEKING') {
					this.svgParts.denPeek.setAttribute('transform', 'translate(0, 4)');
					this.svgParts.denPeek.style.opacity = '1';
				} else if (next === 'HIDDEN_IN_DEN' || next === 'BITRIX_PAUSED') {
					this.svgParts.denPeek.setAttribute('transform', 'translate(0, 22)');
					this.svgParts.denPeek.style.opacity = '0.35';
				} else {
					this.svgParts.denPeek.setAttribute('transform', 'translate(0, 24)');
					this.svgParts.denPeek.style.opacity = '0';
				}
			}
			if (this.svgParts && this.svgParts.denBadge) {
				this.svgParts.denBadge.textContent = this.disabled
					? 'Позвать рысь'
					: 'Спрятать рысь';
			}
			if (typeof this.opts.onStateChange === 'function') {
				this.opts.onStateChange(next, STATE_LABELS[next] || next);
			}
		}

		_reply(kind, lines) {
			this.turns ??= {};
			const turn = this.turns[kind] ?? 0;
			this.turns[kind] = turn + 1;
			this._say(lines[turn % lines.length], 3200, true);
		}

		_say(text, durationMs, direct = false) {
			if (!this.opts.showBubbles || !this.bubbleEl) return;
			if (!direct && (Date.now() < this.nextRemark || text === this.bubbleEl.textContent)) return;
			this.nextRemark = Date.now() + 30000;
			durationMs = Math.max(durationMs || 0, 2300, text.length * 75);
			this.bubbleEl.textContent = text;
			this.bubbleEl.style.opacity = '1';
			if (this.bubbleTimeout) global.clearTimeout(this.bubbleTimeout);
			this.bubbleTimeout = global.setTimeout(() => {
				if (this.bubbleEl) this.bubbleEl.style.opacity = '0';
			}, durationMs || 1800);
		}

		_showWish(x, y) {
			if (!this.wishEl) return;
			const text =
				WINTER_WISHES[Math.floor(Math.random() * WINTER_WISHES.length)];
			this.wishEl.textContent = text;
			const sx = Math.max(
				16,
				Math.min(global.innerWidth - 256, x - this._pageX - 110),
			);
			const sy = Math.max(
				16,
				Math.min(global.innerHeight - 90, y - this._pageY - 64),
			);
			this.wishEl.style.transform =
				'translate3d(' +
				Math.round(sx) +
				'px, ' +
				Math.round(sy) +
				'px, 0) scale(1)';
			this.wishEl.style.opacity = '1';
			if (this.wishTimeout) global.clearTimeout(this.wishTimeout);
			this.wishTimeout = global.setTimeout(() => {
				if (this.wishEl) this.wishEl.style.opacity = '0';
			}, 3400);
		}

		_spawnParticle(x, y, color, count) {
			const total = count || 4;
			for (let i = 0; i < total; i++) {
				const p = document.createElement('div');
				p.className = 'bx-lynx-particle';
				const size = 4 + Math.random() * 5;
				p.style.width = size + 'px';
				p.style.height = size + 'px';
				p.style.background = color || '#e0f2fe';
				p.style.left = Math.round(x - this._pageX) + 'px';
				p.style.top = Math.round(y - this._pageY) + 'px';
				this.rootEl.appendChild(p);

				const angle = Math.random() * Math.PI * 2;
				const dist = 14 + Math.random() * 26;
				const dx = Math.cos(angle) * dist;
				const dy = Math.sin(angle) * dist - 10;

				if (typeof p.animate === 'function') {
					p.animate(
						[
							{ transform: 'translate(0, 0) scale(1)', opacity: 0.95 },
							{
								transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.2)',
								opacity: 0,
							},
						],
						{ duration: 480, easing: 'ease-out' },
					).onfinish = function () {
						p.remove();
					};
				} else {
					global.setTimeout(function () {
						p.remove();
					}, 480);
				}
			}
		}

		/* Управление ёлочками */
		_createTreeElement(x, y, decorated) {
			const el = document.createElement('div');
			el.className = 'bx-lynx-tree';
			el.title = 'Нажмите на ёлочку, чтобы получить подарок';
			el.innerHTML = buildTreeSvg(decorated);
			el.style.opacity = '0';
			if (!decorated) {
				el.style.pointerEvents = 'none';
			}
			this.rootEl.insertBefore(el, this.actorEl);

			const item = { el: el, x: x, y: y, fadeAt: 0, removing: false };
			el.addEventListener('click', e => {
				e.stopPropagation();
				if (item.removing) return;
				this._removeTreeItem(item);
				this.audio.play('pop');
				this._spawnParticle(item.x, item.y - 24, '#facc15', 8);
				this._createGiftElement(item.x, item.y);
			});

			this.placedTrees.push(item);
			global.requestAnimationFrame(function () {
				el.style.opacity = '1';
			});
			return item;
		}

		_scheduleTreesAutoFade(delayMs) {
			const base = Date.now() + (delayMs || 7000);
			for (let i = 0; i < this.placedTrees.length; i++) {
				const tr = this.placedTrees[i];
				if (!tr.removing && tr.fadeAt === 0) {
					tr.fadeAt = base + i * 450;
				}
			}
		}

		_removeTreeItem(item) {
			if (!item || item.removing) return;
			item.removing = true;
			item.el.style.pointerEvents = 'none';
			item.el.style.opacity = '0';
			this._spawnParticle(item.x, item.y - 24, '#e0f2fe', 7);
			global.setTimeout(() => {
				if (item.el && item.el.parentNode) item.el.remove();
				const idx = this.placedTrees.indexOf(item);
				if (idx !== -1) this.placedTrees.splice(idx, 1);
			}, 580);
		}

		_clearAllTrees() {
			for (let i = 0; i < this.placedTrees.length; i++) {
				if (this.placedTrees[i].el && this.placedTrees[i].el.parentNode) {
					this.placedTrees[i].el.remove();
				}
			}
			this.placedTrees = [];
		}

		/* Управление подарками */
		_createGiftElement(x, y) {
			const el = document.createElement('div');
			el.className = 'bx-lynx-gift';
			el.title = 'Нажмите, чтобы открыть пожелание!';
			el.innerHTML = buildGiftSvg();
			el.style.opacity = '0';
			this.rootEl.insertBefore(el, this.actorEl);

			const item = {
				el: el,
				x: x,
				y: y,
				fadeAt: Date.now() + 30000,
				removing: false,
			};
			el.addEventListener('click', e => {
				e.stopPropagation();
				if (item.removing) return;
				this.audio.play('steal');
				this._spawnParticle(item.x, item.y - 12, '#facc15', 10);
				this._spawnParticle(item.x, item.y - 12, '#f472b6', 8);
				this._showWish(item.x, item.y);
				this._removeGiftItem(item);
			});

			this.placedGifts.push(item);
			global.requestAnimationFrame(function () {
				el.style.opacity = '1';
			});
			return item;
		}

		_removeGiftItem(item) {
			if (!item || item.removing) return;
			item.removing = true;
			item.el.style.pointerEvents = 'none';
			item.el.style.opacity = '0';
			global.setTimeout(() => {
				if (item.el && item.el.parentNode) item.el.remove();
				const idx = this.placedGifts.indexOf(item);
				if (idx !== -1) this.placedGifts.splice(idx, 1);
			}, 480);
		}

		_clearAllGifts() {
			for (let i = 0; i < this.placedGifts.length; i++) {
				if (this.placedGifts[i].el && this.placedGifts[i].el.parentNode) {
					this.placedGifts[i].el.remove();
				}
			}
			this.placedGifts = [];
		}

		/* Быстрый круглый снежок на экране (2 сек) */
		_triggerScreenSnowSplat(durationMs) {
			if (!this.snowSplatEl) return;
			if (this.splatTimeout) global.clearTimeout(this.splatTimeout);
			if (this.splatCleanupTimeout)
				global.clearTimeout(this.splatCleanupTimeout);

			this.audio.play('splat');
			this.snowSplatEl.classList.remove('is-melting');
			this.snowSplatEl.classList.add('is-active');

			this.splatTimeout = global.setTimeout(() => {
				if (!this.snowSplatEl) return;
				this.snowSplatEl.classList.remove('is-active');
				this.snowSplatEl.classList.add('is-melting');
				this.splatCleanupTimeout = global.setTimeout(() => {
					if (this.snowSplatEl) this.snowSplatEl.classList.remove('is-melting');
				}, 480);
			}, durationMs || 2000);
		}

		_markPageActivity() {
			this.lastPageActivityAt = Date.now();
			if (
				this.state === 'RETURNING_TO_DEN' &&
				!this.disabled &&
				!this.bitrixEditPaused &&
				this.opts.idleActivitiesEnabled
			) {
				this._pickRandomIdleBehavior();
			}
		}

		_onPageActivity() {
			this._markPageActivity();
		}

		_onMouseMove(e) {
			if (e.pointerType !== 'mouse' || this.grip) return;
			if (this.bubbleEl.style.opacity === '1') {
				const box = this.bubbleEl.getBoundingClientRect();
				if (e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom) {
					this.bubbleEl.style.opacity = '0';
				}
			}
			this.mouse.clientX = e.clientX;
			this.mouse.clientY = e.clientY;
			this.mouse.x = e.clientX + this._pageX;
			this.mouse.y = e.clientY + this._pageY;
			// Для старта нужен резкий рывок. Для продолжения достаточно двигаться рядом.
			const trail = this.mouse.trail;
			while (trail.length && e.timeStamp - trail[0].time > 120) trail.shift();
			trail.push({ x: this.mouse.x, y: this.mouse.y, time: e.timeStamp });
			const start = trail[0];
			const elapsed = e.timeStamp - start.time;
			const distance = Math.hypot(this.mouse.x - this.pos.x, this.mouse.y - this.pos.y);
			const travel = Math.hypot(this.mouse.x - start.x, this.mouse.y - start.y);
			this.mouse.chasing = !e.buttons && elapsed > 0 && travel >= 75 && travel / elapsed > 1.1;
			if (this.state === 'FLEEING' && !e.buttons && distance < 150 && travel > 5) {
				this.fleeTimer = Math.max(this.fleeTimer, 0.75);
			}
			this.mouse.active = true;
			this.mouse.lastMoveAt = Date.now();
			this._markPageActivity();
		}

		_onScroll() {
			this.mouse.trail.length = 0;
			this.mouse.chasing = false;
			this.bubbleEl.style.opacity = '0';
			this.nextRemark = Math.max(this.nextRemark || 0, Date.now() + 5000);
			this._markPageActivity();
			if (this.mouse.active) {
				this.mouse.x = this.mouse.clientX + this._pageX;
				this.mouse.y = this.mouse.clientY + this._pageY;
			}
			if (
				this.state === 'PEEKING' ||
				this.state === 'HIDDEN_IN_DEN' ||
				this.state === 'BITRIX_PAUSED'
			) {
				const den = this._getDenCenter();
				this.pos.x = den.x;
				this.pos.y = den.y;
			}
		}

		_onActorClick(e) {
			e.stopPropagation();
			if (this.grip || (this.wasDragged && e.detail)) return;
			this._clearActivityProps();
			this.catchCount += 1;
			if (typeof this.opts.onCatchCountChange === 'function') {
				this.opts.onCatchCountChange(this.catchCount);
			}
			this.audio.play('steal');
			this._spawnParticle(this.pos.x, this.pos.y - 8, '#fda4af', 10);
			this._spawnParticle(this.pos.x, this.pos.y - 8, '#ffffff', 8);
			this.caughtTimer = 3.5;
			this._setState('CAUGHT');
			const hint = {
				'applicants.html': 'В поиске можно ввести код специальности.',
				'photo.html': 'Открой фото и листай стрелками. Я высматриваю знакомые ушки.',
				'contacts.html': 'Письмо откроется в почте. Не забудь нажать там «Отправить».',
				'students.html': 'Если спросят, я на паре. Просто сижу под последней партой.',
				'about.html': 'Люблю экскурсии по колледжу. Особенно если маршрут через столовую.',
			}[location.pathname.split('/').pop()] || 'Выбираешь специальность? Загляни в раздел «Абитуриентам».';
			this._reply('pet', ['Мур-р… Чуть левее, за ушком. Вот так!', hint, 'Ещё минутку. На пару успеем!']);
		}

		_onResize() {
			const rect = this.pageScroller.getBoundingClientRect();
			this.top = rect.top;
			this.bottom = rect.bottom;
			this.rootEl.style.bottom = 'auto';
			this.rootEl.style.height = `${rect.bottom}px`;
			this.rootEl.style.clipPath = `inset(${rect.top}px 0 0)`;
			this._syncDenPosition();
			if (this.state === 'RESTING') this.pos.x = Math.min(this.pos.x, innerWidth - 55);
		}

		_onDenClick() {
			this.toggleDisabled();
		}

		_onCloseClick(e) {
			e.stopPropagation();
			this.dismiss();
		}

		dismiss() {
			this.dismissed = true;
			safeStorageSet(DISMISSED_KEY, '1');
			this.destroy();
		}

		_onSnowmanClick() {
			if (this.snowmanStage <= 0) return;
			const sm = this._getSnowmanCenter();
			this._spawnParticle(sm.x, sm.y - 18, '#ffffff', 14);
			this._spawnParticle(sm.x, sm.y - 10, '#7dd3fc', 8);
			this.snowmanStage = 0;
			this._syncSnowmanVisual();
			this.audio.play('pop');

			if (!this.disabled && !this.bitrixEditPaused) {
				this._startThrowSnowball();
			}
		}

		_startThrowSnowball() {
			this._clearActivityProps();
			this.actorEl.style.opacity = '1';
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				const den = this._getDenCenter();
				this.pos.x = den.x + (this.opts.denSide === 'right' ? -60 : 60);
				this.pos.y = den.y;
			}
			this.snowballThrow = {
				phase: 'WINDUP',
				timer: 0,
				startX: this.pos.x,
				startY: this.pos.y,
			};
			this.snowballCarryEl.style.display = 'block';
			this._setState('THROW_SNOWBALL');
			this._say('Эй! За снеговика — получай снежок!', 1800);
		}

		decorateTreeNow() {
			if (this.bitrixEditPaused) return;
			this.lastPageActivityAt = Date.now();
			if (this.disabled) {
				this.disabled = false;
			}
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				const den = this._getDenCenter();
				this.pos.x = den.x;
				this.pos.y = den.y;
			}
			this._startDecorateTree();
		}

		_startDecorateTree() {
			this._clearActivityProps();
			this.actorEl.style.opacity = '1';
			this.lastIdleActionAt = Date.now();

			const bounds = this._getDocBounds();
			const viewTop = this._pageY + 110;
			const viewBottom = Math.min(
				bounds.height - 70,
				this._pageY + global.innerHeight - 60,
			);
			const targets = [];
			const count = 3;
			for (let i = 0; i < count; i++) {
				const segW = (global.innerWidth - 180) / count;
				const tx = Math.max(
					90,
					Math.min(
						bounds.width - 90,
						this._pageX +
							90 +
							segW * i +
							Math.random() * Math.max(20, segW - 40),
					),
				);
				const ty = Math.max(
					viewTop,
					Math.min(
						viewBottom,
						viewTop + Math.random() * Math.max(40, viewBottom - viewTop),
					),
				);
				targets.push({ x: tx, y: ty });
			}

			this.treeAction = {
				phase: 'GO_DEN',
				timer: 0,
				mainTree: null,
				targets: targets,
				targetIdx: 0,
				carrying: false,
				collectMode: Math.random() < 0.5,
			};
			this._setState('DECORATE_TREE');
			this._say('Достану-ка ёлочку из норки!', 1800);
		}

		buildSnowmanNow() {
			if (this.bitrixEditPaused) return;
			this.lastPageActivityAt = Date.now();
			if (this.disabled) {
				this.disabled = false;
			}
			if (this.snowmanStage >= 3) {
				const sm = this._getSnowmanCenter();
				this._spawnParticle(sm.x, sm.y - 18, '#ffffff', 12);
				this.snowmanStage = 0;
				this._syncSnowmanVisual();
			}
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				const den = this._getDenCenter();
				this.pos.x = den.x;
				this.pos.y = den.y;
			}
			this.forceSnowmanRequested = true;
			this._startBuildingSnowman();
		}

		_startBuildingSnowman() {
			this._clearActivityProps();
			this.actorEl.style.opacity = '1';
			this.buildPhase = 'GATHER';
			const sm = this._getSnowmanCenter();
			const dir = this.opts.denSide === 'right' ? -1 : 1;
			const bounds = this._getDocBounds();
			this.buildTarget = {
				x: Math.max(
					80,
					Math.min(bounds.width - 80, sm.x + dir * (110 + Math.random() * 160)),
				),
				y: Math.max(
					120,
					Math.min(bounds.height - 45, sm.y - (20 + Math.random() * 120)),
				),
			};
			this._setState('BUILD_SNOWMAN');
			const phrases = [
				'Катаю снежный ком!',
				'Слеплю-ка снеговика!',
				'Ещё один снежный шар!',
			];
			this._say(phrases[Math.min(2, this.snowmanStage)], 1800);
		}

		_clearActivityProps() {
			this.actorTiltDeg = 0;
			this.idleShake = 0;
			this.idleHopY = 0;
			if (this.snowballCarryEl) this.snowballCarryEl.style.display = 'none';
			if (this.treeCarryEl) this.treeCarryEl.style.display = 'none';
			if (this.snowballFlyEl) this.snowballFlyEl.style.display = 'none';
			if (this.targetFlakeEl) this.targetFlakeEl.style.display = 'none';
			if (this.mouseMoundEl) this.mouseMoundEl.style.display = 'none';
		}

		mouseHuntNow() {
			if (this.bitrixEditPaused) return;
			this.lastPageActivityAt = Date.now();
			if (this.disabled) {
				this.disabled = false;
			}
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				const den = this._getDenCenter();
				this.pos.x = den.x;
				this.pos.y = den.y;
			}
			this._startMouseHunt();
		}

		_startMouseHunt() {
			this._clearActivityProps();
			this.actorEl.style.opacity = '1';
			this.lastIdleActionAt = Date.now();
			const den = this._getDenCenter();
			const dir = this.opts.denSide === 'right' ? -1 : 1;
			const bounds = this._getDocBounds();
			const spotX = Math.max(
				100,
				Math.min(bounds.width - 100, den.x + dir * (130 + Math.random() * 260)),
			);
			const spotY = Math.max(
				180,
				Math.min(
					bounds.height - 50,
					this._pageY + global.innerHeight * (0.45 + Math.random() * 0.4),
				),
			);
			this.mouseHunt = {
				phase: 'STALK',
				timer: 0,
				start: { x: this.pos.x, y: this.pos.y },
				spot: { x: spotX, y: spotY },
			};
			this.mouseMoundEl.style.display = 'block';
			this.mouseMoundEl.style.transform =
				'translate3d(' +
				Math.round(spotX - 25 - this._pageX) +
				'px, ' +
				Math.round(spotY + 11 - this._pageY) +
				'px, 0)';
			this._setState('MOUSE_HUNT');
			this._say('Тсс! Под снегом кто-то шуршит...', 1900);
		}

		chaseFlakeNow() {
			if (this.bitrixEditPaused) return;
			this.lastPageActivityAt = Date.now();
			if (this.disabled) {
				this.disabled = false;
			}
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				const den = this._getDenCenter();
				this.pos.x = den.x - (this.opts.denSide === 'right' ? 90 : -90);
				this.pos.y = den.y;
			}
			this._startChaseFlake();
		}

		_startChaseFlake() {
			this._clearActivityProps();
			this.actorEl.style.opacity = '1';
			this.lastIdleActionAt = Date.now();
			const bounds = this._getDocBounds();
			const startX = Math.max(
				90,
				Math.min(bounds.width - 90, this.pos.x + (Math.random() - 0.5) * 320),
			);
			const startY = Math.max(
				this._pageY + 60,
				Math.min(this._pageY + global.innerHeight * 0.45, this.pos.y - 140),
			);
			this.targetFlake = {
				x: startX,
				y: startY,
				vx: (Math.random() - 0.5) * 45,
				vy: 36 + Math.random() * 22,
				phase: Math.random() * Math.PI * 2,
				timer: 5.5,
			};
			this.targetFlakeEl.style.display = 'block';
			this._setState('CHASE_FLAKE');
			this._say('Ого, большая снежинка! Поймаю!', 1700);
		}

		_pickRandomIdleBehavior() {
			if (this.snowCover >= 0.8) {
				this._startIdleActivity('GROOM');
				return;
			}
			const pool = ['CHASE_FLAKE', 'MOUSE_HUNT', 'IDLE'];
			if (this.placedTrees.length === 0) {
				pool.push('DECORATE_TREE', 'DECORATE_TREE');
			}
			if (this.snowmanStage < 3) {
				pool.push('BUILD_SNOWMAN', 'BUILD_SNOWMAN');
			}
			const choice = pool[Math.floor(Math.random() * pool.length)];
			if (choice === 'BUILD_SNOWMAN') {
				this._startBuildingSnowman();
			} else if (choice === 'DECORATE_TREE') {
				this._startDecorateTree();
			} else if (choice === 'CHASE_FLAKE') {
				this._startChaseFlake();
			} else if (choice === 'MOUSE_HUNT') {
				this._startMouseHunt();
			} else {
				this._startIdleActivity();
			}
		}

		shakeSnowNow() {
			if (this.bitrixEditPaused) return;
			this.lastPageActivityAt = Date.now();
			if (this.disabled) {
				this.disabled = false;
			}
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				const den = this._getDenCenter();
				this.pos.x = den.x - (this.opts.denSide === 'right' ? 90 : -90);
				this.pos.y = den.y;
			}
			this.snowCover = Math.max(this.snowCover, 0.92);
			this._startIdleActivity('GROOM');
		}

		_startIdleActivity(forcedKind) {
			this._clearActivityProps();
			this.actorEl.style.opacity = '1';
			this.lastIdleActionAt = Date.now();
			this.idleSubTimer = 0;
			this.idleShake = 0;
			this.idleHopY = 0;

			const choices = ['HOP', 'WANDER'];
			if (this.snowmanStage >= 3) choices.push('ADMIRE');
			if (this.snowCover >= 0.65) choices.push('GROOM', 'GROOM');
			if (forcedKind) {
				this.idleKind =
					forcedKind === 'GROOM' && this.snowCover < 0.65
						? choices[Math.floor(Math.random() * choices.length)]
						: forcedKind;
			} else if (this.snowCover >= 0.78) {
				this.idleKind = 'GROOM';
			} else {
				this.idleKind = choices[Math.floor(Math.random() * choices.length)];
			}
			this.groomDuration = 2.4;
			this.idleTimer =
				this.idleKind === 'GROOM'
					? this.groomDuration
					: 3.2 + Math.random() * 2.5;

			if (this.idleKind === 'WANDER') {
				const den = this._getDenCenter();
				const dir = this.opts.denSide === 'right' ? -1 : 1;
				const bounds = this._getDocBounds();
				this.idleTarget = {
					x: Math.max(
						70,
						Math.min(
							bounds.width - 70,
							den.x + dir * (80 + Math.random() * 260),
						),
					),
					y: Math.max(
						120,
						Math.min(
							bounds.height - 45,
							this._pageY +
								global.innerHeight * (0.4 + Math.random() * 0.48),
						),
					),
				};
				this._say('Прогуляюсь по снежку...', 1600);
			} else if (this.idleKind === 'HOP') {
				this._say('Ловлю снежинки!', 1600);
			} else if (this.idleKind === 'GROOM') {
				this._say('Отряхиваюсь от снега...', 1600);
			} else if (this.idleKind === 'ADMIRE') {
				const sm = this._getSnowmanCenter();
				const dir = this.opts.denSide === 'right' ? -1 : 1;
				this.idleTarget = { x: sm.x + dir * 56, y: sm.y };
				this._say('Хороший получился снеговик!', 1800);
			}
			this._setState('IDLE_ACTIVITY');
		}

		toggleDisabled() {
			this.disabled = !this.disabled;
			if (this.disabled) {
				if (this.grip) this._release(null);
				this.bubbleEl.style.opacity = '0';
				this._clearActivityProps();
				this._clearAllTrees();
				this._clearAllGifts();
				this.actorEl.style.opacity = '0';
				this._setState('HIDDEN_IN_DEN');
				this.audio.play('den');
			} else if (!this.bitrixEditPaused) {
				this._syncDenPosition();
				this._welcome();
			}
			return !this.disabled;
		}

		updateOptions(partial) {
			Object.assign(this.opts, partial || {});
			if (typeof partial.soundEnabled === 'boolean') {
				this.audio.enabled = partial.soundEnabled;
			}
			if (typeof partial.snowfallEnabled === 'boolean') {
				this._syncSnowfall();
			}
			if (partial.denSide) {
				this._syncDenPosition();
			}
		}

		_loop(now) {
			const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
			this.lastFrameTime = now;

			if (this.grip && this.wasDragged) {
				this._swing(dt);
				this.pos.x = this._pageX + Math.max(55, Math.min(innerWidth - 55, this.grip.x));
				this.pos.y = this._pageY + Math.max(this.top + 66, Math.min(this.bottom - 64, this.grip.y + 46));
			} else if (this.state === 'LEAVING_DEN' && !this.grip) {
				const exit = this.exit;
				exit.elapsed += dt;
				const t = this.motion.matches ? 1 : Math.min(1, exit.elapsed / 1.05);
				const progress = t * t * (3 - 2 * t);
				this.pos.x = exit.from.x + (exit.to.x - exit.from.x) * progress;
				this.pos.y = exit.from.y + (exit.to.y - exit.from.y) * progress - 16 * Math.sin(Math.PI * t);
				this.actorEl.style.opacity = Math.min(1, t * 5);
				this.walkCycle += dt * 14;
				if (t === 1) this._setState('RESTING');
			} else if (!this.grip && !this.motion.matches && !this.actorEl.matches(':focus-visible')) {
				this._update(dt, now);
			}
			this._render(this.motion.matches ? 0 : now);

			this.rafId = global.requestAnimationFrame(t => this._loop(t));
		}

		_chooseEscapeTarget() {
			const left = 60, right = innerWidth - 60;
			const top = this._pageY + this.top + 52, bottom = this._pageY + this.bottom - 48;
			const angle = Math.atan2(this.pos.y - this.mouse.y, this.pos.x - this.mouse.x);
			// У края поворачиваем вдоль него, а не упираемся в границу экрана.
			let best = -Infinity;
			for (const turn of [0, 1, -1, 1.8, -1.8, Math.PI]) {
				const x = Math.max(left, Math.min(right, this.pos.x + Math.cos(angle + turn) * 320));
				const y = Math.max(top, Math.min(bottom, this.pos.y + Math.sin(angle + turn) * 320));
				const score = Math.hypot(x - this.pos.x, y - this.pos.y) - 48 * Math.abs(turn);
				if (score > best) {
					best = score;
					this.fleeTarget = { x, y };
				}
			}
		}

		_update(dt, now) {
			if (this.disabled || this.bitrixEditPaused) return;

			const nowMs = Date.now();
			const den = this._getDenCenter();
			const bounds = this._getDocBounds();

			// Автоматическое исчезновение ёлочек и подарков по таймеру
			for (let i = this.placedTrees.length - 1; i >= 0; i--) {
				const tr = this.placedTrees[i];
				if (tr.fadeAt > 0 && nowMs >= tr.fadeAt && !tr.removing) {
					this._removeTreeItem(tr);
				}
			}
			for (let i = this.placedGifts.length - 1; i >= 0; i--) {
				const gf = this.placedGifts[i];
				if (gf.fadeAt > 0 && nowMs >= gf.fadeAt && !gf.removing) {
					this._removeGiftItem(gf);
				}
			}

			// Постепенное накопление снега на шапке, куртке и хвостике рыси
			if (this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN') {
				this.snowCover = Math.max(0, this.snowCover - dt * 0.14);
			} else if (
				!(this.state === 'IDLE_ACTIVITY' && this.idleKind === 'GROOM')
			) {
				let snowRate = this.opts.snowfallEnabled ? 0.045 : 0.015;
				if (this.state === 'BUILD_SNOWMAN') snowRate += 0.09;
				if (this.state === 'MOUSE_HUNT' && this.mouseHunt.phase === 'DIG')
					snowRate += 0.28;
				if (this.state === 'CHASE_FLAKE') snowRate += 0.04;
				this.snowCover = Math.min(1, this.snowCover + dt * snowRate);
			}
			const idleMs = nowMs - this.mouse.lastMoveAt;
			const isPageIdle =
				nowMs - this.lastPageActivityAt >= this.opts.pageIdleTimeoutMs;

			if (
				isPageIdle &&
				this.state !== 'PEEKING' &&
				this.state !== 'HIDDEN_IN_DEN' &&
				this.state !== 'RETURNING_TO_DEN' &&
				this.state !== 'THROW_SNOWBALL'
			) {
				this._clearActivityProps();
				this.forceSnowmanRequested = false;
				this._setState('RETURNING_TO_DEN');
				this._say('Тихо на странице... Пойду в норку!', 1800);
			}

			if (this.state === 'THROW_SNOWBALL') {
				const st = this.snowballThrow;
				st.timer += dt;
				if (st.phase === 'WINDUP') {
					this.idleHopY = Math.sin(st.timer * 18) * -6;
					this.idleShake = Math.sin(st.timer * 36) * 2.5;
					if (st.timer >= 0.25) {
						st.phase = 'FLY';
						st.timer = 0;
						this.idleHopY = 0;
						this.idleShake = 0;
						this.snowballCarryEl.style.display = 'none';
						this.snowballFlyEl.style.display = 'block';
						st.startX = this.pos.x - this._pageX;
						st.startY = this.pos.y - 12 - this._pageY;
						this.audio.play('pounce');
					}
				} else if (st.phase === 'FLY') {
					const t = Math.min(1, st.timer / 0.22);
					const targetX = global.innerWidth * 0.5;
					const targetY = global.innerHeight * 0.5;
					const cx = st.startX + (targetX - st.startX) * t;
					const cy =
						st.startY + (targetY - st.startY) * t - Math.sin(t * Math.PI) * 34;
					const scale = 0.6 + t * t * 4.2;
					this.snowballFlyEl.style.transform =
						'translate3d(' +
						Math.round(cx - 17) +
						'px, ' +
						Math.round(cy - 17) +
						'px, 0) scale(' +
						scale.toFixed(2) +
						')';
					if (t >= 1) {
						this.snowballFlyEl.style.display = 'none';
						this._spawnParticle(
							this._pageX + targetX,
							this._pageY + targetY,
							'#ffffff',
							12,
						);
						this._spawnParticle(
							this._pageX + targetX,
							this._pageY + targetY,
							'#bae6fd',
							8,
						);
						this._triggerScreenSnowSplat(2000);
						st.phase = 'DONE';
						st.timer = 0;
					}
				} else if (st.phase === 'DONE') {
					if (st.timer >= 0.35) {
						this._clearActivityProps();
						this.lastIdleActionAt = nowMs;
						this._startIdleActivity();
					}
				}
				return;
			}

			if (this.state === 'DECORATE_TREE') {
				const ta = this.treeAction;
				ta.timer += dt;
				const dir = this.opts.denSide === 'right' ? -1 : 1;
				const mainSpot = { x: den.x + dir * 74, y: den.y + 4 };

				if (ta.phase === 'GO_DEN') {
					const dx = den.x - this.pos.x;
					const dy = den.y - this.pos.y;
					const dist = Math.hypot(dx, dy);
					if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;
					if (dist > 18) {
						const step = Math.min(dist, this.opts.speed * 46 * dt);
						this.pos.x += (dx / dist) * step;
						this.pos.y += (dy / dist) * step;
						this.walkCycle += dt * 13;
					} else {
						ta.phase = 'PULL_OUT';
						ta.timer = 0;
						this.walkCycle = 0;
						this.audio.play('pop');
						this._spawnParticle(den.x, den.y - 10, '#ffffff', 8);
						ta.mainTree = this._createTreeElement(
							mainSpot.x,
							mainSpot.y,
							false,
						);
					}
				} else if (ta.phase === 'PULL_OUT') {
					const dx = mainSpot.x - dir * 36 - this.pos.x;
					const dy = mainSpot.y - this.pos.y;
					const dist = Math.hypot(dx, dy);
					if (Math.abs(dx) > 2) this.facing = mainSpot.x >= this.pos.x ? 1 : -1;
					if (dist > 10) {
						const step = Math.min(dist, this.opts.speed * 34 * dt);
						this.pos.x += (dx / dist) * step;
						this.pos.y += (dy / dist) * step;
						this.walkCycle += dt * 9;
					} else {
						ta.phase = 'DECORATE';
						ta.timer = 0;
						this.walkCycle = 0;
						this._say('Украшаю ёлочку шариками!', 2000);
					}
				} else if (ta.phase === 'DECORATE') {
					this.facing = mainSpot.x >= this.pos.x ? 1 : -1;
					this.idleHopY = Math.abs(Math.sin(ta.timer * 7)) * -14;
					if (ta.mainTree && ta.mainTree.el && !ta.mainTree.removing) {
						if (ta.timer > 0.6) {
							const g1 = ta.mainTree.el.querySelector('.tree-ornaments-1');
							if (g1 && g1.style.opacity !== '1') {
								g1.style.opacity = '1';
								this.audio.play('pop');
								this._spawnParticle(mainSpot.x, mainSpot.y - 26, '#facc15', 6);
							}
						}
						if (ta.timer > 1.4) {
							const g2 = ta.mainTree.el.querySelector('.tree-ornaments-2');
							if (g2 && g2.style.opacity !== '1') {
								g2.style.opacity = '1';
								this.audio.play('pop');
								this._spawnParticle(mainSpot.x, mainSpot.y - 34, '#38bdf8', 6);
							}
						}
						if (ta.timer > 2.2) {
							const g3 = ta.mainTree.el.querySelector('.tree-star');
							if (g3 && g3.style.opacity !== '1') {
								g3.style.opacity = '1';
								this.audio.play('steal');
								this._spawnParticle(mainSpot.x, mainSpot.y - 54, '#fde047', 10);
							}
						}
					}
					if (ta.timer >= 2.8) {
						this.idleHopY = 0;
						if (ta.mainTree && ta.mainTree.el && !ta.mainTree.removing) {
							ta.mainTree.el.style.pointerEvents = 'auto';
						}
						ta.phase = 'PLACE_COPIES';
						ta.timer = 0;
						ta.targetIdx = 0;
						ta.carrying = true;
						this.treeCarryEl.style.display = 'block';
						this._say('Расставлю ёлочки по всей странице!', 2000);
					}
				} else if (ta.phase === 'PLACE_COPIES') {
					if (ta.targetIdx < ta.targets.length) {
						const tgt = ta.targets[ta.targetIdx];
						const dx = tgt.x - this.pos.x;
						const dy = tgt.y - this.pos.y;
						const dist = Math.hypot(dx, dy);
						if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;
						if (dist > 16) {
							const step = Math.min(dist, this.opts.speed * 50 * dt);
							this.pos.x += (dx / dist) * step;
							this.pos.y += (dy / dist) * step;
							this.walkCycle += dt * 14;
						} else {
							this._createTreeElement(tgt.x, tgt.y, true);
							this._spawnParticle(tgt.x, tgt.y - 20, '#fde047', 6);
							this._spawnParticle(tgt.x, tgt.y - 16, '#ffffff', 6);
							this.audio.play('pop');
							ta.targetIdx += 1;
						}
					} else {
						ta.carrying = false;
						this.treeCarryEl.style.display = 'none';
						ta.phase = 'ADMIRE';
						ta.timer = 0;
						this.walkCycle = 0;
						this._say('Какая красота!', 1600);
					}
				} else if (ta.phase === 'ADMIRE') {
					this.idleHopY = Math.abs(Math.sin(ta.timer * 5)) * -8;
					if (ta.timer >= 1.6) {
						this.idleHopY = 0;
						if (ta.collectMode) {
							ta.phase = 'COLLECT';
							ta.timer = 0;
							this._say('Пора убрать ёлочки обратно!', 1800);
						} else {
							this._scheduleTreesAutoFade(8000);
							this._clearActivityProps();
							this.lastIdleActionAt = Date.now();
							this._startIdleActivity();
						}
					}
				} else if (ta.phase === 'COLLECT') {
					const activeTrees = this.placedTrees.filter(function (t) {
						return !t.removing;
					});
					if (activeTrees.length > 0) {
						const nextTree = activeTrees[activeTrees.length - 1];
						const dx = nextTree.x - this.pos.x;
						const dy = nextTree.y - this.pos.y;
						const dist = Math.hypot(dx, dy);
						if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;
						if (dist > 18) {
							const step = Math.min(dist, this.opts.speed * 50 * dt);
							this.pos.x += (dx / dist) * step;
							this.pos.y += (dy / dist) * step;
							this.walkCycle += dt * 14;
						} else {
							this._removeTreeItem(nextTree);
							this.audio.play('den');
						}
					} else {
						this._clearActivityProps();
						this.lastIdleActionAt = Date.now();
						this._startIdleActivity();
					}
				}
				return;
			}

			if (this.state === 'RETURNING_TO_DEN') {
				const dx = den.x - this.pos.x;
				const dy = den.y - this.pos.y;
				const dist = Math.hypot(dx, dy);
				if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;
				if (dist > 16) {
					const step = Math.min(dist, this.opts.speed * 42 * dt);
					this.pos.x += (dx / dist) * step;
					this.pos.y += (dy / dist) * step;
					this.walkCycle += dt * 11;
					if (Math.random() < 0.08) {
						this._spawnParticle(
							this.pos.x - this.facing * 14,
							this.pos.y + 22,
							'#e0f2fe',
							1,
						);
					}
				} else {
					this.actorEl.style.opacity = '0';
					this.walkCycle = 0;
					this.lastIdleActionAt = Date.now();
					this.audio.play('den');
					this._spawnParticle(den.x, den.y - 8, '#e0f2fe', 6);
					this._setState('PEEKING');
				}
				return;
			}

			/* Реакция на "охоту" пользователя курсором */
			const distToCursor = Math.hypot(
				this.mouse.x - this.pos.x,
				this.mouse.y - this.pos.y,
			);
			const cursorMovingNow = idleMs < 75 && this.mouse.chasing;

			const playerChasing =
				this.mouse.active &&
				this.state !== 'PEEKING' &&
				this.state !== 'HIDDEN_IN_DEN' &&
				this.state !== 'CAUGHT' &&
				this.state !== 'FLEEING' &&
				this.state !== 'THROW_SNOWBALL' &&
				cursorMovingNow &&
				distToCursor < 95 &&
				nowMs - this.lastFleeAt > 3000;

			if (playerChasing) {
				this._clearActivityProps();
				this.lastFleeAt = nowMs;
				this.fleeTimer = 1.35;
				this._chooseEscapeTarget();
				this.audio.play('pounce');
				this._spawnParticle(this.pos.x, this.pos.y + 18, '#ffffff', 6);
				this._setState('FLEEING');
				const fleePhrases = [
					'Ой, не поймаешь!',
					'Ай, за мной гонятся!',
					'Быстрее ветра!',
				];
				this._say(
					fleePhrases[Math.floor(Math.random() * fleePhrases.length)],
					1500,
				);
				return;
			}

			if (this.state === 'RESTING') {
				if (nowMs > this.restUntil) this._startIdleActivity('WANDER');
				return;
			}

			if (this.state === 'CAUGHT') {
				this.caughtTimer -= dt;
				this.idleHopY = -Math.max(0, this.caughtTimer - 3) * 16 * Math.abs(Math.sin(this.caughtTimer * 10));
				if (Math.random() < 0.14) {
					this._spawnParticle(
						this.pos.x + (Math.random() - 0.5) * 34,
						this.pos.y - 14,
						'#fda4af',
						1,
					);
				}
				if (this.caughtTimer <= 0) {
					this._clearActivityProps();
					this.lastIdleActionAt = nowMs;
					this._startIdleActivity();
				}
				return;
			}

			if (this.state === 'FLEEING') {
				this.fleeTimer -= dt;
				const dx = this.fleeTarget.x - this.pos.x;
				const dy = this.fleeTarget.y - this.pos.y;
				const dist = Math.hypot(dx, dy);
				if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;
				if (dist > 14) {
					const step = Math.min(dist, this.opts.speed * 78 * dt);
					this.pos.x += (dx / dist) * step;
					this.pos.y += (dy / dist) * step;
					this.walkCycle += dt * 20;
					if (Math.random() < 0.2) {
						this._spawnParticle(
							this.pos.x - this.facing * 18,
							this.pos.y + 24,
							'#e0f2fe',
							1,
						);
					}
				}
				if (dist <= 14 && this.fleeTimer > 0.3) {
					this._chooseEscapeTarget();
				} else if (this.fleeTimer <= 0 || dist <= 14) {
					this.lastIdleActionAt = nowMs;
					this._startIdleActivity();
				}
				return;
			}

			if (this.state === 'PEEKING') {
				this.pos.x = den.x;
				this.pos.y = den.y;
				if (isPageIdle) {
					if (this.svgParts && this.svgParts.denPeek) {
						this.svgParts.denPeek.setAttribute('transform', 'translate(0, 14)');
						this.svgParts.denPeek.style.opacity = '0.55';
					}
					return;
				}
				if (this.svgParts && this.svgParts.denPeek) {
					this.svgParts.denPeek.setAttribute('transform', 'translate(0, 4)');
					this.svgParts.denPeek.style.opacity = '1';
				}
				const waitBeforeIdle = 1800;
				if (
					this.opts.idleActivitiesEnabled &&
					Date.now() - this.lastIdleActionAt > waitBeforeIdle
				) {
					this._pickRandomIdleBehavior();
				}
				return;
			}

			if (this.state === 'CHASE_FLAKE') {
				const fl = this.targetFlake;
				fl.timer -= dt;
				fl.phase += dt * 3.4;
				fl.x += (fl.vx + Math.sin(fl.phase) * 32) * dt;
				fl.y += fl.vy * dt;
				fl.x = Math.max(40, Math.min(bounds.width - 40, fl.x));

				this.targetFlakeEl.style.transform =
					'translate3d(' +
					Math.round(fl.x - 12 - this._pageX) +
					'px, ' +
					Math.round(fl.y - 12 - this._pageY) +
					'px, 0) rotate(' +
					Math.round(fl.phase * 45) +
					'deg)';

				const dx = fl.x - this.pos.x;
				const dy = fl.y + 18 - this.pos.y;
				const dist = Math.hypot(dx, dy);
				if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;

				if (dist > 28) {
					const step = Math.min(dist, this.opts.speed * 54 * dt);
					this.pos.x += (dx / dist) * step;
					this.pos.y += (dy / dist) * step;
					this.walkCycle += dt * 15;
					this.idleHopY =
						dist < 85 ? Math.abs(Math.sin(fl.phase * 2.5)) * -18 : 0;
					if (Math.random() < 0.1) {
						this._spawnParticle(
							this.pos.x - this.facing * 14,
							this.pos.y + 24,
							'#e0f2fe',
							1,
						);
					}
				} else {
					this._spawnParticle(fl.x, fl.y, '#ffffff', 10);
					this._spawnParticle(fl.x, fl.y, '#38bdf8', 6);
					this.audio.play('pop');
					this._say('Есть! Снежинка на лапе!', 1700);
					this._clearActivityProps();
					this.lastIdleActionAt = Date.now();
					this._startIdleActivity();
					return;
				}

				if (fl.timer <= 0 || fl.y > bounds.height - 25) {
					this._spawnParticle(fl.x, fl.y, '#e0f2fe', 5);
					this._say('Растаяла...', 1400);
					this._clearActivityProps();
					this.lastIdleActionAt = Date.now();
					this._startIdleActivity();
				}
				return;
			}

			if (this.state === 'MOUSE_HUNT') {
				const mh = this.mouseHunt;
				mh.timer += dt;

				if (mh.phase === 'STALK') {
					const approachX = mh.spot.x - (mh.spot.x >= this.pos.x ? 72 : -72);
					const approachY = mh.spot.y;
					const dx = approachX - this.pos.x;
					const dy = approachY - this.pos.y;
					const dist = Math.hypot(dx, dy);
					if (Math.abs(mh.spot.x - this.pos.x) > 3) {
						this.facing = mh.spot.x >= this.pos.x ? 1 : -1;
					}
					const wiggle = Math.sin(mh.timer * 18) * 2;
					this.mouseMoundEl.style.transform =
						'translate3d(' +
						Math.round(mh.spot.x - 25 + wiggle - this._pageX) +
						'px, ' +
						Math.round(mh.spot.y + 11 - this._pageY) +
						'px, 0)';

					if (dist > 14) {
						const step = Math.min(dist, this.opts.speed * 36 * dt);
						this.pos.x += (dx / dist) * step;
						this.pos.y += (dy / dist) * step;
						this.walkCycle += dt * 8;
					} else {
						this.walkCycle = 0;
						this.idleShake = Math.sin(mh.timer * 26) * 2.5;
						if (mh.timer > 1.3) {
							mh.phase = 'LEAP';
							mh.timer = 0;
							mh.start = { x: this.pos.x, y: this.pos.y };
							this.idleShake = 0;
							this.audio.play('pounce');
							this._say('Оп! Мышкую!', 1400);
						}
					}
				} else if (mh.phase === 'LEAP') {
					const t = Math.min(1, mh.timer * 2.1);
					const arc = Math.sin(t * Math.PI) * 84;
					this.pos.x = mh.start.x + (mh.spot.x - mh.start.x) * t;
					this.pos.y = mh.start.y + (mh.spot.y - mh.start.y) * t - arc;
					this.actorTiltDeg =
						(t < 0.45 ? -28 * (t / 0.45) : -28 + 86 * ((t - 0.45) / 0.55)) *
						this.facing;
					if (t >= 1) {
						mh.phase = 'DIG';
						mh.timer = 0;
						this.actorTiltDeg = 48 * this.facing;
						this._spawnParticle(mh.spot.x, mh.spot.y + 14, '#ffffff', 12);
						this._spawnParticle(mh.spot.x, mh.spot.y + 10, '#bae6fd', 7);
						this.audio.play('den');
					}
				} else if (mh.phase === 'DIG') {
					this.idleShake = Math.sin(mh.timer * 30) * 4;
					if (Math.random() < 0.25) {
						this._spawnParticle(
							mh.spot.x + (Math.random() - 0.5) * 22,
							mh.spot.y + 12,
							'#ffffff',
							1,
						);
					}
					if (mh.timer > 1.35) {
						this._say('Ого, в сугробе подарок!', 2000);
						this._spawnParticle(mh.spot.x, mh.spot.y, '#facc15', 8);
						this._spawnParticle(mh.spot.x, mh.spot.y, '#e0f2fe', 7);
						this._createGiftElement(mh.spot.x, mh.spot.y + 6);
						this.audio.play('pop');
						this._clearActivityProps();
						this.lastIdleActionAt = Date.now();
						this._startIdleActivity();
					}
				}
				return;
			}

			if (this.state === 'BUILD_SNOWMAN') {
				const sm = this._getSnowmanCenter();
				const target =
					this.buildPhase === 'GATHER'
						? this.buildTarget
						: { x: sm.x - (this.opts.denSide === 'right' ? 42 : -42), y: sm.y };
				const dx = target.x - this.pos.x;
				const dy = target.y - this.pos.y;
				const dist = Math.hypot(dx, dy);
				if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;

				if (dist > 14) {
					const step = Math.min(dist, this.opts.speed * 44 * dt);
					this.pos.x += (dx / dist) * step;
					this.pos.y += (dy / dist) * step;
					this.walkCycle += dt * 12;
					if (Math.random() < 0.1) {
						this._spawnParticle(
							this.pos.x - this.facing * 14,
							this.pos.y + 22,
							'#e0f2fe',
							1,
						);
					}
				} else if (this.buildPhase === 'GATHER') {
					this.buildPhase = 'CARRY';
					this.snowballCarryEl.style.display = 'block';
					this._spawnParticle(this.pos.x, this.pos.y + 12, '#ffffff', 6);
					this.audio.play('pop');
				} else {
					this.snowballCarryEl.style.display = 'none';
					this.snowmanStage = Math.min(3, this.snowmanStage + 1);
					this._syncSnowmanVisual();
					this._spawnParticle(
						sm.x,
						sm.y - this.snowmanStage * 16,
						'#ffffff',
						10,
					);
					this.audio.play('pounce');
					this.lastIdleActionAt = Date.now();
					if (this.snowmanStage < 3 && this.forceSnowmanRequested) {
						this._startBuildingSnowman();
					} else {
						this.forceSnowmanRequested = false;
						if (this.snowmanStage >= 3) {
							this._say('Снеговик готов! Красавец!', 2200);
						}
						this._startIdleActivity();
					}
				}
				return;
			}

			if (this.state === 'IDLE_ACTIVITY') {
				this.idleTimer -= dt;
				this.idleSubTimer += dt;

				if (this.idleKind === 'WANDER' || this.idleKind === 'ADMIRE') {
					const dx = this.idleTarget.x - this.pos.x;
					const dy = this.idleTarget.y - this.pos.y;
					const dist = Math.hypot(dx, dy);
					if (Math.abs(dx) > 3) this.facing = dx >= 0 ? 1 : -1;
					if (dist > 10) {
						const step = Math.min(dist, this.opts.speed * 34 * dt);
						this.pos.x += (dx / dist) * step;
						this.pos.y += (dy / dist) * step;
						this.walkCycle += dt * 10;
					} else {
						this.walkCycle = 0;
					}
				} else if (this.idleKind === 'HOP') {
					this.idleHopY = Math.abs(Math.sin(this.idleSubTimer * 5.2)) * -18;
					if (Math.random() < 0.06) {
						this._spawnParticle(
							this.pos.x + this.facing * 18,
							this.pos.y - 16,
							'#ffffff',
							2,
						);
					}
				} else if (this.idleKind === 'GROOM') {
					const gp = Math.min(1, this.idleSubTimer / this.groomDuration);
					if (gp >= 0.22 && gp < 0.78) {
						const env = Math.sin(((gp - 0.22) / 0.56) * Math.PI);
						this.idleShake = Math.sin(this.idleSubTimer * 48) * 5.2 * env;
						const prevSnow = this.snowCover;
						this.snowCover = Math.max(0, this.snowCover - dt * 1.15);
						const burstChance = 0.28 + prevSnow * 0.52;
						if (Math.random() < burstChance * env) {
							const ox = (Math.random() - 0.5) * 58;
							const oy = -28 + Math.random() * 24;
							this._spawnParticle(
								this.pos.x + ox,
								this.pos.y + oy,
								Math.random() < 0.65 ? '#ffffff' : '#bae6fd',
								2,
							);
						}
					} else {
						this.idleShake = 0;
					}
				}

				if (this.idleTimer <= 0) {
					this._clearActivityProps();
					this.lastIdleActionAt = Date.now();
					if (this.snowCover >= 0.82 && this.idleKind !== 'GROOM') {
						this._startIdleActivity('GROOM');
					} else if (this.opts.idleActivitiesEnabled && Math.random() < 0.82) {
						this._pickRandomIdleBehavior();
					} else {
						this._setState('RETURNING_TO_DEN');
					}
				}
				return;
			}
		}

		_render(now) {
			if (
				this.disabled ||
				this.bitrixEditPaused ||
				!this.actorEl ||
				!this.svgParts
			)
				return;

			// Обновление позиций ёлочек и подарков относительно скролла
			for (let i = 0; i < this.placedTrees.length; i++) {
				const tr = this.placedTrees[i];
				const tx = Math.round(tr.x - 31 - this._pageX);
				const ty = Math.round(tr.y - 54 - this._pageY);
				tr.el.style.transform = 'translate3d(' + tx + 'px, ' + ty + 'px, 0)';
			}
			for (let i = 0; i < this.placedGifts.length; i++) {
				const gf = this.placedGifts[i];
				const gx = Math.round(gf.x - 22 - this._pageX);
				const gy = Math.round(gf.y - 26 - this._pageY);
				gf.el.style.transform = 'translate3d(' + gx + 'px, ' + gy + 'px, 0)';
			}

			const shakeX =
				this.state === 'IDLE_ACTIVITY' ||
				this.state === 'MOUSE_HUNT' ||
				this.state === 'THROW_SNOWBALL'
					? this.idleShake
					: 0;
			const hopY =
				this.state === 'IDLE_ACTIVITY' ||
				this.state === 'CHASE_FLAKE' ||
				this.state === 'CAUGHT' ||
				this.state === 'DECORATE_TREE' ||
				this.state === 'THROW_SNOWBALL'
					? this.idleHopY
					: 0;
			const x = Math.round(this.pos.x - 55 + shakeX - this._pageX);
			const y = Math.round(this.pos.y - 46 + hopY - this._pageY);
			const tilt = this.actorTiltDeg
				? ' rotate(' + this.actorTiltDeg.toFixed(1) + 'deg)'
				: '';
			this.actorEl.style.transform =
				'translate3d(' + x + 'px, ' + y + 'px, 0)' + tilt;

			this.svgParts.flip.setAttribute(
				'transform',
				'translate(92,71) scale(' + this.facing + ',1) translate(-92,-71)',
			);

			const isGalloping =
				this.state === 'FLEEING' || this.state === 'CHASE_FLAKE';
			const isStalking =
				this.state === 'MOUSE_HUNT' && this.mouseHunt.phase === 'STALK';
			const isTrotting =
				this.state === 'LEAVING_DEN' ||
				this.state === 'BUILD_SNOWMAN' ||
				this.state === 'RETURNING_TO_DEN' ||
				(this.state === 'DECORATE_TREE' &&
					(this.treeAction.phase === 'GO_DEN' ||
						this.treeAction.phase === 'PULL_OUT' ||
						this.treeAction.phase === 'PLACE_COPIES' ||
						this.treeAction.phase === 'COLLECT') &&
					this.walkCycle > 0) ||
				(this.state === 'IDLE_ACTIVITY' &&
					(this.idleKind === 'WANDER' || this.idleKind === 'ADMIRE') &&
					this.walkCycle > 0);
			const isAirborne =
				this.state === 'MOUSE_HUNT' && this.mouseHunt.phase === 'LEAP';
			const isDigging =
				this.state === 'MOUSE_HUNT' && this.mouseHunt.phase === 'DIG';
			const isHopping =
				(this.state === 'IDLE_ACTIVITY' && this.idleKind === 'HOP') ||
				(this.state === 'CHASE_FLAKE' && hopY < -3) ||
				(this.state === 'DECORATE_TREE' &&
					(this.treeAction.phase === 'DECORATE' ||
						this.treeAction.phase === 'ADMIRE'));
			const isGrooming =
				this.state === 'IDLE_ACTIVITY' && this.idleKind === 'GROOM';
			const isCaught = this.state === 'CAUGHT';

			let legBNRot = 0,
				legBNLift = 0;
			let legBFRot = 0,
				legBFLift = 0;
			let legFNRot = 0,
				legFNLift = 0;
			let legFFRot = 0,
				legFFLift = 0;
			let bodyY = Math.sin(now * 0.0038) * 1.1;
			let bodyPitch = 0;
			let bodyScaleX = 1;
			let bodyScaleY = 1 + Math.sin(now * 0.0038) * 0.014;
			let headX = 130,
				headY = 45 + bodyY * 0.85,
				headTilt = Math.sin(now * 0.0028) * 1.4;
			let tailRot = Math.sin(now * 0.0065) * 6;
			let scarfRot = Math.sin(now * 0.0035) * 4.5;
			let pomY = Math.sin(now * 0.0038 - 0.7) * 0.9;
			let pomRot = Math.sin(now * 0.0032) * 3;
			let earNearRot = 0,
				earFarRot = 0;

			if (isAirborne) {
				legFNRot = -34;
				legFNLift = -6;
				legFFRot = -24;
				legFFLift = -4;
				legBNRot = 34;
				legBNLift = -4;
				legBFRot = 26;
				legBFLift = -3;
				bodyY = -3;
				bodyPitch = -4;
				bodyScaleX = 1.04;
				bodyScaleY = 0.96;
				headY = 43;
				headTilt = -6;
				tailRot = 18;
				scarfRot = 32 + Math.sin(now * 0.03) * 5;
				pomY = -2.2;
				pomRot = 14;
				earNearRot = -10;
				earFarRot = -6;
			} else if (isDigging) {
				const dig = Math.sin(now * 0.038);
				legFNRot = -18 + dig * 26;
				legFNLift = Math.min(0, dig * -6);
				legFFRot = -18 - dig * 26;
				legFFLift = Math.min(0, -dig * -6);
				legBNRot = 12;
				legBFRot = 8;
				bodyY = Math.abs(dig) * -2.2;
				headY = 46 + bodyY;
				headTilt = 8 + Math.sin(now * 0.032) * 4;
				tailRot = Math.sin(now * 0.024) * 18;
				scarfRot = -16 + Math.sin(now * 0.03) * 10;
				pomY = Math.sin(now * 0.038) * 2.2;
				earNearRot = -6;
			} else if (isCaught) {
				const purr = Math.sin(now * 0.018);
				bodyScaleX = 1 + purr * 0.028;
				bodyScaleY = 1 - purr * 0.028;
				bodyY = purr * 1.4;
				legFNRot = -8 + Math.abs(purr) * -6;
				legFFRot = 6;
				headY = 44 + bodyY;
				headTilt = Math.sin(now * 0.011) * 7;
				tailRot = Math.sin(now * 0.026) * 22;
				scarfRot = Math.sin(now * 0.016) * 10;
				pomY = Math.abs(purr) * -3;
				pomRot = Math.sin(now * 0.018) * 10;
				earNearRot = 6 + Math.sin(now * 0.02) * 5;
				earFarRot = -4 + Math.cos(now * 0.02) * 5;
			} else if (isGalloping) {
				const w = this.walkCycle;
				const pFN = w;
				const pFF = w + 0.58;
				const pBN = w + 2.75;
				const pBF = w + 3.33;
				const amp = this.state === 'FLEEING' ? 28 : 23;
				legFNRot = Math.sin(pFN) * amp;
				legFNLift = Math.max(0, -Math.cos(pFN)) * -6.5;
				legFFRot = Math.sin(pFF) * (amp * 0.88);
				legFFLift = Math.max(0, -Math.cos(pFF)) * -5.5;
				legBNRot = Math.sin(pBN) * amp;
				legBNLift = Math.max(0, -Math.cos(pBN)) * -6.5;
				legBFRot = Math.sin(pBF) * (amp * 0.88);
				legBFLift = Math.max(0, -Math.cos(pBF)) * -5.5;

				bodyY = Math.sin(w - 0.5) * -4.2 - 1.5;
				bodyPitch = Math.cos(w) * (this.state === 'FLEEING' ? 5.5 : 4.0);
				bodyScaleX = 1 + Math.sin(w) * 0.025;
				bodyScaleY = 1 - Math.sin(w) * 0.02;
				headX = 131;
				headY = 44.5 + bodyY * 0.72;
				headTilt = -bodyPitch * 0.55 + Math.sin(w) * 2;
				tailRot = 10 + Math.sin(w + 1.2) * 14;
				scarfRot = (this.state === 'FLEEING' ? 28 : 20) + Math.sin(w * 1.2) * 9;
				pomY = Math.sin(w - 1.4) * 2.8;
				pomRot = 10 + Math.sin(w - 1.2) * 9;
				earNearRot = this.state === 'FLEEING' ? -15 : -7;
				earFarRot = this.state === 'FLEEING' ? -10 : -4;
			} else if (isStalking) {
				const movingStalk = this.walkCycle > 0;
				const w = this.walkCycle;
				if (movingStalk) {
					legFNRot = Math.sin(w) * 14;
					legFNLift = Math.max(0, -Math.cos(w)) * -3.5;
					legBFRot = Math.sin(w) * 13;
					legBFLift = Math.max(0, -Math.cos(w)) * -3.2;
					legFFRot = Math.sin(w + Math.PI) * 13;
					legFFLift = Math.max(0, -Math.cos(w + Math.PI)) * -3.2;
					legBNRot = Math.sin(w + Math.PI) * 14;
					legBNLift = Math.max(0, -Math.cos(w + Math.PI)) * -3.5;
				}
				bodyY =
					5.0 +
					(movingStalk
						? Math.abs(Math.cos(w)) * -1.5
						: Math.sin(now * 0.005) * 0.6);
				bodyPitch = 3.5;
				headX = 133;
				headY = 49 + bodyY * 0.45;
				headTilt = -4.5;
				tailRot = Math.sin(now * 0.022) * 16;
				scarfRot = -6 + Math.sin(now * 0.006) * 4;
				pomY = bodyY * 0.2;
				earNearRot = 8;
				earFarRot = 6;
			} else if (isTrotting) {
				const w = this.walkCycle;
				legFNRot = Math.sin(w) * 18;
				legFNLift = Math.max(0, -Math.cos(w)) * -4.5;
				legBFRot = Math.sin(w) * 16;
				legBFLift = Math.max(0, -Math.cos(w)) * -4.0;
				legFFRot = Math.sin(w + Math.PI) * 16;
				legFFLift = Math.max(0, -Math.cos(w + Math.PI)) * -4.0;
				legBNRot = Math.sin(w + Math.PI) * 18;
				legBNLift = Math.max(0, -Math.cos(w + Math.PI)) * -4.5;
				bodyY = Math.abs(Math.cos(w)) * -2.8;
				bodyPitch = Math.sin(w) * 1.8;
				headY = 45 + bodyY * 0.78;
				headTilt = Math.sin(w - 0.5) * 3.0;
				tailRot = Math.sin(w * 0.7) * 9;
				scarfRot = 10 + Math.sin(w - 0.8) * 7;
				pomY = Math.sin(w - 1.2) * 1.8;
				pomRot = Math.sin(w - 1.0) * 6;
			} else if (isHopping) {
				const lift = Math.min(1, Math.abs(hopY) / 16);
				legFNRot = -26 * lift;
				legFNLift = -5 * lift;
				legFFRot = -18 * lift;
				legFFLift = -3 * lift;
				legBNRot = 18 * lift;
				legBFRot = 12 * lift;
				bodyPitch = -6 * lift;
				headY = 44 - lift * 2;
				headTilt = -10 * lift;
				tailRot = 14 * lift + Math.sin(now * 0.015) * 8;
				scarfRot = 18 * lift + Math.sin(now * 0.014) * 6;
				pomY = -3.2 * lift;
				pomRot = 12 * lift;
				earNearRot = 8 * lift;
			} else if (isGrooming) {
				const gp = Math.min(1, this.idleSubTimer / this.groomDuration);
				if (gp < 0.22) {
					const t = gp / 0.22;
					bodyY = 5.5 * t;
					bodyPitch = 3.5 * t;
					bodyScaleX = 1 + 0.03 * t;
					bodyScaleY = 1 - 0.04 * t;
					headX = 128;
					headY = 48.5 + t * 2;
					headTilt = 7 * t;
					earNearRot = -16 * t;
					earFarRot = -12 * t;
					scarfRot = -8 * t;
					pomY = 1.8 * t;
					legFNRot = -6 * t;
					legBNRot = 6 * t;
				} else if (gp < 0.78) {
					const p2 = (gp - 0.22) / 0.56;
					const env = Math.sin(p2 * Math.PI);
					const ph = this.idleSubTimer * 52;
					const wHead = Math.sin(ph) * env;
					const wBody = Math.sin(ph - 0.9) * env;
					const wTail = Math.sin(ph - 1.8) * env;
					bodyY = 2.0 * env + Math.abs(wBody) * -2.0;
					bodyPitch = wBody * 7.5;
					bodyScaleX = 1 - Math.abs(wBody) * 0.04;
					bodyScaleY = 1 + Math.abs(wBody) * 0.05;
					headX = 130 + Math.cos(ph) * 3.8 * env;
					headY = 46.5 + Math.abs(wHead) * -2.2;
					headTilt = wHead * 21;
					tailRot = wTail * 26;
					scarfRot = wBody * 36;
					pomRot = wHead * 26;
					pomY = Math.abs(wHead) * -3.2;
					earNearRot = -10 * env + wHead * 22;
					earFarRot = -8 * env - wHead * 20;
					legFNRot = -7 * env + wBody * 5;
					legFFRot = 7 * env - wBody * 5;
					legBNRot = 7 * env - wTail * 5;
					legBFRot = -7 * env + wTail * 5;
				} else {
					const p3 = (gp - 0.78) / 0.22;
					const puff = Math.sin(p3 * Math.PI);
					bodyY = -2.2 * puff;
					bodyScaleX = 1 + 0.03 * puff;
					bodyScaleY = 1 + 0.04 * puff;
					headY = 44 - 1.5 * puff;
					headTilt = -4 * puff;
					earNearRot = 9 * puff;
					earFarRot = 6 * puff;
					tailRot = 10 * puff;
					scarfRot = 6 * puff;
					pomY = -2.5 * puff;
				}
			} else {
				const twitch = Math.pow(Math.max(0, Math.sin(now * 0.0017)), 26);
				earNearRot = twitch * 14;
				earFarRot =
					Math.pow(Math.max(0, Math.sin(now * 0.0013 + 2.1)), 28) * -11;
			}

			this.svgParts.legBN.setAttribute(
				'transform',
				'translate(44,' +
					(72 + legBNLift).toFixed(1) +
					') rotate(' +
					legBNRot.toFixed(1) +
					')',
			);
			this.svgParts.legFN.setAttribute(
				'transform',
				'translate(97,' +
					(74 + legFNLift).toFixed(1) +
					') rotate(' +
					legFNRot.toFixed(1) +
					')',
			);
			this.svgParts.legBF.setAttribute(
				'transform',
				'translate(56,' +
					(76 + legBFLift).toFixed(1) +
					') rotate(' +
					legBFRot.toFixed(1) +
					')',
			);
			this.svgParts.legFF.setAttribute(
				'transform',
				'translate(115,' +
					(82 + legFFLift).toFixed(1) +
					') rotate(' +
					legFFRot.toFixed(1) +
					')',
			);
			this.svgParts.body.setAttribute(
				'transform',
				'translate(86,' +
					(75 + bodyY).toFixed(1) +
					') rotate(' +
					bodyPitch.toFixed(1) +
					') scale(' +
					bodyScaleX.toFixed(3) +
					',' +
					bodyScaleY.toFixed(3) +
					') translate(-86,-75)',
			);
			this.svgParts.head.setAttribute(
				'transform',
				'translate(' +
					headX.toFixed(1) +
					',' +
					headY.toFixed(1) +
					') rotate(' +
					headTilt.toFixed(1) +
					')',
			);
			this.svgParts.tail.setAttribute(
				'transform',
				'translate(32,' +
					(66 + bodyY * 0.7).toFixed(1) +
					') rotate(' +
					tailRot.toFixed(1) +
					')',
			);

			if (this.svgParts.scarfTails) {
				this.svgParts.scarfTails.setAttribute(
					'transform',
					'translate(128,72) rotate(' + scarfRot.toFixed(1) + ')',
				);
			}
			if (this.svgParts.pompom) {
				this.svgParts.pompom.setAttribute(
					'transform',
					'translate(-4,' +
						(-29 + pomY).toFixed(1) +
						') rotate(' +
						pomRot.toFixed(1) +
						') translate(4,29)',
				);
			}
			if (this.svgParts.earNear) {
				this.svgParts.earNear.setAttribute(
					'transform',
					'translate(-8,-14) rotate(' +
						earNearRot.toFixed(1) +
						') translate(8,14)',
				);
			}
			if (this.svgParts.earFar) {
				this.svgParts.earFar.setAttribute(
					'transform',
					'translate(15,-18) rotate(' +
						earFarRot.toFixed(1) +
						') translate(-15,18)',
				);
			}
			if (this.svgParts.shadow) {
				const airAmt = isAirborne ? 0.45 : Math.min(0.45, Math.abs(hopY) / 36);
				const shScale = (1 - airAmt * 0.45).toFixed(2);
				this.svgParts.shadow.setAttribute(
					'transform',
					'translate(92,134) scale(' +
						shScale +
						',' +
						shScale +
						') translate(-92,-134)',
				);
				this.svgParts.shadow.setAttribute(
					'opacity',
					(1 - airAmt * 0.7).toFixed(2),
				);
			}
			const isShakingEyesClosed =
				isGrooming && this.idleSubTimer / this.groomDuration < 0.78;
			if (this.svgParts.eyes && this.svgParts.eyesHappy) {
				if (isCaught || isShakingEyesClosed) {
					this.svgParts.eyes.style.display = 'none';
					this.svgParts.eyesHappy.style.display = '';
				} else {
					this.svgParts.eyes.style.display = '';
					this.svgParts.eyesHappy.style.display = 'none';
					const blinkCycle = now % 3650;
					let eyeScaleY = isStalking ? 0.78 : 1;
					if (blinkCycle > 3500) {
						const bt = (blinkCycle - 3500) / 150;
						eyeScaleY = Math.max(
							0.08,
							Math.abs(Math.cos(bt * Math.PI)) * eyeScaleY,
						);
					}
					this.svgParts.eyes.setAttribute(
						'transform',
						'translate(14,-1.8) scale(1,' +
							eyeScaleY.toFixed(2) +
							') translate(-14,1.8)',
					);
				}
			}
			const sc = Math.max(0, Math.min(1, this.snowCover));
			this.svgParts.liftSnow.setAttribute('opacity', sc.toFixed(2));
			if (this.svgParts.snowBody) {
				this.svgParts.snowBody.setAttribute('opacity', sc.toFixed(2));
			}
			if (this.svgParts.snowHead) {
				this.svgParts.snowHead.setAttribute(
					'opacity',
					Math.min(1, sc * 1.1).toFixed(2),
				);
			}
			if (this.svgParts.snowTail) {
				this.svgParts.snowTail.setAttribute(
					'opacity',
					Math.max(0, (sc - 0.15) * 1.18).toFixed(2),
				);
			}

			let lookX = this.mouse.x;
			let lookY = this.mouse.y;
			if (this.state === 'BUILD_SNOWMAN') {
				const sm = this._getSnowmanCenter();
				lookX = this.buildPhase === 'GATHER' ? this.buildTarget.x : sm.x;
				lookY = this.buildPhase === 'GATHER' ? this.buildTarget.y : sm.y;
			} else if (this.state === 'CHASE_FLAKE') {
				lookX = this.targetFlake.x;
				lookY = this.targetFlake.y;
			} else if (this.state === 'MOUSE_HUNT') {
				lookX = this.mouseHunt.spot.x;
				lookY = this.mouseHunt.spot.y;
			} else if (this.state === 'FLEEING') {
				lookX = this.fleeTarget.x;
				lookY = this.fleeTarget.y;
			} else if (this.state === 'RETURNING_TO_DEN') {
				const den = this._getDenCenter();
				lookX = den.x;
				lookY = den.y;
			} else if (
				this.state === 'IDLE_ACTIVITY' &&
				(this.idleKind === 'WANDER' || this.idleKind === 'ADMIRE')
			) {
				lookX = this.idleTarget.x;
				lookY = this.idleTarget.y;
			}
			const angle = Math.atan2(
				lookY - this.pos.y,
				(lookX - this.pos.x) * this.facing,
			);
			const px = Math.cos(angle) * 0.9;
			const py = Math.sin(angle) * 0.45;
			this.svgParts.pupilL.setAttribute('cx', (9.6 + px).toFixed(1));
			this.svgParts.pupilL.setAttribute('cy', (-1.7 + py).toFixed(1));
			this.svgParts.pupilR.setAttribute('cx', (22.8 + px).toFixed(1));
			this.svgParts.pupilR.setAttribute('cy', (-1.8 + py).toFixed(1));

			if (
				((this.state === 'BUILD_SNOWMAN' && this.buildPhase === 'CARRY') ||
					(this.state === 'THROW_SNOWBALL' &&
						this.snowballThrow.phase === 'WINDUP')) &&
				this.snowballCarryEl
			) {
				const ballX = Math.round(
					this.pos.x + this.facing * 32 - 9 - this._pageX,
				);
				const ballY = Math.round(this.pos.y + 6 + hopY - this._pageY);
				this.snowballCarryEl.style.transform =
					'translate3d(' + ballX + 'px, ' + ballY + 'px, 0)';
			}

			if (
				this.state === 'DECORATE_TREE' &&
				this.treeAction.carrying &&
				this.treeCarryEl
			) {
				const trX = Math.round(
					this.pos.x + this.facing * 26 - 18 - this._pageX,
				);
				const trY = Math.round(this.pos.y - 26 + hopY - this._pageY);
				this.treeCarryEl.style.transform =
					'translate3d(' + trX + 'px, ' + trY + 'px, 0)';
			}

			if (this.state === 'MOUSE_HUNT' && this.mouseMoundEl) {
				const mh = this.mouseHunt;
				const wiggle = mh.phase === 'STALK' ? Math.sin(mh.timer * 18) * 2 : 0;
				this.mouseMoundEl.style.transform =
					'translate3d(' +
					Math.round(mh.spot.x - 25 + wiggle - this._pageX) +
					'px, ' +
					Math.round(mh.spot.y + 11 - this._pageY) +
					'px, 0)';
			}

			if (this.bubbleEl.style.opacity === '1') {
				const anchor =
					this.state === 'PEEKING' || this.state === 'HIDDEN_IN_DEN'
						? this._getDenCenter()
						: this.pos;
				const centerY = anchor.y - this._pageY + hopY;
				if (centerY < this.top || centerY > this.bottom) {
					this.bubbleEl.style.opacity = '0';
					return;
				}
				const {offsetWidth: w, offsetHeight: h} = this.bubbleEl;
				const left = Math.max(10, Math.min(innerWidth - w - 10, anchor.x - this._pageX - w / 2));
				const above = centerY - h - (this.grip ? 74 : 56);
				const top = above >= this.top + 4 ? above : Math.min(this.bottom - h - 4, centerY + 68);
				this.bubbleEl.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
			}
		}

		destroy() {
			clearTimeout(this.holdTimer);
			this.observer?.disconnect();
			if (this.rafId) global.cancelAnimationFrame(this.rafId);
			if (this.bubbleTimeout) global.clearTimeout(this.bubbleTimeout);
			if (this.wishTimeout) global.clearTimeout(this.wishTimeout);
			if (this.splatTimeout) global.clearTimeout(this.splatTimeout);
			if (this.splatCleanupTimeout)
				global.clearTimeout(this.splatCleanupTimeout);
			this._clearAllTrees();
			this._clearAllGifts();
			if (this.audio) this.audio.close();
			global.removeEventListener('pointermove', this._boundMouseMove);
			this.pageScroller.removeEventListener('scroll', this._boundScroll);
			global.removeEventListener('resize', this._boundResize);
			global.removeEventListener('mousedown', this._boundPageActivity);
			global.removeEventListener('keydown', this._boundPageActivity);
			global.removeEventListener('wheel', this._boundPageActivity);
			if (this.denEl)
				this.denEl.removeEventListener('click', this._boundDenClick);
			if (this.closeEl)
				this.closeEl.removeEventListener('click', this._boundCloseClick);
			if (this.snowmanEl)
				this.snowmanEl.removeEventListener('click', this._boundSnowmanClick);
			if (this.actorEl)
				this.actorEl.removeEventListener('click', this._boundActorClick);
			if (this.rootEl) this.rootEl.remove();
		}
	}

	// Логотип ведёт на главную, поэтому ждём продолжения серии только после закрытия виджета.
	let logoClicks = 0;
	let logoTimer;
	document.addEventListener('click', event => {
		const widget = global.__bxLynxInstance;
		if (!widget?.dismissed || event.defaultPrevented || event.button !== 0 ||
			event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		const logo = event.target.closest('a.brand');
		if (!logo) return;
		event.preventDefault();
		clearTimeout(logoTimer);
		if (++logoClicks < 5) {
			logoTimer = setTimeout(() => {
				const single = logoClicks === 1;
				logoClicks = 0;
				if (single) global.location.assign(logo.href);
			}, 550);
			return;
		}
		logoClicks = 0;
		safeStorageSet(DISMISSED_KEY, '0');
		const restored = new BitrixLynx(widget.opts);
		restored.dismissed = false;
		global.__bxLynxInstance = restored.init();
	});

	global.BitrixLynx = BitrixLynx;
})(window);

(function () {
	function startLynx() {
		if (window.BitrixLynx && !window.__bxLynxInstance) {
			window.__bxLynxInstance = new window.BitrixLynx({
				speed: 3.4,
				pageIdleTimeoutMs: 60000,
				denSide: 'left',
				showBubbles: true,
				snowfallEnabled: true,
				idleActivitiesEnabled: true,
				soundEnabled: false,
				respectTouchDevices: false,
			}).init();
		}
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', startLynx);
	} else {
		startLynx();
	}
})();
