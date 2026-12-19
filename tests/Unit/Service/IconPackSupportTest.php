<?php

/**
 * Unit tests for the icon pack helper.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\IconPackSupport;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Picks the icon pack override, the design system and safe icon names.
 */
class IconPackSupportTest extends TestCase {

	/**
	 * Build the helper with the stored icon_pack value.
	 *
	 * @param string $stored The stored value.
	 *
	 * @return IconPackSupport
	 */
	private function support(string $stored): IconPackSupport {
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturn($stored);
		return new IconPackSupport($config);
	}//end support()

	/**
	 * An override applies only when its folder exists inside the app.
	 *
	 * @return void
	 */
	public function testOverrideNeedsAnExistingSafeFolder(): void {
		$app = sys_get_temp_dir() . '/thematiq-icons-' . bin2hex(random_bytes(4));
		mkdir($app . '/img/icons/lucide', 0777, true);
		try {
			self::assertSame(['lucide'], $this->support(' lucide ')->override($app));
			self::assertSame([], $this->support('missing')->override($app));
			self::assertSame([], $this->support('')->override($app));
			self::assertSame([], $this->support('../icons/lucide')->override($app));
		} finally {
			rmdir($app . '/img/icons/lucide');
			rmdir($app . '/img/icons');
			rmdir($app . '/img');
			rmdir($app);
		}
	}//end testOverrideNeedsAnExistingSafeFolder()

	/**
	 * The design system defaults to nldesign.
	 *
	 * @return void
	 */
	public function testDesignSystemOf(): void {
		$support = $this->support('');
		self::assertSame('lasuite', $support->designSystemOf(['design_system' => 'lasuite']));
		self::assertSame('nldesign', $support->designSystemOf([]));
		self::assertSame('nldesign', $support->designSystemOf(['design_system' => '']));
		self::assertSame('nldesign', $support->designSystemOf(['design_system' => 7]));
	}//end testDesignSystemOf()

	/**
	 * A pack value normalises to a list of non-empty strings.
	 *
	 * @return void
	 */
	public function testNormalize(): void {
		$support = $this->support('');
		self::assertSame(['a'], $support->normalize('a'));
		self::assertSame(['a', 'b'], $support->normalize(['a', '', 3, 'b']));
		self::assertSame([], $support->normalize(''));
		self::assertSame([], $support->normalize(null));
	}//end testNormalize()

	/**
	 * Icon names with path tricks are refused.
	 *
	 * @return void
	 */
	public function testIsSafeIconName(): void {
		$support = $this->support('');
		self::assertTrue($support->isSafeIconName('arrow-left'));
		self::assertFalse($support->isSafeIconName(''));
		self::assertFalse($support->isSafeIconName('a/b'));
		self::assertFalse($support->isSafeIconName('a\\b'));
		self::assertFalse($support->isSafeIconName('..'));
	}//end testIsSafeIconName()
}//end class
