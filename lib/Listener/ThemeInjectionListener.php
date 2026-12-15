<?php

/**
 * NL Design Theme Injection Listener.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Listener
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/per-app-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Listener;

use OCA\Thematiq\Service\PageCopyServices;
use OCA\Thematiq\Service\ThemeInjectionStyles;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IRequest;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * Injects nldesign CSS on render events instead of at `Application::boot()`.
 *
 * Registered in `Application::register()` for both
 * `BeforeTemplateRenderedEvent` and `BeforeLoginTemplateRenderedEvent` — the
 * same two events Nextcloud core's own `ThemeInjectionService` uses. For a
 * `BeforeTemplateRenderedEvent` the response's `renderAs` is mapped to a
 * render context, the per-app exclusion guard runs (resolved from
 * `TemplateResponse::getApp()`, falling back to the request path), and
 * `CssInjectionService::inject()` is called for that context. For
 * `BeforeLoginTemplateRenderedEvent` the context is always `login` and the
 * per-app guard never runs — login is never an app page. Any failure inside
 * `handle()` is caught so a broken listener can never break page rendering
 * (theming is presentation, never a hard dependency).
 *
 * @template-implements IEventListener<Event>
 *
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/per-app-theming/spec.md
 */
class ThemeInjectionListener implements IEventListener {

	/**
	 * Constructor.
	 *
	 * @param ThemeInjectionStyles $styles The CSS injection, the per-app theming guard and the environment marker.
	 * @param IRequest $request The current request.
	 * @param LoggerInterface $logger The logger for swallowed failures.
	 * @param PageCopyServices $pageCopy The login and not-found page copy.
	 */
	public function __construct(
		private readonly ThemeInjectionStyles $styles,
		private readonly IRequest $request,
		private readonly LoggerInterface $logger,
		private readonly PageCopyServices $pageCopy = new PageCopyServices(),
	) {
	}//end __construct()

	/**
	 * Handle a render event by injecting nldesign CSS for its context.
	 *
	 * @param Event $event The dispatched event.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 * @spec openspec/specs/per-app-theming/spec.md
	 * @spec openspec/specs/environment-marker/spec.md
	 * @spec openspec/specs/workplace-layout/spec.md
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	public function handle(Event $event): void {
		// The environment marker is a safety signal, not a theme: it runs
		// before the per-app guard, on the login page and on every template
		// render, and fails open inside its own service.
		if ($event instanceof BeforeLoginTemplateRenderedEvent || $event instanceof BeforeTemplateRenderedEvent) {
			$this->styles->environmentMarker->inject();
		}

		try {
			$this->injectFor(event: $event);
		} catch (Throwable $e) {
			// Fail open: a listener failure must never break page rendering
			// (theming is presentation, never a hard dependency).
			//
			// It must not be INVISIBLE either. This catch used to have an empty
			// body, so an aborted cascade reached no log at any level and
			// presented as "one theming feature is broken" (nldesign#264).
			// Individual layers are isolated in CssInjectionService::runLayer()
			// and never arrive here; anything that does is a real listener bug.
			$this->logger->warning(
				'nldesign: theme injection failed for this render; the page was served unthemed.',
				['app' => 'thematiq', 'exception' => $e]
			);
		}//end try

	}//end handle()

	/**
	 * Inject the CSS and page copy for a login or template render; other events add nothing.
	 *
	 * @param Event $event The dispatched event.
	 *
	 * @return void
	 */
	private function injectFor(Event $event): void {
		if ($event instanceof BeforeLoginTemplateRenderedEvent) {
			$this->injectLogin();

			return;
		}

		if ($event instanceof BeforeTemplateRenderedEvent) {
			$this->injectTemplate(response: $event->getResponse());
		}
	}//end injectFor()

	/**
	 * The login page: its CSS, and the board's words and order on a themed login page only
	 * (openspec/changes/login-page-board-parity). Login is never an app page — the per-app guard never runs.
	 *
	 * @return void
	 */
	private function injectLogin(): void {
		$this->styles->cssInjectionService->inject(context: 'login');
		if ($this->styles->cssInjectionService->isContextThemed(context: 'login') === true) {
			$this->pageCopy->loginCopy?->injectForLogin();
			$this->pageCopy->loginCopy?->injectGuestFooter();
		}
	}//end injectLogin()

	/**
	 * A template render: its CSS unless the app is excluded, then the not-found copy.
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return void
	 */
	private function injectTemplate(TemplateResponse $response): void {
		if ($this->isThemingDisabledForResponse(response: $response) === true) {
			return;
		}

		$this->styles->cssInjectionService->inject(
			context: $this->resolveContext(response: $response),
			appId: $this->resolveAppId(response: $response)
		);

		$this->injectNotFoundCopy(response: $response);
		$this->injectGuestFooter(response: $response);
		$this->injectFilesDetails(response: $response);
	}//end injectTemplate()

