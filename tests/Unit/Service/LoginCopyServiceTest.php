<?php

/**
 * Unit tests for the words on the login page of the light workplace.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\GroupThemingService;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCA\Thematiq\Service\LoginCopyService;
use OCA\Thematiq\Service\PageCopySources;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IL10N;
use OCP\L10N\IFactory;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use ReflectionMethod;
use RuntimeException;
use Throwable;

/**
 * The service resolves a set's `login` block and the administrator's
 * override per language, drops what may not be shown, and hands the result
 * to js/login-copy.js on the light workplace only.
 */
class LoginCopyServiceTest extends TestCase {

	/**
	 * The config mock.
	 *
	 * @var IConfig&MockObject
	 */
	private $config;

	/**
	 * The design system service mock.
	 *
	 * @var DesignSystemService&MockObject
	 */
	private $designSystemService;

	/**
	 * The initial state mock.
	 *
	 * @var IInitialState&MockObject
	 */
	private $initialState;

	/**
	 * The l10n factory mock.
	 *
	 * @var IFactory&MockObject
	 */
	private $l10nFactory;

	/**
	 * The logger mock.
	 *
	 * @var LoggerInterface&MockObject
	 */
	private $logger;

	/**
	 * How often the script was emitted.
	 *
	 * @var int
	 */
	private int $scripts = 0;

	/**
	 * How many times the login grid's bundle was loaded.
	 *
	 * @var int
	 */
	private int $gridScripts = 0;

	/**
	 * Whether the login grid's bundle counts as built.
	 *
	 * @var bool
	 */
	private bool $gridBuilt = false;

	/**
	 * How many times the hex wave's bundle was loaded.
	 *
	 * @var int
	 */
	private int $hexWaveScripts = 0;

	/**
	 * Whether the hex wave's bundle counts as built.
	 *
	 * @var bool
	 */
	private bool $hexWaveBuilt = true;

	/**
	 * Set up the mocks.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->config = $this->createMock(type: IConfig::class);
		$this->designSystemService = $this->createMock(type: DesignSystemService::class);
		$this->initialState = $this->createMock(type: IInitialState::class);
		$this->l10nFactory = $this->createMock(type: IFactory::class);
		$this->logger = $this->createMock(type: LoggerInterface::class);
		$this->scripts = 0;
		$this->gridScripts = 0;
		$this->gridBuilt = false;
	}//end setUp()

	/**
	 * The service, with the script seam counted instead of emitted.
	 *
	 * @return LoginCopyService
	 */
	private function service(): LoginCopyService {
		$service = $this->getMockBuilder(className: LoginCopyService::class)
			->setConstructorArgs([$this->sources(), $this->logger])
			->onlyMethods(['emitScript', 'emitGridScript', 'hasGridBundle', 'emitHexWaveScript', 'hasHexWaveBundle'])
			->getMock();
		$service->method('emitScript')->willReturnCallback(
			function (): void {
				$this->scripts++;
			}
		);
		$service->method('emitGridScript')->willReturnCallback(
			function (): void {
				$this->gridScripts++;
			}
		);
		$service->method('hasGridBundle')->willReturnCallback(fn (): bool => $this->gridBuilt);
		$service->method('emitHexWaveScript')->willReturnCallback(
			function (): void {
				$this->hexWaveScripts++;
			}
		);
		$service->method('hasHexWaveBundle')->willReturnCallback(fn (): bool => $this->hexWaveBuilt);

		return $service;
	}//end service()

	/**
	 * The config, design systems, initial state and language factory of this test.
	 *
	 * @return PageCopySources
	 */
	private function sources(): PageCopySources {
		return new PageCopySources(
			config: $this->config,
			designSystemService: $this->designSystemService,
			initialState: $this->initialState,
			l10nFactory: $this->l10nFactory
		);
	}//end sources()

