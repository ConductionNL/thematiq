<?php

/**
 * Thematiq Login Copy Service.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IL10N;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * The words on the login page of the light workplace, per token set.
 *
 * Nextcloud's login page says "Log in to {name}" and has no subtitle, and its
 * footer joins the organisation name and the slogan with a dash. The NcLogin
 * boards say "Inloggen bij de werkplek", name who the page is for, and close
 * with a line of their own. None of that is a Nextcloud setting, so a token
 * set carries it in a `login` block in token-sets.json, an administrator may
 * override any part of it in the app config key `login_copy` (the same JSON
 * shape), and js/login-copy.js writes it into the page.
 *
 * Every value is either one string, used in every language, or a map from a
 * language code to a string. A language the map does not name keeps
 * Nextcloud's own words, so a Dutch set never puts Dutch on an English page.
 *
 * Presentation, never a dependency: only the light workplace loads it, the
 * script writes text and never markup, and a failure is logged and leaves
 * Nextcloud's own login page.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
class LoginCopyService {

	/**
	 * The initial state key js/login-copy.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'login-copy';

	/**
	 * The script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const SCRIPT = 'login-copy';

	/**
	 * The login grid's bundle under js/ (src/loginGrid.js, built by webpack).
	 *
	 * @var string
	 */
	public const GRID_SCRIPT = 'vendor/loginGrid';

	/**
	 * The hex wave's bundle under js/ (src/loginHexWave.js, built by webpack).
	 *
	 * @var string
	 */
	public const HEX_WAVE_SCRIPT = 'vendor/loginHexWave';

	/**
	 * The guest pages' footer script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const GUEST_FOOTER_SCRIPT = 'guest-footer';

	/**
	 * The app config key an administrator overrides the set's copy in.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'login_copy';

	/**
	 * The keys a `login` block may carry, as written in token-sets.json.
	 *
	 * @var array<int, string>
	 */
	public const KEYS = [
		'brand_name',
		'brand_tagline',
		'title',
		'subtitle',
		'sso_label',
		'sso_hint',
		'sso_icon',
		'username_label',
		'password_label',
		'password_toggle_label',
		'password_toggle_hide_label',
		'error_title',
		'error_body',
		'remember_label',
		'remember_default',
		'submit_label',
		'reset_label',
		'reset_place',
		'device_label',
		'divider',
		'parts_label',
		'footer',
		'footer_hint',
		'footer_link_label',
		'footer_link_url',
	];

	/**
	 * The longest value accepted; anything longer is dropped, not cut.
	 *
	 * @var int
	 */
	public const MAX_LENGTH = CopyValues::MAX_LENGTH;

	/**
	 * The login card's own words, in English, keyed by their camel-case label.
	 *
	 * @var array<string, string>
	 */
	private const CARD_LABEL_SOURCES = [
		'passwordLabel' => 'Password',
		'rememberLabel' => 'Remember me',
		'deviceLabel' => 'Log in with a device',
	];

	/**
	 * Constructor.
	 *
	 * @param PageCopySources $sources The config, the design systems, the initial state and the language factory.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 * @param GroupThemingService|null $groupTheming Resolves the login page's token set; null in unit tests of {@see self::inject()}.
	 * @param LayoutOptionsService|null $layoutOptions Resolves the login page's layout; null in unit tests of {@see self::inject()}.
	 */
	public function __construct(
		private readonly PageCopySources $sources,
		private readonly LoggerInterface $logger,
		private readonly ?GroupThemingService $groupTheming = null,
		private readonly ?LayoutOptionsService $layoutOptions = null,
	) {
	}//end __construct()

	/**
	 * The login page's entry: resolve the set the page renders with (the
	 * per-group resolution, no app brand: login is never an app page) and
	 * {@see self::inject()} for it. Fails open.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 */
	public function injectForLogin(): void {
		if ($this->groupTheming === null || $this->layoutOptions === null) {
			return;
		}

		try {
			$tokenSet = $this->groupTheming->resolveTokenSetForRequest(appBrandSet: null);
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the login copy could not resolve the token set; the login page keeps Nextcloud\'s words.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
			return;
		}

		$this->inject(tokenSet: $tokenSet, layoutOptions: $this->layoutOptions);
	}//end injectForLogin()

	/**
	 * Every guest page's entry (the login page, an error page, a public share,
	 * the password reset, maintenance): in the light workplace the footer line
	 * joins the organisation's name and the slogan with a middle dot, as the
	 * boards draw it, where Nextcloud writes a dash. Fails open.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-joins-the-guest-footer-with-a-middle-dot
	 */
	public function injectGuestFooter(): void {
		if ($this->groupTheming === null || $this->layoutOptions === null) {
			return;
		}

		try {
			if ($this->isLightWorkplace(groupTheming: $this->groupTheming, layoutOptions: $this->layoutOptions) === true) {
				$this->emitGuestFooterScript();
			}
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the guest footer could not resolve the token set; the footer keeps Nextcloud\'s dash.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
		}
	}//end injectGuestFooter()

	/**
	 * Whether the token set this request resolves to uses the light workplace layout.
	 *
	 * @param GroupThemingService  $groupTheming  Resolves the request's token set.
	 * @param LayoutOptionsService $layoutOptions Resolves that set's layout.
	 *
	 * @return bool True for the light workplace.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-joins-the-guest-footer-with-a-middle-dot
	 */
	private function isLightWorkplace(GroupThemingService $groupTheming, LayoutOptionsService $layoutOptions): bool {
		$tokenSet = $groupTheming->resolveTokenSetForRequest(appBrandSet: null);

		return $layoutOptions->workplaceLayout(tokenSet: $tokenSet) === LayoutOptionsService::LAYOUT_LIGHT;
	}//end isLightWorkplace()

	/**
	 * The copy for a page rendered with this token set, in this language.
	 *
	 * The set's `login` block first, then the administrator's override on top
	 * of it, key by key. Values that are not text, are empty, are too long,
	 * or (for the link) are not a web address are left out.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param string $language The request's language code, e.g. `nl` or `en_GB`.
	 *
	 * @return array<string, mixed> The resolved copy, keyed in camel case (`ssoLabel`): text values,
	 *                              plus the structured `parts`, `aside` and `grid` blocks when present.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared with the not-found page.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 */
	public function resolveCopy(string $tokenSet, string $language): array {
		$meta = $this->sources->designSystemService->getTokenSetMeta(tokenSetId: $tokenSet);
		$fromSet = ($meta['login'] ?? null);
		$fromAdmin = json_decode($this->sources->config->getAppValue(AppIdentity::APP_ID, self::CONFIG_KEY, ''), true);

		$copy = [];
		foreach ([$fromSet, $fromAdmin] as $source) {
			if (is_array($source) === true) {
				$copy = $this->applySource(copy: $copy, scope: ['source' => $source, 'language' => $language]);
			}
		}

		return $this->withOwnGrid(copy: $copy, scope: ['tokenSet' => $tokenSet, 'language' => $language]);
	}//end resolveCopy()

	/**
	 * Replace the copy's grid with the administrator's grid for this set, when one is stored.
	 *
	 * The administrator's grid replaces the set's as a whole; an empty one removes it.
	 *
	 * @param array<string, mixed> $copy The copy so far.
	 * @param array{tokenSet: string, language: string} $scope The token set and the language to resolve in.
	 *
	 * @return array<string, mixed> The copy with the administrator's grid applied.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGrid holds the pure rules of the block.
	 */
	private function withOwnGrid(array $copy, array $scope): array {
		$ownGrid = json_decode($this->sources->config->getAppValue(AppIdentity::APP_ID, LoginGrid::OVERRIDE_PREFIX . $scope['tokenSet'], ''), true);
		if (is_array($ownGrid) === true) {
			$grid = LoginGrid::fromSource(source: ['grid' => $ownGrid], language: $scope['language']);

			// The administrator's grid (when it holds a valid one) replaces the set's grid and aside as a whole.
			return array_diff_key($copy, ['grid' => true, 'aside' => true]) + array_filter(['grid' => $grid], 'is_array');
		}

		return $copy;
	}//end withOwnGrid()

	/**
	 * Lay one source's text values and structured blocks over the copy so far.
	 *
	 * @param array<string, mixed> $copy The copy so far.
	 * @param array{source: array<array-key, mixed>, language: string} $scope The set's `login` block or the
	 *     administrator's override, and the request's language.
	 *
	 * @return array<string, mixed> The copy with the source laid over it.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - the Login* classes hold the pure rules of each block.
	 */
	private function applySource(array $copy, array $scope): array {
		$copy = array_replace($copy, $this->sourceCopy(source: $scope['source'], language: $scope['language']));
		$blocks = [
			'parts' => LoginParts::fromSource(source: $scope['source'], language: $scope['language']),
			'aside' => LoginAside::fromSource(source: $scope['source'], language: $scope['language']),
			'grid' => LoginGrid::fromSource(source: $scope['source'], language: $scope['language']),
		];
		foreach ($blocks as $key => $block) {
			if ($block !== null) {
				$copy[$key] = $block;
			}
		}

		$copy = $this->withHexWave(copy: $copy, source: $scope['source']);

		return $copy;
	}//end applySource()

	/**
	 * Apply the administrator's `hex_wave: {enabled: false}`, which switches off the set's wave.
	 *
	 * @param array<string, mixed> $copy The copy so far.
	 * @param array<array-key, mixed> $source The set's `login` block or the administrator's override.
	 *
	 * @return array<string, mixed> The copy with the wave replaced or removed.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginHexWave holds the pure rules of the block.
	 */
	private function withHexWave(array $copy, array $source): array {
		if (isset($source['hex_wave']) === true) {
			$wave = LoginHexWave::fromSource(source: $source);

			return array_diff_key($copy, ['hexWave' => true]) + array_filter(['hexWave' => $wave], 'is_array');
		}

		return $copy;
	}//end withHexWave()

	/**
	 * The values one source gives that may be shown, in key order, under their camel-case names.
	 *
	 * @param array<array-key, mixed> $source The set's `login` block or the administrator's override.
	 * @param string $language The request's language.
	 *
	 * @return array<string, string> The copy.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared with the not-found page.
	 */
	private function sourceCopy(array $source, string $language): array {
		$copy = [];
		foreach (self::KEYS as $key) {
			$value = CopyValues::pick(value: ($source[$key] ?? null), language: $language);
			if ($value !== null && $this->isShown(key: $key, value: $value) === true) {
				$copy[CopyValues::camel(key: $key)] = $value;
			}
		}

		return $copy;
	}//end sourceCopy()

	/**
	 * Whether a picked value may be shown: any value, for the footer link only a web address or a path here,
	 * for Remember me's default only `on` or `off`, for the reset link's place only `below` or `beside_password`,
	 * and for the SSO icon only one SVG path.
	 *
	 * @param string $key The copy key.
	 * @param string|null $value The picked value, null when there is none.
	 *
	 * @return bool True when it may be shown.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules shared with the not-found page.
	 */
	private function isShown(string $key, string|null $value): bool {
		if ($value === null) {
			return false;
		}

		$choices = ['remember_default' => ['on', 'off'], 'reset_place' => ['below', 'beside_password']];
		if (isset($choices[$key]) === true) {
			return in_array($value, $choices[$key], true);
		}

		if ($key === 'sso_icon') {
			return LoginParts::isPath(value: $value);
		}

		return ($key !== 'footer_link_url' || CopyValues::isAddress(value: $value) === true);
	}//end isShown()

	/**
	 * Provide the copy and load the script, for a login page drawn by the
	 * light workplace. Fails open.
	 *
	 * The script also places the alternative logins (the SSO button) above
	 * the form with a divider, so it loads with the light layout even when
	 * the set names no copy; the divider then reads this app's "or".
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param LayoutOptionsService $layoutOptions Resolves the page's layout.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 */
	public function inject(string $tokenSet, LayoutOptionsService $layoutOptions): void {
		try {
			if ($layoutOptions->workplaceLayout(tokenSet: $tokenSet) === LayoutOptionsService::LAYOUT_LIGHT) {
				$this->provideCopy(tokenSet: $tokenSet);
			}
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the login copy failed for this render; the login page keeps Nextcloud\'s words.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
		}//end try
	}//end inject()

	/**
	 * Provide the copy, with a divider in the request's language when none is set, and load the script.
	 *
	 * @param string $tokenSet The active token set.
	 *
	 * @return void
	 */
	private function provideCopy(string $tokenSet): void {
		$copy = $this->copyWithDefaults(tokenSet: $tokenSet);

		// With the grid's bundle the grid draws the panel and the aside is one of its widgets;
		// without it js/login-copy.js keeps drawing the aside.
		$gridShown = (isset($copy['grid']) === true && $this->hasGridBundle() === true);
		$copy = $this->withoutUnshown(copy: $copy, gridShown: $gridShown);

		$this->sources->initialState->provideInitialState(self::STATE_KEY, $copy);
		$this->emitScript();
		if ($gridShown === true) {
			$this->emitGridScript();
		}

		if (isset($copy['hexWave']) === true) {
			$this->emitHexWaveScript();
		}
	}//end provideCopy()

	/**
	 * The set's login copy with the divider and the card's own words filled in.
	 *
	 * @param string $tokenSet The active token set.
	 *
	 * @return array<string, mixed> The copy.
	 */
	private function copyWithDefaults(string $tokenSet): array {
		$l10n = $this->sources->l10nFactory->get(AppIdentity::APP_ID);
		$copy = $this->resolveCopy(tokenSet: $tokenSet, language: $l10n->getLanguageCode());
		$copy['divider'] = ($copy['divider'] ?? $l10n->t('or'));
		$copy += $this->cardDefaults(l10n: $l10n);

		return $copy;
	}//end copyWithDefaults()

	/**
	 * The copy without the panel that is not drawn: the aside when the grid draws, the grid when not, and the hex wave without its bundle.
	 *
	 * @param array<string, mixed> $copy The copy.
	 * @param bool $gridShown Whether the grid bundle draws the panel.
	 *
	 * @return array<string, mixed> The copy to hand to the page.
	 */
	private function withoutUnshown(array $copy, bool $gridShown): array {
		// The grid when its bundle is missing (false, index 0), the aside when the grid draws (true, index 1).
		unset($copy[['grid', 'aside'][(int)$gridShown]]);
		if ($this->hasHexWaveBundle() === false) {
			unset($copy['hexWave']);
		}

		return $copy;
	}//end withoutUnshown()

	/**
	 * The card's own words that Nextcloud draws, in this app's translation:
	 * the password label, Remember me and the device login. Nextcloud's
	 * login bundle may lack a translation the rest of the card has (measured
	 * on the Zuiddrecht demo: "Password", "Remember me" and "Log in with a
	 * device" stayed English on a Dutch page), so the script writes them in the
	 * language this app resolved. A word this app has no translation for in
	 * that language is left out, and Nextcloud's own stays.
	 *
	 * @param IL10N $l10n This app's translation for the request.
	 *
	 * @return array<string, string> The labels, keyed in camel case.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-word-on-the-login-card-follows-the-language
	 */
	private function cardDefaults(IL10N $l10n): array {
		$english = str_starts_with(haystack: strtolower($l10n->getLanguageCode()), needle: 'en');
		$labels = [];
		foreach (self::CARD_LABEL_SOURCES as $key => $source) {
			$translated = $l10n->t($source);
			if ($english === true || $translated !== $source) {
				$labels[$key] = $translated;
			}
		}

		return $labels;
	}//end cardDefaults()

	/**
	 * Load js/login-copy.js. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 */
	protected function emitScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::SCRIPT);
	}//end emitScript()

	/**
	 * Load js/guest-footer.js. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-joins-the-guest-footer-with-a-middle-dot
	 */
	protected function emitGuestFooterScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::GUEST_FOOTER_SCRIPT);
	}//end emitGuestFooterScript()

	/**
	 * Whether the login grid's bundle is built (`npm run build`). Without it
	 * the page keeps the aside that js/login-copy.js draws.
	 *
	 * @return bool True when js/vendor/loginGrid.js exists.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	protected function hasGridBundle(): bool {
		return is_file(dirname(__DIR__, 2) . '/js/' . self::GRID_SCRIPT . '.js');
	}//end hasGridBundle()

	/**
	 * Load the login grid's bundle. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	protected function emitGridScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::GRID_SCRIPT);
	}//end emitGridScript()

	/**
	 * Whether the hex wave's bundle is built (`npm run build`). Without it the page keeps its static ground.
	 *
	 * @return bool True when js/vendor/loginHexWave.js exists.
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md
	 */
	protected function hasHexWaveBundle(): bool {
		return is_file(dirname(__DIR__, 2) . '/js/' . self::HEX_WAVE_SCRIPT . '.js');
	}//end hasHexWaveBundle()

	/**
	 * Load the hex wave's bundle. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md
	 */
	protected function emitHexWaveScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::HEX_WAVE_SCRIPT);
	}//end emitHexWaveScript()
}//end class
