<?php

/**
 * Unit tests for the name and the role in the workplace top bar.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\HeaderUserRole;
use OCA\Thematiq\Service\HeaderUserService;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCP\Accounts\IAccount;
use OCP\Accounts\IAccountManager;
use OCP\Accounts\IAccountProperty;
use OCP\AppFramework\Services\IInitialState;
use OCP\IAvatar;
use OCP\IAvatarManager;
use OCP\IConfig;
use OCP\IURLGenerator;
use OCP\IUser;
use OCP\IUserSession;
use OCP\L10N\IFactory;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * The service hands the signed-in person's display name and profile role to
 * js/header-user.js, does nothing with nobody signed in, and fails open.
 */
class HeaderUserServiceTest extends TestCase {

	/**
	 * The user session mock.
	 *
	 * @var IUserSession&MockObject
	 */
	private $userSession;

	/**
	 * The account manager mock.
	 *
	 * @var IAccountManager&MockObject
	 */
	private $accountManager;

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
	 * The person's role translations, as the user setting holds them.
	 *
	 * @var string
	 */
	private string $roleTranslations = '';

	/**
	 * The page's language.
	 *
	 * @var string
	 */
	private string $language = 'nl';

	/**
	 * How often the script was emitted.
	 *
	 * @var int
	 */
	private int $scripts = 0;

	/**
	 * How often the light layout's script was loaded.
	 *
	 * @var integer
	 */
	private int $lightScripts = 0;

	/**
	 * Set up the mocks.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->userSession = $this->createMock(originalClassName: IUserSession::class);
		$this->accountManager = $this->createMock(originalClassName: IAccountManager::class);
		$this->initialState = $this->createMock(originalClassName: IInitialState::class);
		$this->logger = $this->createMock(originalClassName: LoggerInterface::class);
		$this->scripts = 0;
		$this->lightScripts = 0;
		$this->roleTranslations = '';
		$this->language = 'nl';
	}//end setUp()

	/**
	 * The service, with the script seam counted instead of emitted.
	 *
	 * @param IAvatarManager|null $avatars The avatar manager, or null for none.
	 * @param IURLGenerator|null  $urls    The URL generator, or null for none.
	 *
	 * @return HeaderUserService
	 */
	private function service(?IAvatarManager $avatars = null, ?IURLGenerator $urls = null): HeaderUserService {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getUserValue')
			->with('pieter', 'thematiq', 'role_translations', '')
			->willReturnCallback(fn (): string => $this->roleTranslations);
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('findLanguage')->willReturnCallback(fn (): string => $this->language);

		$role = new HeaderUserRole(accountManager: $this->accountManager, config: $config, l10nFactory: $factory);

		$service = $this->getMockBuilder(className: HeaderUserService::class)
			->setConstructorArgs([$this->userSession, $role, $this->initialState, $this->logger, $avatars, $urls])
			->onlyMethods(['emitScript', 'emitLightLayoutScript'])
			->getMock();
		$service->method('emitScript')->willReturnCallback(
			function (): void {
				$this->scripts++;
			}
		);
		$service->method('emitLightLayoutScript')->willReturnCallback(
			function (): void {
				$this->lightScripts++;
			}
		);

		return $service;
	}//end service()

	/**
	 * Sign a person in with a display name and a profile role.
	 *
	 * @param string $name The display name.
	 * @param string $role The role property's value.
	 *
	 * @return void
	 */
	private function signIn(string $name, string $role): void {
		$user = $this->createMock(originalClassName: IUser::class);
		$user->method('getDisplayName')->willReturn($name);
		$user->method('getUID')->willReturn('pieter');
		$this->userSession->method('getUser')->willReturn($user);

		$property = $this->createMock(originalClassName: IAccountProperty::class);
		$property->method('getValue')->willReturn($role);
		$account = $this->createMock(originalClassName: IAccount::class);
		$account->method('getProperty')->with(IAccountManager::PROPERTY_ROLE)->willReturn($property);
		$this->accountManager->method('getAccount')->with($user)->willReturn($account);
	}//end signIn()