	/**
	 * Give the set a `login` block and the administrator an override.
	 *
	 * @param array<string, mixed>|null $login The set's login block.
	 * @param string $override The stored `login_copy` value.
	 *
	 * @return void
	 */
	private function configure(?array $login, string $override = '', string $gridOverride = ''): void {
		$meta = ['design_system' => 'nldesign'];
		if ($login !== null) {
			$meta['login'] = $login;
		}

		$this->designSystemService->method('getTokenSetMeta')->willReturn($meta);
		$this->config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default) => (match ($key) {
				LoginCopyService::CONFIG_KEY => $override, 'login_grid_x' => $gridOverride, default => $default
			})
		);
	}//end configure()

	/**
	 * A layout service that resolves the given workplace layout.
	 *
	 * @param string $layout `light` or `default`.
	 *
	 * @return LayoutOptionsService&MockObject
	 */
	private function layout(string $layout): LayoutOptionsService {
		$options = $this->createMock(type: LayoutOptionsService::class);
		$options->method('workplaceLayout')->willReturn($layout);

		return $options;
	}//end layout()

	/**
	 * Answer the request's language and translate "or".
	 *
	 * @param string $language The language code.
	 *
	 * @return void
	 */
	private function language(string $language): void {
		$l10n = $this->createMock(type: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn($language);
		$l10n->method('t')->willReturnCallback(fn (string $text) => (match ($language === 'nl' && $text === 'or') {
			true => 'of', default => $text
		}));
		$this->l10nFactory->method('get')->willReturn($l10n);
	}//end language()

	/**
	 * The shipped Zuiddrecht copy, in Dutch, as the NcLogin board writes it.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-ships-the-boards-copy
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrechts-login-page
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-ships-the-boards-copy
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrechts-login-page
	 */
	public function testZuiddrechtShipsTheBoardsCopy(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'zuiddrecht'))[0];
		$this->configure(login: $entry['login']);

		$copy = $this->service()->resolveCopy(tokenSet: 'zuiddrecht', language: 'nl');

		$this->assertSame(expected: 'Inloggen bij de werkplek', actual: $copy['title']);
		$this->assertSame(expected: 'Voor medewerkers van Gemeente Zuiddrecht.', actual: $copy['subtitle']);
		$this->assertSame(expected: 'Inloggen met uw gemeenteaccount', actual: $copy['ssoLabel']);
		$this->assertSame(expected: 'Gebruikersnaam of e-mail', actual: $copy['usernameLabel']);
		$this->assertSame(expected: 'Gemeente Zuiddrecht · werkplek op Nextcloud', actual: $copy['footer']);
		$this->assertSame(expected: 'Inloggen', actual: $copy['submitLabel']);
		$this->assertSame(expected: 'Wachtwoord vergeten?', actual: $copy['resetLabel']);
	}//end testZuiddrechtShipsTheBoardsCopy()

	/**
	 * The English copy of the shipped set words the login button and the lost
	 * password link as the English NcLogin board does.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 *
	 * @return void
	 */
	public function testZuiddrechtWordsTheLoginActionsInEnglish(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'zuiddrecht'))[0];
		$this->configure(login: $entry['login']);

		$copy = $this->service()->resolveCopy(tokenSet: 'zuiddrecht', language: 'en');

		$this->assertSame(expected: 'Sign in', actual: $copy['submitLabel']);
		$this->assertSame(expected: 'Forgot your password?', actual: $copy['resetLabel']);
	}//end testZuiddrechtWordsTheLoginActionsInEnglish()

	/**
	 * The conduction-new set names the password show/hide toggle as the board
	 * does, in Dutch and in English.
	 *
	 * @spec openspec/changes/conduction-new-signin/specs/workplace-layout/spec.md#requirement-the-password-toggle-carries-the-boards-name
	 *
	 * @return void
	 */
	public function testConductionNewNamesThePasswordToggle(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'conduction-new'))[0];
		$this->configure(login: $entry['login']);

		$dutch = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'nl');
		$this->assertSame(expected: 'Toon wachtwoord', actual: $dutch['passwordToggleLabel']);
		$this->assertSame(expected: 'Verberg wachtwoord', actual: $dutch['passwordToggleHideLabel']);

		$english = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'en');
		$this->assertSame(expected: 'Show password', actual: $english['passwordToggleLabel']);
		$this->assertSame(expected: 'Hide password', actual: $english['passwordToggleHideLabel']);
	}//end testConductionNewNamesThePasswordToggle()

	/**
	 * The conduction-new set carries the banner a failed sign-in shows, in
	 * Dutch and in English, as board SignIn writes it.
	 *
	 * @spec openspec/changes/conduction-new-signin/specs/workplace-layout/spec.md#requirement-a-failed-sign-in-shows-the-boards-banner
	 *
	 * @return void
	 */
	public function testConductionNewCarriesTheErrorBanner(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'conduction-new'))[0];
		$this->configure(login: $entry['login']);

		$dutch = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'nl');
		$this->assertSame(expected: 'Dat klopt niet.', actual: $dutch['errorTitle']);
		$this->assertSame(expected: 'Je gebruikersnaam of wachtwoord is onjuist. Probeer het opnieuw.', actual: $dutch['errorBody']);

		$english = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'en');
		$this->assertSame(expected: 'That is not right.', actual: $english['errorTitle']);
		$this->assertSame(expected: 'Your username or password is incorrect. Try again.', actual: $english['errorBody']);
	}//end testConductionNewCarriesTheErrorBanner()

	/**
	 * The shipped KVK copy, in Dutch and English, as board kvk/SignIn writes it.
	 *
	 * @spec openspec/changes/kvk-login-copy/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-kvks-footer
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-kvks-form
	 *
	 * @return void
	 */
	public function testKvkShipsTheSignInBoardsCopy(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'kvk'))[0];
		$this->configure(login: $entry['login']);

		$copy = $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl');

		$this->assertSame(expected: 'Inloggen op de werkplek', actual: $copy['title']);
		$this->assertSame(
			expected: 'Voor medewerkers van KVK. Log in met je KVK-account, dan sta je direct in je werkvoorraad.',
			actual: $copy['subtitle']
		);
		$this->assertSame(expected: 'Inloggen met je KVK-account', actual: $copy['ssoLabel']);
		$this->assertSame(expected: 'of', actual: $copy['divider']);
		$this->assertSame(expected: 'Onthoud mij op dit apparaat', actual: $copy['rememberLabel']);
		$this->assertSame(expected: 'Inloggen met een apparaat', actual: $copy['deviceLabel']);
		$this->assertSame(expected: 'KVK · werkplek op Nextcloud', actual: $copy['footer']);

		$this->assertSame(expected: 'Storing en onderhoud', actual: $copy['footerLinkLabel']);
		$this->assertSame(expected: '/status.php', actual: $copy['footerLinkUrl']);
		$this->assertSame(expected: 'off', actual: $copy['rememberDefault']);

		$english = $this->service()->resolveCopy(tokenSet: 'kvk', language: 'en');
		$this->assertSame(expected: 'Sign in to the workplace', actual: $english['title']);
		$this->assertSame(expected: 'Sign in with your KVK account', actual: $english['ssoLabel']);
	}//end testKvkShipsTheSignInBoardsCopy()

	/**
	 * The Rijkshuisstijl set ships the Rijk's own login words, nothing of one
	 * ministry; a demo's override adds the organisation's name and tagline,
	 * which resolve as the brand caption.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-rijkshuisstijl-set-carries-the-rijks-words-only
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-rijkshuisstijl-set-carries-the-rijks-words-only
	 */
	public function testRijkshuisstijlShipsTheRijksWordsAndAnOverrideAddsTheBrand(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'rijkshuisstijl'))[0];
		$this->assertSame(expected: 'light', actual: $entry['layout']['workplace_layout']);
		$this->assertArrayNotHasKey(key: 'brand_name', array: $entry['login']);
		$this->assertArrayNotHasKey(key: 'aside', array: $entry['login']);

		$this->configure(
			login: $entry['login'],
			override: (string)json_encode(
				[
					'brand_name' => 'Ministerie van Voorbeeldzaken',
					'brand_tagline' => ['nl' => 'werkplek voor beleid en wetgeving', 'en' => 'workplace for policy'],
				]
			)
		);
		$copy = $this->service()->resolveCopy(tokenSet: 'rijkshuisstijl', language: 'nl');

		$this->assertSame(expected: 'Inloggen met je werkaccount', actual: $copy['ssoLabel']);
		$this->assertSame(expected: 'Ministerie van Voorbeeldzaken', actual: $copy['brandName']);
		$this->assertSame(expected: 'werkplek voor beleid en wetgeving', actual: $copy['brandTagline']);
	}//end testRijkshuisstijlShipsTheRijksWordsAndAnOverrideAddsTheBrand()

	/**
	 * Remember me's default takes `on` or `off` only (the kvk set's `off` is pinned above); anything else is left out.
	 *
	 * @spec openspec/changes/login-aside-board-details/specs/workplace-layout/spec.md
	 *
	 * @return void
	 */
	public function testRememberDefaultTakesOnOrOffOnly(): void {
		$this->configure(login: ['remember_default' => 'sometimes', 'title' => 'Inloggen']);
		$this->assertArrayNotHasKey(key: 'rememberDefault', array: $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl'));
	}//end testRememberDefaultTakesOnOrOffOnly()

	/**
	 * The reset link's place takes `below` or `beside_password` only; anything else is left out.
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md
	 *
	 * @return void
	 */
	public function testResetPlaceTakesBelowOrBesidePasswordOnly(): void {
		$this->configure(login: ['reset_place' => 'beside_password', 'title' => 'Inloggen']);
		$this->assertSame(expected: 'beside_password', actual: $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl')['resetPlace']);
	}//end testResetPlaceTakesBelowOrBesidePasswordOnly()

	/**
	 * A reset link place other than `below` or `beside_password` is left out.
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md
	 *
	 * @return void
	 */
	public function testResetPlaceLeavesOutAnyOtherValue(): void {
		$this->configure(login: ['reset_place' => 'above', 'title' => 'Inloggen']);
		$this->assertArrayNotHasKey(key: 'resetPlace', array: $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl'));
	}//end testResetPlaceLeavesOutAnyOtherValue()

	/**
	 * The SSO icon is one SVG path or nothing.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 *
	 * @return void
	 */
	public function testSsoIconTakesOneSvgPathOnly(): void {
		$this->configure(login: ['sso_icon' => '<svg onload="x">', 'title' => 'Inloggen']);
		$this->assertArrayNotHasKey(key: 'ssoIcon', array: $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl'));
	}//end testSsoIconTakesOneSvgPathOnly()

	/**
	 * A valid SSO icon path is passed on as `ssoIcon`.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 *
	 * @return void
	 */
	public function testSsoIconPassesOnASvgPath(): void {
		$this->configure(login: ['sso_icon' => 'M3,3H11V13H3Z']);
		$copy = $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl');
		$this->assertSame(expected: 'M3,3H11V13H3Z', actual: $copy['ssoIcon']);
	}//end testSsoIconPassesOnASvgPath()

	/**
	 * The KVK set's aside resolves with the copy: two figures and the feature.
	 *
	 * @spec openspec/changes/login-aside/specs/workplace-layout/spec.md
	 *
	 * @return void
	 */
	public function testKvkShipsTheSignInBoardsAside(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'kvk'))[0];
		$this->configure(login: $entry['login']);

		$copy = $this->service()->resolveCopy(tokenSet: 'kvk', language: 'nl');

		$this->assertSame(expected: '1.248', actual: $copy['aside']['figures'][0]['value']);
		$this->assertSame(expected: '1,6 dag', actual: $copy['aside']['figures'][1]['value']);
		$this->assertSame(expected: 'Werkplek', actual: $copy['aside']['feature']['eyebrow']);
		$this->assertSame(
			expected: ['login-figures', 'login-feature'],
			actual: array_column($copy['grid']['widgets'], 'widgetKey')
		);
	}//end testKvkShipsTheSignInBoardsAside()

	/**
	 * A language map picks the request's language, then its primary subtag;
	 * a language it does not name gets nothing, so Nextcloud's words stay.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-language-the-copy-does-not-name-keeps-nextclouds-words
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-language-the-copy-does-not-name-keeps-nextclouds-words
	 */
	public function testALanguageMapPicksTheRequestsLanguage(): void {
		$this->configure(login: ['title' => ['nl' => 'Inloggen', 'en' => 'Log in'], 'footer' => 'Overal'], override: '');

		$this->assertSame(
			expected: ['title' => 'Inloggen', 'footer' => 'Overal'],
			actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'nl_NL')
		);
		$this->assertSame(
			expected: ['title' => 'Log in', 'footer' => 'Overal'],
			actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'en')
		);
		$this->assertSame(expected: ['footer' => 'Overal'], actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'de'));
	}//end testALanguageMapPicksTheRequestsLanguage()

	/**
	 * The administrator's override wins key by key; the set's other keys stay.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-administrators-override-wins-key-by-key
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-administrators-override-wins-key-by-key
	 */
	public function testTheOverrideWinsKeyByKey(): void {
		$this->configure(
			login: ['title' => 'Van de set', 'subtitle' => 'Ook van de set'],
			override: (string)json_encode(['title' => 'Van de beheerder', 'footer_hint' => 'Ouder?', 'footer_link_label' => 'Mijn school', 'footer_link_url' => '/apps/portaliq/'])
		);

		$this->assertSame(
			expected: [
				'title' => 'Van de beheerder',
				'subtitle' => 'Ook van de set',
				'footerHint' => 'Ouder?',
				'footerLinkLabel' => 'Mijn school',
				'footerLinkUrl' => '/apps/portaliq/',
			],
			actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'nl')
		);
	}//end testTheOverrideWinsKeyByKey()

	/**
	 * What may not be shown is dropped: not text, empty, too long, an unknown
	 * key, and a link that is not a web address or a path on this server.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 *
	 * @return void
	 */
	public function testWhatMayNotBeShownIsDropped(): void {
		$this->configure(
			login: [
				'title' => 42,
				'subtitle' => '   ',
				'footer' => str_repeat('a', LoginCopyService::MAX_LENGTH + 1),
				'script' => 'alert(1)',
				'footer_link_url' => 'javascript:alert(1)',
				'footer_link_label' => 'Mijn school',
			],
			override: '{not json'
		);

		$this->assertSame(expected: ['footerLinkLabel' => 'Mijn school'], actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'nl'));
	}//end testWhatMayNotBeShownIsDropped()

	/**
	 * A protocol-relative link points off this server without saying so; it is dropped.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-login-copy
	 *
	 * @return void
	 */
	public function testAProtocolRelativeLinkIsDropped(): void {
		$this->configure(login: ['footer_link_url' => '//elders.example/'], override: '');

		$this->assertSame(expected: [], actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'nl'));
	}//end testAProtocolRelativeLinkIsDropped()

	/**
	 * On the light workplace the copy is provided with a divider, and the
	 * script is loaded; a set without copy still gets the divider in the
	 * request's language.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 *
	 * @return void
	 */
	public function testTheLightWorkplaceLoadsTheScript(): void {
		$this->configure(login: null);
		$this->language(language: 'nl');
		$this->initialState->expects($this->once())->method('provideInitialState')->with(LoginCopyService::STATE_KEY, ['divider' => 'of']);

		$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'light'));

		$this->assertSame(expected: 1, actual: $this->scripts);
	}//end testTheLightWorkplaceLoadsTheScript()

	/**
	 * With an aside and the grid's bundle built, the page gets the grid
	 * instead of the aside, and the bundle loads; without the bundle the
	 * aside stays and the bundle does not load.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 *
	 * @return void
	 */
	public function testAnAsideLoadsTheGridWhenItsBundleIsBuilt(): void {
		$this->configure(login: ['aside' => ['feature' => ['title' => 'Werkplek']]]);
		$this->language(language: 'nl');
		$states = [];
		$this->initialState->method('provideInitialState')->willReturnCallback(
			function (string $key, array $state) use (&$states): void {
				$states[] = $state;
			}
		);

		$this->gridBuilt = true;
		$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'light'));
		$this->gridBuilt = false;
		$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'light'));

		$this->assertSame(expected: 'login-feature', actual: $states[0]['grid']['widgets'][0]['widgetKey']);
		$this->assertArrayNotHasKey(key: 'aside', array: $states[0]);
		$this->assertSame(expected: 'Werkplek', actual: $states[1]['aside']['feature']['title']);
		$this->assertArrayNotHasKey(key: 'grid', array: $states[1]);
		$this->assertSame(expected: 1, actual: $this->gridScripts);
		$this->assertSame(expected: 2, actual: $this->scripts);
	}//end testAnAsideLoadsTheGridWhenItsBundleIsBuilt()

	/**
	 * The administrator's grid for the set replaces the set's grid and aside; an empty one removes both.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 *
	 * @return void
	 */
	public function testTheAdministratorsGridReplacesTheSets(): void {
		$login = ['aside' => ['feature' => ['title' => 'Werkplek']]];
		$this->configure(login: $login, gridOverride: (string)json_encode(['widgets' => [['widgetKey' => 'login-notice', 'props' => ['text' => 'Onderhoud']]]]));

		$copy = $this->service()->resolveCopy(tokenSet: 'x', language: 'nl');

		$this->assertSame(expected: ['login-notice'], actual: array_column($copy['grid']['widgets'], 'widgetKey'));
		$this->assertArrayNotHasKey(key: 'aside', array: $copy);
	}//end testTheAdministratorsGridReplacesTheSets()

	/**
	 * An empty grid from the administrator removes the set's panel.
	 *
	 * @return void
	 */
	public function testAnEmptyAdministratorsGridRemovesThePanel(): void {
		$this->configure(login: ['aside' => ['feature' => ['title' => 'Werkplek']]], gridOverride: '{"widgets":[]}');

		$copy = $this->service()->resolveCopy(tokenSet: 'x', language: 'nl');

		$this->assertArrayNotHasKey(key: 'grid', array: $copy);
		$this->assertArrayNotHasKey(key: 'aside', array: $copy);
	}//end testAnEmptyAdministratorsGridRemovesThePanel()

	/**
	 * A set with neither a grid nor an aside never loads the grid's bundle.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 *
	 * @return void
	 */
	public function testNoGridLoadsNoGridBundle(): void {
		$this->configure(login: ['title' => 'Inloggen']);
		$this->language(language: 'nl');
		$this->gridBuilt = true;

		$this->service()->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(layout: 'light'));

		$this->assertSame(expected: 0, actual: $this->gridScripts);
	}//end testNoGridLoadsNoGridBundle()

	/**
	 * Every other layout keeps Nextcloud's login page: no state, no script.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-default-layout-keeps-nextclouds-login-page
	 *
	 * @return void
	 */
	public function testTheDefaultLayoutLoadsNothing(): void {
		$this->configure(login: ['title' => 'Inloggen']);
		$this->language(language: 'nl');
		$this->initialState->expects($this->never())->method('provideInitialState');

		$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'default'));

		$this->assertSame(expected: 0, actual: $this->scripts);
	}//end testTheDefaultLayoutLoadsNothing()

	/**
	 * A failure is logged and leaves the page alone.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 *
	 * @return void
	 */
	public function testAFailureIsLoggedAndLeavesThePage(): void {
		$options = $this->createMock(type: LayoutOptionsService::class);
		$options->method('workplaceLayout')->willThrowException(new RuntimeException('boom'));
		$this->logger->expects($this->once())->method('warning');
		$this->initialState->expects($this->never())->method('provideInitialState');

		$this->service()->inject(tokenSet: 'x', layoutOptions: $options);

		$this->assertSame(expected: 0, actual: $this->scripts);
	}//end testAFailureIsLoggedAndLeavesThePage()

	/**
	 * The login page's entry resolves the set without an app brand and
	 * injects for it; a resolver failure is logged and loads nothing.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 *
	 * @return void
	 */
	public function testTheLoginEntryResolvesTheSetAndFailsOpen(): void {
		$this->configure(login: ['title' => 'Inloggen']);
		$this->language(language: 'nl');
		$groups = $this->createMock(type: GroupThemingService::class);
		$groups->method('resolveTokenSetForRequest')->with(null)->willReturn('zuiddrecht');
		$this->initialState->expects($this->once())->method('provideInitialState')->with(
			LoginCopyService::STATE_KEY,
			['title' => 'Inloggen', 'divider' => 'of']
		);

		$service = $this->getMockBuilder(className: LoginCopyService::class)
			->setConstructorArgs([$this->sources(), $this->logger, $groups, $this->layout(layout: 'light')])
			->onlyMethods(['emitScript', 'hasGridBundle'])
			->getMock();
		$service->injectForLogin();

		$broken = $this->createMock(type: GroupThemingService::class);
		$broken->method('resolveTokenSetForRequest')->willThrowException(new RuntimeException('boom'));
		$this->logger->expects($this->once())->method('warning');
		$failing = new LoginCopyService(
			sources: $this->sources(),
			logger: $this->logger,
			groupTheming: $broken,
			layoutOptions: $this->layout(layout: 'light')
		);
		$failing->injectForLogin();
	}//end testTheLoginEntryResolvesTheSetAndFailsOpen()
	/**
	 * Keys keep the place they first appear in; an override that may not be shown keeps the set's value.
	 *
	 * @return void
	 */
	public function testTheOrderAndAnOverrideThatMayNotBeShown(): void {
		$this->configure(
			login: ['subtitle' => 'Set subtitle', 'footer_link_url' => 'https://set.example/', 'divider' => ['nl' => 'of', 'en' => 'or']],
			override: (string)json_encode(['title' => ['en' => 'Admin title', 'de' => 'Titel'], 'footer_link_url' => 'javascript:x', 'subtitle' => ''])
		);
		$this->assertSame(
			expected: ['subtitle' => 'Set subtitle', 'divider' => 'or', 'footerLinkUrl' => 'https://set.example/', 'title' => 'Admin title'],
			actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'en')
		);

		$this->setUp();
		$this->configure(login: null, override: '"a string"');
		$this->assertSame(expected: [], actual: $this->service()->resolveCopy(tokenSet: 'x', language: 'en'));
	}//end testTheOrderAndAnOverrideThatMayNotBeShown()

	/**
	 * The words Nextcloud draws on the card follow this app's translation: a
	 * translated language gets them, English gets the English words, and a
	 * language this app has no translation for leaves Nextcloud's own.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-every-word-on-the-login-card-follows-the-language
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-dutch-browser-on-zuiddrecht
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-language-without-a-translation
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-dutch-browser-on-zuiddrecht
	 */
	public function testTheCardWordsFollowTheLanguage(): void {
		$this->configure(login: null);
		$dutch = ['or' => 'of', 'Password' => 'Wachtwoord', 'Remember me' => 'Onthoud mij', 'Log in with a device' => 'Inloggen met een apparaat'];
		$cases = [
			'nl' => ['divider' => 'of', 'passwordLabel' => 'Wachtwoord', 'rememberLabel' => 'Onthoud mij', 'deviceLabel' => 'Inloggen met een apparaat'],
			'en_GB' => ['divider' => 'or', 'passwordLabel' => 'Password', 'rememberLabel' => 'Remember me', 'deviceLabel' => 'Log in with a device'],
			'ga' => ['divider' => 'or'],
		];
		foreach ($cases as $language => $expected) {
			$l10n = $this->createMock(type: IL10N::class);
			$l10n->method('getLanguageCode')->willReturn($language);
			$l10n->method('t')->willReturnCallback(fn (string $text) => (match ($language === 'nl') {
				true => ($dutch[$text] ?? $text), default => $text
			}));
			$factory = $this->createMock(type: IFactory::class);
			$factory->method('get')->willReturn($l10n);
			$this->l10nFactory = $factory;

			$provided = null;
			$state = $this->createMock(type: IInitialState::class);
			$state->method('provideInitialState')->willReturnCallback(
				function (string $key, mixed $value) use (&$provided): void {
					$provided = $value;
				}
			);
			$this->initialState = $state;

			$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'light'));
			$this->assertSame(expected: $expected, actual: $provided, message: $language);
		}//end foreach
	}//end testTheCardWordsFollowTheLanguage()

	/**
	 * La Frankendesk's copy: the SSO route and its helper line, the card's
	 * words and the six parts of the workplace, in Dutch and in English.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-login-card-may-list-the-parts-of-the-workplace
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-la-frankendesks-six-parts
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-la-frankendesk-sets-shield
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-la-frankendesks-six-parts
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-la-frankendesk-sets-shield
	 */
	public function testLaFrankendeskShipsTheBoardsCopy(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'frankendesk'))[0];
		$this->configure(login: $entry['login']);

		$dutch = $this->service()->resolveCopy(tokenSet: 'frankendesk', language: 'nl');
		$this->assertSame(expected: 'Inloggen met je account', actual: $dutch['ssoLabel']);
		$this->assertSame(expected: 'Via Keycloak, het inlogsysteem van je organisatie', actual: $dutch['ssoHint']);
		$this->assertStringStartsWith(prefix: 'M12,1L3,5V11', string: $dutch['ssoIcon']);
		$this->assertSame(expected: 'Wachtwoord', actual: $dutch['passwordLabel']);
		$this->assertSame(expected: 'Onthoud mij op dit apparaat', actual: $dutch['rememberLabel']);
		$this->assertSame(expected: 'Inloggen met een apparaat', actual: $dutch['deviceLabel']);
		$this->assertCount(expectedCount: 6, haystack: $dutch['parts']);
		$this->assertSame(
			expected: ['Launchpad', 'Bestanden', 'Docs', 'Element', 'OpenProject', 'XWiki'],
			actual: array_column($dutch['parts'], 'label')
		);

		$english = $this->service()->resolveCopy(tokenSet: 'frankendesk', language: 'en');
		$this->assertSame(expected: 'Sign in with your account', actual: $english['ssoLabel']);
		$this->assertSame(expected: 'Files', actual: $english['parts'][1]['label']);
		$this->assertSame(expected: 'Parts of the workplace', actual: $english['partsLabel']);
	}//end testLaFrankendeskShipsTheBoardsCopy()

	/**
	 * Without the group theming and layout services (a unit test of inject()) the login entry does nothing.
	 *
	 * @return void
	 */
	public function testTheLoginEntryWithoutItsResolversDoesNothing(): void {
		$this->designSystemService->expects($this->never())->method('getTokenSetMeta');
		$this->initialState->expects($this->never())->method('provideInitialState');

		(new LoginCopyService(sources: $this->sources(), logger: $this->logger))->injectForLogin();
	}//end testTheLoginEntryWithoutItsResolversDoesNothing()

	/**
	 * No picked value is never shown, whatever the key.
	 *
	 * @return void
	 */
	public function testNoValueIsNeverShown(): void {
		$isShown = new ReflectionMethod(LoginCopyService::class, 'isShown');
		$service = new LoginCopyService(sources: $this->sources(), logger: $this->logger);

		$this->assertFalse(condition: $isShown->invoke($service, 'title', null));
		$this->assertTrue(condition: $isShown->invoke($service, 'title', 'Inloggen'));
	}//end testNoValueIsNeverShown()

	/**
	 * The grid bundle counts as built exactly when its file is on disk.
	 *
	 * @return void
	 */
	public function testTheGridBundleIsBuiltWhenItsFileExists(): void {
		$hasGridBundle = new ReflectionMethod(LoginCopyService::class, 'hasGridBundle');
		$service = new LoginCopyService(sources: $this->sources(), logger: $this->logger);

		$this->assertSame(
			expected: is_file(\dirname(__DIR__, 3) . '/js/' . LoginCopyService::GRID_SCRIPT . '.js'),
			actual: $hasGridBundle->invoke($service)
		);
	}//end testTheGridBundleIsBuiltWhenItsFileExists()

	/**
	 * A set's hex_wave block reaches the copy as hexWave.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md#requirement-a-token-set-may-draw-the-hex-wave-behind-its-login-page
	 */
	public function testSetHexWaveReachesTheCopy(): void {
		$this->configure(login: ['hex_wave' => ['origin_x' => '20%', 'emblem' => 'img/logos/conduction-new-emblem-white.svg']]);

		$copy = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'nl');

		$this->assertSame(expected: ['originX' => '20%', 'emblem' => 'img/logos/conduction-new-emblem-white.svg'], actual: $copy['hexWave']);
	}//end testSetHexWaveReachesTheCopy()

	/**
	 * Scenario: No bundle. A set with a hex_wave block but no built bundle
	 * leaves hexWave out of the copy and loads no script; with the bundle both follow.
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md
	 *
	 * @return void
	 */
	public function testAHexWaveWithoutItsBundleIsLeftOutAndLoadsNoScript(): void {
		$this->configure(login: ['title' => 'Inloggen', 'hex_wave' => ['origin_x' => '20%']]);
		$this->language(language: 'nl');
		$states = [];
		$this->initialState->method('provideInitialState')->willReturnCallback(
			function (string $key, array $state) use (&$states): void {
				$states[] = $state;
			}
		);

		$this->hexWaveBuilt = false;
		$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'light'));
		$this->assertArrayNotHasKey(key: 'hexWave', array: $states[0]);
		$this->assertSame(expected: 0, actual: $this->hexWaveScripts);

		$this->hexWaveBuilt = true;
		$this->service()->inject(tokenSet: 'x', layoutOptions: $this->layout(layout: 'light'));
		$this->assertSame(expected: ['originX' => '20%'], actual: $states[1]['hexWave']);
		$this->assertSame(expected: 1, actual: $this->hexWaveScripts);
	}//end testAHexWaveWithoutItsBundleIsLeftOutAndLoadsNoScript()

	/**
	 * An emblem path that is not a bundled svg under img/ is left out of the wave; the wave stays.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md#scenario-a-path-outside-img
	 */
	public function testAnEmblemOutsideImgIsLeftOut(): void {
		foreach (['../../config/config.php', 'img/../config/config.php', '/etc/passwd', 'img/logos/x.png'] as $emblem) {
			$this->configure(login: ['hex_wave' => ['origin_x' => '20%', 'emblem' => $emblem]]);

			$copy = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'nl');

			$this->assertSame(expected: ['originX' => '20%'], actual: $copy['hexWave'], message: $emblem);
		}
	}//end testAnEmblemOutsideImgIsLeftOut()

	/**
	 * The administrator's hex_wave: {enabled: false} switches off the set's.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md#requirement-a-token-set-may-draw-the-hex-wave-behind-its-login-page
	 */
	public function testAdministratorSwitchesTheHexWaveOff(): void {
		$this->configure(
			login: ['hex_wave' => ['origin_x' => '20%']],
			override: (string) json_encode(value: ['hex_wave' => ['enabled' => false]])
		);

		$copy = $this->service()->resolveCopy(tokenSet: 'conduction-new', language: 'nl');

		$this->assertArrayNotHasKey(key: 'hexWave', array: $copy);
	}//end testAdministratorSwitchesTheHexWaveOff()

	/**
	 * The guest footer's script, with the emit seam counted: the layout answers, or the resolution throws.
	 *
	 * @param string|Throwable $layout The layout the set resolves to, or the failure to raise.
	 *
	 * @return int How many times the script was emitted.
	 */
	private function guestFooterEmits(string|Throwable $layout): int {
		$emitted = 0;
		$theming = $this->createMock(type: GroupThemingService::class);
		$options = $this->createMock(type: LayoutOptionsService::class);
		if ($layout instanceof Throwable) {
			$theming->method('resolveTokenSetForRequest')->willThrowException($layout);
		} else {
			$theming->method('resolveTokenSetForRequest')->willReturn('some-set');
			$options->method('workplaceLayout')->willReturn($layout);
		}

		$service = $this->getMockBuilder(className: LoginCopyService::class)
			->setConstructorArgs([$this->sources(), $this->logger, $theming, $options])
			->onlyMethods(['emitGuestFooterScript'])
			->getMock();
		$service->method('emitGuestFooterScript')->willReturnCallback(
			function () use (&$emitted): void {
				$emitted++;
			}
		);
		$service->injectGuestFooter();

		return $emitted;
	}//end guestFooterEmits()

	/**
	 * The guest footer's script loads with the light layout and only then.
	 *
	 * @return void
	 */
	public function testTheGuestFooterScriptLoadsOnlyWithTheLightLayout(): void {
		$this->assertSame(expected: 1, actual: $this->guestFooterEmits(layout: LayoutOptionsService::LAYOUT_LIGHT));
		$this->assertSame(expected: 0, actual: $this->guestFooterEmits(layout: 'not-light'));
	}//end testTheGuestFooterScriptLoadsOnlyWithTheLightLayout()

	/**
	 * A token set that cannot be resolved leaves the footer alone and logs a warning.
	 *
	 * @return void
	 */
	public function testTheGuestFooterFailsOpenWhenTheSetCannotBeResolved(): void {
		$this->logger->expects($this->once())->method('warning');

		$this->assertSame(expected: 0, actual: $this->guestFooterEmits(layout: new RuntimeException('no set')));
	}//end testTheGuestFooterFailsOpenWhenTheSetCannotBeResolved()
}//end class

