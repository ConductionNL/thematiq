<?php

/**
 * Unit tests for ThemeInjectionListener.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Listener;

use OCA\Thematiq\Listener\ThemeInjectionListener;
use OCA\Thematiq\Service\AppThemingService;
use OCA\Thematiq\Service\CssInjectionService;
use OCA\Thematiq\Service\EnvironmentMarkerService;
use OCA\Thematiq\Service\FilesDetailsSlotService;
use OCA\Thematiq\Service\LoginCopyService;
use OCA\Thematiq\Service\NotFoundCopyService;
use OCA\Thematiq\Service\PageCopyServices;
use OCA\Thematiq\Service\ThemeInjectionStyles;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\EventDispatcher\Event;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Unit tests for ThemeInjectionListener.
 */
class ThemeInjectionListenerTest extends TestCase {

	/**
	 * The CSS injection service mock.
	 *
	 * @var CssInjectionService&MockObject
	 */
	private $cssInjectionService;

	/**
	 * The per-app theming guard mock.
	 *
	 * @var AppThemingService&MockObject
	 */
	private $appThemingService;

	/**
	 * The request mock.
	 *
	 * @var IRequest&MockObject
	 */
	private $request;

	/**
	 * The logger mock.
	 *
	 * @var LoggerInterface&MockObject
	 */
	private $logger;

	/**
	 * The environment marker mock.
	 *
	 * @var EnvironmentMarkerService&MockObject
	 */
	private $environmentMarker;

	/**
	 * The listener under test.
	 *
	 * @var ThemeInjectionListener
	 */
	private ThemeInjectionListener $listener;

