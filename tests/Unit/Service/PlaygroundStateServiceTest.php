<?php

/**
 * Unit tests for PlaygroundStateService — what the component playground reads
 * at boot, and what happens when a piece of it is missing.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/component-playground/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\PlaygroundSetFiles;
use OCA\Thematiq\Service\PlaygroundStateService;
use OCA\Thematiq\Service\PlaygroundTokenSources;
use OCA\Thematiq\Service\RuntimeFile\RuntimeFileStore;
use OCA\Thematiq\Service\StockTokensService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCA\Thematiq\Service\TokenSetPreviewService;
use OCP\App\IAppManager;
use OCP\IL10N;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * The instrument reads everything it renders through
 * `OCP.InitialState.loadState()`, and a key that goes missing does not crash
 * it: it simply does not build, and the token editor stays the plain four-tab
 * list it was. That is a good failure mode and a bad thing to discover by
 * looking, which is why the assembly is pinned here.
 */
class PlaygroundStateServiceTest extends TestCase {

	/**
	 * Build the service with the app path pointing at this repository, so the
	 * inventory read is the real shipped file.
	 *
	 * @param TokenSetPreviewService|null $previewValues A stub, when the test needs its own.
	 * @param TokenSetConverterService|null $converter A stub, when the test needs its own.
	 * @param ?StockTokensService $stockTokens The stock tokens.
	 * @param ?IL10N $l10n The l10n.
	 *
	 * @return PlaygroundStateService The service under test.
	 */
	private function build(
		?TokenSetPreviewService $previewValues = null,
		?TokenSetConverterService $converter = null,
		?StockTokensService $stockTokens = null,
		?IL10N $l10n = null,
	): PlaygroundStateService {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn((string)realpath(__DIR__ . '/../../..'));

		if ($previewValues === null) {
			$previewValues = $this->createMock(originalClassName: TokenSetPreviewService::class);
			$previewValues->method('getResolvedTokens')->willReturn(['--nldesign-color-primary' => '#154273']);
			$previewValues->method('getTokenSources')->willReturn(['--color-primary' => '--nldesign-color-primary']);
		}

		if ($converter === null) {
			$converter = $this->createMock(originalClassName: TokenSetConverterService::class);
			$converter->method('getReasons')->willReturn(['derived-by-nextcloud' => 'Calculated by Nextcloud.']);
		}

		return new PlaygroundStateService(
			sources: new PlaygroundTokenSources(
				appManager: $appManager,
				previewValues: $previewValues,
				converter: $converter,
				stockTokens: ($stockTokens ?? $this->createMock(originalClassName: StockTokensService::class))
			),
			l10n: ($l10n ?? $this->identityL10n())
		);
	}//end build()

	/**
	 * An IL10N that answers with the English source, as an English locale does.
	 *
	 * It runs the text through vsprintf() with no parameters, exactly as
	 * Nextcloud's L10NString::__toString() does, so a bare `%` in a source
	 * string fails here the way it fails on a real server (#824).
	 *
	 * @return IL10N The stub.
	 */
	private function identityL10n(): IL10N {
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('t')->willReturnCallback(fn (string $text): string => vsprintf($text, []));

		return $l10n;
	}//end identityL10n()

	/**
	 * An IL10N that marks every string it is asked for, and remembers them.
	 *
	 * @param array<int, string> $asked Filled with every string passed to t().
	 *
	 * @return IL10N The stub.
	 */
	private function markingL10n(array &$asked): IL10N {
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('t')->willReturnCallback(
			function (string $text) use (&$asked): string {
				$asked[] = $text;

				return 'NL:' . vsprintf($text, []);
			}
		);

		return $l10n;
	}//end markingL10n()

