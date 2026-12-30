<?php

/**
 * The script seams of the header, apps menu and login copy hand their files to `\OCP\Util` unchanged.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Listener\SetupWizardListener;
use OCA\Thematiq\Listener\WorkspaceIconListener;
use OCA\Thematiq\Service\AppMenuService;
use OCA\Thematiq\Service\EnvironmentMarkerService;
use OCA\Thematiq\Service\HeaderUserService;
use OCA\Thematiq\Service\LoginCopyService;
use OCP\L10N\IFactory;
use OCP\Util;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\PreserveGlobalState;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;
use PHPUnit\Framework\TestCase;
use ReflectionClass;
use ReflectionProperty;

/**
 * `\OCP\Util::addScript()` asks the server's language factory for the app's translations and records
 * an `\OC\AppScriptDependency`, so each test runs in its own process with a stand-in `\OC::$server`
 * that answers only that, and an empty dependency record. Defining
 * `\OC` in the shared process would switch off the server doubles for every later test.
 */
#[CoversClass(HeaderUserService::class)]
#[CoversClass(AppMenuService::class)]
#[CoversClass(LoginCopyService::class)]
#[CoversClass(SetupWizardListener::class)]
#[CoversClass(EnvironmentMarkerService::class)]
#[CoversClass(WorkspaceIconListener::class)]
#[RunTestsInSeparateProcesses]
#[PreserveGlobalState(false)]
class ScriptSeamsEmitTest extends TestCase {

	/**
	 * Stand in for the server (language `nl`) and the style recorder, and empty Util's script lists.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		if (class_exists('OC', false) === true) {
			$this->markTestSkipped('A server is booted; its own Util is not ours to inspect.');
		}

		if (class_exists('OC_Util', false) === false) {
			require_once __DIR__ . '/../../doubles/OC_Util.php';
		}

		$factory = $this->createMock(type: IFactory::class);
		$factory->method('findLanguage')->willReturn('nl');
		// phpcs:ignore Squiz.PHP.Eval.Discouraged -- a global class has to be declared at run time, in this process only.
		eval('class OC { public static $server; }');
		// phpcs:ignore Squiz.PHP.Eval.Discouraged -- the server's dependency record, which Util only constructs.
		eval('namespace OC; class AppScriptDependency { public function __construct(string $app, array $deps) {} public function addDep(string $dep): void {} }');
		\OC::$server = new class($factory) {
			/**
			 * Constructor.
			 *
			 * @param IFactory $factory The language factory.
			 */
			public function __construct(private readonly IFactory $factory) {
			}

