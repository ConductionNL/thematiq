<?php

/**
 * TokenSetConverterService, input by input (nlds-theme-converter task 5.3).
 *
 * Runs the real service against the app's own mapping table and vocabulary: no stubbed table,
 * no stubbed parser. The parity suite pins whole outputs; this one names each rule of the
 * token-set-converter spec on the PHP side, so a failure says which promise broke.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/token-set-converter/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\ConversionRun;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DesignTokensMapper;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCP\App\IAppManager;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * Unit tests for TokenSetConverterService.
 */
class TokenSetConverterServiceTest extends TestCase {

	/**
	 * The converter.
	 *
	 * @var TokenSetConverterService
	 */
	private TokenSetConverterService $converter;

	/**
	 * Build the converter against the app's own mapping table.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		$this->converter = new TokenSetConverterService(
			appManager: $appManager,
			cssParser: new CssParserService(),
			contrast: new ContrastService(),
			dtcgMapper: new DesignTokensMapper(),
			fonts: $this->createMock(type: FontService::class),
			logger: $this->createMock(type: LoggerInterface::class)
		);
	}//end setUp()

	/**
	 * Convert content as slug `demo`.
	 *
	 * @param string $content The input.
	 * @param string $slug The slug.
	 *
	 * @return array<string, mixed> The result plus `decl`, the emitted declarations.
	 */
	private function convert(string $content, string $slug = 'demo'): array {
		$result = $this->converter->convert(content: $content, slug: $slug, displayName: 'Demo');
		$css = (string)preg_replace('#/\*.*?\*/#s', '', $result['css']);
		preg_match_all('/(--[\w-]+)\s*:\s*([^;]+);/', $css, $matches, PREG_SET_ORDER);
		$result['decl'] = [];
		foreach ($matches as $match) {
			$result['decl'][$match[1]] = trim($match[2]);
		}

		return $result;
	}//end convert()

	/**
	 * A theme block from a name => value map.
	 *
	 * @param array<string, string> $tokens The declarations.
	 *
	 * @return string
	 */
	private function theme(array $tokens): string {
		$lines = [];
		foreach ($tokens as $name => $value) {
			$lines[] = "\t" . $name . ': ' . $value . ';';
		}

		return ".demo-theme {\n" . implode("\n", $lines) . "\n}\n";
	}//end theme()

	/**
	 * The report entry for a source token.
	 *
	 * @param array<string, mixed> $result The conversion result.
	 * @param string $source The source token.
	 *
	 * @return array<string, mixed>|null
	 */
	private function entry(array $result, string $source): ?array {
		foreach ($result['report'] as $item) {
			if ($item['source'] === $source) {
				return $item;
			}
		}

		return null;
	}//end entry()

	/**
	 * Input A: a class-scoped block, its var() chain resolved to a literal.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-built-theme-css-is-converted-from-a-class-scoped-block
	 *
	 * @return void
	 */
	public function testBuiltThemeCssIsInputAWithItsChainResolved(): void {
		$result = $this->convert(
			content: '.openwoo-theme { --utrecht-button-primary-action-background-color: var(--openwoo-color-primary); --openwoo-color-primary: #23845c; }',
			slug: 'openwoo'
		);

		$this->assertSame(expected: 'A', actual: $result['inputKind']);
		$this->assertSame(expected: '#23845c', actual: $result['decl']['--nldesign-color-primary']);
		$this->assertStringNotContainsString(needle: 'var(--openwoo-color-primary)', haystack: $result['css']);
	}//end testBuiltThemeCssIsInputAWithItsChainResolved()

	/**
	 * Input B: a DTCG document goes through DesignTokensMapper.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-a-dtcg-document-is-routed-to-the-existing-mapper
	 *
	 * @return void
	 */
	public function testADtcgDocumentIsInputB(): void {
		$result = $this->convert(content: '{"color": {"primary": {"$value": "#154273", "$type": "color"}}}');

		$this->assertSame(expected: 'B', actual: $result['inputKind']);
		$this->assertSame(expected: '#154273', actual: $result['decl']['--nldesign-color-primary']);
	}//end testADtcgDocumentIsInputB()

