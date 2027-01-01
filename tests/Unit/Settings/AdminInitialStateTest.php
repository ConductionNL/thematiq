<?php

/**
 * Unit tests for Settings\Admin::getForm() — the server half of the
 * initial-state contract.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\PlaygroundStateService;
use OCA\Thematiq\Service\ThemePreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Settings\Admin;
use OCA\Thematiq\Settings\AdminBootReads;
use OCA\Thematiq\Settings\AdminFormServices;
use OCA\Thematiq\Settings\AdminPageState;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;
use Psr\Container\ContainerInterface;
use Psr\Log\LoggerInterface;
use PHPUnit\Framework\TestCase;

/**
 * js/admin.js reads its server data through `OCP.InitialState.loadState()`.
 * If `getForm()` stops publishing one of those keys, the script silently
 * falls back to a default — an empty token-set list, no active preview — and
 * the panel still renders, which is precisely why this needs a test rather
 * than a reviewer's eye.
 *
 * The assertions are on the KEYS AND VALUES handed to `IInitialState`, not on
 * the TemplateResponse parameters. The template still receives these values
 * for the parts it renders server-side, so asserting there would pass even if
 * `provideInitialState()` were deleted outright.
 */
class AdminInitialStateTest extends TestCase {

	/**
	 * Token sets returned by the stub TokenSetService.
	 *
	 * @var array<int, array<string, mixed>>
	 */
	private const TOKEN_SETS = [
		[
			'id' => 'nextcloud',
			'name' => 'Nextcloud',
			'design_system' => 'nldesign',
		],
		[
			'id' => 'lasuite',
			'name' => 'La Suite',
			'design_system' => 'lasuite',
		],
	];

	/**
	 * Build an Admin with every collaborator stubbed, capturing whatever it
	 * hands to IInitialState.
	 *
	 * @param array<string, mixed>|null $activePreview The preview the session user has, or null.
	 * @param string $iconPackOverride The appconfig `icon_pack` value.
	 * @param array<string, mixed> $captured Filled with key => value as provided.
	 * @param string|null $playgroundSetAsked Filled with the set the playground state was assembled for.
	 * @param string $environment The environment.
	 * @param array<string, string> $appValues Further stored app values, by key.
	 * @param AdminBootReads|null $bootReads The boot reads, or null to leave them to the page.
	 *
	 * @return Admin The system under test.
	 */
	private function buildAdmin(
		?array $activePreview,
		string $iconPackOverride,
		array &$captured,
		?string &$playgroundSetAsked = null,
		string $environment = '',
		array $appValues = [],
		?AdminBootReads $bootReads = null,
	): Admin {
		$captured = [];

		$config = $this->createMock(type: IConfig::class);
		$config->method('getSystemValueString')->willReturnCallback(
			static fn (string $key, string $default = '') => (match ($key === 'thematiq.environment') {
				true => $environment, default => $default
			})
		);
		$config->method('getAppValue')->willReturnCallback(
			static function (string $app, string $key, string $default = '') use ($iconPackOverride, $appValues) {
				if (isset($appValues[$key]) === true) {
					return $appValues[$key];
				}

				if ($key === 'icon_pack') {
					return $iconPackOverride;
				}

				if ($key === 'token_set') {
					return 'lasuite';
				}

				return $default;
			}
		);

		$tokenSetService = $this->createMock(type: TokenSetService::class);
		// The form publishes the SELECTABLE list, which TokenSetSelectionPolicy
		// now derives from this catalogue rather than from a second method on the
		// service — so the real decision runs here instead of being stubbed out.
		// getAppPath() points at the repository so the policy reads the real
		// token-sets.json, where both of these ids are named.
		$tokenSetService->method('getAvailableTokenSets')->willReturn(self::TOKEN_SETS);
		$tokenSetService->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		$emailThemingService = $this->createMock(type: EmailThemingService::class);
		$emailThemingService->method('getState')->willReturn(['state' => 'disabled']);
		$emailThemingService->method('getFooterConfig')->willReturn(
			[
				'orgName' => '',
				'accessibilityUrl' => '',
				'privacyUrl' => '',
			]
		);

		$previewService = $this->createMock(type: ThemePreviewService::class);
		// Only the session user has a preview, so a lookup for anyone else publishes none.
		$previewService->method('getActivePreview')->willReturnMap([['admin', $activePreview]]);

		$user = $this->createMock(type: IUser::class);
		$user->method('getUID')->willReturn('admin');
		$userSession = $this->createMock(type: IUserSession::class);
		$userSession->method('getUser')->willReturn($user);

		$designSystemService = $this->createMock(type: DesignSystemService::class);
		$designSystemService->method('resolveActiveIconPacks')->willReturn(['remixicon']);
		$designSystemService->method('getDesignSystems')->willReturn(
			[
				'nldesign' => ['id' => 'nldesign', 'documentation_url' => 'https://nldesignsystem.nl'],
				'lasuite' => ['id' => 'lasuite', 'documentation_url' => 'https://github.com/suitenumerique/cunningham'],
				'none' => ['id' => 'none'],
				'evil' => ['id' => 'evil', 'documentation_url' => 'javascript:alert(1)'],
			]
		);

		$initialState = $this->createMock(type: IInitialState::class);
		$initialState->method('provideInitialState')->willReturnCallback(
			static function (string $key, $value) use (&$captured): void {
				$captured[$key] = $value;
			}
		);

		// The playground's own state is a fixed stub: this suite is about the
		// keys the panel publishes, and PlaygroundStateServiceTest is about what
		// goes in them.
		$playgroundState = $this->createMock(type: PlaygroundStateService::class);
		$playgroundState->method('getInitialState')->willReturnCallback(
			static function (string $tokenSetId) use (&$playgroundSetAsked): array {
				$playgroundSetAsked = $tokenSetId;

				return [
					'playgroundInventory' => ['version' => 2, 'tabs' => [], 'components' => []],
					'playgroundReasons' => [],
					'playgroundTokens' => [],
					'playgroundTokenSources' => [],
					'playgroundVersion' => 34,
					'playgroundSet' => $tokenSetId,
				];
			}
		);

		return new Admin(
			config: $config,
			userSession: $userSession,
			services: new AdminFormServices(
				tokenSets: $tokenSetService,
				emailTheming: $emailThemingService,
				previews: $previewService,
				designSystems: $designSystemService
			),
			page: new AdminPageState(
				initialState: $initialState,
				request: $this->createMock(type: IRequest::class),
				playground: $playgroundState,
				bootReads: $bootReads
			)
		);
	}//end buildAdmin()

