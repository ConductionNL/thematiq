<?php

/**
 * An internal token nobody set leaves its component as Nextcloud styles it.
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
 *
 * @spec openspec/specs/component-tokens/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\InternalScopesService;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\TokenRegistry;
use OCA\Thematiq\Service\TokenSetWear;
use OCP\App\IAppManager;
use OCP\ITempManager;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

/**
 * The internal scopes declare a component's own variable only when its
 * `--nldesign-nc-*` token has a value, and no shipped stylesheet declares
 * those variables either. So with the token unset the component keeps
 * Nextcloud's value, or the fallback it reads in its own `var()`.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */
class InternalScopesUnsetTokenTest extends TestCase {

	/**
	 * The temp dir.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * The runtime store.
	 *
	 * @var DirectoryRuntimeFileStore
	 */
	private DirectoryRuntimeFileStore $store;

	/**
	 * The service under test.
	 *
	 * @var InternalScopesService
	 */
	private InternalScopesService $service;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->dir = sys_get_temp_dir() . '/thematiq-internal-unset-' . bin2hex(random_bytes(4));
		mkdir($this->dir . '/app', 0777, true);
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->dir . '/app');
		$this->store = new DirectoryRuntimeFileStore(root: $this->dir . '/store');
		$locator = new RuntimeFileLocator(
			appManager: $appManager,
			store: $this->store,
			urlGenerator: $this->createMock(type: IURLGenerator::class),
			tempManager: $this->createMock(type: ITempManager::class)
		);
		$this->service = new InternalScopesService(files: $locator);
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->dir));
		parent::tearDown();
	}//end tearDown()

	/**
	 * A set that gives other internal tokens a value but no `--nldesign-nc-hljs-*`
	 * one emits no `--hljs-*` declaration, and no shipped stylesheet declares one,
	 * so every syntax colour in the Text app stays Nextcloud's own.
	 *
	 * @return void
	 * @spec openspec/specs/component-tokens/spec.md#scenario-code-highlighting-with-no-tokens-set
	 */
	public function testCodeHighlightingWithNoTokensSetKeepsNextcloudsColours(): void {
		$hljs = array_filter(
			array: array_keys(TokenRegistry::getInternalTokens()),
			callback: static fn (string $name): bool => str_starts_with($name, '--nldesign-nc-hljs-')
		);
		$this->assertGreaterThan(minimum: 5, actual: count($hljs), message: 'the registry offers the code-highlighting tokens');

		$this->store->write(
			'css/tokens/custom-test.css',
			":root {\n\t--nldesign-color-primary: #154273;\n\t--nldesign-nc-dp-hover-color: #e8eef5;\n}\n"
		);
		$css = $this->service->forSet(tokenSet: 'custom-test', wear: new TokenSetWear(designSystemId: 'nldesign', withDark: true));

		$this->assertStringContainsString(needle: '--dp-hover-color: var(--nldesign-nc-dp-hover-color);', haystack: $css);
		$this->assertStringNotContainsString(needle: '--hljs-', haystack: $css);
		$this->assertSame(expected: [], actual: $this->shippedDeclarations(pattern: '/^\s*(--hljs-[\w-]+)\s*:/m'));
	}//end testCodeHighlightingWithNoTokensSetKeepsNextcloudsColours()

	/**
	 * A media-player slot nobody declares: thematiq emits no declaration of
	 * `--plyr-audio-control-background-hover`, so the player's own `var()`
	 * fallback paints the hovered control.
	 *
	 * @return void
	 * @spec openspec/specs/component-tokens/spec.md#scenario-a-slot-with-no-token-set-uses-the-components-fallback
	 */
	public function testAMediaSlotWithNoTokenSetIsLeftToThePlayersFallback(): void {
		$entry = TokenRegistry::getInternalTokens()['--nldesign-nc-plyr-audio-control-background-hover'];
		$this->assertSame(expected: '--plyr-audio-control-background-hover', actual: $entry['variable']);
		$this->assertSame(expected: 'slot', actual: $entry['class'], message: 'a slot: the player reads it with its own fallback');

		$this->store->write(
			'css/tokens/custom-test.css',
			":root {\n\t--nldesign-nc-dp-hover-color: #e8eef5;\n}\n"
		);
		$this->store->write('css/custom-overrides.css', ":root {\n\t--nldesign-cn-kpi-accent: #24578f !important;\n}\n");
		$css = $this->service->forSet(tokenSet: 'custom-test', wear: new TokenSetWear(designSystemId: 'nldesign', withDark: true));

		$this->assertNotSame(expected: '', actual: $css, message: 'the other tokens do produce rules');
		$this->assertStringNotContainsString(needle: '--plyr-audio-control-background-hover', haystack: $css);
		$this->assertSame(
			expected: [],
			actual: $this->shippedDeclarations(pattern: '/^\s*(--plyr-audio-control-background-hover)\s*:/m')
		);
	}//end testAMediaSlotWithNoTokenSetIsLeftToThePlayersFallback()

	/**
	 * Declarations matching a pattern in the app's shipped stylesheets.
	 *
	 * @param string $pattern The regex; group 1 is the declared name.
	 *
	 * @return list<string> File: name pairs.
	 */
	private function shippedDeclarations(string $pattern): array {
		$root = dirname(__DIR__, 3) . '/css';
		$found = [];
		$files = new RecursiveIteratorIterator(iterator: new RecursiveDirectoryIterator(directory: $root));
		foreach ($files as $file) {
			if ($file->isFile() === false || str_ends_with($file->getFilename(), '.css') === false) {
				continue;
			}

			if (preg_match_all(pattern: $pattern, subject: (string)file_get_contents($file->getPathname()), matches: $matches) > 0) {
				foreach ($matches[1] as $name) {
					$found[] = substr($file->getPathname(), strlen($root) + 1) . ': ' . $name;
				}
			}
		}

		return $found;
	}//end shippedDeclarations()
}//end class
