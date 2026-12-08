<?php

/**
 * Thematiq Vocabulary Set Test.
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
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\VocabularySet;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The design system a manifest entry names.
 */
#[CoversClass(VocabularySet::class)]
class VocabularySetTest extends TestCase {

	/**
	 * A named design system is returned; none, or a non-string, falls back to nldesign.
	 *
	 * @return void
	 */
	public function testDesignSystem(): void {
		$this->assertSame(expected: 'utrecht', actual: (new VocabularySet(id: 'a', meta: ['design_system' => 'utrecht']))->designSystem());
		$this->assertSame(expected: 'nldesign', actual: (new VocabularySet(id: 'b', meta: []))->designSystem());
		$this->assertSame(expected: 'nldesign', actual: (new VocabularySet(id: 'c', meta: ['design_system' => ['x']]))->designSystem());
		$this->assertSame(expected: 'nldesign', actual: (new VocabularySet(id: 'd', meta: ['design_system' => 7]))->designSystem());
	}//end testDesignSystem()
}//end class