	/**
	 * Input C: a Style Dictionary tree, its alias resolved rather than emitted as braces.
	 *
	 * @return void
	 */
	public function testAStyleDictionaryTreeIsInputCWithItsAliasResolved(): void {
		$result = $this->convert(content: (string)json_encode([
			'brand' => ['red' => ['500' => ['value' => '#c8102e']]],
			'utrecht' => ['button' => ['primary-action' => ['background-color' => ['value' => '{brand.red.500}']]]],
		]));

		$this->assertSame(expected: 'C', actual: $result['inputKind']);
		$this->assertSame(expected: '#c8102e', actual: $result['decl']['--nldesign-color-primary']);
		$this->assertSame(expected: '#c8102e', actual: $result['decl']['--demo-brand-red-500']);
		$this->assertStringNotContainsString(needle: '{brand', haystack: $result['css']);
	}//end testAStyleDictionaryTreeIsInputCWithItsAliasResolved()

	/**
	 * Input D: an existing set runs add-only.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-an-existing-token-set-is-detected-as-input-d
	 *
	 * @return void
	 */
	public function testAnExistingSetIsInputDAndKeepsItsValues(): void {
		$result = $this->convert(content: ':root { --nldesign-color-primary: #1b3d6b; --nldesign-animation-quick: 100ms; }');

		$this->assertSame(expected: 'D', actual: $result['inputKind']);
		$this->assertSame(expected: '#1b3d6b', actual: $result['decl']['--nldesign-color-primary']);
		$this->assertSame(expected: '100ms', actual: $result['decl']['--nldesign-animation-quick']);
		$this->assertSame(expected: 'kept-existing-value', actual: $this->entry(result: $result, source: '--nldesign-animation-quick')['reason']);
	}//end testAnExistingSetIsInputDAndKeepsItsValues()

	/**
	 * Content matching no accepted shape is refused with a 422 and nothing to store.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-unrecognised-content-is-refused
	 *
	 * @return void
	 */
	public function testUnrecognisedContentIsRefused(): void {
		try {
			$this->converter->convert(content: 'this is not a theme at all', slug: 'demo', displayName: 'Demo');
			$this->fail(message: 'Unrecognised content was converted.');
		} catch (RuntimeException $exception) {
			$this->assertSame(expected: 422, actual: $exception->getCode());
		}
	}//end testUnrecognisedContentIsRefused()

	/**
	 * The contrast guard darkens a primary that fails its declared text colour.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-the-contrast-guard-cannot-emit-a-set-that-fails-the-contrast-audit
	 *
	 * @return void
	 */
	public function testTheContrastGuardDarkensAFailingPrimary(): void {
		$result = $this->convert(content: $this->theme(tokens: [
			'--utrecht-button-primary-action-background-color' => '#7fb3e0',
			'--utrecht-button-primary-action-color' => '#ffffff',
		]));

		$contrast = new ContrastService();
		$ratio = $contrast->ratio(
			first: $contrast->parseColor(value: $result['decl']['--nldesign-color-primary']),
			second: $contrast->parseColor(value: $result['decl']['--nldesign-color-primary-text'])
		);

		$this->assertGreaterThanOrEqual(minimum: 4.5, actual: $ratio);
		$primary = null;
		foreach ($result['report'] as $item) {
			if ($item['target'] === '--nldesign-color-primary') {
				$primary = $item;
			}
		}

		$this->assertSame(expected: 'contrast-adjusted', actual: $primary['reason']);
		$this->assertSame(expected: '#7fb3e0', actual: $primary['original']);
	}//end testTheContrastGuardDarkensAFailingPrimary()

	/**
	 * A theme without an action colour gets none: the action rules have no fallback from the primary.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/action-colour/spec.md#requirement-an-imported-theme-may-bring-an-action-colour
	 * @spec openspec/specs/action-colour/spec.md#scenario-a-theme-without-an-action-colour
	 */
	public function testAThemeWithoutAnActionColourGetsNone(): void {
		$result = $this->convert(content: $this->theme(tokens: [
			'--utrecht-button-primary-action-background-color' => '#154273',
			'--utrecht-button-primary-action-color' => '#ffffff',
			'--utrecht-button-primary-action-hover-background-color' => '#0f2f52',
		]));

		$this->assertSame(expected: '#154273', actual: $result['decl']['--nldesign-color-primary']);
		foreach (array_keys($result['decl']) as $name) {
			$this->assertStringNotContainsString(
				needle: 'color-action',
				haystack: $name,
				message: 'the Utrecht button colour is the primary, not an action colour'
			);
		}
	}//end testAThemeWithoutAnActionColourGetsNone()

