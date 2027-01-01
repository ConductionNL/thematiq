<?php

/**
 * Unit tests for TokenSetChain and the order TokenSetLayers emits a chain in.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-inheritance/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\LogoLayerService;
use OCA\Thematiq\Service\TokenSetChain;
use OCA\Thematiq\Service\TokenSetLayerEntries;
use OCA\Thematiq\Service\TokenSetLayers;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A set that extends another is emitted parent first, child last.
 *
 * @spec openspec/specs/token-set-inheritance/spec.md
 */
#[CoversClass(TokenSetChain::class)]
#[CoversClass(TokenSetLayers::class)]
final class TokenSetChainTest extends TestCase {

	/**
	 * The manifest entries by id.
	 *
	 * @var array<string, array<string, mixed>>
	 */
	private array $meta = [];

	/**
	 * The sets with a generated dark file.
	 *
	 * @var array<int, string>
	 */
	private array $dark = [];

	/**
	 * The sets with a token-overrides file.
	 *
	 * @var array<int, string>
	 */
	private array $overrides = [];

	/**
	 * The sets that ship a logo.
	 *
	 * @var array<int, string>
	 */
	private array $logos = [];

	/**
	 * A temp app directory.
	 *
	 * @var string
	 */
	private string $appDir = '';

	/**
	 * Reset the fixtures.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->meta = [];
		$this->dark = [];
		$this->overrides = [];
		$this->logos = [];
		$this->appDir = sys_get_temp_dir() . '/thematiq-chain-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css/token-overrides', 0777, true);
	}//end setUp()

	/**
	 * Remove the temp directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appDir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * Build the design system service double.
	 *
	 * @return DesignSystemService
	 */
	private function designSystems(): DesignSystemService {
		$service = $this->createMock(DesignSystemService::class);
		$service->method('getTokenSetMeta')->willReturnCallback(fn (string $id): array => ($this->meta[$id] ?? []));
		$service->method('hasGeneratedDarkVariant')->willReturnCallback(fn (string $id): bool => in_array($id, $this->dark, true));
		$service->method('getDesignSystem')->willReturn(['stylesheets' => ['systems/x/defaults']]);
		return $service;
	}//end designSystems()

	/**
	 * The layers of a set, as `layer:file` strings.
	 *
	 * @param string $set The set id.
	 *
	 * @return array<int, string>
	 */
	private function layersOf(string $set): array {
		foreach ($this->overrides as $id) {
			file_put_contents($this->appDir . '/css/token-overrides/' . $id . '.css', ':root{}');
		}

		$logo = $this->createMock(LogoLayerService::class);
		$logo->method('shippedLogo')->willReturnCallback(fn (string $n): ?string => (in_array($n, $this->logos, true) ? 'img/logos/' . $n . '.svg' : null));
		$logo->method('layer')->willReturnCallback(fn (string $n): array => ['layer' => 'logo', 'kind' => 'inline', 'css' => $n, 'id' => 'l']);
		$logo->method('darkLayers')->willReturnCallback(fn (string $n): array => (in_array($n, $this->logos, true) ? [['layer' => 'dark-logo-url', 'kind' => 'inline', 'css' => $n, 'id' => 'd']] : []));

		$entries = $this->createMock(TokenSetLayerEntries::class);
		$entries->method('file')->willReturnCallback(fn (string $l, string $f): array => ['layer' => $l, 'kind' => 'file', 'file' => $f]);
		$entries->method('stockTokens')->willReturn(null);
		$entries->method('internalScopes')->willReturn([]);

		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn ($a, $k, $d) => $d);

		$dir = $this->appDir;
		$layers = new class($this->designSystems(), $config, $logo, $entries, $dir) extends TokenSetLayers {
			public function __construct(
				DesignSystemService $d,
				IConfig $c,
				LogoLayerService $l,
				TokenSetLayerEntries $e,
				private string $dir,
			) {
				parent::__construct(designSystemService: $d, config: $c, logoLayer: $l, entries: $e);
			}

			protected function appPath(): string {
				return $this->dir;
			}
		};

		$out = [];
		foreach ($layers->forSet('x', $set) as $entry) {
			$out[] = $entry['layer'] . ':' . ($entry['file'] ?? $entry['css'] ?? '');
		}

