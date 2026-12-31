<?php

/**
 * Unit tests for EmailThemingService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Mail\NLDesignEMailTemplate;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\Exception\ConfigReadOnlyException;
use OCA\Thematiq\Service\Exception\FooterValidationException;
use OCA\Thematiq\Service\Exception\ForeignMailTemplateClassException;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\TokenSetPreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCP\App\IAppManager;
use OCP\HintException;
use OCP\IConfig;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Unit tests for EmailThemingService.
 */
class EmailThemingServiceTest extends TestCase {

	/**
	 * The config mock.
	 *
	 * @var IConfig
	 */
	private $config;

	/**
	 * The token set service mock.
	 *
	 * @var TokenSetService
	 */
	private $tokenSetService;

	/**
	 * The token set preview service mock.
	 *
	 * @var TokenSetPreviewService
	 */
	private $previewService;

	/**
	 * The URL generator mock.
	 *
	 * @var IURLGenerator
	 */
	private $urlGenerator;

	/**
	 * The service under test.
	 *
	 * @var EmailThemingService
	 */
	private EmailThemingService $service;

	/**
	 * Set up mocks before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->config = $this->createMock(type: IConfig::class);
		$this->tokenSetService = $this->createMock(type: TokenSetService::class);
		$this->previewService = $this->createMock(type: TokenSetPreviewService::class);
		$this->urlGenerator = $this->createMock(type: IURLGenerator::class);

		$this->service = new EmailThemingService(
			config: $this->config,
			tokenSetService: $this->tokenSetService,
			previewService: $this->previewService,
			urlGenerator: $this->urlGenerator
		);
	}//end setUp()

	/**
	 * The service with the given stored logo path on the active set, over a file locator that has the given files.
	 *
	 * @param mixed $logo The stored `theming.logo`.
	 * @param array<string, string> $files File name => bytes.
	 *
	 * @return EmailThemingService
	 */
	private function serviceWithLogo(mixed $logo, array $files): EmailThemingService {
		$this->config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, string $default = ''): string => (['token_set' => 'custom-a'][$key] ?? $default)
		);
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'custom-a', 'theming' => ['logo' => $logo]]]);
		$locator = $this->createMock(type: RuntimeFileLocator::class);
		$locator->method('read')->willReturnCallback(static fn (string $name): ?string => ($files[$name] ?? null));
		$locator->method('contentType')->willReturn('image/svg+xml');

		return new EmailThemingService(
			config: $this->config,
			tokenSetService: $this->tokenSetService,
			previewService: $this->previewService,
			urlGenerator: $this->urlGenerator,
			files: $locator
		);
	}//end serviceWithLogo()

	/**
	 * The active set's logo is read as bytes and a type.
	 *
	 * @return void
	 */
	public function testActiveLogoIsReadForEmbedding(): void {
		$service = $this->serviceWithLogo(logo: 'img/logos/custom-a.svg', files: ['img/logos/custom-a.svg' => '<svg/>']);

		$this->assertSame(expected: ['content' => '<svg/>', 'mimeType' => 'image/svg+xml'], actual: $service->getActiveEmailLogoImage());
	}//end testActiveLogoIsReadForEmbedding()

	/**
	 * Only an image under img/ is read, whatever the stored path says.
	 *
	 * @param mixed $logo The stored path.
	 *
	 * @return void
	 */
	#[DataProvider('refusedLogoPaths')]
	public function testAStoredPathOutsideTheImagesIsNotRead(mixed $logo): void {
		$files = [
			'config/img/a.svg' => 'secret',
			'config/config.php' => 'secret',
			'img/../config/config.svg' => 'secret',
			'img/a.php' => 'x',
			'/etc/passwd.svg' => 'secret',
		];
		$service = $this->serviceWithLogo(logo: $logo, files: $files);

		$this->assertNull(actual: $service->getActiveEmailLogoImage());
	}//end testAStoredPathOutsideTheImagesIsNotRead()

	/**
	 * Stored paths that must not be read.
	 *
	 * @return array<string, array{0: mixed}>
	 */
	public static function refusedLogoPaths(): array {
		return [
			'outside img' => ['config/config.php'],
			'img further down' => ['config/img/a.svg'],
			'traversal' => ['img/../config/config.svg'],
			'not an image' => ['img/a.php'],
			'absolute' => ['/etc/passwd.svg'],
			'not a string' => [['img/a.svg']],
			'missing file' => ['img/logos/none.svg'],
			'no logo' => [null],
		];
	}//end refusedLogoPaths()

	/**
	 * On the real file locator a stored path cannot climb out of img/, though the file is there to read:
	 * the locator refuses a climbing name itself, and the service never asks for one.
	 *
	 * @param string $logo The stored path.
	 *
	 * @return void
	 */
	#[DataProvider('climbingLogoPaths')]
	public function testAStoredPathCannotClimbOutOfTheImages(string $logo): void {
		$appPath = sys_get_temp_dir() . '/thematiq-mail-logo-' . bin2hex(random_bytes(4));
		mkdir($appPath . '/img/logos', 0777, true);
		mkdir($appPath . '/config');
		file_put_contents($appPath . '/config/config.svg', 'secret');
		file_put_contents($appPath . '/img/logos/own.svg', '<svg/>');
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($appPath);
		$locator = new RuntimeFileLocator(
			appManager: $appManager,
			store: new DirectoryRuntimeFileStore(root: $appPath . '/store'),
			urlGenerator: $this->urlGenerator,
			tempManager: $this->createMock(type: ITempManager::class)
		);
		$this->config->method('getAppValue')->willReturn('custom-a');
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'custom-a', 'theming' => ['logo' => $logo]]]);
		$service = new EmailThemingService(
			config: $this->config,
			tokenSetService: $this->tokenSetService,
			previewService: $this->previewService,
			urlGenerator: $this->urlGenerator,
			files: $locator
		);

		try {
			$this->assertNull(actual: $locator->read(name: 'img/../config/config.svg'));
			$image = $service->getActiveEmailLogoImage();
			if ($logo === 'img/logos/own.svg') {
				$this->assertSame(expected: '<svg/>', actual: $image['content']);
				return;
			}

			$this->assertNull(actual: $image);
		} finally {
			unlink($appPath . '/config/config.svg');
			unlink($appPath . '/img/logos/own.svg');
			rmdir($appPath . '/config');
			rmdir($appPath . '/img/logos');
			rmdir($appPath . '/img');
			@rmdir($appPath . '/store');
			rmdir($appPath);
		}
	}//end testAStoredPathCannotClimbOutOfTheImages()

	/**
	 * Stored paths that climb, and one own logo as the control.
	 *
	 * @return array<string, array{0: string}>
	 */
	public static function climbingLogoPaths(): array {
		return [
			'own logo' => ['img/logos/own.svg'],
			'up one' => ['img/../config/config.svg'],
			'deeper first' => ['img/logos/../../config/config.svg'],
			'dot segment in the name' => ['img/logos/..svg/../../../config/config.svg'],
			'encoded' => ['img/%2e%2e/config/config.svg'],
			'backslash' => ['img\\..\\config\\config.svg'],
			'trailing newline' => ["img/logos/own.svg\n"],
			'null byte' => ["img/logos/own.svg\0.png"],
		];
	}//end climbingLogoPaths()

	/**
	 * The stock theme embeds no set's logo, even when a set carries its id.
	 *
	 * @return void
	 */
	public function testTheStockThemeHasNoEmbeddedLogo(): void {
		$locator = $this->createMock(type: RuntimeFileLocator::class);
		$locator->expects($this->never())->method('read');
		$this->config->method('getAppValue')->willReturn('nextcloud');
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'nextcloud', 'theming' => ['logo' => 'img/a.svg']]]);
		$service = new EmailThemingService(
			config: $this->config,
			tokenSetService: $this->tokenSetService,
			previewService: $this->previewService,
			urlGenerator: $this->urlGenerator,
			files: $locator
		);

		$this->assertNull(actual: $service->getActiveEmailLogoImage());
	}//end testTheStockThemeHasNoEmbeddedLogo()

	/**
	 * Without a file locator nothing is read.
	 *
	 * @return void
	 */
	public function testNoLocatorMeansNoEmbeddedLogo(): void {
		$this->config->method('getAppValue')->willReturn('custom-a');
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'custom-a', 'theming' => ['logo' => 'img/logos/custom-a.svg']]]);

		$this->assertNull(actual: $this->service->getActiveEmailLogoImage());
	}//end testNoLocatorMeansNoEmbeddedLogo()

	/**
	 * Enabling with a writable config.php and nothing configured writes the
	 * system value.
	 *
	 * @return void
	 */
	public function testEnableWritesSystemValue(): void {
		$this->config->method('getSystemValue')->willReturn('');
		$this->config->method('getSystemValueBool')->willReturn(false);
		$this->config->expects($this->once())
			->method('setSystemValue')
			->with('mail_template_class', NLDesignEMailTemplate::class);

		$this->service->enable();
	}//end testEnableWritesSystemValue()

	/**
	 * Disabling deletes the system value.
	 *
	 * @return void
	 */
	public function testDisableDeletesSystemValue(): void {
		$this->config->method('getSystemValue')->willReturn(NLDesignEMailTemplate::class);
		$this->config->method('getSystemValueBool')->willReturn(false);
		$this->config->expects($this->once())->method('deleteSystemValue')->with('mail_template_class');

		$this->service->disable();
	}//end testDisableDeletesSystemValue()

	/**
	 * Enabling never clobbers a foreign mail_template_class — it throws instead.
	 *
	 * @return void
	 */
	public function testEnableThrowsOnForeignClass(): void {
		$this->config->method('getSystemValue')->willReturn('OCA\\Enterprise\\Mail\\CustomTemplate');
		$this->config->method('getSystemValueBool')->willReturn(false);
		$this->config->expects($this->never())->method('setSystemValue');

		$this->expectException(exception: ForeignMailTemplateClassException::class);
		$this->service->enable();
	}//end testEnableThrowsOnForeignClass()

	/**
	 * A read-only config.php (via the config_is_read_only flag) throws
	 * before attempting the write.
	 *
	 * @return void
	 */
	public function testEnableThrowsOnReadOnlyFlag(): void {
		$this->config->method('getSystemValue')->willReturn('');
		$this->config->method('getSystemValueBool')->willReturn(true);
		$this->config->expects($this->never())->method('setSystemValue');

		$this->expectException(exception: ConfigReadOnlyException::class);
		$this->service->enable();
	}//end testEnableThrowsOnReadOnlyFlag()

	/**
	 * A filesystem-level read-only config.php the flag missed still throws
	 * the typed exception, via the caught HintException from the write path.
	 *
	 * @return void
	 */
	public function testEnableThrowsOnReadOnlyHintExceptionFromWrite(): void {
		$this->config->method('getSystemValue')->willReturn('');
		$this->config->method('getSystemValueBool')->willReturn(false);
		$this->config->method('setSystemValue')->willThrowException(new HintException('read-only', 'hint'));

		$this->expectException(exception: ConfigReadOnlyException::class);
		$this->service->enable();
	}//end testEnableThrowsOnReadOnlyHintExceptionFromWrite()

	/**
	 * Both read-only paths hand the controller the exact occ command strings
	 * an administrator types by hand: the flag and the filesystem refusal.
	 *
	 * @spec openspec/specs/email-theming/spec.md
	 *
	 * @return void
	 */
	public function testTheReadOnlyRefusalCarriesTheExactOccCommands(): void {
		$this->config->method('getSystemValue')->willReturn('');
		$this->config->method('getSystemValueBool')->willReturn(true);

		try {
			$this->service->enable();
			$this->fail(message: 'A read-only config.php was written.');
		} catch (ConfigReadOnlyException $exception) {
			$this->assertSame(
				expected: 'occ config:system:set mail_template_class --value "OCA\\Thematiq\\Mail\\NLDesignEMailTemplate"',
				actual: $exception->getOccEnableCommand()
			);
			$this->assertSame(expected: 'occ config:system:delete mail_template_class', actual: $exception->getOccDisableCommand());
		}
	}//end testTheReadOnlyRefusalCarriesTheExactOccCommands()

	/**
	 * Disabling a foreign class is a no-op — thematiq never touches it.
	 *
	 * @return void
	 */
	public function testDisableLeavesForeignClassUntouched(): void {
		$this->config->method('getSystemValue')->willReturn('OCA\\Enterprise\\Mail\\CustomTemplate');
		$this->config->method('getSystemValueBool')->willReturn(false);
		$this->config->expects($this->never())->method('deleteSystemValue');

		$this->service->disable();
	}//end testDisableLeavesForeignClassUntouched()

	/**
	 * A javascript: scheme URL is rejected before anything is persisted.
	 *
	 * @return void
	 */
	public function testFooterUrlValidationRejectsJavascriptScheme(): void {
		$this->config->expects($this->never())->method('setAppValue');

		$this->expectException(exception: FooterValidationException::class);
		$this->service->setFooterConfig('Org', 'javascript:alert(1)', '');
	}//end testFooterUrlValidationRejectsJavascriptScheme()

	/**
	 * Non-URL junk is rejected.
	 *
	 * @return void
	 */
	public function testFooterUrlValidationRejectsJunk(): void {
		$this->expectException(exception: FooterValidationException::class);
		$this->service->setFooterConfig('Org', 'not a url', '');
	}//end testFooterUrlValidationRejectsJunk()

	/**
	 * Valid http(s) URLs are accepted and persisted.
	 *
	 * @return void
	 */
	public function testFooterUrlValidationAcceptsHttpsAndPersists(): void {
		$this->config->expects($this->exactly(count: 3))->method('setAppValue');
		$this->config->method('getAppValue')->willReturnCallback(
			fn ($app, $key, $default) => match ($key) {
				'email_footer_org_name' => 'Org',
				'email_footer_accessibility_url' => 'https://example.org/a11y',
				'email_footer_privacy_url' => 'https://example.org/privacy',
				default => $default,
			}
		);

		$result = $this->service->setFooterConfig('Org', 'https://example.org/a11y', 'https://example.org/privacy');

		$this->assertSame(expected: 'Org', actual: $result['orgName']);
		$this->assertSame(expected: 'https://example.org/a11y', actual: $result['accessibilityUrl']);
		$this->assertSame(expected: 'https://example.org/privacy', actual: $result['privacyUrl']);
	}//end testFooterUrlValidationAcceptsHttpsAndPersists()

	/**
	 * Empty URL values are always valid (omitted, never validated as a scheme).
	 *
	 * @return void
	 */
	public function testFooterUrlValidationAllowsEmptyValues(): void {
		$this->config->method('getAppValue')->willReturn('');
		$result = $this->service->setFooterConfig('', '', '');
		$this->assertSame(expected: '', actual: $result['accessibilityUrl']);
	}//end testFooterUrlValidationAllowsEmptyValues()

	/**
	 * The active token set's manifest theming metadata is used verbatim
	 * when present, and the logo resolves to an absolute URL.
	 *
	 * @return void
	 */
	public function testGetActiveEmailThemeReturnsManifestTheming(): void {
		$this->config->method('getAppValue')->willReturnCallback(
			fn ($app, $key, $default) => match ($key === 'token_set') {
				true => 'amsterdam', default => $default
			}
		);
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn(
			[
				[
					'id' => 'amsterdam',
					'theming' => ['primary_color' => '#004699', 'logo' => 'img/logos/amsterdam.svg'],
				],
			]
		);
		$this->urlGenerator->method('imagePath')->with('thematiq', 'logos/amsterdam.svg')
			->willReturn('/apps/thematiq/img/logos/amsterdam.svg');
		$this->urlGenerator->method('getAbsoluteURL')->willReturnCallback(
			fn (string $url) => 'https://cloud.example.com' . $url
		);

		$theme = $this->service->getActiveEmailTheme();

		$this->assertNotNull(actual: $theme);
		$this->assertSame(expected: '#004699', actual: $theme['primaryColor']);
		$this->assertSame(expected: '#ffffff', actual: $theme['primaryTextColor']);
		$this->assertSame(expected: 'https://cloud.example.com/apps/thematiq/img/logos/amsterdam.svg', actual: $theme['logoUrl']);
	}//end testGetActiveEmailThemeReturnsManifestTheming()

	/**
	 * A token set without a `theming` block falls back to
	 * TokenSetPreviewService::getResolvedColors().
	 *
	 * @spec openspec/specs/email-theming/spec.md#scenario-token-set-without-explicit-theming-metadata-falls-back-to-resolved-tokens
	 *
	 * @return void
	 */
	public function testGetActiveEmailThemeFallsBackToResolvedColorsWithoutTheming(): void {
		$this->config->method('getAppValue')->willReturnCallback(
			fn ($app, $key, $default) => match ($key === 'token_set') {
				true => 'utrecht-custom', default => $default
			}
		);
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'utrecht-custom']]);
		$this->previewService->method('getResolvedColors')->willReturn(
			[
				'--color-primary' => '#24578F',
				'--color-primary-text' => '#ffffff',
			]
		);

		$theme = $this->service->getActiveEmailTheme();

		$this->assertNotNull(actual: $theme);
		$this->assertSame(expected: '#24578F', actual: $theme['primaryColor']);
		$this->assertSame(expected: '#ffffff', actual: $theme['primaryTextColor']);
		$this->assertNull(actual: $theme['logoUrl']);
	}//end testGetActiveEmailThemeFallsBackToResolvedColorsWithoutTheming()

	/**
	 * The stock `nextcloud` token set (unthemed) resolves to null.
	 *
	 * @return void
	 */
	public function testGetActiveEmailThemeReturnsNullForNextcloud(): void {
		$this->config->method('getAppValue')->willReturnCallback(
			fn ($app, $key, $default) => match ($key === 'token_set') {
				true => 'nextcloud', default => $default
			}
		);

		$this->assertNull(actual: $this->service->getActiveEmailTheme());
	}//end testGetActiveEmailThemeReturnsNullForNextcloud()
	/**
	 * The service over an active set `custom-a` with this theming block, and optionally a runtime file locator.
	 *
	 * @param array<string, mixed> $theming The set's `theming` block.
	 * @param RuntimeFileLocator|null $files The locator, or null for none.
	 *
	 * @return EmailThemingService
	 */
	private function serviceWithTheming(array $theming, ?RuntimeFileLocator $files = null): EmailThemingService {
		$this->config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, string $default = ''): string => (['token_set' => 'custom-a'][$key] ?? $default)
		);
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'other'], ['id' => 'custom-a', 'theming' => $theming]]);
		$this->urlGenerator->method('getAbsoluteURL')->willReturnCallback(static fn (string $url): string => 'https://cloud.example' . $url);

		return new EmailThemingService(
			config: $this->config,
			tokenSetService: $this->tokenSetService,
			previewService: $this->previewService,
			urlGenerator: $this->urlGenerator,
			files: $files
		);
	}//end serviceWithTheming()

	/**
	 * An uploaded logo links to its runtime route, a shipped one to the app's images; an unresolvable one to nothing.
	 *
	 * @return void
	 */
	public function testTheLogoAddressPerKind(): void {
		$files = $this->createMock(type: RuntimeFileLocator::class);
		$files->method('isShipped')->willReturnCallback(static fn (string $name): bool => str_starts_with($name, 'img/'));
		$files->method('url')->willReturnCallback(static fn (string $name): ?string => ($name === 'custom/logo.svg' ? '/apps/thematiq/runtime/logo.svg' : null));
		$cases = [
			'custom/logo.svg' => 'https://cloud.example/apps/thematiq/runtime/logo.svg',
			'custom/gone.svg' => null,
			'img/logos/a.svg' => 'https://cloud.example/custom_apps/thematiq/img/logos/a.svg',
			'' => null,
		];
		foreach ($cases as $logo => $expected) {
			$this->setUp();
			$this->urlGenerator->method('imagePath')->willReturnCallback(static fn (string $app, string $file): string => '/custom_apps/' . $app . '/img/' . $file);
			$this->previewService->method('getResolvedColors')->willReturn(['--color-primary' => '#123456']);
			$theme = $this->serviceWithTheming(theming: ['logo' => $logo], files: $files)->getActiveEmailTheme();
			$this->assertSame(expected: ['primaryColor' => '#123456', 'primaryTextColor' => '#ffffff', 'logoUrl' => $expected], actual: $theme, message: (string)$logo);
		}

		$this->setUp();
		$this->urlGenerator->method('imagePath')->willReturnCallback(
			static fn (string $app, string $file): string => ($file === 'logos/a.svg' ? '/custom_apps/' . $app . '/img/' . $file : throw new \RuntimeException('no such image'))
		);
		$this->previewService->method('getResolvedColors')->willReturn(['--color-primary' => '#123456']);
		$this->assertSame(
			expected: 'https://cloud.example/custom_apps/thematiq/img/logos/a.svg',
			actual: $this->serviceWithTheming(theming: ['logo' => 'logos/a.svg'])->getActiveEmailTheme()['logoUrl'],
			message: 'without a locator every logo is shipped, and a path without img/ is passed as it is'
		);
		$this->setUp();
		$this->urlGenerator->method('imagePath')->willThrowException(new \RuntimeException('no such image'));
		$this->previewService->method('getResolvedColors')->willReturn(['--color-primary' => '#123456']);
		$this->assertNull(actual: $this->serviceWithTheming(theming: ['logo' => 'img/broken.svg'])->getActiveEmailTheme()['logoUrl']);
	}//end testTheLogoAddressPerKind()

	/**
	 * The manifest colours win; the resolved colours fill only what is missing, and only when something is.
	 *
	 * @spec openspec/specs/email-theming/spec.md#scenario-token-set-without-explicit-theming-metadata-falls-back-to-resolved-tokens
	 *
	 * @return void
	 */
	public function testTheColoursAndTheirFallback(): void {
		$this->previewService->expects($this->never())->method('getResolvedColors');
		$this->assertSame(
			expected: ['primaryColor' => '#111111', 'primaryTextColor' => '#222222', 'logoUrl' => null],
			actual: $this->serviceWithTheming(theming: ['primary_color' => '#111111', 'primary_text_color' => '#222222'])->getActiveEmailTheme()
		);

		$cases = [
			[['primary_text_color' => '#222222'], ['--color-primary' => '#333333', '--color-primary-text' => '#444444'], ['primaryColor' => '#333333', 'primaryTextColor' => '#222222', 'logoUrl' => null]],
			[['primary_color' => '#111111'], ['--color-primary' => '#333333', '--color-primary-text' => '#444444'], ['primaryColor' => '#111111', 'primaryTextColor' => '#444444', 'logoUrl' => null]],
			[[], ['--color-primary-text' => '#444444'], null],
			[[], [], null],
		];
		foreach ($cases as [$theming, $resolved, $expected]) {
			$this->setUp();
			$this->previewService->expects($this->once())->method('getResolvedColors')->with('custom-a')->willReturn($resolved);
			$this->assertSame(expected: $expected, actual: $this->serviceWithTheming(theming: $theming)->getActiveEmailTheme(), message: (string)json_encode($theming));
		}

		$this->setUp();
		$this->config->method('getAppValue')->willReturn('unknown-set');
		$this->tokenSetService->method('getAvailableTokenSets')->willReturn([['id' => 'custom-a']]);
		$this->assertNull(actual: $this->service->getActiveEmailTheme());
		$this->assertNull(actual: $this->service->getActiveEmailLogoImage());
	}//end testTheColoursAndTheirFallback()

	/**
	 * The toggle state per configured template class.
	 *
	 * @return void
	 */
	public function testTheToggleState(): void {
		$cases = [
			['', false, ['state' => 'disabled', 'configReadOnly' => false, 'foreignClass' => null]],
			[NLDesignEMailTemplate::class, true, ['state' => 'enabled', 'configReadOnly' => true, 'foreignClass' => null]],
			['OCA\\Other\\Template', false, ['state' => 'foreign', 'configReadOnly' => false, 'foreignClass' => 'OCA\\Other\\Template']],
		];
		foreach ($cases as [$class, $readOnly, $expected]) {
			$this->setUp();
			$this->config->method('getSystemValue')->willReturn($class);
			$this->config->method('getSystemValueBool')->willReturn($readOnly);
			$this->assertSame(expected: $expected, actual: $this->service->getState());
		}
	}//end testTheToggleState()
	/**
	 * An organisation name over the length cap is rejected, naming the field.
	 *
	 * @return void
	 */
	public function testFooterOrgNameTooLongIsRejected(): void {
		try {
			$this->service->validateFooterConfig(str_repeat('a', 2049), '', '');
			$this->fail('Expected FooterValidationException');
		} catch (FooterValidationException $e) {
			$this->assertSame(expected: 'orgName', actual: $e->getField());
			$this->assertSame(expected: 'Organization name exceeds the maximum length.', actual: $e->getMessage());
		}

		// Exactly at the cap is accepted.
		$this->service->validateFooterConfig(str_repeat('a', 2048), '', '');
	}//end testFooterOrgNameTooLongIsRejected()

	/**
	 * A URL over the length cap is rejected, naming its field.
	 *
	 * @return void
	 */
	public function testFooterUrlTooLongIsRejected(): void {
		try {
			$this->service->validateFooterConfig('Org', '', 'https://example.org/' . str_repeat('a', 2048));
			$this->fail('Expected FooterValidationException');
		} catch (FooterValidationException $e) {
			$this->assertSame(expected: 'privacyUrl', actual: $e->getField());
			$this->assertSame(expected: 'URL exceeds the maximum length.', actual: $e->getMessage());
		}
	}//end testFooterUrlTooLongIsRejected()

	/**
	 * isEnabled() is true only when the configured class is this app's template.
	 *
	 * @return void
	 */
	public function testIsEnabled(): void {
		$this->config->method('getSystemValue')->with('mail_template_class', '')
			->willReturnOnConsecutiveCalls(NLDesignEMailTemplate::class, 'OCA\\Other\\Template', '');

		$this->assertTrue(condition: $this->service->isEnabled());
		$this->assertFalse(condition: $this->service->isEnabled());
		$this->assertFalse(condition: $this->service->isEnabled());
	}//end testIsEnabled()

	/**
	 * Disabling with the read-only flag set throws before touching config.php.
	 *
	 * @return void
	 */
	public function testDisableThrowsOnReadOnlyFlag(): void {
		$this->config->method('getSystemValue')->willReturn(NLDesignEMailTemplate::class);
		$this->config->method('getSystemValueBool')->willReturn(true);
		$this->config->expects($this->never())->method('deleteSystemValue');

		$this->expectException(exception: ConfigReadOnlyException::class);
		$this->service->disable();
	}//end testDisableThrowsOnReadOnlyFlag()

	/**
	 * A HintException from the delete becomes the typed read-only exception, keeping the cause.
	 *
	 * @return void
	 */
	public function testDisableThrowsOnReadOnlyHintExceptionFromDelete(): void {
		$hint = new HintException('read-only', 'hint');
		$this->config->method('getSystemValue')->willReturn(NLDesignEMailTemplate::class);
		$this->config->method('getSystemValueBool')->willReturn(false);
		$this->config->expects($this->once())->method('deleteSystemValue')->willThrowException($hint);

		try {
			$this->service->disable();
			$this->fail('Expected ConfigReadOnlyException');
		} catch (ConfigReadOnlyException $e) {
			$this->assertSame(expected: $hint, actual: $e->getPrevious());
		}
	}//end testDisableThrowsOnReadOnlyHintExceptionFromDelete()
}//end class
