<?php

/**
 * The `nextcloud` set falls back to its shipped file, and says so in the log,
 * when the theming app is absent or reading the theme throws.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#the-theming-app-is-absent-or-fails
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\InternalScopesService;
use OCA\Thematiq\Service\LogoLayerService;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileLocator;
use OCA\Thematiq\Service\StockTokensService;
use OCA\Thematiq\Service\TokenSetLayerEntries;
use OCA\Thematiq\Service\TokenSetChain;
use OCA\Thematiq\Service\TokenSetLayers;
use OCA\Thematiq\Service\TokenSetPreviewService;
use OCA\Thematiq\Service\TokenSetWear;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Theming absent or failing: the shipped `css/tokens/nextcloud.css` is
 * loaded, and the failure is recorded in the log.
 *
 * @spec openspec/specs/nextcloud-variable-mapping/spec.md#the-theming-app-is-absent-or-fails
 */
#[CoversClass(StockTokensService::class)]
#[CoversClass(TokenSetLayerEntries::class)]
#[CoversClass(TokenSetLayers::class)]
#[UsesClass(TokenSetChain::class)]
#[UsesClass(TokenSetWear::class)]
final class StockTokensFallbackTest extends TestCase {

	/**
	 * A stock-tokens service whose theme lookup is the given callable.
	 *
	 * @param callable(): object $theme What `resolveTheme()` does.
	 * @param LoggerInterface $logger The logger the failure must reach.
	 *
	 * @return StockTokensService The system under test.
	 */
	private function service(callable $theme, LoggerInterface $logger): StockTokensService {
		$preview = $this->createMock(originalClassName: TokenSetPreviewService::class);
		$preview->method('getTokenSources')->willReturn(['--color-primary' => '--nldesign-color-primary']);

		$factory = $this->createMock(originalClassName: ICacheFactory::class);
		$factory->method('createDistributed')->willReturn($this->createMock(originalClassName: ICache::class));

		return new class($preview, $logger, $factory, $this->createMock(originalClassName: IConfig::class), $theme) extends StockTokensService {
			/**
			 * The theme lookup.
			 *
			 * @var callable(): object
			 */
			private $theme;

			/**
			 * Keep the lookup.
			 *
			 * @param TokenSetPreviewService $p The token sources.
			 * @param LoggerInterface $l The logger.
			 * @param ICacheFactory $f The cache factory.
			 * @param IConfig $c The config.
			 * @param callable(): object $theme The theme lookup.
			 */
			public function __construct(TokenSetPreviewService $p, LoggerInterface $l, ICacheFactory $f, IConfig $c, callable $theme) {
				parent::__construct(sources: $p, logger: $l, cacheFactory: $f, config: $c);
				$this->theme = $theme;
			}

			/**
			 * The theming app's default theme, from the test.
			 *
			 * @return object The theme.
			 */
			protected function resolveTheme(): object {
				return ($this->theme)();
			}
		};
	}//end service()

	/**
	 * A logger that must be told once that the shipped file is used.
	 *
	 * @return LoggerInterface The logger double.
	 */
	private function loggerExpectingTheFallback(): LoggerInterface {
		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logger->expects($this->once())
			->method('debug')
			->with(
				$this->stringContains(string: 'falls back to its shipped file'),
				$this->callback(callback: fn (array $context): bool => ($context['exception'] ?? null) instanceof \Throwable)
			);

		return $logger;
	}//end loggerExpectingTheFallback()