	/**
	 * Every key the panel's scripts read MUST be published, with the values they
	 * expect. A missing key is not a crash — it is a silent fallback.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#scenario-token-sets-provided-as-initial-state
	 * @spec openspec/specs/admin-settings/spec.md#scenario-current-token-set-provided-as-initial-state
	 * @spec openspec/specs/admin-settings/spec.md#scenario-active-preview-and-icon-pack-source-provided-as-initial-state
	 *
	 * @return void
	 */
	public function testEveryKeyTheScriptReadsIsProvided(): void {
		$captured = [];
		$admin = $this->buildAdmin(activePreview: null, iconPackOverride: '', captured: $captured);

		$response = $admin->getForm();
		$this->assertInstanceOf(expected: TemplateResponse::class, actual: $response);

		$this->assertSame(
			expected: [
				'tokenSets',
				'currentTokenSet',
				'confirmSaveStock',
				'confirmSaveTheme',
				'coreThemingFollows',
				'emailThemingState',
				'activePreview',
				'iconPackSource',
				'playgroundInventory',
				'playgroundReasons',
				'playgroundTokens',
				'playgroundTokenSources',
				'playgroundVersion',
				'playgroundSet',
				'designSystemDocs',
			],
			actual: array_keys($captured),
			message: 'js/admin.js, js/admin-email-panel.js and js/playground.js read these; publishing fewer makes them fall back silently.'
		);

		$this->assertSame(expected: self::TOKEN_SETS, actual: $captured['tokenSets']);
		$this->assertSame(expected: 'lasuite', actual: $captured['currentTokenSet']);
		$this->assertSame(expected: 'design-system', actual: $captured['iconPackSource']);

		// NOT null. Nextcloud's InitialStateService accepts a scalar, an
		// array or a JsonSerializable and silently DISCARDS anything else,
		// logging `Invalid activePreview data provided`. Passing null there
		// publishes no key at all — and since `loadState`'s fallback is also
		// null, the panel still renders correctly and nothing but the server
		// log records that the contract was broken. This assertion is what
		// stops that from being reintroduced.
		$this->assertSame(expected: [], actual: $captured['activePreview']);
	}//end testEveryKeyTheScriptReadsIsProvided()