	/**
	 * Layout options that resolve the page's stylesheets to the given list.
	 *
	 * @param array<int, string> $sheets The stylesheets.
	 *
	 * @return LayoutOptionsService
	 */
	private function layout(array $sheets = ['workplace-layout', 'header-workplace']): LayoutOptionsService {
		$layout = $this->createMock(originalClassName: LayoutOptionsService::class);
		$layout->method('stylesheets')->willReturn($sheets);

		return $layout;
	}//end layout()

	/**
	 * The board's person: the name and the role, handed over once with the script.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testTheNameAndTheRoleAreHandedToTheScript(): void {
		$this->signIn(name: 'Pieter Jansen', role: ' Woo-coördinator ');
		$this->initialState->expects($this->once())->method('provideInitialState')
			->with('header-user', ['name' => 'Pieter Jansen', 'role' => 'Woo-coördinator', 'avatar' => '']);

		$this->service()->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout());

		$this->assertSame(expected: 1, actual: $this->scripts);
	}//end testTheNameAndTheRoleAreHandedToTheScript()

	/**
	 * A profile without a role hands over the name and an empty role, so the
	 * bar shows the name only.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testWithoutARoleTheNameStandsAlone(): void {
		$this->signIn(name: 'admin', role: '');

		$this->assertSame(expected: ['name' => 'admin', 'role' => '', 'avatar' => ''], actual: $this->service()->person());
	}//end testWithoutARoleTheNameStandsAlone()

	/**
	 * The role translations name the role in the page's language; a language
	 * they do not name, or a setting that is no map, keeps the profile's role.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testTheRoleTranslationsNameTheRoleInThePagesLanguage(): void {
		$this->signIn(name: 'Sanne Verhoeven', role: 'Registratiemedewerker');
		$this->roleTranslations = '{"en": " Registration officer "}';

		$this->language = 'en_GB';
		$this->assertSame(expected: 'Registration officer', actual: $this->service()->person()['role']);

		$this->language = 'nl';
		$this->assertSame(expected: 'Registratiemedewerker', actual: $this->service()->person()['role']);

		$this->language = 'en';
		$this->roleTranslations = '"Registration officer"';
		$this->assertSame(expected: 'Registratiemedewerker', actual: $this->service()->person()['role']);
	}//end testTheRoleTranslationsNameTheRoleInThePagesLanguage()

	/**
	 * With nobody signed in (the login page, a public share) nothing is
	 * handed over and no script loads.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testNobodySignedInLoadsNothing(): void {
		$this->userSession->method('getUser')->willReturn(null);
		$this->initialState->expects($this->never())->method('provideInitialState');

		$this->service()->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout());

		$this->assertSame(expected: 0, actual: $this->scripts);
	}//end testNobodySignedInLoadsNothing()

	/**
	 * A page without the workplace bar (another header style, or the default
	 * layout) gets no state and no script, even with somebody signed in.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testWithoutTheWorkplaceBarNothingLoads(): void {
		$this->signIn(name: 'Pieter Jansen', role: 'Woo-coördinator');
		$this->initialState->expects($this->never())->method('provideInitialState');

		$this->service()->inject(tokenSet: 'utrecht', layoutOptions: $this->layout(sheets: ['workplace-layout']));

		$this->assertSame(expected: 0, actual: $this->scripts);
	}//end testWithoutTheWorkplaceBarNothingLoads()

	/**
	 * A failure is logged and leaves the page with Nextcloud's own avatar:
	 * no state, no script, no exception.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testAFailureIsLoggedAndLeavesTheAvatar(): void {
		$user = $this->createMock(originalClassName: IUser::class);
		$user->method('getDisplayName')->willReturn('Pieter Jansen');
		$this->userSession->method('getUser')->willReturn($user);
		$this->accountManager->method('getAccount')->willThrowException(new RuntimeException('accounts table gone'));
		$this->initialState->expects($this->never())->method('provideInitialState');
		$this->logger->expects($this->once())->method('warning');

		$this->service()->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout());

		$this->assertSame(expected: 0, actual: $this->scripts);
	}//end testAFailureIsLoggedAndLeavesTheAvatar()
	/**
	 * The light layout's script is no longer the workplace header's: it goes with the light layout's
	 * sheet (CssInjectionService), so the header names only its own four scripts.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layouts-script-acts-on-every-page-req-tqss-005
	 *
	 * @return void
	 */
	public function testTheHeaderNoLongerLoadsTheLightLayoutScript(): void {
		$this->assertFalse(condition: defined(HeaderUserService::class . '::APPS_SCRIPT'));
		$this->assertSame(
			expected: ['header-user', 'header-brand', 'header-create', 'header-bell'],
			actual: [
				HeaderUserService::SCRIPT,
				HeaderUserService::BRAND_SCRIPT,
				HeaderUserService::CREATE_SCRIPT,
				HeaderUserService::BELL_SCRIPT,
			]
		);
	}//end testTheHeaderNoLongerLoadsTheLightLayoutScript()

