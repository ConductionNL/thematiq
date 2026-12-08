<?php

/**
 * Unit tests for CssInjectionService's real emit seams.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssInjectionService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use ReflectionClass;

/**
 * The three side-effecting seams the other CssInjectionService tests mock away
 * hand their arguments to `\OCP\Util` unchanged.
 */
#[CoversClass(CssInjectionService::class)]
class CssInjectionServiceEmitTest extends TestCase {

	/**
	 * The service, built without its collaborators: the seams use none.
	 *
	 * @var CssInjectionService
	 */
	private CssInjectionService $service;

	/**
	 * Load the recording `\OC_Util` double and reset it.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		if (class_exists('OC_Util', false) === false) {
			require_once __DIR__ . '/../../doubles/OC_Util.php';
		}

		if (defined('OC_Util::THEMATIQ_TEST_DOUBLE') === false) {
			$this->markTestSkipped('A server provides the real OC_Util.');
		}

		\OC_Util::$styles = [];
		\OC_Util::$headers = [];
		$this->service = (new ReflectionClass(CssInjectionService::class))->newInstanceWithoutConstructor();
	}//end setUp()

	/**
	 * Call a protected seam.
	 *
	 * @param string $method The seam.
	 * @param array<string, mixed> $args The named arguments.
	 *
	 * @return void
	 */
	private function call(string $method, array $args): void {
		(new ReflectionClass(CssInjectionService::class))->getMethod($method)->invokeArgs($this->service, $args);
	}//end call()

	/**
	 * An inline style with an id carries it as its element id.
	 *
	 * @return void
	 */
	public function testInlineStyleWithId(): void {
		$this->call(method: 'emitInlineStyle', args: ['css' => ':root{--a:1}', 'id' => 'thematiq-x']);

		$this->assertSame(
			expected: [['tag' => 'style', 'attributes' => ['id' => 'thematiq-x'], 'text' => ':root{--a:1}']],
			actual: \OC_Util::$headers
		);
	}//end testInlineStyleWithId()

	/**
	 * An inline style without an id, or with an empty one, has no attributes.
	 *
	 * @return void
	 */
	public function testInlineStyleWithoutId(): void {
		$this->call(method: 'emitInlineStyle', args: ['css' => 'a{}']);
		$this->call(method: 'emitInlineStyle', args: ['css' => 'b{}', 'id' => '']);

		$this->assertSame(
			expected: [
				['tag' => 'style', 'attributes' => [], 'text' => 'a{}'],
				['tag' => 'style', 'attributes' => [], 'text' => 'b{}'],
			],
			actual: \OC_Util::$headers
		);
	}//end testInlineStyleWithoutId()

	/**
	 * A static stylesheet is registered under this app.
	 *
	 * @return void
	 */
	public function testEmitStyle(): void {
		$this->call(method: 'emitStyle', args: ['file' => 'overrides']);

		$this->assertSame(expected: [['thematiq', 'overrides', false]], actual: \OC_Util::$styles);
		$this->assertSame(expected: [], actual: \OC_Util::$headers);
	}//end testEmitStyle()

	/**
	 * A route-served stylesheet becomes a stylesheet link.
	 *
	 * @return void
	 */
	public function testEmitStylesheetLink(): void {
		$this->call(method: 'emitStylesheetLink', args: ['url' => '/apps/thematiq/fonts.css?v=3']);

		$this->assertSame(
			expected: [['tag' => 'link', 'attributes' => ['rel' => 'stylesheet', 'href' => '/apps/thematiq/fonts.css?v=3'], 'text' => null]],
			actual: \OC_Util::$headers
		);
	}//end testEmitStylesheetLink()
}//end class
