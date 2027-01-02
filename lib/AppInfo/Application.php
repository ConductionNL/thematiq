<?php

/**
 * NL Design Application Bootstrap.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Application
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\AppInfo;

use OCA\Thematiq\Capabilities;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Kernel\Contracts\EnvironmentConfig;
use OCA\Thematiq\Listener\SetupWizardListener;
use OCA\Thematiq\Listener\ThemeInjectionListener;
use OCA\Thematiq\Listener\WorkspaceIconListener;
use OCA\Thematiq\Middleware\ApiContractMiddleware;
use OCA\Thematiq\Middleware\ConfigSourceLockMiddleware;
use OCA\Thematiq\Middleware\ParameterRangeMiddleware;
use OCA\Thematiq\Service\ContractBindings;
use OCA\Thematiq\Service\RuntimeFile\CachedRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\TokenSetAudits;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\AppFramework\Http\Events\BeforeLoginTemplateRenderedEvent;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use Psr\Container\ContainerInterface;

/**
 * Main application class for NL Design.
 *
 * Bootstraps the NL Design theme system and injects design tokens.
 *
 * @spec openspec/specs/css-architecture/spec.md
 * @spec openspec/specs/css-architecture/spec.md
 *
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects) - the composition root: it names every listener,
 *                                                    middleware and service alias it registers.
 */
class Application extends App implements IBootstrap {
	public const APP_ID = AppIdentity::APP_ID;

	/**
	 * The config.php key that declares the server's OTAP environment
	 * (openspec/specs/environment-marker/spec.md).
	 */
	public const ENVIRONMENT_CONFIG_KEY = EnvironmentConfig::CONFIG_KEY;

	/**
	 * The command an administrator runs to declare the environment.
	 */
	public const ENVIRONMENT_OCC_COMMAND = EnvironmentConfig::OCC_SET_COMMAND;

	/**
	 * Constructor.
	 */
	public function __construct() {
		parent::__construct(appName: self::APP_ID);
	}//end __construct()

	/**
	 * Register services and providers.
	 *
	 * No bootstrap-time service registration is required for health: the
	 * `/api/health` endpoint is served by `Controller\HealthController`, which
	 * adopts the OpenRegister AppHost observability engine by COMPOSITION
	 * (ADR-040) — it resolves the engine out of the DI container by FQCN
	 * string at dispatch time and never names an OpenRegister class in a
	 * position the autoloader must resolve. OpenRegister is therefore a
	 * SOFT/optional dependency for health only: Nextcloud still boots,
	 * thematiq still themes, and every thematiq route still resolves when
	 * OpenRegister is absent — /api/health then degrades to
	 * `status: degraded` at HTTP 200 rather than 500ing the app. (It must NOT
	 * go back to `extends GenericHealthController`: NC's router
	 * ReflectionClass()es every file in lib/Controller/ while MATCHING any
	 * route, so an unresolvable parent 500s EVERY route — decidesk#377.)
	 * The declarative checks live in
	 * `src/manifest.json` and use only the OR-independent primitives
	 * (database, filesystem, appEnabled) — never orAvailable, and no OR-object
	 * metrics. The `Capabilities` class IS registered here — it is the app's
	 * first real `register()`-time registration — so the huisstijl is exposed
	 * on every capabilities document without any request-time cost.
	 *
	 * `ThemeInjectionListener` is registered for both `BeforeTemplateRenderedEvent`
	 * and `BeforeLoginTemplateRenderedEvent` — style injection is event-driven,
	 * not boot-driven (see `openspec/changes/render-event-injection`).
	 * `registerEventListener()` registers a lazy service: the listener (and its
	 * whole service graph — config, design system, custom overrides, fonts) is
	 * only instantiated when one of these two events actually fires, so
	 * requests that render no template (WebDAV, OCS/API, cron) never pay for
	 * it.
	 *
	 * @param IRegistrationContext $context The registration context.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/prometheus-metrics/spec.md
	 * @spec openspec/specs/css-architecture/spec.md
	 * @spec openspec/specs/theming-capability/spec.md
	 * @spec openspec/specs/mobile-logo-and-touch-icon/spec.md#requirement-the-mobile-logo-and-the-touch-icon-reach-every-page
	 */
	public function register(IRegistrationContext $context): void {
		$this->registerMiddleware(context: $context);

		// Make this app's own classes resolvable process-wide, not only inside
		// this app's container, so a cross-app event listener (e.g. the
		// OpenRegister federated-config type) can be constructed by another
		// app's dispatcher.
		//
		// NEVER vendor/autoload.php. The app has no runtime composer dependency,
		// so vendor/ holds development tools whose `files` autoloads declare
		// global functions on include: on a dev install that put amphp's
		// Amp\delay() in the process and Mail fatalled on enable. The loader
		// below maps only OCA\Thematiq\ onto lib/. See OwnClassAutoloader and
		// openspec/changes/archive/2026-12-01-no-vendor-autoload-at-runtime.
		(new OwnClassAutoloader(libDir: $this->libDirectory()))->register();

		$this->registerServices(context: $context);
		$this->registerListeners(context: $context);
	}//end register()