	/**
	 * The panel's own words reach the admin in their language: every title,
	 * subtitle, paints note, token-less fact, reason and version note goes
	 * through IL10N, and the data around them (ids, token names, codes) does
	 * not.
	 *
	 * @return void
	 */
	public function testTheInventoryChromeIsTranslatedAndItsDataIsNot(): void {
		$asked = [];
		$state = $this->build(l10n: $this->markingL10n(asked: $asked))->getInitialState(tokenSetId: 'nextcloud');
		$inventory = $state['playgroundInventory'];

		foreach ($inventory['components'] as $component) {
			$this->assertStringStartsWith(prefix: 'NL:', string: $component['title']);
			$this->assertStringStartsWith(prefix: 'NL:', string: $component['subtitle']);
			$this->assertStringStartsNotWith(prefix: 'NL:', string: $component['id']);
			foreach ($component['tokens'] ?? [] as $token) {
				$this->assertStringStartsWith(prefix: 'NL:', string: $token['paints'], message: $component['id']);
				$this->assertStringStartsWith(prefix: '--', string: $token['name']);
			}
			foreach ($component['fixed'] ?? [] as $fixed) {
				$this->assertStringStartsWith(prefix: 'NL:', string: $fixed['what']);
				$this->assertStringStartsWith(prefix: 'NL:', string: $fixed['why']);
				$this->assertStringStartsNotWith(prefix: 'NL:', string: $fixed['code']);
			}
			foreach ($component['versionNotes'] ?? [] as $note) {
				$this->assertStringStartsWith(prefix: 'NL:', string: $note['text']);
			}
		}

		$this->assertSame(expected: ['derived-by-nextcloud' => 'NL:Calculated by Nextcloud.'], actual: $state['playgroundReasons']);
	}//end testTheInventoryChromeIsTranslatedAndItsDataIsNot()

	/**
	 * Every chrome string the inventory and the mapping table carry has a key
	 * in the catalogue and a Dutch translation (ADR-007: Dutch required).
	 *
	 * The strings live in data files, so test:l10n, which scans t() calls in
	 * js/, cannot see them. This is the guard that can: a new title, paints
	 * note or reason without an l10n/en.json key and an l10n/nl.json value
	 * fails here.
	 *
	 * @return void
	 */
	public function testEveryChromeStringIsInTheCatalogueWithADutchTranslation(): void {
		$root = __DIR__ . '/../../..';
		$mapping = json_decode((string)file_get_contents($root . '/scripts/mapping/nlds-to-nextcloud.json'), true);
		$converter = $this->createMock(originalClassName: TokenSetConverterService::class);
		$converter->method('getReasons')->willReturn($mapping['reasons']);

		$asked = [];
		$this->build(converter: $converter, l10n: $this->markingL10n(asked: $asked))->getInitialState(tokenSetId: 'nextcloud');
		$asked = array_values(array_unique($asked));

		$english = json_decode((string)file_get_contents($root . '/l10n/en.json'), true)['translations'];
		$dutch = json_decode((string)file_get_contents($root . '/l10n/nl.json'), true)['translations'];

		$this->assertGreaterThan(expected: 200, actual: count($asked));
		$missing = [];
		foreach ($asked as $text) {
			if (isset($english[$text]) === false || is_string($dutch[$text] ?? null) === false || trim($dutch[$text]) === '') {
				$missing[] = $text;
				continue;
			}

			// The translation goes through vsprintf() too (#824).
			try {
				vsprintf($dutch[$text], []);
			} catch (\ValueError $e) {
				$missing[] = $text . ' (Dutch value has an unescaped %)';
			}
		}

		$this->assertSame(
			expected: [],
			actual: $missing,
			message: 'Chrome strings with no l10n/en.json key or no Dutch translation in l10n/nl.json.'
		);
	}//end testEveryChromeStringIsInTheCatalogueWithADutchTranslation()

	/**
	 * Exactly the keys js/playground.js reads, and no others.
	 *
	 * @return void
	 */
	public function testItPublishesTheKeysTheInstrumentReads(): void {
		$state = $this->build()->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(
			expected: [
				'playgroundInventory',
				'playgroundReasons',
				'playgroundTokens',
				'playgroundExportTokens',
				'playgroundTokenSources',
				'playgroundVersion',
				'playgroundSet',
				'playgroundDarkTokens',
			],
			actual: array_keys($state)
		);
	}//end testItPublishesTheKeysTheInstrumentReads()