	/**
	 * The light layout's script loads with the light layout whatever the header style, even with nobody
	 * signed in; the default layout loads it nowhere.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layouts-script-acts-on-every-page-req-tqss-005
	 *
	 * @return void
	 */
	public function testTheLightLayoutScriptLoadsWhateverTheHeader(): void {
		$this->userSession->method('getUser')->willReturn(null);

		$this->service()->inject(tokenSet: 'utrecht', layoutOptions: $this->layout(sheets: ['workplace-layout']));
		$this->assertSame(expected: 1, actual: $this->lightScripts);
		$this->assertSame(expected: 0, actual: $this->scripts);

		$this->lightScripts = 0;
		$this->service()->inject(tokenSet: 'zuiddrecht', layoutOptions: $this->layout());
		$this->assertSame(expected: 1, actual: $this->lightScripts);

		$this->lightScripts = 0;
		$this->service()->inject(tokenSet: 'utrecht', layoutOptions: $this->layout(sheets: ['brand-stripe']));
		$this->assertSame(expected: 0, actual: $this->lightScripts);
	}//end testTheLightLayoutScriptLoadsWhateverTheHeader()

	/**
	 * An avatar manager whose avatar for `pieter` is uploaded or generated, or fails.
	 *
	 * @param bool|null $custom True for an uploaded picture, false for a generated one, null to fail.
	 *
	 * @return IAvatarManager
	 */
	private function avatars(?bool $custom): IAvatarManager {
		$manager = $this->createMock(originalClassName: IAvatarManager::class);
		if ($custom === null) {
			$manager->method('getAvatar')->willThrowException(new RuntimeException('no avatar folder'));
			return $manager;
		}

		$avatar = $this->createMock(originalClassName: IAvatar::class);
		$avatar->method('isCustomAvatar')->willReturn($custom);
		$manager->method('getAvatar')->with('pieter')->willReturn($avatar);

		return $manager;
	}//end avatars()

	/**
	 * A URL generator that names the core avatar route.
	 *
	 * @return IURLGenerator
	 */
	private function urls(): IURLGenerator {
		$urls = $this->createMock(originalClassName: IURLGenerator::class);
		$urls->method('linkToRoute')
			->with('core.avatar.getAvatar')
			->willReturnCallback(
				fn (string $route, array $args): string => '/index.php/avatar/' . $args['userId'] . '/' . $args['size']
			);

		return $urls;
	}//end urls()

	/**
	 * An uploaded picture is handed to the label (thematiq#3545); a generated
	 * avatar, or one that cannot be read, keeps the initials.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 *
	 * @return void
	 */
	public function testAnUploadedPictureIsHandedToTheLabel(): void {
		$this->signIn(name: 'Pieter Jansen', role: '');

		$this->assertSame(
			expected: '/index.php/avatar/pieter/128',
			actual: $this->service(avatars: $this->avatars(custom: true), urls: $this->urls())->person()['avatar']
		);
		$this->assertSame(
			expected: '',
			actual: $this->service(avatars: $this->avatars(custom: false), urls: $this->urls())->person()['avatar']
		);
		$this->assertSame(
			expected: '',
			actual: $this->service(avatars: $this->avatars(custom: null), urls: $this->urls())->person()['avatar']
		);
	}//end testAnUploadedPictureIsHandedToTheLabel()
}//end class
