<?php

/**
 * Unit tests for Application::register().
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/prometheus-metrics/spec.md
 * @spec openspec/specs/vendor-isolation/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use ErrorException;
use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Capabilities;
use OCA\Thematiq\Listener\ThemeInjectionListener;
use OCA\Thematiq\Listener\WorkspaceIconListener;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use PHPUnit\Framework\TestCase;

/**
 * register(): no vendor/ code at runtime, and no warning without lib/ fixtures (thematiq#266).
 */
class ApplicationTest extends TestCase {

	/**
	 * An Application whose library directory is the given path.
	 *
	 * The constructor is skipped: App::__construct() asks the running server
	 * for its config, and register() needs nothing it sets up.
	 *
	 * @param string $libDir The `lib/` register() should serve.
	 *
	 * @return Application The application under test.
	 */
	private function application(string $libDir): Application {
		return new class($libDir) extends Application {
			/**
			 * Store the path instead of booting an app container.
			 *
			 * @param string $libDir The library directory.
			 */
			public function __construct(
				private string $libDir,
			) {
			}

			/**
			 * @return string The stand-in path.
			 */
			protected function libDirectory(): string {
				return $this->libDir;
			}
		};
	}//end application()

	/**
	 * A registration context that records the event listeners.
	 *
	 * @param array<int, array{0: string, 1: string}> $listeners Filled by reference.
	 *
	 * @return IRegistrationContext The mock.
	 */
	private function context(array &$listeners): IRegistrationContext {
		$context = $this->createMock(originalClassName: IRegistrationContext::class);
		$context->expects($this->once())->method('registerCapability')->with(Capabilities::class);
		$context->method('registerEventListener')->willReturnCallback(
			static function (string $event, string $listener) use (&$listeners): void {
				$listeners[] = [$event, $listener];
			}
		);
		return $context;
	}//end context()

	/**
	 * A missing library directory raises no warning and registration still happens.
	 *
	 * Every PHP warning is turned into an exception for the call, which is how
	 * the two include_once warnings per request in the issue fail this test.
	 *
	 * @return void
	 */
	public function testRegisterWithoutVendorRaisesNoWarning(): void {
		$listeners = [];
		$context = $this->context(listeners: $listeners);

		set_error_handler(
			static function (int $severity, string $message, string $file, int $line): bool {
				throw new ErrorException($message, 0, $severity, $file, $line);
			}
		);
		try {
			$this->application(libDir: sys_get_temp_dir() . '/thematiq-no-lib-' . uniqid() . '/lib')
				->register($context);
		} finally {
			restore_error_handler();
		}

		$this->assertContains(needle: [BeforeTemplateRenderedEvent::class, ThemeInjectionListener::class], haystack: $listeners);
		$this->assertContains(needle: [BeforeLoginTemplateRenderedEvent::class, ThemeInjectionListener::class], haystack: $listeners);
		// The workspace's mobile logo and touch icon, on every page and the login page.
		$this->assertContains(needle: [BeforeTemplateRenderedEvent::class, WorkspaceIconListener::class], haystack: $listeners);
		$this->assertContains(needle: [BeforeLoginTemplateRenderedEvent::class, WorkspaceIconListener::class], haystack: $listeners);
	}//end testRegisterWithoutVendorRaisesNoWarning()

	/**
	 * register() never loads the app's vendor/ (Mail fatalled on Amp\delay()).
	 *
	 * The fixture app root carries a vendor/autoload.php that declares a global
	 * namespaced function and a class, the shape of amphp/amp's `files`
	 * autoload. After register() neither may exist, while a class from the
	 * fixture's own lib/ resolves through the app's loader.
	 *
	 * @return void
	 */
	public function testRegisterNeverLoadsVendorCode(): void {
		$suffix = bin2hex(random_bytes(6));
		$root = sys_get_temp_dir() . '/thematiq-vendor-probe-' . $suffix;
		mkdir($root . '/vendor', 0777, true);
		mkdir($root . '/lib/Probe', 0777, true);
		$function = 'VendorProbe' . $suffix . '\\delay';
		$vendorClass = 'VendorProbe' . $suffix . '\\Clash';
		file_put_contents(
			$root . '/vendor/autoload.php',
			"<?php\nnamespace VendorProbe$suffix;\nfunction delay(): void {}\nclass Clash {}\n"
		);
		$ownClass = 'OCA\\Thematiq\\Probe\\Own' . $suffix;
		file_put_contents(
			$root . '/lib/Probe/Own' . $suffix . '.php',
			"<?php\nnamespace OCA\\Thematiq\\Probe;\nfinal class Own$suffix {}\n"
		);

		$listeners = [];
		$this->application(libDir: $root . '/lib')->register($this->context(listeners: $listeners));

		$this->assertFalse(condition: function_exists($function), message: 'register() loaded a function from vendor/');
		$this->assertFalse(condition: class_exists($vendorClass, false), message: 'register() loaded a class from vendor/');
		$this->assertTrue(condition: class_exists($ownClass), message: 'an OCA\\Thematiq\\ class from lib/ must resolve');
	}//end testRegisterNeverLoadsVendorCode()

	/**
	 * The real path is this app's own lib/.
	 *
	 * @return void
	 */
	public function testTheLibraryDirectoryIsTheAppsOwn(): void {
		$application = new class extends Application {
			/**
			 * Skip the app container, as above.
			 */
			public function __construct() {
			}

			/**
			 * @return string The parent's path, made public for the assertion.
			 */
			public function path(): string {
				return $this->libDirectory();
			}
		};

		$this->assertSame(expected: dirname(__DIR__, 3) . '/lib', actual: $application->path());
	}//end testTheLibraryDirectoryIsTheAppsOwn()

	/**
	 * boot() does nothing: everything is wired lazily in register(), so the boot context is never touched.
	 *
	 * @return void
	 */
	public function testBootLeavesTheBootContextAlone(): void {
		$context = $this->createMock(originalClassName: IBootContext::class);
		$context->expects($this->never())->method($this->anything());

		$this->application(libDir: sys_get_temp_dir() . '/thematiq-no-lib-' . uniqid() . '/lib')->boot($context);
	}//end testBootLeavesTheBootContextAlone()
}//end class
