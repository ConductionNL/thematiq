<?php

/**
 * Unit test for the frankendesk-token-set scenario "Other sets keep their stack": only La Frankendesk
 * restates `--lasuite-font-family`, so every other set resolves it to the value in
 * css/systems/lasuite/fonts.css.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/frankendesk-token-set/spec.md#requirement-la-frankendesk-sets-every-la-suite-text-in-public-sans
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use PHPUnit\Framework\TestCase;

/**
 * The stylesheets are read as text, without their comments.
 */
class LasuiteFontStackTest extends TestCase {

	/**
	 * The app's root directory.
	 *
	 * @return string The path.
	 */
	private function root(): string {
		return \dirname(__DIR__, 2);
	}//end root()

	/**
	 * Every stylesheet under css/ that declares `--lasuite-font-family`, relative to css/.
	 *
	 * @return array<int, string> The files, sorted.
	 */
	private function declaringFiles(): array {
		$found = [];
		$files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($this->root() . '/css', \FilesystemIterator::SKIP_DOTS));
		foreach ($files as $file) {
			if ($file->getExtension() !== 'css') {
				continue;
			}

			$css = (string)preg_replace('#/\*.*?\*/#s', '', (string)file_get_contents($file->getPathname()));
			if (preg_match('/--lasuite-font-family\s*:/', $css) === 1) {
				$found[] = substr($file->getPathname(), strlen($this->root() . '/css/'));
			}
		}

		sort($found);

		return $found;
	}//end declaringFiles()

	/**
	 * Only the La Suite fonts layer and La Frankendesk's own files declare the variable.
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-keep-their-stack
	 */
	public function testOnlyFrankendeskRestatesTheLasuiteFontFamily(): void {
		$this->assertSame(
			expected: ['systems/lasuite/fonts.css', 'token-overrides/frankendesk.css', 'tokens/frankendesk.css'],
			actual: $this->declaringFiles()
		);

		$fonts = (string)file_get_contents($this->root() . '/css/systems/lasuite/fonts.css');
		$this->assertMatchesRegularExpression(pattern: '/--lasuite-font-family:\s*Marianne, Inter, sans-serif;/', string: $fonts);
	}//end testOnlyFrankendeskRestatesTheLasuiteFontFamily()

	/**
	 * No set extends La Frankendesk, so its files load for no other set.
	 *
	 * @return void
	 */
	public function testNoSetExtendsFrankendesk(): void {
		$sets = json_decode((string)file_get_contents($this->root() . '/token-sets.json'), true);
		$this->assertIsArray(actual: $sets);

		$children = [];
		foreach ($sets as $set) {
			if (($set['extends'] ?? null) === 'frankendesk') {
				$children[] = $set['id'];
			}
		}

		$this->assertSame(expected: [], actual: $children);
	}//end testNoSetExtendsFrankendesk()
}//end class
