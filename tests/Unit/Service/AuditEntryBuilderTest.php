<?php

/**
 * Unit tests for the audit entry builder.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AuditEntryBuilder;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Entries carry a UTC stamp, summarised values and a token set version.
 */
class AuditEntryBuilderTest extends TestCase {

	/**
	 * Build the builder at a fixed time and installed version.
	 *
	 * @return AuditEntryBuilder
	 */
	private function builder(): AuditEntryBuilder {
		$time = $this->createMock(ITimeFactory::class);
		$time->method('getTime')->willReturn(1767225600);
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturn('1.2.3');
		return new AuditEntryBuilder($time, $config);
	}//end builder()

	/**
	 * The head comes after the timestamp and the version falls back to the install.
	 *
	 * @return void
	 */
	public function testStampHeadAndInstalledVersion(): void {
		$entry = $this->builder()->build(['action' => 'set'], []);
		self::assertSame('2026-01-01T00:00:00Z', $entry['ts']);
		self::assertSame('set', $entry['action']);
		self::assertSame('1.2.3', $entry['tokenSetVersion']);
		self::assertNull($entry['old']);
		self::assertNull($entry['new']);
	}//end testStampHeadAndInstalledVersion()

	/**
	 * A context version wins and a content hash is appended.
	 *
	 * @return void
	 */
	public function testContextVersionAndContentHash(): void {
		$entry = $this->builder()->build([], ['tokenSetVersion' => '9.9.9', 'contentHash' => 'abc']);
		self::assertSame('9.9.9+abc', $entry['tokenSetVersion']);
		self::assertSame('1.2.3+def', $this->builder()->build([], ['tokenSetVersion' => '', 'contentHash' => 'def'])['tokenSetVersion']);
	}//end testContextVersionAndContentHash()

	/**
	 * CSS values are hashed, arrays counted and others kept.
	 *
	 * @return void
	 */
	public function testValueSummaries(): void {
		$css   = 'a{color:red}';
		$entry = $this->builder()->build([], ['old' => $css, 'oldIsCss' => true, 'new' => ['x', 'y'], 'extra' => 'kept']);
		self::assertSame(['hash' => 'sha256:' . substr(hash('sha256', $css), 0, 12), 'bytes' => strlen($css)], $entry['old']);
		self::assertSame(['count' => 2], $entry['new']);
		self::assertSame('kept', $entry['extra']);
		self::assertArrayNotHasKey('oldIsCss', $entry);
		self::assertArrayNotHasKey('changed', $entry);
		self::assertSame('plain', $this->builder()->build([], ['new' => 'plain'])['new']);
	}//end testValueSummaries()

	/**
	 * Two plain arrays also list which keys changed.
	 *
	 * @return void
	 */
	public function testChangedKeysForTwoArrays(): void {
		$entry = $this->builder()->build([], ['old' => ['a' => 1, 'b' => 2], 'new' => ['a' => 1, 'b' => 3]]);
		self::assertSame(['b'], $entry['changed']);
		$css = $this->builder()->build([], ['old' => ['a' => 1], 'new' => ['a' => 2], 'newIsCss' => true]);
		self::assertArrayNotHasKey('changed', $css);
	}//end testChangedKeysForTwoArrays()
}//end class