	/**
	 * Register the middleware, in the order Nextcloud runs them.
	 *
	 * @param IRegistrationContext $context The registration context.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-capability/spec.md
	 */
	private function registerMiddleware(IRegistrationContext $context): void {
		// The API contract (version header, deprecation of unversioned paths,
		// problem details). Registered first: Nextcloud runs afterController in
		// reverse order, so it sees the final response of every other middleware.
		$context->registerMiddleware(class: ApiContractMiddleware::class);

		// Theme as code (openspec/specs/theme-as-code/spec.md): while
		// thematiq.config_source_lock is on, configuration setters answer 423.
		$context->registerMiddleware(ConfigSourceLockMiddleware::class);

		// Nextcloud range-checks every int parameter named `limit` (1..500) before
		// the controller runs; out of range is a 400, not a bare 500 page.
		$context->registerMiddleware(ParameterRangeMiddleware::class);
	}//end registerMiddleware()

	/**
	 * Register the capability, the runtime file store and the contract bindings.
	 *
	 * @param IRegistrationContext $context The registration context.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-capability/spec.md
	 */
	private function registerServices(IRegistrationContext $context): void {
		// Health endpoint served by Controller\HealthController, which drives
		// the AppHost engine by composition — no explicit registration needed.
		// Public huisstijl capability — see lib/Capabilities.php.
		$context->registerCapability(Capabilities::class);

		// Runtime files (overrides, custom CSS, uploaded sets, captured images)
		// live in app data, never in the signed app directory. See
		// lib/Service/RuntimeFile/RuntimeFileStore.php.
		// CachedRuntimeFileStore answers exists() from the distributed cache (the
		// theme listener asks on every page) in front of AppDataRuntimeFileStore.
		$context->registerServiceAlias(RuntimeFileStore::class, CachedRuntimeFileStore::class);

		// Other components depend on the contracts in lib/Kernel/Contracts;
		// each one resolves to the service that implements it.
		(new ContractBindings())->register(context: $context);

		// The token set audits are resolved on first use: TokenSetService is
		// built on many requests that never audit a set. See TokenSetAudits.
		$context->registerService(
			TokenSetAudits::class,
			static fn (ContainerInterface $container): TokenSetAudits => new TokenSetAudits(container: $container)
		);
	}//end registerServices()

	/**
	 * Register the page listeners, then the federated configuration type.
	 *
	 * @param IRegistrationContext $context The registration context.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-capability/spec.md
	 */
	private function registerListeners(IRegistrationContext $context): void {
		// Event-driven CSS injection — see lib/Listener/ThemeInjectionListener.php.
		$context->registerEventListener(BeforeTemplateRenderedEvent::class, ThemeInjectionListener::class);
		$context->registerEventListener(BeforeLoginTemplateRenderedEvent::class, ThemeInjectionListener::class);

		// The first-time setup over an administrator's first page (openspec/specs/first-time-setup).
		$context->registerEventListener(BeforeTemplateRenderedEvent::class, SetupWizardListener::class);

		// The workspace's mobile logo and touch icon (openspec/changes/mobile-logo-and-touch-icon).
		$context->registerEventListener(BeforeTemplateRenderedEvent::class, WorkspaceIconListener::class);
		$context->registerEventListener(BeforeLoginTemplateRenderedEvent::class, WorkspaceIconListener::class);

		$this->registerFederatedConfigType(context: $context);
	}//end registerListeners()

