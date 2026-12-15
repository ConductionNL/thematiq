<?php

/**
 * Unit tests for the sections of the workplace apps menu.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuExternalApp;
use OCA\Thematiq\Service\AppMenuLegacyExternalApps;
use OCA\Thematiq\Service\AppMenuListState;
use OCA\Thematiq\Service\AppMenuOrder;
use OCA\Thematiq\Service\AppMenuPins;
use OCA\Thematiq\Service\AppMenuService;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\ExternalApps;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCA\Thematiq\Service\OpenProjectModules;
use OCA\Thematiq\Service\WalkthroughPreferences;
use OCP\App\IAppManager;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IGroupManager;
use OCP\IL10N;
use OCP\IUser;
use OCP\IUserSession;
use OCP\L10N\IFactory;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * The service resolves a set's `app_menu` block and the override, drops what
 * it may not show, and loads the script with the workplace header only.
 */
class AppMenuServiceTest extends TestCase {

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
	 * The app values of the in-memory config.
	 *
	 * @var array<string, string>
	 */
	private array $appValues = [];

	/**
	 * Set up the mocks.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->config = $this->createMock(originalClassName: IConfig::class);
		$this->designSystemService = $this->createMock(originalClassName: DesignSystemService::class);
		$this->initialState = $this->createMock(originalClassName: IInitialState::class);
		$this->logger = $this->createMock(originalClassName: LoggerInterface::class);
		$this->scripts = 0;
	}//end setUp()

	/**
	 * Give the set an `app_menu` block and the administrator an override.
	 *
	 * @param array<string, mixed>|null $block The set's block.
	 * @param string $override The stored override.
	 *
	 * @return void
	 */
	private function configure(?array $block, string $override = ''): void {
		$meta = ['design_system' => 'nldesign'];
		if ($block !== null) {
			$meta['app_menu'] = $block;
		}

		$this->designSystemService->method('getTokenSetMeta')->willReturn($meta);
		$this->config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default) => (match ($key === AppMenuService::CONFIG_KEY) {
				true => $override, default => $default
			})
		);
	}//end configure()

	/**
	 * The service, with the script seam counted instead of emitted.
	 *
	 * @return AppMenuService
	 */
	private function service(): AppMenuService {
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('nl');
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);

		$service = $this->getMockBuilder(className: AppMenuService::class)
			->setConstructorArgs([$this->config, $this->designSystemService, $this->initialState, $factory, $this->logger])
			->onlyMethods(['emitScript', 'emitMenuStyle'])
			->getMock();
		$service->method('emitScript')->willReturnCallback(
			function (): void {
				$this->scripts++;
			}
		);

		return $service;
	}//end service()

	/**
	 * A layout service whose stylesheets do or do not include the workplace header.
	 *
	 * @param bool $workplace Whether the header style resolves to `workplace`.
	 *
	 * @return LayoutOptionsService&MockObject
	 */
	private function layout(bool $workplace): LayoutOptionsService {
		$options = $this->createMock(originalClassName: LayoutOptionsService::class);
		$options->method('stylesheets')->willReturn(match ($workplace === true) {
			true => ['workplace-layout', LayoutOptionsService::HEADER_WORKPLACE_STYLESHEET], default => ['workplace-layout']
		});

		return $options;
	}//end layout()

	/**
	 * The state the ordered list adds without a user or an external app: an empty order and the
	 * labels, in the English source text.
	 *
	 * @return array<string, mixed> `order` and `labels`.
	 */
	private function ordered(): array {
		return [
			'order' => [],
			'pins' => [],
			'settings' => array_diff_key(AppMenuSettings::DEFAULTS, ['order' => 0, 'pinned' => 0, 'externalApps' => 0]),
			'admin' => false,
			'labels' => [
				'title' => 'Apps',
				'allApps' => 'More',
				'hideApps' => 'Fewer',
				'dragHint' => 'Drag an app to reorder it or pin it to the top bar.',
				'moveHint' => 'Alt with an arrow key moves, Alt+P pins or unpins.',
				'moved' => '{app} moved to place {place} of {total}.',
				'saveFailed' => 'The order could not be saved.',
				'create' => 'Create',
				'newDocument' => 'New document',
				'newSpreadsheet' => 'New spreadsheet',
				'newPresentation' => 'New presentation',
				'newWhiteboard' => 'New whiteboard',
				'newDiagram' => 'New diagram',
				'newTextFile' => 'New text file',
				'newEvent' => 'New appointment',
				'more' => 'More',
				'createFailed' => 'The file could not be created.',
				'pinned' => 'Pinned apps',
				'dropToPin' => 'Drop to pin',
				'releaseToRemove' => 'Release to remove',
				'pinnedApp' => '{app} pinned to the top bar.',
				'unpinnedApp' => '{app} removed from the top bar.',
				'pinFull' => 'You can pin up to {max} apps.',
				'pinSaveFailed' => 'The pinned apps could not be saved.',
				'menuSettings' => 'Menu settings',
			],
		];
	}//end ordered()

	/**
	 * The list state over a config, with a signed-in user or none.
	 *
	 * @param IConfig $config The config.
	 * @param string|null $uid The signed-in user's id.
	 *
	 * @return AppMenuListState
	 */
	private function listState(IConfig $config, ?string $uid): AppMenuListState {
		$settings = new AppMenuSettings(config: $config);
		$session = $this->createMock(originalClassName: IUserSession::class);
		$user = null;
		if ($uid !== null) {
			$user = $this->createMock(originalClassName: IUser::class);
			$user->method('getUID')->willReturn($uid);
		}

		$session->method('getUser')->willReturn($user);

		return new AppMenuListState(
			order: new AppMenuOrder(config: $config),
			userSession: $session,
			pins: new AppMenuPins(config: $config),
			settings: $settings,
			legacy: new AppMenuLegacyExternalApps(
				config: $config,
				externalApps: new ExternalApps(config: $config, openProject: new OpenProjectModules(config: $config)),
				settings: $settings
			)
		);
	}//end listState()

	/**
	 * A config that keeps app values and user values in memory.
	 *
	 * @param array<string, string> $app The app values to start with.
	 * @param array<string, string> $user The user values to start with, by user id and key joined.
	 *
	 * @return IConfig
	 */
	private function memory(array $app, array $user = []): IConfig {
		$this->appValues = $app;
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $a, string $key, $default = '') => ($this->appValues[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $a, string $key, $value): void {
			$this->appValues[$key] = (string)$value;
		});
		$config->method('deleteAppValue')->willReturnCallback(function (string $a, string $key): void {
			unset($this->appValues[$key]);
		});
		$config->method('getUserValue')->willReturnCallback(
			static fn (string $uid, string $a, string $key, $default = '') => ($user[$uid . $key] ?? $default)
		);

		return $config;
	}//end memory()

	/**
	 * The signed-in user's order and the external apps join the menu's state.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-order/spec.md#requirement-the-order-is-stored-for-the-person-on-the-server
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function testTheOrderAndTheExternalAppsJoinTheMenu(): void {
		$this->configure(block: ['hint' => 'Hint']);
		$config = $this->memory(
			app: [ExternalApps::CONFIG_KEY => '{"code":"https://code.example.org"}'],
			user: ['anna' . AppMenuOrder::KEY => '["files","external-code"]', 'anna' . AppMenuPins::KEY => '["deck"]']
		);
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('en');
		$l10n->method('t')->willReturnArgument(0);
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);
		$state = null;
		$this->initialState->method('provideInitialState')->willReturnCallback(
			function (string $key, $value) use (&$state): void {
				$state = $value;
			}
		);
		$service = $this->getMockBuilder(className: AppMenuService::class)
			->setConstructorArgs(
				[$this->config, $this->designSystemService, $this->initialState, $factory, $this->logger, $this->listState(config: $config, uid: 'anna')]
			)
			->onlyMethods(['emitScript', 'emitMenuStyle'])
			->getMock();
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));

		$this->assertSame(expected: ['files', 'external-code'], actual: $state['order']);
		$this->assertSame(expected: ['deck'], actual: $state['pins']);
		$this->assertSame(expected: 'External apps', actual: $state['external']['title']);
		$this->assertSame(
			expected: [
				[
					'key' => 'external-code',
					'label' => 'Forgejo',
					'line' => 'Code',
					'url' => 'https://code.example.org',
					'icon' => ExternalApps::APPS['code']['icon'],
					'stroke' => true,
				],
			],
			actual: $state['external']['apps']
		);
		$this->assertArrayNotHasKey(key: ExternalApps::CONFIG_KEY, array: $this->appValues, message: 'the admin page value is gone');
		$this->assertSame(expected: '1', actual: $this->appValues[AppMenuLegacyExternalApps::MARKER]);
		$this->assertSame(expected: 'More', actual: $state['labels']['allApps']);
	}//end testTheOrderAndTheExternalAppsJoinTheMenu()

	/**
	 * A configured `external_title` heads the external apps section; the key itself stays off the page.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 */
	public function testTheExternalAppsSectionTakesTheConfiguredTitle(): void {
		$this->configure(block: ['external_title' => ['nl' => 'KVK-systemen', 'en' => 'KVK systems']]);
		$config = $this->memory(app: [ExternalApps::CONFIG_KEY => '{"code":"https://code.example.org"}'], user: []);
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('en');
		$l10n->method('t')->willReturnArgument(0);
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);
		$state = null;
		$this->initialState->method('provideInitialState')->willReturnCallback(
			function (string $key, $value) use (&$state): void {
				$state = $value;
			}
		);
		$service = $this->getMockBuilder(className: AppMenuService::class)
			->setConstructorArgs(
				[$this->config, $this->designSystemService, $this->initialState, $factory, $this->logger, $this->listState(config: $config, uid: 'anna')]
			)
			->onlyMethods(['emitScript', 'emitMenuStyle'])
			->getMock();
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));

		$this->assertSame(expected: 'KVK systems', actual: $state['external']['title']);
		$this->assertSame(expected: 'opens in a new tab', actual: $state['external']['note']);
		$this->assertArrayNotHasKey(key: 'externalTitle', array: $state);
	}//end testTheExternalAppsSectionTakesTheConfiguredTitle()

	/**
	 * The shipped Zuiddrecht menu, in Dutch, as the AppMenu board draws it.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 *
	 * @return void
	 */
	public function testZuiddrechtShipsTheBoardsSections(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'zuiddrecht'))[0];
		$this->configure(block: $entry['app_menu']);

		$menu = $this->service()->resolveMenu(tokenSet: 'zuiddrecht', language: 'nl');

		$this->assertSame(expected: 'Werk', actual: $menu['groups'][0]['title']);
		$this->assertSame(expected: ['label' => 'Mijn werkdag in launchpad', 'url' => '/apps/launchpad/'], actual: $menu['groups'][0]['link']);
		$this->assertSame(expected: ['id' => 'dossiq', 'description' => 'Zaken en Woo'], actual: $menu['groups'][0]['apps'][1]);
		$this->assertCount(expectedCount: 10, haystack: $menu['groups'][0]['apps']);
		$this->assertSame(expected: 'Nextcloud', actual: $menu['othersTitle']);
		$this->assertSame(expected: 'Apps beheren', actual: $menu['manageLabel']);
	}//end testZuiddrechtShipsTheBoardsSections()

	/**
	 * The shipped KVK menu, in Dutch: the board's apps with their purpose lines and the section and footer options.
	 *
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 *
	 * @return void
	 */
	public function testKvkShipsTheBoardsMenuOptions(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'kvk'))[0];
		$this->configure(block: $entry['app_menu']);

		$menu = $this->service()->resolveMenu(tokenSet: 'kvk', language: 'nl');

		$this->assertSame(expected: 'KVK-systemen', actual: $menu['externalTitle']);
		$this->assertTrue(condition: $menu['externalOpen']);
		$this->assertSame(expected: 'title', actual: $menu['hintPlace']);
		$this->assertSame(expected: 'Appmenu instellen', actual: $menu['settingsLabel']);
		$this->assertSame(expected: '{apps} apps, {systems} systemen', actual: $menu['count']);
		$this->assertSame(expected: 'launchpad', actual: $menu['groups'][0]['apps'][0]['id']);
		$this->assertSame(expected: ['id' => 'dossiq', 'description' => 'zaken Handelsregister'], actual: $menu['groups'][0]['apps'][1]);
		$this->assertCount(expectedCount: 11, haystack: $menu['groups'][0]['apps']);
	}//end testKvkShipsTheBoardsMenuOptions()

	/**
	 * The shipped La Frankendesk menu, in Dutch: board AppMenu's section, names, purposes and footer.
	 *
	 * @spec openspec/changes/frankendesk-app-menu/specs/frankendesk-token-set/spec.md#requirement-la-frankendesks-apps-menu-follows-board-appmenu
	 *
	 * @return void
	 */
	public function testFrankendeskShipsTheBoardsMenu(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'frankendesk'))[0];
		$this->configure(block: $entry['app_menu']);

		$menu = $this->service()->resolveMenu(tokenSet: 'frankendesk', language: 'nl');

		$this->assertSame(expected: 'Apps', actual: $menu['groups'][0]['title']);
		$first = ['id' => 'launchpad', 'title' => 'Vandaag', 'description' => 'launchpad, de start van de dag'];
		$this->assertSame(expected: $first, actual: $menu['groups'][0]['apps'][0]);
		$this->assertSame(expected: 'Systemen van het bureau', actual: $menu['externalTitle']);
		$this->assertTrue(condition: $menu['externalOpen']);
		$this->assertSame(expected: 'title', actual: $menu['hintPlace']);
		$this->assertSame(expected: 'Appmenu instellen', actual: $menu['settingsLabel']);
		$this->assertCount(expectedCount: 8, haystack: $menu['groups'][0]['apps']);
	}//end testFrankendeskShipsTheBoardsMenu()

	/**
	 * A switch that is not a JSON boolean is left out; the override's boolean wins over the set's.
	 *
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 *
	 * @return void
	 */
	public function testOnlyABooleanOpensTheExternalSection(): void {
		$this->configure(block: ['external_open' => 'yes'], override: '');
		$menu = $this->service()->resolveMenu(tokenSet: 'x', language: 'nl');
		$this->assertArrayNotHasKey(key: 'externalOpen', array: $menu);
	}//end testOnlyABooleanOpensTheExternalSection()

	/**
	 * The override may name the panel; the language's text is picked as for every other key.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-apps-menu-may-carry-its-own-title
	 *
	 * @return void
	 */
	public function testTheOverrideMayNameThePanel(): void {
		$override = (string)json_encode(['title' => ['nl' => 'Apps van de werkplek', 'en' => 'Workplace apps']]);
		$this->configure(block: ['title' => 'Apps'], override: $override);
		$menu = $this->service()->resolveMenu(tokenSet: 'x', language: 'nl');
		$this->assertSame(expected: 'Apps van de werkplek', actual: $menu['title']);
	}//end testTheOverrideMayNameThePanel()

	/**
	 * The administrator's switch wins over the set's.
	 *
	 * @spec openspec/changes/apps-menu-board-options/specs/workplace-layout/spec.md#requirement-a-token-set-may-shape-the-apps-menus-sections-and-footer
	 *
	 * @return void
	 */
	public function testTheOverrideClosesTheExternalSection(): void {
		$this->configure(block: ['external_open' => true], override: (string)json_encode(['external_open' => false]));
		$menu = $this->service()->resolveMenu(tokenSet: 'x', language: 'nl');
		$this->assertFalse(condition: $menu['externalOpen']);
	}//end testTheOverrideClosesTheExternalSection()

	/**
	 * Invalid app ids, untitled or empty sections and unsafe links are
	 * dropped; the override's sections replace the set's.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 *
	 * @return void
	 */
	public function testWhatMayNotBeShownIsDropped(): void {
		$this->configure(
			block: ['groups' => [['title' => 'Van de set', 'apps' => ['files']]], 'hint' => 'Hint'],
			override: (string)json_encode(
				[
					'groups' => [
						['title' => 'Werk', 'link' => ['label' => 'Kwaad', 'url' => 'javascript:alert(1)'], 'apps' => ['dossiq', 'Bad-Id', ['id' => '../x'], ['id' => 'pipelinq', 'description' => 'Klantcontact']]],
						['title' => 'Leeg', 'apps' => []],
						['apps' => ['files']],
					],
				]
			)
		);

		$this->assertSame(
			expected: [
				'hint' => 'Hint',
				'groups' => [
					['title' => 'Werk', 'apps' => [['id' => 'dossiq'], ['id' => 'pipelinq', 'description' => 'Klantcontact']]],
				],
			],
			actual: $this->service()->resolveMenu(tokenSet: 'x', language: 'nl')
		);
	}//end testWhatMayNotBeShownIsDropped()

	/**
	 * An app may carry a title, picked per language as its description; an
	 * empty or overlong title is left out and the app keeps its own name.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 *
	 * @return void
	 */
	public function testAnAppMayCarryATitle(): void {
		$this->configure(
			block: [],
			override: (string)json_encode(
				[
					'groups' => [
						[
							'title' => 'Apps',
							'apps' => [
								['id' => 'launchpad', 'title' => ['nl' => 'Intranet', 'en' => 'Intranet'], 'description' => 'nieuws'],
								['id' => 'dossiq', 'title' => ''],
								['id' => 'files', 'title' => str_repeat('x', 500)],
							],
						],
					],
				]
			)
		);

		$this->assertSame(
			expected: [
				['id' => 'launchpad', 'title' => 'Intranet', 'description' => 'nieuws'],
				['id' => 'dossiq'],
				['id' => 'files'],
			],
			actual: $this->service()->resolveMenu(tokenSet: 'x', language: 'nl')['groups'][0]['apps']
		);
	}//end testAnAppMayCarryATitle()

	/**
	 * app-menu-link-tiles: an app may carry an `href` on this server, which the
	 * menu links a tile of its own to; anything else is left out.
	 *
	 * @spec openspec/changes/app-menu-link-tiles/specs/workplace-layout/spec.md
	 *
	 * @return void
	 */
	public function testAnAppMayCarryALocalLink(): void {
		$this->configure(
			block: [],
			override: (string)json_encode(
				[
					'groups' => [
						[
							'title' => 'Apps',
							'apps' => [
								['id' => 'thematiq', 'href' => '/index.php/settings/user/theming'],
								['id' => 'files', 'href' => 'https://example.org/'],
								['id' => 'mail', 'href' => '//example.org/'],
								['id' => 'spreed', 'href' => '/index.php/../x'],
							],
						],
					],
				]
			)
		);

		$this->assertSame(
			expected: [
				['id' => 'thematiq', 'href' => '/index.php/settings/user/theming'],
				['id' => 'files'],
				['id' => 'mail'],
				['id' => 'spreed'],
			],
			actual: $this->service()->resolveMenu(tokenSet: 'x', language: 'nl')['groups'][0]['apps']
		);
	}//end testAnAppMayCarryALocalLink()

	/**
	 * app-menu-app-icons: the set's icons survive an administrator's groups,
	 * the administrator's win app by app, and anything that is not path data,
	 * not an app id or external app key or a stroke out of range is dropped.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
	 *
	 * @return void
	 */
	public function testAnAppMayCarryItsOwnIcon(): void {
		$this->configure(
			block: [
				'app_icons' => [
					'files' => ['path' => 'M3 6h18v12H3z', 'stroke' => 1.6],
					'calendar' => ['path' => 'M4 5h16v15H4z'],
					'Bad-Id' => ['path' => 'M0 0h1'],
					'mail' => ['path' => '<script>'],
					'spreed' => ['path' => 'M1 1h2', 'stroke' => 9],
					'contacts' => 'M1 1h2',
					'external-ubo-register' => ['path' => 'M8 10h8', 'stroke' => 1.6],
				],
			],
			override: (string)json_encode(
				[
					'groups' => [['title' => 'Apps', 'apps' => [['id' => 'files']]]],
					'app_icons' => ['calendar' => ['path' => 'M1 1h22', 'stroke' => 2]],
				]
			)
		);

		$this->assertSame(
			expected: [
				'calendar' => ['path' => 'M1 1h22', 'stroke' => 2.0],
				'files' => ['path' => 'M3 6h18v12H3z', 'stroke' => 1.6],
				'spreed' => ['path' => 'M1 1h2'],
				'external-ubo-register' => ['path' => 'M8 10h8', 'stroke' => 1.6],
			],
			actual: $this->service()->resolveMenu(tokenSet: 'x', language: 'nl')['appIcons']
		);
	}//end testAnAppMayCarryItsOwnIcon()

	/**
	 * Without `app_icons` the page state carries no `appIcons`.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
	 *
	 * @return void
	 */
	public function testWithoutIconsTheStateCarriesNone(): void {
		$this->configure(block: ['hint' => 'Hint']);

		$this->assertArrayNotHasKey(key: 'appIcons', array: $this->service()->resolveMenu(tokenSet: 'x', language: 'nl'));
	}//end testWithoutIconsTheStateCarriesNone()

	/**
	 * With the workplace header the menu is provided and the script loaded;
	 * without it nothing; a failure is logged.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-draws-the-apps-menu-of-the-board
	 *
	 * @return void
	 */
	public function testTheWorkplaceHeaderLoadsTheScriptAndNothingElseDoes(): void {
		$this->configure(block: ['hint' => 'Hint']);
		$this->initialState->expects($this->once())->method('provideInitialState')->with(AppMenuService::STATE_KEY, ['hint' => 'Hint']);
		$this->logger->expects($this->once())->method('warning');

		$service = $this->service();
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: false));
		$broken = $this->createMock(originalClassName: LayoutOptionsService::class);
		$broken->method('stylesheets')->willThrowException(new RuntimeException('boom'));
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $broken);

		$this->assertSame(expected: 1, actual: $this->scripts);
	}//end testTheWorkplaceHeaderLoadsTheScriptAndNothingElseDoes()

	/**
	 * With OpenProject's address, its modules are external apps.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function testOpenProjectsModulesJoinTheMenu(): void {
		$this->configure(block: ['hint' => 'Hint']);
		$config = $this->memory(app: ['openproject_url' => 'https://op.example.org/', 'openproject_modules' => 'boards, nope, meetings']);
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('nl');
		$l10n->method('t')->willReturnArgument(0);
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);
		$state = null;
		$this->initialState->method('provideInitialState')->willReturnCallback(
			function (string $key, $value) use (&$state): void {
				$state = $value;
			}
		);

		$service = $this->getMockBuilder(className: AppMenuService::class)
			->setConstructorArgs(
				[$this->config, $this->designSystemService, $this->initialState, $factory, $this->logger, $this->listState(config: $config, uid: null)]
			)
			->onlyMethods(['emitScript', 'emitMenuStyle'])
			->getMock();
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));

		$this->assertSame(
			expected: [
				[
					'key' => 'external-openproject-boards',
					'label' => 'Boards',
					'line' => 'OpenProject',
					'url' => 'https://op.example.org/boards',
					'icon' => AppMenuExternalApp::BOARD_ICONS['openproject-boards'],
					'stroke' => false,
				],
				[
					'key' => 'external-openproject-meetings',
					'label' => 'Meetings',
					'line' => 'OpenProject',
					'url' => 'https://op.example.org/meetings',
					'icon' => AppMenuExternalApp::BOARD_ICONS['openproject-meetings'],
					'stroke' => false,
				],
			],
			actual: $state['external']['apps']
		);
		$moved = json_decode($this->appValues['menu.externalApps'], true);
		$this->assertSame(expected: ['openproject-boards', 'openproject-meetings'], actual: array_column($moved, 'id'));

		$this->appValues['openproject_url'] = 'https://other.example.org/';
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));
		$this->assertCount(expectedCount: 2, haystack: $state['external']['apps'], message: 'the move runs once');
	}//end testOpenProjectsModulesJoinTheMenu()

	/**
	 * Only an http or https address counts, and unknown module keys fall back to the default.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/external-apps-in-the-app-menu/spec.md#requirement-the-apps-menu-lists-the-external-apps-from-menu-settings
	 */
	public function testTheAddressAndTheModulesAreChecked(): void {
		$this->assertSame(
			expected: 'https://op.example.org/sub',
			actual: (new OpenProjectModules(config: $this->createMock(originalClassName: IConfig::class)))->normalize(value: ' https://op.example.org/sub// ')
		);
		foreach (['', 'javascript:alert(1)', 'ftp://op.example.org', 'https://op.example.org/"><script>', '//op.example.org'] as $bad) {
			$this->assertNull(
				actual: (new OpenProjectModules(config: $this->createMock(originalClassName: IConfig::class)))->normalize(value: $bad),
				message: $bad
			);
		}

		$this->assertSame(
			expected: OpenProjectModules::DEFAULT,
			actual: (new OpenProjectModules(config: $this->createMock(originalClassName: IConfig::class)))->wanted(value: '')
		);
		$this->assertSame(
			expected: OpenProjectModules::DEFAULT,
			actual: (new OpenProjectModules(config: $this->createMock(originalClassName: IConfig::class)))->wanted(value: 'nope, also-nope')
		);
		$this->assertSame(
			expected: ['news', 'projects'],
			actual: (new OpenProjectModules(config: $this->createMock(originalClassName: IConfig::class)))->wanted(value: 'News|projects news')
		);
		$this->assertCount(
			expectedCount: OpenProjectModules::MAX,
			haystack: (new OpenProjectModules(config: $this->createMock(originalClassName: IConfig::class)))->wanted(value: implode(
				',',
				array_keys(OpenProjectModules::MODULES)
			))
		);

		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturn('');
		$this->assertNull(
			actual: (new OpenProjectModules(config: $config))->section(l: $this->createMock(originalClassName: IL10N::class)),
			message: 'no address, no section'
		);
	}//end testTheAddressAndTheModulesAreChecked()

	/**
	 * With the classic style a person gets Nextcloud's apps menu as it ships: no state and no
	 * script. An administrator keeps the gear, so only the dialog's script and stylesheet load.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-classic-style-leaves-nextclouds-apps-menu-alone
	 */
	public function testTheClassicStyleLeavesTheMenuAlone(): void {
		$this->configure(block: ['hint' => 'Hint']);
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, $default = '') => (['menu.style' => '"classic"'][$key] ?? $default)
		);
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('en');
		$l10n->method('t')->willReturnArgument(0);
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);

		foreach ([false, true] as $admin) {
			$initialState = $this->createMock(originalClassName: IInitialState::class);
			$calls = $this->never();
			if ($admin === true) {
				$calls = $this->once();
			}

			$initialState->expects($calls)->method('provideInitialState');
			$groups = $this->createMock(originalClassName: IGroupManager::class);
			$groups->method('isAdmin')->willReturn($admin);
			$session = $this->createMock(originalClassName: IUserSession::class);
			$user = $this->createMock(originalClassName: IUser::class);
			$user->method('getUID')->willReturn('anna');
			$session->method('getUser')->willReturn($user);
			$listState = new AppMenuListState(
				order: new AppMenuOrder(config: $config),
				userSession: $session,
				pins: new AppMenuPins(config: $config),
				settings: new AppMenuSettings(config: $config),
				groups: $groups
			);
			$service = $this->getMockBuilder(className: AppMenuService::class)
				->setConstructorArgs([$this->config, $this->designSystemService, $initialState, $factory, $this->logger, $listState])
				->onlyMethods(['emitScript', 'emitMenuStyle'])
				->getMock();
			$emits = $this->never();
			if ($admin === true) {
				$emits = $this->once();
			}

			$service->expects($emits)->method('emitScript');
			$service->expects($this->never())->method('emitMenuStyle');

			$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));
		}
	}//end testTheClassicStyleLeavesTheMenuAlone()

	/**
	 * A service for a person who is not an administrator, over the given app values, with the
	 * contacts stylesheet seam counted.
	 *
	 * @param array<string, string> $values The stored app values.
	 *
	 * @return AppMenuService&MockObject
	 */
	private function contactsService(array $values): AppMenuService {
		$this->configure(block: ['hint' => 'Hint']);
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, $default = '') => ($values[$key] ?? $default)
		);
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('en');
		$l10n->method('t')->willReturnArgument(0);
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);
		$groups = $this->createMock(originalClassName: IGroupManager::class);
		$groups->method('isAdmin')->willReturn(false);
		$session = $this->createMock(originalClassName: IUserSession::class);
		$user = $this->createMock(originalClassName: IUser::class);
		$user->method('getUID')->willReturn('anna');
		$session->method('getUser')->willReturn($user);
		$listState = new AppMenuListState(
			order: new AppMenuOrder(config: $config),
			userSession: $session,
			pins: new AppMenuPins(config: $config),
			settings: new AppMenuSettings(config: $config),
			groups: $groups
		);

		return $this->getMockBuilder(className: AppMenuService::class)
			->setConstructorArgs([$this->config, $this->designSystemService, $this->initialState, $factory, $this->logger, $listState])
			->onlyMethods(['emitScript', 'emitMenuStyle', 'emitNoContactsStyle'])
			->getMock();
	}//end contactsService()

	/**
	 * The contacts menu stylesheet loads only when the effective switch is off.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
	 */
	public function testTheContactsMenuStylesheetLoadsOnlyWhenSwitchedOff(): void {
		$off = $this->contactsService(values: ['menu.showContactsMenu' => 'false']);
		$off->expects($this->once())->method('emitNoContactsStyle');
		$off->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));

		$on = $this->contactsService(values: []);
		$on->expects($this->never())->method('emitNoContactsStyle');
		$on->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));
	}//end testTheContactsMenuStylesheetLoadsOnlyWhenSwitchedOff()

	/**
	 * With the classic style a person loses the button too, while the apps menu script still does
	 * not load.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
	 */
	public function testTheContactsMenuStylesheetLoadsWithTheClassicStyle(): void {
		$service = $this->contactsService(values: ['menu.style' => '"classic"', 'menu.showContactsMenu' => 'false']);
		$service->expects($this->once())->method('emitNoContactsStyle');
		$service->expects($this->never())->method('emitScript');
		$service->expects($this->never())->method('emitMenuStyle');
		$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));
	}//end testTheContactsMenuStylesheetLoadsWithTheClassicStyle()

	/**
	 * The workplace menu carries the person's tour state and the installed version core; the
	 * classic style carries none.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	public function testTheTourStateJoinsTheWorkplaceMenu(): void {
		$this->configure(block: ['hint' => 'Hint']);
		foreach (['"workplace"' => true, '"classic"' => false] as $style => $workplace) {
			$config = $this->createMock(originalClassName: IConfig::class);
			$config->method('getAppValue')->willReturnCallback(
				static fn (string $app, string $key, $default = '') => (['menu.style' => $style][$key] ?? $default)
			);
			$config->method('getUserValue')->willReturnCallback(
				static fn (string $uid, string $app, string $key, $default = '') => ([
					'annaapps_menu_walkthrough_seen_version' => '1.2.40-unstable.20261101',
				][$uid . $key] ?? $default)
			);
			$apps = $this->createMock(originalClassName: IAppManager::class);
			$apps->method('getAppVersion')->willReturn('1.2.49-unstable.20261127113354');
			$l10n = $this->createMock(originalClassName: IL10N::class);
			$l10n->method('getLanguageCode')->willReturn('en');
			$l10n->method('t')->willReturnArgument(0);
			$factory = $this->createMock(originalClassName: IFactory::class);
			$factory->method('get')->willReturn($l10n);
			$groups = $this->createMock(originalClassName: IGroupManager::class);
			$groups->method('isAdmin')->willReturn(true);
			$session = $this->createMock(originalClassName: IUserSession::class);
			$user = $this->createMock(originalClassName: IUser::class);
			$user->method('getUID')->willReturn('anna');
			$session->method('getUser')->willReturn($user);
			$state = null;
			$initialState = $this->createMock(originalClassName: IInitialState::class);
			$initialState->method('provideInitialState')->willReturnCallback(
				function (string $key, $value) use (&$state): void {
					$state = $value;
				}
			);
			$listState = new AppMenuListState(
				order: new AppMenuOrder(config: $config),
				userSession: $session,
				pins: new AppMenuPins(config: $config),
				settings: new AppMenuSettings(config: $config),
				groups: $groups,
				walkthrough: new WalkthroughPreferences(config: $config, appManager: $apps)
			);
			$service = $this->getMockBuilder(className: AppMenuService::class)
				->setConstructorArgs([$this->config, $this->designSystemService, $initialState, $factory, $this->logger, $listState])
				->onlyMethods(['emitScript', 'emitMenuStyle'])
				->getMock();

			$service->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout(workplace: true));

			if ($workplace === false) {
				$this->assertArrayNotHasKey(key: 'walkthrough', array: $state);
				continue;
			}

			$this->assertSame(
				expected: [
					'seen' => '1.2.40',
					'progress' => '',
					'appVersion' => '1.2.49',
					'replayLabel' => 'Replay walkthrough',
					'replayDiscard' => 'Drop your unsaved changes and start the walkthrough?',
				],
				actual: $state['walkthrough']
			);
		}//end foreach
	}//end testTheTourStateJoinsTheWorkplaceMenu()

	/**
	 * A section that is not a list entry, or whose apps are not a list, is dropped before its title is read.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-group-the-apps-menu
	 *
	 * @return void
	 */
	public function testASectionThatIsNoListIsDropped(): void {
		$this->configure(
			block: ['groups' => ['Werk', ['title' => 'Werk', 'apps' => 'files'], ['title' => 'Samen', 'apps' => ['files']]]]
		);

		$this->assertSame(
			expected: ['groups' => [['title' => 'Samen', 'apps' => [['id' => 'files']]]]],
			actual: $this->service()->resolveMenu(tokenSet: 'x', language: 'nl')
		);
	}//end testASectionThatIsNoListIsDropped()
}//end class