	/**
	 * The Documentation link starts at the current set's design system, and
	 * the script gets every design system's link to follow the dropdown (#662).
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-documentation-link-follows-the-design-system
	 * @spec openspec/specs/admin-settings/spec.md#scenario-the-link-opens-the-docs-of-the-active-design-system
	 * @spec openspec/specs/admin-settings/spec.md#scenario-the-link-follows-the-dropdown
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-a-design-system-without-docs-of-its-own
	 */
	public function testTheDocumentationLinkFollowsTheDesignSystem(): void {
		$captured = [];
		$params = $this->buildAdmin(activePreview: null, iconPackOverride: '', captured: $captured)->getForm()->getParams();

		// The stub's active set is `lasuite`, whose design system is lasuite.
		$this->assertSame(expected: 'https://github.com/suitenumerique/cunningham', actual: $params['documentationUrl']);
		$this->assertSame(
			expected: [
				'nldesign' => 'https://nldesignsystem.nl',
				'lasuite' => 'https://github.com/suitenumerique/cunningham',
				'none' => Admin::DEFAULT_DOCUMENTATION_URL,
				'evil' => Admin::DEFAULT_DOCUMENTATION_URL,
			],
			actual: $captured['designSystemDocs'],
			message: 'A design system without docs, or with a non-https link, gets the app docs.'
		);

		// The link lives in the page header; js/admin.js points it at designSystemDocs.
		$template = (string)file_get_contents(__DIR__ . '/../../../templates/settings/page-header.php');
		$this->assertStringNotContainsString(needle: 'href="https://nldesign.app"', haystack: $template);
		$this->assertStringContainsString(needle: 'id="nldesign-doc-link"', haystack: $template);
	}//end testTheDocumentationLinkFollowsTheDesignSystem()

	/**
	 * An active preview is published with the token set's DISPLAY NAME
	 * resolved from the inventory, which is what the banner renders.
	 *
	 * @return void
	 */
	public function testActivePreviewIsPublishedWithResolvedName(): void {
		$captured = [];
		$admin = $this->buildAdmin(activePreview: ['tokenSet' => 'lasuite'], iconPackOverride: '', captured: $captured);

		$admin->getForm();

		$this->assertSame(
			expected: [
				'tokenSet' => 'lasuite',
				'name' => 'La Suite',
			],
			actual: $captured['activePreview']
		);
	}//end testActivePreviewIsPublishedWithResolvedName()

	/**
	 * The playground describes the set the page is WEARING. A session preview
	 * wins over the instance-wide set, exactly as the render does — otherwise
	 * the instrument would name the tokens of a theme the admin is not looking
	 * at, which is worse than naming none.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-the-instrument-describes-the-set-on-the-page
	 * @spec openspec/specs/theme-preview/spec.md#scenario-the-instrument-follows-the-preview
	 */
	public function testThePlaygroundDescribesThePreviewedSet(): void {
		$captured = [];
		$asked = null;

		// The instance-wide set is `lasuite` (the stub config); the preview is
		// deliberately a different one, or this would pass either way.
		$this->buildAdmin(
			activePreview: ['tokenSet' => 'nextcloud'],
			iconPackOverride: '',
			captured: $captured,
			playgroundSetAsked: $asked
		)->getForm();
		$this->assertSame(expected: 'nextcloud', actual: $asked);

		$this->buildAdmin(activePreview: null, iconPackOverride: '', captured: $captured, playgroundSetAsked: $asked)->getForm();
		$this->assertSame(expected: 'lasuite', actual: $asked, message: 'with no preview it is the instance-wide set');
	}//end testThePlaygroundDescribesThePreviewedSet()

