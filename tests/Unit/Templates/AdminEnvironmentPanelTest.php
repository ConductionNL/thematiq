<?php

/**
 * The Environment marker panel never says that no environment is set on a
 * server that has one.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/environment-marker/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Templates;

use PHPUnit\Framework\TestCase;

/**
 * Static guard on the Environment of this server card in
 * templates/settings/admin.php.
 *
 * @spec openspec/specs/environment-marker/spec.md#requirement-the-settings-page-shows-the-environment
 */
class AdminEnvironmentPanelTest extends TestCase {

	/**
	 * The "no environment" heading and sentence sit in the else branch of the
	 * environment check; the set branch words the box as an instruction, and
	 * the occ command shows in both.
	 *
	 * @spec openspec/specs/environment-marker/spec.md#requirement-the-settings-page-shows-the-environment
	 *
	 * @return void
	 */
	public function testTheNoEnvironmentTextOnlyShowsWithoutAnEnvironment(): void {
		$template = (string)file_get_contents(dirname(__DIR__, 3) . '/templates/settings/admin.php');

		$start = strpos($template, 'aria-labelledby="thematiq-environment-title"');
		$this->assertNotFalse(condition: $start);
		$card = substr($template, $start, (strpos($template, '</section>', $start) - $start));

		$condition = "<?php if (\$_['environment'] !== ''): ?>";
		$branch = '((?:(?!<\?php endif; \?>).)*?)';
		$pattern = '/' . preg_quote($condition, '/') . $branch . '<\?php else: \?>' . $branch . '<\?php endif; \?>/s';
		$this->assertSame(
			expected: 2,
			actual: preg_match_all($pattern, $card, $branches),
			message: 'The heading and the box text each depend on the environment.'
		);

		$set = implode('', $branches[1]);
		$unset = implode('', $branches[2]);
		$this->assertStringContainsString(needle: "'Change the environment'", haystack: $set);
		$this->assertStringContainsString(needle: "'To change the environment, set it in config.php with:'", haystack: $set);
		$this->assertStringNotContainsString(needle: 'No environment is set', haystack: $set);
		$this->assertStringContainsString(needle: "'If no environment is set'", haystack: $unset);
		$this->assertStringContainsString(
			needle: "'No environment is set, so no page is marked. Set the environment in config.php with:'",
			haystack: $unset
		);

		$outside = preg_replace($pattern, '', $card);
		$this->assertStringNotContainsString(needle: 'No environment is set', haystack: (string)$outside);
		$this->assertStringContainsString(needle: "\$_['environmentCommand']", haystack: (string)$outside, message: 'The occ command shows in both cases.');
	}//end testTheNoEnvironmentTextOnlyShowsWithoutAnEnvironment()
}//end class