	/**
	 * The set's components in the details sidebar of Nextcloud Files, on a themed Files page of a
	 * signed-in user (a public share has no details sidebar). A set without a `files_details` block
	 * loads nothing.
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/files-details-slot/specs/files-details-slot/spec.md
	 */
	private function injectFilesDetails(TemplateResponse $response): void {
		if ($response->getApp() !== 'files' || $this->resolveContext(response: $response) !== 'user') {
			return;
		}

		if ($this->styles->cssInjectionService->isContextThemed(context: 'user') === true) {
			$this->pageCopy->filesDetails?->inject();
		}
	}//end injectFilesDetails()

	/**
	 * The footer line of a guest page (an error page, a public share, the
	 * password reset, maintenance) when its context is themed.
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-joins-the-guest-footer-with-a-middle-dot
	 */
	private function injectGuestFooter(TemplateResponse $response): void {
		$context = $this->resolveContext(response: $response);
		if (in_array($context, ['guest', 'error'], true) === false) {
			return;
		}

		if ($this->styles->cssInjectionService->isContextThemed(context: $context) === true) {
			$this->pageCopy->loginCopy?->injectGuestFooter();
		}
	}//end injectGuestFooter()

	/**
	 * Nextcloud's own "page not found" page, drawn as the NotFound board
	 * draws it, when its context is themed.
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-not-found-page-of-the-board
	 */
	private function injectNotFoundCopy(TemplateResponse $response): void {
		if ($response->getApp() !== 'core' || $response->getTemplateName() !== '404') {
			return;
		}

		if ($this->styles->cssInjectionService->isContextThemed(context: $this->resolveContext(response: $response)) === true) {
			$this->pageCopy->notFoundCopy?->inject();
		}
	}//end injectNotFoundCopy()

	/**
	 * Map a `TemplateResponse`'s `renderAs` to a render context.
	 *
	 * Any value outside the four mapped `renderAs` constants (e.g. `blank`,
	 * `base`, or a future value) is passed through unchanged — it is not one
	 * of `CssInjectionService::VALID_CONTEXTS`, so injection always proceeds
	 * as themed for it regardless of the `themed_contexts` configuration
	 * (forward-compatibility fail-open, see design.md §2).
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return string The resolved render context.
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	private function resolveContext(TemplateResponse $response): string {
		$renderAs = $response->getRenderAs();

		return match ($renderAs) {
			TemplateResponse::RENDER_AS_USER => 'user',
			TemplateResponse::RENDER_AS_GUEST => 'guest',
			TemplateResponse::RENDER_AS_PUBLIC => 'public',
			TemplateResponse::RENDER_AS_ERROR => 'error',
			default => (string)$renderAs,
		};
	}//end resolveContext()

	/**
	 * Resolve whether nldesign styling must be skipped for the app being rendered.
	 *
	 * The app id is resolved primarily from the response's own `getApp()`;
	 * when that is empty or `core` the request path is consulted as a
	 * fallback. Any resolution failure fails open to themed — theming is
	 * presentation, not security.
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return bool True when nldesign style injection must be skipped.
	 *
	 * @spec openspec/specs/per-app-theming/spec.md
	 */
	private function isThemingDisabledForResponse(TemplateResponse $response): bool {
		try {
			return $this->styles->appThemingService->isThemingDisabledFor(appId: $this->resolveAppId(response: $response));
		} catch (Throwable $e) {
			// Fail open: presentation, not security — a broken resolve must
			// not strip theming everywhere, nor crash the render path.
			return false;
		}
	}//end isThemingDisabledForResponse()

	/**
	 * The app being rendered: the response's own `getApp()`, or the request
	 * path when that is empty or `core`. Null when neither names an app or the
	 * resolution fails (fail open: no brand, default theming).
	 *
	 * @param TemplateResponse $response The response being rendered.
	 *
	 * @return string|null The app id.
	 *
	 * @spec openspec/specs/per-app-theming/spec.md
	 */
	private function resolveAppId(TemplateResponse $response): ?string {
		try {
			$appId = $response->getApp();
			if ($appId === '' || $appId === 'core') {
				$appId = $this->styles->appThemingService->resolveAppIdFromPath(pathInfo: $this->request->getPathInfo());
			}

			return $appId;
		} catch (Throwable $e) {
			return null;
		}
	}//end resolveAppId()
}//end class