	/**
	 * A theme that names an action colour gets it, with a readable text and its own hover when it names one.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/action-colour/spec.md#requirement-an-imported-theme-may-bring-an-action-colour
	 * @spec openspec/specs/action-colour/spec.md#scenario-a-theme-with-a-green-main-button
	 */
	public function testAThemesActionColourIsConverted(): void {
		$bare = $this->convert(content: $this->theme(tokens: [
			'--demo-color-primary' => '#1a67a3',
			'--demo-color-action' => '#116329',
		]));

		$this->assertSame(expected: '#1a67a3', actual: $bare['decl']['--nldesign-color-primary']);
		$this->assertSame(expected: '#116329', actual: $bare['decl']['--nldesign-color-action']);
		$this->assertSame(
			expected: '#ffffff',
			actual: $bare['decl']['--nldesign-color-action-text'],
			message: 'a dark green: the text is derived white, by the rule the primary text uses'
		);
		$this->assertArrayNotHasKey(
			key: '--nldesign-color-action-hover',
			array: $bare['decl'],
			message: 'the stylesheet darkens the action colour itself'
		);

		$full = $this->convert(content: $this->theme(tokens: [
			'--demo-color-primary' => '#1a67a3',
			'--demo-color-action' => '#ffd43b',
			'--demo-color-action-hover' => '#fcc419',
			'--demo-color-action-text' => '#212529',
		]));

		$this->assertSame(expected: '#ffd43b', actual: $full['decl']['--nldesign-color-action']);
		$this->assertSame(expected: '#fcc419', actual: $full['decl']['--nldesign-color-action-hover']);
		$this->assertSame(expected: '#212529', actual: $full['decl']['--nldesign-color-action-text']);

		$pale = $this->convert(content: $this->theme(tokens: ['--demo-color-primary' => '#1a67a3', '--demo-color-action' => '#ffd43b']));
		$this->assertSame(
			expected: '#000000',
			actual: $pale['decl']['--nldesign-color-action-text'],
			message: 'white does not read on yellow, so the text is derived black'
		);
	}//end testAThemesActionColourIsConverted()

	/**
	 * A DTCG document brings its action colour by path.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/action-colour/spec.md#requirement-an-imported-theme-may-bring-an-action-colour
	 * @spec openspec/specs/action-colour/spec.md#scenario-a-design-tokens-file
	 */
	public function testADtcgDocumentBringsItsActionColour(): void {
		$result = $this->convert(content: (string)json_encode([
			'color' => [
				'primary' => ['$value' => '#1a67a3', '$type' => 'color'],
				'action' => ['$value' => '#1f883d', '$type' => 'color'],
				'action-hover' => ['$value' => '#197032', '$type' => 'color'],
				'on-action' => ['$value' => '#ffffff', '$type' => 'color'],
			],
		]));

		$this->assertSame(expected: '#1a67a3', actual: $result['decl']['--nldesign-color-primary']);
		$this->assertSame(expected: '#1f883d', actual: $result['decl']['--nldesign-color-action']);
		$this->assertSame(expected: '#197032', actual: $result['decl']['--nldesign-color-action-hover']);
		$this->assertSame(expected: '#ffffff', actual: $result['decl']['--nldesign-color-action-text']);
	}//end testADtcgDocumentBringsItsActionColour()