	/**
	 * Set up mocks before each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->cssInjectionService = $this->createMock(type: CssInjectionService::class);
		$this->appThemingService = $this->createMock(type: AppThemingService::class);
		$this->request = $this->createMock(type: IRequest::class);
		$this->logger = $this->createMock(type: LoggerInterface::class);
		$this->environmentMarker = $this->createMock(type: EnvironmentMarkerService::class);
		$this->listener = new ThemeInjectionListener(
			styles: new ThemeInjectionStyles(
				cssInjectionService: $this->cssInjectionService,
				appThemingService: $this->appThemingService,
				environmentMarker: $this->environmentMarker
			),
			request: $this->request,
			logger: $this->logger
		);

		// No blanket `isThemingDisabledFor()` default here: PHPUnit's
		// InvocationMocker resolves overlapping unconstrained stubs in
		// REGISTRATION order (the first-registered unconstrained stub wins
		// for every call), so a setUp()-level default would silently shadow
		// a test's own `->with($appId)->willReturn(true)`. Each test
		// configures it explicitly instead (an unconfigured bool-returning
		// mock method defaults to `false`, which is what the "not excluded"
		// tests below rely on).
	}//end setUp()

	/**
	 * renderAs `user`/`guest`/`public`/`error` each reach `inject()` with the
	 * matching context.
	 *
	 * @param string $renderAs The response's renderAs value.
	 * @param string $expectedContext The context `inject()` must receive.
	 *
	 * @return void
	 */
	#[DataProvider('renderAsProvider')]
	public function testRenderAsMapsToMatchingContext(string $renderAs, string $expectedContext): void {
		$response = new TemplateResponse('files', 'index', [], $renderAs);

		$this->cssInjectionService->expects($this->once())->method('inject')->with($expectedContext);

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testRenderAsMapsToMatchingContext()

	/**
	 * renderAs => context cases.
	 *
	 * @return array<string, array{0: string, 1: string}>
	 */
	public static function renderAsProvider(): array {
		return [
			'user' => [TemplateResponse::RENDER_AS_USER, 'user'],
			'guest' => [TemplateResponse::RENDER_AS_GUEST, 'guest'],
			'public' => [TemplateResponse::RENDER_AS_PUBLIC, 'public'],
			'error' => [TemplateResponse::RENDER_AS_ERROR, 'error'],
		];
	}//end renderAsProvider()

	/**
	 * An unknown renderAs (e.g. `blank`) still injects — fail-open,
	 * forward-compatibility.
	 *
	 * @return void
	 */
	public function testUnknownRenderAsStillInjects(): void {
		$response = new TemplateResponse('files', 'index', [], 'blank');

		$this->cssInjectionService->expects($this->once())->method('inject')->with('blank');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testUnknownRenderAsStillInjects()

	/**
	 * The login event injects with context `login` and never consults the
	 * per-app guard.
	 *
	 * @spec openspec/specs/per-app-theming/spec.md#scenario-login-and-settings-pages-are-always-themed
	 *
	 * @return void
	 */
	public function testLoginEventInjectsWithLoginContextAndSkipsGuard(): void {
		$response = new TemplateResponse('core', 'login', [], TemplateResponse::RENDER_AS_GUEST);

		$this->appThemingService->expects($this->never())->method('isThemingDisabledFor');
		$this->appThemingService->expects($this->never())->method('resolveAppIdFromPath');
		$this->cssInjectionService->expects($this->once())->method('inject')->with('login');

		$this->listener->handle(new BeforeLoginTemplateRenderedEvent($response));
	}//end testLoginEventInjectsWithLoginContextAndSkipsGuard()

	/**
	 * An excluded app (identified via the response's own app id) skips injection.
	 *
	 * @spec openspec/specs/per-app-theming/spec.md#scenario-excluded-app-renders-without-any-nldesign-css
	 *
	 * @return void
	 * @spec openspec/specs/per-group-theming/spec.md#scenario-excluded-app-is-unthemed-for-a-group-mapped-user
	 */
	public function testExcludedResponseAppSkipsInjection(): void {
		$response = new TemplateResponse('calendar', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->appThemingService->method('isThemingDisabledFor')->with('calendar')->willReturn(true);
		$this->request->expects($this->never())->method('getPathInfo');
		$this->cssInjectionService->expects($this->never())->method('inject');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testExcludedResponseAppSkipsInjection()

	/**
	 * A non-excluded response app stays fully themed.
	 *
	 * @spec openspec/specs/per-app-theming/spec.md#scenario-non-excluded-app-stays-fully-themed
	 *
	 * @return void
	 */
	public function testNonExcludedResponseAppInjectsNormally(): void {
		$response = new TemplateResponse('files', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->appThemingService->method('isThemingDisabledFor')->with('files')->willReturn(false);
		$this->cssInjectionService->expects($this->once())->method('inject')->with('user');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testNonExcludedResponseAppInjectsNormally()

	/**
	 * An empty response app id falls back to the request path resolver.
	 *
	 * @return void
	 */
	public function testEmptyResponseAppFallsBackToPath(): void {
		$response = new TemplateResponse('', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->request->method('getPathInfo')->willReturn('/apps/calendar/');
		$this->appThemingService->method('resolveAppIdFromPath')->with('/apps/calendar/')->willReturn('calendar');
		$this->appThemingService->method('isThemingDisabledFor')->with('calendar')->willReturn(true);
		$this->cssInjectionService->expects($this->never())->method('inject');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testEmptyResponseAppFallsBackToPath()

	/**
	 * A `core`-attributed response app also falls back to the request path resolver.
	 *
	 * @return void
	 */
	public function testCoreResponseAppFallsBackToPath(): void {
		$response = new TemplateResponse('core', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->request->method('getPathInfo')->willReturn('/index.php/apps/calendar/');
		$this->appThemingService->method('resolveAppIdFromPath')
			->with('/index.php/apps/calendar/')->willReturn('calendar');
		$this->appThemingService->method('isThemingDisabledFor')->with('calendar')->willReturn(true);
		$this->cssInjectionService->expects($this->never())->method('inject');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testCoreResponseAppFallsBackToPath()

	/**
	 * A throwing app-id resolver fails open to themed rather than propagating.
	 *
	 * @return void
	 */
	public function testResolverThrowingFailsOpenToThemed(): void {
		$response = new TemplateResponse('files', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->appThemingService->method('isThemingDisabledFor')->willThrowException(new \RuntimeException('boom'));
		$this->cssInjectionService->expects($this->once())->method('inject')->with('user');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testResolverThrowingFailsOpenToThemed()

	/**
	 * A path resolver that throws resolves no app: the guard and the injection both see null.
	 *
	 * @return void
	 */
	public function testPathResolverThrowingResolvesNoApp(): void {
		$response = new TemplateResponse('core', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->request->method('getPathInfo')->willReturn('/apps/calendar/');
		$this->appThemingService->method('resolveAppIdFromPath')->willThrowException(new \RuntimeException('boom'));
		$this->appThemingService->expects($this->once())->method('isThemingDisabledFor')->with(null)->willReturn(false);
		$this->cssInjectionService->expects($this->once())->method('inject')->with('user', null);

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testPathResolverThrowingResolvesNoApp()

	/**
	 * An event that is neither of the two handled types is a no-op — no
	 * exception escapes, and injection never runs.
	 *
	 * @return void
	 */
	public function testUnrelatedEventIsNoOp(): void {
		$unrelated = $this->createMock(type: Event::class);

		$this->cssInjectionService->expects($this->never())->method('inject');

		$this->listener->handle($unrelated);
		$this->addToAssertionCount(count: 1);
	}//end testUnrelatedEventIsNoOp()

	/**
	 * A throwing CssInjectionService never lets the exception escape `handle()`
	 * — and, since nldesign#264, never does so SILENTLY.
	 *
	 * Failing open is correct (theming is presentation, never a hard
	 * dependency), but this catch used to have an empty body, so an aborted
	 * cascade reached no log at any level and presented as "one theming
	 * feature is broken". The `assertNotEmpty` below is the half that was
	 * missing: without it this test passes over a swallow that tells nobody.
	 *
	 * @return void
	 */
	public function testInjectionServiceThrowingNeverEscapesButIsLogged(): void {
		$response = new TemplateResponse('files', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->cssInjectionService->method('inject')->willThrowException(new \RuntimeException('boom'));

		$warnings = [];
		$this->logger->method('warning')->willReturnCallback(
			function (string $message) use (&$warnings) {
				$warnings[] = $message;
			}
		);

		// Not throwing IS the assertion for the fail-open half; if `handle()`
		// let it escape, PHPUnit would report the RuntimeException here.
		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));

		$this->assertCount(expectedCount: 1, haystack: $warnings);
		$this->assertStringContainsString(needle: 'served unthemed', haystack: $warnings[0]);
	}//end testInjectionServiceThrowingNeverEscapesButIsLogged()

	/**
	 * Double dispatch of the same event yields exactly two `inject()` calls
	 * with the same arguments each time (idempotency lives in
	 * `\OCP\Util::addStyle()`, not the listener) — no duplicated/skewed state.
	 *
	 * @return void
	 */
	public function testDoubleDispatchYieldsNoDuplicatedSideEffectsBeyondInject(): void {
		$response = new TemplateResponse('files', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->cssInjectionService->expects($this->exactly(count: 2))->method('inject')->with('user');

		$event = new BeforeTemplateRenderedEvent(true, $response);
		$this->listener->handle($event);
		$this->listener->handle($event);
	}//end testDoubleDispatchYieldsNoDuplicatedSideEffectsBeyondInject()

	/**
	 * The environment marker is a safety signal, not a theme: an app
	 * excluded from theming still gets it.
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 *
	 * @return void
	 */
	public function testExcludedAppStillGetsTheEnvironmentMarker(): void {
		$response = new TemplateResponse('calendar', 'index', [], TemplateResponse::RENDER_AS_USER);

		$this->appThemingService->method('isThemingDisabledFor')->with('calendar')->willReturn(true);
		$this->environmentMarker->expects($this->once())->method('inject');
		$this->cssInjectionService->expects($this->never())->method('inject');

		$this->listener->handle(new BeforeTemplateRenderedEvent(true, $response));
	}//end testExcludedAppStillGetsTheEnvironmentMarker()

	/**
	 * The login page gets the environment marker.
	 *
	 * @spec openspec/specs/environment-marker/spec.md
	 *
	 * @return void
	 */
	public function testLoginPageGetsTheEnvironmentMarker(): void {
		$response = new TemplateResponse('core', 'login', [], TemplateResponse::RENDER_AS_GUEST);

		$this->environmentMarker->expects($this->once())->method('inject');

		$this->listener->handle(new BeforeLoginTemplateRenderedEvent($response));
	}//end testLoginPageGetsTheEnvironmentMarker()

	/**
	 * An unrelated event gets no marker.
	 *
	 * @return void
	 */
	public function testUnrelatedEventGetsNoEnvironmentMarker(): void {
		$this->environmentMarker->expects($this->never())->method('inject');

		$this->listener->handle(new Event());
	}//end testUnrelatedEventGetsNoEnvironmentMarker()

	/**
	 * The login copy runs on a themed login page, and never on an unthemed
	 * login page (the control) nor on any other page.
	 *
	 * @param bool $themed Whether the login context is themed.
	 * @param bool $login Whether the event is the login page's.
	 * @param int $expected How often the login copy runs.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-login-card-of-the-board
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-only-the-login-page-asks-for-the-copy
	 */
	#[DataProvider('loginCopyProvider')]
	public function testTheLoginCopyRunsOnAThemedLoginPageOnly(bool $themed, bool $login, int $expected): void {
		$loginCopy = $this->createMock(type: LoginCopyService::class);
		$loginCopy->expects($this->exactly(count: $expected))->method('injectForLogin');
		$this->cssInjectionService->method('isContextThemed')->willReturn($themed);
		$listener = new ThemeInjectionListener(
			styles: new ThemeInjectionStyles(
				cssInjectionService: $this->cssInjectionService,
				appThemingService: $this->appThemingService,
				environmentMarker: $this->environmentMarker
			),
			request: $this->request,
			logger: $this->logger,
			pageCopy: new PageCopyServices(
				loginCopy: $loginCopy
			)
		);

		$response = new TemplateResponse(
			'core',
			'login',
			[],
			match ($login === true) {
				true => TemplateResponse::RENDER_AS_GUEST, default => TemplateResponse::RENDER_AS_USER
			}
		);
		$event = new BeforeTemplateRenderedEvent(true, $response);
		if ($login === true) {
			$event = new BeforeLoginTemplateRenderedEvent($response);
		}

		$listener->handle($event);
	}//end testTheLoginCopyRunsOnAThemedLoginPageOnly()

	/**
	 * Themed and unthemed login pages, and a user page.
	 *
	 * @return array<string, array{0: bool, 1: bool, 2: int}>
	 */
	public static function loginCopyProvider(): array {
		return [
			'a themed login page' => [true, true, 1],
			'an unthemed login page' => [false, true, 0],
			'a user page' => [true, false, 0],
		];
	}//end loginCopyProvider()

	/**
	 * The not-found copy runs on Nextcloud's own 404 page when its context is
	 * themed, and never on another template or an unthemed context (the controls).
	 *
	 * @param string $app The response's app.
	 * @param string $template The response's template.
	 * @param bool $themed Whether the context is themed.
	 * @param int $expected How often the not-found copy runs.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-not-found-page-of-the-board
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-only-nextclouds-own-404-page-asks-for-the-copy
	 */
	#[DataProvider('notFoundProvider')]
	public function testTheNotFoundCopyRunsOnTheCore404Only(string $app, string $template, bool $themed, int $expected): void {
		$notFound = $this->createMock(type: NotFoundCopyService::class);
		$notFound->expects($this->exactly(count: $expected))->method('inject');
		$this->cssInjectionService->method('isContextThemed')->willReturn($themed);
		$listener = new ThemeInjectionListener(
			styles: new ThemeInjectionStyles(
				cssInjectionService: $this->cssInjectionService,
				appThemingService: $this->appThemingService,
				environmentMarker: $this->environmentMarker
			),
			request: $this->request,
			logger: $this->logger,
			pageCopy: new PageCopyServices(
				loginCopy: null,
				notFoundCopy: $notFound
			)
		);

		$listener->handle(new BeforeTemplateRenderedEvent(false, new TemplateResponse($app, $template, [], TemplateResponse::RENDER_AS_GUEST)));
	}//end testTheNotFoundCopyRunsOnTheCore404Only()

	/**
	 * The core 404 page and its controls.
	 *
	 * @return array<string, array{0: string, 1: string, 2: bool, 3: int}>
	 */
	public static function notFoundProvider(): array {
		return [
			'the core 404 page' => ['core', '404', true, 1],
			'the core 404 page, unthemed' => ['core', '404', false, 0],
			'another core guest page' => ['core', '403', true, 0],
			'an app template named 404' => ['files', '404', true, 0],
		];
	}//end notFoundProvider()
	/**
	 * The calls of each render, in order: the marker first, then the injection, then the page copy; a failure is logged.
	 *
	 * @return void
	 */
	public function testTheCallOrderPerRender(): void {
		$calls = [];
		$this->environmentMarker->method('inject')->willReturnCallback(
			function () use (&$calls): void {
				$calls[] = 'marker';
			}
		);
		$this->cssInjectionService->method('inject')->willReturnCallback(
			function (string $context, ?string $appId = null) use (&$calls): void {
				$calls[] = 'inject ' . $context . ' ' . var_export($appId, true);
			}
		);
		$this->cssInjectionService->method('isContextThemed')->willReturnCallback(
			function (string $context) use (&$calls): bool {
				$calls[] = 'themed? ' . $context;

				return $context !== 'public';
			}
		);
		$this->appThemingService->method('isThemingDisabledFor')->willReturnCallback(static fn (string $appId): bool => $appId === 'excluded');
		$login = $this->createMock(type: LoginCopyService::class);
		$login->method('injectForLogin')->willReturnCallback(
			function () use (&$calls): void {
				$calls[] = 'login copy';
			}
		);
		$notFound = $this->createMock(type: NotFoundCopyService::class);
		$notFound->method('inject')->willReturnCallback(
			function () use (&$calls): void {
				$calls[] = 'not-found copy';
				throw new \RuntimeException('copy broke');
			}
		);
		$this->logger->method('warning')->willReturnCallback(
			function (string $message, array $context) use (&$calls): void {
				$calls[] = 'warning ' . $message . ' ' . $context['app'] . ' ' . $context['exception']->getMessage();
			}
		);
		$listener = new ThemeInjectionListener(
			styles: new ThemeInjectionStyles(
				cssInjectionService: $this->cssInjectionService,
				appThemingService: $this->appThemingService,
				environmentMarker: $this->environmentMarker
			),
			request: $this->request,
			logger: $this->logger,
			pageCopy: new PageCopyServices(loginCopy: $login, notFoundCopy: $notFound)
		);

		$renders = [
			'login' => $this->createMock(type: BeforeLoginTemplateRenderedEvent::class),
			'core 404' => new BeforeTemplateRenderedEvent(false, new TemplateResponse('core', '404', [], TemplateResponse::RENDER_AS_GUEST)),
			'public files' => new BeforeTemplateRenderedEvent(false, new TemplateResponse('files', 'index', [], TemplateResponse::RENDER_AS_PUBLIC)),
			'excluded app' => new BeforeTemplateRenderedEvent(false, new TemplateResponse('excluded', 'main', [], TemplateResponse::RENDER_AS_USER)),
			'another event' => new Event(),
		];
		$trail = [];
		foreach ($renders as $name => $event) {
			$calls = [];
			$listener->handle($event);
			$trail[$name] = $calls;
		}

		$this->assertSame(
			expected: [
				'login' => ['marker', 'inject login NULL', 'themed? login', 'login copy'],
				'core 404' => ['marker', 'inject guest NULL', 'themed? guest', 'not-found copy', 'warning nldesign: theme injection failed for this render; the page was served unthemed. thematiq copy broke'],
				'public files' => ['marker', "inject public 'files'"],
				'excluded app' => ['marker'],
				'another event' => [],
			],
			actual: $trail
		);
	}//end testTheCallOrderPerRender()
	/**
	 * The Files details slot loads on a themed Files page of a signed-in user only.
	 *
	 * @param string $app The response's app.
	 * @param string $renderAs The response's renderAs.
	 * @param bool $themed Whether the user context is themed.
	 * @param int $expected How often the slot is injected.
	 *
	 * @return void
	 */
	#[DataProvider('filesDetailsProvider')]
	public function testTheFilesDetailsSlotLoadsOnFilesPagesOnly(string $app, string $renderAs, bool $themed, int $expected): void {
		$this->cssInjectionService->method('isContextThemed')->willReturn($themed);
		$slot = $this->createMock(type: FilesDetailsSlotService::class);
		$slot->expects($this->exactly(count: $expected))->method('inject');
		$listener = new ThemeInjectionListener(
			styles: new ThemeInjectionStyles(
				cssInjectionService: $this->cssInjectionService,
				appThemingService: $this->appThemingService,
				environmentMarker: $this->environmentMarker
			),
			request: $this->request,
			logger: $this->logger,
			pageCopy: new PageCopyServices(filesDetails: $slot)
		);

		$listener->handle(new BeforeTemplateRenderedEvent(true, new TemplateResponse($app, 'index', [], $renderAs)));
	}//end testTheFilesDetailsSlotLoadsOnFilesPagesOnly()

	/**
	 * Files pages and their controls.
	 *
	 * @return array<string, array{0: string, 1: string, 2: bool, 3: int}>
	 */
	public static function filesDetailsProvider(): array {
		return [
			'files, signed in' => ['files', TemplateResponse::RENDER_AS_USER, true, 1],
			'files, unthemed' => ['files', TemplateResponse::RENDER_AS_USER, false, 0],
			'files, public share' => ['files', TemplateResponse::RENDER_AS_PUBLIC, true, 0],
			'another app' => ['calendar', TemplateResponse::RENDER_AS_USER, true, 0],
		];
	}//end filesDetailsProvider()
}//end class
