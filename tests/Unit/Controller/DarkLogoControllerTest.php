<?php

/**
 * GET of the own dark logo: public, and with a volume ceiling for anonymous callers.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Controller
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\DarkLogoController;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * The route posture of the public dark logo.
 */
class DarkLogoControllerTest extends TestCase {

	/**
	 * The asset route is public and carries the ceiling of the other public assets.
	 *
	 * @return void
	 */
	public function testTheAssetRouteIsPublicAndRateLimited(): void {
		$method = new ReflectionMethod(objectOrMethod: DarkLogoController::class, method: 'asset');

		$this->assertCount(expectedCount: 1, haystack: $method->getAttributes(PublicPage::class), message: 'the login page shows it before sign-in');
		$this->assertCount(expectedCount: 1, haystack: $method->getAttributes(NoCSRFRequired::class), message: 'an image request sends no CSRF token');

		$limits = $method->getAttributes(AnonRateLimit::class);
		$this->assertCount(expectedCount: 1, haystack: $limits, message: 'a public route carries a ceiling');
		$this->assertSame(expected: ['limit' => 480, 'period' => 60], actual: $limits[0]->getArguments());
	}//end testTheAssetRouteIsPublicAndRateLimited()
}//end class