	/**
	 * Task 3.3: the set's dark values are published from its generated dark stylesheet.
	 *
	 * @spec openspec/specs/own-component-preview/spec.md#requirement-the-frame-can-show-the-dark-theme
	 *
	 * @return void
	 */
	public function testDarkTokensPublished(): void {
		$dark = $this->build()->getInitialState(tokenSetId: 'amsterdam')['playgroundDarkTokens'];

		$this->assertNotSame(expected: [], actual: $dark);
		$this->assertMatchesRegularExpression(pattern: '/^#[0-9a-f]{6,8}$/i', string: (string)($dark['--nldesign-color-primary'] ?? ''));
		$this->assertSame(expected: [], actual: $this->build()->getInitialState(tokenSetId: '../x')['playgroundDarkTokens']);
	}//end testDarkTokensPublished()

	/**
	 * What an export writes is what the set DECLARES, never the map the
	 * instrument draws with.
	 *
	 * `getResolvedTokens()` merges `defaults.css` underneath the set so every
	 * token has a value to show — 200 of them, 115 component tokens carrying
	 * Rijkshuisstijl values. Exporting from that map wrote all of them into a
	 * theme whose author had changed one colour, which is the whole reason the
	 * two keys are separate.
	 *
	 * @return void
	 */
	public function testTheExportBaseIsWhatTheSetDeclares(): void {
		$previewValues = $this->createMock(originalClassName: TokenSetPreviewService::class);
		$previewValues->method('getResolvedTokens')->willReturn(
			[
				'--nldesign-color-primary' => '#154273',
				'--nldesign-component-button-disabled-color' => '#696969',
			]
		);
		$previewValues->method('getDeclaredTokens')->willReturn(
			['--nldesign-color-primary' => '#154273']
		);
		$previewValues->method('getTokenSources')->willReturn([]);

		$state = $this->build(previewValues: $previewValues)->getInitialState(tokenSetId: 'rijkshuisstijl');

		$this->assertSame(expected: ['--nldesign-color-primary' => '#154273'], actual: $state['playgroundExportTokens']);
		$this->assertArrayHasKey(key: '--nldesign-component-button-disabled-color', array: $state['playgroundTokens']);
	}//end testTheExportBaseIsWhatTheSetDeclares()

	/**
	 * The stock set's values come from the RUNNING instance.
	 *
	 * `css/tokens/nextcloud.css` is a snapshot of one Nextcloud version, kept as
	 * a fallback — saving "the Nextcloud theme plus my change" has to write what
	 * this server is actually wearing.
	 *
	 * @return void
	 */
	public function testTheStockSetExportsWhatTheInstanceIsWearing(): void {
		$previewValues = $this->createMock(originalClassName: TokenSetPreviewService::class);
		$previewValues->method('getResolvedTokens')->willReturn([]);
		$previewValues->method('getDeclaredTokens')->willReturn(
			['--nldesign-color-primary' => '#stale-snapshot']
		);
		$previewValues->method('getTokenSources')->willReturn([]);

		$stockTokens = $this->createMock(originalClassName: StockTokensService::class);
		$stockTokens->method('getTokens')->willReturn(['--nldesign-color-primary' => '#00679e']);

		$state = $this->build(previewValues: $previewValues, converter: null, stockTokens: $stockTokens)
			->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(expected: ['--nldesign-color-primary' => '#00679e'], actual: $state['playgroundExportTokens']);
	}//end testTheStockSetExportsWhatTheInstanceIsWearing()

	/**
	 * When the instance cannot be read, the shipped snapshot answers rather than
	 * nothing — an export with no tokens is worse than one slightly behind.
	 *
	 * @return void
	 */
	public function testTheStockSetFallsBackToTheShippedSnapshot(): void {
		$previewValues = $this->createMock(originalClassName: TokenSetPreviewService::class);
		$previewValues->method('getResolvedTokens')->willReturn([]);
		$previewValues->method('getDeclaredTokens')->willReturn(
			['--nldesign-color-primary' => '#0082c9']
		);
		$previewValues->method('getTokenSources')->willReturn([]);

		$stockTokens = $this->createMock(originalClassName: StockTokensService::class);
		$stockTokens->method('getTokens')->willReturn([]);

		$state = $this->build(previewValues: $previewValues, converter: null, stockTokens: $stockTokens)
			->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(expected: ['--nldesign-color-primary' => '#0082c9'], actual: $state['playgroundExportTokens']);
	}//end testTheStockSetFallsBackToTheShippedSnapshot()