			/**
			 * The one service Util asks for.
			 *
			 * @param string $name The service.
			 *
			 * @return IFactory
			 */
			public function get(string $name): IFactory {
				return $this->factory;
			}
		};

		\OC_Util::$styles = [];
		\OC_Util::$headers = [];
		(new ReflectionProperty(Util::class, 'scripts'))->setValue(null, []);
	}//end setUp()

	/**
	 * The scripts Util recorded, by app.
	 *
	 * @return array<string, array<int, string>>
	 */
	private function scripts(): array {
		return (new ReflectionProperty(Util::class, 'scripts'))->getValue();
	}//end scripts()

	/**
	 * Call a protected seam on a service built without its collaborators.
	 *
	 * @param class-string $class The service.
	 * @param string $method The seam.
	 *
	 * @return void
	 */
	private function call(string $class, string $method): void {
		$reflection = new ReflectionClass($class);
		$reflection->getMethod($method)->invoke($reflection->newInstanceWithoutConstructor());
	}//end call()

	/**
	 * The workplace header loads its five scripts, each after the app's translations.
	 *
	 * @return void
	 */
	public function testTheHeaderLoadsItsFiveScripts(): void {
		$this->call(class: HeaderUserService::class, method: 'emitScript');

		$this->assertSame(
			expected: ['thematiq' => [
				'thematiq/l10n/nl', 'thematiq/js/header-user',
				'thematiq/l10n/nl', 'thematiq/js/header-brand',
				'thematiq/l10n/nl', 'thematiq/js/header-create',
				'thematiq/l10n/nl', 'thematiq/js/header-bell',
				'thematiq/l10n/nl', 'thematiq/js/navigation-collapse',
			]],
			actual: $this->scripts()
		);
	}//end testTheHeaderLoadsItsFiveScripts()

	/**
	 * The light layout loads js/workplace-apps.js.
	 *
	 * @return void
	 */
	public function testTheLightLayoutLoadsItsScript(): void {
		$this->call(class: HeaderUserService::class, method: 'emitLightLayoutScript');

		$this->assertSame(expected: ['thematiq' => ['thematiq/l10n/nl', 'thematiq/js/workplace-apps']], actual: $this->scripts());
	}//end testTheLightLayoutLoadsItsScript()

	/**
	 * The apps menu loads the settings dialog, then the menu, then the dialog's stylesheet.
	 *
	 * @return void
	 */
	public function testTheAppsMenuLoadsItsDialogScriptAndStyle(): void {
		$this->call(class: AppMenuService::class, method: 'emitScript');

		$scripts = $this->scripts()['thematiq'];
		$this->assertSame(expected: 'thematiq/js/' . AppMenuService::SCRIPT, actual: end($scripts));
		$this->assertCount(expectedCount: 4, haystack: $scripts);
		$this->assertSame(expected: [['thematiq', 'menu-settings-dialog', false]], actual: \OC_Util::$styles);
	}//end testTheAppsMenuLoadsItsDialogScriptAndStyle()

	/**
	 * The login copy loads js/login-copy.js, and the grid its bundle.
	 *
	 * @return void
	 */
	public function testTheLoginLoadsItsScriptAndGrid(): void {
		$this->call(class: LoginCopyService::class, method: 'emitScript');
		$this->call(class: LoginCopyService::class, method: 'emitGridScript');

		$this->assertSame(
			expected: ['thematiq' => ['thematiq/l10n/nl', 'thematiq/js/login-copy', 'thematiq/l10n/nl', 'thematiq/js/vendor/loginGrid']],
			actual: $this->scripts()
		);
	}//end testTheLoginLoadsItsScriptAndGrid()

	/**
	 * The hex wave loads its bundle.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/login-hex-wave/spec.md
	 */
	public function testTheLoginLoadsItsHexWave(): void {
		$this->call(class: LoginCopyService::class, method: 'emitHexWaveScript');

		$this->assertSame(
			expected: ['thematiq' => ['thematiq/l10n/nl', 'thematiq/js/vendor/loginHexWave']],
			actual: $this->scripts()
		);
	}//end testTheLoginLoadsItsHexWave()

	/**
	 * The setup wizard loader is one script, after the app's translations.
	 *
	 * @return void
	 */
	public function testTheSetupWizardAddsItsLoader(): void {
		$this->call(class: SetupWizardListener::class, method: 'addLoader');

		$this->assertSame(expected: ['thematiq' => ['thematiq/l10n/nl', 'thematiq/js/setup-wizard-loader']], actual: $this->scripts());
	}//end testTheSetupWizardAddsItsLoader()

	/**
	 * The environment marker loads its script and its stylesheet.
	 *
	 * @return void
	 */
	public function testTheEnvironmentMarkerLoadsItsScriptAndStyle(): void {
		$this->call(class: EnvironmentMarkerService::class, method: 'emitAssets');

		$this->assertSame(expected: ['thematiq' => ['thematiq/l10n/nl', 'thematiq/js/environment-marker']], actual: $this->scripts());
		$this->assertSame(expected: [['thematiq', 'environment-marker', false]], actual: \OC_Util::$styles);
	}//end testTheEnvironmentMarkerLoadsItsScriptAndStyle()

	/**
	 * The workspace icon seam hands its element to the page head unchanged.
	 *
	 * @return void
	 */
	public function testTheWorkspaceIconSeamAddsAHeader(): void {
		$reflection = new ReflectionClass(WorkspaceIconListener::class);
		$reflection->getMethod('emit')->invoke(
			$reflection->newInstanceWithoutConstructor(),
			'link',
			['rel' => 'apple-touch-icon', 'href' => '/touch.png'],
			''
		);

		$this->assertSame(
			expected: [['tag' => 'link', 'attributes' => ['rel' => 'apple-touch-icon', 'href' => '/touch.png'], 'text' => '']],
			actual: \OC_Util::$headers
		);
		$this->assertSame(expected: [], actual: $this->scripts());
	}//end testTheWorkspaceIconSeamAddsAHeader()
}//end class