		return array_values(array_filter($out, fn (string $e): bool => str_starts_with($e, 'tokens:') || str_starts_with($e, 'token-overrides:') || str_starts_with($e, 'dark-variant:') || str_starts_with($e, 'logo:') || str_starts_with($e, 'dark-logo-url:')));
	}//end layersOf()

	/**
	 * A set without a parent is its own chain.
	 *
	 * @return void
	 */
	public function testSetWithoutParentIsItsOwnChain(): void {
		$this->meta = ['a' => []];
		$this->assertSame(['a'], (new TokenSetChain($this->designSystems()))->members('a'));
	}//end testSetWithoutParentIsItsOwnChain()

	/**
	 * A three level chain is root first.
	 *
	 * @return void
	 */
	public function testThreeLevelChainIsRootFirst(): void {
		$this->meta = ['c' => ['extends' => 'b'], 'b' => ['extends' => 'a'], 'a' => ['id' => 'a']];
		$chain = new TokenSetChain($this->designSystems());
		$this->assertSame(['a', 'b', 'c'], $chain->members('c'));
		$this->assertSame(['b', 'a'], $chain->ancestors('c'));
	}//end testThreeLevelChainIsRootFirst()

	/**
	 * A cycle ends the chain instead of looping.
	 *
	 * @return void
	 */
	public function testCycleIsCutOff(): void {
		$this->meta = ['a' => ['extends' => 'b'], 'b' => ['extends' => 'a'], 'c' => ['extends' => 'c']];
		$chain = new TokenSetChain($this->designSystems());
		$this->assertSame(['a', 'b'], $chain->members('b'));
		$this->assertSame(['c'], $chain->members('c'));
	}//end testCycleIsCutOff()

	/**
	 * The chain holds at most four ancestors, and an unknown parent is ignored.
	 *
	 * @return void
	 */
	public function testDepthIsCappedAndUnknownParentIgnored(): void {
		$this->meta = ['s6' => ['extends' => 's5'], 's5' => ['extends' => 's4'], 's4' => ['extends' => 's3'], 's3' => ['extends' => 's2'], 's2' => ['extends' => 's1'], 's1' => ['extends' => 'x'], 'lonely' => ['extends' => 'nope']];
		$chain = new TokenSetChain($this->designSystems());
		$this->assertSame(['s2', 's3', 's4', 's5', 's6'], $chain->members('s6'));
		$this->assertSame(['lonely'], $chain->members('lonely'));
	}//end testDepthIsCappedAndUnknownParentIgnored()

	/**
	 * Tokens, overrides and dark files are emitted parent before child.
	 *
	 * @return void
	 * @spec openspec/specs/dark-mode/spec.md#scenario-default-is-enabled
	 */
	public function testLayersAreEmittedParentFirst(): void {
		$this->meta = ['c' => ['extends' => 'b'], 'b' => ['extends' => 'a'], 'a' => ['id' => 'a']];
		$this->overrides = ['a', 'c'];
		$this->dark = ['a', 'b', 'c'];
		$this->assertSame(
			[
				'tokens:tokens/a', 'tokens:tokens/b', 'tokens:tokens/c',
				'logo:c',
				'token-overrides:token-overrides/a', 'token-overrides:token-overrides/c',
				'dark-variant:tokens/dark/a', 'dark-variant:tokens/dark/b', 'dark-variant:tokens/dark/c',
			],
			$this->layersOf('c')
		);
	}//end testLayersAreEmittedParentFirst()

	/**
	 * The logo comes from the nearest set that ships one, dark logo included.
	 *
	 * @return void
	 */
	public function testLogoComesFromNearestSetThatShipsOne(): void {
		$this->meta = ['c' => ['extends' => 'b'], 'b' => ['extends' => 'a'], 'a' => ['id' => 'a']];
		$this->logos = ['a'];
		$this->dark = ['a'];
		$this->assertSame(
			['tokens:tokens/a', 'tokens:tokens/b', 'tokens:tokens/c', 'logo:a', 'dark-variant:tokens/dark/a', 'dark-logo-url:a'],
			$this->layersOf('c')
		);
	}//end testLogoComesFromNearestSetThatShipsOne()

	/**
	 * A set without a parent keeps exactly the layers it had.
	 *
	 * @return void
	 * @spec openspec/specs/dark-mode/spec.md#scenario-missing-dark-file-degrades-silently
	 */
	public function testSetWithoutParentIsUnchanged(): void {
		$this->meta = ['a' => ['id' => 'a']];
		$this->overrides = ['a'];
		$this->assertSame(['tokens:tokens/a', 'logo:a', 'token-overrides:token-overrides/a'], $this->layersOf('a'));
	}//end testSetWithoutParentIsUnchanged()
}//end class
