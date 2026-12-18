(function() {
	'use strict';

	const container = document.getElementById('apps-container');
	const editBtn = document.querySelector('.edit-btn');
	const doneBtn = document.querySelector('.done-btn');
	const contextMenu = document.getElementById('context-menu');
	const addAppForm = document.getElementById('add-app-form');
	const iconEditModal = document.getElementById('icon-edit-modal');
	const iconEditForm = document.getElementById('icon-edit-form');
	const feedbackModal = document.getElementById('feedback-modal');
	const feedbackForm = document.getElementById('feedback-form');
	const bgPicker = document.getElementById('bg-picker');
	const bgBtn = document.querySelector('.bg-btn');
	const bgMediaBtn = document.getElementById('bg-media-btn');
	const bgUrlToggle = document.getElementById('bg-url-toggle');
	const bgUrlForm = document.getElementById('bg-url-form');
	const bgUrlInput = document.getElementById('bg-url-input');
	const bgImagePreview = document.getElementById('bg-image-preview');
	const bgCustomCssSection = document.getElementById('bg-custom-css-section');
	const bgCustomCssOption = document.getElementById('bg-custom-css-option');
	const bgCustomCssPreview = document.getElementById('bg-custom-css-preview');
	const settingsBtn = document.querySelector('.settings-btn');
	const settingsDropdown = document.getElementById('settings-dropdown');
	const settingsModal = document.getElementById('my-apps-settings-modal');
	const hiddenPopup = document.getElementById('hidden-popup');
	const hiddenBtn = document.querySelector('.hidden-btn');
	const hiddenAppsList = document.getElementById('hidden-apps-list');
	const widgetArea = document.getElementById('launcher-widgets');
	const wallpaperHint = document.getElementById('wallpaper-hint');
	const wallpaperHintText = document.getElementById('wallpaper-hint-text');
	const wallpaperHintButton = document.getElementById('wallpaper-hint-button');
	const wallpaperHintClose = document.getElementById('wallpaper-hint-close');
	const body = document.body;
	const adminMenuTree = document.getElementById('admin-menu-tree');
	const adminMenuSearch = document.getElementById('admin-menu-search');

	const installSoftwareModal = document.getElementById('install-software-modal');
	const installConfirmModal = document.getElementById('install-confirm-modal');
	const appStoreContent = document.getElementById('app-store-content');
	const appStoreUpdateAllBtn = document.getElementById('app-store-update-all');
	const adminLinkView = document.getElementById('admin-link-view');
	const webLinkView = document.getElementById('web-link-view');

	let isEditMode = false;
	let adminMenuData = null;
	let appStoreData = null;
	let appStoreVersionObserver = null;
	let blueprintUpdateEntries = null;
	let blueprintUpdateLookupPromise = null;
	// Remote version check results keyed by plugin directory slug, filled by
	// ensureBlueprintUpdateEntries() through assets/updates.js.
	let gitPluginVersionChecks = {};
	let myAppsSelfUpdateEntry = null;
	let sortable = null;
	let widgetSortable = null;
	let bgMediaFrame = null;
	let contextTarget = null;
	let iconEditTarget = null;
	let isWallpaperHintBound = false;
	let isWallpaperHintCloseBound = false;
	// Tracks a deep-link target picked up by checkDeepLink so loadAppStore
	// can render the detail page directly instead of flashing the grid first.
	let pendingDeepLink = null;
	let deepLinkRendered = false;
	let pendingAutoInstall = null;
	// Single base for the blueprints repo we read apps, recipes and the
	// curated plugin list from.
	const DEFAULT_BLUEPRINTS_BASE_URL = 'https://raw.githubusercontent.com/WordPress/blueprints/trunk/';
	const WORDPRESS_BLUEPRINTS_PR_BASE_URL = 'https://raw.githubusercontent.com/WordPress/blueprints/refs/pull/%s/head/';
	const BLUEPRINTS_SOURCE_STORAGE_KEY = 'my_apps_blueprints_source';
	const MY_APPS_REPO = 'akirk/my-apps';
	const MY_APPS_CUSTOM_BLUEPRINT_PATH = 'custom/akirk-my-apps.json';
	let BLUEPRINTS_BASE_URL = '';
	let APPS_INDEX_URL = '';
	let RECIPES_URL = '';
	let PLUGINS_URL = '';
	let GALLERY_INDEX_URL = '';
	const WP_ORG_PLUGIN_INFO_URL = 'https://api.wordpress.org/plugins/info/1.2/';
	const isPlayground = !!(typeof myAppsConfig !== 'undefined' && myAppsConfig.isPlayground);
	const i18n = (typeof myAppsConfig !== 'undefined' && myAppsConfig.i18n) ? myAppsConfig.i18n : {};
	const wpI18n = (window.wp && window.wp.i18n) ? window.wp.i18n : null;
	const __ = wpI18n && wpI18n.__ ? wpI18n.__ : function(text) { return text; };
	const _n = wpI18n && wpI18n._n ? wpI18n._n : function(single, plural) { return plural; };
	let rootRedirectEnabled = !!(typeof myAppsConfig !== 'undefined' && myAppsConfig.redirectRoot);
	let autoUpdateEnabled = !!(typeof myAppsConfig !== 'undefined' && myAppsConfig.autoUpdate);
	let wpAdminLinksHidden = !!(typeof myAppsConfig !== 'undefined' && myAppsConfig.hideWpAdminLinks);
	const PLAYGROUND_INSTALL_RESULT_TIMEOUT = 180000;
	const PLAYGROUND_INSTALL_ACK_TIMEOUT = 10000;
	// Personal Playground acknowledges a backup request before it starts
	// zipping. No acknowledgement in this window means it doesn't support
	// the message, so we point at Site Tools instead of waiting it out.
	const PLAYGROUND_BACKUP_ACK_TIMEOUT = 8000;
	const PLAYGROUND_BACKUP_RESULT_TIMEOUT = 600000;
	const WALLPAPER_HINT_DISMISSED_KEY = 'wallpaperHintDismissed';
	const WALLPAPER_HINT_ELIGIBLE_KEY = 'wallpaperHintEligible';
	const WALLPAPER_SHUFFLE_BAG_KEY = 'wallpaperShuffleBag';
	const FEEDBACK_CONTACT_STORAGE_KEY = 'my_apps_feedback_contact';
	const AUTO_INSTALL_CONTROL_PARAMS = {
		'app-store': true,
		'install': true,
		'myapps-i': true,
		'app': true,
		'plugin': true,
		'recipe': true,
		'category': true,
		'add': true,
		'recipes': true,
		'what-can-i-do': true
	};

	refreshBlueprintsSourceUrls();

	function t(key, fallback) {
		return i18n && typeof i18n[key] === 'string' ? i18n[key] : fallback;
	}

	function sprintf(template) {
		var args = Array.prototype.slice.call(arguments, 1);
		var index = 0;
		return String(template || '').replace(/%[sd]/g, function() {
			return typeof args[index] !== 'undefined' ? args[index++] : '';
		});
	}

	function stepCountLabel(count) {
		/* translators: %d: Number of steps. */
		return sprintf(_n( '%d step', '%d steps', count, 'my-apps' ), count);
	}

	function byAuthorLabel(author) {
		/* translators: %s: App or plugin author name. */
		return sprintf(t('byAuthor', __( 'by %s', 'my-apps' )), author);
	}

	// Walk up the parent chain until we reach a cross-origin frame.
	// In the normal case window.parent is already cross-origin (Playground);
	// same-origin intermediate frames are skipped.
	function getPlaygroundTarget() {
		var w = window.parent;
		try {
			while (w.parent !== w) {
				void w.document; // throws if cross-origin — that's our target
				w = w.parent;
			}
		} catch (e) {
			// w is the first cross-origin ancestor: Playground
		}
		return w;
	}

	function getBlueprintsBaseUrl() {
		var source = getStoredBlueprintsSource();
		if (source) {
			return source.baseUrl;
		}
		return DEFAULT_BLUEPRINTS_BASE_URL;
	}

	function refreshBlueprintsSourceUrls() {
		BLUEPRINTS_BASE_URL = getBlueprintsBaseUrl();
		APPS_INDEX_URL = BLUEPRINTS_BASE_URL + 'apps.json';
		RECIPES_URL = BLUEPRINTS_BASE_URL + 'blueprints/my-wordpress/recipes.json';
		PLUGINS_URL = BLUEPRINTS_BASE_URL + 'blueprints/my-wordpress/plugins.json';
		GALLERY_INDEX_URL = BLUEPRINTS_BASE_URL + 'index.json';
	}

	function rawGithubBaseUrl(owner, repo, ref) {
		return 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + ref.replace(/^\/+|\/+$/g, '') + '/';
	}

	function adaptBlueprintsSourceUrl(value) {
		if (typeof value !== 'string' || BLUEPRINTS_BASE_URL === DEFAULT_BLUEPRINTS_BASE_URL) {
			return value;
		}

		try {
			var url = new URL(value);
			var match = url.pathname.match(/^\/WordPress\/blueprints\/trunk\/(.+)$/i);
			if (
				(url.protocol === 'https:' || url.protocol === 'http:') &&
				url.hostname.toLowerCase() === 'raw.githubusercontent.com' &&
				match
			) {
				return BLUEPRINTS_BASE_URL + match[1] + url.search + url.hash;
			}
		} catch (e) {
			// Non-URL strings are handled by callers as ordinary metadata.
		}

		return value;
	}

	function adaptBlueprintsSourceUrls(value) {
		if (typeof value === 'string') {
			return adaptBlueprintsSourceUrl(value);
		}

		if (Array.isArray(value)) {
			return value.map(adaptBlueprintsSourceUrls);
		}

		if (!value || typeof value !== 'object') {
			return value;
		}

		var adapted = {};
		Object.keys(value).forEach(function(key) {
			adapted[key] = adaptBlueprintsSourceUrls(value[key]);
		});
		return adapted;
	}

	function blueprintsPullRequestSource(input, pr) {
		return {
			input: input,
			baseUrl: WORDPRESS_BLUEPRINTS_PR_BASE_URL.replace('%s', pr),
			label: 'PR #' + pr
		};
	}

	function githubBranchSource(input, owner, repo, refPath) {
		var ref = stripKnownBlueprintsPath(refPath);
		return {
			input: input,
			baseUrl: rawGithubBaseUrl(owner, repo, ref),
			label: owner + '/' + repo + ' @ ' + ref
		};
	}

	function stripKnownBlueprintsPath(refPath) {
		var path = refPath.replace(/^\/+|\/+$/g, '');
		var suffixes = [
			'/apps.json',
			'/blueprints/my-wordpress/recipes.json',
			'/blueprints/my-wordpress/plugins.json',
			'/blueprints/my-wordpress'
		];

		for (var i = 0; i < suffixes.length; i++) {
			if (path.slice(-suffixes[i].length) === suffixes[i]) {
				return path.slice(0, -suffixes[i].length);
			}
		}
		return path;
	}

	function normalizeBlueprintsSourceInput(value) {
		value = (value || '').trim();
		if (!value) return '';
		if (/^\d+$/.test(value)) {
			return blueprintsPullRequestSource(value, value);
		}

		var match = value.match(/^https:\/\/github\.com\/WordPress\/blueprints\/pull\/(\d+)(?:[\/?#].*)?$/i);
		if (match) {
			return blueprintsPullRequestSource(value, match[1]);
		}

		match = value.match(/^https:\/\/github\.com\/([^\/?#]+)\/([^\/?#]+)\/tree\/([^?#]+)(?:[?#].*)?$/i);
		if (match) {
			return githubBranchSource(value, match[1], match[2], match[3]);
		}

		match = value.match(/^https:\/\/github\.com\/([^\/?#]+)\/([^\/?#]+)\/blob\/([^?#]+)(?:[?#].*)?$/i);
		if (match) {
			return githubBranchSource(value, match[1], match[2], match[3]);
		}

		match = value.match(/^https:\/\/raw\.githubusercontent\.com\/([^\/?#]+)\/([^\/?#]+)\/([^?#]+)(?:[?#].*)?$/i);
		if (match) {
			return githubBranchSource(value, match[1], match[2], match[3]);
		}

		return null;
	}

	function parseGithubPullRequestUrl(value) {
		value = (value || '').trim();
		if (!value) return null;

		var match = value.match(/^(?:https:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)(?:[\/?#].*)?$/i);
		if (!match) return null;

		var baseRepo = match[1] + '/' + match[2].replace(/\.git$/i, '');
		if (!isSafeGithubRepo(baseRepo)) return null;

		return {
			input: value,
			kind: 'pull_request',
			owner: match[1],
			repo: match[2].replace(/\.git$/i, ''),
			baseRepo: baseRepo,
			number: match[3],
			fallbackRef: 'refs/pull/' + match[3] + '/head'
		};
	}

	function parseGithubCommitUrl(value) {
		value = (value || '').trim();
		if (!value) return null;

		var match = value.match(/^(?:https:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/commit\/([0-9a-f]{7,40})(?:[\/?#].*)?$/i);
		var prNumber = '';
		var sha = '';
		if (match) {
			sha = match[3].toLowerCase();
		} else {
			match = value.match(/^(?:https:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)\/(?:changes|commits)\/([0-9a-f]{7,40})(?:[\/?#].*)?$/i);
			if (!match) return null;
			prNumber = match[3];
			sha = match[4].toLowerCase();
		}

		var baseRepo = match[1] + '/' + match[2].replace(/\.git$/i, '');
		if (!isSafeGithubRepo(baseRepo)) return null;

		return {
			input: value,
			kind: 'commit',
			owner: match[1],
			repo: match[2].replace(/\.git$/i, ''),
			baseRepo: baseRepo,
			number: prNumber,
			sha: sha
		};
	}

	function parseGithubReferenceUrl(value) {
		return parseGithubCommitUrl(value) || parseGithubPullRequestUrl(value);
	}

	function isSafeGithubRepo(repo) {
		return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(String(repo || ''));
	}

	function isSafeGitRef(ref) {
		ref = String(ref || '');
		return !!ref &&
			/^[\w.\/-]+$/.test(ref) &&
			ref.indexOf('..') === -1 &&
			ref.charAt(0) !== '/' &&
			ref.slice(-1) !== '/';
	}

	function normalizeGithubRepo(repo) {
		return String(repo || '').replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '').toLowerCase();
	}

	function githubReposMatch(a, b) {
		return !!a && !!b && normalizeGithubRepo(a) === normalizeGithubRepo(b);
	}

	function githubRepoFromUrl(url) {
		var match = String(url || '').match(/^https?:\/\/github\.com\/([^\/?#]+)\/([^\/?#]+?)(?:\.git)?(?:[\/?#]|$)/i);
		if (match) {
			return match[1] + '/' + match[2];
		}

		match = String(url || '').match(/^git@github\.com:([^\/]+)\/(.+?)(?:\.git)?$/i);
		if (match) {
			return match[1] + '/' + match[2];
		}

		return '';
	}

	function resolveGithubPullRequestTarget(pr) {
		var fallback = {
			repo: pr.baseRepo,
			url: 'https://github.com/' + pr.baseRepo,
			ref: pr.fallbackRef,
			refType: '',
			label: 'PR #' + pr.number
		};

		return fetch('https://api.github.com/repos/' + encodeURIComponent(pr.owner) + '/' + encodeURIComponent(pr.repo) + '/pulls/' + encodeURIComponent(pr.number))
			.then(function(res) {
				if (!res.ok) {
					throw new Error('GitHub pull request lookup failed');
				}
				return res.json();
			})
			.then(function(data) {
				var head = data && data.head ? data.head : {};
				var repo = head.repo && head.repo.full_name ? head.repo.full_name : '';
				var ref = head.sha || '';
				if (!isSafeGithubRepo(repo) || !/^[0-9a-f]{40}$/i.test(ref)) {
					return fallback;
				}
				return {
					repo: repo,
					url: 'https://github.com/' + repo,
					ref: ref,
					refType: 'commit',
					label: repo + ' @ ' + ref
				};
			})
			.catch(function() {
				return fallback;
			});
	}

	function githubShortSha(sha) {
		return String(sha || '').slice(0, 7);
	}

	function githubReferenceLabel(ref) {
		if (ref && ref.kind === 'commit') {
			return 'commit ' + githubShortSha(ref.sha) + (ref.number ? ' from PR #' + ref.number : '');
		}
		return 'PR #' + ref.number;
	}

	function resolveGithubCommitTarget(commit) {
		var fallback = {
			repo: commit.baseRepo,
			url: 'https://github.com/' + commit.baseRepo,
			ref: commit.sha,
			refType: 'commit',
			label: githubReferenceLabel(commit)
		};

		if (!commit.number) {
			return Promise.resolve(fallback);
		}

		return fetch('https://api.github.com/repos/' + encodeURIComponent(commit.owner) + '/' + encodeURIComponent(commit.repo) + '/pulls/' + encodeURIComponent(commit.number))
			.then(function(res) {
				if (!res.ok) {
					throw new Error('GitHub pull request lookup failed');
				}
				return res.json();
			})
			.then(function(data) {
				var head = data && data.head ? data.head : {};
				var repo = head.repo && head.repo.full_name ? head.repo.full_name : '';
				if (!isSafeGithubRepo(repo)) {
					return fallback;
				}
				return {
					repo: repo,
					url: 'https://github.com/' + repo,
					ref: commit.sha,
					refType: 'commit',
					label: repo + ' @ ' + githubShortSha(commit.sha)
				};
			})
			.catch(function() {
				return fallback;
			});
	}

	function resolveGithubReferenceTarget(ref) {
		if (ref && ref.kind === 'commit') {
			return resolveGithubCommitTarget(ref);
		}
		return resolveGithubPullRequestTarget(ref);
	}

	function isGithubReferenceDistBranch(ref) {
		return /^dist\/.+/.test(String(ref || ''));
	}

	function githubReferenceResourceBranch(data) {
		if (!data) return '';
		if (typeof data.branch === 'string') return data.branch;
		if (typeof data.ref === 'string' && (data.refType === 'branch' || isGithubReferenceDistBranch(data.ref))) {
			return data.ref;
		}
		return '';
	}

	function githubReferenceDistBranch(ref) {
		ref = String(ref || '').replace(/^\/+|\/+$/g, '');
		if (!ref || ref.indexOf('dist/') === 0) {
			return ref;
		}
		return 'dist/' + ref;
	}

	// Entries installed from dist/* use built assets, so PR overrides
	// should keep targeting the corresponding dist/<branch> branch.
	function githubReferenceTargetForResource(data, target) {
		var originalBranch = githubReferenceResourceBranch(data);
		if (!isGithubReferenceDistBranch(originalBranch)) return target;
		if (!target || target.refType !== 'branch' || !target.ref) return target;

		var distRef = githubReferenceDistBranch(target.ref);
		if (!distRef || distRef === target.ref) return target;

		var mapped = {};
		Object.keys(target).forEach(function(key) {
			mapped[key] = target[key];
		});
		mapped.ref = distRef;
		if (mapped.repo) {
			mapped.label = mapped.repo + ' @ ' + distRef;
		}
		return mapped;
	}

	function customBlueprintActiveGithubSource(path) {
		var entry = getCustomBlueprintEntry(path);
		var source = null;
		if (!entry || !entry.activeVersionId || !Array.isArray(entry.versions)) {
			return null;
		}
		entry.versions.some(function(version) {
			if (version.id === entry.activeVersionId) {
				source = version.source || null;
				return true;
			}
			return false;
		});
		return source && source.type === 'github' ? source : null;
	}

	function githubReferenceResourceMatchesRepo(resource, repo, source) {
		var resourceRepo = githubRepoFromUrl(resource && resource.data ? resource.data.url : '');
		if (githubReposMatch(resourceRepo, repo)) {
			return true;
		}
		return !!(
			source &&
			source.type === 'github' &&
			githubReposMatch(source.repo, repo) &&
			githubReposMatch(resourceRepo, source.targetRepo || source.repo)
		);
	}

	function githubReferenceTargetForBlueprint(blueprint, ref, target, source) {
		var mappedTarget = target;
		blueprintGitResources(blueprint).some(function(resource) {
			if (!githubReferenceResourceMatchesRepo(resource, ref.baseRepo, source)) {
				return false;
			}
			mappedTarget = githubReferenceTargetForResource(resource.data, target);
			return true;
		});
		return mappedTarget;
	}

	function getMyAppsBlueprintUrl() {
		return typeof myAppsConfig !== 'undefined' && myAppsConfig.pluginBlueprintUrl
			? myAppsConfig.pluginBlueprintUrl
			: '';
	}

	function getStoredBlueprintsSourceInput() {
		try {
			return localStorage.getItem(BLUEPRINTS_SOURCE_STORAGE_KEY) || '';
		} catch (e) {
			return '';
		}
	}

	function getStoredBlueprintsSource() {
		var value = getStoredBlueprintsSourceInput();
		var source = normalizeBlueprintsSourceInput(value);
		return source && source.baseUrl ? source : null;
	}

	function setStoredBlueprintsSource(source) {
		try {
			if (source && source.input) {
				localStorage.setItem(BLUEPRINTS_SOURCE_STORAGE_KEY, source.input);
			} else {
				localStorage.removeItem(BLUEPRINTS_SOURCE_STORAGE_KEY);
			}
			return true;
		} catch (e) {
			showToast('Unable to save catalog source in this browser');
			return false;
		}
	}

	function resetBlueprintsSourceCatalogState() {
		appStoreData = null;
		blueprintUpdateEntries = null;
		blueprintUpdateLookupPromise = null;
		gitPluginVersionChecks = {};
		myAppsSelfUpdateEntry = null;
		recipes = {};
		hasRecipes = false;
		recipesLoadState = 'idle';
		recipesLoadPromise = null;
		galleryScreenshots = null;
		galleryScreenshotsPromise = null;
		savedAppStoreScrollTop = 0;
		activeRecipe = null;
		pendingRecipe = null;
		pendingDeepLink = null;
		deepLinkRendered = false;
	}

	function applyBlueprintsSource(source) {
		if (!setStoredBlueprintsSource(source)) {
			return false;
		}
		refreshBlueprintsSourceUrls();
		resetBlueprintsSourceCatalogState();
		if (typeof appStoreSearchInput !== 'undefined' && appStoreSearchInput) {
			appStoreSearchInput.value = '';
		}
		updateBlueprintsSourceBadge();
		if (installSoftwareModal.classList.contains('active')) {
			loadAppStore();
		}
		showToast(source ? 'Using custom blueprints source' : 'Using default catalog');
		return true;
	}

	function importBlueprintsSourceText(text) {
		var source = normalizeBlueprintsSourceInput(text);
		if (!source || !source.baseUrl) {
			return false;
		}
		applyBlueprintsSource(source);
		return true;
	}

	function isAppStoreEmbeddedView() {
		if (
			body &&
			body.classList &&
			body.classList.contains('my-apps-app-store-embedded')
		) {
			return true;
		}
		return /(?:^\?|&)app-store(?:=|&|$)/.test(window.location.search);
	}

	function getPostMessageTargetOrigin(target) {
		try {
			return target.location.origin || window.location.origin;
		} catch (e) {
			return '*';
		}
	}

	let recipes = {};
	let hasRecipes = false;
	let recipesLoadState = 'idle'; // idle | loading | loaded | failed
	let recipesLoadPromise = null;
	// Screenshots for the app detail page come from the blueprints gallery
	// index (path -> screenshot_url), not from apps.json itself.
	let galleryScreenshots = null;
	let galleryScreenshotsPromise = null;
	let coreWordPressRecipesExpanded = false;
	const CORE_WORDPRESS_RECIPE_KEYS = {
		'family-blog': true,
		'family-history': true,
		'bring-your-data': true
	};
	// Stash a recipe slug picked up from ?recipe= so we can render the
	// detail once recipes finish fetching.
	let pendingRecipe = null;

	// ── Custom Blueprint Storage (localStorage) ─────────────
	var CUSTOM_BLUEPRINTS_KEY = 'my_apps_custom_blueprints';
	var CUSTOM_BLUEPRINT_VERSION_LIMIT = 12;
	var CUSTOM_BLUEPRINT_ORIGINAL_VERSION_ID = 'original';

	function getCustomBlueprints() {
		try {
			return JSON.parse(localStorage.getItem(CUSTOM_BLUEPRINTS_KEY)) || {};
		} catch (e) {
			return {};
		}
	}

	function cloneCustomBlueprintValue(value) {
		if (!value || typeof value !== 'object') return value;
		try {
			return JSON.parse(JSON.stringify(value));
		} catch (e) {
			return value;
		}
	}

	// Derive a folder name from a git:directory resource. Prefer the
	// subdirectory's basename when `path` is set, otherwise the repo name
	// from the URL (with any `.git` suffix stripped).
	function deriveTargetFolderName(resource) {
		if (!resource || resource.resource !== 'git:directory' || !resource.url) return '';
		if (resource.path) {
			var parts = String(resource.path).split('/').filter(Boolean);
			if (parts.length) return parts[parts.length - 1];
		}
		var m = String(resource.url).match(/^https?:\/\/[^\/]+\/[^\/]+\/([^\/?#]+?)(?:\.git)?(?:[\/?#]|$)/);
		return m ? m[1] : '';
	}

	function normalizePluginSlug(slug) {
		return String(slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
	}

	// Retrofit options.targetFolderName onto installPlugin/installTheme
	// steps that pull from git:directory but don't already specify a
	// folder name. Without it Playground writes the repo to a generated
	// path and `activate` can't find the plugin. Mutates the blueprint.
	function retrofitGitTargetFolderName(blueprint) {
		if (!blueprint || !Array.isArray(blueprint.steps)) return blueprint;
		blueprint.steps.forEach(function(step) {
			if (!step) return;
			var data = step.step === 'installPlugin' ? step.pluginData
				: step.step === 'installTheme' ? step.themeData
				: null;
			if (!data || data.resource !== 'git:directory') return;
			step.options = step.options || {};
			if (step.options.targetFolderName) return;
			var folder = deriveTargetFolderName(data);
			if (folder) step.options.targetFolderName = folder;
		});
		return blueprint;
	}

	function cleanCustomBlueprintMeta(meta) {
		var clean = cloneCustomBlueprintValue(meta || {}) || {};
		delete clean._custom;
		delete clean._overrides;
		delete clean._customVersions;
		delete clean._activeCustomVersion;
		delete clean._path;
		return clean;
	}

	function isCustomBlueprintOriginalVersion(versionId) {
		return versionId === CUSTOM_BLUEPRINT_ORIGINAL_VERSION_ID;
	}

	function customBlueprintHash(value) {
		value = String(value || '');
		var hash = 0;
		for (var i = 0; i < value.length; i++) {
			hash = ((hash << 5) - hash) + value.charCodeAt(i);
			hash |= 0;
		}
		return (hash >>> 0).toString(36);
	}

	function customBlueprintVersionId(blueprint) {
		var serialized = '';
		try {
			serialized = JSON.stringify(blueprint || {});
		} catch (e) {
			serialized = String(Date.now());
		}
		return 'blueprint:' + customBlueprintHash(serialized);
	}

	function customBlueprintVersionDate(time) {
		try {
			return new Date(time).toLocaleString(undefined, {
				month: 'short',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit'
			});
		} catch (e) {
			return '';
		}
	}

	function customBlueprintDefaultVersionLabel(time) {
		var label = customBlueprintVersionDate(time);
		return label ? 'Pasted ' + label : 'Pasted version';
	}

	function normalizeCustomBlueprintVersion(version, fallback) {
		fallback = fallback || {};
		if (!version || typeof version !== 'object') return null;

		var blueprint = version.blueprint || fallback.blueprint;
		if (!blueprint || typeof blueprint !== 'object') return null;

		var createdAt = version.createdAt || fallback.createdAt || Date.now();
		var id = version.id || fallback.id || customBlueprintVersionId(blueprint);

		return {
			id: id,
			label: version.label || fallback.label || customBlueprintDefaultVersionLabel(createdAt),
			meta: cleanCustomBlueprintMeta(version.meta || fallback.meta || {}),
			blueprint: blueprint,
			overrides: version.overrides || fallback.overrides || null,
			createdAt: createdAt,
			source: version.source || fallback.source || null
		};
	}

	function normalizeCustomBlueprintEntry(entry) {
		if (!entry || typeof entry !== 'object') return null;

		var meta = cleanCustomBlueprintMeta(entry.meta || {});
		var blueprint = entry.blueprint && typeof entry.blueprint === 'object' ? entry.blueprint : {};
		var overrides = entry.overrides || null;
		var activeVersionId = entry.activeVersionId || '';
		var fallbackVersionId = activeVersionId && !isCustomBlueprintOriginalVersion(activeVersionId)
			? activeVersionId
			: customBlueprintVersionId(blueprint);
		var fallbackVersion = {
			id: fallbackVersionId,
			label: entry.versionLabel || 'Current',
			meta: meta,
			blueprint: blueprint,
			overrides: overrides,
			createdAt: entry.createdAt || Date.now(),
			source: entry.source || null
		};
		var versions = [];

		if (Array.isArray(entry.versions)) {
			entry.versions.forEach(function(version) {
				version = normalizeCustomBlueprintVersion(version, fallbackVersion);
				if (version) versions.push(version);
			});
		}

		if (!versions.length && blueprint) {
			versions.push(normalizeCustomBlueprintVersion(fallbackVersion, fallbackVersion));
		}

		var normalizedActiveVersionId = activeVersionId;
		if (!normalizedActiveVersionId || (isCustomBlueprintOriginalVersion(normalizedActiveVersionId) && !overrides)) {
			normalizedActiveVersionId = versions[0] ? versions[0].id : '';
		}

		return {
			meta: meta,
			blueprint: blueprint,
			overrides: overrides,
			versions: versions,
			activeVersionId: normalizedActiveVersionId
		};
	}

	function getCustomBlueprintEntry(path) {
		return normalizeCustomBlueprintEntry(getCustomBlueprints()[path]);
	}

	function customBlueprintVersionSummaries(entry) {
		entry = normalizeCustomBlueprintEntry(entry);
		if (!entry || !entry.versions.length) return [];

		var versions = entry.versions.map(function(version) {
			return {
				id: version.id,
				label: version.label
			};
		});

		if (entry.overrides && !versions.some(function(version) {
			return isCustomBlueprintOriginalVersion(version.id);
		})) {
			versions.push({
				id: CUSTOM_BLUEPRINT_ORIGINAL_VERSION_ID,
				label: 'Original'
			});
		}

		return versions;
	}

	function customBlueprintAppMeta(entry, data) {
		entry = normalizeCustomBlueprintEntry(entry);
		if (!entry) return null;

		var originalMeta = entry.overrides && data ? data[entry.overrides] : null;
		var useOriginal = !!(originalMeta && entry.overrides && isCustomBlueprintOriginalVersion(entry.activeVersionId));
		var meta = cleanCustomBlueprintMeta(useOriginal ? originalMeta : entry.meta);
		if (useOriginal) {
			meta.categories = customCategoryList(meta.categories);
		}
		meta._custom = true;
		if (entry.overrides) {
			meta._overrides = entry.overrides;
		}

		var versions = customBlueprintVersionSummaries(entry);
		if (versions.length > 1) {
			meta._customVersions = versions;
			meta._activeCustomVersion = entry.activeVersionId;
		}

		return meta;
	}

	function saveCustomBlueprint(path, meta, blueprint, overrides, options) {
		options = options || {};
		var now = Date.now();
		var custom = getCustomBlueprints();
		var currentEntry = normalizeCustomBlueprintEntry(custom[path]);
		var storedMeta = cleanCustomBlueprintMeta(meta);
		var storedBlueprint = retrofitGitTargetFolderName(cloneCustomBlueprintValue(blueprint || {}));
		var versionId = options.versionId || customBlueprintVersionId(storedBlueprint);
		var versions = currentEntry ? currentEntry.versions.slice() : [];
		var version = {
			id: versionId,
			label: options.versionLabel || customBlueprintDefaultVersionLabel(now),
			meta: storedMeta,
			blueprint: storedBlueprint,
			overrides: overrides || null,
			createdAt: now
		};

		if (options.source) {
			version.source = options.source;
		}

		versions = versions.filter(function(existing) {
			return existing.id !== versionId;
		});
		versions.unshift(version);
		versions = versions.slice(0, CUSTOM_BLUEPRINT_VERSION_LIMIT);

		custom[path] = {
			meta: storedMeta,
			blueprint: storedBlueprint,
			overrides: overrides || null,
			versions: versions,
			activeVersionId: versionId
		};
		localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(custom));
	}

	function deleteCustomBlueprint(path) {
		var custom = getCustomBlueprints();
		delete custom[path];
		localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(custom));
	}

	function switchCustomBlueprintVersion(path, versionId) {
		var custom = getCustomBlueprints();
		var entry = normalizeCustomBlueprintEntry(custom[path]);
		if (!entry) return null;

		if (entry.overrides && isCustomBlueprintOriginalVersion(versionId)) {
			custom[path] = {
				meta: cleanCustomBlueprintMeta(entry.meta),
				blueprint: retrofitGitTargetFolderName(cloneCustomBlueprintValue(entry.blueprint || {})),
				overrides: entry.overrides,
				versions: entry.versions,
				activeVersionId: CUSTOM_BLUEPRINT_ORIGINAL_VERSION_ID
			};
			localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(custom));
			return normalizeCustomBlueprintEntry(custom[path]);
		}

		var selected = null;
		entry.versions.some(function(version) {
			if (version.id === versionId) {
				selected = version;
				return true;
			}
			return false;
		});
		if (!selected) return null;

		custom[path] = {
			meta: cleanCustomBlueprintMeta(selected.meta),
			blueprint: retrofitGitTargetFolderName(cloneCustomBlueprintValue(selected.blueprint || {})),
			overrides: selected.overrides || entry.overrides || null,
			versions: entry.versions,
			activeVersionId: selected.id
		};
		localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(custom));
		return normalizeCustomBlueprintEntry(custom[path]);
	}

	function mergeCustomBlueprints(data) {
		var custom = getCustomBlueprints();
		Object.keys(custom).forEach(function(path) {
			var entry = normalizeCustomBlueprintEntry(custom[path]);
			var meta = customBlueprintAppMeta(entry, data);
			if (!entry || !meta) return;
			// If this overrides an existing app, replace it
			if (entry.overrides && data[entry.overrides]) {
				delete data[entry.overrides];
			}
			data[path] = meta;
		});
		return data;
	}

	function getBlueprintUrl(path) {
		var entry = getCustomBlueprintEntry(path);
		if (entry) {
			if (entry.overrides && isCustomBlueprintOriginalVersion(entry.activeVersionId)) {
				return BLUEPRINTS_BASE_URL + entry.overrides;
			}
			return 'data:application/json;base64,' + btoa(unescape(encodeURIComponent(JSON.stringify(entry.blueprint))));
		}
		return BLUEPRINTS_BASE_URL + path;
	}

	function copyTextToClipboard(text) {
		if (navigator.clipboard && navigator.clipboard.writeText) {
			return navigator.clipboard.writeText(text);
		}

		return new Promise(function(resolve, reject) {
			var textarea = document.createElement('textarea');
			textarea.value = text;
			textarea.setAttribute('readonly', 'readonly');
			textarea.style.position = 'fixed';
			textarea.style.left = '-9999px';
			textarea.style.top = '0';
			document.body.appendChild(textarea);
			textarea.select();
			try {
				if (!document.execCommand('copy')) {
					throw new Error('Copy command failed');
				}
				resolve();
			} catch (e) {
				reject(e);
			} finally {
				textarea.remove();
			}
		});
	}

	function appShareUrlForPath(path) {
		var entry = getCustomBlueprintEntry(path);
		var sharePath = path;
		if (entry) {
			if (!entry.overrides || !isCustomBlueprintOriginalVersion(entry.activeVersionId)) {
				return '';
			}
			sharePath = entry.overrides;
		}

		// Share the canonical detail URL, minus Playground's session scope.
		var url = new URL(appStoreDetailUrl(sharePath, 'app'), window.location.href);
		url.pathname = url.pathname.replace(/(^|\/)scope:[^/]+(?=\/|$)/g, '') || '/';
		return url.toString();
	}

	function appShareBlueprintPromise(path, blueprintUrl) {
		var entry = getCustomBlueprintEntry(path);
		if (entry && (!entry.overrides || !isCustomBlueprintOriginalVersion(entry.activeVersionId))) {
			return Promise.resolve(entry.blueprint);
		}
		return resolveBlueprintFromUrl(blueprintUrl);
	}

	function appPublicShareUrlPromise(path, blueprintUrl) {
		var fallback = appShareUrlForPath(path);
		if (!fallback) return Promise.resolve('');

		return appShareBlueprintPromise(path, blueprintUrl).then(function(blueprint) {
			var repos = [];
			(blueprint && blueprint.steps || []).forEach(function(step) {
				if (!step || step.step !== 'installPlugin' || !step.pluginData) return;
				var repo = githubRepoFromUrl(step.pluginData.url);
				if (repo && repos.indexOf(repo) === -1) repos.push(repo);
			});
			if (repos.length !== 1) return fallback;

			return getGithubInfo(repos[0]).then(function(info) {
				if (!info || !info.homepage) return fallback;
				try {
					var url = new URL(info.homepage);
					return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : fallback;
				} catch (e) {
					return fallback;
				}
			});
		}).catch(function() {
			return fallback;
		});
	}

	function showToast(message, options) {
		options = options || {};
		var existing = document.querySelector('.my-apps-toast');
		if (existing) existing.remove();
		var toast = document.createElement('div');
		toast.className = 'my-apps-toast';
		if (options.type) {
			toast.classList.add('my-apps-toast-' + options.type);
		}
		toast.textContent = message;
		document.body.appendChild(toast);
		setTimeout(function() { toast.classList.add('visible'); }, 10);
		setTimeout(function() {
			toast.classList.remove('visible');
			setTimeout(function() { toast.remove(); }, 300);
		}, options.duration || (options.type === 'error' ? 10000 : 3000));
	}

	function updatedToastMessage(name) {
		/* translators: %s: App or plugin name. */
		return sprintf(__( '%s updated', 'my-apps' ), name || __( 'App', 'my-apps' ));
	}

	function installedToastMessage(name) {
		/* translators: %s: App or plugin name. */
		return sprintf(__( '%s installed', 'my-apps' ), name || __( 'App', 'my-apps' ));
	}

	function upToDateToastMessage(name) {
		/* translators: %s: App or plugin name. */
		return sprintf(__( '%s is already up to date', 'my-apps' ), name || __( 'App', 'my-apps' ));
	}

	function currentAppStoreSearch() {
		return (typeof appStoreSearchInput !== 'undefined' && appStoreSearchInput)
			? (appStoreSearchInput.value || '').toLowerCase()
			: '';
	}

	function refreshAppStoreDataFromSources() {
		pluginsLoadState = 'loading';
		var pluginsPromise = fetchRecommendedPlugins();

		return fetch(APPS_INDEX_URL)
			.then(function(res) { return res.json(); })
			.then(function(data) {
				data = adaptBlueprintsSourceUrls(data);
				var merged = mergeCustomBlueprints(data);
				return pluginsPromise.then(function(plugins) {
					if (!plugins || !Object.keys(plugins).length) {
						pluginsLoadState = 'failed';
					} else {
						mergeRecommendedPlugins(merged, plugins);
						pluginsLoadState = 'loaded';
					}

					appStoreData = merged;
					buildAppStoreNav(appStoreData);
					return appStoreData;
				});
			});
	}

	function refreshAfterCustomBlueprintRemoval(app, afterRefresh) {
		var restoredOriginal = !!(app && app._overrides);
		refreshAppStoreDataFromSources()
			.then(function() {
				if (typeof afterRefresh === 'function') {
					afterRefresh();
				} else {
					renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
				}
				showToast(restoredOriginal ? 'Original restored' : 'Custom app removed');
			})
			.catch(function() {
				showToast('Could not refresh the App Store');
			});
	}

	function createCustomStatusBadge(path, app, afterRemoval) {
		var badge = document.createElement('span');
		badge.className = 'app-store-badge app-store-badge-modified';
		badge.dataset.label = app._overrides ? 'Modified' : 'Custom';
		badge.dataset.hoverLabel = app._overrides ? 'Revert' : 'Remove';
		badge.textContent = badge.dataset.label;
		badge.addEventListener('mouseenter', function() {
			badge.textContent = badge.dataset.hoverLabel;
		});
		badge.addEventListener('mouseleave', function() {
			badge.textContent = badge.dataset.label;
		});
		badge.addEventListener('click', function(e) {
			e.stopPropagation();
			deleteCustomBlueprint(path);
			refreshAfterCustomBlueprintRemoval(app, afterRemoval);
		});
		return badge;
	}

	function customVersionLabel(app, versionId) {
		var versions = app && Array.isArray(app._customVersions) ? app._customVersions : [];
		for (var i = 0; i < versions.length; i++) {
			if (versions[i].id === versionId) {
				return versions[i].label;
			}
		}
		return 'selected version';
	}

	function createCustomVersionSwitcher(path, app, afterSwitch) {
		var versions = app && Array.isArray(app._customVersions) ? app._customVersions : [];
		if (versions.length < 2) return null;

		var select = document.createElement('select');
		select.className = 'app-store-version-select';
		select.title = 'Switch version';
		select.setAttribute('aria-label', 'Switch version');

		versions.forEach(function(version) {
			var option = document.createElement('option');
			option.value = version.id;
			option.textContent = version.label;
			select.appendChild(option);
		});
		select.value = app._activeCustomVersion || versions[0].id;

		select.addEventListener('click', function(e) {
			e.stopPropagation();
		});
		select.addEventListener('change', function(e) {
			e.stopPropagation();
			var entry = switchCustomBlueprintVersion(path, select.value);
			if (!entry) return;
			var label = customVersionLabel(app, select.value);

			if (isCustomBlueprintOriginalVersion(select.value)) {
				refreshAppStoreDataFromSources()
					.then(function() {
						if (typeof afterSwitch === 'function') {
							afterSwitch(appStoreData && appStoreData[path]);
						} else {
							renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
						}
						showToast('Using ' + label);
					})
					.catch(function() {
						showToast('Could not refresh the App Store');
					});
				return;
			}

			var updated = customBlueprintAppMeta(entry, appStoreData);
			if (!updated) return;

			if (appStoreData) {
				appStoreData[path] = updated;
				buildAppStoreNav(appStoreData);
			}

			if (typeof afterSwitch === 'function') {
				afterSwitch(updated);
			} else {
				renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
			}
			showToast('Using ' + label);
		});

		return select;
	}

	function normalizeAppUrl(url) {
		if (!url) return '';
		var link = document.createElement('a');
		link.href = url;
		return link.href.replace(/\/$/, '');
	}

	function knownAppUrlExists(url) {
		var normalized = normalizeAppUrl(url);
		if (!normalized) return false;

		var configuredUrls = Array.isArray(myAppsConfig.appUrls) ? myAppsConfig.appUrls : [];
		for (var i = 0; i < configuredUrls.length; i++) {
			if (normalizeAppUrl(configuredUrls[i]) === normalized) {
				return true;
			}
		}

		return Array.prototype.some.call(document.querySelectorAll('.app-icon[data-url]'), function(el) {
			return normalizeAppUrl(el.dataset.url) === normalized;
		});
	}

	function rememberAppUrl(url) {
		if (!url) return;
		myAppsConfig.appUrls = Array.isArray(myAppsConfig.appUrls) ? myAppsConfig.appUrls : [];
		if (!knownAppUrlExists(url)) {
			myAppsConfig.appUrls.push(normalizeAppUrl(url));
		}
	}

	function forgetAppUrl(url) {
		if (!url || !Array.isArray(myAppsConfig.appUrls)) return;

		var normalized = normalizeAppUrl(url);
		myAppsConfig.appUrls = myAppsConfig.appUrls.filter(function(existing) {
			return normalizeAppUrl(existing) !== normalized;
		});
	}

	function isDeletableSlug(slug) {
		return Array.isArray(myAppsConfig.deletableSlugs) && myAppsConfig.deletableSlugs.indexOf(String(slug || '')) !== -1;
	}

	function forgetDeletableSlug(slug) {
		if (!Array.isArray(myAppsConfig.deletableSlugs)) return;

		myAppsConfig.deletableSlugs = myAppsConfig.deletableSlugs.filter(function(existing) {
			return String(existing) !== String(slug);
		});
	}

	function getUninstallableApp(slug) {
		var apps = myAppsConfig.uninstallableApps || {};
		if (!apps || typeof apps !== 'object' || Array.isArray(apps)) return null;

		return apps[String(slug || '')] || null;
	}

	function getUpdateableApp(slug) {
		var apps = myAppsConfig.updateableApps || {};
		if (!apps || typeof apps !== 'object' || Array.isArray(apps)) return null;

		return apps[String(slug || '')] || null;
	}

	function refreshLauncherUpdateButtons() {
		if (!container || !isPlayground) return;
		ensureBlueprintUpdateEntries().then(syncTileUpdateButtons);
	}

	function ensureTileUpdateButton(appEl) {
		var btn = appEl.querySelector('.app-update-btn');
		if (btn) return btn;

		btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'app-update-btn';
		btn.title = __( 'Update available', 'my-apps' );
		btn.setAttribute('aria-label', __( 'Update available', 'my-apps' ));
		btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>';
		appEl.insertBefore(btn, appEl.querySelector('.app-link'));
		return btn;
	}

	function appIconHasVerifiedUpdate(appIcon) {
		if (getUpdateableApp(appIcon.dataset.slug)) return true;
		return isEntryConfirmedUpdate(getLauncherBlueprintUpdateEntry(appIcon));
	}

	// Badge every launcher tile whose plugin was seen to be behind GitHub or
	// wordpress.org. Cheap and synchronous: it only reads cached checks.
	function syncTileUpdateButtons() {
		if (!container || !isPlayground) return;
		Array.prototype.forEach.call(container.querySelectorAll('.app-icon:not(.add-app-btn)'), function(appIcon) {
			var btn = appIcon.querySelector('.app-update-btn');
			if (!appIconHasVerifiedUpdate(appIcon)) {
				if (btn) btn.hidden = true;
				return;
			}
			ensureTileUpdateButton(appIcon).hidden = false;
		});
	}

	function handleTileUpdateClick(e) {
		var btn = e.target.closest('.app-update-btn');
		if (!btn) return;

		e.preventDefault();
		e.stopPropagation();

		var appEl = btn.closest('.app-icon');
		if (appEl) {
			updateContextApp(appEl);
		}
	}

	function collectLauncherUpdates(options) {
		options = options || {};
		var updates = {
			plugins: [],
			blueprints: []
		};
		var seenBlueprints = {};
		var seenPlugins = {};
		var appIcons = container
			? Array.prototype.slice.call(container.querySelectorAll('.app-icon:not(.add-app-btn)'))
			: [];

		if (!isPlayground) return updates;

		function addPluginUpdate(slug, plugin, appIcon) {
			if (!slug || seenPlugins[slug]) return;
			seenPlugins[slug] = true;
			updates.plugins.push({
				appIcon: appIcon || null,
				slug: slug,
				plugin: plugin
			});
		}

		function addBlueprintUpdate(entry, appIcon, fallbackKey) {
			var key = entry && (entry.path || entry.launcherUrl || fallbackKey);
			if (!entry || seenBlueprints[key]) return;

			seenBlueprints[key] = true;
			updates.blueprints.push({
				appIcon: appIcon || null,
				entry: entry
			});
		}

		appIcons.forEach(function(appIcon) {
			var plugin = getUpdateableApp(appIcon.dataset.slug);
			if (plugin) {
				addPluginUpdate(appIcon.dataset.slug, plugin, appIcon);
				return;
			}

			addBlueprintUpdate(getLauncherBlueprintUpdateEntry(appIcon), appIcon, appIcon.dataset.url);
		});

		if (!appIcons.length) {
			var updateableApps = myAppsConfig.updateableApps || {};
			Object.keys(updateableApps).forEach(function(slug) {
				addPluginUpdate(slug, updateableApps[slug], null);
			});

			(Array.isArray(myAppsConfig.appUrls) ? myAppsConfig.appUrls : []).forEach(function(url) {
				addBlueprintUpdate(
					getCachedBlueprintUpdateEntry(url) || getCachedBlueprintPluginUpdateEntry(launcherPluginSlugFromUrl(url)),
					null,
					url
				);
			});
		}

		collectInstalledGitDirectoryPluginUpdateEntries().forEach(function(entry) {
			addBlueprintUpdate(entry, null, entry && entry.path);
		});

		// Only apps whose remote version was actually seen to differ; apps
		// that cannot be checked are left to a manual update.
		if (options.verifiedOnly) {
			updates.blueprints = updates.blueprints.filter(function(update) {
				return isEntryConfirmedUpdate(update.entry);
			});
		}

		// My Apps goes last: Playground reloads the launcher once it is replaced.
		if (isEntryConfirmedUpdate(myAppsSelfUpdateEntry)) {
			addBlueprintUpdate(myAppsSelfUpdateEntry, null, myAppsSelfUpdateEntry.path);
		}

		return updates;
	}

	function getLauncherBlueprintUpdateEntry(appIcon) {
		var entry;
		if (!appIcon || !isPlayground) return null;

		entry = getCachedBlueprintUpdateEntry(appIcon.dataset.url);
		if (!entry) {
			entry = getCachedBlueprintPluginUpdateEntry(appIcon.dataset.slug);
		}
		if (!entry) {
			entry = getCachedBlueprintPluginUpdateEntry(launcherPluginSlugFromUrl(appIcon.dataset.url));
		}
		if (!entry) {
			entry = getGitDirectoryPluginUpdateEntry(appIcon);
		}

		return isEntryConfirmedCurrent(entry) ? null : entry;
	}

	function findLauncherBlueprintUpdateEntry(appIcon) {
		if (!appIcon || !isPlayground) return Promise.resolve(null);
		return ensureBlueprintUpdateEntries().then(function() {
			return getLauncherBlueprintUpdateEntry(appIcon);
		});
	}

	function getGitDirectoryPluginUpdateEntry(appIcon) {
		if (!appIcon || !appStoreData) return null;

		var plugin = getUninstallableApp(appIcon.dataset.slug) || {};
		var launcherPluginSlug = normalizePluginSlug(plugin.pluginSlug || appIcon.dataset.slug);
		var launcherUrl = normalizeLauncherMatchUrl(appIcon.dataset.url);
		var matched = null;

		Object.keys(appStoreData).some(function(path) {
			var app = appStoreData[path];
			var blueprint;
			var pluginSlug;
			var entryLauncherUrl;

			if (!app || app._type !== 'plugin' || app._source !== 'github') return false;

			blueprint = buildPluginBlueprint(app);
			if (!blueprintHasGitDirectoryStep(blueprint)) return false;

			pluginSlug = getSingleBlueprintPluginSlug(blueprint) || normalizePluginSlug(app._slug || path.replace(/^plugin\//, ''));
			entryLauncherUrl = normalizeLauncherMatchUrl(app._launcherUrl || app.launcher_url || '');

			if (
				(pluginSlug && launcherPluginSlug && pluginSlug === launcherPluginSlug) ||
				(entryLauncherUrl && launcherUrl && entryLauncherUrl === launcherUrl)
			) {
				matched = {
					path: path,
					app: app,
					blueprint: blueprint,
					blueprintUrl: '',
					launcherUrl: entryLauncherUrl || launcherUrl
				};
				return true;
			}

			return false;
		});

		return matched;
	}

	function collectInstalledGitDirectoryPluginUpdateEntries() {
		var entries = [];
		var installed = myAppsConfig.installedPlugins || {};

		if (!appStoreData || !installed || typeof installed !== 'object' || Array.isArray(installed)) {
			return entries;
		}

		Object.keys(installed).forEach(function(slug) {
			var entry = getCachedBlueprintPluginUpdateEntry(slug);
			if (!entry || !blueprintHasGitDirectoryStep(entry.blueprint) || isEntryConfirmedCurrent(entry)) return;
			entries.push(entry);
		});

		Object.keys(appStoreData).forEach(function(path) {
			var app = appStoreData[path];
			var blueprint;
			var pluginSlug;

			if (!app || app._type !== 'plugin' || app._source !== 'github') return;

			blueprint = buildPluginBlueprint(app);
			if (!blueprintHasGitDirectoryStep(blueprint)) return;

			pluginSlug = getSingleBlueprintPluginSlug(blueprint) || normalizePluginSlug(app._slug || path.replace(/^plugin\//, ''));
			if (!pluginSlug || !installed[pluginSlug]) return;
			if (isEntryConfirmedCurrent({ blueprint: blueprint })) return;

			entries.push({
				path: path,
				app: app,
				blueprint: blueprint,
				blueprintUrl: '',
				launcherUrl: normalizeLauncherMatchUrl(app._launcherUrl || app.launcher_url || '')
			});
		});

		return entries;
	}

	function forgetUpdateableApp(slug) {
		var apps = myAppsConfig.updateableApps || {};
		if (!apps || typeof apps !== 'object' || Array.isArray(apps)) return;

		delete apps[String(slug || '')];
	}

	function forgetUninstallableApp(slug) {
		var apps = myAppsConfig.uninstallableApps || {};
		if (!apps || typeof apps !== 'object' || Array.isArray(apps)) return;

		delete apps[String(slug || '')];
	}

	function getUninstallablePlugin(slug) {
		var plugins = myAppsConfig.uninstallablePlugins || {};
		if (!plugins || typeof plugins !== 'object' || Array.isArray(plugins)) return null;

		return plugins[normalizePluginSlug(slug)] || null;
	}

	function forgetUninstallablePlugin(slug) {
		var plugins = myAppsConfig.uninstallablePlugins || {};
		if (!plugins || typeof plugins !== 'object' || Array.isArray(plugins)) return;

		delete plugins[normalizePluginSlug(slug)];
	}

	function forgetUninstallableAppsForPlugin(slug) {
		var apps = myAppsConfig.uninstallableApps || {};
		if (!slug || !apps || typeof apps !== 'object' || Array.isArray(apps)) return;

		Object.keys(apps).forEach(function(appSlug) {
			if (apps[appSlug] && String(apps[appSlug].pluginSlug) === String(slug)) {
				delete apps[appSlug];
			}
		});
	}

	function forgetInstalledPlugin(slug) {
		var plugins = myAppsConfig.installedPlugins || {};
		if (!slug || !plugins || typeof plugins !== 'object' || Array.isArray(plugins)) return;

		delete plugins[String(slug)];
	}

	function removeLauncherApps(slugs, visibleApp) {
		var seen = {};

		(slugs || []).forEach(function(slug) {
			slug = String(slug || '');
			if (!slug || seen[slug]) return;
			seen[slug] = true;

			if (container) {
				Array.prototype.forEach.call(container.querySelectorAll('.app-icon[data-slug]'), function(appEl) {
					if (appEl.dataset.slug !== slug) return;
					forgetAppUrl(appEl.dataset.url);
					appEl.remove();
				});
			}

			if (hiddenAppsList) {
				Array.prototype.forEach.call(hiddenAppsList.querySelectorAll('.hidden-app-item[data-slug]'), function(item) {
					if (item.dataset.slug !== slug) return;
					removeHiddenRow(item);
				});
			}

			forgetUninstallableApp(slug);
		});

		if (visibleApp && visibleApp.parentNode) {
			forgetAppUrl(visibleApp.dataset.url);
			visibleApp.remove();
		}
		updateLauncherView();
	}

	function refreshLauncherAfterPluginUninstall(visibleApp) {
		return reloadApps().catch(function() {
			removeLauncherApps([], visibleApp);
			return null;
		});
	}

	function markPluginUninstalled(slug, visibleApp) {
		if (!slug) return;

		forgetInstalledPlugin(slug);
		forgetUninstallablePlugin(slug);
		forgetUninstallableAppsForPlugin(slug);
		refreshLauncherAfterPluginUninstall(visibleApp);
	}

	function getPluginInstallUrl() {
		if (typeof myAppsConfig === 'undefined') return '/wp-admin/plugin-install.php';
		return myAppsConfig.pluginInstallUrl
			? myAppsConfig.pluginInstallUrl
			: myAppsConfig.ajaxUrl.replace('admin-ajax.php', 'plugin-install.php');
	}

	function setInstallButtonState(btn, label, disabled) {
		if (!btn) return;
		btn.textContent = label;
		btn.disabled = !!disabled;
		btn.classList.toggle('is-busy', !!disabled && ['Installed', 'Updated', 'Up to date'].indexOf(label) === -1);
	}

	function resetInstallButtonState(btn) {
		setInstallButtonState(btn, (btn && btn.dataset.defaultLabel) || 'Install', false);
	}

	function absoluteLauncherUrl(url) {
		if (!url) return '';
		return url.indexOf('http') === 0 ? url : window.location.origin + url;
	}

	function getEntryLauncherUrl(app, blueprint) {
		if (blueprint && blueprint.launcher_url) return blueprint.launcher_url;
		if (!app) return '';
		return app._launcherUrl || app.launcher_url || '';
	}

	function isLauncherUrlInstalled(url) {
		return !!url && knownAppUrlExists(absoluteLauncherUrl(url));
	}

	// Plugin directory slugs an App Store entry lists as its former names
	// (`replaces` in app-meta.json). An installed plugin under one of them
	// counts as an outdated copy of this app; the app's blueprint retires it.
	function getAppReplacedSlugs(app) {
		var replaces = app && app.replaces;
		if (typeof replaces === 'string') replaces = [replaces];
		if (!Array.isArray(replaces)) return [];
		return replaces.filter(function(slug) {
			return typeof slug === 'string';
		}).map(normalizePluginSlug).filter(function(slug, index, list) {
			return slug && list.indexOf(slug) === index;
		});
	}

	function getInstalledPluginStatus(app, blueprint) {
		var installed = myAppsConfig.installedPlugins || {};
		var pluginSlug;
		if (!app) return null;
		if (app._source === 'wp.org' && app._slug) {
			return installed[app._slug] || null;
		}
		if (app._type === 'plugin' && app._source === 'github') {
			pluginSlug = getSingleBlueprintPluginSlug(buildPluginBlueprint(app));
			return pluginSlug && installed[pluginSlug] ? installed[pluginSlug] : null;
		}
		if (app._path) {
			pluginSlug = appStoreSlugFromPath(app._path);
			if (pluginSlug && installed[pluginSlug]) {
				return installed[pluginSlug];
			}
		}
		// A blueprint that installs exactly one plugin is installed when that
		// plugin is, whichever source it came from.
		pluginSlug = blueprint ? getSingleBlueprintPluginSlug(blueprint) : '';
		if (pluginSlug && installed[pluginSlug]) {
			return installed[pluginSlug];
		}
		var replacedSlugs = getAppReplacedSlugs(app).filter(function(slug) {
			return !!installed[slug];
		});
		return replacedSlugs.length ? installed[replacedSlugs[0]] : null;
	}

	function rememberInstalledPlugin(slug, result) {
		if (!slug) return;
		myAppsConfig.installedPlugins = myAppsConfig.installedPlugins || {};
		myAppsConfig.installedPlugins[slug] = {
			plugin: result.plugin || '',
			name: result.pluginName || slug,
			version: result.version || '',
			active: !!(result.activated || result.alreadyActive),
			updateAvailable: !!result.updateAvailable
		};
	}

	function isStoreEntryInstalled(app, blueprint) {
		if (getInstalledPluginStatus(app, blueprint)) return true;
		return isLauncherUrlInstalled(getEntryLauncherUrl(app, blueprint));
	}

	function getInstallButtonLabel(app, blueprint) {
		return isStoreEntryInstalled(app, blueprint) ? 'Update' : 'Install';
	}

	function prepareInstallButton(btn, app, blueprint) {
		if (!btn) return;
		var label = getInstallButtonLabel(app, blueprint);
		btn.dataset.defaultLabel = label;
		btn.classList.toggle('is-update', label === 'Update');
		setInstallButtonState(btn, label, false);
	}

	function setStoreListVersionLabel(btn, label) {
		if (!btn.isConnected || btn.disabled) return;
		btn.dataset.defaultLabel = label;
		btn.classList.toggle('is-update', label === 'Update');
		setInstallButtonState(btn, label, false);
	}

	function checkStoreListVersion(entry) {
		var app = entry.app;
		var installed = getInstalledPluginStatus(app);
		var blueprintPromise;

		if (app._source === 'wp.org') {
			setStoreListVersionLabel(entry.btn, installed && installed.updateAvailable ? 'Update' : 'Open');
			return;
		}

		blueprintPromise = app._type === 'plugin'
			? Promise.resolve(buildPluginBlueprint(app))
			: resolveBlueprintFromUrl(entry.blueprintUrl);

		blueprintPromise.then(function(blueprint) {
			return checkBlueprintPluginVersions(blueprint).then(function() {
				return blueprint;
			});
		}).then(function(blueprint) {
			setStoreListVersionLabel(entry.btn,
				blueprintGitUpdateStatus(blueprint) === 'update' ? 'Update' : 'Open');
		}).catch(function() {
			setStoreListVersionLabel(entry.btn, 'Open');
		});
	}

	function openStoreListEntry(path, app, blueprintUrl, btn) {
		setInstallButtonState(btn, 'Opening...', true);
		var blueprintPromise = app._type === 'plugin'
			? Promise.resolve(buildPluginBlueprint(app))
			: resolveBlueprintFromUrl(blueprintUrl);

		blueprintPromise.then(function(blueprint) {
			if (openInstallTarget({ app: app, blueprint: blueprint })) return;
			if (app._type === 'plugin') {
				openPluginDetail(path, app);
			} else {
				openAppDetail(path, app, blueprintUrl);
			}
		}).catch(function() {
			if (app._type === 'plugin') {
				openPluginDetail(path, app);
			} else {
				openAppDetail(path, app, blueprintUrl);
			}
		}).finally(function() {
			resetInstallButtonState(btn);
		});
	}

	function startStoreListVersionChecks(entries) {
		if (!entries.length) return;

		entries.forEach(function(entry) {
			setStoreListVersionLabel(entry.btn, 'Open');
		});

		if (!window.IntersectionObserver) {
			entries.forEach(checkStoreListVersion);
			return;
		}

		var byItem = new Map();
		var observer = new IntersectionObserver(function(records) {
			records.forEach(function(record) {
				if (!record.isIntersecting) return;
				observer.unobserve(record.target);
				checkStoreListVersion(byItem.get(record.target));
			});
		}, { root: appStoreContent, rootMargin: '200px' });
		appStoreVersionObserver = observer;
		entries.forEach(function(entry) {
			byItem.set(entry.item, entry);
			observer.observe(entry.item);
		});
	}

	function canManageWpOrgPlugin(app) {
		if (!app || app._source !== 'wp.org' || !app._slug) return false;
		return !!(myAppsConfig.canInstallPlugins || (myAppsConfig.canUpdatePlugins && getInstalledPluginStatus(app)));
	}

	function ajaxErrorMessage(data, fallback) {
		if (data && data.data && data.data.errorMessage) return data.data.errorMessage;
		if (data && data.data && typeof data.data === 'string') return data.data;
		if (data && data.message) return data.message;
		return fallback || 'Install failed';
	}

	function describeErrorValue(value) {
		if (!value) return '';
		if (typeof value === 'string') return value.trim();
		if (typeof value === 'number' || typeof value === 'boolean') return String(value);
		if (Array.isArray(value)) {
			return value.map(describeErrorValue).filter(Boolean).join('; ');
		}
		if (typeof value === 'object') {
			var parts = [];
			['name', 'code', 'message', 'error', 'errorMessage', 'details', 'detail', 'reason'].forEach(function(key) {
				if (value[key]) {
					parts.push(describeErrorValue(value[key]));
				}
			});
			parts = parts.filter(Boolean);
			if (parts.length) {
				return parts.join(': ');
			}
			try {
				return JSON.stringify(value);
			} catch (e) {
				return String(value);
			}
		}
		return String(value);
	}

	function playgroundInstallErrorMessage(data) {
		var details = [
			data && data.error,
			data && data.message,
			data && data.errorMessage,
			data && data.details,
			data && data.detail,
			data && data.reason,
			data && data.data
		].map(describeErrorValue).filter(Boolean).join(' ');

		if (!details) {
			return 'Install failed: Playground did not return an error message.';
		}
		return /^install failed/i.test(details) ? details : 'Install failed: ' + details;
	}

	function playgroundUpdateErrorMessage(data, appNames) {
		var context = appNames ? ' (' + appNames + ')' : '';
		if (data && data.status === 'timeout') {
			return 'Update status unknown' + context + ': Playground did not report whether the update finished.';
		}
		if (data && data.status === 'cancelled') {
			return 'Update cancelled' + context;
		}
		return playgroundInstallErrorMessage(data).replace(/^Install failed/i, 'Update failed' + context);
	}

	function resolveBlueprintFromUrl(blueprintUrl) {
		var customBlueprints = getCustomBlueprints();
		var blueprintPath = null;
		Object.keys(customBlueprints).forEach(function(path) {
			if (getBlueprintUrl(path) === blueprintUrl) {
				blueprintPath = path;
			}
		});
		if (blueprintPath && customBlueprints[blueprintPath]) {
			var entry = normalizeCustomBlueprintEntry(customBlueprints[blueprintPath]);
			if (entry && !isCustomBlueprintOriginalVersion(entry.activeVersionId)) {
				return Promise.resolve(entry.blueprint);
			}
		}
		return fetch(blueprintUrl).then(function(res) { return res.json(); });
	}

	function normalizeLauncherMatchUrl(url) {
		return normalizeAppUrl(absoluteLauncherUrl(url));
	}

	function launcherPluginSlugFromUrl(url) {
		var parts;
		var scopeIndex;
		try {
			parts = new URL(url, window.location.href).pathname.split('/').filter(Boolean);
		} catch (e) {
			return '';
		}
		if (!parts.length) return '';

		scopeIndex = parts.findIndex(function(part) {
			return part.indexOf('scope:') === 0;
		});
		if (scopeIndex !== -1 && parts[scopeIndex + 1]) {
			return normalizePluginSlug(parts[scopeIndex + 1]);
		}
		return normalizePluginSlug(parts[parts.length - 1]);
	}

	function blueprintUpdateEntryFromBlueprint(path, app, blueprint, blueprintUrl) {
		var launcherUrl = blueprint && (blueprint.launcher_url || blueprint.landingPage);
		var pluginSlug = blueprintHasGitDirectoryStep(blueprint) ? getSingleBlueprintPluginSlug(blueprint) : '';
		if (!launcherUrl && !pluginSlug) return null;

		app._path = path;
		if (blueprint.launcher_url) {
			app._launcherUrl = blueprint.launcher_url;
		}

		return {
			path: path,
			app: app,
			blueprint: blueprint,
			blueprintUrl: blueprintUrl,
			launcherUrl: launcherUrl ? normalizeLauncherMatchUrl(launcherUrl) : '',
			pluginSlug: pluginSlug
		};
	}

	function indexBlueprintUpdateEntry(entries, entry) {
		if (!entry) return;
		if (entry.launcherUrl) {
			entries[entry.launcherUrl] = entry;
		}
		if (entry.pluginSlug) {
			entries['plugin:' + entry.pluginSlug] = entry;
		}
		// A renamed app answers for its former plugin slugs too, so the
		// launcher icon of the old plugin offers the new app as its update.
		getAppReplacedSlugs(entry.app).forEach(function(slug) {
			if (!entries['plugin:' + slug]) {
				entries['plugin:' + slug] = entry;
			}
		});
	}

	function buildBlueprintUpdateEntries(data) {
		var entries = {};
		var paths = Object.keys(data || {}).filter(function(path) {
			var app = data[path];
			return app && app._type !== 'plugin';
		});

		return Promise.all(paths.map(function(path) {
			var app = data[path];
			var blueprintUrl = getBlueprintUrl(path);

			if (app._launcherUrl) {
				indexBlueprintUpdateEntry(entries, {
					path: path,
					app: app,
					blueprint: null,
					blueprintUrl: blueprintUrl,
					launcherUrl: normalizeLauncherMatchUrl(app._launcherUrl)
				});
			}

			return resolveBlueprintFromUrl(blueprintUrl)
				.then(function(blueprint) {
					var entry = blueprintUpdateEntryFromBlueprint(path, app, blueprint, blueprintUrl);
					indexBlueprintUpdateEntry(entries, entry);
					return null;
				})
				.catch(function() {
					return null;
				});
		})).then(function() {
			blueprintUpdateEntries = entries;
			blueprintUpdateLookupPromise = null;
			return entries;
		});
	}

	function ensureBlueprintUpdateEntries() {
		if (!isPlayground) {
			return Promise.resolve({});
		}
		if (blueprintUpdateEntries) {
			return Promise.resolve(blueprintUpdateEntries);
		}
		if (blueprintUpdateLookupPromise) {
			return blueprintUpdateLookupPromise;
		}

		var dataPromise = appStoreData
			? Promise.resolve(appStoreData)
			: refreshAppStoreDataFromSources();

		blueprintUpdateLookupPromise = dataPromise.then(buildBlueprintUpdateEntries, function() {
			blueprintUpdateLookupPromise = null;
			return {};
		}).then(function(entries) {
			return runGitPluginVersionChecks().then(function() {
				syncTileUpdateButtons();
				return entries;
			}, function() {
				return entries;
			});
		});

		return blueprintUpdateLookupPromise;
	}

	function mergeGitPluginVersionChecks(results) {
		var installed = myAppsConfig.installedPlugins || {};
		Object.keys(results || {}).forEach(function(slug) {
			var result = results[slug];
			if (!result) return;
			gitPluginVersionChecks[slug] = result;
			if (installed[slug] && result.status !== 'unknown') {
				installed[slug].updateAvailable = result.status === 'update';
				installed[slug].newVersion = result.status === 'update' ? result.remoteVersion : '';
			}
		});
	}

	// Ask GitHub for the Version header of every installed plugin this
	// blueprint would overwrite from a git:directory step. Resolves once the
	// results are merged into gitPluginVersionChecks; never rejects.
	function checkBlueprintPluginVersions(blueprint) {
		if (!window.MyAppsUpdates || !blueprint) {
			return Promise.resolve({});
		}
		return window.MyAppsUpdates.checkBlueprint(blueprint, myAppsConfig.installedPlugins || {}, getBlueprintInstallPluginSlug)
			.then(function(results) {
				mergeGitPluginVersionChecks(results);
				return results;
			});
	}

	function getGitPluginVersionCheck(slug) {
		slug = normalizePluginSlug(slug);
		return slug && gitPluginVersionChecks[slug] ? gitPluginVersionChecks[slug] : null;
	}

	function isBlueprintPluginZipCurrent(step) {
		var data = step && step.pluginData;
		if (!data || data.resource !== 'git:directory') return false;
		var slug = getBlueprintInstallPluginSlug(step);
		var installed = slug && myAppsConfig.installedPlugins ? myAppsConfig.installedPlugins[slug] : null;
		var check = installed ? getGitPluginVersionCheck(slug) : null;
		return !!(check && check.status === 'current');
	}

	// Slugs of the installed plugins a blueprint's git:directory steps replace.
	function blueprintGitPluginSlugs(blueprint) {
		var installed = myAppsConfig.installedPlugins || {};
		var slugs = [];
		var steps = blueprint && Array.isArray(blueprint.steps) ? blueprint.steps : [];

		steps.forEach(function(step) {
			var data = step && step.step === 'installPlugin' ? step.pluginData : null;
			var slug = data && data.resource === 'git:directory' ? getBlueprintInstallPluginSlug(step) : '';
			if (slug && installed[slug] && slugs.indexOf(slug) === -1) {
				slugs.push(slug);
			}
		});

		return slugs;
	}

	// 'update' when GitHub has a newer version of any installed plugin the
	// blueprint ships, 'current' when every one of them was confirmed up to
	// date, otherwise 'unknown' (not installed, not checked yet, or the
	// check failed).
	function blueprintGitUpdateStatus(blueprint) {
		var statuses = blueprintGitPluginSlugs(blueprint).map(function(slug) {
			var check = getGitPluginVersionCheck(slug);
			return check ? check.status : 'unknown';
		});

		if (!statuses.length) return 'unknown';
		if (statuses.indexOf('update') !== -1) return 'update';
		return statuses.every(function(status) {
			return status === 'current';
		}) ? 'current' : 'unknown';
	}

	function isEntryConfirmedCurrent(entry) {
		return !!(entry && entry.blueprint && blueprintGitUpdateStatus(entry.blueprint) === 'current');
	}

	function isEntryConfirmedUpdate(entry) {
		return !!(entry && entry.blueprint && blueprintGitUpdateStatus(entry.blueprint) === 'update');
	}

	// After a blueprint ran, its git plugins carry the version GitHub served.
	function markGitPluginsUpdated(blueprint) {
		var installed = myAppsConfig.installedPlugins || {};

		blueprintGitPluginSlugs(blueprint).forEach(function(slug) {
			var check = getGitPluginVersionCheck(slug);
			if (!check || check.status !== 'update') return;
			gitPluginVersionChecks[slug] = {
				status: 'current',
				installedVersion: check.remoteVersion,
				remoteVersion: check.remoteVersion,
				url: check.url
			};
			installed[slug].version = check.remoteVersion;
			installed[slug].updateAvailable = false;
			installed[slug].newVersion = '';
		});

		if (window.MyAppsUpdates) {
			window.MyAppsUpdates.clearCache();
		}
	}

	function runGitPluginVersionChecks() {
		var blueprints = [];
		var seen = {};

		function add(blueprint) {
			if (blueprint && blueprintHasGitDirectoryStep(blueprint)) {
				blueprints.push(blueprint);
			}
		}

		Object.keys(blueprintUpdateEntries || {}).forEach(function(key) {
			var entry = blueprintUpdateEntries[key];
			if (!entry || !entry.blueprint || seen[entry.path]) return;
			seen[entry.path] = true;
			add(entry.blueprint);
		});

		Object.keys(appStoreData || {}).forEach(function(path) {
			var app = appStoreData[path];
			if (app && app._type === 'plugin' && app._source === 'github') {
				add(buildPluginBlueprint(app));
			}
		});

		return getMyAppsSelfUpdateEntry().then(function(entry) {
			if (entry) {
				add(entry.blueprint);
			}
			return Promise.all(blueprints.map(checkBlueprintPluginVersions));
		});
	}

	// The blueprint that reinstalls My Apps itself: a custom App Store entry
	// pointing at the My Apps repository if the user added one, otherwise the
	// plugin's own blueprint.json.
	function getMyAppsUpdateBlueprintUrl() {
		var customBlueprints = getCustomBlueprints();
		var customPath = customBlueprints[MY_APPS_CUSTOM_BLUEPRINT_PATH] ? MY_APPS_CUSTOM_BLUEPRINT_PATH : '';
		Object.keys(customBlueprints).some(function(path) {
			if (customPath) return true;
			var entry = normalizeCustomBlueprintEntry(customBlueprints[path]);
			if (entry && blueprintInstallsGithubRepo(entry.blueprint, MY_APPS_REPO, customBlueprintActiveGithubSource(path))) {
				customPath = path;
				return true;
			}
			return false;
		});

		return customPath ? getBlueprintUrl(customPath) : getMyAppsBlueprintUrl();
	}

	function getMyAppsSelfUpdateEntry() {
		var blueprintUrl = isPlayground ? getMyAppsUpdateBlueprintUrl() : '';
		if (!blueprintUrl) return Promise.resolve(null);
		if (myAppsSelfUpdateEntry) return Promise.resolve(myAppsSelfUpdateEntry);

		return resolveBlueprintFromUrl(blueprintUrl)
			.then(function(blueprint) {
				retrofitGitTargetFolderName(blueprint);
				myAppsSelfUpdateEntry = {
					path: MY_APPS_CUSTOM_BLUEPRINT_PATH,
					app: { title: 'My Apps', _landingPage: '/my-apps/' },
					blueprint: blueprint,
					blueprintUrl: blueprintUrl,
					launcherUrl: '',
					pluginSlug: getSingleBlueprintPluginSlug(blueprint)
				};
				return myAppsSelfUpdateEntry;
			})
			.catch(function() {
				return null;
			});
	}

	function renderInstalledVersionHint(metaRow, blueprint) {
		var slug = getSingleBlueprintPluginSlug(blueprint);
		var installed = slug && myAppsConfig.installedPlugins ? myAppsConfig.installedPlugins[slug] : null;
		var hint = metaRow ? metaRow.querySelector('.app-detail-version') : null;

		if (!metaRow || !installed || !installed.version) {
			if (hint) hint.remove();
			return;
		}
		if (!hint) {
			hint = document.createElement('span');
			hint.className = 'app-detail-version';
			metaRow.appendChild(hint);
		}

		function render() {
			var check = getGitPluginVersionCheck(slug);
			/* translators: %s: Installed plugin version. */
			var text = sprintf(__( 'Installed: %s', 'my-apps' ), installed.version);
			if (check && check.status === 'update') {
				/* translators: %s: Plugin version available on GitHub. */
				text += ' \u00b7 ' + sprintf(__( '%s available', 'my-apps' ), check.remoteVersion);
			} else if (check && check.status === 'current') {
				text += ' \u00b7 ' + __( 'Up to date', 'my-apps' );
			}
			hint.textContent = text;
		}

		render();
		if (blueprintHasGitDirectoryStep(blueprint)) {
			checkBlueprintPluginVersions(blueprint).then(render);
		}
	}

	function getCachedBlueprintUpdateEntry(url) {
		if (!isPlayground) return null;
		if (!blueprintUpdateEntries || !url) return null;
		return blueprintUpdateEntries[normalizeLauncherMatchUrl(url)] || null;
	}

	function getCachedBlueprintPluginUpdateEntry(slug) {
		slug = normalizePluginSlug(slug);
		if (!isPlayground || !blueprintUpdateEntries || !slug) return null;
		return blueprintUpdateEntries['plugin:' + slug] || null;
	}

	function encodeBlueprintDataUrl(blueprint) {
		return 'data:application/json;base64,' + btoa(unescape(encodeURIComponent(JSON.stringify(blueprint))));
	}

	function cloneBlueprintWithoutLandingPage(blueprint) {
		var clone = JSON.parse(JSON.stringify(blueprint || {}));
		delete clone.landingPage;
		return clone;
	}

	function toAbsoluteUrl(url) {
		if (!url) return '';
		try {
			return new URL(url, window.location.origin).toString();
		} catch (e) {
			return '';
		}
	}

	function normalizeAppStoreAppPath(value) {
		value = String(value || '').trim().replace(/^\/+/, '');
		if (!value) return '';

		var pathMatch = value.match(/^\/?apps\/([A-Za-z0-9._-]+)\.json$/i);
		if (pathMatch) {
			return 'apps/' + pathMatch[1].toLowerCase() + '.json';
		}

		pathMatch = value.match(/^\/?blueprints\/([A-Za-z0-9._-]+)\/blueprint\.json$/i);
		if (pathMatch) {
			return 'blueprints/' + pathMatch[1].toLowerCase() + '/blueprint.json';
		}

		if (/^[A-Za-z0-9._-]+$/.test(value)) {
			return 'apps/' + value.toLowerCase() + '.json';
		}

		return value;
	}

	function appStoreSlugFromPath(path) {
		path = String(path || '').trim().replace(/^\/+/, '');
		var match = path.match(/^apps\/([A-Za-z0-9._-]+)\.json$/i);
		if (match) return match[1].toLowerCase();
		match = path.match(/^blueprints\/([A-Za-z0-9._-]+)\/blueprint\.json$/i);
		if (match) return match[1].toLowerCase();
		return '';
	}

	function addUniqueAppStorePath(candidates, path) {
		if (path && candidates.indexOf(path) === -1) {
			candidates.push(path);
		}
	}

	function appStoreAppPathCandidates(value) {
		var normalized = normalizeAppStoreAppPath(value);
		var candidates = [];
		addUniqueAppStorePath(candidates, normalized);

		var slug = appStoreSlugFromPath(normalized);
		if (!slug && /^[A-Za-z0-9._-]+$/.test(String(value || '').trim())) {
			slug = String(value).trim().toLowerCase();
		}

		if (slug) {
			addUniqueAppStorePath(candidates, 'apps/' + slug + '.json');
			addUniqueAppStorePath(candidates, 'blueprints/' + slug + '/blueprint.json');
		}

		return candidates;
	}

	function resolveAppStoreAppPath(value, data) {
		var candidates = appStoreAppPathCandidates(value);
		if (!data) return candidates[0] || '';

		for (var i = 0; i < candidates.length; i++) {
			if (data[candidates[i]]) return candidates[i];
		}

		var slug = '';
		for (var s = 0; s < candidates.length && !slug; s++) {
			slug = appStoreSlugFromPath(candidates[s]);
		}
		if (!slug) return '';

		var keys = Object.keys(data);
		for (var k = 0; k < keys.length; k++) {
			if (data[keys[k]] && data[keys[k]]._type !== 'plugin' && appStoreSlugFromPath(keys[k]) === slug) {
				return keys[k];
			}
		}

		return '';
	}

	// ── /my-apps/<slug> routing ─────────────────────────────
	// The launcher also answers on /my-apps/<slug>, which opens the App Store
	// on that entry. The slug is resolved server-side into appStoreSlug; the
	// path it was requested under is the base every pretty URL is built from,
	// so Playground's /scope:…/ prefix survives in-page navigation.

	const routeAppStoreSlug = (typeof myAppsConfig !== 'undefined' && myAppsConfig.appStoreSlug)
		? String(myAppsConfig.appStoreSlug).toLowerCase()
		: '';

	const launcherBasePath = (function() {
		var path = window.location.pathname;
		if (routeAppStoreSlug) {
			path = path.replace(/[^/]+\/?$/, '');
		}
		return path.replace(/\/*$/, '/');
	})();

	// The single path segment an App Store entry is reachable under, or '' for
	// entries whose path doesn't reduce to one (custom blueprints, GitHub and
	// URL plugin recommendations).
	function appStoreRouteSlug(path) {
		var slug = appStoreSlugFromPath(path);
		if (slug) return slug;

		var match = String(path || '').match(/^plugin\/([A-Za-z0-9._-]+)$/);
		return match ? match[1].toLowerCase() : '';
	}

	// URL for an App Store detail page: the pretty path where the entry has a
	// slug, the ?app= / ?plugin= query otherwise. /my-apps/<slug> already
	// stands for the full-window store, so ?app-store=1 is only carried along
	// when we have to fall back to a query URL.
	function appStoreDetailUrl(path, type) {
		var url = new URL(window.location);
		var slug = appStoreRouteSlug(path);

		url.searchParams.delete('app');
		url.searchParams.delete('plugin');

		if (slug) {
			url.pathname = launcherBasePath + slug + '/';
			url.searchParams.delete('app-store');
		} else {
			url.pathname = launcherBasePath;
			url.searchParams.set('plugin' === type ? 'plugin' : 'app', path);
			keepAppStoreEmbedded(url);
		}

		return url.toString();
	}

	// URL for the App Store list, i.e. the detail page closed.
	function appStoreListUrl() {
		var url = new URL(window.location);
		url.pathname = launcherBasePath;
		url.searchParams.delete('app');
		url.searchParams.delete('plugin');
		keepAppStoreEmbedded(url);
		return url.toString();
	}

	// Leaving a /my-apps/<slug> path for a query URL would drop the
	// full-window store on the next reload — keep it with ?app-store=1.
	function keepAppStoreEmbedded(url) {
		if (isAppStoreEmbeddedView()) {
			url.searchParams.set('app-store', '1');
		}
	}

	// Drop a /my-apps/<slug> detail path back to the launcher base, so the
	// URL doesn't keep pointing at a detail page we've navigated away from.
	function clearAppStoreDetailPath(url) {
		if (!currentRouteAppStoreSlug()) {
			return false;
		}
		url.pathname = launcherBasePath;
		keepAppStoreEmbedded(url);
		return true;
	}

	// The slug currently in the address bar, so popstate can restore a detail
	// page that was entered through a pretty URL.
	function currentRouteAppStoreSlug() {
		var rest = window.location.pathname.slice(launcherBasePath.length).replace(/\/+$/, '');
		return /^[A-Za-z0-9._-]+$/.test(rest) ? rest.toLowerCase() : '';
	}

	// Resolve a route slug against the loaded catalogue: apps win over plugin
	// recommendations, matching the order the App Store lists them in.
	function resolveAppStoreSlug(slug, data) {
		if (!slug || !data) return null;

		var appPath = resolveAppStoreAppPath(slug, data);
		if (appPath && data[appPath]) {
			return { type: 'app', path: appPath };
		}

		var pluginPath = 'plugin/' + slug;
		if (data[pluginPath]) {
			return { type: 'plugin', path: pluginPath };
		}

		return null;
	}

	function appStoreAppPathsMatch(a, b) {
		if (a === b) return true;
		var aSlug = appStoreSlugFromPath(a);
		var bSlug = appStoreSlugFromPath(b);
		return !!(aSlug && bSlug && aSlug === bSlug);
	}

	function isFalseyShortcutValue(value) {
		return ['0', 'false', 'no', 'off'].indexOf(String(value || '').trim().toLowerCase()) !== -1;
	}

	function isFlagShortcutValue(value) {
		return ['1', 'true', 'yes', 'on'].indexOf(String(value || '').trim().toLowerCase()) !== -1;
	}

	function getAutoInstallAppPath(url) {
		var namespacedInstall = url.searchParams.get('myapps-i');
		if (namespacedInstall && !isFalseyShortcutValue(namespacedInstall)) {
			return resolveAppStoreAppPath(namespacedInstall);
		}

		var install = url.searchParams.get('install');
		if (install && !isFalseyShortcutValue(install)) {
			if (!isFlagShortcutValue(install)) {
				return resolveAppStoreAppPath(install);
			}
			return resolveAppStoreAppPath(url.searchParams.get('app'));
		}

		return '';
	}

	function getForwardInstallParams(url) {
		var params = [];
		url.searchParams.forEach(function(value, key) {
			if (!AUTO_INSTALL_CONTROL_PARAMS[String(key).toLowerCase()]) {
				params.push([key, value]);
			}
		});
		return params;
	}

	function appendForwardInstallParams(url, params) {
		if (!url || !params || !params.length) return url;
		try {
			var parsed = new URL(url, window.location.origin);
			params.forEach(function(pair) {
				parsed.searchParams.append(pair[0], pair[1]);
			});
			return parsed.toString();
		} catch (e) {
			return url;
		}
	}

	function getBlueprintLandingUrl(blueprint) {
		if (!blueprint || typeof blueprint.landingPage !== 'string' || !blueprint.landingPage.trim()) {
			return '';
		}
		return toAbsoluteUrl(blueprint.landingPage);
	}

	function getAppLandingUrl(app) {
		if (!app || typeof app._landingPage !== 'string' || !app._landingPage.trim()) {
			return '';
		}
		return toAbsoluteUrl(app._landingPage);
	}

	function getInstallLandingUrl(app, blueprint) {
		return getBlueprintLandingUrl(blueprint) || getAppLandingUrl(app);
	}

	function getInstallOpenUrl(install) {
		if (!install) return '';
		var openUrl = install.landingUrl || getInstallLandingUrl(install.app, install.blueprint);
		if (!openUrl) {
			openUrl = getEntryLauncherUrl(install.app, install.blueprint);
		}
		openUrl = toAbsoluteUrl(openUrl);
		return appendForwardInstallParams(openUrl, install.forwardParams);
	}

	function openInstallTarget(install) {
		var openUrl = getInstallOpenUrl(install);
		if (!openUrl) return false;

		window.location.href = openUrl;
		return true;
	}

	function getAiAssistantLatchButton() {
		return document.getElementById('ai-assistant-link') ||
			document.querySelector('#ai-assistant-standalone-trigger button');
	}

	function focusAiAssistantInput() {
		setTimeout(function() {
			var input = document.getElementById('ai-assistant-input');
			if (input) {
				input.focus();
			}
			if (window.aiAssistant && typeof window.aiAssistant.scrollToBottom === 'function') {
				window.aiAssistant.scrollToBottom(true);
			}
		}, 50);
	}

	function openAiAssistantLatch() {
		return bootstrapAiAssistantAfterInstall(
			'ai-assistant',
			{ plugin: 'ai-assistant/ai-assistant.php' }
		).then(function() {
			var latchButton = getAiAssistantLatchButton();
			if (!latchButton) {
				return false;
			}

			if (latchButton.getAttribute('aria-expanded') === 'true') {
				focusAiAssistantInput();
			} else {
				latchButton.click();
			}
			return true;
		});
	}

	function replaceInstallButtonWithAiAssistantOpenButton(btn, install) {
		if (!btn || !btn.parentNode || !install || !isAiAssistantApp(install.app)) {
			return false;
		}

		var openBtn = document.createElement('button');
		openBtn.type = 'button';
		openBtn.className = btn.className;
		openBtn.classList.remove('is-busy', 'is-update');
		openBtn.classList.add('is-open-link');
		openBtn.textContent = 'Open';

		if (install.app && install.app.title) {
			openBtn.setAttribute('aria-label', 'Open ' + install.app.title);
		}

		openBtn.addEventListener('click', function(e) {
			e.preventDefault();
			setInstallButtonState(openBtn, 'Opening...', true);
			openAiAssistantLatch().then(function(opened) {
				setInstallButtonState(openBtn, 'Open', false);
				if (!opened) {
					showToast('Could not open AI Assistant.');
				}
			}, function() {
				setInstallButtonState(openBtn, 'Open', false);
				showToast('Could not open AI Assistant.');
			});
		});

		btn.replaceWith(openBtn);
		return true;
	}

	function replaceInstallButtonWithOpenLink(btn, install) {
		if (replaceInstallButtonWithAiAssistantOpenButton(btn, install)) {
			return true;
		}

		var openUrl = getInstallOpenUrl(install);
		if (!btn || !btn.parentNode || !openUrl) return false;

		var link = document.createElement('a');
		link.href = openUrl;
		link.className = btn.className;
		link.classList.remove('is-busy', 'is-update');
		link.classList.add('is-open-link');
		link.textContent = 'Open';

		if (install && install.app && install.app.title) {
			link.setAttribute('aria-label', 'Open ' + install.app.title);
		}

		try {
			if ((new URL(openUrl, window.location.href)).origin !== window.location.origin) {
				link.target = '_blank';
				link.rel = 'noopener noreferrer';
			}
		} catch (e) {}

		btn.replaceWith(link);
		return true;
	}

	function finishInstallButton(btn, label, install) {
		if (!replaceInstallButtonWithOpenLink(btn, install)) {
			setInstallButtonState(btn, label, true);
		}
	}

	function getPlaygroundBlueprintUrlForInstall(blueprint, originalBlueprintUrl) {
		if (blueprint && blueprint.landingPage) {
			// Keep Playground from navigating during install; show an Open link after success.
			return encodeBlueprintDataUrl(cloneBlueprintWithoutLandingPage(blueprint));
		}
		return originalBlueprintUrl || encodeBlueprintDataUrl(blueprint);
	}

	function postPlaygroundBlueprintInstall(blueprintUrl, requestId) {
		var target = getPlaygroundTarget();
		target.postMessage({
			type: 'relay',
			relayType: 'install-blueprint',
			blueprintUrl: blueprintUrl,
			requestId: requestId
		}, getPostMessageTargetOrigin(target));
	}

	function newRelayRequestId() {
		return window.crypto && typeof window.crypto.randomUUID === 'function'
			? window.crypto.randomUUID()
			: 'my-apps-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
	}

	function startPlaygroundBlueprintInstall(blueprintUrl, install) {
		var requestId = newRelayRequestId();
		var settled = false;
		var resultTimeout = null;

		function cleanup() {
			if (settled) return false;
			settled = true;
			window.removeEventListener('message', onMessage);
			if (resultTimeout) {
				clearTimeout(resultTimeout);
				resultTimeout = null;
			}
			return true;
		}

		function finishResult(data) {
			var fallbackShown = false;

			if (data.status === 'started') {
				if (resultTimeout) clearTimeout(resultTimeout);
				resultTimeout = setTimeout(handleResultTimeout, PLAYGROUND_INSTALL_RESULT_TIMEOUT);
				return;
			}

			if (data.status === 'success') {
				handlePlaygroundInstallSuccess(install, data);
				return;
			}

			resetInstallButtonState(install.btn);
			if (typeof install.onComplete === 'function') {
				install.onComplete(data);
			}
			if (data.status === 'cancelled') {
				if (!install.suppressToast) {
					showToast('Install cancelled');
				}
			} else if (data.status === 'unsupported') {
				fallbackShown = showPlaygroundInstallFallback(install, 'This Playground could not install the app automatically.');
				if (!fallbackShown && !install.suppressToast) {
					showToast('This Playground cannot install apps in the current site.');
				}
			} else {
				fallbackShown = showPlaygroundInstallFallback(install, playgroundInstallErrorMessage(data));
				if (!fallbackShown && !install.suppressToast) {
					showToast(playgroundInstallErrorMessage(data));
				}
			}
		}

		function onMessage(event) {
			var data = event && event.data;
			if (
				!data ||
				data.type !== 'relay' ||
				data.relayType !== 'install-blueprint-result' ||
				data.requestId !== requestId
			) {
				return;
			}
			if (data.status !== 'started' && !cleanup()) return;
			finishResult(data);
		}

		function handleResultTimeout() {
			if (!cleanup()) return;
			resetInstallButtonState(install.btn);
			if (typeof install.onComplete === 'function') {
				install.onComplete({ status: 'timeout' });
			}
			var fallbackShown = showPlaygroundInstallFallback(install, 'Playground did not report whether the automatic installation finished.');
			if (!fallbackShown && !install.suppressToast) {
				showToast('Install status unknown: Playground did not report whether the install finished.');
			}
		}

		window.addEventListener('message', onMessage);
		resultTimeout = setTimeout(handleResultTimeout, PLAYGROUND_INSTALL_ACK_TIMEOUT);

		try {
			postPlaygroundBlueprintInstall(blueprintUrl, requestId);
		} catch (error) {
			cleanup();
			resetInstallButtonState(install.btn);
			if (typeof install.onComplete === 'function') {
				install.onComplete({ status: 'error', error: error });
			}
			var fallbackShown = showPlaygroundInstallFallback(install, playgroundInstallErrorMessage({ error: error }));
			if (!fallbackShown && !install.suppressToast) {
				showToast(playgroundInstallErrorMessage({ error: error }));
			}
			return null;
		}
		return requestId;
	}

	function postPlaygroundBackupRequest(requestId) {
		var target = getPlaygroundTarget();
		target.postMessage({
			type: 'relay',
			relayType: 'backup-site',
			requestId: requestId
		}, getPostMessageTargetOrigin(target));
	}

	// Ask Playground to zip this site and hand the file to the browser's
	// downloader. onResult receives { status: 'success' | 'error' | 'timeout' |
	// 'unsupported', error? }; 'unsupported' means nothing answered in time,
	// which is what an older Personal Playground looks like from here.
	function requestPlaygroundBackup(onResult) {
		var requestId = newRelayRequestId();
		var settled = false;
		var timer = null;

		function cleanup() {
			if (settled) return false;
			settled = true;
			window.removeEventListener('message', onMessage);
			if (timer) {
				clearTimeout(timer);
				timer = null;
			}
			return true;
		}

		function finish(result) {
			if (!cleanup()) return;
			if (typeof onResult === 'function') {
				onResult(result);
			}
		}

		function onMessage(event) {
			var data = event && event.data;
			if (
				!data ||
				data.type !== 'relay' ||
				data.relayType !== 'backup-site-result' ||
				data.requestId !== requestId
			) {
				return;
			}
			if (data.status === 'started') {
				// Accepted: the zip is being built, so wait much longer.
				if (timer) clearTimeout(timer);
				timer = setTimeout(function() {
					finish({ status: 'timeout' });
				}, PLAYGROUND_BACKUP_RESULT_TIMEOUT);
				return;
			}
			finish(data);
		}

		window.addEventListener('message', onMessage);
		timer = setTimeout(function() {
			finish({ status: 'unsupported' });
		}, PLAYGROUND_BACKUP_ACK_TIMEOUT);

		try {
			postPlaygroundBackupRequest(requestId);
		} catch (error) {
			finish({ status: 'error', error: error });
			return null;
		}
		return requestId;
	}

	function playgroundBackupErrorMessage(result) {
		if (result && result.status === 'unsupported') {
			return t('backupUnsupported', __( 'This WordPress could not start the backup. Use the Site Tools icon in the bottom-left corner to download it.', 'my-apps' ));
		}
		if (result && result.status === 'timeout') {
			return t('backupStatusUnknown', __( 'Backup status unknown: WordPress did not report whether the download finished.', 'my-apps' ));
		}
		var detail = result && result.error ? String(result.error.message || result.error) : '';
		var message = t('backupFailed', __( 'Backup failed.', 'my-apps' ));
		return detail ? message + ' ' + detail : message;
	}

	function installResolvedBlueprintInPlayground(app, blueprint, originalBlueprintUrl, btn, options) {
		options = options || {};
		var blueprintUrl = getPlaygroundBlueprintUrlForInstall(blueprint, originalBlueprintUrl);

		setInstallButtonState(btn, 'Installing...', true);

		return Promise.resolve(startPlaygroundBlueprintInstall(blueprintUrl, {
			app: app || null,
			blueprint: blueprint || null,
			btn: btn || null,
			landingUrl: getInstallLandingUrl(app, blueprint),
			blueprintUrl: blueprintUrl,
			originalBlueprintUrl: originalBlueprintUrl || '',
			autoOpenAfterInstall: !!options.autoOpenAfterInstall,
			forwardParams: options.forwardParams || [],
			fallbackInfoEl: options.fallbackInfoEl || null,
			onComplete: options.onComplete,
			suppressToast: !!options.suppressToast
		}));
	}

	function installBlueprintInPlayground(app, blueprintUrl, btn, options) {
		options = options || {};
		setInstallButtonState(btn, 'Installing...', true);
		return resolveBlueprintFromUrl(blueprintUrl)
			.then(function(blueprint) {
				return installResolvedBlueprintInPlayground(app, blueprint, blueprintUrl, btn, options);
			})
			.catch(function() {
				return startPlaygroundBlueprintInstall(blueprintUrl, {
					app: app || null,
					blueprint: null,
					btn: btn || null,
					landingUrl: '',
					blueprintUrl: blueprintUrl,
					autoOpenAfterInstall: !!options.autoOpenAfterInstall,
					forwardParams: options.forwardParams || [],
					fallbackInfoEl: options.fallbackInfoEl || null,
					onComplete: options.onComplete,
					suppressToast: !!options.suppressToast
				});
			});
	}

	function completeInstalledBlueprint() {
		return reloadApps();
	}

	function shouldReloadAfterPlaygroundInstall(install) {
		var steps = install && install.blueprint && Array.isArray(install.blueprint.steps) ? install.blueprint.steps : [];
		return steps.some(function(step) {
			var pluginData = step && step.step === 'installPlugin' ? step.pluginData : null;
			var options = step && step.options ? step.options : {};
			var url = pluginData && pluginData.url ? String(pluginData.url) : '';
			var targetFolderName = options && options.targetFolderName ? String(options.targetFolderName) : '';
			return pluginData &&
				pluginData.resource === 'git:directory' &&
				githubReposMatch(githubRepoFromUrl(url), MY_APPS_REPO) &&
				targetFolderName === 'my-apps';
		});
	}

	function handlePlaygroundInstallSuccess(install, result) {
		markGitPluginsUpdated(install.blueprint);
		if (typeof install.onComplete === 'function') {
			install.onComplete({ status: 'success', result: result });
		}

		return completeInstalledBlueprint(install).then(function() {
			var wasUpdate = install.btn && install.btn.dataset.defaultLabel === 'Update';
			var name = (install.app && install.app.title) || (install.blueprint && install.blueprint.meta && install.blueprint.meta.title);
			finishInstallButton(install.btn, wasUpdate ? 'Updated' : 'Installed', install);
			if (!install.suppressToast) {
				showToast(wasUpdate ? updatedToastMessage(name) : installedToastMessage(name));
			}
			bootstrapAiAssistantAfterPlaygroundInstall(install, result);
			if (shouldReloadAfterPlaygroundInstall(install)) {
				window.setTimeout(function() {
					window.location.reload();
				}, 500);
				return;
			}
			if (install.autoOpenAfterInstall) {
				openInstallTarget(install);
			}
		}).catch(function() {});
	}

	var emojis = [
		{ emoji: '📱', keywords: 'phone mobile smartphone device' },
		{ emoji: '💻', keywords: 'laptop computer mac pc device' },
		{ emoji: '🖥️', keywords: 'desktop computer monitor screen' },
		{ emoji: '⌨️', keywords: 'keyboard type' },
		{ emoji: '🖱️', keywords: 'mouse click' },
		{ emoji: '📧', keywords: 'email mail envelope message' },
		{ emoji: '✉️', keywords: 'email mail envelope letter' },
		{ emoji: '📨', keywords: 'email mail incoming' },
		{ emoji: '📝', keywords: 'note write memo edit document' },
		{ emoji: '📄', keywords: 'document page file paper' },
		{ emoji: '📁', keywords: 'folder file directory' },
		{ emoji: '📂', keywords: 'folder open file' },
		{ emoji: '🗂️', keywords: 'folders files index dividers' },
		{ emoji: '📊', keywords: 'chart graph bar analytics stats' },
		{ emoji: '📈', keywords: 'chart graph up trending analytics' },
		{ emoji: '📉', keywords: 'chart graph down analytics' },
		{ emoji: '📋', keywords: 'clipboard list tasks' },
		{ emoji: '📌', keywords: 'pin pushpin location mark' },
		{ emoji: '📎', keywords: 'paperclip attachment clip' },
		{ emoji: '🔗', keywords: 'link chain url' },
		{ emoji: '🌐', keywords: 'globe web world internet' },
		{ emoji: '🔍', keywords: 'search magnifying glass find' },
		{ emoji: '🔎', keywords: 'search magnifying glass find' },
		{ emoji: '⚙️', keywords: 'settings gear cog config' },
		{ emoji: '🔧', keywords: 'settings wrench tool config fix' },
		{ emoji: '🔨', keywords: 'hammer tool build' },
		{ emoji: '🛠️', keywords: 'tools hammer wrench build' },
		{ emoji: '⚡', keywords: 'lightning fast power electric' },
		{ emoji: '🔥', keywords: 'fire hot trending popular' },
		{ emoji: '💡', keywords: 'idea lightbulb tip' },
		{ emoji: '💰', keywords: 'money bag cash finance' },
		{ emoji: '💵', keywords: 'money dollar cash finance' },
		{ emoji: '💳', keywords: 'credit card payment' },
		{ emoji: '🏦', keywords: 'bank finance money building' },
		{ emoji: '🛒', keywords: 'shopping cart store buy' },
		{ emoji: '🛍️', keywords: 'shopping bags store buy' },
		{ emoji: '🏪', keywords: 'store shop convenience' },
		{ emoji: '🏠', keywords: 'home house building' },
		{ emoji: '🏢', keywords: 'office building work' },
		{ emoji: '🏗️', keywords: 'construction building crane' },
		{ emoji: '📍', keywords: 'location pin map place' },
		{ emoji: '🗺️', keywords: 'map world location' },
		{ emoji: '🚀', keywords: 'rocket launch fast startup' },
		{ emoji: '✈️', keywords: 'airplane plane travel flight' },
		{ emoji: '🚗', keywords: 'car auto vehicle drive' },
		{ emoji: '🚌', keywords: 'bus transit transport' },
		{ emoji: '🚲', keywords: 'bike bicycle cycle' },
		{ emoji: '📅', keywords: 'calendar date schedule' },
		{ emoji: '📆', keywords: 'calendar date schedule' },
		{ emoji: '⏰', keywords: 'clock alarm time' },
		{ emoji: '🕐', keywords: 'clock time hour' },
		{ emoji: '⏱️', keywords: 'stopwatch timer time' },
		{ emoji: '☀️', keywords: 'sun weather bright' },
		{ emoji: '🌙', keywords: 'moon night dark' },
		{ emoji: '⭐', keywords: 'star favorite rating' },
		{ emoji: '🌟', keywords: 'star glow shine sparkle' },
		{ emoji: '❤️', keywords: 'heart love favorite red' },
		{ emoji: '💜', keywords: 'heart love purple' },
		{ emoji: '💙', keywords: 'heart love blue' },
		{ emoji: '💚', keywords: 'heart love green' },
		{ emoji: '🧡', keywords: 'heart love orange' },
		{ emoji: '💛', keywords: 'heart love yellow' },
		{ emoji: '👤', keywords: 'user person profile account' },
		{ emoji: '👥', keywords: 'users people group team' },
		{ emoji: '👨‍💻', keywords: 'developer programmer coder tech man' },
		{ emoji: '👩‍💻', keywords: 'developer programmer coder tech woman' },
		{ emoji: '👨‍💼', keywords: 'business man office work' },
		{ emoji: '👩‍💼', keywords: 'business woman office work' },
		{ emoji: '🤖', keywords: 'robot bot ai automation' },
		{ emoji: '👾', keywords: 'game alien monster' },
		{ emoji: '🎮', keywords: 'game controller play gaming' },
		{ emoji: '🎯', keywords: 'target goal dart bullseye' },
		{ emoji: '🎨', keywords: 'art palette paint design' },
		{ emoji: '🖼️', keywords: 'picture frame image photo' },
		{ emoji: '📷', keywords: 'camera photo picture' },
		{ emoji: '📸', keywords: 'camera flash photo' },
		{ emoji: '🎥', keywords: 'camera video movie film' },
		{ emoji: '📹', keywords: 'video camera record' },
		{ emoji: '🎬', keywords: 'movie film clapper action' },
		{ emoji: '📺', keywords: 'tv television screen watch' },
		{ emoji: '🎵', keywords: 'music note audio sound' },
		{ emoji: '🎶', keywords: 'music notes audio sound' },
		{ emoji: '🎧', keywords: 'headphones music audio listen' },
		{ emoji: '🎤', keywords: 'microphone audio voice podcast' },
		{ emoji: '📻', keywords: 'radio audio broadcast' },
		{ emoji: '📚', keywords: 'books library read study' },
		{ emoji: '📖', keywords: 'book read open' },
		{ emoji: '📓', keywords: 'notebook journal diary' },
		{ emoji: '✏️', keywords: 'pencil write edit' },
		{ emoji: '🖊️', keywords: 'pen write' },
		{ emoji: '✅', keywords: 'check done complete yes' },
		{ emoji: '❌', keywords: 'x cross no cancel delete' },
		{ emoji: '⚠️', keywords: 'warning alert caution' },
		{ emoji: '🚫', keywords: 'prohibited forbidden no ban' },
		{ emoji: 'ℹ️', keywords: 'info information' },
		{ emoji: '❓', keywords: 'question help ask' },
		{ emoji: '❗', keywords: 'exclamation alert important' },
		{ emoji: '🔔', keywords: 'bell notification alert' },
		{ emoji: '🔕', keywords: 'bell mute silent notification' },
		{ emoji: '🔒', keywords: 'lock secure private' },
		{ emoji: '🔓', keywords: 'unlock open unsecure' },
		{ emoji: '🔑', keywords: 'key password access' },
		{ emoji: '🗝️', keywords: 'key old vintage' },
		{ emoji: '💬', keywords: 'chat message speech bubble comment' },
		{ emoji: '💭', keywords: 'thought bubble thinking' },
		{ emoji: '🗨️', keywords: 'speech bubble chat' },
		{ emoji: '🗣️', keywords: 'speaking head voice talk' },
		{ emoji: '👍', keywords: 'thumbs up like good yes' },
		{ emoji: '👎', keywords: 'thumbs down dislike bad no' },
		{ emoji: '👏', keywords: 'clap applause praise' },
		{ emoji: '🙌', keywords: 'hands raised celebration' },
		{ emoji: '🤝', keywords: 'handshake deal agreement' },
		{ emoji: '✨', keywords: 'sparkles magic new shine' },
		{ emoji: '🎉', keywords: 'party celebration tada' },
		{ emoji: '🎊', keywords: 'confetti celebration party' },
		{ emoji: '🎁', keywords: 'gift present box' },
		{ emoji: '🏆', keywords: 'trophy winner award prize' },
		{ emoji: '🥇', keywords: 'medal gold first winner' },
		{ emoji: '📢', keywords: 'megaphone announce loud' },
		{ emoji: '📣', keywords: 'megaphone cheering announce' },
		{ emoji: '🔊', keywords: 'speaker volume loud audio' },
		{ emoji: '🔇', keywords: 'speaker mute silent audio' },
		{ emoji: '☁️', keywords: 'cloud weather storage' },
		{ emoji: '⬆️', keywords: 'arrow up upload' },
		{ emoji: '⬇️', keywords: 'arrow down download' },
		{ emoji: '➡️', keywords: 'arrow right next forward' },
		{ emoji: '⬅️', keywords: 'arrow left back previous' },
		{ emoji: '🔄', keywords: 'refresh reload sync arrows' },
		{ emoji: '➕', keywords: 'plus add new' },
		{ emoji: '➖', keywords: 'minus remove subtract' },
		{ emoji: '🏷️', keywords: 'tag label price' },
		{ emoji: '📤', keywords: 'outbox send upload' },
		{ emoji: '📥', keywords: 'inbox receive download' },
		{ emoji: '📦', keywords: 'package box shipping' },
		{ emoji: '🗄️', keywords: 'cabinet files storage' },
		{ emoji: '🗑️', keywords: 'trash delete bin garbage' },
		{ emoji: '☕', keywords: 'coffee drink cafe' },
		{ emoji: '🍵', keywords: 'tea drink cup' },
		{ emoji: '🍺', keywords: 'beer drink alcohol' },
		{ emoji: '🍕', keywords: 'pizza food' },
		{ emoji: '🍔', keywords: 'burger food hamburger' },
		{ emoji: '🌮', keywords: 'taco food mexican' },
		{ emoji: '🍣', keywords: 'sushi food japanese' },
		{ emoji: '🥗', keywords: 'salad food healthy' },
		{ emoji: '🐱', keywords: 'cat pet animal' },
		{ emoji: '🐶', keywords: 'dog pet animal' },
		{ emoji: '🦊', keywords: 'fox animal' },
		{ emoji: '🐻', keywords: 'bear animal' },
		{ emoji: '🦁', keywords: 'lion animal' },
		{ emoji: '🐼', keywords: 'panda animal' },
		{ emoji: '🌈', keywords: 'rainbow colors pride' },
		{ emoji: '🔴', keywords: 'red circle dot' },
		{ emoji: '🟠', keywords: 'orange circle dot' },
		{ emoji: '🟡', keywords: 'yellow circle dot' },
		{ emoji: '🟢', keywords: 'green circle dot' },
		{ emoji: '🔵', keywords: 'blue circle dot' },
		{ emoji: '🟣', keywords: 'purple circle dot' },
		{ emoji: '⚫', keywords: 'black circle dot' },
		{ emoji: '⚪', keywords: 'white circle dot' },
		{ emoji: '🟤', keywords: 'brown circle dot' }
	];

	var dashicons = [
		'admin-site', 'admin-site-alt', 'admin-site-alt2', 'admin-site-alt3',
		'dashboard', 'admin-post', 'admin-media', 'admin-links',
		'admin-page', 'admin-comments', 'admin-appearance', 'admin-plugins',
		'admin-users', 'admin-tools', 'admin-settings', 'admin-network',
		'admin-home', 'admin-generic', 'admin-collapse', 'filter',
		'admin-customizer', 'admin-multisite', 'welcome-write-blog', 'welcome-view-site',
		'welcome-widgets-menus', 'welcome-comments', 'welcome-learn-more', 'format-aside',
		'format-image', 'format-gallery', 'format-video', 'format-audio',
		'format-chat', 'format-status', 'format-quote', 'camera',
		'images-alt', 'images-alt2', 'video-alt', 'video-alt2',
		'video-alt3', 'media-archive', 'media-audio', 'media-code',
		'media-default', 'media-document', 'media-interactive', 'media-spreadsheet',
		'media-text', 'media-video', 'playlist-audio', 'playlist-video',
		'controls-play', 'controls-pause', 'controls-forward', 'controls-back',
		'album', 'calendar', 'calendar-alt', 'clock',
		'email', 'email-alt', 'email-alt2', 'phone',
		'smartphone', 'tablet', 'desktop', 'laptop',
		'store', 'cart', 'products', 'money-alt',
		'bank', 'bitcoin', 'book', 'book-alt',
		'database', 'cloud', 'cloud-upload', 'cloud-download',
		'download', 'upload', 'backup', 'lightbulb',
		'microphone', 'palmtree', 'airplane', 'car',
		'location', 'location-alt', 'chart-pie', 'chart-bar',
		'chart-line', 'chart-area', 'groups', 'businessman',
		'businesswoman', 'businessperson', 'id', 'id-alt',
		'universal-access', 'universal-access-alt', 'nametag', 'star-filled',
		'star-half', 'star-empty', 'flag', 'warning',
		'yes', 'yes-alt', 'no', 'no-alt',
		'plus', 'plus-alt', 'plus-alt2', 'minus',
		'dismiss', 'marker', 'lock', 'unlock',
		'sticky', 'external', 'arrow-up', 'arrow-down',
		'arrow-left', 'arrow-right', 'arrow-up-alt', 'arrow-down-alt',
		'arrow-left-alt', 'arrow-right-alt', 'arrow-up-alt2', 'arrow-down-alt2',
		'arrow-left-alt2', 'arrow-right-alt2', 'sort', 'leftright',
		'randomize', 'list-view', 'excerpt-view', 'grid-view',
		'move', 'share', 'share-alt', 'share-alt2',
		'rss', 'twitter', 'facebook', 'facebook-alt',
		'instagram', 'linkedin', 'pinterest', 'podio',
		'googleplus', 'networking', 'amazon', 'reddit',
		'spotify', 'twitch', 'whatsapp', 'xing',
		'youtube', 'wordpress', 'wordpress-alt', 'hammer',
		'art', 'migrate', 'performance', 'paperclip',
		'edit', 'editor-help', 'editor-bold', 'editor-italic',
		'editor-ul', 'editor-ol', 'editor-quote', 'editor-alignleft',
		'editor-aligncenter', 'editor-alignright', 'editor-insertmore', 'editor-spellcheck',
		'editor-distractionfree', 'editor-kitchensink', 'editor-underline', 'editor-justify',
		'editor-textcolor', 'editor-paste-word', 'editor-paste-text', 'editor-removeformatting',
		'editor-video', 'editor-customchar', 'editor-outdent', 'editor-indent',
		'editor-ltr', 'editor-break', 'editor-code', 'editor-paragraph',
		'editor-table', 'align-left', 'align-right', 'align-center',
		'align-none', 'buddicons-activity', 'buddicons-bbpress-logo', 'buddicons-buddypress-logo',
		'buddicons-community', 'buddicons-forums', 'buddicons-friends', 'buddicons-groups',
		'buddicons-pm', 'buddicons-replies', 'buddicons-topics', 'buddicons-tracking',
		'heart', 'games', 'pets', 'tickets-alt',
		'food', 'coffee', 'beer', 'building',
		'menu', 'menu-alt', 'menu-alt2', 'menu-alt3',
		'search', 'text', 'screenoptions', 'info', 'info-outline',
		'trash', 'undo', 'redo', 'visibility', 'hidden',
		'update', 'update-alt', 'post-status', 'pressthis',
		'translation', 'tag', 'category', 'archive',
		'tagcloud', 'text-page', 'analytics', 'shield',
		'shield-alt', 'vault', 'privacy', 'superhero', 'superhero-alt',
		'rest-api', 'code-standards', 'buddicons-tracking', 'fullscreen-alt', 'fullscreen-exit-alt',
		'tide', 'smiley', 'thumbs-up', 'thumbs-down', 'layout',
		'html', 'database-add', 'database-remove', 'database-import', 'database-export', 'database-view',
		'open-folder', 'portfolio', 'hourglass', 'color-picker', 'embed-audio',
		'embed-generic', 'embed-photo', 'embed-post', 'embed-video', 'exit',
		'heading', 'insert', 'insert-after', 'insert-before', 'remove',
		'saved', 'shortcode', 'table-col-after', 'table-col-before', 'table-col-delete',
		'table-row-after', 'table-row-before', 'table-row-delete', 'text-page'
	];

	function init() {
		bindAppStoreDocumentPaste();
		bindLauncherHomeReloadFeedback();
		if (appStoreUpdateAllBtn) {
			appStoreUpdateAllBtn.addEventListener('click', updateAllApps);
		}
		updateBlueprintsSourceBadge();
		scheduleAutoUpdate();
		// The full-window store (?app-store=1 or /my-apps/<slug>) has no
		// launcher behind it, so none of the launcher-only bindings apply.
		if (isAppStoreEmbeddedView()) {
			checkDeepLink();
			return;
		}
		initSortable();
		initEmojiPicker();
		initDashiconPicker();
		initIconEditPickers();
		bindEvents();
		bindAdminMenuSearch();
		checkDeepLink();
		initGreeting();
		initWallpaperHint();
	}

	function bindLauncherHomeReloadFeedback() {
		var node = document.getElementById('wp-admin-bar-my-apps');
		var link = node ? node.querySelector('a.ab-item') : null;
		if (!link || !isLauncherHomeUrl(window.location.href, link.href)) {
			return;
		}

		link.addEventListener('click', function(e) {
			if (
				e.defaultPrevented ||
				e.button !== 0 ||
				e.metaKey ||
				e.ctrlKey ||
				e.shiftKey ||
				e.altKey
			) {
				return;
			}

			e.preventDefault();
			restartLauncherHomePressAnimation(node);
			reloadApps();
		});
	}

	function isLauncherHomeUrl(currentHref, targetHref) {
		var currentUrl;
		var targetUrl;
		try {
			currentUrl = new URL(currentHref);
			targetUrl = new URL(targetHref);
		} catch (e) {
			return false;
		}

		if (currentUrl.origin !== targetUrl.origin || normalizePath(currentUrl.pathname) !== normalizePath(targetUrl.pathname)) {
			return false;
		}

		return !Object.keys(AUTO_INSTALL_CONTROL_PARAMS).some(function(param) {
			return currentUrl.searchParams.has(param);
		});
	}

	function normalizePath(path) {
		return String(path || '').replace(/\/+$/, '') || '/';
	}

	function restartLauncherHomePressAnimation(node) {
		body.classList.remove('my-apps-home-press');
		if (node) {
			node.classList.remove('my-apps-home-press');
		}

		void body.offsetWidth;

		body.classList.add('my-apps-home-press');
		if (node) {
			node.classList.add('my-apps-home-press');
		}
	}

	var HIDE_GREETING_KEY = 'my_apps_hide_greeting';

	function isGreetingHidden() {
		var stored = localStorage.getItem(HIDE_GREETING_KEY);
		if (stored === '1') return true;
		if (stored === '0') return false;
		return false;
	}

	function toggleGreeting() {
		var newHidden = !isGreetingHidden();
		localStorage.setItem(HIDE_GREETING_KEY, newHidden ? '1' : '0');
		initGreeting();
		updateGreetingToggleLabel();
	}

	function updateGreetingToggleLabel() {
		updateSwitchControl(document.getElementById('setting-greeting-toggle'), !isGreetingHidden());
	}

	function updateRootRedirectToggleLabel() {
		updateSwitchControl(document.getElementById('setting-root-redirect-toggle'), rootRedirectEnabled);
	}

	function updateAutoUpdateToggleLabel() {
		updateSwitchControl(document.getElementById('setting-auto-update-toggle'), autoUpdateEnabled);
	}

	function updateWpAdminLinksToggleLabel() {
		updateSwitchControl(document.getElementById('setting-wp-admin-links-toggle'), !wpAdminLinksHidden);
	}

	function updateSwitchControl(button, checked) {
		if (!button) return;
		button.classList.toggle('active', checked);
		button.setAttribute('aria-checked', checked ? 'true' : 'false');
		var label = button.querySelector('.settings-switch-label');
		if (label) {
			label.textContent = checked ? 'On' : 'Off';
		}
	}

	function areAppStorePluginsHidden() {
		return !!wpAdminLinksHidden;
	}

	function areAppStoreManualLinksHidden() {
		return !!wpAdminLinksHidden;
	}

	function updateSettingsControls() {
		document.querySelectorAll('[data-display-toggle]').forEach(function(button) {
			var enabled = displaySettings[button.dataset.displayToggle] === '1';
			button.classList.toggle('active', enabled);
			button.setAttribute('aria-checked', String(enabled));
			button.querySelector('.settings-switch-label').textContent = enabled ? __( 'On', 'my-apps' ) : __( 'Off', 'my-apps' );
		});
		updateGreetingToggleLabel();
		updateRootRedirectToggleLabel();
		updateAutoUpdateToggleLabel();
		updateWpAdminLinksToggleLabel();
	}

	function openSettingsModal() {
		if (!settingsModal) return;
		if (settingsDropdown) {
			settingsDropdown.classList.remove('active');
		}
		if (isEditMode) {
			exitEditMode();
		}
		updateSettingsControls();
		if (typeof settingsModal.showModal === 'function') {
			if (!settingsModal.open) {
				settingsModal.showModal();
			}
		}
		settingsModal.classList.add('active');
	}

	function closeSettingsModal() {
		if (!settingsModal) return;
		if (typeof settingsModal.close === 'function' && settingsModal.open) {
			settingsModal.close();
		}
		settingsModal.classList.remove('active');
	}

	function openFeedbackModal() {
		if (!feedbackModal) return;
		restoreFeedbackContact();
		updateFeedbackPreview();
		feedbackModal.classList.add('active');
		var message = document.getElementById('feedback-message');
		if (message) {
			message.focus();
		}
	}

	function closeFeedbackModal() {
		if (!feedbackModal) return;
		feedbackModal.classList.remove('active');
	}

	function feedbackPromptForType(type) {
		var prompts = {
			Problem: {
				label: 'What happened?',
				placeholder: 'Describe the problem you ran into.'
			},
			Idea: {
				label: 'What should improve?',
				placeholder: 'Describe the idea or workflow you wish existed.'
			},
			Confusing: {
				label: 'What was confusing?',
				placeholder: 'Describe where you got stuck or what was unclear.'
			},
			Other: {
				label: 'What would you like to share?',
				placeholder: 'Share any other feedback.'
			}
		};

		return prompts[type] || prompts.Other;
	}

	function updateFeedbackPrompt() {
		var type = document.getElementById('feedback-type');
		var label = document.getElementById('feedback-message-label');
		var message = document.getElementById('feedback-message');
		var prompt = feedbackPromptForType(type ? type.value : 'Other');

		if (label) {
			label.textContent = prompt.label;
		}
		if (message) {
			message.placeholder = prompt.placeholder;
		}
	}

	function storedFeedbackContact() {
		try {
			return localStorage.getItem(FEEDBACK_CONTACT_STORAGE_KEY) || '';
		} catch (e) {
			return '';
		}
	}

	function saveFeedbackContact() {
		var contact = document.getElementById('feedback-contact');
		if (!contact) return;

		try {
			var value = contact.value.trim();
			if (value) {
				localStorage.setItem(FEEDBACK_CONTACT_STORAGE_KEY, value);
			} else {
				localStorage.removeItem(FEEDBACK_CONTACT_STORAGE_KEY);
			}
		} catch (e) {
			// Storage may be disabled; feedback can still be sent.
		}
	}

	function restoreFeedbackContact() {
		var contact = document.getElementById('feedback-contact');
		if (!contact || contact.value) return;
		contact.value = storedFeedbackContact();
	}

	function launcherContextReport() {
		var installedPlugins = myAppsConfig.installedPlugins || {};
		var installedPluginLines = Object.keys(installedPlugins).sort().filter(function(slug) {
			return !!(installedPlugins[slug] && installedPlugins[slug].active);
		}).map(function(slug) {
			var plugin = installedPlugins[slug] || {};
			var label = plugin.name || slug;
			var details = [];

			if (plugin.version) {
				details.push(plugin.version);
			}
			if (plugin.updateAvailable) {
				details.push('update available' + (plugin.newVersion ? ' ' + plugin.newVersion : ''));
			}

			return '- ' + label + ' (' + details.join(', ') + ')';
		});
		var lines = [
			'Layout: ' + (container.dataset.layout || localStorage.getItem('layout') || 'default'),
			'WordPress version: ' + (myAppsConfig.wpVersion || 'unknown'),
			'WordPress language: ' + (myAppsConfig.wpLanguage || document.documentElement.lang || 'unknown'),
			'User language: ' + (myAppsConfig.userLanguage || 'unknown'),
			'User agent: ' + navigator.userAgent
		];

		if (window.location.hostname === 'my.wordpress.net') {
			lines.unshift('URL: ' + window.location.href);
		}

		if (installedPluginLines.length) {
			lines.push('', 'Active plugins:', installedPluginLines.join('\n'));
		}

		return lines.join('\n');
	}

	function buildFeedbackReport() {
		var type = document.getElementById('feedback-type');
		var message = document.getElementById('feedback-message');
		var contact = document.getElementById('feedback-contact');
		var includeContext = document.getElementById('feedback-include-context');
		var report = [
			'Feedback type: ' + (type ? type.value : 'Other'),
			'Contact: ' + (contact ? contact.value.trim() : ''),
			'',
			(message ? message.value.trim() : '')
		];

		if (includeContext && includeContext.checked) {
			report.push('', 'Context:', launcherContextReport());
		}

		return report.join('\n');
	}

	function updateFeedbackPreview() {
		var preview = document.getElementById('feedback-preview-output');
		if (!preview) return;
		preview.textContent = buildFeedbackReport();
	}

	function buildFeedbackPayload() {
		var type = document.getElementById('feedback-type');
		var message = document.getElementById('feedback-message');
		var contact = document.getElementById('feedback-contact');
		var includeContext = document.getElementById('feedback-include-context');
		var payload = {
			type: type ? type.value : 'Other',
			message: message ? message.value.trim() : '',
			contact: contact ? contact.value.trim() : '',
			context: includeContext && includeContext.checked ? launcherContextReport() : '',
			user_agent: navigator.userAgent
		};

		if (window.location.hostname === 'my.wordpress.net') {
			payload.source_url = window.location.href;
			payload.site_url = window.location.origin;
		}

		return payload;
	}

	function submitFeedbackReport(payload) {
		if (!myAppsConfig.feedbackEndpoint) {
			return Promise.reject(new Error('Feedback endpoint is not configured'));
		}

		return fetch(myAppsConfig.feedbackEndpoint, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(payload)
		}).then(function(res) {
			if (!res.ok) {
				throw new Error('Feedback request failed');
			}
			return res.json();
		});
	}

	function resetFeedbackForm() {
		if (!feedbackForm) return;
		var contact = storedFeedbackContact();
		feedbackForm.reset();
		var contactInput = document.getElementById('feedback-contact');
		if (contactInput) {
			contactInput.value = contact;
		}
		updateFeedbackPrompt();
		updateFeedbackPreview();
	}

	function handleFeedbackSubmit(e) {
		e.preventDefault();
		var message = document.getElementById('feedback-message');
		if (!message || !message.value.trim()) {
			showToast('Please describe what happened', { type: 'error' });
			if (message) message.focus();
			return;
		}

		saveFeedbackContact();
		submitFeedbackReport(buildFeedbackPayload()).then(function() {
			showToast('Feedback sent');
			resetFeedbackForm();
			closeFeedbackModal();
		}).catch(function() {
			copyTextToClipboard(buildFeedbackReport()).then(function() {
				showToast('Could not send feedback, so the report was copied');
				resetFeedbackForm();
				closeFeedbackModal();
			}).catch(function() {
				showToast('Could not send or copy feedback report', { type: 'error' });
			});
		});
	}

	function toggleRootRedirect() {
		var previous = rootRedirectEnabled;
		var next = !rootRedirectEnabled;
		rootRedirectEnabled = next;
		updateRootRedirectToggleLabel();

		var formData = new FormData();
		formData.append('action', 'my_apps_save_root_redirect');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('enabled', next ? '1' : '0');

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData,
		})
		.then(function(r) { return r.json(); })
		.then(function(resp) {
			if (!resp.success) {
				throw new Error('Save failed');
			}

			rootRedirectEnabled = !!(resp.data && resp.data.redirect_root);
			myAppsConfig.redirectRoot = rootRedirectEnabled;
			updateRootRedirectToggleLabel();
			showToast(rootRedirectEnabled ? 'Root redirect enabled' : 'Root redirect disabled');
		})
		.catch(function() {
			rootRedirectEnabled = previous;
			updateRootRedirectToggleLabel();
			showToast('Could not save root redirect setting');
		});
	}

	function toggleAutoUpdate() {
		var previous = autoUpdateEnabled;
		var next = !autoUpdateEnabled;
		autoUpdateEnabled = next;
		updateAutoUpdateToggleLabel();

		var formData = new FormData();
		formData.append('action', 'my_apps_save_auto_update');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('enabled', next ? '1' : '0');

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData,
		})
		.then(function(r) { return r.json(); })
		.then(function(resp) {
			if (!resp.success) {
				throw new Error('Save failed');
			}

			autoUpdateEnabled = !!(resp.data && resp.data.auto_update);
			myAppsConfig.autoUpdate = autoUpdateEnabled;
			updateAutoUpdateToggleLabel();
			showToast(autoUpdateEnabled ? __( 'Automatic updates enabled', 'my-apps' ) : __( 'Automatic updates disabled', 'my-apps' ));
			if (autoUpdateEnabled) {
				autoUpdateApps();
			}
		})
		.catch(function() {
			autoUpdateEnabled = previous;
			updateAutoUpdateToggleLabel();
			showToast(__( 'Could not save the automatic updates setting', 'my-apps' ), { type: 'error' });
		});
	}

	function applyWpAdminLinksPreference() {
		if (!wpAdminLinksHidden) return;
		[
			'wp-admin-bar-site-name',
			'wp-admin-bar-comments',
			'wp-admin-bar-new-content'
		].forEach(function(id) {
			var node = document.getElementById(id);
			if (node && node.parentNode) {
				node.parentNode.removeChild(node);
			}
		});
	}

	function toggleWpAdminLinks() {
		var previous = wpAdminLinksHidden;
		var next = !wpAdminLinksHidden;
		wpAdminLinksHidden = next;
		updateWpAdminLinksToggleLabel();

		var formData = new FormData();
		formData.append('action', 'my_apps_save_wp_admin_links');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('enabled', next ? '1' : '0');

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData,
		})
		.then(function(r) { return r.json(); })
		.then(function(resp) {
			if (!resp.success) {
				throw new Error('Save failed');
			}

			wpAdminLinksHidden = !!(resp.data && resp.data.hide_wp_admin_links);
			myAppsConfig.hideWpAdminLinks = wpAdminLinksHidden;
			updateWpAdminLinksToggleLabel();

			if (wpAdminLinksHidden) {
				coreWordPressRecipesExpanded = false;
				applyWpAdminLinksPreference();
				if (activeCategory === '__plugins__' || activeView === 'admin-link' || activeView === 'web-link') {
					navigateToAppStoreCategory(DEFAULT_APP_STORE_CATEGORY);
				}
				if (appStoreData) {
					buildAppStoreNav(appStoreData);
					filterAppStore();
				}
				showToast('WordPress complexity hidden');
			} else {
				showToast('WordPress complexity restored');
				setTimeout(function() { window.location.reload(); }, 500);
			}
		})
		.catch(function() {
			wpAdminLinksHidden = previous;
			updateWpAdminLinksToggleLabel();
			showToast('Could not save WordPress complexity setting');
		});
	}

	function initGreeting() {
		var greeting = document.getElementById('greeting');
		if ( ! greeting ) {
			return;
		}
		if ( isGreetingHidden() ) {
			greeting.innerHTML = '';
			return;
		}
		var displayName = myAppsConfig.displayName || 'admin';
		renderGreeting(greeting, displayName);
	}

	function renderGreeting(greeting, displayName) {
		var isDefault = displayName.toLowerCase() === 'admin';
		if ( isDefault ) {
			greeting.innerHTML = '<span class="greeting-line">Hi, <span class="greeting-name">' + escapeHtml(displayName) + '</span>!</span>' +
				'<span class="greeting-nudge">You\'re not really called admin, are you? Click to change your name!</span>';
		} else {
			greeting.innerHTML = '<span class="greeting-line">Hi, <span class="greeting-name">' + escapeHtml(displayName) + '</span>!</span>';
		}
		function openEdit() {
			startNameEdit(greeting, displayName);
		}
		greeting.querySelectorAll('.greeting-line, .greeting-nudge').forEach(function(el) {
			el.addEventListener('click', openEdit);
		});
	}

	function startNameEdit(greeting, currentName) {
		var isDefault = currentName.toLowerCase() === 'admin';
		greeting.innerHTML = '<span class="greeting-edit">Hi, <input type="text" id="greeting-name-input" value="' +
			escapeAttr(isDefault ? '' : currentName) + '" placeholder="Your name"' +
			' maxlength="50" autofocus>!</span>';
		var input = document.getElementById('greeting-name-input');
		input.focus();
		input.addEventListener('keydown', function(e) {
			if ( e.key === 'Enter' ) {
				saveDisplayName(greeting, input.value.trim());
			} else if ( e.key === 'Escape' ) {
				renderGreeting(greeting, currentName);
			}
		});
		input.addEventListener('blur', function() {
			var val = input.value.trim();
			if ( val && val !== currentName ) {
				saveDisplayName(greeting, val);
			} else {
				renderGreeting(greeting, currentName);
			}
		});
	}

	function saveDisplayName(greeting, newName) {
		if ( ! newName ) {
			return;
		}
		var formData = new FormData();
		formData.append('action', 'my_apps_save_display_name');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('display_name', newName);
		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData,
		})
		.then(function(r) { return r.json(); })
		.then(function(resp) {
			if ( resp.success ) {
				renderGreeting(greeting, resp.data.display_name);
				if ( resp.data.blogname ) {
					updateAdminBarSiteName(resp.data.blogname);
				}
			} else {
				renderGreeting(greeting, newName);
			}
		})
		.catch(function() {
			renderGreeting(greeting, newName);
		});
	}

	function updateAdminBarSiteName(title) {
		var siteNode = document.getElementById('wp-admin-bar-site-name');
		if ( ! siteNode ) {
			return;
		}
		var link = siteNode.querySelector(':scope > a.ab-item');
		if ( link ) {
			link.textContent = title;
		}
		siteNode.querySelectorAll('[aria-label]').forEach(function(el) {
			el.setAttribute('aria-label', title);
		});
	}

	function escapeHtml(str) {
		var div = document.createElement('div');
		div.appendChild(document.createTextNode(str));
		return div.innerHTML;
	}

	function escapeAttr(str) {
		return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	}

	function bindAdminMenuSearch() {
		if (adminMenuSearch) {
			adminMenuSearch.addEventListener('input', function() {
				filterAdminMenu(adminMenuSearch.value);
			});
		}
	}

	function loadAdminMenu() {
		var formData = new FormData();
		formData.append('action', 'my_apps_get_admin_menu');
		formData.append('nonce', myAppsConfig.nonce);

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				adminMenuData = data.data;
				renderAdminMenuTree(adminMenuData);
			} else {
				while (adminMenuTree.firstChild) {
					adminMenuTree.removeChild(adminMenuTree.firstChild);
				}
				var errorEl = document.createElement('div');
				errorEl.className = 'admin-menu-empty';
				errorEl.textContent = 'Failed to load menu';
				adminMenuTree.appendChild(errorEl);
			}
		})
		.catch(function() {
			while (adminMenuTree.firstChild) {
				adminMenuTree.removeChild(adminMenuTree.firstChild);
			}
			var errorEl = document.createElement('div');
			errorEl.className = 'admin-menu-empty';
			errorEl.textContent = 'Failed to load menu';
			adminMenuTree.appendChild(errorEl);
		});
	}

	function createDashicon(iconClass) {
		var span = document.createElement('span');
		span.className = 'dashicons ' + iconClass;
		return span;
	}

	function createIconElement(dashicon) {
		var iconEl = document.createElement('span');
		iconEl.className = 'admin-menu-icon';

		if (dashicon && dashicon.indexOf('dashicons-') === 0) {
			iconEl.appendChild(createDashicon(dashicon));
		} else if (dashicon && (dashicon.indexOf('http') === 0 || dashicon.indexOf('data:') === 0)) {
			var img = document.createElement('img');
			img.src = dashicon;
			img.alt = '';
			iconEl.appendChild(img);
		} else {
			iconEl.appendChild(createDashicon('dashicons-admin-generic'));
		}
		return iconEl;
	}

	function createToggleSvg() {
		var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('d', 'M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6z');
		svg.appendChild(path);
		return svg;
	}

	function renderAdminMenuTree(menuData, filter) {
		filter = (filter || '').toLowerCase();

		while (adminMenuTree.firstChild) {
			adminMenuTree.removeChild(adminMenuTree.firstChild);
		}

		var hasResults = false;

		menuData.forEach(function(parent) {
			var matchesFilter = !filter || parent.name.toLowerCase().indexOf(filter) !== -1;
			var matchingChildren = [];

			if (parent.children && parent.children.length > 0) {
				matchingChildren = parent.children.filter(function(child) {
					return !filter || child.name.toLowerCase().indexOf(filter) !== -1;
				});
			}

			if (!matchesFilter && matchingChildren.length === 0) {
				return;
			}

			hasResults = true;

			var parentEl = document.createElement('div');
			parentEl.className = 'admin-menu-parent';
			if (!parent.children || parent.children.length === 0) {
				parentEl.classList.add('no-children');
			}
			if (filter && matchingChildren.length > 0) {
				parentEl.classList.add('expanded');
			}

			var headerEl = document.createElement('button');
			headerEl.type = 'button';
			headerEl.className = 'admin-menu-parent-header';

			var toggleEl = document.createElement('span');
			toggleEl.className = 'admin-menu-toggle';
			toggleEl.appendChild(createToggleSvg());
			headerEl.appendChild(toggleEl);

			headerEl.appendChild(createIconElement(parent.dashicon));

			var nameEl = document.createElement('span');
			nameEl.className = 'admin-menu-name';
			nameEl.textContent = parent.name;
			headerEl.appendChild(nameEl);

			var addBtn = document.createElement('button');
			addBtn.type = 'button';
			addBtn.className = 'admin-menu-add';
			addBtn.textContent = '+';
			addBtn.title = 'Add ' + parent.name;
			addBtn.addEventListener('click', function(e) {
				e.stopPropagation();
				addAdminMenuItem(parent, addBtn);
			});
			headerEl.appendChild(addBtn);

			headerEl.addEventListener('click', function(e) {
				if (e.target.closest('.admin-menu-add')) return;
				if (parent.children && parent.children.length > 0) {
					parentEl.classList.toggle('expanded');
				}
			});

			parentEl.appendChild(headerEl);

			if (parent.children && parent.children.length > 0) {
				var childrenEl = document.createElement('div');
				childrenEl.className = 'admin-menu-children';

				var childrenToShow = filter ? matchingChildren : parent.children;
				childrenToShow.forEach(function(child) {
					var itemEl = document.createElement('button');
					itemEl.type = 'button';
					itemEl.className = 'admin-menu-item';

					itemEl.appendChild(createIconElement(child.dashicon));

					var childNameEl = document.createElement('span');
					childNameEl.className = 'admin-menu-name';
					childNameEl.textContent = child.name;
					itemEl.appendChild(childNameEl);

					var childAddBtn = document.createElement('button');
					childAddBtn.type = 'button';
					childAddBtn.className = 'admin-menu-add';
					childAddBtn.textContent = '+';
					childAddBtn.title = 'Add ' + child.name;
					childAddBtn.addEventListener('click', function(e) {
						e.stopPropagation();
						addAdminMenuItem(child, childAddBtn);
					});
					itemEl.appendChild(childAddBtn);

					itemEl.addEventListener('click', function(e) {
						if (e.target.closest('.admin-menu-add')) return;
						addAdminMenuItem(child, childAddBtn);
					});

					childrenEl.appendChild(itemEl);
				});

				parentEl.appendChild(childrenEl);
			}

			adminMenuTree.appendChild(parentEl);
		});

		if (!hasResults) {
			var emptyEl = document.createElement('div');
			emptyEl.className = 'admin-menu-empty';
			emptyEl.textContent = 'No menu items found';
			adminMenuTree.appendChild(emptyEl);
		}
	}

	function filterAdminMenu(filter) {
		if (adminMenuData) {
			renderAdminMenuTree(adminMenuData, filter);
		}
	}

	function addAdminMenuItem(item, btn) {
		var dashicon = item.dashicon;
		if (dashicon && dashicon.indexOf('dashicons-') !== 0 && dashicon.indexOf('http') !== 0 && dashicon.indexOf('data:') !== 0) {
			dashicon = 'dashicons-admin-generic';
		}

		var iconData = {};
		if (dashicon && dashicon.indexOf('dashicons-') === 0) {
			iconData.dashicon = dashicon;
		} else if (dashicon && (dashicon.indexOf('http') === 0 || dashicon.indexOf('data:') === 0)) {
			iconData.icon_url = dashicon;
		} else {
			iconData.dashicon = 'dashicons-admin-generic';
		}

		var formData = new FormData();
		formData.append('action', 'my_apps_add');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('name', item.name);
		formData.append('url', item.url);
		Object.keys(iconData).forEach(function(key) {
			formData.append(key, iconData[key]);
		});

		btn.classList.add('added');
		btn.textContent = '✓';

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				if (data.data && data.data.slug && Array.isArray(myAppsConfig.deletableSlugs) && myAppsConfig.deletableSlugs.indexOf(data.data.slug) === -1) {
					myAppsConfig.deletableSlugs.push(data.data.slug);
				}
				if (container) {
					var newApp = createAppElement(data.data);
					var addBtn = document.querySelector('.add-app-btn');
					container.insertBefore(newApp, addBtn);
					updateLauncherView();
				} else if (data.data && data.data.url) {
					rememberAppUrl(data.data.url);
				}

				setTimeout(function() {
					btn.classList.remove('added');
					btn.textContent = '+';
				}, 1500);
			} else {
				btn.classList.remove('added');
				btn.textContent = '+';
				alert(data.data || 'Error adding app');
			}
		})
		.catch(function() {
			btn.classList.remove('added');
			btn.textContent = '+';
			alert('Network error');
		});
	}

	function initEmojiPicker() {
		var picker = document.getElementById('emoji-picker');
		var searchInput = document.getElementById('emoji-search');

		function renderEmojis(filter) {
			while (picker.firstChild) {
				picker.removeChild(picker.firstChild);
			}

			var filterLower = (filter || '').toLowerCase();
			var currentValue = document.getElementById('app-emoji').value;

			emojis.forEach(function(item) {
				if (filterLower && item.keywords.toLowerCase().indexOf(filterLower) === -1 && item.emoji.indexOf(filterLower) === -1) {
					return;
				}

				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'emoji-option';
				btn.textContent = item.emoji;
				btn.title = item.keywords.split(' ').slice(0, 3).join(', ');

				if (currentValue === item.emoji) {
					btn.classList.add('selected');
				}

				btn.addEventListener('click', function() {
					picker.querySelectorAll('.emoji-option').forEach(function(b) {
						b.classList.remove('selected');
					});
					btn.classList.add('selected');
					document.getElementById('app-emoji').value = item.emoji;
					updateIconPreview();
				});

				picker.appendChild(btn);
			});
		}

		renderEmojis('');

		searchInput.addEventListener('input', function() {
			renderEmojis(searchInput.value);
		});
	}

	function initSortable() {
		if (!container) return;

		sortable = new Sortable(container, {
			animation: 150,
			ghostClass: 'sortable-ghost',
			chosenClass: 'sortable-chosen',
			dragClass: 'sortable-drag',
			filter: '.add-app-btn',
			disabled: true,
			onEnd: function() {
				updateLauncherView();
				if (isEditMode) {
					saveOrder();
				}
			}
		});
	}

	function widgetPlacementKey() {
		if (container.classList.contains('layout-grid')) return 'widget_placement';
		if (container.classList.contains('layout-search')) return 'widget_search_placement';
		return 'widget_flow_placement';
	}

	function positionWidgets() {
		if (!container || !widgetArea || pageViewport) return;
		var placement = widgetArea.querySelector('#widget-placement');
		if (!placement) return;
		var content = container.parentElement;
		var centre = container.offsetWidth + 32;
		var sideWidth = (content.clientWidth - centre) / 2;
		var fits = container.classList.contains('layout-grid') && sideWidth >= 260;
		// Until the columns reach their CSS maximum they already touch the edges.
		var hasEdges = fits && sideWidth > 340;
		var optionCount = hasEdges ? 4 : fits ? 3 : 2;
		if (placement.length !== optionCount) {
			placement.length = 2;
			if (fits) placement.add(new Option(placement.dataset.icons, 'icons'));
			if (hasEdges) placement.add(new Option(placement.dataset.edges, 'edges'));
		}

		// A temporary fallback on resize must not overwrite the saved placement.
		var mobile = window.matchMedia('(max-width: 600px)').matches;
		var saved = displaySettings[widgetPlacementKey()];
		if (mobile && displaySettings.mobile_widgets_first !== undefined) {
			saved = displaySettings.mobile_widgets_first === '1' ? 'above' : 'below';
		}
		var value = 'below';
		if (saved === 'above') value = 'above';
		else if (fits && saved !== 'below') value = hasEdges && saved === 'edges' ? 'edges' : 'icons';
		if (placement.value !== value) placement.value = value;
		var sides = value === 'icons' || value === 'edges';
		content.classList.toggle('has-widget-sides', sides);
		content.classList.toggle('has-widgets-above', value === 'above');
		widgetArea.classList.toggle('widgets-at-edges', value === 'edges');
		if (sides) content.style.setProperty('--widget-centre', centre + 'px');
	}

	// Keep DOM order for sorting and mobile, but remember each card’s side.
	// Each side packs independently using tracks sized for the card and gap.
	var widgetSizes = window.ResizeObserver && new ResizeObserver(function(entries) {
		requestAnimationFrame(function() {
			entries.forEach(function(entry) {
				var height = entry.contentRect.height;
				if (height) entry.target.style.setProperty('--widget-rows', Math.ceil((height + 16) / 4));
			});
		});
	});

	function applyWidgetDisplay() {
		positionWidgets();
		var fade = widgetArea.querySelector('#widget-fade');
		if (!fade) return;
		fade.checked = displaySettings.widget_fade === '1';
		widgetArea.classList.toggle('widgets-fade', fade.checked);
	}

	function visibleWidgets(grid) {
		return Array.from(grid.children).filter(function(slot) {
			return !slot.hidden && slot.querySelector('article');
		});
	}

	function widgetColumns(grid) {
		var key = 'my_apps_widget_columns_' + location.pathname;
		var columns;
		try { columns = JSON.parse(localStorage.getItem(key)); } catch (error) {}
		if (!columns || typeof columns !== 'object' || Array.isArray(columns)) columns = {};
		var counts = [0, 0];
		var cards = visibleWidgets(grid);
		cards.forEach(function(card) {
			var column = columns[card.dataset.widgetId];
			if (column === 1 || column === 2) counts[column - 1]++;
		});
		cards.forEach(function(card) {
			var id = card.dataset.widgetId;
			if (columns[id] !== 1 && columns[id] !== 2) {
				columns[id] = counts[0] <= counts[1] ? 1 : 2;
				counts[columns[id] - 1]++;
			}
			card.dataset.widgetColumn = columns[id];
		});
		return { key: key, columns: columns };
	}

	function rememberWidgetColumns(grid) {
		var changed = visibleWidgets(grid).map(function(card) { return card.dataset.widgetColumn; });
		var saved = widgetColumns(grid);
		visibleWidgets(grid).forEach(function(card, index) {
			if (changed[index]) card.dataset.widgetColumn = changed[index];
			saved.columns[card.dataset.widgetId] = Number(card.dataset.widgetColumn);
		});
		localStorage.setItem(saved.key, JSON.stringify(saved.columns));
	}

	function updateWidgetControls() {
		var grid = widgetArea && widgetArea.querySelector('.widget-grid');
		if (!grid) return;
		updateWidgetCounts(grid);
		rememberWidgetColumns(grid);
		var cards = visibleWidgets(grid);
		grid.classList.toggle('can-reorder', cards.length > 1);
		cards.forEach(function(card, index) {
			var color = card.querySelector('.widget-color');
			var iconColor = card.dataset.background.match(/#[0-9a-f]{6}/i);
			color.value = card.dataset.color || (iconColor ? iconColor[0] : '#808080');
			card.querySelector('.widget-color-reset').disabled = !card.dataset.color;
			card.querySelector('[data-move="-1"]').disabled = index === 0;
			card.querySelector('[data-move="1"]').disabled = index === cards.length - 1;
		});
	}

	function saveWidgetOrder(grid, previous, button) {
		var picker = widgetArea.querySelector('.widget-picker');
		var form = new FormData();
		form.append('action', 'my_apps_order_widgets');
		form.append('nonce', myAppsConfig.nonce);
		visibleWidgets(grid).forEach(function(slot) {
			form.append('order[]', slot.dataset.widgetId);
		});
		picker.disabled = true;
		grid.inert = true;
		fetch(myAppsConfig.ajaxUrl, { method: 'POST', body: form })
			.then(function(response) { return response.json(); })
			.then(function(result) {
				if (!result.success) throw new Error();
				rememberWidgetColumns(grid);
			})
			.catch(function() {
				widgetColumns(grid);
				previous.forEach(function(slot) { grid.appendChild(slot); });
				showToast(grid.dataset.error, { type: 'error' });
			})
			.finally(function() {
				picker.disabled = false;
				grid.inert = false;
				updateWidgetControls();
				if (button && isEditMode && document.activeElement === document.body) {
					var target = button.disabled ? button.parentNode.querySelector('[data-move]:enabled') : button;
					if (target) target.focus({ preventScroll: true });
				}
			});
	}

	function saveWidgetColor(slot, color) {
		var form = new FormData();
		form.append('action', 'my_apps_widget_color');
		form.append('nonce', myAppsConfig.nonce);
		form.append('widget', slot.dataset.widgetId);
		form.append('color', color);
		slot.style.setProperty('--widget-tint', color || slot.dataset.background);
		slot.querySelector('.widget-color').disabled = true;
		slot.querySelector('.widget-color-reset').disabled = true;
		fetch(myAppsConfig.ajaxUrl, { method: 'POST', body: form })
			.then(function(response) { return response.json(); })
			.then(function(result) {
				if (!result.success) throw new Error();
				slot.dataset.color = color;
			})
			.catch(function() {
				slot.style.setProperty('--widget-tint', slot.dataset.color || slot.dataset.background);
				showToast(__( 'Could not save your widget color.', 'my-apps' ), { type: 'error' });
			})
			.finally(function() {
				var input = slot.querySelector('.widget-color');
				if (input) input.disabled = false;
				updateWidgetControls();
			});
	}

	function interactWithWidget(control) {
		var slot = control.closest('[data-widget-id]');
		if (slot.getAttribute('aria-busy') === 'true') return;
		var setting = control.dataset.setting;
		var icon = control.closest('.widget-app-icon');
		function toggleIcon() {
			var hidden = icon.classList.toggle('is-hidden');
			control.title = hidden ? __( 'Show app icon', 'my-apps' ) : __( 'Hide app icon', 'my-apps' );
			control.setAttribute('aria-label', control.title);
			return !hidden;
		}
		var form = new FormData();
		form.append('action', 'my_apps_widget_interact');
		form.append('nonce', myAppsConfig.nonce);
		form.append('widget', slot.dataset.widgetId);
		if (icon) {
			form.append('show_icon', toggleIcon() ? '1' : '0');
		} else if (setting) {
			form.append('setting', setting);
			form.append('value', control.value);
		} else {
			form.append('operation', control.dataset.widgetAction);
			form.append('current', control.closest('.widget-actions').dataset.current);
		}
		slot.setAttribute('aria-busy', 'true');
		slot.querySelectorAll('.widget-icon-toggle, [data-setting], [data-widget-action]').forEach(function(el) {
			el.disabled = true;
		});
		fetch(myAppsConfig.ajaxUrl, { method: 'POST', body: form })
			.then(function(response) { return response.json(); })
			.then(function(result) {
				if (!result.success || (!icon && !result.data)) {
					throw new Error(typeof result.data === 'string' ? result.data : '');
				}
				if (icon) return;
				var template = document.createElement('template');
				template.innerHTML = result.data;
				var body = template.content.querySelector('.widget-body');
				if (!body) throw new Error();
				slot.querySelector('.widget-body').replaceWith(body);
				if (setting) {
					Array.from(control.options).forEach(function(option) {
						option.defaultSelected = option.selected;
					});
					return;
				}
				var next = slot.querySelector('[data-widget-action="' + control.dataset.widgetAction + '"]');
				if (next && document.activeElement === document.body) next.focus({ preventScroll: true });
			})
			.catch(function(error) {
				if (icon) {
					toggleIcon();
				} else if (setting) {
					Array.from(control.options).forEach(function(option) {
						option.selected = option.defaultSelected;
					});
				}
				showToast(error.message || __( 'Could not update this widget.', 'my-apps' ), { type: 'error' });
			})
			.finally(function() {
				slot.removeAttribute('aria-busy');
				slot.querySelectorAll('.widget-icon-toggle, [data-setting], [data-widget-action]').forEach(function(el) {
					el.disabled = false;
				});
			});
	}

	function setWidgetSettingsOpen(slot, open) {
		slot.querySelector('.widget-settings').hidden = !open;
		slot.querySelector('.widget-cog').setAttribute('aria-expanded', String(open));
	}

	function updateWidgetCounts(grid) {
		var counts = new Map();
		grid.querySelectorAll('[data-widget-id][data-enabled="1"]').forEach(function(slot) {
			var type = slot.dataset.widgetType;
			counts.set(type, (counts.get(type) || 0) + 1);
		});
		widgetArea.querySelectorAll('.widget-add').forEach(function(button) {
			var count = counts.get(button.value) || 0;
			button.previousElementSibling.textContent = count ? '×' + count : '';
			button.disabled = button.value === 'my-apps-upcoming' && count > 0;
		});
	}

	function addWidget(button) {
		var grid = widgetArea.querySelector('.widget-grid');
		var slots = Array.from(grid.children).filter(function(slot) {
			return slot.dataset.widgetType === button.value;
		});
		// Restore removed cards with their preferences before creating a new copy.
		var inactive = slots.find(function(slot) { return slot.dataset.enabled === '0'; });
		var source = inactive || slots[slots.length - 1];
		if (source) changeWidget(source, true, !inactive);
	}

	function changeWidget(slot, add, duplicate) {
		var grid = slot.parentNode;
		var picker = widgetArea.querySelector('.widget-picker');
		if (picker.disabled || slot.getAttribute('aria-busy') === 'true' || slot.querySelector('.widget-color:disabled')) return;
		var form = new FormData();
		form.append('action', duplicate ? 'my_apps_widget_copy' : 'my_apps_toggle_widget');
		form.append('nonce', myAppsConfig.nonce);
		form.append('widget', slot.dataset.widgetId);
		if (duplicate) form.append('operation', 'add');
		else form.append('enabled', add ? '1' : '0');
		picker.disabled = true;
		grid.inert = true;
		var focus;
		fetch(myAppsConfig.ajaxUrl, { method: 'POST', body: form })
			.then(function(response) { return response.json(); })
			.then(function(result) {
				if (!result.success) throw new Error();
				if (duplicate) {
					// Keep other cards (including shuffled recipes) untouched.
					var copy = slot.cloneNode(false);
					copy.id = 'widget-' + result.data.id;
					copy.dataset.widgetId = result.data.id;
					copy.dataset.color = result.data.color;
					copy.style.setProperty('--widget-tint', copy.dataset.color || copy.dataset.background);
					copy.innerHTML = result.data.html;
					slot.after(copy);
					if (widgetSizes) widgetSizes.observe(copy);
					slot = copy;
				} else {
					slot.innerHTML = result.data;
					slot.dataset.enabled = add ? '1' : '0';
					if (add) {
						if (slot.dataset.widgetId === 'my-apps-upcoming') grid.prepend(slot);
						else grid.appendChild(slot);
					}
				}
				if (add && !slot.querySelector('article')) showToast(picker.dataset.empty);
				if (add && isEditMode && slot.dataset.widgetId !== slot.dataset.widgetType && slot.querySelector('.widget-cog')) {
					document.getElementById('widget-popup').hidePopover();
					setWidgetSettingsOpen(slot, true);
					focus = slot.querySelector('[data-setting]');
				}
			})
			.catch(function() {
				showToast(picker.dataset.error, { type: 'error' });
			})
			.finally(function() {
				grid.inert = false;
				picker.disabled = false;
				updateWidgetControls();
				if (focus && isEditMode) focus.focus();
			});
	}

	function initWidgetSorting() {
		if (widgetSizes) widgetSizes.disconnect();
		applyWidgetDisplay();
		if (widgetSortable) {
			widgetSortable.destroy();
			widgetSortable = null;
		}
		var grid = widgetArea.querySelector('.widget-grid');
		if (!grid) return;
		if (widgetSizes) {
			grid.classList.add('independent-columns');
			Array.from(grid.children).forEach(function(slot) { widgetSizes.observe(slot); });
		}
		var previous;
		widgetSortable = new Sortable(grid, {
			handle: '.widget-grip',
			animation: 150,
			ghostClass: 'widget-dragging',
			onChoose: function() { previous = Array.from(grid.children); },
			onEnd: function(event) {
				var card = event.item;
				var oldColumn = card.dataset.widgetColumn;
				if (widgetArea.closest('.has-widget-sides') && event.originalEvent) {
					var pointer = event.originalEvent.changedTouches ? event.originalEvent.changedTouches[0] : event.originalEvent;
					var bounds = grid.getBoundingClientRect();
					if (typeof pointer.clientX === 'number') card.dataset.widgetColumn = pointer.clientX < bounds.left + bounds.width / 2 ? '1' : '2';
				}
				if (event.oldIndex !== event.newIndex || oldColumn !== card.dataset.widgetColumn) saveWidgetOrder(grid, previous);
			}
		});
		grid.addEventListener('input', function(event) {
			if (!event.target.matches('.widget-color')) return;
			event.target.closest('[data-widget-id]').style.setProperty('--widget-tint', event.target.value);
		});
		grid.addEventListener('change', function(event) {
			if (event.target.matches('[data-setting]')) {
				interactWithWidget(event.target);
			} else if (event.target.matches('.widget-color')) {
				saveWidgetColor(event.target.closest('[data-widget-id]'), event.target.value);
			}
		});
		grid.addEventListener('click', function(event) {
			var hide = event.target.closest('.hide-btn');
			if (hide && isEditMode) {
				changeWidget(hide.closest('[data-widget-id]'), false, false);
				return;
			}
			var cog = event.target.closest('.widget-cog');
			if (cog && isEditMode) {
				setWidgetSettingsOpen(cog.closest('article'), cog.getAttribute('aria-expanded') !== 'true');
				return;
			}
			var toggle = event.target.closest('.widget-icon-toggle');
			if (toggle && isEditMode) {
				interactWithWidget(toggle);
				return;
			}
			var action = event.target.closest('[data-widget-action]');
			if (action && !isEditMode) {
				interactWithWidget(action);
				return;
			}
			if (event.target.closest('.widget-color-reset')) {
				saveWidgetColor(event.target.closest('[data-widget-id]'), '');
				return;
			}
			var button = event.target.closest('[data-move]');
			if (!button || !isEditMode) return;
			var card = button.closest('[data-widget-id]');
			var cards = visibleWidgets(grid);
			var step = Number(button.dataset.move);
			var neighbor = cards[cards.indexOf(card) + step];
			if (!neighbor) return;
			var before = Array.from(grid.children);
			grid.insertBefore(card, step < 0 ? neighbor : neighbor.nextSibling);
			saveWidgetOrder(grid, before, button);
		});
		updateWidgetControls();
	}

	function initDashiconPicker() {
		var picker = document.getElementById('dashicon-picker');
		var searchInput = document.getElementById('dashicon-search');

		function renderIcons(filter) {
			while (picker.firstChild) {
				picker.removeChild(picker.firstChild);
			}

			var filterLower = (filter || '').toLowerCase();
			var currentValue = document.getElementById('app-dashicon').value;

			dashicons.forEach(function(icon) {
				if (filterLower && icon.toLowerCase().indexOf(filterLower) === -1) {
					return;
				}

				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'dashicon-option';
				btn.dataset.icon = 'dashicons-' + icon;
				btn.title = icon;

				if (currentValue === 'dashicons-' + icon) {
					btn.classList.add('selected');
				}

				var span = document.createElement('span');
				span.className = 'dashicons dashicons-' + icon;
				btn.appendChild(span);

				btn.addEventListener('click', function() {
					picker.querySelectorAll('.dashicon-option').forEach(function(b) {
						b.classList.remove('selected');
					});
					btn.classList.add('selected');
					document.getElementById('app-dashicon').value = 'dashicons-' + icon;
					updateIconPreview();
				});

				picker.appendChild(btn);
			});
		}

		renderIcons('');

		searchInput.addEventListener('input', function() {
			renderIcons(searchInput.value);
		});
	}

	function initIconEditPickers() {
		if (!iconEditForm) return;
		initIconEditEmojiPicker();
		initIconEditDashiconPicker();
	}

	function initIconEditEmojiPicker() {
		var picker = document.getElementById('icon-edit-emoji-picker');
		var searchInput = document.getElementById('icon-edit-emoji-search');
		var emojiInput = document.getElementById('icon-edit-emoji');
		if (!picker || !searchInput || !emojiInput) return;

		function renderEmojis(filter) {
			while (picker.firstChild) {
				picker.removeChild(picker.firstChild);
			}

			var filterLower = (filter || '').toLowerCase();
			var currentValue = emojiInput.value;

			emojis.forEach(function(item) {
				if (filterLower && item.keywords.toLowerCase().indexOf(filterLower) === -1 && item.emoji.indexOf(filterLower) === -1) {
					return;
				}

				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'emoji-option';
				btn.textContent = item.emoji;
				btn.title = item.keywords.split(' ').slice(0, 3).join(', ');

				if (currentValue === item.emoji) {
					btn.classList.add('selected');
				}

				btn.addEventListener('click', function() {
					picker.querySelectorAll('.emoji-option').forEach(function(b) {
						b.classList.remove('selected');
					});
					btn.classList.add('selected');
					emojiInput.value = item.emoji;
					updateIconEditPreview();
				});

				picker.appendChild(btn);
			});
		}

		picker.renderEmojis = renderEmojis;
		renderEmojis('');

		searchInput.addEventListener('input', function() {
			renderEmojis(searchInput.value);
		});
	}

	function initIconEditDashiconPicker() {
		var picker = document.getElementById('icon-edit-dashicon-picker');
		var searchInput = document.getElementById('icon-edit-dashicon-search');
		var dashiconInput = document.getElementById('icon-edit-dashicon');
		if (!picker || !searchInput || !dashiconInput) return;

		function renderIcons(filter) {
			while (picker.firstChild) {
				picker.removeChild(picker.firstChild);
			}

			var filterLower = (filter || '').toLowerCase();
			var currentValue = dashiconInput.value;

			dashicons.forEach(function(icon) {
				if (filterLower && icon.toLowerCase().indexOf(filterLower) === -1) {
					return;
				}

				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'dashicon-option';
				btn.dataset.icon = 'dashicons-' + icon;
				btn.title = icon;

				if (currentValue === 'dashicons-' + icon) {
					btn.classList.add('selected');
				}

				var span = document.createElement('span');
				span.className = 'dashicons dashicons-' + icon;
				btn.appendChild(span);

				btn.addEventListener('click', function() {
					picker.querySelectorAll('.dashicon-option').forEach(function(b) {
						b.classList.remove('selected');
					});
					btn.classList.add('selected');
					dashiconInput.value = 'dashicons-' + icon;
					updateIconEditPreview();
				});

				picker.appendChild(btn);
			});
		}

		picker.renderIcons = renderIcons;
		renderIcons('');

		searchInput.addEventListener('input', function() {
			renderIcons(searchInput.value);
		});
	}

	function currentIconEditType() {
		var activeTab = iconEditForm ? iconEditForm.querySelector('.icon-tab.active') : null;
		return activeTab ? activeTab.dataset.type : 'emoji';
	}

	function setIconEditType(type) {
		if (!iconEditForm) return;

		iconEditForm.querySelectorAll('.icon-tab').forEach(function(tab) {
			tab.classList.toggle('active', tab.dataset.type === type);
		});
		iconEditForm.querySelectorAll('.icon-input').forEach(function(input) {
			input.classList.remove('active');
		});
		iconEditForm.querySelector('.emoji-picker-container').classList.remove('active');
		iconEditForm.querySelector('.dashicon-picker-container').classList.remove('active');

		if (type === 'emoji') {
			iconEditForm.querySelector('.emoji-picker-container').classList.add('active');
		} else if (type === 'url') {
			document.getElementById('icon-edit-url').classList.add('active');
		} else if (type === 'dashicon') {
			iconEditForm.querySelector('.dashicon-picker-container').classList.add('active');
		}

		updateIconEditPreview();
	}

	function handleIconEditTabSwitch(e) {
		var tab = e.target.closest('.icon-tab');
		if (!tab) return;
		setIconEditType(tab.dataset.type);
	}

	function selectedDashiconClass(el) {
		if (!el || !el.classList) return '';
		for (var i = 0; i < el.classList.length; i++) {
			if (el.classList[i].indexOf('dashicons-') === 0) {
				return el.classList[i];
			}
		}
		return '';
	}

	function faviconUrlForAppUrl(url) {
		var parsed;
		try {
			parsed = new URL(url, window.location.origin);
		} catch (e) {
			return '';
		}
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
			return '';
		}
		return parsed.origin + '/favicon.ico';
	}

	function letterIconDataForName(name) {
		var words = String(name || '').trim().split(/\s+/).filter(Boolean);
		var letters = '?';
		var key = String(name || '').toLowerCase();
		var hash = 5381;
		var i;

		if (words.length === 1) {
			letters = words[0].charAt(0).toUpperCase();
		} else if (words.length > 1) {
			letters = (words[0].charAt(0) + words[1].charAt(0)).toUpperCase();
		}
		for (i = 0; i < key.length; i++) {
			hash = ((hash * 33) + key.charCodeAt(i)) >>> 0;
		}
		return {
			letters: letters,
			background: 'hsl(' + (hash % 360) + ', 55%, 45%)'
		};
	}

	function gradientIconLetterForName(name) {
		var letters = letterIconDataForName(name).letters || '?';
		return String(letters).charAt(0) || '?';
	}

	function appendGradientIconLetter(parent, name) {
		var letter = document.createElement('span');
		letter.className = 'app-gradient-icon-letter';
		letter.setAttribute('aria-hidden', 'true');
		letter.textContent = gradientIconLetterForName(name);
		parent.appendChild(letter);
	}

	function normalizeAppStoreIcon(icon) {
		icon = String(icon || '').trim();
		if (!icon) return null;

		if (/^(https?:)?\/\//i.test(icon) || icon.charAt(0) === '/' || /^data:image\//i.test(icon)) {
			return { type: 'image', value: icon };
		}

		if (/^dashicons-[a-z0-9-]+$/i.test(icon)) {
			return { type: 'dashicon', value: icon };
		}

		if (icon.length <= 8) {
			return { type: 'text', value: icon };
		}

		return null;
	}

	// Mirrors My_Apps::sanitize_icon_style(): colour/gradient/shadow syntax
	// only, so catalog data can never smuggle url() or markup into a style.
	function sanitizeIconCssValue(value) {
		value = String(value || '').replace(/\s+/g, ' ').trim();
		if (!value || value.length > 300) return '';
		if (/[^a-z0-9#.,%()\/\s+-]/i.test(value)) return '';
		if ((value.match(/\(/g) || []).length !== (value.match(/\)/g) || []).length) return '';
		if (/(?:^|[^a-z-])(?:url|var|attr|expression|image-set|element|env)\s*\(/i.test(value)) return '';
		return value;
	}

	function iconStyleFields(source) {
		source = source || {};
		var fields = {};
		var background = sanitizeIconCssValue(source.icon_background || source._icon_background);
		var color = sanitizeIconCssValue(source.icon_color || source._icon_color);
		var shadow = source.icon_shadow !== undefined ? source.icon_shadow : source._icon_shadow;
		if (background) fields.icon_background = background;
		if (color && color.toLowerCase().indexOf('gradient') === -1) fields.icon_color = color;
		if (shadow === true || shadow === 1 || shadow === '1') {
			fields.icon_shadow = true;
		} else if (typeof shadow === 'string' && sanitizeIconCssValue(shadow) && shadow.toLowerCase().indexOf('gradient') === -1) {
			fields.icon_shadow = sanitizeIconCssValue(shadow);
		}
		return fields;
	}

	function applyIconStyle(parent, glyph, source) {
		var style = iconStyleFields(source);
		if (style.icon_background) parent.style.background = style.icon_background;
		if (style.icon_color) parent.style.color = style.icon_color;
		if (style.icon_shadow === true) {
			glyph.classList.add('my-apps-icon-shadow');
		} else if (style.icon_shadow) {
			glyph.style.textShadow = style.icon_shadow;
		}
	}

	function appendAppStoreIcon(parent, app, name) {
		var icon = normalizeAppStoreIcon(app && (app._icon || app.icon));
		if (icon && icon.type === 'image') {
			parent.classList.add('app-store-icon-image');
			var img = document.createElement('img');
			img.src = icon.value;
			img.alt = '';
			img.loading = 'lazy';
			parent.appendChild(img);
			return;
		}

		if (icon && icon.type === 'dashicon') {
			parent.classList.add('app-store-icon-dashicon');
			var dashicon = document.createElement('span');
			dashicon.className = 'dashicons ' + icon.value;
			parent.appendChild(dashicon);
			applyIconStyle(parent, dashicon, app);
			return;
		}

		if (icon && icon.type === 'text') {
			parent.style.background = letterIconDataForName(name).background;
			parent.classList.add('app-store-icon-text');
			parent.textContent = icon.value;
			applyIconStyle(parent, parent, app);
			return;
		}

		parent.style.background = letterIconDataForName(name).background;
		appendGradientIconLetter(parent, name);
		applyIconStyle(parent, parent.lastChild, app);
	}

	function updateIconEditPreview() {
		var preview = document.getElementById('icon-edit-preview');
		if (!preview) return;

		var type = currentIconEditType();
		while (preview.firstChild) {
			preview.removeChild(preview.firstChild);
		}
		preview.className = 'preview-box';

		if (type === 'emoji') {
			var emoji = document.getElementById('icon-edit-emoji').value;
			if (emoji) {
				preview.textContent = emoji;
				preview.classList.add('preview-emoji');
			}
		} else if (type === 'url') {
			var iconUrl = document.getElementById('icon-edit-url').value;
			if (iconUrl) {
				var img = document.createElement('img');
				img.src = iconUrl;
				img.onerror = function() { preview.textContent = '?'; };
				preview.appendChild(img);
			}
		} else if (type === 'dashicon') {
			var dashicon = document.getElementById('icon-edit-dashicon').value;
			if (dashicon) {
				var icon = document.createElement('span');
				icon.className = 'dashicons ' + (dashicon.indexOf('dashicons-') === 0 ? dashicon : 'dashicons-' + dashicon);
				preview.appendChild(icon);
				preview.classList.add('preview-dashicon');
			}
		} else if (type === 'favicon') {
			var favicon = faviconUrlForAppUrl(iconEditTarget ? iconEditTarget.dataset.url : '');
			if (favicon) {
				var faviconImg = document.createElement('img');
				faviconImg.src = favicon;
				faviconImg.onerror = function() { preview.textContent = '?'; };
				preview.appendChild(faviconImg);
			}
		} else if (type === 'letter') {
			var title = iconEditTarget ? iconEditTarget.querySelector('.app-title') : null;
			preview.appendChild(buildLetterIconSvg(letterIconDataForName(title ? title.textContent : '')));
		}
	}

	function resetIconEditForm() {
		if (!iconEditForm) return;

		iconEditForm.reset();
		document.getElementById('icon-edit-emoji').value = '';
		document.getElementById('icon-edit-url').value = '';
		document.getElementById('icon-edit-dashicon').value = '';
		document.getElementById('icon-edit-emoji-search').value = '';
		document.getElementById('icon-edit-dashicon-search').value = '';
		iconEditForm.querySelectorAll('.emoji-option.selected, .dashicon-option.selected').forEach(function(btn) {
			btn.classList.remove('selected');
		});
		var emojiPicker = document.getElementById('icon-edit-emoji-picker');
		var dashiconPicker = document.getElementById('icon-edit-dashicon-picker');
		if (emojiPicker && typeof emojiPicker.renderEmojis === 'function') {
			emojiPicker.renderEmojis('');
		}
		if (dashiconPicker && typeof dashiconPicker.renderIcons === 'function') {
			dashiconPicker.renderIcons('');
		}
		setIconEditType('emoji');
	}

	function prefillIconEditFromTarget(appIcon) {
		var link = appIcon ? appIcon.querySelector('.app-link') : null;
		if (!link) return;

		var img = link.querySelector('img');
		var dashicon = link.querySelector('.dashicons');
		var emoji = link.querySelector('.emoji');
		var letter = link.querySelector('.app-letter-icon');
		var gradient = link.querySelector('.app-gradient-icon');

		if (img) {
			document.getElementById('icon-edit-url').value = img.getAttribute('src') || img.src;
			setIconEditType('url');
		} else if (dashicon) {
			document.getElementById('icon-edit-dashicon').value = selectedDashiconClass(dashicon);
			var picker = document.getElementById('icon-edit-dashicon-picker');
			if (picker && typeof picker.renderIcons === 'function') {
				picker.renderIcons(document.getElementById('icon-edit-dashicon-search').value);
			}
			setIconEditType('dashicon');
		} else if (emoji) {
			document.getElementById('icon-edit-emoji').value = emoji.textContent;
			var emojiPicker = document.getElementById('icon-edit-emoji-picker');
			if (emojiPicker && typeof emojiPicker.renderEmojis === 'function') {
				emojiPicker.renderEmojis(document.getElementById('icon-edit-emoji-search').value);
			}
			setIconEditType('emoji');
		} else if (letter || gradient) {
			setIconEditType('letter');
		}
	}

	function openIconEditModal(appIcon) {
		if (!iconEditModal || !iconEditForm || !appIcon) return;

		iconEditTarget = appIcon;
		resetIconEditForm();

		var slugInput = document.getElementById('icon-edit-slug');
		var heading = document.getElementById('icon-edit-heading');
		var title = appIcon.querySelector('.app-title');
		slugInput.value = appIcon.dataset.slug || '';
		if (heading) {
			heading.textContent = title && title.textContent ? 'Change Icon: ' + title.textContent : 'Change Icon';
		}
		prefillIconEditFromTarget(appIcon);
		iconEditModal.classList.add('active');
	}

	function closeIconEditModal() {
		if (!iconEditModal) return;
		iconEditModal.classList.remove('active');
		iconEditTarget = null;
	}

	function saveIconEdit(options) {
		options = options || {};
		if (!iconEditForm) return Promise.resolve(false);

		var slug = document.getElementById('icon-edit-slug').value;
		var type = currentIconEditType();
		var formData = new FormData();
		formData.append('action', 'my_apps_save_app_icon');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);

		if (options.revert) {
			formData.append('revert', '1');
		} else if (type === 'emoji') {
			formData.append('emoji', document.getElementById('icon-edit-emoji').value.trim());
		} else if (type === 'url') {
			formData.append('icon_url', document.getElementById('icon-edit-url').value.trim());
		} else if (type === 'dashicon') {
			formData.append('dashicon', document.getElementById('icon-edit-dashicon').value.trim());
		} else if (type === 'favicon') {
			formData.append('use_favicon', '1');
		} else if (type === 'letter') {
			formData.append('icon[type]', 'letter');
		}

		return fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				applyCustomizationPayload(data.data);
				closeIconEditModal();
				return true;
			}
			alert((data && data.data) || 'Error saving icon');
			return false;
		})
		.catch(function() {
			alert('Network error');
			return false;
		});
	}

	function handleSaveAppIcon(e) {
		e.preventDefault();
		saveIconEdit();
	}

	function handleRevertAppIcon(e) {
		e.preventDefault();
		saveIconEdit({ revert: true });
	}

	function bindEvents() {
		editBtn.addEventListener('click', enterEditMode);
		doneBtn.addEventListener('click', exitEditMode);

		if (widgetArea) {
			var widgetHint = document.getElementById('widget-hint');
			if (widgetHint) {
				widgetHint.addEventListener('click', function() {
					if (!isEditMode) enterEditMode();
					document.querySelector('.widgets-btn').scrollIntoView({ block: 'nearest' });
				});
			}
			initWidgetSorting();
			if (window.ResizeObserver) {
				var observer = new ResizeObserver(function() {
					requestAnimationFrame(positionWidgets);
				});
				observer.observe(container);
				observer.observe(container.parentElement);
			} else {
				window.addEventListener('resize', positionWidgets);
			}
			widgetArea.addEventListener('change', function(event) {
				var input = event.target;
				if (input.id === 'widget-placement' || input.id === 'widget-fade') {
					if (input.id === 'widget-placement') saveDisplay(widgetPlacementKey(), input.value);
					else saveDisplay('widget_fade', input.checked ? '1' : '0');
					applyWidgetDisplay();
					return;
				}
			});
			widgetArea.addEventListener('click', function(event) {
				var button = event.target.closest('.widget-add');
				if (button && isEditMode) addWidget(button);
			});
		}

		container.addEventListener('contextmenu', handleContextMenu);
		document.addEventListener('click', hideContextMenu);
		contextMenu.addEventListener('click', handleContextAction);

		container.addEventListener('click', handleHideClick);
		container.addEventListener('click', handlePinClick);
		container.addEventListener('click', handleTileUpdateClick);
		container.addEventListener('click', handleAppClick);

		document.querySelector('.add-app-btn').addEventListener('click', function(e) {
			e.stopPropagation();
			openDefaultAppStore();
		});

		addAppForm.addEventListener('submit', handleAddApp);

		installSoftwareModal.querySelector('.modal-close').addEventListener('click', closeInstallSoftwareModal);
		installSoftwareModal.addEventListener('click', function(e) {
			if (e.target === installSoftwareModal) closeInstallSoftwareModal();
		});

		addAppForm.querySelectorAll('.icon-tab').forEach(function(tab) {
			tab.addEventListener('click', handleIconTabSwitch);
		});

		addAppForm.querySelectorAll('.icon-input').forEach(function(input) {
			input.addEventListener('input', updateIconPreview);
		});

		if (iconEditModal && iconEditForm) {
			iconEditModal.querySelector('.modal-close').addEventListener('click', closeIconEditModal);
			iconEditModal.addEventListener('click', function(e) {
				if (e.target === iconEditModal) closeIconEditModal();
			});
			iconEditForm.addEventListener('submit', handleSaveAppIcon);
			iconEditForm.querySelectorAll('.icon-tab').forEach(function(tab) {
				tab.addEventListener('click', handleIconEditTabSwitch);
			});
			iconEditForm.querySelectorAll('.icon-input').forEach(function(input) {
				input.addEventListener('input', updateIconEditPreview);
			});
			document.getElementById('icon-edit-revert').addEventListener('click', handleRevertAppIcon);
		}

		if (feedbackModal && feedbackForm) {
			feedbackModal.querySelector('.modal-close').addEventListener('click', closeFeedbackModal);
			feedbackModal.addEventListener('click', function(e) {
				if (e.target === feedbackModal) closeFeedbackModal();
			});
			feedbackForm.addEventListener('submit', handleFeedbackSubmit);
			feedbackForm.addEventListener('input', updateFeedbackPreview);
			feedbackForm.addEventListener('change', updateFeedbackPreview);
			document.getElementById('feedback-contact').addEventListener('input', saveFeedbackContact);
			document.getElementById('feedback-type').addEventListener('change', updateFeedbackPrompt);
			document.getElementById('feedback-cancel').addEventListener('click', closeFeedbackModal);
			restoreFeedbackContact();
			updateFeedbackPrompt();
			updateFeedbackPreview();
		}

		if (settingsModal) {
			settingsModal.querySelector('.modal-close').addEventListener('click', closeSettingsModal);
			settingsModal.addEventListener('close', function() {
				settingsModal.classList.remove('active');
			});
			settingsModal.addEventListener('click', function(e) {
				if (e.target === settingsModal) {
					closeSettingsModal();
					return;
				}

				var toggle = e.target.closest('[data-display-toggle]');
				if (toggle) {
					var key = toggle.dataset.displayToggle;
					saveDisplay(key, displaySettings[key] === '1' ? '0' : '1');
					appPage = 0;
					updateSettingsControls();
					updateLauncherView();
					return;
				}
				var item = e.target.closest('[data-action]');
				if (!item || !settingsModal.contains(item)) return;

				if (item.dataset.action === 'toggle-greeting') {
					toggleGreeting();
				} else if (item.dataset.action === 'toggle-root-redirect') {
					toggleRootRedirect();
				} else if (item.dataset.action === 'toggle-auto-update') {
					toggleAutoUpdate();
				} else if (item.dataset.action === 'toggle-wp-admin-links') {
					toggleWpAdminLinks();
				} else if (item.dataset.action === 'export') {
					handleExport();
				} else if (item.dataset.action === 'import') {
					handleImport();
				}
			});
			updateSettingsControls();
		}

		document.addEventListener('keydown', function(e) {
			if (e.key === 'Escape') {
				// Let the browser dismiss the widget popover without leaving edit mode.
				if (widgetArea && widgetArea.querySelector('#widget-popup:popover-open')) return;
				if (iconEditModal && iconEditModal.classList.contains('active')) {
					closeIconEditModal();
				} else if (feedbackModal && feedbackModal.classList.contains('active')) {
					closeFeedbackModal();
				} else if (settingsModal && settingsModal.classList.contains('active')) {
					closeSettingsModal();
				} else if (installSoftwareModal.classList.contains('active')) {
					// If on a detail page (app, plugin, or recipe), go back
					// to the list one level first instead of closing the modal.
					var url = new URL(window.location);
					var routedDetail = resolveAppStoreSlug(currentRouteAppStoreSlug(), appStoreData);
					if (url.searchParams.has('app') || (routedDetail && routedDetail.type === 'app')) {
						closeAppDetail();
						return;
					}
					if (url.searchParams.has('plugin') || routedDetail) {
						closePluginDetail();
						return;
					}
					if (activeCategory === '__recipes__' && activeRecipe) {
						activeRecipe = null;
						if (url.searchParams.has('recipe')) {
							url.searchParams.delete('recipe');
							history.pushState({}, '', url.toString());
						}
						appStoreHeading.textContent = categoryLabel('__recipes__');
						filterAppStore();
						return;
					}
					closeInstallSoftwareModal();
				} else if (bgPicker.classList.contains('active')) {
					closeBgPicker();
				} else if (hiddenPopup.classList.contains('active')) {
					closeHiddenPopup();
				} else if (contextMenu.classList.contains('active')) {
					hideContextMenu();
				} else if (isEditMode) {
					exitEditMode();
				}
			}
		});

		// Background picker
		bgBtn.addEventListener('click', toggleBgPicker);
		bgPicker.addEventListener('click', handleBgSelect);
		if (bgMediaBtn) {
			bgMediaBtn.addEventListener('click', handleBgMediaSelect);
		}
		if (bgUrlToggle) {
			bgUrlToggle.addEventListener('click', handleBgUrlToggle);
		}
		if (bgUrlForm) {
			bgUrlForm.addEventListener('submit', handleBgUrlSubmit);
		}
		document.addEventListener('click', function(e) {
			if (!bgPicker.contains(e.target) && !bgBtn.contains(e.target)) {
				closeBgPicker();
			}
			if (!hiddenPopup.contains(e.target) && !hiddenBtn.contains(e.target)) {
				closeHiddenPopup();
			}
			if (settingsDropdown && !settingsBtn.contains(e.target)) {
				settingsDropdown.classList.remove('active');
			}
		});

		// Settings dropdown
		if (settingsBtn && settingsDropdown) {
			settingsBtn.addEventListener('click', function(e) {
				if (e.target.closest('.settings-dropdown')) return;
				settingsDropdown.classList.toggle('active');
				if (settingsDropdown.classList.contains('active')) {
					updateLayoutButtons();
					updateSettingsControls();
				}
			});
			settingsDropdown.addEventListener('click', function(e) {
				var item = e.target.closest('.settings-dropdown-item');
				if (!item) return;
				var action = item.dataset.action;
				if (action === 'layout-flow' || action === 'layout-grid' || action === 'layout-search') {
					setLayout(action.replace('layout-', ''), { focusSearch: true });
				} else {
					settingsDropdown.classList.remove('active');
					if (action === 'open-settings') {
						openSettingsModal();
					} else if (action === 'update-my-apps') {
						updateMyApps();
					}
				}
			});

			var iconSizeSlider = document.getElementById('setting-icon-size');
			var spacingSlider = document.getElementById('setting-spacing');

			if (iconSizeSlider) {
				iconSizeSlider.value = displaySettings.icon_size || '60';
				iconSizeSlider.addEventListener('input', function() {
					applyAppSize(this.value);
					saveDisplay('icon_size', this.value);
				});
			}

			if (spacingSlider) {
				spacingSlider.value = displaySettings.spacing || '16';
				spacingSlider.addEventListener('input', function() {
					applySpacing(this.value);
					saveDisplay('spacing', this.value);
				});
			}

			var gridColumnsSlider = document.getElementById('setting-grid-columns');
			var gridColumnsValue = document.getElementById('grid-columns-value');
			if (gridColumnsSlider) {
				gridColumnsSlider.value = displaySettings.grid_columns || '6';
				if (gridColumnsValue) gridColumnsValue.textContent = gridColumnsSlider.value;
				gridColumnsSlider.addEventListener('input', function() {
					applyGridColumns(this.value);
					saveDisplay('grid_columns', this.value);
					if (gridColumnsValue) gridColumnsValue.textContent = this.value;
				});
			}

			// Set initial visibility of grid-only settings
			updateLayoutButtons();
			updateSettingsControls();
		}

		// Hidden apps popup
		hiddenBtn.addEventListener('click', toggleHiddenPopup);
		hiddenAppsList.addEventListener('click', handleHiddenListClick);

		// Mark current background as selected
		updateBackgroundSelection(myAppsConfig.background || '');
		updateBackgroundImagePreview(myAppsConfig.backgroundImageUrl || '');
		refreshLauncherUpdateButtons();
	}

	function toggleBgPicker() {
		if (bgPicker.classList.contains('active')) {
			closeBgPicker();
		} else {
			bgPicker.classList.add('active');
		}
	}

	function closeBgPicker() {
		if (!bgPicker) return;
		bgPicker.classList.remove('active');
		setBgUrlFormVisible(false);
	}

	function toggleHiddenPopup() {
		hiddenPopup.classList.toggle('active');
		closeBgPicker();
	}

	function closeHiddenPopup() {
		hiddenPopup.classList.remove('active');
	}

	function handleHiddenListClick(e) {
		var deleteBtn = e.target.closest('.hidden-app-delete');
		if (deleteBtn) {
			handleDeleteApp(deleteBtn);
			return;
		}

		var item = e.target.closest('.hidden-app-item');
		if (!item) return;

		var slug = item.dataset.slug;

		var formData = new FormData();
		formData.append('action', 'my_apps_unhide');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				var app = data.data;
				if (container) {
					var newApp = createAppElement(app);
					var addBtn = document.querySelector('.add-app-btn');
					container.insertBefore(newApp, addBtn);
					if (widgetArea && typeof app.widgets_html === 'string') {
						widgetArea.innerHTML = app.widgets_html;
						initWidgetSorting();
					}
					updateLauncherView();
				} else if (app && app.url) {
					rememberAppUrl(app.url);
				}

				removeHiddenRow(item);
			}
		});
	}

	function handleDeleteApp(deleteBtn) {
		var slug = deleteBtn.dataset.slug;
		var row = deleteBtn.closest('.hidden-app-row');
		if (!slug || !row) return;

		deleteApp(slug, { hiddenRow: row });
	}

	function deleteApp(slug, options) {
		options = options || {};
		if (!slug) return;
		var nameEl = options.visibleApp
			? options.visibleApp.querySelector('.app-title')
			: options.hiddenRow && options.hiddenRow.querySelector('.hidden-app-name');
		var appName = nameEl ? nameEl.textContent.trim() : slug;

		var confirmMsg = (myAppsConfig.i18n && myAppsConfig.i18n.confirmDelete) || 'Delete this app? This cannot be undone.';
		if (!window.confirm(confirmMsg)) return;

		var formData = new FormData();
		formData.append('action', 'my_apps_delete');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				forgetDeletableSlug(slug);

				if (options.visibleApp) {
					forgetAppUrl(options.visibleApp.dataset.url);
					options.visibleApp.remove();
				}

				if (options.hiddenRow) {
					removeHiddenRow(options.hiddenRow.querySelector('.hidden-app-item') || options.hiddenRow);
				}

				/* translators: %s: Shortcut name. */
				showToast(sprintf(__( '%s deleted', 'my-apps' ), appName));
			} else {
				alert((data && data.data) || 'Error deleting app');
			}
		})
		.catch(function() {
			alert('Network error');
		});
	}

	function uninstallPluginApp(slug, options) {
		options = options || {};
		var plugin = getUninstallableApp(slug);
		if (!slug || !plugin) return;

		var formData = new FormData();
		formData.append('action', 'my_apps_uninstall_plugin');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);

		uninstallPlugin(plugin, formData, options);
	}

	function updatePluginAppPromise(slug, options) {
		options = options || {};
		var plugin = getUpdateableApp(slug);
		var pluginSlug = plugin && plugin.pluginSlug;
		if (!slug || !pluginSlug) return Promise.resolve({ skipped: true });

		if (options.showProgress !== false) {
			showToast(plugin.name ? 'Updating ' + plugin.name + '...' : 'Updating...');
		}

		return installWpOrgPluginOnHost(pluginSlug)
			.then(function(result) {
				rememberInstalledPlugin(pluginSlug, result);
				forgetUpdateableApp(slug);
				return completeInstalledBlueprint().then(function() {
					return result;
				});
			})
			.then(function(result) {
				if (options.showProgress !== false) {
					if (result.updated) {
						showToast(updatedToastMessage(plugin.name || slug));
					} else {
						showToast(upToDateToastMessage(plugin.name || slug));
					}
				}
				refreshLauncherUpdateButtons();
				return result;
			})
			.catch(function(error) {
				if (options.showProgress !== false) {
					showToast(error && error.message ? error.message : t('updateFailed', __( 'Update failed', 'my-apps' )));
				}
				throw error;
			});
	}

	function updatePluginApp(slug) {
		if (!getUpdateableApp(slug)) return false;

		updatePluginAppPromise(slug).catch(function() {});
		return true;
	}

	function contextUpdateButton() {
		var btn = document.createElement('button');
		btn.type = 'button';
		btn.dataset.defaultLabel = 'Update';
		btn.textContent = 'Update';
		return btn;
	}

	function setUpdateAllButtonLabel(label) {
		if (!appStoreUpdateAllBtn) return;
		var labelEl = appStoreUpdateAllBtn.querySelector('.app-store-update-all-label');
		if (labelEl) {
			labelEl.textContent = label;
		} else {
			appStoreUpdateAllBtn.textContent = label;
		}
	}

	function setUpdateAllButtonBusy(isBusy, label) {
		if (!appStoreUpdateAllBtn) return;
		appStoreUpdateAllBtn.disabled = !!isBusy;
		appStoreUpdateAllBtn.classList.toggle('is-updating', !!isBusy);
		if (label) {
			setUpdateAllButtonLabel(label);
		}
	}

	function resetUpdateAllButtonSoon(label) {
		setUpdateAllButtonLabel(label || 'Update All Apps');
		window.setTimeout(function() {
			setUpdateAllButtonBusy(false, 'Update All Apps');
		}, 1400);
	}

	function resetUpdateAllButtonAfterDelay(label, delay) {
		return window.setTimeout(function() {
			if (!appStoreUpdateAllBtn || !appStoreUpdateAllBtn.classList.contains('is-updating')) return;
			resetUpdateAllButtonSoon(label);
		}, delay);
	}

	function updateBlueprintApp(appIcon) {
		if (!appIcon) return;
		if (!isPlayground) return;

		showToast('Checking for app blueprint...');

		findLauncherBlueprintUpdateEntry(appIcon)
			.then(function(entry) {
				if (!entry) {
					showToast('Could not find this app in the App Store.');
					return;
				}

				var btn = contextUpdateButton();
				if (entry.blueprint) {
					installResolvedBlueprintInPlayground(entry.app, entry.blueprint, entry.blueprintUrl, btn);
				} else {
					installBlueprintInPlayground(entry.app, entry.blueprintUrl, btn);
				}
			})
			.catch(function(error) {
				showToast(error && error.message ? error.message : t('updateFailed', __( 'Update failed', 'my-apps' )));
			});
	}

	function resolveBlueprintUpdateEntry(entry) {
		if (!entry) return Promise.resolve(null);
		if (entry.blueprint) {
			return Promise.resolve(entry);
		}

		return resolveBlueprintFromUrl(entry.blueprintUrl).then(function(blueprint) {
			return {
				path: entry.path,
				app: entry.app,
				blueprint: blueprint,
				blueprintUrl: entry.blueprintUrl,
				launcherUrl: entry.launcherUrl
			};
		});
	}

	function blueprintHasGitDirectoryStep(blueprint) {
		return !!(blueprint && Array.isArray(blueprint.steps) && blueprint.steps.some(function(step) {
			var data;
			if (!step) return false;
			data = step.step === 'installPlugin' ? step.pluginData
				: step.step === 'installTheme' ? step.themeData
				: null;
			return !!(data && data.resource === 'git:directory');
		}));
	}

	function buildUpdateAllBlueprint(entries) {
		var steps = [];
		var titles = [];

		entries.forEach(function(entry) {
			var blueprint = entry && entry.blueprint;
			if (!blueprint || !Array.isArray(blueprint.steps)) return;

			steps = steps.concat(blueprint.steps);
			if (entry.app && entry.app.title) {
				titles.push(entry.app.title);
			}
		});

		if (!steps.length) return null;

		return retrofitGitTargetFolderName({
			'$schema': 'https://playground.wordpress.net/blueprint-schema.json',
			meta: {
				title: 'Update Apps',
				author: 'My Apps',
				description: titles.length ? 'Updates ' + titles.join(', ') + '.' : 'Updates launcher apps.'
			},
			steps: steps
		});
	}

	function updateAllApps() {
		if (!isPlayground) return;

		setUpdateAllButtonBusy(true, t('checking', __( 'Checking...', 'my-apps' )));

		ensureBlueprintUpdateEntries()
			.then(function() {
				return runLauncherUpdates(collectLauncherUpdates());
			})
			.catch(function(error) {
				showToast(error && error.message ? error.message : t('updateFailed', __( 'Update failed', 'my-apps' )), { type: 'error' });
				resetUpdateAllButtonSoon(t('updateFailed', __( 'Update failed', 'my-apps' )));
			});
	}

	function hasAutoInstallRequest() {
		var params = new URL(window.location.href).searchParams;
		return Object.keys(AUTO_INSTALL_CONTROL_PARAMS).some(function(param) {
			return params.has(param);
		});
	}

	// Install whatever the remote version checks confirmed as newer. Runs
	// once per set of target versions per tab so a failing update is not
	// retried on every reload; see MyAppsUpdates.claimAutoUpdate().
	function autoUpdateApps() {
		if (!isPlayground || !autoUpdateEnabled || !window.MyAppsUpdates || hasAutoInstallRequest()) {
			return Promise.resolve(null);
		}

		return ensureBlueprintUpdateEntries()
			.then(function() {
				var updates = collectLauncherUpdates({ verifiedOnly: true });
				var targets = {};
				var total;

				updates.plugins.forEach(function(update) {
					targets['wp.org:' + update.slug] = update.plugin && update.plugin.newVersion ? update.plugin.newVersion : '';
				});
				updates.blueprints.forEach(function(update) {
					blueprintGitPluginSlugs(update.entry.blueprint).forEach(function(slug) {
						var check = getGitPluginVersionCheck(slug);
						targets[slug] = check ? check.remoteVersion : '';
					});
				});

				total = updates.plugins.length + updates.blueprints.length;
				if (!total || !window.MyAppsUpdates.claimAutoUpdate(targets)) {
					return null;
				}

				/* translators: %d: Number of apps. */
				showToast(sprintf(_n( 'Updating %d app...', 'Updating %d apps...', total, 'my-apps' ), total));
				return runLauncherUpdates(updates, { announce: true, background: true });
			})
			.catch(function() {
				return null;
			});
	}

	function scheduleAutoUpdate() {
		if (!isPlayground || !autoUpdateEnabled) return;
		window.setTimeout(autoUpdateApps, 1500);
	}

	function finishLauncherUpdates(label, options) {
		resetUpdateAllButtonSoon(label);
		if (options && options.announce) {
			showToast(label);
		}
	}

	function runLauncherUpdates(updates, options) {
		options = options || {};

		return Promise.resolve()
			.then(function() {
				var total = updates.plugins.length + updates.blueprints.length;
				var pluginResults = [];

				if (!total) {
					refreshLauncherUpdateButtons();
					finishLauncherUpdates(t('allAppsUpToDate', __( 'All apps up to date', 'my-apps' )), options);
					return null;
				}

				/* translators: %d: Number of apps. */
				setUpdateAllButtonLabel(sprintf(_n( 'Updating %d app...', 'Updating %d apps...', total, 'my-apps' ), total));

				return updates.plugins.reduce(function(promise, update) {
					return promise.then(function() {
						return updatePluginAppPromise(update.slug, { showProgress: false }).catch(function(error) {
							return { error: new Error(playgroundUpdateErrorMessage({ error: error }, update.plugin.name || update.slug)) };
						}).then(function(result) {
							pluginResults.push(result);
							return result;
						});
					});
				}, Promise.resolve())
					.then(function() {
						var pluginError = null;
						pluginResults.some(function(result) {
							if (result && result.error) {
								pluginError = result;
								return true;
							}
							return false;
						});
						if (!updates.blueprints.length) {
							refreshLauncherUpdateButtons();
							if (pluginError) {
								showToast(
									pluginError.error && pluginError.error.message ? pluginError.error.message : t('updateFailed', __( 'Update failed', 'my-apps' )),
									{ type: 'error' }
								);
								resetUpdateAllButtonSoon(t('updateFailed', __( 'Update failed', 'my-apps' )));
							} else {
								finishLauncherUpdates(t('updateComplete', __( 'Update complete', 'my-apps' )), options);
							}
							return null;
						}

						return Promise.all(updates.blueprints.map(function(update) {
							return resolveBlueprintUpdateEntry(update.entry).catch(function(error) {
								showToast(playgroundUpdateErrorMessage({ error: error }, update.entry.app && update.entry.app.title || update.entry.path || update.entry.blueprintUrl), { type: 'error' });
								return { error: error };
							});
						})).then(function(entries) {
							var resolvedEntries = entries.filter(function(entry) {
								return entry && !entry.error;
							});
							var appNames = resolvedEntries.map(function(entry) {
								return entry.app && entry.app.title || entry.path || entry.blueprintUrl;
							}).filter(Boolean).join(', ');
							var blueprint = buildUpdateAllBlueprint(resolvedEntries);
							if (!blueprint) {
								refreshLauncherUpdateButtons();
								finishLauncherUpdates(updates.plugins.length ? t('pluginUpdatesComplete', __( 'Plugin updates complete', 'my-apps' )) : t('noBlueprintUpdatesFound', __( 'No blueprint updates found', 'my-apps' )), options);
								return null;
							}

							var updateAllFallbackTimer = resetUpdateAllButtonAfterDelay(t('updateSubmitted', __( 'Update submitted', 'my-apps' )), 30000);
							installResolvedBlueprintInPlayground({ title: 'Apps', _landingPage: '/my-apps/' }, blueprint, '', null, {
								suppressToast: true,
								onComplete: function(result) {
									if (updateAllFallbackTimer) {
										window.clearTimeout(updateAllFallbackTimer);
										updateAllFallbackTimer = null;
									}
									if (result && result.status === 'success') {
										refreshLauncherUpdateButtons();
										if (pluginError) {
											showToast(
												pluginError.error && pluginError.error.message ? pluginError.error.message : t('updateFailed', __( 'Update failed', 'my-apps' )),
												{ type: 'error' }
											);
											resetUpdateAllButtonSoon(t('updateFailed', __( 'Update failed', 'my-apps' )));
										} else {
											finishLauncherUpdates(t('updateComplete', __( 'Update complete', 'my-apps' )), options);
										}
										return;
									}
									// A missing relay response does not establish that the update failed.
									if (options.background && result && result.status === 'timeout') {
										resetUpdateAllButtonSoon();
										return;
									}
									showToast(
										playgroundUpdateErrorMessage(result || {}, appNames),
										{ type: result && result.status === 'timeout' ? 'info' : 'error' }
									);
									resetUpdateAllButtonSoon(result && result.status === 'timeout' ? 'Update status unknown' : t('updateFailed', __( 'Update failed', 'my-apps' )));
								}
							});
							refreshLauncherUpdateButtons();
							return null;
						});
					});
			})
			.catch(function(error) {
				showToast(error && error.message ? error.message : t('updateFailed', __( 'Update failed', 'my-apps' )), { type: 'error' });
				resetUpdateAllButtonSoon(t('updateFailed', __( 'Update failed', 'my-apps' )));
			});
	}

	function updateContextApp(appIcon) {
		if (!appIcon) return;
		if (updatePluginApp(appIcon.dataset.slug)) return;
		if (!isPlayground) return;
		updateBlueprintApp(appIcon);
	}

	function uninstallPluginBySlug(slug, options) {
		options = options || {};
		var plugin = getUninstallablePlugin(slug);
		if (!slug || !plugin) return;

		var formData = new FormData();
		formData.append('action', 'my_apps_uninstall_plugin');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('plugin_slug', slug);

		uninstallPlugin(plugin, formData, options);
	}

	function uninstallPlugin(plugin, formData, options) {
		var confirmMsg = (myAppsConfig.i18n && myAppsConfig.i18n.confirmUninstall) ||
			'Uninstall this plugin? This will deactivate it and delete its files. The plugin may also remove its saved data.';
		if (plugin.name) {
			confirmMsg = plugin.name + '\n\n' + confirmMsg;
		}
		if (!window.confirm(confirmMsg)) return;

		if (options.button) {
			setInstallButtonState(options.button, 'Uninstalling...', true);
		}

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				var result = data.data || {};
				var pluginSlug = result.pluginSlug || plugin.pluginSlug;
				markPluginUninstalled(pluginSlug, options.visibleApp);

				if (typeof options.onSuccess === 'function') {
					options.onSuccess(result, pluginSlug);
				}

				/* translators: %s: Plugin name. */
				showToast(sprintf(__( '%s uninstalled', 'my-apps' ), plugin.name || pluginSlug));
			} else {
				if (options.button) {
					setInstallButtonState(options.button, 'Uninstall', false);
				}
				alert(ajaxErrorMessage(data, 'Error uninstalling plugin'));
			}
		})
		.catch(function() {
			if (options.button) {
				setInstallButtonState(options.button, 'Uninstall', false);
			}
			alert('Network error');
		});
	}

	function createAppStoreUninstallButton(pluginSlug, options) {
		options = options || {};
		if (!getUninstallablePlugin(pluginSlug)) return null;

		var uninstallBtn = document.createElement('button');
		uninstallBtn.type = 'button';
		uninstallBtn.className = 'app-store-install-btn app-detail-install-btn app-detail-uninstall-btn';
		uninstallBtn.textContent = 'Uninstall';
		uninstallBtn.addEventListener('click', function() {
			uninstallPluginBySlug(pluginSlug, {
				button: uninstallBtn,
				onSuccess: function(result, uninstalledSlug) {
					uninstallBtn.remove();
					if (typeof options.onSuccess === 'function') {
						options.onSuccess(result, uninstalledSlug);
					}
				}
			});
		});

		return uninstallBtn;
	}

	function removeHiddenRow(item) {
		var row = item.closest('.hidden-app-row') || item;
		row.remove();

		updateHiddenCount();

		if (hiddenAppsList.querySelectorAll('.hidden-app-item').length === 0) {
			var noApps = document.createElement('div');
			noApps.className = 'no-hidden-apps';
			noApps.textContent = 'No hidden apps';
			hiddenAppsList.appendChild(noApps);
		}
	}

	function updateHiddenCount() {
		if (!hiddenBtn || !hiddenAppsList) return;

		var count = hiddenAppsList.querySelectorAll('.hidden-app-item').length;
		var badge = hiddenBtn.querySelector('.hidden-count');

		if (count > 0) {
			if (badge) {
				badge.textContent = count;
			} else {
				badge = document.createElement('span');
				badge.className = 'hidden-count';
				badge.textContent = count;
				hiddenBtn.appendChild(badge);
			}
		} else if (badge) {
			badge.remove();
		}
	}

	function updateBackgroundSelection(background) {
		if (!bgPicker) return;

		bgPicker.querySelectorAll('.bg-option, .bg-image-option').forEach(function(opt) {
			opt.classList.remove('selected');
		});
		updateCustomCssBackgroundOption();

		if (background === 'custom') {
			if (isCustomCssBackground() && bgCustomCssOption) {
				bgCustomCssOption.classList.add('selected');
			} else if (bgMediaBtn) {
				bgMediaBtn.classList.add('selected');
			}
			return;
		}

		if (!background) {
			var currentBg = body.className.match(/bg-[\w-]+/);
			background = currentBg ? currentBg[0].replace('bg-', '') : '';
		}

		var selected = background ? bgPicker.querySelector('[data-bg="' + background + '"]') : null;
		if (selected) {
			selected.classList.add('selected');
		}
	}

	function updateBackgroundImagePreview(url) {
		if (!bgImagePreview) return;

		if (url) {
			bgImagePreview.style.backgroundImage = 'url("' + String(url).replace(/"/g, '\\"') + '")';
		} else {
			bgImagePreview.style.backgroundImage = '';
		}
	}

	function isCustomCssBackground() {
		return myAppsConfig.background === 'custom' && !!myAppsConfig.customBackground && !myAppsConfig.backgroundImageUrl;
	}

	function updateCustomCssBackgroundOption() {
		var css = isCustomCssBackground() ? myAppsConfig.customBackground : '';

		if (bgCustomCssSection) {
			bgCustomCssSection.hidden = !css;
		}
		if (bgCustomCssPreview) {
			bgCustomCssPreview.style.background = css || '';
		}
	}

	function setBackgroundLoading(isLoading) {
		if (bgPicker) {
			bgPicker.classList.toggle('is-loading', !!isLoading);
		}
		if (bgUrlInput) {
			bgUrlInput.disabled = !!isLoading;
		}
	}

	function setBgUrlFormVisible(isVisible) {
		if (!bgUrlForm) return;

		bgUrlForm.hidden = !isVisible;
		if (bgUrlToggle) {
			bgUrlToggle.classList.toggle('is-active', !!isVisible);
			bgUrlToggle.setAttribute('aria-expanded', isVisible ? 'true' : 'false');
		}
		if (!isVisible && bgUrlInput) {
			bgUrlInput.value = '';
		}
	}

	function clearWallpaperHintStorage() {
		try {
			localStorage.removeItem(WALLPAPER_HINT_DISMISSED_KEY);
			localStorage.removeItem(WALLPAPER_HINT_ELIGIBLE_KEY);
			localStorage.removeItem(WALLPAPER_SHUFFLE_BAG_KEY);
		} catch (e) {}
	}

	function resetBackgroundDemo() {
		var formData = new FormData();
		formData.append('action', 'my_apps_reset_background');
		formData.append('nonce', myAppsConfig.nonce);

		setBackgroundLoading(true);

		return fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (!data || !data.success) {
				throw new Error((data && data.data) || 'Error resetting background');
			}

			clearWallpaperHintStorage();
			applyBackgroundPayload(data.data);
			myAppsConfig.hasCustomizedWallpaper = false;
			closeBgPicker();

			return initWallpaperHint();
		})
		.catch(function(error) {
			showToast(error.message || 'Error resetting background');
			return false;
		})
		.finally(function() {
			setBackgroundLoading(false);
		});
	}

	function reloadBackground(data) {
		var fallbackPayload = normalizeBackgroundPayload(data, 4);

		return fetchBackgroundPayload()
			.then(function(payload) {
				applyBackgroundPayload(payload);
				return payload;
			})
			.catch(function() {
				if (fallbackPayload) {
					applyBackgroundPayload(fallbackPayload);
				}
				return fallbackPayload;
			});
	}

	function exposePublicApi() {
		if (!window.MyApps || (typeof window.MyApps !== 'object' && typeof window.MyApps !== 'function')) {
			window.MyApps = {};
		}
		window.MyApps.reloadBackground = reloadBackground;
		window.MyApps.resetBackgroundDemo = resetBackgroundDemo;
		window.MyApps.reloadApps = reloadApps;
		window.MyApps.reloadCustomization = reloadApps;
	}

	function fetchBackgroundPayload() {
		var formData = new FormData();
		formData.append('action', 'my_apps_get_background');
		formData.append('nonce', myAppsConfig.nonce);

		return fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data && data.success) {
				return data.data;
			}
			throw new Error((data && data.data) || 'Error loading background');
		});
	}

	function normalizeBackgroundPayload(value, depth) {
		var keys = ['result', 'output', 'data', 'response', 'body', 'payload'];
		var parsed;
		var i;
		var found;

		if (!value || depth < 0) return null;

		if (typeof value === 'string') {
			try {
				parsed = JSON.parse(value);
			} catch (e) {
				return null;
			}
			return normalizeBackgroundPayload(parsed, depth - 1);
		}

		if (typeof value !== 'object') return null;

		if (value.background && typeof value.background === 'object' && !Array.isArray(value.background)) {
			return normalizeBackgroundPayload(value.background, depth - 1);
		}

		if (typeof value.slug === 'string') {
			return value;
		}

		for (i = 0; i < keys.length; i++) {
			if (Object.prototype.hasOwnProperty.call(value, keys[i])) {
				found = normalizeBackgroundPayload(value[keys[i]], depth - 1);
				if (found) return found;
			}
		}

		return null;
	}

	function applyBackgroundPayload(data) {
		data = normalizeBackgroundPayload(data, 4);

		if (!data || typeof data.slug !== 'string') {
			return;
		}

		body.className = body.className.replace(/bg-[\w-]+/g, '').trim();
		body.style.background = '';
		if (data.slug) {
			body.classList.add('bg-' + data.slug);
		}

		if (data.slug === 'custom' && data.custom) {
			body.style.background = data.custom;
		}

		myAppsConfig.background = data.slug;
		myAppsConfig.customBackground = data.custom || '';
		myAppsConfig.backgroundImageUrl = data.image_url || '';
		myAppsConfig.backgroundAttachmentId = data.attachment_id || 0;

		updateBackgroundSelection(data.slug);
		updateBackgroundImagePreview(myAppsConfig.backgroundImageUrl);
		updateWallpaperHintCopy();
	}

	function getCurrentBackgroundPayload() {
		return {
			slug: myAppsConfig.background || '',
			custom: myAppsConfig.customBackground || '',
			image_url: myAppsConfig.backgroundImageUrl || '',
			attachment_id: myAppsConfig.backgroundAttachmentId || 0
		};
	}

	function saveBackground(value, options) {
		options = options || {};

		var formData = new FormData();
		formData.append('action', 'my_apps_save_background');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('background', value);

		setBackgroundLoading(true);

		return fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				applyBackgroundPayload(data.data);
				if (options.closePicker !== false) {
					closeBgPicker();
				}
				return true;
			}

			if (!options.silent) {
				alert((data && data.data) || 'Error saving background');
			}
			return false;
		})
		.catch(function() {
			if (!options.silent) {
				alert('Network error');
			}
			return false;
		})
		.finally(function() {
			setBackgroundLoading(false);
		});
	}

	function getI18n(key, fallback) {
		return (myAppsConfig.i18n && myAppsConfig.i18n[key]) || fallback;
	}

	function getWallpaperPalette() {
		if (!bgPicker) return [];

		return Array.prototype.slice.call(bgPicker.querySelectorAll('.bg-option[data-bg]')).map(function(option) {
			return {
				slug: option.dataset.bg,
				name: option.getAttribute('title') || ''
			};
		}).filter(function(item) {
			return !!item.slug;
		});
	}

	function getCurrentWallpaperSlug() {
		if (myAppsConfig.background) {
			return myAppsConfig.background;
		}

		var currentBg = body.className.match(/bg-[\w-]+/);
		return currentBg ? currentBg[0].replace('bg-', '') : '';
	}

	function getWallpaperPaletteItem(slug) {
		var palette = getWallpaperPalette();
		var i;

		for (i = 0; i < palette.length; i++) {
			if (palette[i].slug === slug) {
				return palette[i];
			}
		}

		return null;
	}

	function getWallpaperPaletteSlugs(palette) {
		return palette.map(function(item) {
			return item.slug;
		});
	}

	function getWallpaperPaletteSignature(slugs) {
		return slugs.join('|');
	}

	function readWallpaperShuffleBag(paletteSlugs) {
		var stored;
		var parsed;
		var bag;
		var paletteSignature = getWallpaperPaletteSignature(paletteSlugs);
		var validSlugs = {};
		var seenSlugs = {};

		paletteSlugs.forEach(function(slug) {
			validSlugs[slug] = true;
		});

		try {
			stored = localStorage.getItem(WALLPAPER_SHUFFLE_BAG_KEY);
			parsed = stored ? JSON.parse(stored) : null;
		} catch (e) {
			return [];
		}

		if (!parsed || parsed.palette !== paletteSignature || !Array.isArray(parsed.bag)) {
			return [];
		}

		bag = parsed.bag.filter(function(slug) {
			if (!validSlugs[slug] || seenSlugs[slug]) {
				return false;
			}
			seenSlugs[slug] = true;
			return true;
		});

		return bag;
	}

	function writeWallpaperShuffleBag(paletteSlugs, bag) {
		try {
			localStorage.setItem(WALLPAPER_SHUFFLE_BAG_KEY, JSON.stringify({
				palette: getWallpaperPaletteSignature(paletteSlugs),
				bag: bag
			}));
		} catch (e) {}
	}

	function shuffleWallpaperSlugs(slugs) {
		var shuffled = slugs.slice();
		var i;
		var j;
		var tmp;

		for (i = shuffled.length - 1; i > 0; i--) {
			j = Math.floor(Math.random() * (i + 1));
			tmp = shuffled[i];
			shuffled[i] = shuffled[j];
			shuffled[j] = tmp;
		}

		return shuffled;
	}

	function pickWallpaperShuffleEntry(currentSlug) {
		var paletteSlugs = getWallpaperPaletteSlugs(getWallpaperPalette());
		var bag = readWallpaperShuffleBag(paletteSlugs).filter(function(slug) {
			return slug !== currentSlug;
		});
		var choices;
		var nextSlug;

		if (!bag.length) {
			choices = paletteSlugs.filter(function(slug) {
				return slug !== currentSlug;
			});
			if (!choices.length) return null;
			bag = shuffleWallpaperSlugs(choices);
		}

		nextSlug = bag.shift();
		if (!nextSlug) return null;

		return {
			slug: nextSlug,
			paletteSlugs: paletteSlugs,
			bag: bag
		};
	}

	function updateWallpaperHintCopy() {
		if (!wallpaperHint || !wallpaperHintText || !wallpaperHintButton) return;

		var item = getWallpaperPaletteItem(getCurrentWallpaperSlug());
		var namedPrompt = getI18n('wallpaperNamedPrompt', 'This wallpaper is %s.');
		wallpaperHintText.textContent = item && item.name
			? namedPrompt.replace('%s', item.name)
			: getI18n('wallpaperPrompt', 'Not feeling this?');
		wallpaperHintButton.textContent = getI18n('wallpaperTryAnother', 'Try another.');
	}

	function dismissWallpaperHint() {
		if (!wallpaperHint) return;

		markWallpaperHintDismissed();
		setWallpaperHintCloseVisible(false);
		wallpaperHint.hidden = true;
	}

	function markWallpaperHintDismissed() {
		localStorage.wallpaperHintDismissed = '1';
		localStorage.setItem(WALLPAPER_HINT_DISMISSED_KEY, '1');
	}

	function bindWallpaperHintButton() {
		if (!wallpaperHintButton || isWallpaperHintBound) return;

		wallpaperHintButton.addEventListener('click', function() {
			randomizeWallpaperHint();
		});
		isWallpaperHintBound = true;
	}

	function bindWallpaperHintClose() {
		if (!wallpaperHintClose || isWallpaperHintCloseBound) return;

		wallpaperHintClose.addEventListener('click', dismissWallpaperHint);
		isWallpaperHintCloseBound = true;
	}

	function setWallpaperHintCloseVisible(isVisible) {
		if (!wallpaperHintClose) return;

		wallpaperHintClose.hidden = !isVisible;
	}

	function shouldShowWallpaperHint() {
		if (!wallpaperHint || !wallpaperHintButton || !bgPicker) return false;
		if (localStorage.getItem(WALLPAPER_HINT_DISMISSED_KEY) === '1') return false;

		if (localStorage.getItem(WALLPAPER_HINT_ELIGIBLE_KEY) === '1') {
			return true;
		}

		return !myAppsConfig.hasCustomizedWallpaper && !myAppsConfig.background;
	}

	function showWallpaperHint(options) {
		options = options || {};
		if (!wallpaperHint || !wallpaperHintButton || !bgPicker) return false;

		bindWallpaperHintButton();
		if (options.showClose) {
			bindWallpaperHintClose();
		}
		setWallpaperHintCloseVisible(!!options.showClose);
		updateWallpaperHintCopy();
		wallpaperHint.hidden = false;
		return true;
	}

	function hideWallpaperHint() {
		if (!wallpaperHint) return;

		setWallpaperHintCloseVisible(false);
		wallpaperHint.hidden = true;
	}

	function randomizeWallpaperHint(options) {
		options = options || {};

		var selection = pickWallpaperShuffleEntry(getCurrentWallpaperSlug());
		var previousBackground;
		if (!selection) return Promise.resolve(false);

		if (wallpaperHintButton) {
			wallpaperHintButton.disabled = true;
		}

		previousBackground = getCurrentBackgroundPayload();
		applyBackgroundPayload({ slug: selection.slug });

		return saveBackground(selection.slug, {
			closePicker: false,
			silent: !!options.silent
		}).then(function(saved) {
			if (saved) {
				writeWallpaperShuffleBag(selection.paletteSlugs, selection.bag);
			} else {
				applyBackgroundPayload(previousBackground);
			}
			return saved;
		}).finally(function() {
			if (wallpaperHintButton) {
				wallpaperHintButton.disabled = false;
			}
		});
	}

	function initWallpaperHint() {
		if (!shouldShowWallpaperHint()) return Promise.resolve(false);

		localStorage.setItem(WALLPAPER_HINT_ELIGIBLE_KEY, '1');
		showWallpaperHint({ showClose: true });

		if (!myAppsConfig.background) {
			return randomizeWallpaperHint({ silent: true });
		}

		return Promise.resolve(true);
	}

	function fetchCustomizationPayload() {
		var formData = new FormData();
		formData.append('action', 'my_apps_get_customization');
		formData.append('nonce', myAppsConfig.nonce);

		return fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data && data.success) {
				return data.data;
			}
			throw new Error((data && data.data) || 'Error loading launcher customization');
		});
	}

	function normalizeCustomizationPayload(value, depth) {
		var keys = ['result', 'output', 'data', 'response', 'body', 'payload'];
		var parsed;
		var found;
		var i;

		if (!value || depth < 0) return null;

		if (typeof value === 'string') {
			try {
				parsed = JSON.parse(value);
			} catch (e) {
				return null;
			}
			return normalizeCustomizationPayload(parsed, depth - 1);
		}

		if (typeof value !== 'object') return null;

		if (value.apps && typeof value.apps === 'object' && !Array.isArray(value.apps) && Array.isArray(value.visible_ordered)) {
			return value;
		}

		for (i = 0; i < keys.length; i++) {
			if (Object.prototype.hasOwnProperty.call(value, keys[i])) {
				found = normalizeCustomizationPayload(value[keys[i]], depth - 1);
				if (found) return found;
			}
		}

		return null;
	}

	function appFromCustomizationItem(slug, item) {
		item = item || {};

		var app = {
			slug: slug || '',
			name: item.name || slug || '',
			url: item.url || '',
			hidden: !!item.hidden,
			deletable: !!item.deletable,
			icon_customized: !!item.icon_customized
		};
		var icon = item.icon || {};
		var style = iconStyleFields(icon);
		if (style.icon_background) app.icon_background = style.icon_background;
		if (style.icon_color) app.icon_color = style.icon_color;
		if (style.icon_shadow !== undefined) app.icon_shadow = style.icon_shadow;

		if (icon.type === 'icon_url') {
			app.icon_url = icon.value || '';
		} else if (icon.type === 'dashicon') {
			app.dashicon = icon.value || '';
		} else if (icon.type === 'emoji') {
			app.emoji = icon.value || '';
		} else if (icon.type === 'gradient') {
			app.gradient = icon.value || '';
		} else if (icon.type === 'letter') {
			app.letter_icon = {
				letters: icon.value || '?',
				background: icon.background || '#888'
			};
		}

		return app;
	}

	function appsFromCustomizationPayload(data) {
		var appMap = data.apps || {};
		var visibleOrdered = Array.isArray(data.visible_ordered) ? data.visible_ordered : [];
		var seen = {};
		var apps = [];

		function addApp(slug) {
			slug = slug === null || typeof slug === 'undefined' ? '' : String(slug);
			if (!slug || seen[slug] || !Object.prototype.hasOwnProperty.call(appMap, slug)) {
				return;
			}
			seen[slug] = true;
			apps.push(appFromCustomizationItem(slug, appMap[slug]));
		}

		visibleOrdered.forEach(addApp);
		Object.keys(appMap).forEach(addApp);

		return apps;
	}

	function createHiddenAppRow(app) {
		var row = document.createElement('div');
		row.className = 'hidden-app-row';

		var item = document.createElement('button');
		item.type = 'button';
		item.className = 'hidden-app-item';
		item.dataset.slug = app.slug;

		var icon = document.createElement('span');
		icon.className = 'hidden-app-icon';
		appendAppIconGraphic(icon, app, { inline: true, small: true, alt: '' });
		item.appendChild(icon);

		var name = document.createElement('span');
		name.className = 'hidden-app-name';
		name.textContent = app.name;
		item.appendChild(name);

		var restore = document.createElement('span');
		restore.className = 'restore-icon';
		restore.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>';
		item.appendChild(restore);
		row.appendChild(item);

		if (app.deletable) {
			var deleteBtn = document.createElement('button');
			deleteBtn.type = 'button';
			deleteBtn.className = 'hidden-app-delete';
			deleteBtn.dataset.slug = app.slug;
			deleteBtn.title = 'Delete';
			deleteBtn.setAttribute('aria-label', 'Delete');
			deleteBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>';
			row.appendChild(deleteBtn);
		}

		return row;
	}

	function applyCustomizationPayload(data) {
		data = normalizeCustomizationPayload(data, 4);
		if (!data || !data.apps || typeof data.apps !== 'object' || Array.isArray(data.apps) || !Array.isArray(data.visible_ordered)) {
			return;
		}

		if (widgetArea && typeof data.widgets_html === 'string') {
			widgetArea.innerHTML = data.widgets_html;
			initWidgetSorting();
		}
		var apps = appsFromCustomizationPayload(data);
		myAppsConfig.appUrls = apps.map(function(app) {
			return normalizeAppUrl(app.url);
		}).filter(Boolean);
		myAppsConfig.deletableSlugs = apps.filter(function(app) {
			return app.deletable;
		}).map(function(app) {
			return app.slug;
		});

		if (data.background) {
			applyBackgroundPayload(data);
		}

		if (container) {
			container.querySelectorAll('.app-icon:not(.add-app-btn)').forEach(function(el) {
				el.remove();
			});

			var addBtn = container.querySelector('.add-app-btn');
			apps.forEach(function(app) {
				if (app.hidden) return;
				var appEl = createAppElement(app);
				if (addBtn) {
					container.insertBefore(appEl, addBtn);
				} else {
					container.appendChild(appEl);
				}
			});
			updateLauncherView();
		}

		if (hiddenAppsList) {
			hiddenAppsList.innerHTML = '';
			var hidden = apps.filter(function(app) {
				return app.hidden;
			});
			if (hidden.length) {
				hidden.forEach(function(app) {
					hiddenAppsList.appendChild(createHiddenAppRow(app));
				});
			} else {
				var noApps = document.createElement('div');
				noApps.className = 'no-hidden-apps';
				noApps.textContent = 'No hidden apps';
				hiddenAppsList.appendChild(noApps);
			}
			updateHiddenCount();
		}
	}

	function reloadApps(data) {
		var fallbackPayload = normalizeCustomizationPayload(data, 4);

		return fetchCustomizationPayload()
			.then(function(payload) {
				applyCustomizationPayload(payload);
				syncTileUpdateButtons();
				return payload;
			})
			.catch(function() {
				if (fallbackPayload) {
					applyCustomizationPayload(fallbackPayload);
				}
				return fallbackPayload;
			});
	}

	function handleBgSelect(e) {
		var option = e.target.closest('.bg-option');
		if (!option) return;

		saveBackground(option.dataset.bg, { closePicker: false });
	}

	function handleBgMediaSelect(e) {
		e.preventDefault();
		e.stopPropagation();

		if (!window.wp || !window.wp.media) {
			alert('Media library is unavailable');
			return;
		}

		if (!bgMediaFrame) {
			bgMediaFrame = window.wp.media({
				title: 'Background Image',
				button: {
					text: 'Set Background'
				},
				library: {
					type: 'image'
				},
				multiple: false
			});

			bgMediaFrame.on('select', function() {
				var attachment = bgMediaFrame.state().get('selection').first();
				if (!attachment) return;

				attachment = attachment.toJSON();
				if (attachment && attachment.id) {
					saveBackground(String(attachment.id));
				}
			});
		}

		bgMediaFrame.open();
	}

	function handleBgUrlToggle(e) {
		e.preventDefault();
		e.stopPropagation();

		var shouldShow = !bgUrlForm || bgUrlForm.hidden;
		setBgUrlFormVisible(shouldShow);
		if (shouldShow && bgUrlInput) {
			bgUrlInput.focus();
		}
	}

	function handleBgUrlSubmit(e) {
		e.preventDefault();
		e.stopPropagation();

		var url = bgUrlInput ? bgUrlInput.value.trim() : '';
		if (!url) return;

		saveBackground(url).then(function(saved) {
			if (saved && bgUrlInput) {
				bgUrlInput.value = '';
			}
		});
	}

	var DISPLAY_KEYS = ['layout', 'icon_size', 'spacing', 'grid_columns', 'widget_placement', 'widget_flow_placement', 'widget_search_placement', 'widget_fade', 'mobile_widgets_first', 'pagination'];

	function loadDisplaySettings() {
		var out = {};
		DISPLAY_KEYS.forEach(function(k) {
			var v = localStorage.getItem('my_apps_' + k);
			if (v !== null) out[k] = v;
		});
		return out;
	}

	var displaySettings = loadDisplaySettings();

	function saveDisplay(key, value) {
		displaySettings[key] = value;
		localStorage.setItem('my_apps_' + key, value);
	}

	// The list layout became the search launcher; carry stored preferences over.
	if (displaySettings.layout === 'list') {
		saveDisplay('layout', 'search');
	}

	function setLayout(mode, options) {
		if (mode !== 'grid' && mode !== 'search') {
			mode = 'flow';
		}
		saveDisplay('layout', mode);
		if (container) {
			container.classList.toggle('layout-grid', mode === 'grid');
			container.classList.toggle('layout-search', mode === 'search');
		}
		if (mode !== 'search') {
			setSearchQuery('');
		}
		if (searchBar) {
			searchBar.hidden = mode !== 'search';
		}
		updateLauncherView();
		updateLayoutButtons();
		if (mode === 'search' && options && options.focusSearch && launcherSearchInput) {
			launcherSearchInput.focus();
		}
	}

	function applyGridColumns(cols) {
		if (!container) return;
		container.style.setProperty('--grid-columns', cols);
		schedulePageResize();
		positionWidgets();
	}

	function updateLayoutButtons() {
		if (!settingsDropdown) return;
		var mode = displaySettings.layout || 'flow';
		settingsDropdown.querySelectorAll('.settings-dropdown-item').forEach(function(item) {
			if (item.dataset.action === 'layout-flow') {
				item.classList.toggle('active', mode === 'flow');
			} else if (item.dataset.action === 'layout-grid') {
				item.classList.toggle('active', mode === 'grid');
			} else if (item.dataset.action === 'layout-search') {
				item.classList.toggle('active', mode === 'search');
			}
		});
		var gridOnly = document.getElementById('settings-grid-only');
		if (gridOnly) {
			gridOnly.style.display = mode === 'grid' ? 'block' : 'none';
		}
	}

	function applyAppSize(size) {
		if (!container) return;
		container.style.setProperty('--app-size', size + 'px');
		schedulePageResize();
		positionWidgets();
	}

	function applySpacing(gap) {
		if (!container) return;
		container.style.setProperty('--app-gap', gap + 'px');
		schedulePageResize();
		positionWidgets();
	}

	// ── Search launcher ──────────────────────────────────────
	//
	// The search layout keeps every app in the DOM and only decides what is
	// visible: with an empty query that is the pinned apps, otherwise the apps
	// matching the query, ordered by how well they match.

	var searchBar = document.getElementById('launcher-search');
	var launcherSearchInput = document.getElementById('launcher-search-input');
	var launcherSearchClear = document.getElementById('launcher-search-clear');
	var launcherSearchEmpty = document.getElementById('launcher-search-empty');
	var pinnedSlugs = (typeof myAppsConfig !== 'undefined' && Array.isArray(myAppsConfig.pinnedSlugs))
		? myAppsConfig.pinnedSlugs.slice()
		: [];
	// Slug → { app, plugin } descriptions, so a rebuilt tile keeps its text.
	var appDescriptions = (typeof myAppsConfig !== 'undefined' && myAppsConfig.appDescriptions)
		? myAppsConfig.appDescriptions
		: {};
	var DESCRIPTION_MIN_QUERY = 3;

	// The app's own description describes the icon, the plugin's describes
	// everything the plugin does, so only the former is worth showing.
	function appDisplayDescription(slug) {
		var entry = appDescriptions[slug];
		if (!entry) return '';
		return entry.app || entry.plugin || '';
	}

	// Search sees both, because either one can be where the word you remember is.
	function appSearchDescription(slug) {
		var entry = appDescriptions[slug];
		if (!entry) return '';
		return ((entry.app || '') + ' ' + (entry.plugin || '')).trim().toLowerCase();
	}
	var searchQuery = '';
	var searchMatches = [];
	var searchSelection = -1;

	function isSearchLayout() {
		return (displaySettings.layout || 'flow') === 'search';
	}

	function isPinnedSlug(slug) {
		return !!slug && pinnedSlugs.indexOf(slug) !== -1;
	}

	function pinLabel(pinned) {
		return pinned ? __( 'Unpin from home', 'my-apps' ) : __( 'Pin to home', 'my-apps' );
	}

	function updatePinState(appEl) {
		if (!appEl || appEl.classList.contains('add-app-btn')) return;

		var pinned = isPinnedSlug(appEl.dataset.slug);
		if (pinned) {
			appEl.dataset.pinned = '1';
		} else {
			delete appEl.dataset.pinned;
		}

		var pinBtn = appEl.querySelector('.pin-btn');
		if (pinBtn) {
			pinBtn.title = pinLabel(pinned);
			pinBtn.setAttribute('aria-pressed', pinned ? 'true' : 'false');
		}
	}

	function setPinned(slug, pinned) {
		if (!slug) return;

		var index = pinnedSlugs.indexOf(slug);
		if (pinned && index === -1) {
			pinnedSlugs.push(slug);
		} else if (!pinned && index !== -1) {
			pinnedSlugs.splice(index, 1);
		} else {
			return;
		}

		if (container) {
			container.querySelectorAll('.app-icon[data-slug]').forEach(function(appEl) {
				if (appEl.dataset.slug === slug) {
					updatePinState(appEl);
				}
			});
		}

		updateLauncherView();
		savePinned(slug, pinned);
	}

	function savePinned(slug, pinned) {
		var formData = new FormData();
		formData.append('action', 'my_apps_pin');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);
		formData.append('pinned', pinned ? '1' : '0');

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		});
	}

	// Lower is a better match; -1 means the app does not match at all. Slugs
	// only count as a prefix — matching them anywhere pulls in apps whose name
	// has nothing to do with what was typed. Descriptions are prose, so they
	// match at word starts only, and not at all for a query short enough to
	// appear inside most sentences.
	function searchRank(name, slug, description, query) {
		if (name.indexOf(query) === 0) return 0;
		if (slug.indexOf(query) === 0) return 1;
		if (name.indexOf(' ' + query) !== -1) return 2;
		if (name.indexOf(query) !== -1) return 3;
		if (
			description &&
			query.length >= DESCRIPTION_MIN_QUERY &&
			(description.indexOf(query) === 0 || description.indexOf(' ' + query) !== -1)
		) {
			return 4;
		}
		return -1;
	}

	function setSearchQuery(value) {
		searchQuery = value || '';
		if (launcherSearchInput && launcherSearchInput.value !== searchQuery) {
			launcherSearchInput.value = searchQuery;
		}
		if (launcherSearchClear) {
			launcherSearchClear.hidden = '' === searchQuery;
		}
	}

	function updateSearchSelection() {
		searchMatches.forEach(function(appEl, index) {
			appEl.classList.toggle('search-active', index === searchSelection);
		});
	}

	function moveSearchSelection(delta) {
		if (!searchMatches.length) return;
		var next = searchSelection + delta;
		if (next < 0) next = searchMatches.length - 1;
		if (next >= searchMatches.length) next = 0;
		searchSelection = next;
		if (pageViewport) {
			var section = searchMatches[next].closest('.launcher-app-page');
			if (section) showLauncherPage(pageSections.indexOf(section), true);
		}
		updateSearchSelection();
		if (searchMatches[searchSelection].scrollIntoView) {
			searchMatches[searchSelection].scrollIntoView({ block: 'nearest' });
		}
	}

	function updateSearchEmptyState(query, hasPinned) {
		if (!launcherSearchEmpty) return;

		if (searchMatches.length) {
			launcherSearchEmpty.hidden = true;
			launcherSearchEmpty.textContent = '';
			return;
		}

		if (query) {
			launcherSearchEmpty.textContent = sprintf(
				t('noAppsMatch', __( 'No apps match “%s”.', 'my-apps' )),
				query
			);
		} else if (!hasPinned) {
			launcherSearchEmpty.textContent = t(
				'noPinnedApps',
				__( 'Start typing to find an app, or pin the ones you use most to keep them here.', 'my-apps' )
			);
		} else {
			launcherSearchEmpty.textContent = '';
		}

		launcherSearchEmpty.hidden = '' === launcherSearchEmpty.textContent;
	}

	var appPage = 0;
	var appPageSignature = '';
	var appPagination;
	var pageViewport;
	var pageTrack;
	var pageSections = [];
	var widgetHome;

	function restoreLauncherPages() {
		if (!pageViewport) return;
		// Restore direct children before editing, sorting, or rebuilding the view.
		if (widgetHome && widgetArea) widgetHome.after(widgetArea);
		Array.from(container.querySelectorAll('.launcher-app-page')).forEach(function(page) {
			while (page.firstChild) container.insertBefore(page.firstChild, page);
			page.remove();
		});
		pageViewport.before(container);
		pageViewport.remove();
		pageViewport = null;
		pageSections = [];
		container.classList.remove('paged-apps');
		if (appPagination) appPagination.hidden = true;
	}

	var pageResizeFrame;
	function schedulePageResize() {
		if (pageResizeFrame || (!pageViewport && (displaySettings.pagination !== '1' || !window.matchMedia('(max-width: 600px)').matches))) return;
		pageResizeFrame = requestAnimationFrame(function() {
			pageResizeFrame = null;
			updateAppPagination();
		});
	}
	window.addEventListener('resize', schedulePageResize);
	if (window.visualViewport) window.visualViewport.addEventListener('resize', schedulePageResize);
	if (window.ResizeObserver) {
		var pageLayoutObserver = new ResizeObserver(schedulePageResize);
		['.launcher-toolbar', '#greeting', '#launcher-search'].forEach(function(selector) {
			var element = document.querySelector(selector);
			if (element) pageLayoutObserver.observe(element);
		});
	}
	if (document.fonts) document.fonts.ready.then(schedulePageResize);

	function showLauncherPage(index, smooth) {
		if (!pageViewport) return;
		appPage = Math.max(0, Math.min(index, pageSections.length - 1));
		pageViewport.scrollTo({ left: appPage * pageViewport.clientWidth, behavior: smooth ? 'smooth' : 'instant' });
		updatePageDots();
	}

	function updatePageDots() {
		if (!appPagination) return;
		Array.from(appPagination.children).forEach(function(dot, index) {
			dot.setAttribute('aria-current', index === appPage ? 'page' : 'false');
		});
	}

	function updateAppPagination() {
		if (!window.matchMedia('(max-width: 600px)').matches || displaySettings.pagination !== '1' || isEditMode || container.classList.contains('searching')) {
			restoreLauncherPages();
			positionWidgets();
			return;
		}
		var anchor = pageSections[appPage];
		var anchorApp = anchor && anchor.querySelector('.app-icon');
		var wasWidgetPage = anchor && anchor.classList.contains('launcher-widget-page');
		restoreLauncherPages();
		var apps = Array.from(container.querySelectorAll('.app-icon:not(.add-app-btn):not(.search-hidden)'));
		var signature = apps.map(function(app) { return app.dataset.slug; }).join('|');
		if (signature !== appPageSignature) appPage = 0;
		appPageSignature = signature;
		if (!widgetHome && widgetArea) {
			widgetHome = document.createComment('Widget home');
			widgetArea.before(widgetHome);
		}
		pageViewport = document.createElement('div');
		pageViewport.className = 'launcher-page-viewport';
		pageViewport.setAttribute('aria-label', __( 'Home screen pages', 'my-apps' ));
		pageTrack = document.createElement('div');
		pageTrack.className = 'launcher-page-track';
		container.before(pageViewport);
		pageViewport.append(pageTrack);
		pageTrack.append(container);
		container.classList.add('paged-apps');
		var add = container.querySelector('.add-app-btn');
		// Measure real tiles, including wrapped labels, in the paged layout.
		var probe = document.createElement('section');
		probe.className = 'launcher-app-page';
		container.insertBefore(probe, add);
		apps.forEach(function(app) { probe.append(app); });
		var pageStyle = getComputedStyle(probe);
		var gap = parseFloat(pageStyle.columnGap) || 0;
		var paddingX = parseFloat(pageStyle.paddingLeft) + parseFloat(pageStyle.paddingRight);
		var paddingY = parseFloat(pageStyle.paddingTop) + parseFloat(pageStyle.paddingBottom);
		var tileWidth = 1;
		var tileHeight = 1;
		apps.forEach(function(app) {
			tileWidth = Math.max(tileWidth, app.offsetWidth);
			tileHeight = Math.max(tileHeight, app.offsetHeight);
		});
		var viewport = window.visualViewport;
		var bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
		var bodyStyle = getComputedStyle(document.body);
		// Reserve the dots (32px plus margins) and the body's bottom padding.
		var height = Math.max(1, Math.floor(bottom - pageViewport.getBoundingClientRect().top - 56 - parseFloat(bodyStyle.paddingBottom)));
		pageViewport.style.height = height + 'px';
		var columns = Math.max(1, Math.floor((pageViewport.clientWidth - paddingX + gap) / (tileWidth + gap)));
		if (container.classList.contains('layout-grid')) columns = Math.min(columns, Number(displaySettings.grid_columns) || 6);
		var rows = Math.max(1, Math.floor((height - paddingY + gap) / (tileHeight + gap)));
		var capacity = columns * rows;
		container.style.setProperty('--page-columns', columns);
		container.style.setProperty('--page-row-height', tileHeight + 'px');
		apps.forEach(function(app) { container.insertBefore(app, probe); });
		probe.remove();
		for (var index = 0; index < Math.max(1, Math.ceil(apps.length / capacity)); index++) {
			var page = document.createElement('section');
			page.className = 'launcher-app-page';
			page.setAttribute('aria-label', __( 'Apps page', 'my-apps' ) + ' ' + (index + 1));
			container.insertBefore(page, add);
			apps.slice(index * capacity, (index + 1) * capacity).forEach(function(app) { page.append(app); });
			pageSections.push(page);
		}
		if (widgetArea && widgetArea.querySelector('[data-widget-id][data-enabled="1"]')) {
			var widgetPage = document.createElement('section');
			widgetPage.className = 'launcher-widget-page';
			widgetPage.setAttribute('aria-label', __( 'Widgets', 'my-apps' ));
			widgetPage.append(widgetArea);
			var first = window.matchMedia('(max-width: 600px)').matches && displaySettings.mobile_widgets_first === '1';
			if (first) { pageTrack.prepend(widgetPage); pageSections.unshift(widgetPage); }
			else { pageTrack.append(widgetPage); pageSections.push(widgetPage); }
		}
		if (!appPagination) {
			appPagination = document.createElement('nav');
			appPagination.className = 'app-pagination';
			appPagination.setAttribute('aria-label', __( 'Home screen pages', 'my-apps' ));
		}
		pageViewport.after(appPagination);
		appPagination.replaceChildren();
		appPagination.hidden = pageSections.length < 2;
		pageSections.forEach(function(page, index) {
			var dot = document.createElement('button');
			dot.type = 'button';
			dot.setAttribute('aria-label', page.getAttribute('aria-label'));
			dot.addEventListener('click', function() { showLauncherPage(index, true); });
			dot.addEventListener('keydown', function(event) {
				if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
				event.preventDefault();
				var next = Math.max(0, Math.min(index + (event.key === 'ArrowRight' ? 1 : -1), pageSections.length - 1));
				appPagination.children[next].focus();
				showLauncherPage(next, true);
			});
			appPagination.append(dot);
		});
		pageViewport.addEventListener('scroll', function() {
			if (!pageViewport || !pageViewport.clientWidth) return;
			appPage = Math.round(pageViewport.scrollLeft / pageViewport.clientWidth);
			updatePageDots();
		}, { passive: true });
		if (wasWidgetPage) {
			var widgetIndex = pageSections.findIndex(function(page) { return page.classList.contains('launcher-widget-page'); });
			if (widgetIndex !== -1) appPage = widgetIndex;
		} else if (anchorApp) {
			var anchorIndex = pageSections.indexOf(anchorApp.closest('.launcher-app-page'));
			if (anchorIndex !== -1) appPage = anchorIndex;
		}
		showLauncherPage(appPage, false);
	}

	function updateLauncherView() {
		if (!container) return;
		restoreLauncherPages();

		var apps = Array.prototype.slice.call(container.querySelectorAll('.app-icon:not(.add-app-btn)'));
		var addButton = container.querySelector('.add-app-btn');

		apps.forEach(updatePinState);
		positionWidgets();
		var visibleSlugs = new Set(apps.map(function(app) { return app.dataset.slug; }));
		document.querySelectorAll('[data-widget-app]').forEach(function(element) {
			element.hidden = !!element.dataset.widgetApp && !visibleSlugs.has(element.dataset.widgetApp);
		});
		updateWidgetControls();

		if (!isSearchLayout()) {
			container.classList.remove('searching');
			apps.forEach(function(appEl) {
				appEl.classList.remove('search-hidden', 'search-active');
				appEl.style.order = '';
			});
			if (addButton) {
				addButton.classList.remove('search-hidden');
				addButton.style.order = '';
			}
			searchMatches = [];
			searchSelection = -1;
			if (launcherSearchEmpty) {
				launcherSearchEmpty.hidden = true;
				launcherSearchEmpty.textContent = '';
			}
			updateAppPagination();
			return;
		}

		var query = searchQuery.trim().toLowerCase();
		// Edit mode shows every app so any of them can be pinned and dragged
		// into order; ranking is left alone so dragging lands where it looks.
		var showAll = !query && isEditMode;
		var ranked = [];
		var hasPinned = false;

		// Results read as a vertical list with descriptions; the pinned home
		// stays a row of icons.
		container.classList.toggle('searching', '' !== query);

		apps.forEach(function(appEl, index) {
			var titleEl = appEl.querySelector('.app-title');
			var name = (titleEl ? titleEl.textContent : '').toLowerCase();
			var slug = (appEl.dataset.slug || '').toLowerCase();
			var description = appSearchDescription(appEl.dataset.slug);
			var rank = -1;

			if (query) {
				rank = searchRank(name, slug, description, query);
			} else if (isPinnedSlug(appEl.dataset.slug)) {
				rank = 0;
				hasPinned = true;
			} else if (showAll) {
				rank = 0;
			}

			appEl.classList.toggle('search-hidden', rank === -1);
			appEl.classList.remove('search-active');
			appEl.style.order = (rank === -1 || showAll) ? '' : String((rank * 1000) + index);

			if (rank !== -1) {
				ranked.push({ el: appEl, rank: rank, index: index });
			}
		});

		if (addButton) {
			// The add tile belongs to the pinned home, not to a result list.
			addButton.classList.toggle('search-hidden', '' !== query);
			addButton.style.order = '';
		}

		searchMatches = ranked.sort(function(a, b) {
			return a.rank - b.rank || a.index - b.index;
		}).map(function(entry) {
			return entry.el;
		});
		searchSelection = query && searchMatches.length ? 0 : -1;

		updateSearchSelection();
		updateSearchEmptyState(query, hasPinned || showAll);
		updateAppPagination();
	}

	function openSearchSelection(newTab) {
		if (searchSelection < 0 || !searchMatches[searchSelection]) return;

		var appEl = searchMatches[searchSelection];
		var url = appEl.dataset.url;
		var slug = appEl.dataset.slug;

		if (slug === 'feedback' || url === '#my-apps-feedback') {
			openFeedbackModal();
			return;
		}
		if (newTab) {
			window.open(url, '_blank');
			return;
		}
		window.location.href = url;
	}

	function handleSearchKeydown(e) {
		switch (e.key) {
			case 'ArrowDown':
			case 'ArrowRight':
				if (!searchMatches.length) return;
				e.preventDefault();
				moveSearchSelection(1);
				break;
			case 'ArrowUp':
			case 'ArrowLeft':
				if (!searchMatches.length) return;
				e.preventDefault();
				moveSearchSelection(-1);
				break;
			case 'Enter':
				if (searchSelection < 0) return;
				e.preventDefault();
				openSearchSelection(e.metaKey || e.ctrlKey);
				break;
			case 'Escape':
				e.preventDefault();
				if (searchQuery) {
					setSearchQuery('');
					updateLauncherView();
				} else {
					launcherSearchInput.blur();
				}
				break;
		}
	}

	// Typing anywhere on the search home goes to the search field, the way a
	// desktop launcher behaves.
	function handleTypeToSearch(e) {
		if (!isSearchLayout() || !launcherSearchInput || isEditMode) return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		// Space scrolls the page; it is never how a search starts.
		if (!e.key || e.key.length !== 1 || ' ' === e.key) return;
		if (document.activeElement === launcherSearchInput) return;

		var active = document.activeElement;
		if (active && (active.isContentEditable || /^(input|textarea|select)$/i.test(active.tagName))) return;
		if (document.querySelector('.modal-overlay.active') || document.querySelector('dialog[open]')) return;

		launcherSearchInput.focus();
	}

	function handlePinClick(e) {
		var pinBtn = e.target.closest('.pin-btn');
		if (!pinBtn) return;

		e.preventDefault();
		e.stopPropagation();

		var appEl = pinBtn.closest('.app-icon');
		if (!appEl || !appEl.dataset.slug) return;

		setPinned(appEl.dataset.slug, !isPinnedSlug(appEl.dataset.slug));
	}

	if (launcherSearchInput) {
		launcherSearchInput.addEventListener('input', function() {
			setSearchQuery(launcherSearchInput.value);
			updateLauncherView();
		});
		launcherSearchInput.addEventListener('keydown', handleSearchKeydown);
		document.addEventListener('keydown', handleTypeToSearch);
	}

	if (launcherSearchClear) {
		launcherSearchClear.addEventListener('click', function() {
			setSearchQuery('');
			updateLauncherView();
			if (launcherSearchInput) launcherSearchInput.focus();
		});
	}

	// Restore settings on load
	(function() {
		if (!container) return;
		container.classList.toggle('layout-grid', displaySettings.layout === 'grid');
		container.classList.toggle('layout-search', displaySettings.layout === 'search');
		if (searchBar) {
			searchBar.hidden = displaySettings.layout !== 'search';
		}
		updateLauncherView();
		if (displaySettings.grid_columns) applyGridColumns(displaySettings.grid_columns);
		if (displaySettings.icon_size) applyAppSize(displaySettings.icon_size);
		if (displaySettings.spacing) applySpacing(displaySettings.spacing);
		applyWpAdminLinksPreference();
	})();

	function handleExport() {
		var formData = new FormData();
		formData.append('action', 'my_apps_export');
		formData.append('nonce', myAppsConfig.nonce);

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				var exportData = data.data;
				exportData.display = {
					layout: localStorage.getItem('my_apps_layout') || 'flow',
					icon_size: localStorage.getItem('my_apps_icon_size') || '60',
					spacing: localStorage.getItem('my_apps_spacing') || '16',
					grid_columns: localStorage.getItem('my_apps_grid_columns') || '6',
					widget_placement: displaySettings.widget_placement || 'icons',
					widget_flow_placement: displaySettings.widget_flow_placement || 'below',
					widget_search_placement: displaySettings.widget_search_placement || 'below',
					widget_fade: displaySettings.widget_fade || '0',
					mobile_widgets_first: displaySettings.mobile_widgets_first || '0',
					pagination: displaySettings.pagination || '0',
					custom_blueprints: localStorage.getItem(CUSTOM_BLUEPRINTS_KEY) || '{}'
				};
				var json = JSON.stringify(exportData, null, 2);
				var blob = new Blob([json], { type: 'application/json' });
				var url = URL.createObjectURL(blob);
				var a = document.createElement('a');
				a.href = url;
				a.download = 'my-apps-settings.json';
				a.click();
				URL.revokeObjectURL(url);
				showToast('Settings exported');
			}
		});
	}

	function handleImport() {
		var input = document.createElement('input');
		input.type = 'file';
		input.accept = '.json';
		input.addEventListener('change', function() {
			var file = input.files[0];
			if (!file) return;

			var reader = new FileReader();
			reader.onload = function(e) {
				var parsed;
				try {
					parsed = JSON.parse(e.target.result);
				} catch (err) {
					showToast('Invalid JSON file');
					return;
				}

				if (parsed && parsed.display && typeof parsed.display === 'object') {
					DISPLAY_KEYS.forEach(function(k) {
						if (parsed.display[k] !== undefined && parsed.display[k] !== null) {
							localStorage.setItem('my_apps_' + k, String(parsed.display[k]));
						}
					});
				}
				if (parsed && typeof parsed.custom_blueprints === 'string') {
					localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, parsed.custom_blueprints);
				}

				var formData = new FormData();
				formData.append('action', 'my_apps_import');
				formData.append('nonce', myAppsConfig.nonce);
				formData.append('data', e.target.result);

				fetch(myAppsConfig.ajaxUrl, {
					method: 'POST',
					body: formData
				})
				.then(function(res) { return res.json(); })
				.then(function(data) {
					if (data.success) {
						showToast('Settings imported');
						setTimeout(function() { window.location.reload(); }, 1000);
					} else {
						showToast('Import failed');
					}
				});
			};
			reader.readAsText(file);
		});
		input.click();
	}

	function enterEditMode() {
		isEditMode = true;
		body.classList.add('edit-mode');
		sortable.option('disabled', false);
		showWallpaperHint({ showClose: false });
		setSearchQuery('');
		updateLauncherView();
	}

	function exitEditMode() {
		var popup = document.getElementById('widget-popup');
		if (popup && popup.hidePopover) popup.hidePopover();
		if (widgetArea) {
			widgetArea.querySelectorAll('.widget-cog[aria-expanded="true"]').forEach(function(cog) {
				setWidgetSettingsOpen(cog.closest('article'), false);
			});
		}
		isEditMode = false;
		body.classList.remove('edit-mode');
		sortable.option('disabled', true);
		hideWallpaperHint();
		saveOrder();
		updateLauncherView();
	}

	function updateContextMenuActions(slug) {
		var canUpdate = !!getUpdateableApp(slug);
		var targetUrl = contextTarget && contextTarget.dataset ? contextTarget.dataset.url : '';
		var cachedBlueprintUpdate = isPlayground ? getLauncherBlueprintUpdateEntry(contextTarget) : null;
		var canDelete = isDeletableSlug(slug);
		var canUninstall = !!getUninstallableApp(slug);
		var pinBtn = contextMenu.querySelector('[data-action="pin"]');
		var updateBtn = contextMenu.querySelector('[data-action="update"]');
		var deleteBtn = contextMenu.querySelector('[data-action="delete"]');
		var uninstallBtn = contextMenu.querySelector('[data-action="uninstall"]');
		var updateSeparator = contextMenu.querySelector('.context-update-separator');
		var separator = contextMenu.querySelector('.context-delete-separator');

		if (pinBtn) {
			pinBtn.textContent = pinLabel(isPinnedSlug(slug));
		}
		if (updateBtn) {
			updateBtn.hidden = !canUpdate && !cachedBlueprintUpdate;
		}
		if (updateSeparator) {
			updateSeparator.hidden = !canUpdate && !cachedBlueprintUpdate;
		}
		if (deleteBtn) {
			deleteBtn.hidden = !canDelete;
		}
		if (uninstallBtn) {
			uninstallBtn.hidden = !canUninstall;
		}
		if (separator) {
			separator.hidden = !canDelete && !canUninstall;
		}

		if (isPlayground && !canUpdate && !cachedBlueprintUpdate && targetUrl) {
			findLauncherBlueprintUpdateEntry(contextTarget).then(function(entry) {
				if (
					!entry ||
					!contextTarget ||
					!contextTarget.dataset ||
					contextTarget.dataset.url !== targetUrl ||
					!contextMenu.classList.contains('active')
				) {
					return;
				}
				if (updateBtn) {
					updateBtn.hidden = false;
				}
				if (updateSeparator) {
					updateSeparator.hidden = false;
				}
				var menuHeight = 290 + (canDelete || canUninstall ? 90 : 0);
				var currentTop = parseInt(contextMenu.style.top, 10) || 8;
				contextMenu.style.top = Math.max(8, Math.min(currentTop, window.innerHeight - menuHeight)) + 'px';
			});
		}

		return 244 + (canUpdate || cachedBlueprintUpdate ? 46 : 0) + (canDelete || canUninstall ? 90 : 0);
	}

	function handleContextMenu(e) {
		if (e.ctrlKey) return;

		var appIcon = e.target.closest('.app-icon:not(.add-app-btn)');
		if (!appIcon) return;

		e.preventDefault();
		contextTarget = appIcon;
		var menuHeight = updateContextMenuActions(appIcon.dataset.slug);

		var x = Math.max(8, Math.min(e.clientX, window.innerWidth - 160));
		var y = Math.max(8, Math.min(e.clientY, window.innerHeight - menuHeight));

		contextMenu.style.left = x + 'px';
		contextMenu.style.top = y + 'px';
		contextMenu.classList.add('active');
	}

	function hideContextMenu() {
		contextMenu.classList.remove('active');
		contextTarget = null;
	}

	function handleContextAction(e) {
		var action = e.target.dataset.action;
		if (!action || !contextTarget) return;

		var url = contextTarget.dataset.url;
		var slug = contextTarget.dataset.slug;

		switch (action) {
			case 'open':
				if (slug === 'feedback' || url === '#my-apps-feedback') {
					openFeedbackModal();
					break;
				}
				window.location.href = url;
				break;
			case 'open-new':
				if (slug === 'feedback' || url === '#my-apps-feedback') {
					openFeedbackModal();
					break;
				}
				window.open(url, '_blank');
				break;
			case 'change-icon':
				openIconEditModal(contextTarget);
				break;
			case 'update':
				updateContextApp(contextTarget);
				break;
			case 'pin':
				setPinned(slug, !isPinnedSlug(slug));
				break;
			case 'hide':
				hideApp(slug, contextTarget);
				break;
			case 'move-front':
				container.insertBefore(contextTarget, container.firstChild);
				updateLauncherView();
				saveOrder();
				break;
			case 'delete':
				if (isDeletableSlug(slug)) {
					deleteApp(slug, { visibleApp: contextTarget });
				}
				break;
			case 'uninstall':
				if (getUninstallableApp(slug)) {
					uninstallPluginApp(slug, { visibleApp: contextTarget });
				}
				break;
		}

		hideContextMenu();
	}

	function handleHideClick(e) {
		if (!e.target.closest('.hide-btn')) return;
		e.preventDefault();
		e.stopPropagation();

		var appIcon = e.target.closest('.app-icon');
		var slug = appIcon.dataset.slug;
		hideApp(slug, appIcon);
	}

	function hideApp(slug, element) {
		var appName = element.querySelector('.app-title').textContent;
		var iconHtml = '';
		var img = element.querySelector('.app-link img');
		var dashicon = element.querySelector('.app-link .dashicons');
		var emoji = element.querySelector('.app-link .emoji');
		var letter = element.querySelector('.app-link .app-letter-icon');
		var gradient = element.querySelector('.app-link .app-gradient-icon');

		if (img) {
			iconHtml = '<img src="' + img.src + '" alt="">';
		} else if (dashicon) {
			var dashiconClone = dashicon.cloneNode(false);
			iconHtml = dashiconClone.outerHTML.replace(/^<div/i, '<span').replace(/<\/div>$/i, '</span>');
		} else if (emoji) {
			var emojiClone = emoji.cloneNode(true);
			iconHtml = emojiClone.outerHTML.replace(/^<div/i, '<span').replace(/<\/div>$/i, '</span>');
		} else if (letter) {
			var letterClone = letter.cloneNode(true);
			letterClone.classList.add('app-letter-icon-small');
			iconHtml = letterClone.outerHTML;
		} else if (gradient) {
			var gradientClone = gradient.cloneNode(true);
			gradientClone.classList.add('app-gradient-icon-small');
			iconHtml = gradientClone.outerHTML;
		}

		element.classList.add('hiding');
		setTimeout(function() {
			element.remove();
			updateLauncherView();
			saveHidden(slug);
			addToHiddenList(slug, appName, iconHtml);
		}, 300);
	}

	function addToHiddenList(slug, name, iconHtml) {
		var noApps = hiddenAppsList.querySelector('.no-hidden-apps');
		if (noApps) {
			noApps.remove();
		}

		var row = document.createElement('div');
		row.className = 'hidden-app-row';

		var item = document.createElement('button');
		item.type = 'button';
		item.className = 'hidden-app-item';
		item.dataset.slug = slug;

		item.innerHTML = '<span class="hidden-app-icon">' + iconHtml + '</span>' +
			'<span class="hidden-app-name">' + name + '</span>' +
			'<span class="restore-icon"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg></span>';

		row.appendChild(item);

		if (Array.isArray(myAppsConfig.deletableSlugs) && myAppsConfig.deletableSlugs.indexOf(slug) !== -1) {
			var deleteBtn = document.createElement('button');
			deleteBtn.type = 'button';
			deleteBtn.className = 'hidden-app-delete';
			deleteBtn.dataset.slug = slug;
			deleteBtn.title = 'Delete';
			deleteBtn.setAttribute('aria-label', 'Delete');
			deleteBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>';
			row.appendChild(deleteBtn);
		}

		hiddenAppsList.appendChild(row);
		updateHiddenCount();
	}

	function handleAppClick(e) {
		var link = e.target.closest('.app-link');
		if (!link) return;

		var appIcon = link.closest('.app-icon');
		if (
			appIcon &&
			!isEditMode &&
			(appIcon.dataset.slug === 'feedback' || appIcon.dataset.url === '#my-apps-feedback')
		) {
			e.preventDefault();
			openFeedbackModal();
			return;
		}

		if (isEditMode) {
			e.preventDefault();
		}
	}

	function resetAdminLinkView() {
		if (!adminMenuData) {
			loadAdminMenu();
		}
		if (adminMenuSearch) {
			adminMenuSearch.value = '';
			if (adminMenuData) {
				renderAdminMenuTree(adminMenuData);
			}
		}
	}

	function resetWebLinkForm() {
		addAppForm.reset();

		document.querySelectorAll('.icon-tab').forEach(function(t) {
			t.classList.remove('active');
		});
		document.querySelector('.icon-tab[data-type="emoji"]').classList.add('active');
		document.querySelectorAll('.icon-input').forEach(function(i) {
			i.classList.remove('active');
		});
		document.querySelector('.dashicon-picker-container').classList.remove('active');
		document.querySelector('.emoji-picker-container').classList.add('active');

		document.getElementById('app-emoji').value = '';
		document.getElementById('emoji-search').value = '';
		document.querySelectorAll('.emoji-option.selected').forEach(function(btn) {
			btn.classList.remove('selected');
		});

		document.getElementById('app-dashicon').value = '';
		document.getElementById('dashicon-search').value = '';
		document.querySelectorAll('.dashicon-option.selected').forEach(function(btn) {
			btn.classList.remove('selected');
		});

		updateIconPreview();
	}

	function handleIconTabSwitch(e) {
		var type = e.target.dataset.type;

		document.querySelectorAll('.icon-tab').forEach(function(t) {
			t.classList.remove('active');
		});
		e.target.classList.add('active');

		document.querySelectorAll('.icon-input').forEach(function(input) {
			input.classList.remove('active');
		});
		document.querySelector('.emoji-picker-container').classList.remove('active');
		document.querySelector('.dashicon-picker-container').classList.remove('active');

		if (type === 'emoji') {
			document.querySelector('.emoji-picker-container').classList.add('active');
			document.getElementById('emoji-search').focus();
		} else if (type === 'url') {
			var urlInput = document.getElementById('app-icon-url');
			urlInput.classList.add('active');
			urlInput.focus();
		} else if (type === 'dashicon') {
			document.querySelector('.dashicon-picker-container').classList.add('active');
			document.getElementById('dashicon-search').focus();
		}

		updateIconPreview();
	}

	function updateIconPreview() {
		var preview = document.getElementById('icon-preview');
		var emoji = document.getElementById('app-emoji').value;
		var iconUrl = document.getElementById('app-icon-url').value;
		var dashicon = document.getElementById('app-dashicon').value;

		var activeTab = document.querySelector('.icon-tab.active');
		var type = activeTab ? activeTab.dataset.type : 'emoji';

		while (preview.firstChild) {
			preview.removeChild(preview.firstChild);
		}
		preview.className = 'preview-box';

		if (type === 'emoji' && emoji) {
			preview.textContent = emoji;
			preview.classList.add('preview-emoji');
		} else if (type === 'url' && iconUrl) {
			var img = document.createElement('img');
			img.src = iconUrl;
			img.onerror = function() { preview.textContent = '?'; };
			preview.appendChild(img);
		} else if (type === 'dashicon' && dashicon) {
			var icon = document.createElement('span');
			var dashClass = dashicon.startsWith('dashicons-') ? dashicon : 'dashicons-' + dashicon;
			icon.className = 'dashicons ' + dashClass;
			preview.appendChild(icon);
			preview.classList.add('preview-dashicon');
		}
	}

	function handleAddApp(e) {
		e.preventDefault();

		var name = document.getElementById('app-name').value.trim();
		var url = document.getElementById('app-url').value.trim();
		var emoji = document.getElementById('app-emoji').value.trim();
		var iconUrl = document.getElementById('app-icon-url').value.trim();
		var dashicon = document.getElementById('app-dashicon').value.trim();

		var activeTab = document.querySelector('.icon-tab.active');
		var type = activeTab ? activeTab.dataset.type : 'emoji';

		var iconData = {};
		if (type === 'emoji' && emoji) {
			iconData.emoji = emoji;
		} else if (type === 'url' && iconUrl) {
			iconData.icon_url = iconUrl;
		} else if (type === 'dashicon' && dashicon) {
			iconData.dashicon = dashicon.startsWith('dashicons-') ? dashicon : 'dashicons-' + dashicon;
		}

		if (!name || !url || Object.keys(iconData).length === 0) {
			alert(myAppsConfig.i18n.fillAllFields || 'Please fill in all fields');
			return;
		}

		var formData = new FormData();
		formData.append('action', 'my_apps_add');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('name', name);
		formData.append('url', url);
		Object.keys(iconData).forEach(function(key) {
			formData.append(key, iconData[key]);
		});

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		})
		.then(function(res) { return res.json(); })
		.then(function(data) {
			if (data.success) {
				closeInstallSoftwareModal();
				insertAndHighlightApp(data.data);
			} else {
				alert(data.data || 'Error adding app');
			}
		})
		.catch(function() {
			alert('Network error');
		});
	}

	function insertAndHighlightApp(app) {
		if (!container) {
			if (app && app.url) {
				rememberAppUrl(app.url);
			}
			return null;
		}
		var existing = findExistingAppElement(app);
		if (existing) {
			return highlightAppElement(existing);
		}
		if (app && app.slug && Array.isArray(myAppsConfig.deletableSlugs) && myAppsConfig.deletableSlugs.indexOf(app.slug) === -1) {
			myAppsConfig.deletableSlugs.push(app.slug);
		}
		var newApp = createAppElement(app);
		var addBtn = document.querySelector('.add-app-btn');
		if (addBtn) {
			container.insertBefore(newApp, addBtn);
		} else {
			container.appendChild(newApp);
		}
		updateLauncherView();
		rememberAppUrl(app.url);
		return highlightAppElement(newApp);
	}

	function findExistingAppElement(app) {
		if (!container) return null;
		if (!app) return null;
		if (app.slug) {
			var slugIcons = container.querySelectorAll('.app-icon[data-slug]');
			for (var s = 0; s < slugIcons.length; s++) {
				if (slugIcons[s].dataset.slug === app.slug) {
					return slugIcons[s];
				}
			}
		}
		if (app.url) {
			var normalized = normalizeAppUrl(app.url);
			var icons = container.querySelectorAll('.app-icon[data-url]');
			for (var i = 0; i < icons.length; i++) {
				if (normalizeAppUrl(icons[i].dataset.url) === normalized) {
					return icons[i];
				}
			}
		}
		return null;
	}

	function highlightAppElement(appEl) {
		appEl.classList.add('just-added');
		requestAnimationFrame(function() {
			appEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
		});
		appEl.addEventListener('animationend', function onEnd(ev) {
			if (ev.animationName === 'my-apps-glow-pulse') {
				appEl.classList.remove('just-added');
				appEl.removeEventListener('animationend', onEnd);
			}
		});
		return appEl;
	}

	function buildLetterIconSvg(data, extraClass, style) {
		var svgNS = 'http://www.w3.org/2000/svg';
		var letters = String(data.letters || '?');
		var svg = document.createElementNS(svgNS, 'svg');
		style = style || {};
		if (style.icon_shadow === true) extraClass = (extraClass ? extraClass + ' ' : '') + 'my-apps-icon-shadow';
		svg.setAttribute('class', 'app-letter-icon' + (extraClass ? ' ' + extraClass : ''));
		svg.setAttribute('viewBox', '0 0 100 100');
		svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
		svg.setAttribute('aria-hidden', 'true');
		var rect = document.createElementNS(svgNS, 'rect');
		rect.setAttribute('width', '100');
		rect.setAttribute('height', '100');
		rect.setAttribute('rx', '22');
		rect.setAttribute('ry', '22');
		// A gradient cannot be an SVG fill: it goes on the element, the rect steps aside.
		if (style.icon_background) {
			svg.style.background = style.icon_background;
			rect.setAttribute('fill', 'none');
		} else {
			rect.setAttribute('fill', data.background || '#888');
		}
		svg.appendChild(rect);
		var text = document.createElementNS(svgNS, 'text');
		text.setAttribute('x', '50');
		text.setAttribute('y', '50');
		text.setAttribute('fill', style.icon_color || '#fff');
		if (typeof style.icon_shadow === 'string') text.style.textShadow = style.icon_shadow;
		text.setAttribute('text-anchor', 'middle');
		text.setAttribute('dominant-baseline', 'central');
		text.setAttribute('font-family', '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif');
		text.setAttribute('font-weight', '600');
		text.setAttribute('font-size', letters.length > 1 ? '36' : '46');
		text.textContent = letters;
		svg.appendChild(text);
		return svg;
	}

	// Launcher-tile counterpart of applyIconStyle(): the styled element is the
	// tile itself, so the background also turns it into a rounded tile.
	function applyTileIconStyle(el, app) {
		var style = iconStyleFields(app);
		if (style.icon_background) {
			el.style.background = style.icon_background;
			el.classList.add('my-apps-icon-tile');
		}
		if (style.icon_color) el.style.color = style.icon_color;
		if (style.icon_shadow === true) {
			el.classList.add('my-apps-icon-shadow');
		} else if (style.icon_shadow) {
			el.style.textShadow = style.icon_shadow;
		}
	}

	function appendAppIconGraphic(parent, app, options) {
		options = options || {};
		var tagName = options.inline ? 'span' : 'div';

		if (app.icon_url) {
			var img = document.createElement('img');
			img.src = app.icon_url;
			img.alt = options.alt !== undefined ? options.alt : (app.name || '');
			parent.appendChild(img);
		} else if (app.dashicon) {
			var dash = document.createElement(tagName);
			dash.className = 'dashicons ' + app.dashicon;
			applyTileIconStyle(dash, app);
			parent.appendChild(dash);
		} else if (app.emoji) {
			var emoji = document.createElement(tagName);
			emoji.className = 'emoji';
			emoji.textContent = app.emoji;
			applyTileIconStyle(emoji, app);
			parent.appendChild(emoji);
		} else if (app.letter_icon) {
			parent.appendChild(buildLetterIconSvg(app.letter_icon, options.small ? 'app-letter-icon-small' : '', iconStyleFields(app)));
		} else if (app.gradient) {
			var gradient = document.createElement(tagName);
			gradient.className = 'app-gradient-icon' + (options.small ? ' app-gradient-icon-small' : '');
			gradient.style.background = app.gradient;
			appendGradientIconLetter(gradient, app.name);
			parent.appendChild(gradient);
		}
	}

	function createAppElement(app) {
		var div = document.createElement('div');
		div.className = 'app-icon';
		div.dataset.slug = app.slug;
		div.dataset.url = app.url;

		var hideBtn = document.createElement('button');
		hideBtn.type = 'button';
		hideBtn.className = 'hide-btn';
		hideBtn.title = 'Hide';
		var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		var circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
		circle.setAttribute('cx', '12');
		circle.setAttribute('cy', '12');
		circle.setAttribute('r', '11');
		circle.setAttribute('fill', '#000');
		circle.setAttribute('stroke', '#fff');
		circle.setAttribute('stroke-width', '2');
		svg.appendChild(circle);
		var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('d', 'M8 8l8 8M16 8l-8 8');
		path.setAttribute('stroke', '#fff');
		path.setAttribute('stroke-width', '2');
		path.setAttribute('stroke-linecap', 'round');
		svg.appendChild(path);
		hideBtn.appendChild(svg);
		div.appendChild(hideBtn);

		var pinBtn = document.createElement('button');
		pinBtn.type = 'button';
		pinBtn.className = 'pin-btn';
		var pinSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		pinSvg.setAttribute('viewBox', '0 0 24 24');
		pinSvg.setAttribute('aria-hidden', 'true');
		var pinPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		pinPath.setAttribute('d', 'M16 3v2l-1 1v4l3 3v2h-5v5l-1 1-1-1v-5H6v-2l3-3V6L8 5V3z');
		pinSvg.appendChild(pinPath);
		pinBtn.appendChild(pinSvg);
		div.appendChild(pinBtn);
		updatePinState(div);

		var link = document.createElement('a');
		link.href = app.url;
		link.className = 'app-link';
		appendAppIconGraphic(link, app);

		var title = document.createElement('p');
		title.className = 'app-title';
		title.textContent = app.name;
		link.appendChild(title);

		var description = appDisplayDescription(app.slug);
		if (description) {
			var descriptionEl = document.createElement('span');
			descriptionEl.className = 'app-description';
			descriptionEl.textContent = description;
			link.appendChild(descriptionEl);
		}

		div.appendChild(link);
		return div;
	}

	function saveOrder() {
		if (!container) return;

		var slugs = [];
		container.querySelectorAll('.app-icon:not(.add-app-btn)').forEach(function(el) {
			if (el.dataset.slug) {
				slugs.push(el.dataset.slug);
			}
		});

		var formData = new FormData();
		formData.append('action', 'my_apps_save_order');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('order', JSON.stringify(slugs));

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		});
	}

	function saveHidden(slug) {
		var formData = new FormData();
		formData.append('action', 'my_apps_hide');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);

		fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			body: formData
		}).then(function(response) { return response.json(); }).then(function(result) {
			var slot = document.getElementById('widget-my-apps-upcoming');
			if (slot && result.success && result.data && typeof result.data.upcoming === 'string') {
				slot.innerHTML = result.data.upcoming;
				updateWidgetControls();
			}
		}).catch(function() {
			showToast(__( 'Could not hide the app. Reload to try again.', 'my-apps' ), { type: 'error' });
		});
	}

	// ── Install Software (App Store) ─────────────────────────

	var appStoreNav = document.getElementById('app-store-nav');
	var appStoreSearchInput = document.getElementById('app-store-search');
	var appStoreHeading = document.getElementById('app-store-heading');
	var appStoreSourceBadge = document.getElementById('app-store-source-badge');
	var DEFAULT_APP_STORE_CATEGORY = 'Apps';
	var activeCategory = DEFAULT_APP_STORE_CATEGORY;
	var activeView = 'apps';
	var activeRecipe = null;
	var appStoreEventsBound = false;
	var appStoreDocumentPasteBound = false;
	// app-store-content's scroll position just before opening an app/plugin
	// detail page, so going back can restore it instead of snapping to top.
	var savedAppStoreScrollTop = 0;

	function updateBlueprintsSourceBadge() {
		if (!appStoreSourceBadge) return;

		var source = getStoredBlueprintsSource();
		if (!source) {
			appStoreSourceBadge.hidden = true;
			appStoreSourceBadge.innerHTML = '';
			appStoreSourceBadge.removeAttribute('title');
			return;
		}

		appStoreSourceBadge.hidden = false;
		appStoreSourceBadge.title = source.input || source.baseUrl;
		appStoreSourceBadge.innerHTML = '';

		var labelEl = document.createElement('span');
		labelEl.className = 'app-store-source-label';
		labelEl.textContent = source.label || 'Custom source';
		appStoreSourceBadge.appendChild(labelEl);

		var clearBtn = document.createElement('button');
		clearBtn.type = 'button';
		clearBtn.className = 'app-store-source-clear';
		clearBtn.setAttribute('aria-label', 'Use default catalog');
		clearBtn.title = 'Use default catalog';
		clearBtn.textContent = '\u00d7';
		clearBtn.addEventListener('click', function(e) {
			e.preventDefault();
			e.stopPropagation();
			applyBlueprintsSource('');
		});
		appStoreSourceBadge.appendChild(clearBtn);
	}

	function showAppStoreView(view) {
		if ((view === 'admin-link' || view === 'web-link') && areAppStoreManualLinksHidden()) {
			view = 'apps';
		}

		activeView = view;
		appStoreContent.hidden = (view !== 'apps');
		adminLinkView.hidden = (view !== 'admin-link');
		webLinkView.hidden = (view !== 'web-link');

		if (view === 'admin-link') {
			appStoreHeading.textContent = t('addAdminLink', __( 'Add Admin Link', 'my-apps' ));
			resetAdminLinkView();
		} else if (view === 'web-link') {
			appStoreHeading.textContent = t('addWebLink', __( 'Add Web Link', 'my-apps' ));
			resetWebLinkForm();
		} else {
			appStoreHeading.textContent = categoryLabel(activeCategory);
		}
	}

	function categoryLabel(cat) {
		if (cat === 'all') return categoryDisplayLabel(DEFAULT_APP_STORE_CATEGORY);
		if (cat === '__plugins__') return t('otherPlugins', __( 'Other Plugins', 'my-apps' ));
		if (cat === '__recipes__') {
			return (activeRecipe && recipes[activeRecipe]) ? recipes[activeRecipe].title : t('whatCanIDo', __( 'What can I do?', 'my-apps' ));
		}
		return categoryDisplayLabel(cat);
	}

	function categoryDisplayLabel(cat) {
		var labels = {
			'Apps': t('categoryApps', __( 'Apps', 'my-apps' )),
			'AI': t('categoryAI', __( 'AI', 'my-apps' )),
			'Media': t('categoryMedia', __( 'Media', 'my-apps' )),
			'Productivity': t('categoryProductivity', __( 'Productivity', 'my-apps' )),
			'Social': t('categorySocial', __( 'Social', 'my-apps' )),
			'Utility': t('categoryUtility', __( 'Utility', 'my-apps' )),
			'Custom': t('categoryCustom', __( 'Custom', 'my-apps' )),
			'Other Plugins': t('otherPlugins', __( 'Other Plugins', 'my-apps' ))
		};
		return labels[cat] || cat;
	}

	function routeRequestsRecipes(url) {
		var appStore = (url.searchParams.get('app-store') || '').toLowerCase();
		var add = (url.searchParams.get('add') || '').toLowerCase();
		var category = (url.searchParams.get('category') || '').toLowerCase();

		return url.searchParams.has('recipes') ||
			url.searchParams.has('what-can-i-do') ||
			appStore === 'recipes' ||
			appStore === 'what-can-i-do' ||
			add === 'recipes' ||
			add === 'what-can-i-do' ||
			category === 'recipes' ||
			category === 'what-can-i-do' ||
			category === '__recipes__';
	}

	function openRecipesRoute(cleanUrl) {
		activeCategory = '__recipes__';
		activeRecipe = null;
		openInstallSoftwareModal();

		if (!cleanUrl) {
			return;
		}

		var url = new URL(window.location);
		var changed = false;
		['recipes', 'what-can-i-do', 'category'].forEach(function(name) {
			if (url.searchParams.has(name)) {
				url.searchParams.delete(name);
				changed = true;
			}
		});
		var addParam = (url.searchParams.get('add') || '').toLowerCase();
		if (addParam === 'recipes' || addParam === 'what-can-i-do') {
			url.searchParams.delete('add');
			changed = true;
		}
		if (changed) {
			history.replaceState({}, '', url.toString());
		}
	}

	function openInstallSoftwareModal() {
		installSoftwareModal.classList.add('active');
		document.body.style.overflow = 'hidden';
		bindAppStoreEvents();
		showAppStoreView('apps');
		if (!appStoreData) {
			loadAppStore();
		}
	}

	function openDefaultAppStore() {
		activeCategory = DEFAULT_APP_STORE_CATEGORY;
		activeRecipe = null;

		if (appStoreSearchInput) {
			appStoreSearchInput.value = '';
		}

		openInstallSoftwareModal();

		if (!appStoreData) {
			return;
		}

		var sidebar = document.getElementById('app-store-sidebar');
		if (sidebar) {
			sidebar.classList.remove('app-store-sidebar-hidden');
		}

		appStoreNav.querySelectorAll('.app-store-nav-item').forEach(function(el) {
			el.classList.toggle('active', el.dataset.category === activeCategory);
		});

		renderAppStore(appStoreData, activeCategory, '');
	}

	function closeInstallSoftwareModal() {
		installSoftwareModal.classList.remove('active');
		document.body.style.overflow = '';

		// Clean up state-bearing params (?app, ?recipe, ?plugin) when
		// closing the modal, and reset activeRecipe so the next open
		// doesn't land on a stale recipe detail.
		var url = new URL(window.location);
		var changed = clearAppStoreDetailPath(url);
		['app', 'recipe', 'plugin'].forEach(function(name) {
			if (url.searchParams.has(name)) {
				url.searchParams.delete(name);
				changed = true;
			}
		});
		if (changed) {
			history.replaceState({}, '', url.toString());
		}
		activeRecipe = null;

		// Reset to list view for next open
		var sidebar = document.getElementById('app-store-sidebar');
		sidebar.classList.remove('app-store-sidebar-hidden');
		showAppStoreView('apps');
		if (appStoreData) {
			renderAppStore(appStoreData, activeCategory, '');
		}
		if (appStoreSearchInput) {
			appStoreSearchInput.value = '';
		}
	}

	// Fetch the curated my-wordpress/plugins.json from the blueprints repo
	// and enrich wp.org entries with icons + names from the wp.org plugins
	// API. GitHub-hosted entries use the metadata as-is. Returns an object
	// keyed the same way the old PHP endpoint returned, so
	// mergeRecommendedPlugins doesn't need to change.
	function fetchRecommendedPlugins() {
		if (areAppStorePluginsHidden()) {
			return Promise.resolve({});
		}

		var pluginInstallUrl = getPluginInstallUrl();

		return fetch(PLUGINS_URL)
			.then(function(r) { return r.json(); })
			.then(function(curated) {
				curated = adaptBlueprintsSourceUrls(curated);
				if (!curated || typeof curated !== 'object') return null;

				var promises = Object.keys(curated).map(function(key) {
					var meta = curated[key] || {};
					var categories = Array.isArray(meta.categories) ? meta.categories : [];
					var note = meta.note || '';
					var landingPage = (typeof meta.landing_page === 'string' && meta.landing_page.indexOf('/') === 0) ? meta.landing_page : '';
					// `launcher_url` is used only to detect/open an app that the
					// installed plugin registers through `my_apps_plugins`.
					// Accepts an absolute http(s) URL or a site-relative path
					// starting with "/".
					var launcherUrl = '';
					if (typeof meta.launcher_url === 'string') {
						if (/^https?:\/\//.test(meta.launcher_url) || meta.launcher_url.indexOf('/') === 0) {
							launcherUrl = meta.launcher_url;
						}
					}

					// Direct ZIP URL: no wp.org / GitHub lookup, use metadata as-is.
					if (typeof meta.url === 'string' && /^https?:\/\//.test(meta.url)) {
						var rawKey = (key || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
						if (!rawKey) return Promise.resolve(null);
						var urlFallbackTitle = meta.title
							? cleanText(meta.title)
							: rawKey.split('-').map(function(w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
						return Promise.resolve({
							outKey: 'url/' + rawKey,
							entry: {
								source: 'url',
								url: meta.url,
								title: urlFallbackTitle,
								author: meta.author ? cleanText(meta.author) : '',
								short_description: '',
								icon: meta.icon || '',
								icon_background: meta.icon_background || '',
								icon_color: meta.icon_color || '',
								icon_shadow: meta.icon_shadow,
								note: note,
								categories: categories,
								install_url: meta.url,
								landing_page: landingPage,
								launcher_url: launcherUrl
							}
						});
					}

					// GitHub-hosted plugin: use metadata as-is, no wp.org fetch.
					if (meta.github && /^[\w.-]+\/[\w.-]+$/.test(meta.github)) {
						var owner = meta.github.split('/')[0];
						var repoName = meta.github.split('/')[1];
						var ghKey = 'github/' + (owner + '-' + repoName).toLowerCase();

						// Optional ref: shorthand `branch: "develop"`, or
						// explicit `ref` + `refType` ("branch" | "tag" | "commit").
						// When ref is a branch or tag name, refType is required
						// for Playground to resolve it reliably.
						var ref = '';
						var refType = '';
						if (typeof meta.branch === 'string' && /^[\w.\/-]+$/.test(meta.branch)) {
							ref = meta.branch;
							refType = 'branch';
						} else if (typeof meta.ref === 'string' && /^[\w.\/-]+$/.test(meta.ref)) {
							ref = meta.ref;
							if (meta.refType === 'branch' || meta.refType === 'tag' || meta.refType === 'commit') {
								refType = meta.refType;
							}
						}

						return Promise.resolve({
							outKey: ghKey,
							entry: {
								source: 'github',
								repo: meta.github,
								ref: ref,
								refType: refType,
								title: meta.title ? cleanText(meta.title) : repoName,
								author: meta.author ? cleanText(meta.author) : owner,
								short_description: '',
								icon: meta.icon || '',
								icon_background: meta.icon_background || '',
								icon_color: meta.icon_color || '',
								icon_shadow: meta.icon_shadow,
								note: note,
								categories: categories,
								install_url: 'https://github.com/' + meta.github,
								landing_page: landingPage,
								launcher_url: launcherUrl
							}
						});
					}

					// wp.org plugin keyed by slug.
					var slug = (key || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
					if (!slug) return Promise.resolve(null);

					return fetchWpOrgPluginInfo(slug).then(function(info) {
						var icons = (info && info.icons) || {};
						var icon = icons.svg || icons['2x'] || icons['1x'] || icons['default'] || '';
						var fallbackTitle = meta.title
							? cleanText(meta.title)
							: slug.split('-').map(function(w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');

						return {
							outKey: slug,
							entry: {
								source: 'wp.org',
								slug: slug,
								title: (info && info.name) ? cleanText(info.name) : fallbackTitle,
								author: (info && info.author) ? cleanText(info.author) : (meta.author ? cleanText(meta.author) : ''),
								short_description: (info && info.short_description) ? cleanText(info.short_description) : '',
								icon: icon,
								note: note,
								categories: categories,
								install_url: pluginInstallUrl + '?tab=plugin-information&plugin=' + slug,
								landing_page: landingPage,
								launcher_url: launcherUrl
							}
						};
					});
				});

				return Promise.all(promises).then(function(results) {
					var out = {};
					results.forEach(function(r) {
						if (r) out[r.outKey] = r.entry;
					});
					return out;
				});
			})
			.catch(function() { return null; });
	}

	// Decode HTML entities + strip tags via the browser's parser so wp.org
	// strings like "Akismet Anti-spam: Spam Protection &#8211; ..." render
	// as plain text.
	function cleanText(s) {
		if (!s) return '';
		var doc = new DOMParser().parseFromString(String(s), 'text/html');
		return (doc.body.textContent || '').trim();
	}

	// Per-slug wp.org plugin info, cached in localStorage so a page reload
	// doesn't make a fresh request for every curated plugin.
	var PLUGIN_INFO_CACHE_KEY = 'my_apps_plugin_info_cache';
	var PLUGIN_INFO_CACHE_TTL = 24 * 60 * 60 * 1000;

	function fetchWpOrgPluginInfo(slug) {
		var cached = readCachedPluginInfo(slug);
		if (cached) return Promise.resolve(cached);

		var url = WP_ORG_PLUGIN_INFO_URL +
			'?action=plugin_information' +
			'&request[slug]=' + encodeURIComponent(slug) +
			'&request[fields][short_description]=1' +
			'&request[fields][icons]=1';

		return fetch(url)
			.then(function(r) { return r.json(); })
			.then(function(info) {
				if (info && !info.error) {
					writeCachedPluginInfo(slug, info);
					return info;
				}
				return null;
			})
			.catch(function() { return null; });
	}

	function readCachedPluginInfo(slug) {
		try {
			var raw = JSON.parse(localStorage.getItem(PLUGIN_INFO_CACHE_KEY)) || {};
			var entry = raw[slug];
			if (!entry || (Date.now() - entry.t) > PLUGIN_INFO_CACHE_TTL) return null;
			return entry.info;
		} catch (e) { return null; }
	}

	function writeCachedPluginInfo(slug, info) {
		try {
			var raw = JSON.parse(localStorage.getItem(PLUGIN_INFO_CACHE_KEY)) || {};
			raw[slug] = { info: info, t: Date.now() };
			localStorage.setItem(PLUGIN_INFO_CACHE_KEY, JSON.stringify(raw));
		} catch (e) { /* localStorage full or disabled — fine, we'll refetch */ }
	}

	function recommendedPluginAppMeta(plugin) {
		return {
			title: plugin.title,
			description: plugin.note || plugin.short_description || '',
			author: plugin.author || '',
			categories: plugin.categories || [],
			_type: 'plugin',
			_source: plugin.source || 'wp.org',
			_slug: plugin.slug || '',
			_baseRepo: plugin.repo || '',
			_repo: plugin.repo || '',
			_url: plugin.url || '',
			_ref: plugin.ref || '',
			_refType: plugin.refType || '',
			_icon: plugin.icon || '',
			_icon_background: plugin.icon_background || '',
			_icon_color: plugin.icon_color || '',
			_icon_shadow: plugin.icon_shadow,
			_shortDescription: plugin.short_description || '',
			_note: plugin.note || '',
			_installUrl: plugin.install_url || '',
			_landingPage: plugin.landing_page || '',
			_launcherUrl: plugin.launcher_url || ''
		};
	}

	function mergeRecommendedPlugins(data, plugins) {
		if (areAppStorePluginsHidden()) {
			return;
		}

		Object.keys(plugins).forEach(function(key) {
			var p = plugins[key];
			var pluginPath = 'plugin/' + key;
			var pluginMeta = recommendedPluginAppMeta(p);
			if (data[pluginPath] && data[pluginPath]._custom) {
				var entry = getCustomBlueprintEntry(pluginPath);
				if (entry && entry.overrides === pluginPath) {
					data[pluginPath] = pluginMeta;
					data[pluginPath] = customBlueprintAppMeta(entry, data);
				}
				return;
			}

			data[pluginPath] = pluginMeta;
		});
	}

	function buildPluginBlueprint(app) {
		var pluginData;
		if (app._source === 'github') {
			pluginData = { resource: 'git:directory', url: 'https://github.com/' + app._repo };
			if (app._ref) {
				pluginData.ref = app._ref;
				if (app._refType) pluginData.refType = app._refType;
			} else {
				pluginData.ref = 'HEAD';
			}
		} else if (app._source === 'url') {
			pluginData = { resource: 'url', url: app._url };
		} else {
			pluginData = { resource: 'wordpress.org/plugins', slug: app._slug };
		}
		var blueprint = {
			'$schema': 'https://playground.wordpress.net/blueprint-schema.json',
			meta: {
				title: app.title,
				author: app.author || 'Unknown',
				description: app.description || '',
				categories: app.categories || []
			},
			steps: [ { step: 'installPlugin', pluginData: pluginData } ]
		};
		if (app._launcherUrl) {
			blueprint.launcher_url = app._launcherUrl;
		}
		return retrofitGitTargetFolderName(blueprint);
	}

	var aiAssistantBootstrapPromise = null;

	function isAiAssistantInstall(slug, result) {
		return slug === 'ai-assistant' ||
			(result && result.plugin === 'ai-assistant/ai-assistant.php');
	}

	function isAiAssistantApp(app) {
		if (!app) return false;
		var path = app._path ? String(app._path).replace(/^\/+/, '') : '';
		return (app._source === 'wp.org' && app._slug === 'ai-assistant') ||
			(!app._source && app._slug === 'ai-assistant') ||
			appStoreSlugFromPath(path) === 'ai-assistant' ||
			path === 'plugin/ai-assistant';
	}

	function blueprintInstallsAiAssistant(blueprint) {
		if (!blueprint || !Array.isArray(blueprint.steps)) return false;
		return blueprint.steps.some(function(step) {
			var pluginData = step && step.pluginData;
			if (!step || step.step !== 'installPlugin' || !pluginData) return false;
			if (pluginData.resource === 'wordpress.org/plugins' && pluginData.slug === 'ai-assistant') return true;
			return step.options && step.options.targetFolderName === 'ai-assistant';
		});
	}

	function extractPluginInstallResult(result) {
		if (!result || typeof result !== 'object') return null;
		if (result.plugin) return result;

		var candidates = [ result.data, result.result, result.pluginResult ];
		for (var i = 0; i < candidates.length; i++) {
			if (candidates[i] && typeof candidates[i] === 'object' && candidates[i].plugin) {
				return candidates[i];
			}
		}
		return null;
	}

	function bootstrapAiAssistantAfterPlaygroundInstall(install, result) {
		var app = install && install.app ? install.app : null;
		var blueprint = install && install.blueprint ? install.blueprint : null;
		var pluginResult = extractPluginInstallResult(result);
		var slug = app && app._slug ? app._slug : '';

		if (
			!isAiAssistantInstall(slug, pluginResult) &&
			!isAiAssistantApp(app) &&
			!blueprintInstallsAiAssistant(blueprint)
		) {
			return Promise.resolve(false);
		}

		return bootstrapAiAssistantAfterInstall(
			slug || 'ai-assistant',
			pluginResult || { plugin: 'ai-assistant/ai-assistant.php' }
		);
	}

	function assetUrl(src, version) {
		if (!version) return src;
		try {
			var url = new URL(src, window.location.href);
			url.searchParams.set('ver', version);
			return url.toString();
		} catch (e) {
			return src + (src.indexOf('?') === -1 ? '?' : '&') + 'ver=' + encodeURIComponent(version);
		}
	}

	function loadAiAssistantStyles(styles) {
		(styles || []).forEach(function(style) {
			if (!style || !style.href) return;
			var id = style.id ? style.id : '';
			var elementId = id ? id.replace(/-css$/, '') + '-css' : '';
			if (elementId && document.getElementById(elementId)) return;

			var link = document.createElement('link');
			if (elementId) {
				link.id = elementId;
			}
			link.rel = 'stylesheet';
			link.href = assetUrl(style.href, style.version);
			document.head.appendChild(link);
		});
	}

	function applyAiAssistantInlineStyles(inlineStyles) {
		(inlineStyles || []).forEach(function(style) {
			if (!style || !style.css) return;
			var id = style.id || '';
			if (id && document.getElementById(id)) return;

			var el = document.createElement('style');
			if (id) {
				el.id = id;
			}
			el.textContent = style.css;
			document.head.appendChild(el);
		});
	}

	function loadAiAssistantScript(script) {
		if (!script || !script.src) {
			return Promise.resolve();
		}

		if (script.global && window[script.global]) {
			return Promise.resolve();
		}

		var elementId = script.id ? script.id.replace(/-js$/, '') + '-js' : '';
		if (elementId && document.getElementById(elementId)) {
			return Promise.resolve();
		}

		return new Promise(function(resolve, reject) {
			var el = document.createElement('script');
			if (elementId) {
				el.id = elementId;
			}
			el.src = assetUrl(script.src, script.version);
			el.onload = function() { resolve(); };
			el.onerror = function() { reject(new Error('Could not load ' + script.src)); };
			document.head.appendChild(el);
		});
	}

	function loadAiAssistantScripts(scripts) {
		return (scripts || []).reduce(function(promise, script) {
			return promise.then(function() {
				return loadAiAssistantScript(script);
			});
		}, Promise.resolve());
	}

	function applyAiAssistantGlobals(globals) {
		Object.keys(globals || {}).forEach(function(name) {
			window[name] = globals[name];
		});
	}

	function runAiAssistantBootstrap(payload) {
		applyAiAssistantGlobals(payload.globals || {});
		loadAiAssistantStyles(payload.styles || []);
		applyAiAssistantInlineStyles(payload.inlineStyles || []);

		return loadAiAssistantScripts(payload.scripts || []).then(function() {
			if (
				window.aiAssistantBootstrapRuntime &&
				typeof window.aiAssistantBootstrapRuntime.renderAndInit === 'function'
			) {
				window.aiAssistantBootstrapRuntime.renderAndInit();
			}
			return true;
		});
	}

	function bootstrapAiAssistantAfterInstall(slug, result) {
		if (!isAiAssistantInstall(slug, result)) {
			return Promise.resolve(false);
		}

		if (
			window.aiAssistantBootstrapRuntime &&
			typeof window.aiAssistantBootstrapRuntime.renderAndInit === 'function'
		) {
			window.aiAssistantBootstrapRuntime.renderAndInit();
			return Promise.resolve(true);
		}

		if (!myAppsConfig.aiAssistantBootstrapNonce) {
			return Promise.resolve(false);
		}

		if (aiAssistantBootstrapPromise) {
			return aiAssistantBootstrapPromise;
		}

		var formData = new FormData();
		formData.append('action', 'ai_assistant_bootstrap');
		formData.append('_wpnonce', myAppsConfig.aiAssistantBootstrapNonce);

		aiAssistantBootstrapPromise = fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData
		})
			.then(function(res) { return res.json(); })
			.then(function(data) {
				if (!data || !data.success) {
					return false;
				}
				return runAiAssistantBootstrap(data.data || {});
			})
			.catch(function() {
				return false;
			});

		return aiAssistantBootstrapPromise;
	}

	function installWpOrgPluginOnHost(slug) {
		var formData = new FormData();
		formData.append('action', 'my_apps_install_plugin');
		formData.append('nonce', myAppsConfig.nonce);
		formData.append('slug', slug);

		return fetch(myAppsConfig.ajaxUrl, {
			method: 'POST',
			credentials: 'same-origin',
			body: formData
		})
			.then(function(res) { return res.json(); })
			.then(function(data) {
				if (!data || !data.success) {
					throw new Error(ajaxErrorMessage(data, 'Could not install plugin.'));
				}
				var result = data.data || {};
				bootstrapAiAssistantAfterInstall(slug, result);
				return result;
			});
	}

	function blueprintPluginZipUrl(pluginData) {
		if (!pluginData) return '';
		if (pluginData.resource === 'git:directory') {
			// A repository archive is only an installable plugin ZIP when the plugin is at its root.
			if (pluginData.path) return '';
			var repo = githubRepoFromUrl(pluginData.url);
			return repo ? getPluginZipUrl({ _source: 'github', _repo: repo, _ref: pluginData.ref, _refType: pluginData.refType }) : '';
		}
		if (pluginData.resource === 'url' && /^https?:\/\//i.test(pluginData.url || '') && /\.zip(?:[?#]|$)/i.test(pluginData.url)) {
			return pluginData.url;
		}
		return '';
	}

	function showManualZipActions(btn, downloads) {
		if (!btn) return;
		if (!downloads.length) {
			btn.classList.remove('is-blueprint-loading');
			btn.classList.add('is-manual-info-open');
			return;
		}
		btn.dataset.manualZipUrl = downloads[0].url;
		btn.classList.remove('is-busy', 'is-manual-info-open', 'is-blueprint-loading');
		var actionGroup = document.createElement('div');
		actionGroup.className = 'app-detail-manual-actions';
		btn.parentNode.insertBefore(actionGroup, btn);
		btn.remove();
		downloads.forEach(function(download) {
			var zipLink = document.createElement('a');
			zipLink.href = download.url;
			zipLink.target = '_blank';
			zipLink.rel = 'noopener noreferrer';
			zipLink.className = btn.className;
			zipLink.textContent = pluginZipActionLabel(download.name, download.installed, downloads.length > 1);
			zipLink.setAttribute('aria-label', pluginZipActionLabel(download.name, download.installed, true));
			zipLink.title = pluginZipActionLabel(download.name, download.installed, true);
			actionGroup.appendChild(zipLink);
		});
		var pluginLink = document.createElement('a');
		pluginLink.href = getPluginInstallUrl();
		pluginLink.target = '_top';
		pluginLink.className = 'app-detail-upload-link';
		pluginLink.textContent = 'Plugins Install page';
		var uploadLine = document.createElement('span');
		uploadLine.className = 'app-detail-upload-line';
		uploadLine.appendChild(document.createTextNode('Upload at the '));
		uploadLine.appendChild(pluginLink);
		actionGroup.appendChild(uploadLine);
	}

	function pluginZipActionLabel(name, installed, includeName) {
		return 'Download ' + (includeName ? name + ' ' : '') + 'ZIP to ' + (installed ? 'update' : 'install');
	}

	function showPluginUploadGuidance(infoEl, hasDownloads, message) {
		infoEl.innerHTML = '';
		if (hasDownloads) {
			infoEl.classList.remove('active');
			return;
		}
		infoEl.classList.add('is-upload-guidance');
		if (message) {
			var messageEl = document.createElement('p');
			messageEl.textContent = message;
			infoEl.appendChild(messageEl);
		}
		infoEl.classList.add('active');
	}

	function showManualBlueprintInstall(blueprintUrl, blueprint, infoEl, btn, message) {
		if (!infoEl) {
			window.location.href = 'https://playground.wordpress.net/?blueprint-url=' + encodeURIComponent(blueprintUrl);
			return;
		}

		var allDownloads = (blueprint && Array.isArray(blueprint.steps) ? blueprint.steps : []).map(function(step) {
			if (!step || step.step !== 'installPlugin') return null;
			var url = blueprintPluginZipUrl(step.pluginData);
			if (!url) return null;
			var slug = getBlueprintInstallPluginSlug(step);
			return {
				url: url,
				name: resolvePluginInfo(step.pluginData).name,
				installed: !!(slug && myAppsConfig.installedPlugins && myAppsConfig.installedPlugins[slug]),
				current: isBlueprintPluginZipCurrent(step)
			};
		}).filter(Boolean);
		var downloads = allDownloads.filter(function(download) { return !download.current; });
		showManualZipActions(btn, downloads);
		if (allDownloads.length && !downloads.length) {
			infoEl.innerHTML = '';
			infoEl.classList.remove('active');
		} else {
			showPluginUploadGuidance(infoEl, downloads.length, downloads.length ? '' : message);
		}
	}

	function showPlaygroundInstallFallback(install, message) {
		if (!install || !install.blueprint) {
			return false;
		}

		if (install.fallbackInfoEl && install.fallbackInfoEl.isConnected) {
			showManualBlueprintInstall(
				install.originalBlueprintUrl || install.blueprintUrl,
				install.blueprint,
				install.fallbackInfoEl,
				install.btn,
				message
			);
			return true;
		}

		if (
			install.app &&
			install.app._path &&
			install.btn &&
			install.btn.dataset.defaultLabel !== 'Update'
		) {
			if (install.app._type === 'plugin') {
				openPluginDetail(install.app._path, install.app, { playgroundInstallFallbackMessage: message });
			} else {
				openAppDetail(
					install.app._path,
					install.app,
					install.originalBlueprintUrl || getBlueprintUrl(install.app._path),
					{ playgroundInstallFallbackMessage: message }
				);
			}
			return true;
		}

		return false;
	}

	function encodeGitHubRefPath(ref) {
		return String(ref || 'HEAD').split('/').map(function(part) {
			return encodeURIComponent(part);
		}).join('/');
	}

	function getPluginZipUrl(app) {
		if (app._source === 'wp.org' && app._slug) {
			return 'https://downloads.wordpress.org/plugin/' + encodeURIComponent(app._slug) + '.latest-stable.zip';
		}

		if (app._source === 'github' && app._repo) {
			var ref = app._ref || 'HEAD';
			if (app._refType === 'branch') {
				return 'https://github.com/' + app._repo + '/archive/refs/heads/' + encodeGitHubRefPath(ref) + '.zip';
			}
			if (app._refType === 'tag') {
				return 'https://github.com/' + app._repo + '/archive/refs/tags/' + encodeGitHubRefPath(ref) + '.zip';
			}
			return 'https://github.com/' + app._repo + '/archive/' + encodeGitHubRefPath(ref) + '.zip';
		}

		if (app._source === 'url') {
			return app._url || app._installUrl || '';
		}

		return '';
	}

	function showManualPluginInstall(app, infoEl, btn) {
		if (!infoEl) {
			if (app._installUrl) {
				window.location.href = app._installUrl;
			}
			return;
		}

		var zipUrl = getPluginZipUrl(app);
		var pluginBlueprint = buildPluginBlueprint(app);
		var installed = getInstalledPluginStatus(app, pluginBlueprint);
		var slug = getSingleBlueprintPluginSlug(pluginBlueprint);
		var check = installed ? getGitPluginVersionCheck(slug) : null;
		if (zipUrl && check && check.status === 'current') {
			showManualZipActions(btn, []);
			infoEl.innerHTML = '';
			infoEl.classList.remove('active');
			return;
		}
		showManualZipActions(btn, zipUrl ? [{ url: zipUrl, name: app.title, installed: !!installed }] : []);
		showPluginUploadGuidance(infoEl, zipUrl ? 1 : 0, zipUrl ? '' : 'A plugin ZIP is not available for direct download.');
	}

	function blueprintStepLabel(step) {
		if (!step || !step.step) return 'unknown step';
		return String(step.step).replace(/([A-Z])/g, ' $1').toLowerCase().trim();
	}

	function isCompactBlueprintFileStep(step) {
		return step && (step.step === 'mkdir' || step.step === 'writeFile');
	}

	function blueprintStepPath(step) {
		if (!step) return '';

		var pathKeys = ['path', 'file', 'filename', 'filePath', 'targetPath', 'target', 'directory'];
		for (var i = 0; i < pathKeys.length; i++) {
			if (typeof step[pathKeys[i]] === 'string' && step[pathKeys[i]]) {
				return step[pathKeys[i]];
			}
		}

		return '';
	}

	function blueprintPathBasename(path) {
		path = String(path || '').replace(/[?#].*$/, '').replace(/[\/\\]+$/, '');
		if (!path) return '';

		var parts = path.split(/[\/\\]+/);
		return parts[parts.length - 1] || path;
	}

	function compactBlueprintRecipeSteps(steps) {
		var compacted = [];

		(steps || []).forEach(function(step) {
			var last = compacted[compacted.length - 1];
			if (isCompactBlueprintFileStep(step) && last && last.type === 'compactFileSteps' && last.stepName === step.step) {
				last.steps.push(step);
				return;
			}

			if (isCompactBlueprintFileStep(step)) {
				compacted.push({
					type: 'compactFileSteps',
					stepName: step.step,
					steps: [step]
				});
				return;
			}

			compacted.push({
				type: 'step',
				step: step
			});
		});

		return compacted;
	}

	function getHostBlueprintInstallPlan(blueprint) {
		var plan = {
			plugins: [],
			unsupported: []
		};
		var seenPlugins = {};

		(blueprint && Array.isArray(blueprint.steps) ? blueprint.steps : []).forEach(function(step) {
			if (!step || !step.step) return;

			if (step.step === 'installPlugin') {
				var pluginData = step.pluginData || {};
				if (pluginData.resource === 'wordpress.org/plugins' && pluginData.slug) {
					var pluginSlug = normalizePluginSlug(pluginData.slug);
					if (pluginSlug && !seenPlugins[pluginSlug]) {
						seenPlugins[pluginSlug] = true;
						plan.plugins.push(pluginSlug);
					}
					return;
				}
				plan.unsupported.push(blueprintStepLabel(step));
				return;
			}

			// The host installer activates plugins automatically after install.
			if (step.step === 'activatePlugin' || step.step === 'login') return;

			plan.unsupported.push(blueprintStepLabel(step));
		});

		return plan;
	}

	function getHostBlueprintManualReason(plan) {
		if (!plan.plugins.length) {
			return 'Automatic installation is unavailable for this app on this host.';
		}
		if (plan.unsupported.length) {
			return 'This blueprint includes steps this host installer cannot run: ' + plan.unsupported.join(', ') + '.';
		}
		if (!myAppsConfig.canInstallPlugins) {
			var canUpdateInstalledPlugins = !!myAppsConfig.canUpdatePlugins && plan.plugins.every(function(slug) {
				return !!((myAppsConfig.installedPlugins || {})[slug]);
			});
			if (!canUpdateInstalledPlugins) {
				return 'This account cannot install plugins on this host.';
			}
		}
		return '';
	}

	function getBlueprintInstallPluginSlug(step) {
		if (!step || step.step !== 'installPlugin') return '';

		var pluginData = step.pluginData || {};
		if (pluginData.resource === 'wordpress.org/plugins' && pluginData.slug) {
			return normalizePluginSlug(pluginData.slug);
		}

		if (step.options && step.options.targetFolderName) {
			return normalizePluginSlug(step.options.targetFolderName);
		}

		if (pluginData.targetFolderName) {
			return normalizePluginSlug(pluginData.targetFolderName);
		}

		if (pluginData.resource === 'git:directory') {
			return normalizePluginSlug(deriveTargetFolderName(pluginData));
		}

		return '';
	}

	function getSingleBlueprintPluginSlug(blueprint) {
		var slugs = [];
		var seen = {};
		var unknownInstall = false;
		var steps = blueprint && Array.isArray(blueprint.steps) ? blueprint.steps : [];

		steps.forEach(function(step) {
			if (!step || step.step !== 'installPlugin') return;

			var slug = getBlueprintInstallPluginSlug(step);
			if (!slug) {
				unknownInstall = true;
				return;
			}
			if (seen[slug]) return;

			seen[slug] = true;
			slugs.push(slug);
		});

		return !unknownInstall && slugs.length === 1 ? slugs[0] : '';
	}

	function installBlueprintOnHost(app, blueprintUrl, infoEl, btn, options) {
		options = options || {};
		if (infoEl && infoEl.classList.contains('active')) {
			return;
		}

		if (!options.blueprint) setInstallButtonState(btn, 'Checking...', true);
		(options.blueprint ? Promise.resolve(options.blueprint) : resolveBlueprintFromUrl(blueprintUrl))
			.then(function(blueprint) {
				var plan = getHostBlueprintInstallPlan(blueprint);
				var manualReason = getHostBlueprintManualReason(plan);
				if (manualReason) {
					return checkBlueprintPluginVersions(blueprint).then(function() {
						if (infoEl && infoEl.isConnected) {
							showManualBlueprintInstall(blueprintUrl, blueprint, infoEl, btn, manualReason);
						}
						return false;
					});
				}

				var installResults = [];
				return plan.plugins.reduce(function(promise, slug) {
					return promise.then(function() {
						setInstallButtonState(btn, getInstallButtonLabel(app, blueprint) === 'Update' ? 'Updating...' : 'Installing...', true);
						return installWpOrgPluginOnHost(slug).then(function(result) {
							rememberInstalledPlugin(slug, result);
							installResults.push(result);
							return result;
						});
					});
				}, Promise.resolve())
					.then(function() {
						var install = {
							app: app,
							blueprint: blueprint,
							btn: btn,
							landingUrl: getInstallLandingUrl(app, blueprint),
							autoOpenAfterInstall: !!options.autoOpenAfterInstall,
							forwardParams: options.forwardParams || []
						};
						return completeInstalledBlueprint(install).then(function() {
							return { install: install };
						});
					})
					.then(function(outcome) {
						var updated = installResults.some(function(result) { return result.updated; });
						var alreadyInstalled = installResults.length && installResults.every(function(result) { return result.alreadyInstalled && !result.updated && !result.activated; });
						finishInstallButton(btn, updated ? 'Updated' : (alreadyInstalled ? 'Up to date' : 'Installed'), outcome.install);
						if (updated) {
							showToast(updatedToastMessage(
								(app && app.title) || (blueprint.meta && blueprint.meta.title)
							));
						} else if (alreadyInstalled) {
							showToast(upToDateToastMessage(
								(app && app.title) || (blueprint.meta && blueprint.meta.title)
							));
						} else {
							showToast(installedToastMessage(
								(app && app.title) || (blueprint.meta && blueprint.meta.title)
							));
						}
						if (outcome.install && outcome.install.autoOpenAfterInstall) {
							openInstallTarget(outcome.install);
						}
						return true;
					});
			})
			.catch(function(error) {
				resetInstallButtonState(btn);
				showToast(error && error.message ? error.message : 'Install failed');
			});
	}

	function updateMyApps() {
		var blueprintUrl = getMyAppsUpdateBlueprintUrl();
		if (!blueprintUrl) {
			showToast(t('updateFailed', __( 'Update failed', 'my-apps' )), { type: 'error' });
			return;
		}
		installBlueprintInPlayground({ title: 'My Apps', _landingPage: '/my-apps/' }, blueprintUrl, null);
	}

	function installPluginApp(app, btn, infoEl) {
		if (isPlayground) {
			var blueprint = buildPluginBlueprint(app);
			installResolvedBlueprintInPlayground(app, blueprint, '', btn, { fallbackInfoEl: infoEl });
			return;
		}

		if (app._source !== 'wp.org') {
			showManualPluginInstall(app, infoEl, btn);
			return;
		}

		if (canManageWpOrgPlugin(app)) {
			setInstallButtonState(btn, getInstallButtonLabel(app) === 'Update' ? 'Updating...' : 'Installing...', true);
			installWpOrgPluginOnHost(app._slug)
				.then(function(result) {
					rememberInstalledPlugin(app._slug, result);
					if (result.activated || result.alreadyActive) {
						var blueprint = buildPluginBlueprint(app);
						var install = {
							app: app,
							blueprint: blueprint,
							btn: btn,
							landingUrl: getInstallLandingUrl(app, blueprint)
						};
						return completeInstalledBlueprint(install).then(function() {
							return { result: result, install: install };
						});
					}
					return { result: result };
				})
				.then(function(outcome) {
					if (outcome.result.updated) {
						finishInstallButton(btn, 'Updated', outcome.install);
						showToast(updatedToastMessage(app.title || app._slug));
					} else if (outcome.result.alreadyInstalled && !outcome.result.activated) {
						finishInstallButton(btn, 'Up to date', outcome.install);
						showToast(upToDateToastMessage(app.title || app._slug));
					} else {
						finishInstallButton(btn, 'Installed', outcome.install);
					}

					if (outcome.result.updated || (outcome.result.alreadyInstalled && !outcome.result.activated)) {
						return;
					}

					if (outcome.result.activated || outcome.result.alreadyActive) {
						/* translators: %s: Plugin name. */
						showToast(sprintf(__( '%s installed and activated', 'my-apps' ), app.title || app._slug));
					} else {
						/* translators: %s: Plugin name. */
						showToast(sprintf(__( '%s installed. Activate it from Plugins.', 'my-apps' ), app.title || app._slug));
					}
				})
				.catch(function(error) {
					resetInstallButtonState(btn);
					showToast(error && error.message ? error.message : 'Install failed');
				});
			return;
		}

		// Hosted WordPress: deep-link to whatever makes sense for this source
		// (wp-admin plugin-install page for wp.org, repo page for GitHub).
		if (app._installUrl) {
			window.location.href = app._installUrl;
		} else {
			window.location.href = getPluginInstallUrl();
		}
	}

	function showInstallConfirmation(message, app, appName) {
		return new Promise(function(resolve) {
			var messageEl = document.getElementById('install-confirm-message');
			var iconEl = document.getElementById('install-confirm-icon');
			var acceptBtn = document.getElementById('install-confirm-accept');
			var cancelBtn = document.getElementById('install-confirm-cancel');
			var closeBtn = installConfirmModal.querySelector('.modal-close');

			messageEl.textContent = message;
			iconEl.className = 'app-detail-icon install-confirm-icon';
			iconEl.removeAttribute('style');
			iconEl.textContent = '';
			appendAppStoreIcon(iconEl, app, appName);
			if (typeof installConfirmModal.showModal === 'function' && !installConfirmModal.open) {
				installConfirmModal.showModal();
			}
			installConfirmModal.classList.add('active');

			function finish(confirmed) {
				if (typeof installConfirmModal.close === 'function' && installConfirmModal.open) {
					installConfirmModal.close();
				}
				installConfirmModal.classList.remove('active');
				acceptBtn.removeEventListener('click', accept);
				cancelBtn.removeEventListener('click', cancel);
				closeBtn.removeEventListener('click', cancel);
				installConfirmModal.removeEventListener('click', clickOutside);
				installConfirmModal.removeEventListener('cancel', cancelDialog);
				resolve(confirmed);
			}

			function accept() { finish(true); }
			function cancel() { finish(false); }
			function clickOutside(e) {
				if (e.target === installConfirmModal) cancel();
			}
			function cancelDialog(e) {
				e.preventDefault();
				cancel();
			}

			acceptBtn.addEventListener('click', accept);
			cancelBtn.addEventListener('click', cancel);
			closeBtn.addEventListener('click', cancel);
			installConfirmModal.addEventListener('click', clickOutside);
			installConfirmModal.addEventListener('cancel', cancelDialog);
			acceptBtn.focus();
		});
	}

	function confirmPendingAutoInstall(appPath, app) {
		if (!pendingAutoInstall || !pendingAutoInstall.confirmInstall) return Promise.resolve(true);

		var appName = app.title || app._slug || appStoreSlugFromPath(appPath);
		var confirmMessage = sprintf(
			t('confirmShortcutInstall', __( 'Do you want to install %s?', 'my-apps' )),
			appName
		);
		return showInstallConfirmation(confirmMessage, app, appName).then(function(confirmed) {
			if (confirmed) pendingAutoInstall.confirmInstall = false;
			return confirmed;
		});
	}

	function maybeStartPendingAutoInstall(appPath, app, blueprintUrl, installBtn, infoEl) {
		if (
			!pendingAutoInstall ||
			pendingAutoInstall.started ||
			!appStoreAppPathsMatch(pendingAutoInstall.path, appPath)
		) {
			return;
		}

		pendingAutoInstall.started = true;
		pendingAutoInstall.path = appPath;
		var options = {
			autoOpenAfterInstall: true,
			forwardParams: pendingAutoInstall.forwardParams || [],
			fallbackInfoEl: infoEl || null
		};

		setInstallButtonState(installBtn, 'Checking...', true);
		resolveBlueprintFromUrl(blueprintUrl)
			.then(function(blueprint) {
				if (blueprint && blueprint.launcher_url) {
					app._launcherUrl = blueprint.launcher_url;
				}

				if (isStoreEntryInstalled(app, blueprint)) {
					openInstallTarget({
						app: app,
						blueprint: blueprint,
						btn: installBtn,
						landingUrl: getInstallLandingUrl(app, blueprint),
						forwardParams: options.forwardParams
					});
					return null;
				}

				return confirmPendingAutoInstall(appPath, app).then(function(confirmed) {
					if (!confirmed) {
						pendingAutoInstall = null;
						resetInstallButtonState(installBtn);
						return null;
					}

					if (isPlayground) {
						return installResolvedBlueprintInPlayground(app, blueprint, blueprintUrl, installBtn, options);
					}

					return installBlueprintOnHost(app, blueprintUrl, infoEl, installBtn, Object.assign({}, options, { blueprint: blueprint }));
				});
			})
			.catch(function(error) {
				if (isPlayground) {
					return confirmPendingAutoInstall(appPath, app).then(function(confirmed) {
						if (!confirmed) {
							pendingAutoInstall = null;
							resetInstallButtonState(installBtn);
							return null;
						}
						return installBlueprintInPlayground(app, blueprintUrl, installBtn, options);
					});
				}

				resetInstallButtonState(installBtn);
				showToast(error && error.message ? error.message : 'Install failed');
				return null;
			});
	}

	// 'loading' \u2192 plugins fetch in flight; 'loaded' \u2192 merged in; 'failed' \u2192 fetch errored or returned nothing.
	var pluginsLoadState = 'loading';
	var appStoreLoadId = 0;
	var appStoreLoadPromise = null;

	// Recipes and steps can be limited to an environment: "self-hosted"
	// (a regular WordPress), "playground" (any Playground, including
	// my.wordpress.net) or "my-wordpress-net" (only the persistent
	// Playground at my.wordpress.net). No context means always.
	function recipeContextApplies(context) {
		if (context === 'self-hosted') return !isPlayground;
		if (context === 'playground') return isPlayground;
		if (context === 'my-wordpress-net') return isPlayground && window.location.hostname === 'my.wordpress.net';
		return true;
	}

	// Drop recipes whose context doesn't match this site so every view —
	// grid, search, detail, nav — agrees on which guides exist here.
	function filterRecipesForContext(data) {
		var result = {};
		Object.keys(data).forEach(function(key) {
			var recipe = data[key];
			if (recipe && typeof recipe === 'object' && !recipeContextApplies(recipe.context)) return;
			result[key] = recipe;
		});
		return result;
	}

	function fetchRecipesCatalog() {
		if (recipesLoadState === 'loading' && recipesLoadPromise) {
			return recipesLoadPromise;
		}

		recipesLoadState = 'loading';
		recipesLoadPromise = fetch(RECIPES_URL)
			.then(function(r) { return r.json(); })
			.then(function(data) {
				data = adaptBlueprintsSourceUrls(data);
				if (data && typeof data === 'object' && !Array.isArray(data)) {
					recipes = filterRecipesForContext(data);
					hasRecipes = Object.keys(recipes).length > 0;
					recipesLoadState = 'loaded';
				} else {
					recipesLoadState = 'failed';
				}
				return recipes;
			})
			.catch(function() {
				recipesLoadState = 'failed';
				return null;
			});

		return recipesLoadPromise;
	}

	// The gallery index (index.json) lists a screenshot_url for blueprints
	// that have one. It's generated for the public gallery page, not for
	// this plugin, so a missing or unreachable index just means no
	// screenshots — never block app store loading on it.
	function fetchGalleryScreenshots() {
		if (galleryScreenshotsPromise) {
			return galleryScreenshotsPromise;
		}

		galleryScreenshotsPromise = fetch(GALLERY_INDEX_URL)
			.then(function(res) { return res.ok ? res.json() : {}; })
			.then(function(data) {
				var map = {};
				if (data && typeof data === 'object') {
					Object.keys(data).forEach(function(path) {
						var url = data[path] && data[path].screenshot_url;
						if (url) {
							map[path] = url;
						}
					});
				}
				galleryScreenshots = map;
				return map;
			})
			.catch(function() {
				galleryScreenshots = {};
				return galleryScreenshots;
			});

		return galleryScreenshotsPromise;
	}

	function loadAppStore() {
		var loadId = ++appStoreLoadId;
		appStoreContent.innerHTML = '<div class="app-store-loading">Loading apps\u2026</div>';
		pluginsLoadState = 'loading';

		var pluginsPromise = fetchRecommendedPlugins();
		var recipesPromise = fetchRecipesCatalog();
		fetchGalleryScreenshots();

		appStoreLoadPromise = fetch(APPS_INDEX_URL)
			.then(function(res) { return res.json(); })
			.then(function(data) {
				if (loadId !== appStoreLoadId) return null;
				data = adaptBlueprintsSourceUrls(data);
				appStoreData = mergeCustomBlueprints(data);
				buildAppStoreNav(appStoreData);

				// If we already have a deep-link target available (apps from
				// apps.json land here), render the detail page directly so
				// the user doesn't see a flash of the recipes grid first.
				// For plugin deep-links the entry isn't in appStoreData yet
				// — keep the existing "Loading apps…" message until the
				// blueprint + recommended fetches settle and we can render
				// the detail at the second pass below.
				if (!tryRenderPendingDeepLink()) {
					if (!(pendingDeepLink && pendingDeepLink.type === 'plugin')) {
						renderAppStore(appStoreData, activeCategory, (appStoreSearchInput.value || '').toLowerCase());
					}
				}
				bindAppStoreEvents();

				// Wait for recipes + recommended-plugins enrichment before the
				// final re-render. The plugins from each app's blueprint are
				// covered by the curated plugins.json now, so we no longer
				// fetch every blueprint up front to extract them.
				return Promise.all([pluginsPromise, recipesPromise]).then(function(results) {
					if (loadId !== appStoreLoadId) return null;
					var plugins = results[0];
					if (!plugins || !Object.keys(plugins).length) {
						pluginsLoadState = 'failed';
					} else {
						mergeRecommendedPlugins(appStoreData, plugins);
						pluginsLoadState = 'loaded';
					}

					// If we had a pending recipe deep-link, resolve it now
					// that recipes are loaded.
					if (pendingRecipe && recipes[pendingRecipe]) {
						activeCategory = '__recipes__';
						activeRecipe = pendingRecipe;
					}
					pendingRecipe = null;

					buildAppStoreNav(appStoreData);

					// Plugin deep-links land here (their entries only appear
					// after the recommended-plugins fetch resolves).
					var renderedNow = tryRenderPendingDeepLink();
					// Clear any leftover pending target — if it didn't resolve
					// by now, the slug doesn't exist in the catalogue.
					pendingDeepLink = null;
					if (pendingAutoInstall && !pendingAutoInstall.started) {
						var missingApp = appStoreSlugFromPath(pendingAutoInstall.path) || pendingAutoInstall.path;
						showToast('App not found: ' + missingApp);
						pendingAutoInstall = null;
					}
					if (!renderedNow && !deepLinkRendered) {
						renderAppStore(appStoreData, activeCategory, (appStoreSearchInput.value || '').toLowerCase());
					}
					return appStoreData;
				});
			})
			.catch(function() {
				if (loadId !== appStoreLoadId) return null;
				appStoreContent.innerHTML = '<div class="app-store-error">Unable to load apps. Check your connection.</div>';
				return null;
			});

		return appStoreLoadPromise;
	}

	// Render the pending deep-link target if its data is now available.
	// Called from within loadAppStore at the two points where appStoreData
	// changes shape (after apps.json, then after blueprints + recommended).
	function tryRenderPendingDeepLink() {
		if (!pendingDeepLink || !appStoreData) return false;
		if (pendingDeepLink.type === 'slug') {
			// /my-apps/<slug> — we only learn whether the slug is an app or a
			// plugin recommendation once the catalogue is in.
			var resolved = resolveAppStoreSlug(pendingDeepLink.path, appStoreData);
			if (!resolved) return false;
			pendingDeepLink = resolved;
		}
		if (pendingDeepLink.type === 'app') {
			var appPath = resolveAppStoreAppPath(pendingDeepLink.path, appStoreData);
			if (!appStoreData[appPath]) return false;
			var app = appStoreData[appPath];
			var blueprintUrl = getBlueprintUrl(appPath);
			renderAppDetail(appPath, app, blueprintUrl);
			pendingDeepLink = null;
			deepLinkRendered = true;
			return true;
		}
		if (pendingDeepLink.type === 'plugin') {
			if (areAppStorePluginsHidden()) {
				pendingDeepLink = null;
				return false;
			}

			var pluginPath = pendingDeepLink.path;
			if (!appStoreData[pluginPath]) return false;
			renderPluginDetail(pluginPath, appStoreData[pluginPath]);
			pendingDeepLink = null;
			deepLinkRendered = true;
			return true;
		}
		return false;
	}

	function buildAppStoreNav(data) {
		var categories = new Set();
		Object.keys(data).forEach(function(path) {
			if (areAppStorePluginsHidden() && data[path]._type === 'plugin') return;
			var cats = data[path].categories || [];
			cats.forEach(function(c) { categories.add(c); });
		});

		appStoreNav.innerHTML = '';

		// What Can I Do? guides are curated use cases. Surface them first
		// so people see what WordPress can actually do before drilling into
		// individual apps. Render optimistically while the recipes fetch is
		// still in flight so the second build doesn't shift the layout.
		var showRecipesNav = hasRecipes || recipesLoadState === 'idle' || recipesLoadState === 'loading';
		if (showRecipesNav) {
			var recipesLi = document.createElement('li');
			recipesLi.className = 'app-store-nav-item' + (activeView === 'apps' && activeCategory === '__recipes__' ? ' active' : '');
			recipesLi.dataset.category = '__recipes__';
			recipesLi.textContent = t('whatCanIDo', __( 'What can I do?', 'my-apps' ));
			appStoreNav.appendChild(recipesLi);

			var recipesDivider = document.createElement('li');
			recipesDivider.className = 'app-store-nav-divider';
			appStoreNav.appendChild(recipesDivider);
		}

		categories.forEach(function(cat) {
			var li = document.createElement('li');
			li.className = 'app-store-nav-item' + (activeView === 'apps' && activeCategory === cat ? ' active' : '');
			li.dataset.category = cat;
			li.textContent = categoryDisplayLabel(cat);
			appStoreNav.appendChild(li);
		});

		// Always show the Other Plugins entry when plugin recommendations
		// are enabled. The curated list ships with the plugin, so even if
		// the wp.org enrichment call fails we still have something meaningful
		// to render in that section.
		if (!areAppStorePluginsHidden()) {
			var pluginsLi = document.createElement('li');
			pluginsLi.className = 'app-store-nav-item' + (activeView === 'apps' && activeCategory === '__plugins__' ? ' active' : '');
			pluginsLi.dataset.category = '__plugins__';
			pluginsLi.textContent = t('otherPlugins', __( 'Other Plugins', 'my-apps' ));
			appStoreNav.appendChild(pluginsLi);
		}

		if (!areAppStoreManualLinksHidden()) {
			var addDivider = document.createElement('li');
			addDivider.className = 'app-store-nav-divider';
			appStoreNav.appendChild(addDivider);

			var addAdminLi = document.createElement('li');
			addAdminLi.className = 'app-store-nav-item';
			addAdminLi.dataset.view = 'admin-link';
			addAdminLi.textContent = t('addAdminLink', __( 'Add Admin Link', 'my-apps' ));
			appStoreNav.appendChild(addAdminLi);

			var addWebLi = document.createElement('li');
			addWebLi.className = 'app-store-nav-item';
			addWebLi.dataset.view = 'web-link';
			addWebLi.textContent = t('addWebLink', __( 'Add Web Link', 'my-apps' ));
			appStoreNav.appendChild(addWebLi);
		}

		if (!areAppStorePluginsHidden()) {
			// Plugin directory link
			var divider = document.createElement('li');
			divider.className = 'app-store-nav-divider';
			appStoreNav.appendChild(divider);

			var pluginDirLi = document.createElement('li');
			pluginDirLi.className = 'app-store-nav-item app-store-nav-external';
			var pluginDirLink = document.createElement('a');
			pluginDirLink.href = getPluginInstallUrl();
			pluginDirLink.target = '_top';
			pluginDirLink.textContent = t('pluginDirectory', __( 'Plugin Directory', 'my-apps' ));
			pluginDirLi.appendChild(pluginDirLink);
			appStoreNav.appendChild(pluginDirLi);
		}

		var submitDivider = document.createElement('li');
		submitDivider.className = 'app-store-nav-divider';
		appStoreNav.appendChild(submitDivider);

		var submitLi = document.createElement('li');
		submitLi.className = 'app-store-nav-item app-store-nav-external';
		var submitLink = document.createElement('a');
		submitLink.href = 'https://github.com/WordPress/blueprints/blob/trunk/blueprints/my-wordpress/README.md';
		submitLink.target = '_blank';
		submitLink.rel = 'noopener noreferrer';
		submitLink.textContent = t('submitAnApp', __( 'Submit an App', 'my-apps' ));
		submitLi.appendChild(submitLink);
		appStoreNav.appendChild(submitLi);
	}

	function isJsonTextCandidate(text) {
		var trimmed = String(text || '').trim();
		return trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[';
	}

	function isBlueprintLikeObject(blueprint) {
		return !!(
			blueprint &&
			typeof blueprint === 'object' &&
			(
				blueprint.steps ||
				blueprint.meta ||
				(
					typeof blueprint.$schema === 'string' &&
					blueprint.$schema.indexOf('blueprint') !== -1
				)
			)
		);
	}

	function importCustomBlueprint(blueprint) {
		if (!appStoreData) {
			showToast('Apps are still loading. Try again in a moment.');
			return true;
		}

		var meta = blueprint.meta || {};
		var title = meta.title || 'Untitled App';
		var description = meta.description || '';
		var author = meta.author || '';
		var icon = meta.icon || '';

		// Check for existing app with matching title
		var matchedPath = null;
		if (appStoreData) {
			Object.keys(appStoreData).forEach(function(path) {
				if (appStoreData[path].title === title) {
					matchedPath = path;
				}
			});
		}

		// Grab original categories before removing
		var originalCategories = (matchedPath && appStoreData[matchedPath])
			? appStoreData[matchedPath].categories
			: null;

		// Resolve the true original path (follow existing override chain)
		var overridesPath = matchedPath;
		if (matchedPath && appStoreData[matchedPath]._overrides) {
			overridesPath = appStoreData[matchedPath]._overrides;
		}

		// Use the original path as key for overrides, generate new key for custom apps
		var customPath = overridesPath || ('custom/' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json');
		var matchedApp = matchedPath ? appStoreData[matchedPath] : null;

		if (matchedPath) {
			if (!confirm('An app named "' + title + '" already exists. Override it with your pasted blueprint?')) {
				return true;
			}
			// Only delete if the key changes (avoid re-inserting at end)
			if (matchedPath !== customPath) {
				delete appStoreData[matchedPath];
			}
		}

		var customCategories = originalCategories ? originalCategories.slice() : [];
		if (customCategories.indexOf('Custom') === -1) {
			customCategories.push('Custom');
		}

		var appMeta = {
			title: title,
			description: description,
			author: author,
			categories: customCategories,
			icon: icon
		};

		var actualOverrides = matchedApp && matchedApp._overrides
			? matchedApp._overrides
			: (matchedApp && !matchedApp._custom ? overridesPath : null);
		saveCustomBlueprint(customPath, appMeta, blueprint, actualOverrides);

		// Merge into current data
		appStoreData[customPath] = customBlueprintAppMeta(getCustomBlueprintEntry(customPath), appStoreData);

		buildAppStoreNav(appStoreData);
		navigateToAppStoreCategory('Custom');
		showToast(matchedPath ? '"' + title + '" overridden with custom blueprint' : '"' + title + '" added');
		return true;
	}

	function blueprintGitResources(blueprint) {
		var resources = [];
		(blueprint && Array.isArray(blueprint.steps) ? blueprint.steps : []).forEach(function(step) {
			if (!step) return;
			['pluginData', 'themeData'].forEach(function(key) {
				var data = step[key];
				if (data && data.resource === 'git:directory' && data.url) {
					resources.push({ step: step, data: data });
				}
			});
		});
		return resources;
	}

	function blueprintInstallsGithubRepo(blueprint, repo, source) {
		return blueprintGitResources(blueprint).some(function(resource) {
			return githubReferenceResourceMatchesRepo(resource, repo, source);
		});
	}

	// Catalog source_url identifies the repository even when the app installs
	// from WordPress.org. Only a sole plugin install is unambiguous.
	function blueprintWithGithubSource(blueprint, app, ref) {
		if (!githubReposMatch(githubRepoFromUrl(app && app.source_url), ref.baseRepo)) {
			return blueprint;
		}
		var installs = (blueprint && Array.isArray(blueprint.steps) ? blueprint.steps : []).filter(function(step) {
			return step && step.step === 'installPlugin';
		});
		if (installs.length !== 1) return blueprint;
		var data = installs[0].pluginData;
		if (!data || data.resource !== 'wordpress.org/plugins' || !data.slug) return blueprint;

		var clone = JSON.parse(JSON.stringify(blueprint));
		var step = clone.steps[blueprint.steps.indexOf(installs[0])];
		step.options = step.options || {};
		if (!step.options.targetFolderName) step.options.targetFolderName = data.slug;
		step.pluginData = {
			resource: 'git:directory',
			url: 'https://github.com/' + ref.baseRepo
		};
		return clone;
	}

	function setGithubReferenceResource(step, data, target) {
		target = githubReferenceTargetForResource(data, target);
		step.options = step.options || {};
		if (!step.options.targetFolderName) {
			var folder = deriveTargetFolderName(data);
			if (folder) {
				step.options.targetFolderName = folder;
			}
		}

		data.url = target.url;
		data.ref = target.ref;
		delete data.branch;
		if (target.refType) {
			data.refType = target.refType;
		} else {
			delete data.refType;
		}
	}

	function applyGithubReferenceToBlueprint(blueprint, ref, target, source) {
		var clone;
		try {
			clone = JSON.parse(JSON.stringify(blueprint || {}));
		} catch (e) {
			return null;
		}

		var changed = false;
		blueprintGitResources(clone).forEach(function(resource) {
			if (!githubReferenceResourceMatchesRepo(resource, ref.baseRepo, source)) {
				return;
			}
			setGithubReferenceResource(resource.step, resource.data, target);
			changed = true;
		});

		return changed ? retrofitGitTargetFolderName(clone) : null;
	}

	function findGithubReferencePluginMatch(ref) {
		if (!appStoreData) return null;
		var match = null;
		Object.keys(appStoreData).some(function(path) {
			var app = appStoreData[path];
			if (
				app &&
				app._type === 'plugin' &&
				app._source === 'github' &&
				githubReposMatch(app._baseRepo || app._repo, ref.baseRepo)
			) {
				var blueprintApp = app;
				if (app._baseRepo && !githubReposMatch(app._repo, app._baseRepo)) {
					blueprintApp = cleanCustomBlueprintMeta(app);
					blueprintApp._repo = app._baseRepo;
					if (!isGithubReferenceDistBranch(blueprintApp._ref)) {
						blueprintApp._ref = '';
						blueprintApp._refType = '';
					}
				}
				match = {
					path: path,
					app: app,
					blueprint: buildPluginBlueprint(blueprintApp),
					isPluginFallback: true
				};
				return true;
			}
			return false;
		});
		return match;
	}

	function findGithubReferenceBlueprintMatch(ref) {
		if (!appStoreData) return Promise.resolve(null);

		var paths = Object.keys(appStoreData).filter(function(path) {
			var app = appStoreData[path];
			return app && app._type !== 'plugin';
		});

		var lookups = paths.map(function(path) {
			var app = appStoreData[path];
			var source = customBlueprintActiveGithubSource(path);
			return resolveBlueprintFromUrl(getBlueprintUrl(path))
				.then(function(blueprint) {
					var catalogBlueprint = source && source.catalogBlueprint ? source.catalogBlueprint : blueprint;
					blueprint = blueprintWithGithubSource(blueprint, app, ref);
					if (!blueprintInstallsGithubRepo(blueprint, ref.baseRepo, source)) {
						return null;
					}
					return {
						path: path,
						app: app,
						blueprint: blueprint,
						catalogBlueprint: catalogBlueprint,
						source: source,
						isPluginFallback: false
					};
				})
				.catch(function() {
					return null;
				});
		});

		if (githubReposMatch(ref.baseRepo, MY_APPS_REPO) && getMyAppsBlueprintUrl()) {
			lookups.push(resolveBlueprintFromUrl(getMyAppsBlueprintUrl())
				.then(function(blueprint) {
					if (!blueprintInstallsGithubRepo(blueprint, ref.baseRepo, null)) {
						return null;
					}
					return {
						path: MY_APPS_CUSTOM_BLUEPRINT_PATH,
						app: {
							title: blueprint && blueprint.meta && blueprint.meta.title ? blueprint.meta.title : 'App Launcher',
							description: blueprint && blueprint.meta && blueprint.meta.description ? blueprint.meta.description : '',
							author: blueprint && blueprint.meta && blueprint.meta.author ? blueprint.meta.author : '',
							categories: ['Utility'],
							_custom: true
						},
						blueprint: blueprint,
						source: null,
						isPluginFallback: false
					};
				})
				.catch(function() {
					return null;
				}));
		}

		return Promise.all(lookups).then(function(results) {
			for (var i = 0; i < results.length; i++) {
				if (results[i]) {
					return results[i];
				}
			}
			return findGithubReferencePluginMatch(ref);
		});
	}

	function customCategoryList(categories) {
		var list = Array.isArray(categories) ? categories.slice() : [];
		if (list.indexOf('Custom') === -1) {
			list.push('Custom');
		}
		return list;
	}

	function customPathSlug(value) {
		return String(value || 'app').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';
	}

	function githubReferenceCustomPath(ref) {
		var suffix = ref.kind === 'commit'
			? 'commit-' + githubShortSha(ref.sha)
			: 'pr-' + ref.number;
		return 'custom/' + customPathSlug(ref.baseRepo.replace('/', '-') + '-' + suffix) + '.json';
	}

	function githubReferenceVersionId(ref) {
		var suffix = ref.kind === 'commit' ? ref.sha : ref.number;
		return 'github:' + normalizeGithubRepo(ref.baseRepo) + ':' + ref.kind + ':' + suffix;
	}

	function githubReferenceVersionSource(ref, target) {
		return {
			type: 'github',
			kind: ref.kind,
			input: ref.input || '',
			repo: ref.baseRepo,
			targetRepo: target.repo || ref.baseRepo,
			ref: target.ref || '',
			refType: target.refType || ''
		};
	}

	function pluginMetaWithGithubReference(app, target) {
		var meta = cleanCustomBlueprintMeta(app || {});
		meta.title = app.title || meta.title || '';
		meta.description = app.description || app._note || app._shortDescription || '';
		meta.author = app.author || '';
		meta.categories = app.categories || [];
		meta._type = 'plugin';
		meta._source = 'github';
		meta._baseRepo = app._baseRepo || app._repo || target.repo || '';
		meta._repo = target.repo || app._repo || '';
		meta._url = '';
		meta._ref = target.ref || '';
		meta._refType = target.refType || '';
		meta._slug = app._slug || '';
		meta._icon = app._icon || '';
		meta._shortDescription = app._shortDescription || '';
		meta._note = app._note || '';
		meta._installUrl = meta._repo ? 'https://github.com/' + meta._repo : (app._installUrl || '');
		meta._landingPage = app._landingPage || '';
		meta._launcherUrl = app._launcherUrl || '';
		return meta;
	}

	function saveGithubReferenceBlueprint(match, ref, target, blueprint) {
		var app = match.app || {};
		var blueprintMeta = blueprint.meta || {};
		var isPluginFallback = !!match.isPluginFallback;
		var refLabel = githubReferenceLabel(ref);
		var title = app.title || blueprintMeta.title || ref.repo;

		var appMeta = {
			title: title,
			description: app.description || blueprintMeta.description || '',
			author: app.author || blueprintMeta.author || '',
			categories: customCategoryList(app.categories || blueprintMeta.categories),
			source_url: app.source_url || '',
			icon: app.icon || blueprintMeta.icon || '',
			icon_background: app.icon_background || blueprintMeta.icon_background || '',
			icon_color: app.icon_color || blueprintMeta.icon_color || '',
			icon_shadow: app.icon_shadow !== undefined ? app.icon_shadow : blueprintMeta.icon_shadow
		};

		var customPath = '';
		var overrides = '';
		if (isPluginFallback && match.path) {
			customPath = match.path;
			overrides = match.path;
			appMeta = pluginMetaWithGithubReference(app, target);
		} else if (!match.path) {
			customPath = githubReferenceCustomPath(ref);
		} else if (app._custom && !app._overrides && /^custom\//.test(match.path)) {
			customPath = match.path;
		} else {
			overrides = app._overrides || match.path;
			customPath = overrides;
		}

		if (match.path && match.path !== customPath) {
			delete appStoreData[match.path];
		}

		saveCustomBlueprint(customPath, appMeta, blueprint, overrides, {
			versionId: githubReferenceVersionId(ref),
			versionLabel: refLabel,
			source: Object.assign(githubReferenceVersionSource(ref, target), { catalogBlueprint: match.catalogBlueprint || match.blueprint })
		});
		appStoreData[customPath] = customBlueprintAppMeta(getCustomBlueprintEntry(customPath), appStoreData);

		buildAppStoreNav(appStoreData);
		navigateToAppStoreCategory(isPluginFallback ? '__plugins__' : 'Custom');
		showToast('Using "' + title + '" from ' + refLabel);
	}

	// Replace a single-plugin catalog install with the repository's complete
	// recipe so dependencies are ready before activation. Keep catalog migrations.
	function mergeGithubRepositoryBlueprint(catalog, repository, ref, target) {
		var installs = (catalog.steps || []).filter(function(step) {
			return step && step.step === 'installPlugin';
		});
		if (installs.length !== 1 || !blueprintInstallsGithubRepo(repository, ref.baseRepo, null)) {
			throw new Error('Repository blueprint must install ' + ref.baseRepo + ' and the catalog must identify a single plugin.');
		}
		var recipe = applyGithubReferenceToBlueprint(repository, ref, target, null);
		var clone = JSON.parse(JSON.stringify(catalog));
		var index = catalog.steps.indexOf(installs[0]);
		var folder = getBlueprintInstallPluginSlug(installs[0]);
		blueprintGitResources(recipe).forEach(function(resource) {
			if (githubReferenceResourceMatchesRepo(resource, target.repo, null) && folder) {
				resource.step.options = resource.step.options || {};
				resource.step.options.targetFolderName = folder;
			}
		});
		clone.steps = clone.steps.reduce(function(steps, step, stepIndex) {
			if (stepIndex === index) return steps.concat(recipe.steps);
			var duplicate = recipe.steps.some(function(recipeStep) {
				return JSON.stringify(step) === JSON.stringify(recipeStep);
			});
			if (!duplicate) steps.push(step);
			return steps;
		}, []);
		return clone;
	}

	function resolveGithubOverrideBlueprint(match, ref, target) {
		var catalog = match.catalogBlueprint || match.blueprint;
		var prepared = blueprintWithGithubSource(catalog, match.app, ref);
		var installs = (prepared.steps || []).filter(function(step) {
			return step && step.step === 'installPlugin';
		});
		var fallback = function() {
			return {
				blueprint: applyGithubReferenceToBlueprint(match.blueprint, ref, target, match.source),
				target: githubReferenceTargetForBlueprint(match.blueprint, ref, target, match.source)
			};
		};
		if (installs.length !== 1) return Promise.resolve(fallback());
		var rawRef = target.refType === 'branch' ? 'refs/heads/' + target.ref : target.ref;
		var url = 'https://raw.githubusercontent.com/' + target.repo + '/' + rawRef + '/blueprint.json';
		return fetch(url).then(function(response) {
			if (response.status === 404) return null;
			if (!response.ok) throw new Error('Could not load the repository blueprint. Try again.');
			return response.json();
		}).then(function(repository) {
			if (repository === null) return fallback();
			if (!isBlueprintLikeObject(repository) || !Array.isArray(repository.steps)) throw new Error('Invalid repository blueprint.');
			return { blueprint: mergeGithubRepositoryBlueprint(prepared, repository, ref, target), target: target };
		});
	}

	function importGithubReferenceText(text) {
		var ref = parseGithubReferenceUrl(text);
		if (!ref) {
			return false;
		}

		if (!appStoreData) {
			showToast('Apps are still loading. Try again in a moment.');
			return true;
		}

		showToast('Looking for ' + ref.baseRepo + ' in the App Store');
		Promise.all([
			resolveGithubReferenceTarget(ref),
			findGithubReferenceBlueprintMatch(ref)
		]).then(function(results) {
			var target = results[0];
			var match = results[1];
			if (!match) {
				showToast(
					pluginsLoadState === 'loading'
						? 'Recommendations are still loading. Try again in a moment.'
						: 'No app or blueprint found for ' + ref.baseRepo
				);
				return;
			}

			return resolveGithubOverrideBlueprint(match, ref, target).then(function(result) {
				if (!result.blueprint) throw new Error('No GitHub install step found for ' + ref.baseRepo);
				saveGithubReferenceBlueprint(match, ref, result.target, result.blueprint);
			});
		}).catch(function(error) {
			showToast(error && error.message ? error.message : 'Could not import GitHub URL');
		});

		return true;
	}

	function importBlueprintText(text, options) {
		options = options || {};
		if (!isJsonTextCandidate(text)) {
			return false;
		}

		var blueprint;
		try {
			blueprint = JSON.parse(text);
		} catch (err) {
			if (options.showErrors) {
				showToast('Pasted text is not valid JSON');
			}
			return !!options.consumeInvalid;
		}

		if (!isBlueprintLikeObject(blueprint)) {
			if (options.showErrors) {
				showToast('Pasted JSON is not a valid blueprint');
			}
			return !!options.consumeInvalid;
		}

		return importCustomBlueprint(blueprint);
	}

	function isAppStoreOpenForPaste() {
		return !!(
			installSoftwareModal &&
			installSoftwareModal.classList &&
			installSoftwareModal.classList.contains('active')
		);
	}

	function isActiveElement(element) {
		return !!(element && element.classList && element.classList.contains('active'));
	}

	function isAppStoreGlobalPasteAvailable() {
		if (isAppStoreOpenForPaste()) return true;
		return !(
			isActiveElement(iconEditModal) ||
			isActiveElement(settingsModal) ||
			isActiveElement(bgPicker) ||
			isActiveElement(hiddenPopup) ||
			isActiveElement(contextMenu)
		);
	}

	function isEditablePasteTarget(target) {
		if (!target || target === document || target === window) return false;
		if (target.isContentEditable) return true;
		if (target.closest && target.closest('input, textarea, select, [contenteditable="true"]')) {
			return true;
		}

		return false;
	}

	function isAppStorePasteCandidate(text) {
		return !!(
			normalizeBlueprintsSourceInput(text) ||
			parseGithubReferenceUrl(text) ||
			isJsonTextCandidate(text)
		);
	}

	function ensureAppStoreReadyForPaste() {
		if (appStoreData && pluginsLoadState !== 'loading') {
			return Promise.resolve(appStoreData);
		}

		if (appStoreLoadPromise && pluginsLoadState === 'loading') {
			return appStoreLoadPromise;
		}

		return loadAppStore();
	}

	function importAppStorePasteText(text, options) {
		options = options || {};

		if (importBlueprintsSourceText(text)) {
			if (options.openStore && !isAppStoreOpenForPaste()) {
				openDefaultAppStore();
			}
			return true;
		}

		if (parseGithubReferenceUrl(text)) {
			if (options.openStore && !isAppStoreOpenForPaste()) {
				openDefaultAppStore();
			}

			if (options.waitForAppStore && (!appStoreData || pluginsLoadState === 'loading')) {
				ensureAppStoreReadyForPaste().then(function() {
					importGithubReferenceText(text);
				});
				return true;
			}

			return importGithubReferenceText(text);
		}

		if (!isJsonTextCandidate(text)) {
			return false;
		}

		if (options.openStore && !isAppStoreOpenForPaste()) {
			openDefaultAppStore();
		}

		if (options.waitForAppStore && !appStoreData) {
			ensureAppStoreReadyForPaste().then(function() {
				importBlueprintText(text, { showErrors: true, consumeInvalid: true });
			});
			return true;
		}

		return importBlueprintText(text, { showErrors: true, consumeInvalid: true });
	}

	function bindAppStoreDocumentPaste() {
		if (appStoreDocumentPasteBound) return;
		appStoreDocumentPasteBound = true;
		document.addEventListener('paste', handleAppStoreDocumentPaste, true);
	}

	function handleAppStoreDocumentPaste(e) {
		if (e.defaultPrevented || !isAppStoreGlobalPasteAvailable()) return;
		if (isEditablePasteTarget(e.target)) return;
		if (isAppStoreOpenForPaste() && e.target && installSoftwareModal.contains(e.target)) return;

		var clipboard = e.clipboardData || window.clipboardData;
		var text = clipboard ? clipboard.getData('text') : '';
		if (!text || !isAppStorePasteCandidate(text)) return;

		if (importAppStorePasteText(text, { openStore: true, waitForAppStore: true })) {
			e.preventDefault();
			e.stopPropagation();
		}
	}

	function handleBlueprintPaste(e) {
		if (e.defaultPrevented) return;

		var clipboard = e.clipboardData || window.clipboardData;
		var text = clipboard ? clipboard.getData('text') : '';
		if (!text) return;

		if (importAppStorePasteText(text, { waitForAppStore: true })) {
			e.preventDefault();
			e.stopPropagation();
		}
	}

	function handleBlueprintSearchPaste(e) {
		var clipboard = e.clipboardData || window.clipboardData;
		var text = clipboard ? clipboard.getData('text') : '';
		if (!text) return;

		if (importBlueprintsSourceText(text)) {
			appStoreSearchInput.value = '';
			e.preventDefault();
			e.stopPropagation();
			return;
		}

		if (importGithubReferenceText(text)) {
			appStoreSearchInput.value = '';
			e.preventDefault();
			e.stopPropagation();
			return;
		}

		if (!isJsonTextCandidate(text)) return;

		appStoreSearchInput.value = '';
		if (importBlueprintText(text, { showErrors: true, consumeInvalid: true })) {
			e.preventDefault();
			e.stopPropagation();
			if (appStoreData) {
				filterAppStore();
			}
		}
	}

	function isExplicitGithubUrl(value) {
		return /^https:\/\/github\.com\//i.test(String(value || '').trim());
	}

	function isGithubReferenceSearchValue(value) {
		value = String(value || '').trim();
		return isExplicitGithubUrl(value) ||
			/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/(?:pull\/\d+(?:\/(?:changes|commits)\/[0-9a-f]{7,40})?|commit\/[0-9a-f]{7,40})(?:[\/?#].*)?$/i.test(value);
	}

	function importGithubSearchValue(value, allowShorthandSource) {
		value = String(value || '').trim();
		if (!value) return false;

		var source = normalizeBlueprintsSourceInput(value);
		if (
			source &&
			source.baseUrl &&
			(allowShorthandSource || isExplicitGithubUrl(value) || /^https:\/\/raw\.githubusercontent\.com\//i.test(value))
		) {
			applyBlueprintsSource(source);
			appStoreSearchInput.value = '';
			return true;
		}

		if (isGithubReferenceSearchValue(value) && importGithubReferenceText(value)) {
			appStoreSearchInput.value = '';
			return true;
		}

		return false;
	}

	function handleBlueprintSearchInput(e) {
		var value = appStoreSearchInput.value || '';
		if (importGithubSearchValue(value, !!(e && e.inputType === 'insertFromPaste'))) {
			return true;
		}

		if (!isJsonTextCandidate(value)) {
			return false;
		}

		if (importBlueprintText(value, { showErrors: false, consumeInvalid: false })) {
			appStoreSearchInput.value = '';
			return true;
		}

		return false;
	}

	function bindAppStoreEvents() {
		if (appStoreEventsBound) return;
		appStoreEventsBound = true;

		installSoftwareModal.addEventListener('paste', handleBlueprintPaste);
		appStoreSearchInput.addEventListener('paste', handleBlueprintSearchPaste);
		bindAppStoreDocumentPaste();

		appStoreNav.addEventListener('click', function(e) {
			var item = e.target.closest('.app-store-nav-item');
			if (!item) return;
			if (!item.dataset.view && !item.dataset.category) return;

			appStoreNav.querySelectorAll('.app-store-nav-item').forEach(function(el) {
				el.classList.remove('active');
			});
			item.classList.add('active');

			if (item.dataset.view) {
				showAppStoreView(item.dataset.view);
				return;
			}

			activeCategory = item.dataset.category;
			activeRecipe = null;

			var url = new URL(window.location);
			if (url.searchParams.has('recipe')) {
				url.searchParams.delete('recipe');
				history.replaceState({}, '', url.toString());
			}

			showAppStoreView('apps');
			filterAppStore();
		});

		appStoreSearchInput.addEventListener('input', function(e) {
			if (handleBlueprintSearchInput(e)) {
				filterAppStore();
				return;
			}
			filterAppStore();
		});
		document.addEventListener('keydown', handleAppStoreTypeToSearch);
	}

	function isAppDetailOpen() {
		var sidebar = document.getElementById('app-store-sidebar');
		return !!(sidebar && sidebar.classList.contains('app-store-sidebar-hidden'));
	}

	// While the App Store is open, typing a printable character starts a
	// search there, mirroring handleTypeToSearch for the launcher itself.
	function handleAppStoreTypeToSearch(e) {
		if (!appStoreSearchInput || !isAppStoreOpenForPaste()) return;
		if (activeView !== 'apps') return;
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		if (!e.key || e.key.length !== 1 || ' ' === e.key) return;
		if (document.activeElement === appStoreSearchInput) return;

		var active = document.activeElement;
		if (active && (active.isContentEditable || /^(input|textarea|select)$/i.test(active.tagName))) return;
		// Another modal stacked on top of the App Store owns the keyboard.
		var activeOverlays = document.querySelectorAll('.modal-overlay.active');
		for (var i = 0; i < activeOverlays.length; i++) {
			if (activeOverlays[i] !== installSoftwareModal) return;
		}
		if (document.querySelector('dialog[open]')) return;

		if (isAppDetailOpen()) {
			closeAppDetail();
		}
		appStoreSearchInput.focus();
	}

	function filterAppStore() {
		if (!appStoreData) return;

		var search = (appStoreSearchInput.value || '').toLowerCase();
		renderAppStore(appStoreData, activeCategory, search);
	}

	function navigateToAppStoreCategory(cat) {
		activeCategory = cat;
		activeRecipe = null;

		if (appStoreSearchInput) {
			appStoreSearchInput.value = '';
		}

		var url = new URL(window.location);
		var changed = clearAppStoreDetailPath(url);
		['app', 'plugin', 'recipe'].forEach(function(name) {
			if (url.searchParams.has(name)) {
				url.searchParams.delete(name);
				changed = true;
			}
		});
		if (changed) {
			history.replaceState({}, '', url.toString());
		}

		var sidebar = document.getElementById('app-store-sidebar');
		if (sidebar) {
			sidebar.classList.remove('app-store-sidebar-hidden');
		}

		showAppStoreView('apps');
		appStoreNav.querySelectorAll('.app-store-nav-item').forEach(function(el) {
			el.classList.toggle('active', el.dataset.category === cat);
		});

		filterAppStore();
	}

	function selectCategory(cat) {
		activeCategory = cat;
		activeRecipe = null;
		appStoreHeading.textContent = categoryLabel(cat);

		var url = new URL(window.location);
		if (url.searchParams.has('recipe')) {
			url.searchParams.delete('recipe');
			history.replaceState({}, '', url.toString());
		}

		// Update sidebar selection
		appStoreNav.querySelectorAll('.app-store-nav-item').forEach(function(el) {
			el.classList.toggle('active', el.dataset.category === cat);
		});

		filterAppStore();
	}

	function selectRecipe(recipeKey) {
		if (!recipes[recipeKey]) return;
		activeCategory = '__recipes__';
		activeRecipe = recipeKey;

		// Push URL state so the recipe detail is shareable, browser-back-able,
		// and the modal reopens to the same place after a close.
		var url = new URL(window.location);
		if (url.searchParams.get('recipe') !== recipeKey) {
			url.searchParams.set('recipe', recipeKey);
			history.pushState({ recipe: recipeKey }, '', url.toString());
		}

		// Update sidebar selection
		appStoreNav.querySelectorAll('.app-store-nav-item').forEach(function(el) {
			el.classList.toggle('active', el.dataset.category === '__recipes__');
		});
		filterAppStore();
	}

	// Fallback background for recipes that don't specify their own gradient.
	var defaultGradient = 'linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)';

	// When the same software ships as both a richer "app" entry (apps.json)
	// and a curated plugin (plugins.json), the app
	// wins. Two signals identify a collision: the app's path slug matching
	// the plugin's slug / GitHub repo / URL key, and a case-insensitive
	// title match. Either is enough.
	function dedupePluginsAgainstApps(keys, data) {
		var claimedSlugs = {};
		var claimedTitles = {};
		keys.forEach(function(path) {
			var entry = data[path];
			if (!entry || entry._type === 'plugin') return;
			var slug = appStoreSlugFromPath(path);
			if (slug) claimedSlugs[slug] = true;
			if (entry.title) claimedTitles[entry.title.toLowerCase()] = true;
		});
		return keys.filter(function(path) {
			var entry = data[path];
			if (!entry || entry._type !== 'plugin') return true;
			if (entry.title && claimedTitles[entry.title.toLowerCase()]) return false;
			if (entry._slug && claimedSlugs[entry._slug.toLowerCase()]) return false;
			if (entry._repo) {
				var repoName = entry._repo.split('/').pop();
				if (repoName && claimedSlugs[repoName.toLowerCase()]) return false;
			}
			// URL entries use a "url/<key>" path; the key portion is the
			// curator-chosen identifier and may match an app slug.
			var urlMatch = path.match(/^plugin\/url\/(.+)$/);
			if (urlMatch && claimedSlugs[urlMatch[1].toLowerCase()]) return false;
			return true;
		});
	}

	function renderAppStore(data, category, search) {
		if (appStoreVersionObserver) {
			appStoreVersionObserver.disconnect();
			appStoreVersionObserver = null;
		}
		category = category || DEFAULT_APP_STORE_CATEGORY;
		search = (search || '').toLowerCase();

		if (category === '__plugins__' && areAppStorePluginsHidden()) {
			category = DEFAULT_APP_STORE_CATEGORY;
			activeCategory = category;
		}

		if (category === '__recipes__') {
			if (activeRecipe && recipes[activeRecipe]) {
				renderRecipeDetail(activeRecipe, data, search);
			} else {
				renderRecipesGrid(search);
			}
			return;
		}

		var listEl = document.createElement('div');
		listEl.className = 'app-store-list';
		var versionEntries = [];

		var hasResults = false;
		var matchingRecipeKeys = (search && category !== '__plugins__')
			? getMatchingRecipeKeys(search)
			: [];

		var keys = dedupePluginsAgainstApps(Object.keys(data), data);
		keys.sort(function(a, b) {
			return (data[a].title || '').localeCompare(data[b].title || '', undefined, { sensitivity: 'base' });
		});

		keys.forEach(function(path) {
			var app = data[path];
			if (areAppStorePluginsHidden() && app._type === 'plugin') return;
			app._path = path;

			// Category filter
			if (category === '__plugins__') {
				if (app._type !== 'plugin') return;
			} else if (category !== 'all') {
				var cats = app.categories || [];
				if (cats.indexOf(category) === -1) return;
			}

			// Search filter
			if (search) {
				var haystack = (app.title + ' ' + app.description + ' ' + (app.author || '')).toLowerCase();
				if (haystack.indexOf(search) === -1) return;
			}

			hasResults = true;
			var isPluginEntry = app._type === 'plugin';
			var blueprintUrl = isPluginEntry ? '' : getBlueprintUrl(path);

			var itemEl = document.createElement('div');
			itemEl.className = 'app-store-item' + (isPluginEntry ? ' app-store-item-plugin' : '');

			var iconEl = document.createElement('div');
			iconEl.className = 'app-store-icon';

			appendAppStoreIcon(iconEl, app, app.title);

			var infoEl = document.createElement('div');
			infoEl.className = 'app-store-info';

			if (app.categories && app.categories.length > 0) {
				var catEl = document.createElement('div');
				catEl.className = 'app-store-category';
				app.categories.forEach(function(cat, idx) {
					if (idx > 0) {
						catEl.appendChild(document.createTextNode(' \u00b7 '));
					}
					var catLink = document.createElement('span');
					catLink.className = 'app-store-category-link';
					catLink.textContent = categoryDisplayLabel(cat);
					catLink.addEventListener('click', function(e) {
						e.stopPropagation();
						selectCategory(cat);
					});
					catEl.appendChild(catLink);
				});
				infoEl.appendChild(catEl);
			}

			var titleEl = document.createElement('div');
			titleEl.className = 'app-store-title';
			titleEl.textContent = app.title;

			var descEl = document.createElement('div');
			descEl.className = 'app-store-description';
			descEl.textContent = app.description;

			var metaEl = document.createElement('div');
			metaEl.className = 'app-store-meta';

			var badgeEl = document.createElement('span');
			badgeEl.className = 'app-store-badge';
			badgeEl.textContent = t('freeOpenSource', __( 'Free, open source', 'my-apps' ));
			metaEl.appendChild(badgeEl);

			if (app._custom) {
				metaEl.appendChild(createCustomStatusBadge(path, app, function() {
					renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
				}));
				var versionSwitcher = createCustomVersionSwitcher(path, app, function() {
					renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
				});
				if (versionSwitcher) {
					metaEl.appendChild(versionSwitcher);
				}
			}

			if (app.author) {
				var authorEl = document.createElement('span');
				authorEl.className = 'app-store-author';
				authorEl.textContent = byAuthorLabel(app.author);
				metaEl.appendChild(authorEl);
			}

			infoEl.appendChild(titleEl);
			infoEl.appendChild(descEl);
			infoEl.appendChild(metaEl);

			var actionsEl = document.createElement('div');
			actionsEl.className = 'app-store-actions';
			var versionButton = null;

			if (isPluginEntry) {
				var pluginInstallBtn = document.createElement('button');
				pluginInstallBtn.type = 'button';
				pluginInstallBtn.className = 'app-store-install-btn';
				prepareInstallButton(pluginInstallBtn, app);
				versionButton = pluginInstallBtn;
				(function(p, a) {
					pluginInstallBtn.addEventListener('click', function(e) {
						e.stopPropagation();
						if (e.currentTarget.dataset.defaultLabel === 'Open') {
							openStoreListEntry(p, a, '', e.currentTarget);
							return;
						}
						if (!isPlayground && a._source !== 'wp.org') {
							openPluginDetail(p, a, { autoOpenInstallInfo: true });
							return;
						}
						installPluginApp(a, e.currentTarget);
					});
				})(path, app);
				actionsEl.appendChild(pluginInstallBtn);
			} else if (isPlayground) {
				var installBtn = document.createElement('button');
				installBtn.type = 'button';
				installBtn.className = 'app-store-install-btn';
				prepareInstallButton(installBtn, app);
				versionButton = installBtn;
				(function(p, a, bUrl) {
					installBtn.addEventListener('click', function(e) {
						e.stopPropagation();
						if (e.currentTarget.dataset.defaultLabel === 'Open') {
							openStoreListEntry(p, a, bUrl, e.currentTarget);
							return;
						}
						installBlueprintInPlayground(a, bUrl, e.currentTarget);
					});
				})(path, app, blueprintUrl);
				actionsEl.appendChild(installBtn);
			} else {
				var hostedInstallBtn = document.createElement('button');
				hostedInstallBtn.type = 'button';
				hostedInstallBtn.className = 'app-store-install-btn';
				prepareInstallButton(hostedInstallBtn, app);
				(function(p, a, bUrl) {
					hostedInstallBtn.addEventListener('click', function(e) {
						e.stopPropagation();
						openAppDetail(p, a, bUrl, { autoOpenInstallInfo: true });
					});
				})(path, app, blueprintUrl);
				actionsEl.appendChild(hostedInstallBtn);
			}

			itemEl.appendChild(iconEl);
			itemEl.appendChild(infoEl);
			itemEl.appendChild(actionsEl);

			// Clicking the title or icon opens the in-launcher detail view —
			// blueprint apps render the full app detail (with how-to-install
			// recipe), plugins render a slimmer plugin detail.
			titleEl.classList.add('app-store-title-link');
			iconEl.classList.add('app-store-icon-link');
			(function(p, a, bUrl) {
				var openDetail = function(e) {
					e.stopPropagation();
					if (isPluginEntry) {
						openPluginDetail(p, a, { autoOpenInstallInfo: true });
					} else {
						openAppDetail(p, a, bUrl);
					}
				};
				titleEl.addEventListener('click', openDetail);
				iconEl.addEventListener('click', openDetail);
			})(path, app, blueprintUrl);

			listEl.appendChild(itemEl);
			if (isPlayground && versionButton && isStoreEntryInstalled(app)) {
				versionEntries.push({ item: itemEl, btn: versionButton, app: app, blueprintUrl: blueprintUrl });
			}
		});

		matchingRecipeKeys.forEach(function(recipeKey) {
			var recipeItem = buildRecipeSearchItem(recipeKey);
			if (!recipeItem) return;
			hasResults = true;
			listEl.appendChild(recipeItem);
		});

		appStoreContent.innerHTML = '';

		if (category === '__plugins__') {
			var introEl = document.createElement('p');
			introEl.className = 'app-store-intro';
			introEl.textContent = t('pluginsIntro', __( 'These plugins have been hand-picked as useful additions for a personal WordPress site.', 'my-apps' ));
			appStoreContent.appendChild(introEl);

			if (!hasResults && pluginsLoadState === 'loading') {
				var pluginLoadingEl = document.createElement('div');
				pluginLoadingEl.className = 'app-store-loading';
				pluginLoadingEl.textContent = t('loadingRecommendations', __( 'Loading recommendations…', 'my-apps' ));
				appStoreContent.appendChild(pluginLoadingEl);
			} else if (!hasResults) {
				var pluginEmptyEl = document.createElement('div');
				pluginEmptyEl.className = 'app-store-error';
				pluginEmptyEl.textContent = pluginsLoadState === 'failed'
					? t('recommendationsUnavailable', __( 'Unable to load recommendations right now.', 'my-apps' ))
					: t('noRecommendationsMatch', __( 'No recommendations match your search.', 'my-apps' ));
				appStoreContent.appendChild(pluginEmptyEl);
			} else {
				appStoreContent.appendChild(listEl);
				startStoreListVersionChecks(versionEntries);
			}

			var footerEl = document.createElement('p');
			footerEl.className = 'app-store-footer-link';
			var footerLink = document.createElement('a');
			footerLink.href = getPluginInstallUrl();
			footerLink.target = '_top';
			footerLink.textContent = t('browseAllPlugins', __( 'Browse all WordPress plugins →', 'my-apps' ));
			footerEl.appendChild(footerLink);
			appStoreContent.appendChild(footerEl);
			return;
		}

		if (hasResults) {
			appStoreContent.appendChild(listEl);
			startStoreListVersionChecks(versionEntries);
		} else {
			var emptyEl = document.createElement('div');
			emptyEl.className = 'app-store-error';
			emptyEl.textContent = search ? t('noResultsFound', __( 'No results found.', 'my-apps' )) : t('noAppsFound', __( 'No apps found.', 'my-apps' ));
			appStoreContent.appendChild(emptyEl);
		}
	}

	// ── Recipes ──────────────────────────────────────────────

	var BACK_ARROW_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';

	function findStoreEntryForStep(step) {
		if (!appStoreData || !step) return null;
		if (step.type === 'app' && step.path) {
			var appPath = resolveAppStoreAppPath(step.path, appStoreData);
			if (appPath && appStoreData[appPath]) {
				return { path: appPath, app: appStoreData[appPath] };
			}
		}
		if (step.type === 'plugin' && step.slug) {
			if (areAppStorePluginsHidden()) return null;
			var key = 'plugin/' + step.slug;
			if (appStoreData[key]) return { path: key, app: appStoreData[key] };
		}
		if (step.type === 'github' && step.repo) {
			var match = null;
			Object.keys(appStoreData).forEach(function(p) {
				if (appStoreData[p]._repo === step.repo) match = { path: p, app: appStoreData[p] };
			});
			return match;
		}
		return null;
	}

	function findStoreEntryForAlternative(row) {
		if (!appStoreData || !row || !row.app) return null;
		var appPath = resolveAppStoreAppPath(row.app, appStoreData);
		if (appPath && appStoreData[appPath]) {
			return { path: appPath, app: appStoreData[appPath] };
		}
		return null;
	}

	function recipeSearchHaystack(recipe, key) {
		if (!recipe) return '';

		var stepText = '';
		(recipe.steps || []).forEach(function(step) {
			if (!step) return;
			stepText += ' ' + [
				step.title,
				step.description,
				step.type,
				step.action,
				step.path,
				step.slug,
				step.repo,
				step.url
			].filter(Boolean).join(' ');
		});

		var alternativesText = '';
		(recipe.alternatives || []).forEach(function(row) {
			if (!row) return;
			alternativesText += ' ' + [
				Array.isArray(row.known) ? row.known.join(' ') : '',
				row.app
			].filter(Boolean).join(' ');
		});

		return [
			key,
			recipe.title,
			recipe.tagline,
			recipe.description,
			recipe.learn_more,
			alternativesText,
			stepText
		].filter(Boolean).join(' ').toLowerCase();
	}

	function getMatchingRecipeKeys(search) {
		if (!search || !hasRecipes) return [];

		return Object.keys(recipes)
			.filter(function(key) {
				if (areCoreWordPressRecipesHidden() && isCoreWordPressRecipe(key, recipes[key])) return false;
				return recipeSearchHaystack(recipes[key], key).indexOf(search) !== -1;
			})
			.sort(function(a, b) {
				return (recipes[a].title || '').localeCompare(recipes[b].title || '', undefined, { sensitivity: 'base' });
			});
	}

	function buildRecipeSearchItem(recipeKey) {
		var recipe = recipes[recipeKey];
		if (!recipe) return null;

		var itemEl = document.createElement('div');
		itemEl.className = 'app-store-item app-store-item-recipe';

		var iconEl = document.createElement('div');
		iconEl.className = 'app-store-icon app-store-icon-link';
		iconEl.style.background = recipe.gradient || defaultGradient;
		if (recipe.icon) {
			iconEl.textContent = recipe.icon;
			iconEl.style.fontSize = '24px';
			iconEl.style.lineHeight = '1';
		} else {
			appendGradientIconLetter(iconEl, recipe.title || recipeKey);
		}

		var infoEl = document.createElement('div');
		infoEl.className = 'app-store-info';

		var categoryEl = document.createElement('div');
		categoryEl.className = 'app-store-category';
		categoryEl.textContent = t('whatCanIDo', __( 'What can I do?', 'my-apps' ));
		infoEl.appendChild(categoryEl);

		var titleEl = document.createElement('div');
		titleEl.className = 'app-store-title app-store-title-link';
		titleEl.textContent = recipe.title;
		infoEl.appendChild(titleEl);

		var descEl = document.createElement('div');
		descEl.className = 'app-store-description';
		descEl.textContent = recipe.tagline || recipe.description || '';
		infoEl.appendChild(descEl);

		var stepCount = (recipe.steps && recipe.steps.length) || 0;
		var metaEl = document.createElement('div');
		metaEl.className = 'app-store-meta';
		var badgeEl = document.createElement('span');
		badgeEl.className = 'app-store-badge';
		badgeEl.textContent = stepCountLabel(stepCount);
		metaEl.appendChild(badgeEl);
		infoEl.appendChild(metaEl);

		var actionsEl = document.createElement('div');
		actionsEl.className = 'app-store-actions';
		var viewBtn = document.createElement('button');
		viewBtn.type = 'button';
		viewBtn.className = 'app-store-install-btn';
		viewBtn.textContent = t('view', __( 'View', 'my-apps' ));
		actionsEl.appendChild(viewBtn);

		var openRecipe = function(e) {
			e.stopPropagation();
			selectRecipe(recipeKey);
		};
		titleEl.addEventListener('click', openRecipe);
		iconEl.addEventListener('click', openRecipe);
		viewBtn.addEventListener('click', openRecipe);

		itemEl.appendChild(iconEl);
		itemEl.appendChild(infoEl);
		itemEl.appendChild(actionsEl);

		return itemEl;
	}

	function isCoreWordPressRecipe(recipeKey, recipe) {
		if (!recipe) return false;
		if (recipe.core_wordpress === true || recipe.core_wordpress === '1' || recipe.core_wordpress === 1) {
			return true;
		}
		return !!CORE_WORDPRESS_RECIPE_KEYS[recipeKey];
	}

	function areCoreWordPressRecipesHidden() {
		return wpAdminLinksHidden && !coreWordPressRecipesExpanded;
	}

	function renderRecipesGrid(search) {
		appStoreContent.innerHTML = '';

		var introEl = document.createElement('p');
		introEl.className = 'app-store-intro';
		introEl.textContent = t('recipesIntro', __( 'WordPress can do a lot more than blogging — but turning that into something useful takes knowing which pieces fit together. Each guide shows one useful thing you can build or set up.', 'my-apps' ));
		appStoreContent.appendChild(introEl);

		if (recipesLoadState === 'idle' && !hasRecipes) {
			fetchRecipesCatalog().then(function() {
				if (activeCategory === '__recipes__' && appStoreData) {
					renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
				}
			});
		}
		if (recipesLoadState === 'loading' && !hasRecipes) {
			var loadingEl = document.createElement('div');
			loadingEl.className = 'app-store-loading';
			loadingEl.textContent = t('loadingGuides', __( 'Loading guides…', 'my-apps' ));
			appStoreContent.appendChild(loadingEl);
			return;
		}
		if (recipesLoadState === 'failed' && !hasRecipes) {
			var failedEl = document.createElement('div');
			failedEl.className = 'app-store-error';
			failedEl.textContent = t('guidesUnavailable', __( 'Those guides are unavailable right now. Try Apps instead.', 'my-apps' ));
			appStoreContent.appendChild(failedEl);
			return;
		}

		var grid = document.createElement('div');
		grid.className = 'recipe-grid';

		var visibleRecipeKeys = [];
		var hiddenCoreCount = 0;

		Object.keys(recipes).forEach(function(key) {
			var r = recipes[key];
			if (search) {
				if (recipeSearchHaystack(r, key).indexOf(search) === -1) return;
			}
			if (areCoreWordPressRecipesHidden() && isCoreWordPressRecipe(key, r)) {
				hiddenCoreCount++;
				return;
			}
			visibleRecipeKeys.push(key);
		});

		visibleRecipeKeys.forEach(function(key) {
			var r = recipes[key];
			var card = document.createElement('button');
			card.type = 'button';
			card.className = 'recipe-card';

			var iconEl = document.createElement('div');
			iconEl.className = 'recipe-card-icon';
			iconEl.style.background = r.gradient || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
			iconEl.textContent = r.icon || '✨';
			card.appendChild(iconEl);

			var titleEl = document.createElement('div');
			titleEl.className = 'recipe-card-title';
			titleEl.textContent = r.title;
			card.appendChild(titleEl);

			var taglineEl = document.createElement('div');
			taglineEl.className = 'recipe-card-tagline';
			taglineEl.textContent = r.tagline || '';
			card.appendChild(taglineEl);

			var stepCount = (r.steps && r.steps.length) || 0;
			var metaEl = document.createElement('div');
			metaEl.className = 'recipe-card-meta';
			metaEl.textContent = stepCountLabel(stepCount);
			card.appendChild(metaEl);

			(function(k) {
				card.addEventListener('click', function() { selectRecipe(k); });
			})(key);

			grid.appendChild(card);
		});

		if (visibleRecipeKeys.length > 0) {
			appStoreContent.appendChild(grid);
		}

		if (hiddenCoreCount > 0) {
			var revealWrap = document.createElement('div');
			revealWrap.className = 'recipe-core-toggle';

			var revealButton = document.createElement('button');
			revealButton.type = 'button';
			revealButton.className = 'recipe-core-toggle-button';
			revealButton.textContent = t('showCoreGuides', __( 'Show guides that use WordPress directly', 'my-apps' ));
			revealButton.addEventListener('click', function() {
				coreWordPressRecipesExpanded = true;
				renderRecipesGrid(search);
			});

			revealWrap.appendChild(revealButton);
			appStoreContent.appendChild(revealWrap);
		}

		if (visibleRecipeKeys.length === 0 && hiddenCoreCount === 0) {
			var emptyEl = document.createElement('div');
			emptyEl.className = 'app-store-error';
			emptyEl.textContent = t('noGuidesMatch', __( 'No guides match your search.', 'my-apps' ));
			appStoreContent.appendChild(emptyEl);
		}
	}

	function renderRecipeDetail(recipeKey, data, search) {
		var recipe = recipes[recipeKey];
		if (!recipe) {
			activeRecipe = null;
			renderRecipesGrid(search);
			return;
		}

		appStoreContent.innerHTML = '';

		// Heading: back arrow + parent label. The guide
		// title itself appears in the hero below.
		appStoreHeading.innerHTML = '';
		var backBtn = document.createElement('button');
		backBtn.type = 'button';
		backBtn.className = 'app-detail-back';
		backBtn.innerHTML = BACK_ARROW_SVG;
		var backLabel = document.createElement('span');
		backLabel.className = 'app-detail-back-label';
		backLabel.textContent = t('whatCanIDo', __( 'What can I do?', 'my-apps' ));
		backBtn.appendChild(backLabel);
		backBtn.addEventListener('click', function() {
			activeRecipe = null;

			var url = new URL(window.location);
			if (url.searchParams.has('recipe')) {
				url.searchParams.delete('recipe');
				history.pushState({}, '', url.toString());
			}

			appStoreHeading.textContent = categoryLabel('__recipes__');
			filterAppStore();
		});
		appStoreHeading.appendChild(backBtn);

		// Hero
		var hero = document.createElement('div');
		hero.className = 'recipe-hero';

		var heroIcon = document.createElement('div');
		heroIcon.className = 'recipe-hero-icon';
		heroIcon.style.background = recipe.gradient || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
		heroIcon.textContent = recipe.icon || '✨';
		hero.appendChild(heroIcon);

		var heroText = document.createElement('div');
		heroText.className = 'recipe-hero-text';
		var heroTitle = document.createElement('div');
		heroTitle.className = 'recipe-hero-title';
		heroTitle.textContent = recipe.title;
		heroText.appendChild(heroTitle);
		var heroTagline = document.createElement('div');
		heroTagline.className = 'recipe-hero-tagline';
		heroTagline.textContent = recipe.tagline || '';
		heroText.appendChild(heroTagline);
		hero.appendChild(heroText);
		appStoreContent.appendChild(hero);

		// Description
		if (recipe.description) {
			var descEl = document.createElement('p');
			descEl.className = 'recipe-description';
			descEl.textContent = recipe.description;
			appStoreContent.appendChild(descEl);
		}

		if (recipe.alternatives && recipe.alternatives.length) {
			appStoreContent.appendChild(buildRecipeAlternativesTable(recipe.alternatives));
		}

		// Steps
		var stepsEl = document.createElement('ol');
		stepsEl.className = 'recipe-steps';

		(recipe.steps || []).forEach(function(step) {
			// On my.wordpress.net / Playground a site is private by default, so
			// steps tagged "self-hosted" (e.g., the privacy plugins) don't apply.
			if (!recipeContextApplies(step.context)) return;

			var stepLi = document.createElement('li');
			stepLi.className = 'recipe-step' + (step.optional ? ' recipe-step-optional' : '');

			var stepTitle = document.createElement('h4');
			stepTitle.className = 'recipe-step-title';
			stepTitle.textContent = step.title || '';
			if (step.optional) {
				var optionalBadge = document.createElement('span');
				optionalBadge.className = 'recipe-step-optional-badge';
				optionalBadge.textContent = t('optional', __( 'Optional', 'my-apps' ));
				stepTitle.appendChild(document.createTextNode(' '));
				stepTitle.appendChild(optionalBadge);
			}
			stepLi.appendChild(stepTitle);

			if (step.description) {
				var stepDesc = document.createElement('p');
				stepDesc.className = 'recipe-step-description';
				stepDesc.textContent = step.description;
				stepLi.appendChild(stepDesc);
			}

			var entry = findStoreEntryForStep(step);
			if (entry) {
				stepLi.appendChild(buildRecipeStepCard(entry.path, entry.app));
			} else if (step.action === 'backup-site' && isPlayground) {
				stepLi.appendChild(buildRecipeBackupAction(step));
			} else if (step.type === 'note' && step.url) {
				var linkWrap = document.createElement('div');
				linkWrap.className = 'recipe-step-actions';
				var linkEl = document.createElement('a');
				linkEl.className = 'recipe-step-link';
				var stepUrl = toAbsoluteUrl(step.url) || step.url;
				linkEl.href = stepUrl;
				var isExternalStepUrl = false;
				try {
					isExternalStepUrl = (new URL(stepUrl, window.location.href)).origin !== window.location.origin;
				} catch (e) {}
				if (isExternalStepUrl) {
					linkEl.target = '_blank';
					linkEl.rel = 'noopener noreferrer';
				}
				linkEl.textContent = (step.url_label || t('open', __( 'Open', 'my-apps' ))) + ' →';
				linkWrap.appendChild(linkEl);
				stepLi.appendChild(linkWrap);
			} else if (step.type !== 'note') {
				// Plugin/app referenced but not yet in appStoreData (e.g., recommended-plugins still loading).
				var pendingEl = document.createElement('div');
				pendingEl.className = 'recipe-step-pending';
				pendingEl.textContent = pluginsLoadState === 'loading' ? t('loading', __( 'Loading…', 'my-apps' )) : t('referenceUnavailable', __( 'Reference unavailable.', 'my-apps' ));
				stepLi.appendChild(pendingEl);
			}

			stepsEl.appendChild(stepLi);
		});
		appStoreContent.appendChild(stepsEl);

		if (recipe.learn_more) {
			var learnEl = document.createElement('p');
			learnEl.className = 'recipe-learn-more';
			var learnLink = document.createElement('a');
			learnLink.href = recipe.learn_more;
			learnLink.target = '_blank';
			learnLink.rel = 'noopener noreferrer';
			learnLink.textContent = t('readWhyThisMatters', __( 'Read why this matters →', 'my-apps' ));
			learnEl.appendChild(learnLink);
			appStoreContent.appendChild(learnEl);
		}
	}

	// A step can ask Playground to download a full site backup, so the guide
	// does the work instead of describing where to click.
	function buildRecipeBackupAction(step) {
		var wrap = document.createElement('div');
		wrap.className = 'recipe-step-actions';

		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'recipe-step-action';
		var defaultLabel = step.action_label || t('downloadBackup', __( 'Download Backup', 'my-apps' ));
		btn.textContent = defaultLabel;

		btn.addEventListener('click', function() {
			if (btn.disabled) return;
			btn.disabled = true;
			btn.classList.add('is-busy');
			btn.textContent = t('preparingBackup', __( 'Preparing backup…', 'my-apps' ));

			requestPlaygroundBackup(function(result) {
				btn.disabled = false;
				btn.classList.remove('is-busy');
				btn.textContent = defaultLabel;
				if (result && result.status === 'success') {
					showToast(t('backupDownloaded', __( 'Backup downloaded.', 'my-apps' )));
					return;
				}
				showToast(playgroundBackupErrorMessage(result), { type: 'error' });
			});
		});

		wrap.appendChild(btn);
		return wrap;
	}

	function buildRecipeAlternativesTable(alternatives) {
		var wrap = document.createElement('div');
		wrap.className = 'recipe-alternatives';

		var table = document.createElement('table');
		table.className = 'recipe-alternatives-table';

		var thead = document.createElement('thead');
		var headRow = document.createElement('tr');
		var knownHead = document.createElement('th');
		knownHead.scope = 'col';
		knownHead.textContent = t('appsYouKnow', __( 'Apps you know', 'my-apps' ));
		headRow.appendChild(knownHead);
		var installHead = document.createElement('th');
		installHead.scope = 'col';
		installHead.textContent = t('installInWordPress', __( 'Install in WordPress', 'my-apps' ));
		headRow.appendChild(installHead);
		thead.appendChild(headRow);
		table.appendChild(thead);

		var tbody = document.createElement('tbody');
		alternatives.forEach(function(row) {
			if (!row || !Array.isArray(row.known) || !row.known.length) return;

			var tr = document.createElement('tr');

			var knownCell = document.createElement('td');
			knownCell.className = 'recipe-alternatives-known';
			row.known.forEach(function(name, index) {
				if (!name) return;
				if (index > 0) {
					knownCell.appendChild(document.createTextNode(' '));
				}
				var chip = document.createElement('span');
				chip.className = 'recipe-alternatives-known-item';
				chip.textContent = name;
				knownCell.appendChild(chip);
			});
			tr.appendChild(knownCell);

			var appCell = document.createElement('td');
			appCell.className = 'recipe-alternatives-app';
			var entry = findStoreEntryForAlternative(row);
			if (entry) {
				appCell.appendChild(buildRecipeStepCard(entry.path, entry.app));
			} else {
				var pendingEl = document.createElement('div');
				pendingEl.className = 'recipe-step-pending';
				pendingEl.textContent = t('referenceUnavailable', __( 'Reference unavailable.', 'my-apps' ));
				appCell.appendChild(pendingEl);
			}
			tr.appendChild(appCell);

			tbody.appendChild(tr);
		});

		table.appendChild(tbody);
		wrap.appendChild(table);
		return wrap;
	}

	function buildRecipeStepCard(path, app) {
		app._path = path;
		var isPluginEntry = app._type === 'plugin';
		var blueprintUrl = isPluginEntry ? '' : getBlueprintUrl(path);

		var card = document.createElement('div');
		card.className = 'recipe-step-card' + (isPluginEntry ? ' recipe-step-card-plugin' : '');

		var iconEl = document.createElement('div');
		iconEl.className = 'recipe-step-icon';

		appendAppStoreIcon(iconEl, app, app.title);
		card.appendChild(iconEl);

		var info = document.createElement('div');
		info.className = 'recipe-step-info';

		var titleEl = document.createElement('div');
		titleEl.className = 'recipe-step-card-title';
		titleEl.textContent = app.title;
		info.appendChild(titleEl);

		if (app.author) {
			var authorEl = document.createElement('div');
			authorEl.className = 'recipe-step-card-author';
			authorEl.textContent = byAuthorLabel(app.author);
			info.appendChild(authorEl);
		}
		card.appendChild(info);

		var actions = document.createElement('div');
		actions.className = 'recipe-step-card-actions';

		if (isPluginEntry) {
			var pluginBtn = document.createElement('button');
			pluginBtn.type = 'button';
			pluginBtn.className = 'app-store-install-btn';
			prepareInstallButton(pluginBtn, app);
			(function(p, a) {
				pluginBtn.addEventListener('click', function(e) {
					e.stopPropagation();
					if (!isPlayground && a._source !== 'wp.org') {
						openPluginDetail(p, a);
						return;
					}
					installPluginApp(a, e.currentTarget);
				});
			})(path, app);
			actions.appendChild(pluginBtn);
		} else if (isPlayground) {
			var installBtn = document.createElement('button');
			installBtn.type = 'button';
			installBtn.className = 'app-store-install-btn';
			prepareInstallButton(installBtn, app);
			(function(a, bUrl) {
				installBtn.addEventListener('click', function(e) {
					e.stopPropagation();
					installBlueprintInPlayground(a, bUrl, e.currentTarget);
				});
			})(app, blueprintUrl);
			actions.appendChild(installBtn);
		} else {
			var hostedInstallBtn = document.createElement('button');
			hostedInstallBtn.type = 'button';
			hostedInstallBtn.className = 'app-store-install-btn';
			prepareInstallButton(hostedInstallBtn, app);
			(function(p, a, bUrl) {
				hostedInstallBtn.addEventListener('click', function(e) {
					e.stopPropagation();
					openAppDetail(p, a, bUrl, { autoOpenInstallInfo: true });
				});
			})(path, app, blueprintUrl);
			actions.appendChild(hostedInstallBtn);
		}
		card.appendChild(actions);

		// Title/icon opens the full detail — apps get the app detail with
		// blueprint steps, plugins get the slimmer plugin detail.
		titleEl.classList.add('app-store-title-link');
		iconEl.classList.add('app-store-icon-link');
		(function(p, a, bUrl) {
			var openDetail = function(e) {
				e.stopPropagation();
				if (isPluginEntry) {
					openPluginDetail(p, a);
				} else {
					openAppDetail(p, a, bUrl);
				}
			};
			titleEl.addEventListener('click', openDetail);
			iconEl.addEventListener('click', openDetail);
		})(path, app, blueprintUrl);

		return card;
	}

	// ── Plugin Detail Page ──────────────────────────────────

	function openPluginDetail(pluginPath, plugin, options) {
		savedAppStoreScrollTop = appStoreContent.scrollTop;
		history.pushState({ pluginDetail: pluginPath }, '', appStoreDetailUrl(pluginPath, 'plugin'));
		renderPluginDetail(pluginPath, plugin, options);
	}

	function closePluginDetail() {
		var listUrl = appStoreListUrl();
		if (listUrl !== window.location.href) {
			history.pushState({}, '', listUrl);
		}

		if (appStoreData) {
			renderAppStore(appStoreData, activeCategory, (appStoreSearchInput.value || '').toLowerCase());
		}

		// Recipe-detail rendering sets its own heading (back arrow + title);
		// don't clobber it.
		if (!(activeCategory === '__recipes__' && activeRecipe)) {
			appStoreHeading.textContent = categoryLabel(activeCategory);
		}

		var sidebar = document.getElementById('app-store-sidebar');
		sidebar.classList.remove('app-store-sidebar-hidden');

		appStoreContent.scrollTop = savedAppStoreScrollTop;
	}

	function renderPluginDetail(pluginPath, plugin, options) {
		options = options || {};
		plugin._path = pluginPath;
		var sidebar = document.getElementById('app-store-sidebar');
		sidebar.classList.add('app-store-sidebar-hidden');

		appStoreHeading.innerHTML = '';
		var backBtn = document.createElement('button');
		backBtn.type = 'button';
		backBtn.className = 'app-detail-back';
		backBtn.innerHTML = BACK_ARROW_SVG;
		var backLabel = document.createElement('span');
		backLabel.className = 'app-detail-back-label';
		backLabel.textContent = categoryLabel(activeCategory);
		backBtn.appendChild(backLabel);
		backBtn.addEventListener('click', closePluginDetail);
		appStoreHeading.appendChild(backBtn);

		var detail = document.createElement('div');
		detail.className = 'app-detail';

		// Header: icon + title + author + Install
		var headerEl = document.createElement('div');
		headerEl.className = 'app-detail-header';

		var iconEl = document.createElement('div');
		iconEl.className = 'app-detail-icon';
		appendAppStoreIcon(iconEl, plugin, plugin.title);

		var headerInfo = document.createElement('div');
		headerInfo.className = 'app-detail-header-info';

		var titleEl = document.createElement('h3');
		titleEl.className = 'app-detail-title';
		titleEl.textContent = plugin.title;

		var subtitleEl = document.createElement('div');
		subtitleEl.className = 'app-detail-subtitle';
		subtitleEl.textContent = plugin.author ? byAuthorLabel(plugin.author) : '';

		var metaRow = document.createElement('div');
		metaRow.className = 'app-detail-meta-row';
		var badge = document.createElement('span');
		badge.className = 'app-store-badge';
		badge.textContent = t('freeOpenSource', __( 'Free, open source', 'my-apps' ));
		metaRow.appendChild(badge);
		if (plugin._custom) {
			metaRow.appendChild(createCustomStatusBadge(pluginPath, plugin, function() {
				closePluginDetail();
				renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
			}));
			var pluginVersionSwitcher = createCustomVersionSwitcher(pluginPath, plugin, function(updatedPlugin) {
				renderPluginDetail(pluginPath, updatedPlugin, options);
			});
			if (pluginVersionSwitcher) {
				metaRow.appendChild(pluginVersionSwitcher);
			}
		}
		if (plugin.categories && plugin.categories.length) {
			var catSpan = document.createElement('span');
			catSpan.className = 'app-detail-categories';
			catSpan.textContent = plugin.categories.map(categoryDisplayLabel).join(' · ');
			metaRow.appendChild(catSpan);
		}

		headerInfo.appendChild(titleEl);
		headerInfo.appendChild(subtitleEl);
		headerInfo.appendChild(metaRow);

		var headerActions = document.createElement('div');
		headerActions.className = 'app-detail-header-actions';

		var pluginInstallInfoEl = document.createElement('div');
		pluginInstallInfoEl.className = 'app-store-blueprint-info';

		var installBtn = document.createElement('button');
		installBtn.type = 'button';
		installBtn.className = 'app-store-install-btn app-detail-install-btn';
		prepareInstallButton(installBtn, plugin);
		installBtn.addEventListener('click', function() {
			installPluginApp(plugin, installBtn, pluginInstallInfoEl);
		});

		var pluginBlueprint = buildPluginBlueprint(plugin);
		var uninstallSlug = plugin._source === 'wp.org'
			? plugin._slug
			: (plugin._source === 'github' ? getSingleBlueprintPluginSlug(pluginBlueprint) : '');
		var uninstallBtn = uninstallSlug
			? createAppStoreUninstallButton(uninstallSlug, {
				onSuccess: function() {
					if (!installBtn.dataset.manualZipUrl) prepareInstallButton(installBtn, plugin);
					renderInstalledVersionHint(metaRow, pluginBlueprint);
				}
			})
			: null;
		renderInstalledVersionHint(metaRow, pluginBlueprint);

		var shareBtn = document.createElement('a');
		shareBtn.href = appStoreDetailUrl(pluginPath, 'plugin');
		shareBtn.className = 'app-detail-share-btn';
		shareBtn.title = t('copyLink', __( 'Copy link', 'my-apps' ));
		shareBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/></svg>';
		shareBtn.addEventListener('click', function(e) {
			if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			e.preventDefault();
			copyTextToClipboard(shareBtn.href).then(function() {
				showToast('Link copied');
			}, function() {
				showToast('Could not copy link', { type: 'error' });
			});
		});

		headerActions.appendChild(installBtn);
		if (uninstallBtn) {
			headerActions.appendChild(uninstallBtn);
		}
		headerActions.appendChild(shareBtn);

		headerEl.appendChild(iconEl);
		headerEl.appendChild(headerInfo);
		headerEl.appendChild(headerActions);

		detail.appendChild(headerEl);
		detail.appendChild(pluginInstallInfoEl);

		// About section: prefer the curated note, then short description, then description
		var aboutText = plugin._note || plugin._shortDescription || plugin.description || '';
		if (aboutText) {
			var aboutSection = document.createElement('div');
			aboutSection.className = 'app-detail-section';
			var aboutTitle = document.createElement('h4');
			aboutTitle.textContent = t('about', __( 'About', 'my-apps' ));
			aboutSection.appendChild(aboutTitle);
			var aboutP = document.createElement('p');
			aboutP.textContent = aboutText;
			aboutSection.appendChild(aboutP);
			detail.appendChild(aboutSection);
		}

		// Source link
		var sourceUrl = '';
		var sourceLabel = '';
		if (plugin._source === 'github' && plugin._repo) {
			sourceUrl = 'https://github.com/' + plugin._repo;
			sourceLabel = 'github.com/' + plugin._repo;
		} else if (plugin._source === 'url' && plugin._url) {
			sourceUrl = plugin._url;
			try {
				var parsedUrl = new URL(plugin._url);
				sourceLabel = parsedUrl.hostname + parsedUrl.pathname;
			} catch (e) {
				sourceLabel = plugin._url;
			}
		} else if (plugin._source === 'wp.org' && plugin._slug) {
			sourceUrl = 'https://wordpress.org/plugins/' + plugin._slug + '/';
			sourceLabel = 'wordpress.org/plugins/' + plugin._slug + '/';
		}
		if (sourceUrl) {
			var sourceSection = document.createElement('div');
			sourceSection.className = 'app-detail-section';
			var sourceTitle = document.createElement('h4');
			sourceTitle.textContent = t('source', __( 'Source', 'my-apps' ));
			sourceSection.appendChild(sourceTitle);
			var sourceLink = document.createElement('a');
			sourceLink.href = sourceUrl;
			sourceLink.target = '_blank';
			sourceLink.rel = 'noopener noreferrer';
			sourceLink.className = 'app-detail-recipe-link';
			sourceLink.textContent = sourceLabel;
			sourceSection.appendChild(sourceLink);
			detail.appendChild(sourceSection);
		}

		appStoreContent.innerHTML = '';
		appStoreContent.appendChild(detail);

		if (isPlayground && options.playgroundInstallFallbackMessage) {
			showManualPluginInstall(plugin, pluginInstallInfoEl, installBtn);
		} else if (!isPlayground && plugin._source !== 'wp.org') {
			installBtn.classList.add('is-blueprint-loading');
			checkBlueprintPluginVersions(pluginBlueprint).then(function() {
				if (detail.isConnected) showManualPluginInstall(plugin, pluginInstallInfoEl, installBtn);
			});
		}
	}

	// ── App Detail Page ──────────────────────────────────────

	function openAppDetail(appPath, app, blueprintUrl, options) {
		savedAppStoreScrollTop = appStoreContent.scrollTop;

		// Push URL state so the detail page is shareable
		history.pushState({ appDetail: appPath }, '', appStoreDetailUrl(appPath, 'app'));

		renderAppDetail(appPath, app, blueprintUrl, options);
	}

	function closeAppDetail() {
		// Go back to the list — drop the detail slug and the ?app param
		var listUrl = appStoreListUrl();
		if (listUrl !== window.location.href) {
			history.pushState({}, '', listUrl);
		}

		// Re-render the list
		if (appStoreData) {
			renderAppStore(appStoreData, activeCategory, (appStoreSearchInput.value || '').toLowerCase());
		}

		// Restore heading. Recipe detail rendering sets its own heading
		// (back arrow + title), so don't clobber it.
		if (!(activeCategory === '__recipes__' && activeRecipe)) {
			appStoreHeading.textContent = categoryLabel(activeCategory);
		}

		// Show sidebar
		var sidebar = document.getElementById('app-store-sidebar');
		sidebar.classList.remove('app-store-sidebar-hidden');

		appStoreContent.scrollTop = savedAppStoreScrollTop;
	}

	function renderAppDetail(appPath, app, blueprintUrl, options) {
		options = options || {};
		app._path = appPath;

		// Hide sidebar — detail page is full-width in the main area
		var sidebar = document.getElementById('app-store-sidebar');
		sidebar.classList.add('app-store-sidebar-hidden');

		// Update heading: back arrow + parent label, all clickable.
		appStoreHeading.innerHTML = '';

		var backBtn = document.createElement('button');
		backBtn.type = 'button';
		backBtn.className = 'app-detail-back';
		backBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>';
		var backLabel = document.createElement('span');
		backLabel.className = 'app-detail-back-label';
		backLabel.textContent = categoryLabel(activeCategory);
		backBtn.appendChild(backLabel);
		backBtn.addEventListener('click', closeAppDetail);

		appStoreHeading.appendChild(backBtn);

		// Build detail content
		var detail = document.createElement('div');
		detail.className = 'app-detail';

		// ── Header row: icon + title + install ──
		var headerEl = document.createElement('div');
		headerEl.className = 'app-detail-header';

		var iconEl = document.createElement('div');
		iconEl.className = 'app-detail-icon';
		appendAppStoreIcon(iconEl, app, app.title);

		var headerInfo = document.createElement('div');
		headerInfo.className = 'app-detail-header-info';

		var titleEl = document.createElement('h3');
		titleEl.className = 'app-detail-title';
		titleEl.textContent = app.title;

		var subtitleEl = document.createElement('div');
		subtitleEl.className = 'app-detail-subtitle';
		subtitleEl.textContent = app.author ? byAuthorLabel(app.author) : '';

		var metaRow = document.createElement('div');
		metaRow.className = 'app-detail-meta-row';

		var badge = document.createElement('span');
		badge.className = 'app-store-badge';
		badge.textContent = t('freeOpenSource', __( 'Free, open source', 'my-apps' ));
		metaRow.appendChild(badge);

		if (app._custom) {
			metaRow.appendChild(createCustomStatusBadge(appPath, app, function() {
				closeAppDetail();
				renderAppStore(appStoreData, activeCategory, currentAppStoreSearch());
			}));
			var detailVersionSwitcher = createCustomVersionSwitcher(appPath, app, function(updatedApp) {
				renderAppDetail(appPath, updatedApp, getBlueprintUrl(appPath));
			});
			if (detailVersionSwitcher) {
				metaRow.appendChild(detailVersionSwitcher);
			}
		}

		if (app.categories && app.categories.length) {
			var catSpan = document.createElement('span');
			catSpan.className = 'app-detail-categories';
			catSpan.textContent = app.categories.map(categoryDisplayLabel).join(' \u00b7 ');
			metaRow.appendChild(catSpan);
		}

		headerInfo.appendChild(titleEl);
		headerInfo.appendChild(subtitleEl);
		headerInfo.appendChild(metaRow);

		var headerActions = document.createElement('div');
		headerActions.className = 'app-detail-header-actions';

		var blueprintInfoEl = document.createElement('div');
		blueprintInfoEl.className = 'app-store-blueprint-info';

		var installBtn;
		if (isPlayground) {
			installBtn = document.createElement('button');
			installBtn.type = 'button';
			installBtn.className = 'app-store-install-btn app-detail-install-btn';
			prepareInstallButton(installBtn, app);
			installBtn.addEventListener('click', function() {
				installBlueprintInPlayground(app, blueprintUrl, installBtn, { fallbackInfoEl: blueprintInfoEl });
			});
		} else {
			installBtn = document.createElement('button');
			installBtn.type = 'button';
			installBtn.className = 'app-store-install-btn app-detail-install-btn';
			prepareInstallButton(installBtn, app);
			installBtn.addEventListener('click', function() {
				installBlueprintOnHost(app, blueprintUrl, blueprintInfoEl, installBtn);
			});
		}
		var appUninstallBtn = null;

		var shareUrl = appShareUrlForPath(appPath);
		var shareBtn = document.createElement(shareUrl ? 'a' : 'button');
		if (shareUrl) {
			shareBtn.href = shareUrl;
			appPublicShareUrlPromise(appPath, blueprintUrl).then(function(publicUrl) {
				if (publicUrl) shareBtn.href = publicUrl;
			});
		} else {
			shareBtn.type = 'button';
		}
		shareBtn.className = 'app-detail-share-btn';
		shareBtn.title = shareUrl ? t('copyLink', __( 'Copy link', 'my-apps' )) : 'Copy blueprint';
		shareBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/></svg>';
		shareBtn.addEventListener('click', function(e) {
			e.stopPropagation();
			if (shareUrl) {
				if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
				e.preventDefault();
				copyTextToClipboard(shareBtn.href).then(function() {
					showToast('Link copied');
				}, function() {
					showToast('Could not copy link', { type: 'error' });
				});
				return;
			}
			appShareBlueprintPromise(appPath, blueprintUrl).then(function(blueprint) {
				return copyTextToClipboard(JSON.stringify(blueprint || {}, null, '\t'));
			}).then(function() {
				showToast('Blueprint copied');
			}, function() {
				showToast('Could not copy blueprint', { type: 'error' });
			});
		});

		headerActions.appendChild(installBtn);
		headerActions.appendChild(shareBtn);
		var startsPendingAutoInstall = !!pendingAutoInstall && !pendingAutoInstall.started && appStoreAppPathsMatch(pendingAutoInstall.path, appPath);
		if (!isPlayground) installBtn.classList.add('is-blueprint-loading');
		maybeStartPendingAutoInstall(appPath, app, blueprintUrl, installBtn, blueprintInfoEl);

		headerEl.appendChild(iconEl);
		headerEl.appendChild(headerInfo);
		headerEl.appendChild(headerActions);

		detail.appendChild(headerEl);
		detail.appendChild(blueprintInfoEl);

		// ── Screenshots ── populated once the blueprint (or gallery index)
		// fetch below resolves; empty until then.
		var screenshotsEl = document.createElement('div');
		screenshotsEl.className = 'app-detail-screenshots';
		detail.appendChild(screenshotsEl);

		// ── Description ──
		var descSection = document.createElement('div');
		descSection.className = 'app-detail-section';

		var descTitle = document.createElement('h4');
		descTitle.textContent = t('description', __( 'Description', 'my-apps' ));
		descSection.appendChild(descTitle);

		var descText = document.createElement('p');
		descText.textContent = app.description;
		descSection.appendChild(descText);

		if (typeof app.source_url === 'string' && /^https?:\/\//i.test(app.source_url)) {
			var sourceLink = document.createElement('a');
			sourceLink.href = app.source_url;
			sourceLink.target = '_blank';
			sourceLink.rel = 'noopener noreferrer';
			sourceLink.className = 'app-detail-recipe-link';
			sourceLink.textContent = __( 'Source code', 'my-apps' );
			descSection.appendChild(sourceLink);
		}

		detail.appendChild(descSection);

		// ── Installation steps fetched from the individual blueprint JSON ──
		var recipeSection = document.createElement('div');
		recipeSection.className = 'app-detail-section';

		var recipeTitle = document.createElement('h4');
		recipeTitle.textContent = t('howToInstall', __( 'How to install', 'my-apps' ));
		recipeSection.appendChild(recipeTitle);

		var recipeLoading = document.createElement('p');
		recipeLoading.className = 'app-detail-comp-loading';
		recipeLoading.textContent = t('loadingInstallationSteps', __( 'Loading installation steps…', 'my-apps' ));
		recipeSection.appendChild(recipeLoading);

		detail.appendChild(recipeSection);

		appStoreContent.innerHTML = '';
		appStoreContent.appendChild(detail);

		// Fetch the individual blueprint to show recipe steps
		var customBlueprints = getCustomBlueprints();
		var blueprintPromise = customBlueprints[appPath]
			? Promise.resolve(customBlueprints[appPath].blueprint)
			: fetch(blueprintUrl).then(function(res) { return res.json(); });

		blueprintPromise
			.then(function(blueprint) {
				recipeLoading.remove();
				if (!detail.isConnected) return;
				if (blueprint && blueprint.launcher_url) {
					app._launcherUrl = blueprint.launcher_url;
				}
				if (!installBtn.disabled && !installBtn.dataset.manualZipUrl) {
					prepareInstallButton(installBtn, app, blueprint);
				}
				if (isPlayground && options.playgroundInstallFallbackMessage) {
					showManualBlueprintInstall(
						blueprintUrl,
						blueprint,
						blueprintInfoEl,
						installBtn,
						options.playgroundInstallFallbackMessage
					);
				}
				var hostVersionCheckPromise = isPlayground ? Promise.resolve({}) : checkBlueprintPluginVersions(blueprint);
				renderInstalledVersionHint(metaRow, blueprint);
				if (!isPlayground && !startsPendingAutoInstall) {
					var manualReason = getHostBlueprintManualReason(getHostBlueprintInstallPlan(blueprint));
					if (manualReason) {
						hostVersionCheckPromise.then(function() {
							if (detail.isConnected) {
								showManualBlueprintInstall(blueprintUrl, blueprint, blueprintInfoEl, installBtn, manualReason);
							}
						});
					} else {
						installBtn.classList.remove('is-blueprint-loading');
						if (options.autoOpenInstallInfo) {
							installBlueprintOnHost(app, blueprintUrl, blueprintInfoEl, installBtn, { blueprint: blueprint });
						}
					}
				} else if (!isPlayground) {
					installBtn.classList.remove('is-blueprint-loading');
				}

				var singlePluginSlug = getSingleBlueprintPluginSlug(blueprint);
				if (!appUninstallBtn && singlePluginSlug) {
					appUninstallBtn = createAppStoreUninstallButton(singlePluginSlug, {
						onSuccess: function() {
							if (!installBtn.dataset.manualZipUrl) prepareInstallButton(installBtn, app, blueprint);
							renderInstalledVersionHint(metaRow, blueprint);
						}
					});
					if (appUninstallBtn) {
						headerActions.insertBefore(appUninstallBtn, shareBtn);
					}
				}

				var steps = blueprint.steps || [];
				if (steps.length === 0) {
					var noSteps = document.createElement('p');
					noSteps.className = 'app-detail-comp-note';
					noSteps.textContent = t('noInstallationSteps', __( 'No installation steps required.', 'my-apps' ));
					recipeSection.appendChild(noSteps);
					return;
				}

				var recipeIntro = document.createElement('p');
				recipeIntro.className = 'app-detail-recipe-intro';
				recipeIntro.appendChild(document.createTextNode(t('installationIntroPrefix', __( 'This app is installed by running the following ', 'my-apps' ))));
				var blueprintLink = document.createElement('a');
				blueprintLink.href = blueprintUrl;
				blueprintLink.target = '_blank';
				blueprintLink.rel = 'noopener noreferrer';
				blueprintLink.className = 'app-detail-recipe-link';
				blueprintLink.textContent = t('blueprint', __( 'blueprint', 'my-apps' ));
				recipeIntro.appendChild(blueprintLink);
				recipeIntro.appendChild(document.createTextNode(' ('));
				var stepLibLink = document.createElement('a');
				stepLibLink.href = 'https://akirk.github.io/playground-step-library/?blueprint-url=' + encodeURIComponent(blueprintUrl);
				stepLibLink.target = '_blank';
				stepLibLink.rel = 'noopener noreferrer';
				stepLibLink.className = 'app-detail-recipe-link';
				stepLibLink.textContent = t('viewInStepLibrary', __( 'view in Step Library', 'my-apps' ));
				recipeIntro.appendChild(stepLibLink);
				recipeIntro.appendChild(document.createTextNode('):'));
				recipeSection.appendChild(recipeIntro);

				var recipeList = document.createElement('ol');
				recipeList.className = 'app-detail-recipe-list';

				compactBlueprintRecipeSteps(steps).forEach(function(recipeStep) {
					var li = document.createElement('li');
					var step = recipeStep.step;

					if (recipeStep.type === 'compactFileSteps') {
						li.appendChild(document.createTextNode(recipeStep.stepName + ' × ' + recipeStep.steps.length));

						var basenameList = document.createElement('ul');
						basenameList.className = 'app-detail-recipe-basename-list';
						recipeStep.steps.forEach(function(fileStep) {
							var basename = blueprintPathBasename(blueprintStepPath(fileStep));
							if (!basename) return;

							var basenameItem = document.createElement('li');
							var basenameCode = document.createElement('code');
							basenameCode.textContent = basename;
							basenameItem.appendChild(basenameCode);
							basenameList.appendChild(basenameItem);
						});

						if (basenameList.children.length) {
							li.appendChild(basenameList);
						}
					} else if (step.step === 'installPlugin') {
						var pluginInfo = resolvePluginInfo(step.pluginData);
						li.appendChild(document.createTextNode('Install plugin '));
						var link = document.createElement('a');
						link.href = pluginInfo.pageUrl;
						link.target = '_blank';
						link.rel = 'noopener noreferrer';
						link.className = 'app-detail-recipe-link';
						link.textContent = pluginInfo.name;
						li.appendChild(link);

						if (step.pluginData) {
							var sourceEl = document.createElement('span');
							sourceEl.className = 'app-detail-recipe-source';
							if (step.pluginData.resource === 'wordpress.org/plugins') {
								sourceEl.textContent = ' from wordpress.org';
							} else if (step.pluginData.resource === 'git:directory') {
								sourceEl.textContent = ' from git';
								if (step.pluginData.url) {
									sourceEl.appendChild(document.createTextNode(' '));
									var srcLink = document.createElement('a');
									srcLink.href = step.pluginData.url;
									srcLink.target = '_blank';
									srcLink.rel = 'noopener noreferrer';
									srcLink.className = 'app-detail-recipe-link';
									srcLink.textContent = step.pluginData.url.replace(/https?:\/\//, '');
									sourceEl.appendChild(srcLink);
								}
								if (step.pluginData.ref) {
									var refLabel = step.pluginData.refType || 'ref';
									sourceEl.appendChild(document.createTextNode(' (' + refLabel + ': '));
									var refCode = document.createElement('code');
									refCode.className = 'app-detail-recipe-ref';
									refCode.textContent = step.pluginData.ref;
									sourceEl.appendChild(refCode);
									sourceEl.appendChild(document.createTextNode(')'));
								}
							} else if (step.pluginData.url) {
								sourceEl.textContent = ' from URL';
								var urlLink = document.createElement('a');
								urlLink.href = step.pluginData.url;
								urlLink.target = '_blank';
								urlLink.rel = 'noopener noreferrer';
								urlLink.className = 'app-detail-recipe-link';
								urlLink.textContent = step.pluginData.url.replace(/https?:\/\//, '');
								sourceEl.appendChild(document.createTextNode(' '));
								sourceEl.appendChild(urlLink);
							}
							li.appendChild(sourceEl);
						}
						var pluginZipUrl = blueprintPluginZipUrl(step.pluginData);
						if (!isPlayground && pluginZipUrl) {
							var pluginSlug = getBlueprintInstallPluginSlug(step);
							var pluginInstalled = !!(pluginSlug && myAppsConfig.installedPlugins && myAppsConfig.installedPlugins[pluginSlug]);
							var addPluginZipLink = function() {
								if (!detail.isConnected || isBlueprintPluginZipCurrent(step)) return;
								var pluginZipLink = document.createElement('a');
								pluginZipLink.href = pluginZipUrl;
								pluginZipLink.target = '_blank';
								pluginZipLink.rel = 'noopener noreferrer';
								pluginZipLink.className = 'app-detail-recipe-download';
								pluginZipLink.textContent = pluginZipActionLabel(pluginInfo.name, pluginInstalled, false);
								pluginZipLink.setAttribute('aria-label', pluginZipActionLabel(pluginInfo.name, pluginInstalled, true));
								li.appendChild(pluginZipLink);
							};
							if (pluginInstalled && step.pluginData && step.pluginData.resource === 'git:directory') {
								hostVersionCheckPromise.then(addPluginZipLink);
							} else {
								addPluginZipLink();
							}
						}

						// Fetch GitHub info if available
						if (pluginInfo.githubRepo) {
							fetchGithubInfo(pluginInfo.githubRepo, li);
						}
					} else if (step.step === 'installTheme') {
						var themeInfo = resolveThemeInfo(step.themeData);
						li.appendChild(document.createTextNode('Install theme '));
						var themeLink = document.createElement('a');
						themeLink.href = themeInfo.pageUrl;
						themeLink.target = '_blank';
						themeLink.rel = 'noopener noreferrer';
						themeLink.className = 'app-detail-recipe-link';
						themeLink.textContent = themeInfo.name;
						li.appendChild(themeLink);

						if (step.themeData) {
							var themeSourceEl = document.createElement('span');
							themeSourceEl.className = 'app-detail-recipe-source';
							if (step.themeData.resource === 'wordpress.org/themes') {
								themeSourceEl.textContent = ' from wordpress.org';
							} else if (step.themeData.resource === 'git:directory') {
								themeSourceEl.textContent = ' from git';
								if (step.themeData.url) {
									themeSourceEl.appendChild(document.createTextNode(' '));
									var themeSrcLink = document.createElement('a');
									themeSrcLink.href = step.themeData.url;
									themeSrcLink.target = '_blank';
									themeSrcLink.rel = 'noopener noreferrer';
									themeSrcLink.className = 'app-detail-recipe-link';
									themeSrcLink.textContent = step.themeData.url.replace(/https?:\/\//, '');
									themeSourceEl.appendChild(themeSrcLink);
								}
								if (step.themeData.ref) {
									var themeRefLabel = step.themeData.refType || 'ref';
									themeSourceEl.appendChild(document.createTextNode(' (' + themeRefLabel + ': '));
									var themeRefCode = document.createElement('code');
									themeRefCode.className = 'app-detail-recipe-ref';
									themeRefCode.textContent = step.themeData.ref;
									themeSourceEl.appendChild(themeRefCode);
									themeSourceEl.appendChild(document.createTextNode(')'));
								}
							} else if (step.themeData.url) {
								themeSourceEl.textContent = ' from URL';
								var themeUrlLink = document.createElement('a');
								themeUrlLink.href = step.themeData.url;
								themeUrlLink.target = '_blank';
								themeUrlLink.rel = 'noopener noreferrer';
								themeUrlLink.className = 'app-detail-recipe-link';
								themeUrlLink.textContent = step.themeData.url.replace(/https?:\/\//, '');
								themeSourceEl.appendChild(document.createTextNode(' '));
								themeSourceEl.appendChild(themeUrlLink);
							}
							li.appendChild(themeSourceEl);
						}
					} else if (step.step === 'runPHP') {
						var caption = (step.progress && step.progress.caption) || 'Run PHP code';
						li.appendChild(document.createTextNode(caption + ' '));

						var toggleBtn = document.createElement('button');
						toggleBtn.type = 'button';
						toggleBtn.className = 'app-detail-code-toggle';
						toggleBtn.textContent = 'view code';

						var codeBlock = document.createElement('pre');
						codeBlock.className = 'app-detail-code-block';
						codeBlock.textContent = step.code || '';

						toggleBtn.addEventListener('click', function() {
							var isVisible = codeBlock.classList.toggle('active');
							toggleBtn.textContent = isVisible ? 'hide code' : 'view code';
						});

						li.appendChild(toggleBtn);
						li.appendChild(codeBlock);
					} else if (step.step === 'activatePlugin') {
						li.textContent = 'Activate plugin ' + (step.pluginPath || step.slug || '');
					} else if (step.step === 'activateTheme') {
						li.textContent = 'Activate theme ' + (step.themeFolderName || step.slug || '');
					} else if (step.step === 'login') {
						li.textContent = 'Log in as ' + (step.username || 'admin');
					} else if (step.step === 'defineWpConfigConsts') {
						li.textContent = 'Configure WordPress settings';
					} else if (step.step === 'setSiteLanguage') {
						li.textContent = 'Set site language to ' + (step.language || 'default');
					} else {
						li.textContent = step.step.replace(/([A-Z])/g, ' $1').toLowerCase().trim();
					}

					recipeList.appendChild(li);
				});

				// Landing page as final step
				if (blueprint.landingPage) {
					var landingLi = document.createElement('li');
					landingLi.appendChild(document.createTextNode('And finally, go to '));
					var landingUrl = toAbsoluteUrl(blueprint.landingPage) || blueprint.landingPage;
					var landingCode = document.createElement('code');
					landingCode.className = 'app-detail-landing-path';
					landingCode.textContent = blueprint.landingPage;
					landingCode.title = 'Click to copy';
					landingCode.addEventListener('click', function() {
						if (navigator.clipboard) {
							navigator.clipboard.writeText(blueprint.landingPage).then(function() {
								var orig = landingCode.textContent;
								landingCode.textContent = 'Copied!';
								setTimeout(function() { landingCode.textContent = orig; }, 1500);
							});
						}
					});
					landingLi.appendChild(landingCode);
					var landingLink = document.createElement('a');
					landingLink.className = 'app-detail-landing-open';
					landingLink.href = landingUrl;
					landingLink.title = 'Open page';
					landingLink.setAttribute('aria-label', 'Open ' + blueprint.landingPage);
					landingLink.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3z"/><path d="M5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>';
					try {
						if ((new URL(landingUrl, window.location.href)).origin !== window.location.origin) {
							landingLink.target = '_blank';
							landingLink.rel = 'noopener noreferrer';
						}
					} catch (e) {}
					landingLi.appendChild(landingLink);
					recipeList.appendChild(landingLi);
				}

				recipeSection.appendChild(recipeList);

				// Prefer screenshots declared in the blueprint itself; fall
				// back to the blueprints gallery index, which has a
				// screenshot_url for blueprints that were shot for the
				// public gallery but don't list it in their own meta.
				if (blueprint.meta && blueprint.meta.screenshots && blueprint.meta.screenshots.length) {
					renderScreenshots(screenshotsEl, blueprint.meta.screenshots);
				} else {
					fetchGalleryScreenshots().then(function(map) {
						var url = map && map[appPath];
						if (url) {
							renderScreenshots(screenshotsEl, [url]);
						}
					});
				}
			})
			.catch(function() {
				installBtn.classList.remove('is-blueprint-loading');
				recipeLoading.textContent = t('installationStepsFailed', __( 'Could not load installation steps.', 'my-apps' ));
			});
	}

	function resolvePluginInfo(pluginData) {
		if (!pluginData) return { name: 'a plugin', pageUrl: '#', githubRepo: null };

		// wordpress.org/plugins slug
		if (pluginData.resource === 'wordpress.org/plugins' && pluginData.slug) {
			return {
				name: pluginData.slug.replace(/[-_]/g, ' '),
				pageUrl: 'https://wordpress.org/plugins/' + pluginData.slug + '/',
				githubRepo: null,
			};
		}

		// git:directory with GitHub URL
		if (pluginData.resource === 'git:directory' && pluginData.url) {
			var match = pluginData.url.match(/github\.com\/([^\/]+\/[^\/]+)/);
			var repo = match ? match[1] : null;
			var name = repo ? repo.split('/')[1].replace(/[-_]/g, ' ') : 'a plugin';
			return {
				name: name,
				pageUrl: pluginData.url,
				githubRepo: repo,
			};
		}

		// Direct URL (usually a GitHub release zip)
		if (pluginData.url) {
			var ghMatch = pluginData.url.match(/github\.com\/([^\/]+\/[^\/]+)/);
			var ghRepo = ghMatch ? ghMatch[1] : null;
			var parts = pluginData.url.split('/');
			var filename = parts[parts.length - 1] || '';
			var displayName = filename.replace(/\.zip$/, '').replace(/[-_]/g, ' ');

			return {
				name: displayName,
				pageUrl: ghRepo ? 'https://github.com/' + ghRepo : pluginData.url,
				githubRepo: ghRepo,
			};
		}

		if (pluginData.slug) {
			return {
				name: pluginData.slug.replace(/[-_]/g, ' '),
				pageUrl: '#',
				githubRepo: null,
			};
		}

		return { name: 'a plugin', pageUrl: '#', githubRepo: null };
	}

	function resolveThemeInfo(themeData) {
		if (!themeData) return { name: 'a theme', pageUrl: '#' };

		if (themeData.resource === 'wordpress.org/themes' && themeData.slug) {
			return {
				name: themeData.slug.replace(/[-_]/g, ' '),
				pageUrl: 'https://wordpress.org/themes/' + themeData.slug + '/',
			};
		}

		if (themeData.url) {
			var ghMatch = themeData.url.match(/github\.com\/([^\/]+\/[^\/]+)/);
			var parts = themeData.url.split('/');
			var filename = parts[parts.length - 1] || '';
			return {
				name: filename.replace(/\.zip$/, '').replace(/[-_]/g, ' '),
				pageUrl: ghMatch ? 'https://github.com/' + ghMatch[1] : themeData.url,
			};
		}

		if (themeData.slug) {
			return {
				name: themeData.slug.replace(/[-_]/g, ' '),
				pageUrl: '#',
			};
		}

		return { name: 'a theme', pageUrl: '#' };
	}

	var githubCache = {};
	var githubInfoPromises = {};

	function getGithubInfo(repo) {
		if (!isSafeGithubRepo(repo)) return Promise.resolve(null);
		if (githubCache[repo]) return Promise.resolve(githubCache[repo]);
		if (githubInfoPromises[repo]) return githubInfoPromises[repo];

		githubInfoPromises[repo] = fetch('https://api.github.com/repos/' + repo)
			.then(function(res) {
				if (!res.ok) return null;
				return res.json();
			})
			.then(function(data) {
				if (data) githubCache[repo] = data;
				return data;
			})
			.catch(function() {
				return null;
			})
			.then(function(data) {
				delete githubInfoPromises[repo];
				return data;
			});
		return githubInfoPromises[repo];
	}

	function fetchGithubInfo(repo, li) {
		getGithubInfo(repo)
			.then(function(data) {
				if (!data) return;
				appendGithubBadge(li, data);
			});
	}

	function appendGithubBadge(li, data) {
		var badge = document.createElement('span');
		badge.className = 'app-detail-github-badge';

		var parts = [];
		if (data.description) {
			parts.push(data.description);
		}
		if (data.stargazers_count > 0) {
			parts.push('\u2605 ' + data.stargazers_count);
		}
		if (data.license && data.license.spdx_id && data.license.spdx_id !== 'NOASSERTION') {
			parts.push(data.license.spdx_id);
		}

		badge.textContent = parts.join(' \u00b7 ');
		if (badge.textContent) {
			li.appendChild(badge);
		}
	}

	function renderScreenshots(container, screenshots) {
		container.innerHTML = '';
		screenshots.forEach(function(src) {
			var img = document.createElement('img');
			img.className = 'app-detail-screenshot';
			img.src = src;
			img.alt = 'Screenshot';
			img.loading = 'lazy';
			img.addEventListener('error', function() { img.remove(); });
			container.appendChild(img);
		});
	}

	// Handle browser back/forward for detail pages
	window.addEventListener('popstate', function(e) {
		if (!installSoftwareModal.classList.contains('active')) return;

		var url = new URL(window.location);
		var appParam = normalizeAppStoreAppPath(url.searchParams.get('app'));
		var pluginParam = url.searchParams.get('plugin');
		var recipeParam = url.searchParams.get('recipe');

		// Detail pages are pushed as /my-apps/<slug> where the entry has one,
		// so map that back onto the app/plugin target before rendering.
		var routed = !appParam && !pluginParam
			? resolveAppStoreSlug(currentRouteAppStoreSlug(), appStoreData)
			: null;
		if (routed && routed.type === 'app') {
			appParam = routed.path;
		} else if (routed) {
			pluginParam = routed.path;
		}

		// Keep activeRecipe in sync with the URL so going back from an
		// app/plugin detail to a recipe detail (or from a recipe detail
		// to the grid) restores the right view.
		if (recipeParam && recipes[recipeParam]) {
			activeCategory = '__recipes__';
			activeRecipe = recipeParam;
		} else {
			activeRecipe = null;
		}

		var resolvedAppParam = appParam && appStoreData ? resolveAppStoreAppPath(appParam, appStoreData) : '';
		if (resolvedAppParam && appStoreData && appStoreData[resolvedAppParam]) {
			var app = appStoreData[resolvedAppParam];
			var blueprintUrl = getBlueprintUrl(resolvedAppParam);
			renderAppDetail(resolvedAppParam, app, blueprintUrl);
		} else if (pluginParam && !areAppStorePluginsHidden() && appStoreData && appStoreData[pluginParam]) {
			renderPluginDetail(pluginParam, appStoreData[pluginParam]);
		} else if (appStoreData) {
			// Back to list / grid / recipe detail (whichever activeCategory +
			// activeRecipe currently describe).
			var sidebar = document.getElementById('app-store-sidebar');
			sidebar.classList.remove('app-store-sidebar-hidden');
			appStoreNav.querySelectorAll('.app-store-nav-item').forEach(function(el) {
				el.classList.toggle('active', el.dataset.category === activeCategory);
			});
			if (!(activeCategory === '__recipes__' && activeRecipe)) {
				appStoreHeading.textContent = categoryLabel(activeCategory);
			}
			renderAppStore(appStoreData, activeCategory, (appStoreSearchInput.value || '').toLowerCase());
			appStoreContent.scrollTop = savedAppStoreScrollTop;
		}
	});

	// On initial load, check query params for deep-links into the modal.
	function checkDeepLink() {
		var url = new URL(window.location);
		var recipeParam = url.searchParams.get('recipe');
		var appParam = normalizeAppStoreAppPath(url.searchParams.get('app'));
		var pluginParam = url.searchParams.get('plugin');
		var autoInstallAppPath = getAutoInstallAppPath(url);

		// /my-apps/<slug> deep-links into the App Store entry of that name.
		// An explicit ?app= / ?plugin= still wins, so the older links keep
		// pointing where they always did.
		if (routeAppStoreSlug && !appParam && !pluginParam && !recipeParam && !autoInstallAppPath) {
			pendingDeepLink = { type: 'slug', path: routeAppStoreSlug };
			activeCategory = DEFAULT_APP_STORE_CATEGORY;
			activeRecipe = null;
			openInstallSoftwareModal();
			return;
		}

		if (autoInstallAppPath) {
			pendingAutoInstall = {
				path: autoInstallAppPath,
				forwardParams: getForwardInstallParams(url),
				confirmInstall: !!url.searchParams.get('myapps-i'),
				started: false
			};
			pendingDeepLink = { type: 'app', path: autoInstallAppPath };
			activeCategory = DEFAULT_APP_STORE_CATEGORY;
			activeRecipe = null;
			openInstallSoftwareModal();
			return;
		}

		if (url.searchParams.has('app-store')) {
			if (routeRequestsRecipes(url)) {
				activeCategory = '__recipes__';
				activeRecipe = null;
			} else if (appParam) {
				pendingDeepLink = { type: 'app', path: appParam };
				activeCategory = DEFAULT_APP_STORE_CATEGORY;
				activeRecipe = null;
			} else if (pluginParam && !areAppStorePluginsHidden()) {
				pendingDeepLink = { type: 'plugin', path: pluginParam };
				activeCategory = DEFAULT_APP_STORE_CATEGORY;
				activeRecipe = null;
			}
			openInstallSoftwareModal();
			return;
		}
		var addParam = (url.searchParams.get('add') || '').toLowerCase();
		if (addParam === 'recipes' || addParam === 'what-can-i-do') {
			openRecipesRoute(true);
			return;
		}
		if (addParam === 'web-link' || addParam === 'admin-link') {
			url.searchParams.delete('add');
			history.replaceState({}, '', url.toString());
			if (!areAppStoreManualLinksHidden()) {
				openInstallSoftwareModal();
				showAppStoreView(addParam);
			}
			return;
		}
		if (addParam === 'apps') {
			openInstallSoftwareModal();
			showAppStoreView(addParam);
			url.searchParams.delete('add');
			history.replaceState({}, '', url.toString());
			return;
		}
		if (routeRequestsRecipes(url)) {
			openRecipesRoute(true);
			return;
		}

		// Recipes load async, so we can't validate recipeParam against the
		// recipes map here. Stash it; loadAppStore will resolve it once
		// the recipes fetch settles. App/plugin deep-links without a
		// recipe context land in the regular app list (back → Apps).
		if (recipeParam) {
			pendingRecipe = recipeParam;
			activeCategory = '__recipes__';
		} else if (appParam || (pluginParam && !areAppStorePluginsHidden())) {
			activeCategory = DEFAULT_APP_STORE_CATEGORY;
			activeRecipe = null;
		}

		if (appParam) {
			pendingDeepLink = { type: 'app', path: appParam };
			openInstallSoftwareModal();
		} else if (pluginParam && !areAppStorePluginsHidden()) {
			pendingDeepLink = { type: 'plugin', path: pluginParam };
			openInstallSoftwareModal();
		} else if (recipeParam) {
			// Recipe-only deep link: open the modal; the recipes-promise
			// resolution in loadAppStore will set activeRecipe and the
			// final render will route to the recipe detail.
			openInstallSoftwareModal();
		}
	}

	exposePublicApi();

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
