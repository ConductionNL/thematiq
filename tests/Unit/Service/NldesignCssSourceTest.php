<?php

/**
 * Nldesign CSS Source Test.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\NldesignCssSource;
use PHPUnit\Framework\TestCase;

/**
 * The CSS source reader behind the token-set vocabulary audit.
 */
class NldesignCssSourceTest extends TestCase {

	/**
	 * A commented-out name is not part of the vocabulary; var() reads and camelCase names are.
	 *
	 * @return void
	 */
	public function testNamesIgnoreCommentsAndKeepReadsAndCamelCase(): void {
		$css = "/* --nldesign-gone: red; */\n:root { --nldesign-color-primary: #000; color: var(--nldesign-tokenSetOrder-0); }";

		$this->assertSame(
			expected: ['--nldesign-color-primary', '--nldesign-tokenSetOrder-0'],
			actual: (new NldesignCssSource())->nldesignNames(css: $css)
		);
	}

	/**
	 * CSS without a --nldesign- name gives an empty list.
	 *
	 * @return void
	 */
	public function testNamesAreEmptyWithoutAnyNldesignName(): void {
		$this->assertSame(expected: [], actual: (new NldesignCssSource())->nldesignNames(css: 'a { color: red; }'));
	}

	/**
	 * Comments are stripped across lines.
	 *
	 * @return void
	 */
	public function testStripCommentsRemovesMultilineComments(): void {
		$this->assertSame(
			expected: "a{}\nb{}",
			actual: (new NldesignCssSource())->stripComments(css: "a{}/* x\ny */\nb{}")
		);
	}

	/**
	 * Reading is confined to the app root and an absent file reads as empty.
	 *
	 * @return void
	 */
	public function testReadReturnsContentsInsideTheRootAndEmptyOtherwise(): void {
		$root = sys_get_temp_dir() . '/nldcss-' . bin2hex(random_bytes(4));
		mkdir($root);
		file_put_contents($root . '/a.css', 'body{}');
		$reader = new NldesignCssSource();

		try {
			$this->assertSame(expected: 'body{}', actual: $reader->read(appPath: $root, filePath: $root . '/a.css'));
			$this->assertSame(expected: '', actual: $reader->read(appPath: $root, filePath: $root . '/missing.css'));
			$this->assertSame(expected: '', actual: $reader->read(appPath: $root, filePath: '/etc/hostname'));
		} finally {
			unlink($root . '/a.css');
			rmdir($root);
		}
	}
}