	/**
	 * The never policy refuses layout, type scale and clickable areas, and keeps components.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-layout-type-scale-and-clickable-area-tokens-are-refused-with-a-reason
	 *
	 * @return void
	 */
	public function testTheNeverPolicySkipsLayoutAndKeepsComponents(): void {
		$result = $this->convert(content: $this->theme(tokens: [
			'--utrecht-button-primary-action-background-color' => '#154273',
			'--utrecht-page-max-inline-size' => '1200px',
			'--utrecht-document-font-size' => '18px',
			'--utrecht-button-padding-block-start' => '12px',
			'--utrecht-accordion-button-background-color' => '#eeeeee',
		]));

		$this->assertSame(
			expected: 'layout-fixed-by-nextcloud',
			actual: $this->entry(result: $result, source: '--utrecht-page-max-inline-size')['reason']
		);
		$this->assertSame(
			expected: 'typography-scale-locked',
			actual: $this->entry(result: $result, source: '--utrecht-document-font-size')['reason']
		);
		$this->assertSame(
			expected: 'clickable-area-locked',
			actual: $this->entry(result: $result, source: '--utrecht-button-padding-block-start')['reason']
		);
		$this->assertArrayNotHasKey(key: '--utrecht-page-max-inline-size', array: $result['decl']);
		$this->assertSame(
			expected: ['action' => 'kept', 'reason' => 'kept-for-nlds-components'],
			actual: array_intersect_key(
				$this->entry(result: $result, source: '--utrecht-accordion-button-background-color'),
				['action' => 1, 'reason' => 1]
			)
		);
	}//end testTheNeverPolicySkipsLayoutAndKeepsComponents()

	/**
	 * A var() chain that leaves the input is reported, never emitted.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-a-var-chain-that-leaves-the-input-is-not-emitted-as-is
	 *
	 * @return void
	 */
	public function testAnUnresolvedVarIsReportedAndNotEmitted(): void {
		$result = $this->convert(content: $this->theme(tokens: [
			'--utrecht-button-primary-action-background-color' => '#154273',
			'--utrecht-link-color' => 'var(--some-foreign-token)',
		]));

		$this->assertSame(expected: 'unresolved-var', actual: $this->entry(result: $result, source: '--utrecht-link-color')['reason']);
		$this->assertStringNotContainsString(needle: '--some-foreign-token', haystack: $result['css']);
	}//end testAnUnresolvedVarIsReportedAndNotEmitted()

	/**
	 * An external url() is dropped by the converter, so the validator never sees it.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md#scenario-an-external-url-value-is-dropped-before-the-validator-sees-it
	 *
	 * @return void
	 */
	public function testAnExternalUrlIsDroppedBeforeTheValidator(): void {
		$result = $this->convert(content: $this->theme(tokens: [
			'--utrecht-button-primary-action-background-color' => '#154273',
			'--utrecht-page-header-background-image' => 'url("https://example.com/header.png")',
		]));

		$this->assertSame(
			expected: 'external-url-blocked',
			actual: $this->entry(result: $result, source: '--utrecht-page-header-background-image')['reason']
		);
		$this->assertStringNotContainsString(needle: 'example.com', haystack: $result['css']);
	}//end testAnExternalUrlIsDroppedBeforeTheValidator()

	/**
	 * Every non-applied entry carries a reason the table has copy for.
	 *
	 * @return void
	 */
	public function testEveryReasonHasCopyInTheTable(): void {
		$result = $this->convert(content: (string)file_get_contents(\dirname(__DIR__) . '/fixtures/converter/theme-css.input.css'), slug: 'parity');
		$reasons = $this->converter->getReasons();

		foreach ($result['report'] as $item) {
			if ($item['action'] === 'applied' && $item['reason'] === null) {
				continue;
			}

			$this->assertArrayHasKey(key: (string)$item['reason'], array: $reasons, message: (string)$item['source']);
		}
	}//end testEveryReasonHasCopyInTheTable()

	/**
	 * Call one of the converter's private steps.
	 *
	 * @param TokenSetConverterService $converter The converter.
	 * @param string $method The step.
	 * @param array<int, mixed> $args The positional arguments.
	 *
	 * @return mixed
	 */
	private function step(TokenSetConverterService $converter, string $method, array $args): mixed {
		return (new ReflectionMethod(TokenSetConverterService::class, $method))->invokeArgs($converter, $args);
	}//end step()