	/**
	 * The published set id is the one asked for, which is the set the page is
	 * WEARING — a session preview changes it, and an export is named after it.
	 *
	 * @return void
	 */
	public function testItPublishesTheSetItWasAskedFor(): void {
		$state = $this->build()->getInitialState(tokenSetId: 'openwoo');

		$this->assertSame(expected: 'openwoo', actual: $state['playgroundSet']);
	}//end testItPublishesTheSetItWasAskedFor()

	/**
	 * The version reaches the instrument as a number it can compare.
	 *
	 * The header specimen picks its markup by major version, so a string like
	 * "34.0.4" or a full array would silently fail every comparison and leave
	 * the switch opening on the wrong shape.
	 *
	 * @return void
	 */
	public function testItPublishesTheServerMajorAsAnInteger(): void {
		$state = $this->build()->getInitialState(tokenSetId: 'nextcloud');

		$this->assertIsInt(actual: $state['playgroundVersion']);
	}//end testItPublishesTheServerMajorAsAnInteger()

	/**
	 * Without a Nextcloud bootstrap the version is zero, not a crash.
	 *
	 * Zero is not a version the switch offers, so the instrument falls back to
	 * the newest header it knows — which is the right answer for an admin who
	 * is asking what an upgrade looks like anyway.
	 *
	 * @return void
	 */
	public function testItSurvivesHavingNoServerToAsk(): void {
		$state = $this->build()->getInitialState(tokenSetId: 'nextcloud');

		$this->assertGreaterThanOrEqual(expected: 0, actual: $state['playgroundVersion']);
	}//end testItSurvivesHavingNoServerToAsk()

	/**
	 * The inventory is the shipped file, decoded — the service adds nothing to
	 * it and drops nothing from it.
	 *
	 * @return void
	 */
	public function testTheInventoryIsTheShippedFile(): void {
		$shipped = json_decode(
			(string)file_get_contents(__DIR__ . '/../../../js/playground/components.json'),
			true
		);

		$this->assertSame(expected: $shipped, actual: $this->build()->getInventory());
		$this->assertNotEmpty(actual: $shipped['components']);
	}//end testTheInventoryIsTheShippedFile()

	/**
	 * Every component names a tab the inventory itself declares. A chip under a
	 * tab that does not exist is a chip no admin can ever reach.
	 *
	 * @return void
	 */
	public function testEveryComponentSitsUnderADeclaredTab(): void {
		$inventory = $this->build()->getInventory();
		$tabs = array_column($inventory['tabs'], 'id');

		foreach ($inventory['components'] as $component) {
			$this->assertContains(
				needle: $component['tab'],
				haystack: $tabs,
				message: $component['id'] . ' names a tab the inventory does not declare.'
			);
		}
	}//end testEveryComponentSitsUnderADeclaredTab()

	/**
	 * The tabs are the token editor's own four, in its own order: the instrument
	 * MOVES that strip rather than drawing a second one, so a tab here that the
	 * editor does not render is a chip row with nothing above it.
	 *
	 * @return void
	 */
	public function testTheTabsAreTheTokenEditorsOwn(): void {
		$inventory = $this->build()->getInventory();

		$this->assertSame(
			expected: ['login', 'content', 'status', 'typography'],
			actual: array_column($inventory['tabs'], 'id')
		);
	}//end testTheTabsAreTheTokenEditorsOwn()

	/**
	 * The reason vocabulary is the converter's, so a row with no token and a
	 * token an import had to skip are explained in the same words.
	 *
	 * @return void
	 */
	public function testTheReasonVocabularyIsTheConvertersOwn(): void {
		$state = $this->build()->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(expected: ['derived-by-nextcloud' => 'Calculated by Nextcloud.'], actual: $state['playgroundReasons']);
	}//end testTheReasonVocabularyIsTheConvertersOwn()

	/**
	 * A missing mapping table costs the explanatory sentences and nothing else.
	 * The instrument still builds, and every row still names its reason CODE.
	 *
	 * @return void
	 */
	public function testAMissingMappingTableCostsOnlyTheSentences(): void {
		$converter = $this->createMock(originalClassName: TokenSetConverterService::class);
		$converter->method('getReasons')->willThrowException(new RuntimeException('missing'));

		$state = $this->build(converter: $converter)->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(expected: [], actual: $state['playgroundReasons']);
		$this->assertNotEmpty(actual: $state['playgroundInventory']['components']);
	}//end testAMissingMappingTableCostsOnlyTheSentences()