	/**
	 * Contribute the theme as a shareable configuration type, when OpenRegister is there.
	 *
	 * Federated configuration sharing (openregister): contribute the NL Design
	 * theme as a shareable config type so a theme can be published to and
	 * installed from GitHub over OpenRegister's one fleet mechanism.
	 *
	 * THE PRELUDE IS KEPT ON PURPOSE (ADR-040).
	 *
	 * `Coordinator::registerApps()` walks the SORTED app list, calling
	 * `OC_App::registerAutoloading()` and then `register()` for one app at
	 * a time. Under the app's OLD id, `nldesign` sorted BEFORE
	 * `openregister`, so this method ran while the `OCA\OpenRegister\`
	 * PSR-4 prefix did not yet exist — on a completely healthy instance
	 * with OpenRegister installed and enabled — and the prelude was
	 * strictly required.
	 *
	 * Without the prelude below, the `class_exists()` on the next line
	 * answered FALSE every time, the listener was never registered, and
	 * the app contributed NO shareable config type at all. Nothing
	 * reported it: the app stayed enabled, every route resolved, the
	 * theme still applied — the only symptom was that federated config
	 * sharing (openspec/specs/federated-config-sharing/spec.md) silently
	 * did nothing.
	 *
	 * Under the new id, `thematiq` sorts AFTER `openregister`, so the
	 * `class_exists()` guard would usually answer TRUE on its own. The
	 * prelude stays anyway: app sort order is not a contract to rely on
	 * (it moves with the app id, and moved once already), and the call is
	 * idempotent and cheap.
	 *
	 * See lib/AppInfo/OpenRegisterAutoloader.php: idempotent, swallows a
	 * missing/disabled OpenRegister, and returns false in that case so the
	 * guard below answers FALSE truthfully.
	 *
	 * @param IRegistrationContext $context The registration context.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/federated-config-sharing/spec.md
	 */
	private function registerFederatedConfigType(IRegistrationContext $context): void {
		(new OpenRegisterAutoloader())->ensure();

		if (class_exists(\OCA\OpenRegister\Service\Config\RegisterShareableConfigTypesEvent::class) === true) {
			$context->registerEventListener(
				\OCA\OpenRegister\Service\Config\RegisterShareableConfigTypesEvent::class,
				\OCA\Thematiq\Listener\ShareableConfigTypeListener::class
			);
		}
	}//end registerFederatedConfigType()

	/**
	 * The directory holding this app's `OCA\Thematiq\` classes.
	 *
	 * Its own method so a test can point register() at a fixture app root.
	 *
	 * @return string The absolute path to `lib/`.
	 *
	 * @spec openspec/specs/vendor-isolation/spec.md
	 */
	protected function libDirectory(): string {
		return dirname(__DIR__);
	}//end libDirectory()

	/**
	 * Boot the application.
	 *
	 * Intentionally a no-op: `IBootstrap` requires the method, but style
	 * injection is entirely event-driven since
	 * `openspec/changes/render-event-injection` — see
	 * `lib/Listener/ThemeInjectionListener.php` and
	 * `lib/Service/CssInjectionService.php`.
	 *
	 * @param IBootContext $context The boot context (unused — kept only to satisfy the IBootstrap signature).
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.UnusedFormalParameter) - IBootstrap::boot() mandates this exact signature
	 *
	 * @spec openspec/specs/css-architecture/spec.md
	 */
	public function boot(IBootContext $context): void {
	}//end boot()
}//end class
