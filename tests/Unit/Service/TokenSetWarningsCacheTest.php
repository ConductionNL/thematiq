<?php

/**
 * Unit tests for the local cache of a shipped token set's audit warnings.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-incomplete-sets-are-surfaced-in-the-admin-dropdown
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ListedTokenSet;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetWarningsCache;
use OCP\App\IAppManager;
use OCP\ICache;
use PHPUnit\Framework\TestCase;

/**
 * The key changes with the app version, the set's CSS, design system, theming and metadata; the warnings are
 * stored under it for an hour.
 */
class TokenSetWarningsCacheTest extends TestCase {

	/**
	 * The app directory holding css/tokens/alpha.css.
	 *
	 * @var string
	 */
	private string $appPath;

	/**
	 * The app version the app manager reports.
	 *
	 * @var string
	 */
	private string $version = '1.0.0';

	/**
	 * Create an app directory with one set file.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->appPath = sys_get_temp_dir() . '/thematiq-warnings-cache-' . bin2hex(random_bytes(6));
		mkdir($this->appPath . '/css/tokens', 0777, true);
		file_put_contents($this->appPath . '/css/tokens/alpha.css', ':root { --a: 1; }');
	}//end setUp()

	/**
	 * Remove the app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->appPath . '/css/tokens/alpha.css');
		@rmdir($this->appPath . '/css/tokens');
		@rmdir($this->appPath . '/css');
		@rmdir($this->appPath);
	}//end tearDown()

	/**
	 * A cache over a cache mock and an app manager that reports $this->version.
	 *
	 * @param ICache $cache The local cache.
	 *
	 * @return TokenSetWarningsCache
	 */
	private function warningsCache(ICache $cache): TokenSetWarningsCache {
		$appManager = $this->createStub(type: IAppManager::class);
		$appManager->method(constraint: 'getAppVersion')->willReturnCallback(callback: fn (): string => $this->version);

		return new TokenSetWarningsCache(setFiles: new TokenSetFiles(appManager: $appManager), cache: $cache);
	}//end warningsCache()

	/**
	 * A listed set over the app directory.
	 *
	 * @param string $id The set id.
	 * @param array<string, mixed> $meta The metadata.
	 * @param array<string, mixed> $entry The catalogue entry.
	 *
	 * @return ListedTokenSet
	 */
	private function set(string $id = 'alpha', array $meta = ['label' => 'Alpha'], array $entry = ['design_system' => 'nldesign']): ListedTokenSet {
		return new ListedTokenSet(id: $id, appPath: $this->appPath, meta: $meta, entry: $entry);
	}//end set()

	/**
	 * The key starts with the set id and is the same for the same inputs.
	 *
	 * @return void
	 */
	public function testTheKeyIsStableForTheSameInputs(): void {
		$cache = $this->warningsCache(cache: $this->createStub(type: ICache::class));

		$key = $cache->key(set: $this->set());

		$this->assertStringStartsWith(prefix: 'alpha-', string: $key);
		$this->assertSame(expected: $key, actual: $cache->key(set: $this->set()));
		$this->assertNotSame(expected: $key, actual: $cache->key(set: $this->set(id: 'beta')));
	}//end testTheKeyIsStableForTheSameInputs()

	/**
	 * A new app version, a design system, theming or metadata change moves the key.
	 *
	 * @return void
	 */
	public function testTheKeyMovesWithEveryInput(): void {
		$cache = $this->warningsCache(cache: $this->createStub(type: ICache::class));
		$key = $cache->key(set: $this->set());

		$this->assertNotSame(expected: $key, actual: $cache->key(set: $this->set(entry: ['design_system' => 'lasuite'])), message: 'design system');
		$this->assertNotSame(
			expected: $key,
			actual: $cache->key(set: $this->set(entry: ['design_system' => 'nldesign', 'theming' => ['color' => '#112233']])),
			message: 'theming'
		);
		$this->assertNotSame(expected: $key, actual: $cache->key(set: $this->set(meta: ['label' => 'Other'])), message: 'metadata');

		$this->version = '1.0.1';
		$this->assertNotSame(expected: $key, actual: $cache->key(set: $this->set()), message: 'app version');
	}//end testTheKeyMovesWithEveryInput()

	/**
	 * Editing the set's own CSS moves the key, so stale warnings are not served.
	 *
	 * @return void
	 */
	public function testTheKeyMovesWhenTheSetCssChanges(): void {
		$cache = $this->warningsCache(cache: $this->createStub(type: ICache::class));
		$key = $cache->key(set: $this->set());

		file_put_contents($this->appPath . '/css/tokens/alpha.css', ':root { --a: 1; --b: 2; --c: 3; }');

		$this->assertNotSame(expected: $key, actual: $cache->key(set: $this->set()));
	}//end testTheKeyMovesWhenTheSetCssChanges()

	/**
	 * A set without a CSS file still gets a key, and it differs from the one with a file.
	 *
	 * @return void
	 */
	public function testASetWithoutCssStillHasAKey(): void {
		$cache = $this->warningsCache(cache: $this->createStub(type: ICache::class));
		$withFile = $cache->key(set: $this->set());

		$missing = $cache->key(set: $this->set(id: 'ghost'));

		$this->assertStringStartsWith(prefix: 'ghost-', string: $missing);
		$this->assertNotSame(expected: $withFile, actual: $missing);
	}//end testASetWithoutCssStillHasAKey()

	/**
	 * Warnings are stored under the key for an hour and read back from it.
	 *
	 * @return void
	 */
	public function testWarningsAreStoredForAnHourAndReadBack(): void {
		$stored = ['sets' => []];
		$cache = $this->createMock(type: ICache::class);
		$cache->expects(matcher: $this->once())->method(constraint: 'set')->willReturnCallback(callback: 
			function (string $key, mixed $value, int $ttl = 0) use (&$stored): bool {
				$stored = [$key, $value, $ttl];

				return true;
			}
		);
		$cache->expects(matcher: $this->once())->method(constraint: 'get')->with('alpha-k')->willReturn(value: ['w1']);
		$warnings = $this->warningsCache(cache: $cache);

		$warnings->put(key: 'alpha-k', warnings: ['w1']);

		$this->assertSame(expected: ['alpha-k', ['w1'], 3600], actual: $stored);
		$this->assertSame(expected: ['w1'], actual: $warnings->get(key: 'alpha-k'));
	}//end testWarningsAreStoredForAnHourAndReadBack()
}//end class