	/**
	 * An uploaded set's dark values are read from the runtime store.
	 *
	 * @return void
	 */
	public function testAnUploadedSetsDarkValuesComeFromTheStore(): void {
		$store = $this->createMock(originalClassName: RuntimeFileStore::class);
		$dark = "body[data-theme-dark] {\n  --nldesign-color-primary: #0b2a4a !important;\n}\n";
		$store->method('read')->willReturnMap(valueMap: [['css/tokens/dark/custom-proef.css', $dark]]);

		$state = $this->service(setFiles: new PlaygroundSetFiles(store: $store))->getInitialState(tokenSetId: 'custom-proef');

		$this->assertSame(expected: ['--nldesign-color-primary' => '#0b2a4a'], actual: $state['playgroundDarkTokens']);
	}//end testAnUploadedSetsDarkValuesComeFromTheStore()

	/**
	 * The service with the given set files and stubbed token sources.
	 *
	 * @param PlaygroundSetFiles $setFiles The store, the reader and the server version.
	 *
	 * @return PlaygroundStateService
	 */
	private function service(PlaygroundSetFiles $setFiles): PlaygroundStateService {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn((string)realpath(__DIR__ . '/../../..'));

		return new PlaygroundStateService(
			sources: new PlaygroundTokenSources(
				appManager: $appManager,
				previewValues: $this->createMock(originalClassName: TokenSetPreviewService::class),
				converter: $this->createMock(originalClassName: TokenSetConverterService::class),
				stockTokens: $this->createMock(originalClassName: StockTokensService::class)
			),
			l10n: $this->identityL10n(),
			setFiles: $setFiles
		);
	}//end service()

	/**
	 * An unreadable inventory yields an empty component list rather than an
	 * exception: the instrument then does not build, and the token editor it
	 * would have rebuilt keeps working.
	 *
	 * @return void
	 */
	public function testAnUnreadableInventoryYieldsAnEmptyOne(): void {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(sys_get_temp_dir() . '/thematiq-does-not-exist');

		$service = new PlaygroundStateService(
			sources: new PlaygroundTokenSources(
				appManager: $appManager,
				previewValues: $this->createMock(originalClassName: TokenSetPreviewService::class),
				converter: $this->createMock(originalClassName: TokenSetConverterService::class),
				stockTokens: $this->createMock(originalClassName: StockTokensService::class)
			),
			l10n: $this->identityL10n()
		);

		$this->assertSame(expected: ['version' => 0, 'tabs' => [], 'components' => []], actual: $service->getInventory());
	}//end testAnUnreadableInventoryYieldsAnEmptyOne()

	/**
	 * The token values describe the set that was asked for, and the source map
	 * comes from the stylesheet that actually makes the connection.
	 *
	 * @return void
	 */
	public function testItResolvesTheSetItWasAskedFor(): void {
		$previewValues = $this->createMock(originalClassName: TokenSetPreviewService::class);
		$previewValues->expects($this->once())
			->method('getResolvedTokens')
			->with('custom-openwoo')
			->willReturn(['--nldesign-color-primary' => '#a90061']);
		$previewValues->method('getTokenSources')->willReturn(['--color-primary' => '--nldesign-color-primary']);

		$state = $this->build(previewValues: $previewValues)->getInitialState(tokenSetId: 'custom-openwoo');

		$this->assertSame(expected: ['--nldesign-color-primary' => '#a90061'], actual: $state['playgroundTokens']);
		$this->assertSame(expected: ['--color-primary' => '--nldesign-color-primary'], actual: $state['playgroundTokenSources']);
	}//end testItResolvesTheSetItWasAskedFor()
	/**
	 * The dark values come from the first dark block only, nldesign tokens only, with `!important` dropped.
	 *
	 * @return void
	 */
	public function testTheDarkBlockIsReadExactly(): void {
		$cases = [
			"body[data-theme-dark] {\n  --nldesign-a: #111 !important;\n  --other: #222;\n  --nldesign-b:  rgb(1, 2, 3) ;\n}\nbody[data-theme-dark] { --nldesign-c: #333; }" => ['--nldesign-a' => '#111', '--nldesign-b' => 'rgb(1, 2, 3)'],
			'body[data-theme-dark], body[data-themes*=dark] { --nldesign-a: #444; }' => ['--nldesign-a' => '#444'],
			':root { --nldesign-a: #555; }' => [],
			'' => [],
		];
		foreach ($cases as $css => $expected) {
			$store = $this->createMock(originalClassName: RuntimeFileStore::class);
			$store->method('read')->willReturnMap(valueMap: [['css/tokens/dark/custom-proef.css', $css]]);
			$state = $this->service(setFiles: new PlaygroundSetFiles(store: $store))->getInitialState(tokenSetId: 'custom-proef');
			$this->assertSame(expected: $expected, actual: $state['playgroundDarkTokens'], message: $css);
		}
	}//end testTheDarkBlockIsReadExactly()