	/**
	 * When the appconfig override alone decides the icon pack, the published
	 * source is `override` — the value js/admin.js uses to STOP re-deriving
	 * the indicator from the dropdown.
	 *
	 * @return void
	 */
	public function testIconPackSourceReportsAnOverride(): void {
		$captured = [];
		$admin = $this->buildAdmin(activePreview: null, iconPackOverride: 'remixicon', captured: $captured);

		$admin->getForm();

		$this->assertSame(expected: 'override', actual: $captured['iconPackSource']);
	}//end testIconPackSourceReportsAnOverride()

	/**
	 * The template MUST NOT carry the retired `data-*` transports. Asserting
	 * on the item rather than on the panel rendering is deliberate: the panel
	 * renders correctly with BOTH mechanisms present, which is exactly the
	 * state this change exists to leave behind.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#scenario-token-sets-provided-as-initial-state
	 * @spec openspec/specs/admin-settings/spec.md#scenario-current-token-set-provided-as-initial-state
	 * @spec openspec/specs/admin-settings/spec.md#scenario-active-preview-and-icon-pack-source-provided-as-initial-state
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-xss-prevention-via-output-escaping
	 */
	public function testTemplateShipsNoServerDataAttributes(): void {
		$path = __DIR__ . '/../../../templates/settings/admin.php';
		$this->assertFileExists(filename: $path);

		$template = (string)file_get_contents($path);

		foreach (['data-token-sets=', 'data-current-token-set=', 'data-active-preview=', 'data-icon-pack-source='] as $attribute) {
			$this->assertStringNotContainsString(
				needle: $attribute,
				haystack: $template,
				message: $attribute . ' is the transport ADR-004 rules out; it must not come back.'
			);
		}
	}//end testTemplateShipsNoServerDataAttributes()

	/**
	 * The settings page shows the environment config.php declares, and the
	 * occ command that sets it.
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 *
	 * @return void
	 */
	public function testTheFormCarriesTheDeclaredEnvironment(): void {
		$captured = [];
		$params = $this->buildAdmin(
			activePreview: null,
			iconPackOverride: '',
			captured: $captured,
			playgroundSetAsked: $unused,
			environment: 'acceptance'
		)->getForm()->getParams();

		$this->assertSame(expected: 'acceptance', actual: $params['environment']);
		$this->assertSame(expected: 'occ config:system:set thematiq.environment --value=<environment>', actual: $params['environmentCommand']);

		$params = $this->buildAdmin(activePreview: null, iconPackOverride: '', captured: $captured)->getForm()->getParams();
		$this->assertSame(expected: '', actual: $params['environment']);
	}//end testTheFormCarriesTheDeclaredEnvironment()
	/**
	 * Stored menu choices reach the form, and the boot reads are published for the current set.
	 *
	 * @return void
	 */
	public function testStoredMenuChoicesAndBootReadsArePublished(): void {
		$container = $this->createMock(type: ContainerInterface::class);
		$container->method('get')->willThrowException(new \RuntimeException('not wired'));
		$logger = $this->createMock(type: LoggerInterface::class);
		$logger->expects($this->atLeastOnce())->method('debug');
		$captured = [];
		$admin    = $this->buildAdmin(
			activePreview: null,
			iconPackOverride: '',
			captured: $captured,
			appValues: [
				'menu.style' => '"classic"',
				'menu.showCreateButton' => 'false',
				'menu.showCreateActions' => 'true',
				'menu.showContactsMenu' => 'false',
			],
			bootReads: new AdminBootReads(container: $container, logger: $logger)
		);

		$params = $admin->getForm()->getParams();

		$this->assertSame(expected: 'classic', actual: $params['menuStyle']);
		$this->assertFalse(condition: $params['showCreateButton']);
		$this->assertTrue(condition: $params['showCreateRow'], message: 'an unset switch follows the shared create-actions switch');
		$this->assertFalse(condition: $params['showContactsMenu']);
		$this->assertArrayHasKey(key: 'bootReads', array: $captured);
		$this->assertSame(expected: [], actual: $captured['bootReads'], message: 'every read failed, so the page asks for them itself');
	}//end testStoredMenuChoicesAndBootReadsArePublished()
}//end class