	/**
	 * A converter reading its table from a scratch app root that has no `css/` directory.
	 *
	 * @param array<string, mixed> $table The mapping table.
	 * @param FontService|null $fonts The font service, a bare mock when null.
	 *
	 * @return TokenSetConverterService
	 */
	private function converterWith(array $table, ?FontService $fonts = null): TokenSetConverterService {
		$root = sys_get_temp_dir() . '/thematiq-converter-' . bin2hex(random_bytes(6));
		mkdir($root . '/scripts/mapping', 0777, true);
		file_put_contents($root . '/scripts/mapping/nlds-to-nextcloud.json', (string)json_encode($table));
		$this->scratch[] = $root;

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($root);

		return new TokenSetConverterService(
			appManager: $appManager,
			cssParser: new CssParserService(),
			contrast: new ContrastService(),
			dtcgMapper: new DesignTokensMapper(),
			fonts: ($fonts ?? $this->createMock(type: FontService::class)),
			logger: $this->createMock(type: LoggerInterface::class)
		);
	}//end converterWith()

	/**
	 * Scratch app roots to remove after the test.
	 *
	 * @var array<int, string>
	 */
	private array $scratch = [];

	/**
	 * Remove the scratch app roots.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ($this->scratch as $root) {
			@unlink($root . '/scripts/mapping/nlds-to-nextcloud.json');
			@rmdir($root . '/scripts/mapping');
			@rmdir($root . '/scripts');
			@rmdir($root);
		}

		$this->scratch = [];
		parent::tearDown();
	}//end tearDown()

	/**
	 * A table without a `reasons` block has no reason copy, and one without a `logo` block extracts no logo.
	 *
	 * @return void
	 */
	public function testATableWithoutReasonsOrLogoGivesNone(): void {
		$converter = $this->converterWith(table: ['rules' => []]);

		$this->assertSame(expected: [], actual: $converter->getReasons());
		$this->assertNull(
			$this->step(
				converter: $converter,
				method: 'extractLogo',
				args: [['--demo-logo' => 'url("data:image/svg+xml,%3Csvg%3E%3C/svg%3E")'], new ConversionRun(slug: 'demo', displayName: 'Demo')]
			)
		);
	}//end testATableWithoutReasonsOrLogoGivesNone()

	/**
	 * Without a `css/` directory the vocabulary is empty.
	 *
	 * @return void
	 */
	public function testAMissingStylesheetDirectoryGivesNoVocabulary(): void {
		$converter = $this->converterWith(table: ['rules' => []]);

		$this->assertSame(expected: [], actual: $this->step(converter: $converter, method: 'vocabulary', args: []));
		$this->assertSame(expected: [], actual: $this->step(converter: $converter, method: 'directoryEntries', args: ['/nonexistent/thematiq']));
	}//end testAMissingStylesheetDirectoryGivesNoVocabulary()

	/**
	 * A var() chain is followed to its hex colour, and a cycle stops without one.
	 *
	 * @return void
	 */
	public function testALiteralColourFollowsItsChainAndStopsOnACycle(): void {
		$this->assertSame(
			expected: '#abcdef',
			actual: $this->step(
				converter: $this->converter,
				method: 'literalColour',
				args: ['--a', ['--a' => 'var(--b)', '--b' => 'var( --c )', '--c' => '#ABCDEF']]
			)
		);
		$this->assertNull(
			$this->step(converter: $this->converter, method: 'literalColour', args: ['--a', ['--a' => 'var(--b)', '--b' => 'var(--a)']])
		);
	}//end testALiteralColourFollowsItsChainAndStopsOnACycle()

	/**
	 * A Style Dictionary path of separators only names no property, so its alias stays as written.
	 *
	 * @return void
	 */
	public function testAnAliasToAnEmptyPathStaysAsWritten(): void {
		$this->assertNull($this->step(converter: $this->converter, method: 'styleDictionaryName', args: [['--', '!'], 'demo']));
		$this->assertSame(
			expected: '{..}',
			actual: $this->step(converter: $this->converter, method: 'aliasReference', args: [['{..}', '..'], 'demo'])
		);
	}//end testAnAliasToAnEmptyPathStaysAsWritten()