	/**
	 * The layers the `nextcloud` set emits with the given stock-tokens service.
	 *
	 * @param StockTokensService $stock The stock-tokens service.
	 *
	 * @return array<int, string> The token layers as `layer:file-or-css`.
	 */
	private function tokenLayersOfNextcloud(StockTokensService $stock): array {
		$entries = new TokenSetLayerEntries(
			runtimeFiles: $this->createMock(originalClassName: RuntimeFileLocator::class),
			stockTokens: $stock,
			internalScopes: $this->createMock(originalClassName: InternalScopesService::class),
			logger: $this->createMock(originalClassName: LoggerInterface::class),
		);

		$designSystems = $this->createMock(originalClassName: DesignSystemService::class);
		$designSystems->method('getTokenSetMeta')->willReturn([]);
		$designSystems->method('hasGeneratedDarkVariant')->willReturn(false);
		$designSystems->method('getDesignSystem')->willReturn(['stylesheets' => []]);

		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn ($a, $k, $d) => $d);

		$layers = new TokenSetLayers(
			designSystemService: $designSystems,
			config: $config,
			logoLayer: $this->createMock(originalClassName: LogoLayerService::class),
			entries: $entries,
		);

		$out = [];
		foreach ($layers->forSet('x', TokenSetLayers::STOCK_TOKEN_SET) as $entry) {
			if ($entry['layer'] === 'tokens') {
				$out[] = $entry['kind'] . ':' . ($entry['file'] ?? $entry['css'] ?? '');
			}
		}

		return $out;
	}//end tokenLayersOfNextcloud()

	/**
	 * The theming app is disabled: its theme class cannot be fetched.
	 *
	 * @return void
	 */
	public function testTheThemingAppAbsentLoadsTheShippedFileAndLogs(): void {
		$stock = $this->service(
			theme: static function (): object {
				throw new RuntimeException('OCA\Theming\Themes\DefaultTheme could not be resolved');
			},
			logger: $this->loggerExpectingTheFallback()
		);

		$this->assertSame(expected: ['file:tokens/nextcloud'], actual: $this->tokenLayersOfNextcloud(stock: $stock));
	}//end testTheThemingAppAbsentLoadsTheShippedFileAndLogs()

	/**
	 * The theming app is there, but reading the theme throws.
	 *
	 * @return void
	 */
	public function testReadingTheThemeThrowsLoadsTheShippedFileAndLogs(): void {
		$theme = new class {
			/**
			 * The signed-in user's colour.
			 *
			 * @var string
			 */
			public string $primaryColor = '#00679e';
			/**
			 * The admin's colour.
			 *
			 * @var string
			 */
			public string $defaultPrimaryColor = '#00679e';

			/**
			 * Reading the theme fails.
			 *
			 * @return array<string, string> Never.
			 */
			public function getCSSVariables(): array {
				throw new RuntimeException('theming broke');
			}
		};

		$stock = $this->service(theme: fn (): object => $theme, logger: $this->loggerExpectingTheFallback());

		$this->assertSame(expected: ['file:tokens/nextcloud'], actual: $this->tokenLayersOfNextcloud(stock: $stock));
	}//end testReadingTheThemeThrowsLoadsTheShippedFileAndLogs()

	/**
	 * The contrast: a readable theme replaces the shipped file with the
	 * instance's own values, and nothing is logged.
	 *
	 * @return void
	 */
	public function testAReadableThemeIsUsedInsteadOfTheShippedFile(): void {
		$theme = new class {
			/**
			 * The signed-in user's colour.
			 *
			 * @var string
			 */
			public string $primaryColor = '#123456';
			/**
			 * The admin's colour.
			 *
			 * @var string
			 */
			public string $defaultPrimaryColor = '#00679e';

			/**
			 * The stock variables, from the admin colour.
			 *
			 * @return array<string, string> The variables.
			 */
			public function getCSSVariables(): array {
				return ['--color-primary' => $this->primaryColor];
			}
		};

		$logger = $this->createMock(originalClassName: LoggerInterface::class);
		$logger->expects($this->never())->method('debug');

		$stock = $this->service(theme: fn (): object => $theme, logger: $logger);

		$this->assertSame(expected: ['inline::root{--nldesign-color-primary:#00679e;}'], actual: $this->tokenLayersOfNextcloud(stock: $stock));
	}//end testAReadableThemeIsUsedInsteadOfTheShippedFile()
}//end class
