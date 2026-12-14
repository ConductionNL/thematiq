<?php

/**
 * ConfigBundleChanges: a section's count compares values by content, not by shape or key order.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/config-portability/spec.md#requirement-the-panel-previews-an-upload-before-it-applies
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ConfigBundleChanges;
use OCA\Thematiq\Service\ConfigBundleTokenSources;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use ReflectionClass;

/**
 * A decoded JSON object and the array it came from are the same value.
 */
#[CoversClass(ConfigBundleChanges::class)]
final class ConfigBundleChangesCanonicalTest extends TestCase {

	/**
	 * Count one section, as `list()` does for each.
	 *
	 * @param array<array-key, mixed> $before The values as they are.
	 * @param array<array-key, mixed> $after The values the bundle writes.
	 *
	 * @return array<string, mixed>|null The change.
	 */
	private function counted(array $before, array $after): ?array {
		// The count reads no token source; the collaborator is only carried.
		$sources = (new ReflectionClass(ConfigBundleTokenSources::class))->newInstanceWithoutConstructor();
		$changes = new ConfigBundleChanges(tokenSources: $sources);

		return (new ReflectionClass(ConfigBundleChanges::class))->getMethod('counted')->invoke($changes, 'emailFooter', $before, $after);
	}//end counted()

	/**
	 * An object with the same properties, in another order, is no change; another value is one.
	 *
	 * @return void
	 */
	public function testAnObjectIsComparedByItsProperties(): void {
		$before = ['footer' => ['orgName' => 'Gemeente', 'privacyUrl' => 'https://p']];

		$this->assertNull(actual: $this->counted(before: $before, after: ['footer' => (object)['privacyUrl' => 'https://p', 'orgName' => 'Gemeente']]));
		$this->assertSame(
			expected: ['section' => 'emailFooter', 'added' => 0, 'changed' => 1, 'removed' => 0],
			actual: $this->counted(before: $before, after: ['footer' => (object)['orgName' => 'Andere', 'privacyUrl' => 'https://p']])
		);
	}//end testAnObjectIsComparedByItsProperties()
}//end class