	/**
	 * Golden: the whole translated inventory, recorded on the code before the split as a hash.
	 *
	 * @return void
	 */
	public function testTheTranslatedInventoryGolden(): void {
		$asked = [];
		$inventory = $this->build(l10n: $this->markingL10n(asked: $asked))->getInitialState(tokenSetId: 'nextcloud')['playgroundInventory'];

		$this->assertSame(expected: 'c5261312cac8b06e 296', actual: substr(hash('sha256', (string)json_encode($inventory)), 0, 16) . ' ' . count($asked));
	}//end testTheTranslatedInventoryGolden()
	/**
	 * The running server's major version is published as an integer.
	 *
	 * @return void
	 */
	public function testItPublishesTheRunningServersMajor(): void {
		// ServerVersion is a readonly class (cannot be doubled) whose constructor reads the server's
		// version.php, so it is built without the constructor and given its version in its own scope.
		$version = (new \ReflectionClass(\OCP\ServerVersion::class))->newInstanceWithoutConstructor();
		(function (): void {
			$this->version = [33, 0, 1];
		})->call($version);

		$state = $this->service(setFiles: new PlaygroundSetFiles(serverVersion: $version))->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(expected: 33, actual: $state['playgroundVersion']);
	}//end testItPublishesTheRunningServersMajor()

	/**
	 * A server version that cannot be read publishes zero.
	 *
	 * @return void
	 */
	public function testAnUnreadableServerVersionPublishesZero(): void {
		// Built without its constructor, the version is never set, so reading it throws.
		$version = (new \ReflectionClass(\OCP\ServerVersion::class))->newInstanceWithoutConstructor();

		$state = $this->service(setFiles: new PlaygroundSetFiles(serverVersion: $version))->getInitialState(tokenSetId: 'nextcloud');

		$this->assertSame(expected: 0, actual: $state['playgroundVersion']);
	}//end testAnUnreadableServerVersionPublishesZero()

	/**
	 * An inventory file of the wrong shape yields an empty inventory; a component that is not an
	 * object is passed on untranslated.
	 *
	 * @return void
	 */
	public function testAMalformedInventoryFile(): void {
		$dir = sys_get_temp_dir() . '/thematiq-playground-' . uniqid();
		mkdir($dir . '/js/playground', 0777, true);
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($dir);
		$service = new PlaygroundStateService(
			sources: new PlaygroundTokenSources(
				appManager: $appManager,
				previewValues: $this->createMock(originalClassName: TokenSetPreviewService::class),
				converter: $this->createMock(originalClassName: TokenSetConverterService::class),
				stockTokens: $this->createMock(originalClassName: StockTokensService::class)
			),
			l10n: $this->identityL10n()
		);

		try {
			file_put_contents($dir . '/js/playground/components.json', '{"components": "none"}');
			$this->assertSame(expected: ['version' => 0, 'tabs' => [], 'components' => []], actual: $service->getInventory());

			file_put_contents($dir . '/js/playground/components.json', '{"version": 2, "components": ["loose"]}');
			$this->assertSame(expected: ['version' => 2, 'components' => ['loose']], actual: $service->getInventory());
		} finally {
			unlink($dir . '/js/playground/components.json');
			rmdir($dir . '/js/playground');
			rmdir($dir . '/js');
			rmdir($dir);
		}
	}//end testAMalformedInventoryFile()
}//end class
