<?php

/**
 * Tests for the value shapes DtcgColourSerializer refuses.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ColorSpaceConverter;
use OCA\Thematiq\Service\DtcgColourSerializer;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * A colour that is neither text nor an object, or an object without a usable hex, is refused.
 */
#[CoversClass(DtcgColourSerializer::class)]
#[UsesClass(ColorSpaceConverter::class)]
final class DtcgColourSerializerShapeTest extends TestCase {

	/**
	 * A number, or an sRGB object with neither three components nor a hex, has an unsupported shape.
	 *
	 * @return void
	 */
	public function testUnsupportedShapesAreRefused(): void {
		$serializer = new DtcgColourSerializer(colorSpaces: new ColorSpaceConverter());
		$refused = ['ok' => false, 'reason' => 'unsupported-value-shape'];

		$this->assertSame(expected: $refused, actual: $serializer->serializeColor(value: 42));
		$this->assertSame(expected: $refused, actual: $serializer->serializeColor(value: ['colorSpace' => 'srgb', 'components' => [1, 0]]));
		$this->assertSame(expected: ['ok' => true, 'value' => '#ff0000'], actual: $serializer->serializeColor(value: ' #ff0000 '));
	}//end testUnsupportedShapesAreRefused()
}//end class