	/**
	 * A failing substitution (the PCRE backtrack limit) gives no value instead of a broken one.
	 *
	 * @return void
	 */
	public function testAFailedSubstitutionGivesNoValue(): void {
		$jit = ini_get('pcre.jit');
		$limit = ini_get('pcre.backtrack_limit');
		ini_set('pcre.jit', '0');
		ini_set('pcre.backtrack_limit', '1');
		try {
			$result = $this->step(converter: $this->converter, method: 'replaceReferences', args: ['var(--a, b c d e f)', ['#ffffff']]);
		} finally {
			ini_set('pcre.jit', (string)$jit);
			ini_set('pcre.backtrack_limit', (string)$limit);
		}

		$this->assertNull($result);
		$this->assertSame(
			expected: '#ffffff',
			actual: $this->step(converter: $this->converter, method: 'replaceReferences', args: [' var(--a, b c d e f) ', ['#ffffff']])
		);
	}//end testAFailedSubstitutionGivesNoValue()

	/**
	 * A base64 logo payload that does not decode gives no bytes; a percent-encoded one decodes.
	 *
	 * @return void
	 */
	public function testAnInvalidBase64LogoGivesNoBytes(): void {
		$this->assertNull($this->step(converter: $this->converter, method: 'logoPayload', args: [['', 'png', ';base64', '!!not base64!!']]));
		$this->assertSame(
			expected: '<svg>',
			actual: $this->step(converter: $this->converter, method: 'logoPayload', args: [['', 'svg+xml', '', '%3Csvg%3E']])
		);
	}//end testAnInvalidBase64LogoGivesNoBytes()

	/**
	 * A rule without a target never applies; a partner no rule targets has no declared value.
	 *
	 * @return void
	 */
	public function testARuleWithoutATargetOrPartnerGivesNothing(): void {
		$this->assertFalse($this->step(converter: $this->converter, method: 'ruleApplies', args: [['target' => ''], new ConversionRun(slug: 'demo', displayName: 'Demo')]));
		$this->assertNull($this->step(converter: $this->converter, method: 'declaredPartner', args: ['--nldesign-no-such-target', []]));
	}//end testARuleWithoutATargetOrPartnerGivesNothing()

	/**
	 * A ramp rule without a default, and a target that is no colour, pick nothing.
	 *
	 * @return void
	 */
	public function testARampWithoutDefaultOrColourTargetPicksNothing(): void {
		$this->assertNull($this->step(converter: $this->converter, method: 'rampDefault', args: [null]));
		$this->assertNull($this->step(converter: $this->converter, method: 'rampDefault', args: ['']));
		$this->assertSame(
			expected: ['value' => '#ededed', 'source' => '(Nextcloud default)', 'reason' => 'nextcloud-default-used'],
			actual: $this->step(converter: $this->converter, method: 'rampDefault', args: ['#ededed'])
		);
		$this->assertNull(
			$this->step(
				converter: $this->converter,
				method: 'nearestLuminance',
				args: [['#ffffff' => [255, 255, 255]], ['background' => [0, 0, 0], 'target' => 'not-a-colour']]
			)
		);
	}//end testARampWithoutDefaultOrColourTargetPicksNothing()

	/**
	 * An empty stack is no font, a generic family always is, and an uploaded family is found by id or by name.
	 *
	 * @return void
	 */
	public function testAFontIsAvailableWhenGenericBundledOrUploaded(): void {
		$fonts = $this->createMock(type: FontService::class);
		$fonts->method('slugify')->willReturnCallback(static fn (string $name): string => strtolower(str_replace(' ', '-', $name)));
		$fonts->method('list')->willReturn([['id' => 'acme-sans', 'name' => 'Something'], ['id' => 'other', 'name' => 'Rijks Text']]);
		$converter = $this->converterWith(table: ['rules' => []], fonts: $fonts);

		$this->assertFalse($this->step(converter: $converter, method: 'fontIsAvailable', args: ['"", serif']));
		$this->assertTrue($this->step(converter: $converter, method: 'fontIsAvailable', args: ['Sans-Serif']));
		$this->assertTrue($this->step(converter: $converter, method: 'fontIsAvailable', args: ['"Acme Sans", sans-serif']));
		$this->assertTrue($this->step(converter: $converter, method: 'fontIsAvailable', args: ['rijks text']));
		$this->assertTrue($this->step(converter: $converter, method: 'fontIsAvailable', args: ['Inter']));
		$this->assertFalse($this->step(converter: $converter, method: 'fontIsAvailable', args: ['Unknown Grotesk, sans-serif']));
	}//end testAFontIsAvailableWhenGenericBundledOrUploaded()
}//end class
