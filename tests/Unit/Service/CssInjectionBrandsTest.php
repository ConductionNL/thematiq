<?php

/**
 * Tests for CssInjectionBrands.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppBrandService;
use OCA\Thematiq\Service\CssInjectionBrands;
use OCA\Thematiq\Service\GroupThemingService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A request is themed with the token set the app's brand and the user's groups resolve to, and that brand's logo layer.
 */
#[CoversClass(CssInjectionBrands::class)]
final class CssInjectionBrandsTest extends TestCase {

	/**
	 * The brand's token set goes to the group resolver, and its answer and the logo layer come back.
	 *
	 * @return void
	 */
	public function testTheBrandsTokenSetIsResolvedAndItsLogoLayerReturned(): void {
		$brand = ['tokenSet' => 'rijkshuisstijl'];
		$layer = ['layer' => 'logo', 'kind' => 'img', 'css' => '.logo{}', 'id' => 'thematiq-logo'];

		$appBrands = $this->createMock(type: AppBrandService::class);
		$appBrands->expects($this->once())->method('brandFor')->with(appId: 'files')->willReturn($brand);
		$appBrands->expects($this->once())->method('logoLayer')
			->with(brand: $brand, tokenSet: 'wanted-by-group', styleId: 'thematiq-logo')
			->willReturn($layer);
		$groups = $this->createMock(type: GroupThemingService::class);
		$groups->expects($this->once())->method('resolveTokenSetForRequest')->with(appBrandSet: 'rijkshuisstijl')->willReturn('wanted-by-group');

		$result = (new CssInjectionBrands(groupThemingService: $groups, appBrands: $appBrands))->forApp(appId: 'files', styleId: 'thematiq-logo');

		$this->assertSame(expected: ['tokenSet' => 'wanted-by-group', 'logo' => $layer], actual: $result);
	}

	/**
	 * An app without a brand asks the group resolver with no brand set and gets no logo layer.
	 *
	 * @return void
	 */
	public function testAnAppWithoutABrandResolvesWithNoBrandSet(): void {
		$appBrands = $this->createMock(type: AppBrandService::class);
		$appBrands->expects($this->once())->method('brandFor')->with(appId: null)->willReturn(null);
		$appBrands->expects($this->once())->method('logoLayer')->with(brand: null, tokenSet: 'default', styleId: 's')->willReturn(null);
		$groups = $this->createMock(type: GroupThemingService::class);
		$groups->expects($this->once())->method('resolveTokenSetForRequest')->with(appBrandSet: null)->willReturn('default');

		$result = (new CssInjectionBrands(groupThemingService: $groups, appBrands: $appBrands))->forApp(appId: null, styleId: 's');

		$this->assertSame(expected: ['tokenSet' => 'default', 'logo' => null], actual: $result);
	}
}//end class
