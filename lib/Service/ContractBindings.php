<?php

/**
 * Binds every Kernel contract to the service that implements it.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec exclude Composition root wiring, no functional requirement.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\ComplianceReportServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ConfigBundleServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ContrastServiceInterface;
use OCA\Thematiq\Kernel\Contracts\DarkPaletteServiceInterface;
use OCA\Thematiq\Kernel\Contracts\DocumentAssetServiceInterface;
use OCA\Thematiq\Kernel\Contracts\GalleryInstallServiceInterface;
use OCA\Thematiq\Kernel\Contracts\GroupThemingServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ShippedTokenSetAuditServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ThemeGalleryServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ThemeVersionRestoreServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Kernel\Contracts\TokenReferenceServiceInterface;
use OCA\Thematiq\Kernel\Contracts\TokenSetLicenceServiceInterface;
use OCA\Thematiq\Kernel\Contracts\UpstreamFreshnessServiceInterface;
use OCP\AppFramework\Bootstrap\IRegistrationContext;

/**
 * The aliases from each contract in lib/Kernel/Contracts to its implementation.
 *
 * Its coupling is the point of the class: it names every contract and every
 * implementation so that nothing else has to.
 *
 * @SuppressWarnings(PHPMD.CouplingBetweenObjects)
 *
 * @spec exclude Composition root wiring, no functional requirement.
 */
final class ContractBindings {

	/**
	 * Service interface to implementing class, as bound in the container.
	 */
	private const ALIASES = [
		ComplianceReportServiceInterface::class => ComplianceReportService::class,
		ConfigBundleServiceInterface::class => ConfigBundleService::class,
		ContrastServiceInterface::class => ContrastService::class,
		DarkPaletteServiceInterface::class => DarkPaletteService::class,
		DocumentAssetServiceInterface::class => DocumentAssetService::class,
		GalleryInstallServiceInterface::class => GalleryInstallService::class,
		GroupThemingServiceInterface::class => GroupThemingService::class,
		ShippedTokenSetAuditServiceInterface::class => LazyShippedTokenSetAudit::class,
		ThemeGalleryServiceInterface::class => ThemeGalleryService::class,
		ThemeVersionRestoreServiceInterface::class => ThemeVersionRestoreService::class,
		ThemingAuditServiceInterface::class => ThemingAuditService::class,
		TokenReferenceServiceInterface::class => TokenReferenceService::class,
		TokenSetLicenceServiceInterface::class => TokenSetLicenceService::class,
		UpstreamFreshnessServiceInterface::class => UpstreamFreshnessService::class,
	];


	/**
	 * Alias every contract to its implementation.
	 *
	 * @param IRegistrationContext $context Registration context
	 *
	 * @return void
	 *
	 * @spec exclude Composition root wiring, no functional requirement.
	 */
	public function register(IRegistrationContext $context): void {
		foreach (self::ALIASES as $interface => $service) {
			$context->registerServiceAlias($interface, $service);
		}
	}//end register()
}//end class
