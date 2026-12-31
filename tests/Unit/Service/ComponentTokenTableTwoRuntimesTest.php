<?php

/**
 * One component-token table feeds the editor and the scope stylesheet.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenRegistry;
use PHPUnit\Framework\TestCase;

/**
 * Every token in scripts/mapping/component-tokens.json is an editor row AND
 * is read by a scope rule in css/component-scopes.css, so a token cannot be
 * editable without a stylesheet that applies it.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */
class ComponentTokenTableTwoRuntimesTest extends TestCase {

	/**
	 * Each token of the mapping table is editable and applied by a scope rule.
	 *
	 * @return void
	 * @spec openspec/specs/component-tokens/spec.md#scenario-one-table-two-runtimes
	 */
	public function testEveryTableTokenIsEditableAndAppliedByAScopeRule(): void {
		$root = dirname(__DIR__, 3);
		$table = json_decode(
			(string)file_get_contents($root . '/scripts/mapping/component-tokens.json'),
			true
		);
		$scopes = (string)file_get_contents($root . '/css/component-scopes.css');
		$checked = 0;

		foreach ($table['components'] as $componentId => $component) {
			foreach (array_keys($component['tokens']) as $token) {
				$this->assertTrue(
					condition: TokenRegistry::isEditable(tokenName: $token),
					message: $token . ' is in the table but not editable in the admin panel'
				);
				$row = TokenRegistry::getComponentTokens()[$token];
				$this->assertSame(
					expected: $componentId,
					actual: $row['group'],
					message: $token . ' is grouped under its component'
				);

				// A scope rule applies it: it is read as the first argument of
				// a var(), redirecting the global the component consumes or,
				// for a token the layer paints itself, in its paint rule.
				$this->assertMatchesRegularExpression(
					pattern: '/var\(\s*' . preg_quote(str: $token, delimiter: '/') . '\s*[,)]/',
					string: $scopes,
					message: $token . ' is editable but no scope rule in css/component-scopes.css applies it'
				);
				$checked++;
			}
		}

		$this->assertGreaterThan(minimum: 20, actual: $checked);
	}//end testEveryTableTokenIsEditableAndAppliedByAScopeRule()
}//end class
