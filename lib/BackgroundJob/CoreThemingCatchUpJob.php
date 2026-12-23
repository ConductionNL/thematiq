<?php

/**
 * Background job that brings Nextcloud's theme in line with a set written straight into app config.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  BackgroundJob
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/core-theming-catch-up/specs/first-time-setup/spec.md#requirement-a-set-written-into-app-config-reaches-nextclouds-theme
 */

declare(strict_types=1);

namespace OCA\Thematiq\BackgroundJob;

use OCA\Thematiq\Service\ActiveTokenSetService;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\BackgroundJob\TimedJob;
use Psr\Log\LoggerInterface;

/**
 * Every five minutes: when Nextcloud's theme follows the set and the active set was written without a switch (an
 * OpenRegister example-set install writes `token_set` as app config), apply it to Nextcloud's theme.
 *
 * @spec openspec/changes/core-theming-catch-up/specs/first-time-setup/spec.md#requirement-a-set-written-into-app-config-reaches-nextclouds-theme
 */
class CoreThemingCatchUpJob extends TimedJob {

	/**
	 * The interval, in seconds.
	 *
	 * @var int
	 */
	private const INTERVAL_SECONDS = 300;

	/**
	 * Constructor.
	 *
	 * @param ITimeFactory $time The time factory required by the parent Job class.
	 * @param ActiveTokenSetService $activeSet The active set and Nextcloud's theme following it.
	 * @param LoggerInterface $logger The logger.
	 */
	public function __construct(
		ITimeFactory $time,
		private readonly ActiveTokenSetService $activeSet,
		private readonly LoggerInterface $logger,
	) {
		parent::__construct(time: $time);
		$this->setInterval(seconds: self::INTERVAL_SECONDS);
	}//end __construct()

	/**
	 * Run the job; a failure is logged and never escapes into cron.
	 *
	 * @param mixed $argument Unused; TimedJob does not pass an argument here.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.UnusedFormalParameter) - required by the abstract Job::run() signature
	 */
	protected function run($argument): void {
		try {
			$this->activeSet->catchUpNextcloud();
		} catch (\Throwable $e) {
			$this->logger->warning(
				'thematiq CoreThemingCatchUpJob failed: ' . $e->getMessage(),
				['exception' => $e]
			);
		}
	}//end run()
}//end class
