<?php

/**
 * The shipped set contrast audit, built the first time it is asked for.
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
 * @spec openspec/specs/theming-capability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\ShippedTokenSetAuditServiceInterface;
use Psr\Container\ContainerInterface;

/**
 * Answers the audit contract by resolving ShippedTokenSetAuditService on the first audit.
 *
 * The public capability is built on every page render and every capabilities
 * read, and nearly always answers its WCAG level from the cache or appconfig.
 * Through this binding it no longer builds the contrast audit, the CSS parser
 * and the pair services just to hold them.
 *
 * @spec openspec/specs/theming-capability/spec.md
 */
final class LazyShippedTokenSetAudit implements ShippedTokenSetAuditServiceInterface {

	/**
	 * The audit service, once resolved.
	 *
	 * @var ShippedTokenSetAuditService|null
	 */
	private ?ShippedTokenSetAuditService $audit = null;

	/**
	 * Constructor.
	 *
	 * @param ContainerInterface $container Resolves the audit service on first use.
	 */
	public function __construct(
		private readonly ContainerInterface $container,
	) {
	}//end __construct()

	/**
	 * Audit one shipped set, as ShippedTokenSetAuditService::auditSet() does.
	 *
	 * @param string $appPath The app root path.
	 * @param string $id The token set id.
	 * @param array<string, mixed> $theming The set's theming block.
	 * @param string $level The WCAG threshold profile: 'AA' (default) or 'AAA'.
	 *
	 * @return array{
	 *     id: string,
	 *     textRatio: float|null,
	 *     uiRatio: float|null,
	 *     textThreshold: float,
	 *     uiThreshold: float,
	 *     verdict: string,
	 *     pairs?: array<int, array<string, mixed>>,
	 *     denhaag?: array<string, array<string, mixed>>
	 * } The per-set audit result.
	 *
	 * @spec openspec/specs/theming-capability/spec.md
	 */
	public function auditSet(string $appPath, string $id, array $theming, string $level = 'AA'): array {
		return $this->audit()->auditSet(appPath: $appPath, id: $id, theming: $theming, level: $level);
	}//end auditSet()

	/**
	 * The audit service, resolved once.
	 *
	 * @return ShippedTokenSetAuditService The service.
	 */
	private function audit(): ShippedTokenSetAuditService {
		if ($this->audit === null) {
			$this->audit = $this->container->get(ShippedTokenSetAuditService::class);
		}

		return $this->audit;
	}//end audit()
}//end class
