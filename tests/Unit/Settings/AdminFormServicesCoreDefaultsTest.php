<?php

/**
 * Tests for Nextcloud's defaults the Name and links card shows as placeholders.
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
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\Service\DarkLogoService;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\ThemePreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Settings\AdminFormServices;
use OCP\Defaults;
use PHPUnit\Framework\TestCase;

/**
 * With nothing stored, Name and links shows what Nextcloud's own form shows (#2519).
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
 */
class AdminFormServicesCoreDefaultsTest extends TestCase {

	/**
	 * The services, with or without Nextcloud's defaults.
	 *
	 * @param Defaults|null $defaults Nextcloud's defaults.
	 *
	 * @return AdminFormServices The services.
	 */
	private function services(?Defaults $defaults): AdminFormServices {
		return new AdminFormServices(
			tokenSets: $this->createMock(originalClassName: TokenSetService::class),
			emailTheming: $this->createMock(originalClassName: EmailThemingService::class),
			previews: $this->createMock(originalClassName: ThemePreviewService::class),
			designSystems: $this->createMock(originalClassName: DesignSystemService::class),
			defaults: $defaults
		);
	}//end services()

	/**
	 * The name, slogan and web link come from Nextcloud's defaults, the slogan unescaped.
	 *
	 * @return void
	 */
	public function testReadsNextcloudsNameSloganAndWebLink(): void {
		$defaults = $this->createMock(originalClassName: Defaults::class);
		$defaults->method('getName')->willReturn('Nextcloud');
		$defaults->method('getSlogan')->willReturn('a safe home for all your data &amp; more');
		$defaults->method('getBaseUrl')->willReturn('https://nextcloud.com');

		$this->assertSame(
			expected: ['name' => 'Nextcloud', 'slogan' => 'a safe home for all your data & more', 'url' => 'https://nextcloud.com'],
			actual: $this->services(defaults: $defaults)->coreDefaults()
		);
	}//end testReadsNextcloudsNameSloganAndWebLink()

	/**
	 * Without Nextcloud's defaults the placeholders stay empty.
	 *
	 * @return void
	 */
	public function testIsEmptyWithoutDefaults(): void {
		$this->assertSame(
			expected: ['name' => '', 'slogan' => '', 'url' => ''],
			actual: $this->services(defaults: null)->coreDefaults()
		);
	}//end testIsEmptyWithoutDefaults()

	/**
	 * The template shows them as the placeholders of Name, Web link and Slogan, under Nextcloud's labels.
	 *
	 * @return void
	 */
	public function testTemplateUsesThemAsPlaceholdersUnderNextcloudsLabels(): void {
		$template = (string)file_get_contents(__DIR__ . '/../../../templates/settings/admin.php');

		$this->assertStringContainsString(needle: "\$l->t('Name'), \$l->t('In the title of every page and in email'), \$coreDefaults['name']", haystack: $template);
		$this->assertStringContainsString(needle: "\$l->t('Web link')", haystack: $template);
		$this->assertStringContainsString(needle: "\$coreDefaults['url']", haystack: $template);
		$this->assertStringContainsString(needle: "\$coreDefaults['slogan']", haystack: $template);
		$this->assertStringContainsString(needle: "\$l->t('Privacy policy link')", haystack: $template);
		$this->assertStringContainsString(needle: "\$l->t('Legal notice link')", haystack: $template);
		$this->assertStringContainsString(needle: "\$l->t('At the bottom of the login page, next to the privacy policy link')", haystack: $template);
	}//end testTemplateUsesThemAsPlaceholdersUnderNextcloudsLabels()

	/**
	 * Without the dark logo service the form shows the set's own dark logo and nothing chosen;
	 * with it, the stored mode, the set's file for the given set and the uploaded asset.
	 *
	 * @return void
	 */
	public function testDarkLogoParamsComeFromTheDarkLogoService(): void {
		$this->assertSame(
			expected: ['mode' => 'set', 'setFile' => null, 'asset' => null],
			actual: $this->services(defaults: null)->darkLogoParams(tokenSet: 'utrecht')
		);

		$darkLogo = $this->createMock(originalClassName: DarkLogoService::class);
		$darkLogo->method('getMode')->willReturn('upload');
		$darkLogo->expects($this->once())->method('setFile')->with('utrecht')->willReturn('img/utrecht-dark.svg');
		$darkLogo->method('getAsset')->willReturn(['mime' => 'image/png', 'size' => 10, 'uploadedAt' => 1, 'name' => 'dark.png']);
		$services = new AdminFormServices(
			tokenSets: $this->createMock(originalClassName: TokenSetService::class),
			emailTheming: $this->createMock(originalClassName: EmailThemingService::class),
			previews: $this->createMock(originalClassName: ThemePreviewService::class),
			designSystems: $this->createMock(originalClassName: DesignSystemService::class),
			darkLogo: $darkLogo
		);

		$this->assertSame(
			expected: ['mode' => 'upload', 'setFile' => 'img/utrecht-dark.svg', 'asset' => ['mime' => 'image/png', 'size' => 10, 'uploadedAt' => 1, 'name' => 'dark.png']],
			actual: $services->darkLogoParams(tokenSet: 'utrecht')
		);
	}//end testDarkLogoParamsComeFromTheDarkLogoService()
}//end class
