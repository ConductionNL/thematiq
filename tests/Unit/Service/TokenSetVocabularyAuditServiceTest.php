<?php

/**
 * Unit tests for TokenSetVocabularyAuditService against a hand-built app dir.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use PHPUnit\Framework\TestCase;

/**
 * The audit rules no shipped file exercises today, proven on a temp app dir.
 *
 * tests/Unit/TokenSetVocabularyTest.php runs the audit over the real
 * checkout, so it can only see what the shipped sets happen to contain. A
 * commented-out declaration is in none of them.
 */
class TokenSetVocabularyAuditServiceTest extends TestCase {

	/**
	 * The temp app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * Build an app dir with one design system that reads the vocabulary.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-vocab-' . uniqid();
		mkdir($this->appDir . '/css/tokens', 0777, true);
		mkdir($this->appDir . '/css/systems/nldesign', 0777, true);

		file_put_contents(
			$this->appDir . '/design-systems.json',
			json_encode([['id' => 'nldesign', 'stylesheets' => ['systems/nldesign/theme']]])
		);

		$reads = '';
		foreach (TokenSetVocabularyAuditService::REQUIRED_TOKENS as $token) {
			$reads .= "\tcolor: var(" . $token . ");\n";
		}

		file_put_contents($this->appDir . '/css/systems/nldesign/theme.css', "body {\n" . $reads . "}\n");
	}//end setUp()

	/**
	 * Remove the temp app dir.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (['css/tokens/example.css', 'css/systems/nldesign/theme.css', 'css/systems/summer-breeze/theme.css', 'design-systems.json'] as $file) {
			@unlink($this->appDir . '/' . $file);
		}

		@rmdir($this->appDir . '/css/systems/summer-breeze');
		@rmdir($this->appDir . '/css/systems/nldesign');
		@rmdir($this->appDir . '/css/systems');
		@rmdir($this->appDir . '/css/tokens');
		@rmdir($this->appDir . '/css');
		@rmdir($this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * A declaration inside a CSS comment is not a declaration: the token is
	 * still missing, and its value is not read as the CSS primary.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 */
	public function testCommentedOutDeclarationsNeverCount(): void {
		$declarations = '';
		foreach (TokenSetVocabularyAuditService::REQUIRED_TOKENS as $token) {
			if ($token !== '--nldesign-color-primary') {
				$declarations .= "\t" . $token . ": #123456;\n";
			}
		}

		file_put_contents(
			$this->appDir . '/css/tokens/example.css',
			":root {\n" . $declarations . "\t/* --nldesign-color-primary: red; */\n}\n"
		);

		$result = (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditSet(
			appPath: $this->appDir,
			id: 'example',
			meta: ['design_system' => 'nldesign', 'theming' => ['primary_color' => '#123456']]
		);

		$this->assertTrue(condition: $result['auditable']);
		$this->assertSame(expected: ['--nldesign-color-primary'], actual: $result['missingRequired']);
		$this->assertNull(actual: $result['cssPrimary']);
		$this->assertFalse(condition: $result['primaryMismatch']);
		$this->assertFalse(condition: $result['complete']);

		// The control: the same file with the comment markers removed is complete.
		file_put_contents(
			$this->appDir . '/css/tokens/example.css',
			":root {\n" . $declarations . "\t--nldesign-color-primary: #123456;\n}\n"
		);
		$control = (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditSet(
			appPath: $this->appDir,
			id: 'example',
			meta: ['design_system' => 'nldesign', 'theming' => ['primary_color' => '#123456']]
		);
		$this->assertTrue(condition: $control['complete']);
	}//end testCommentedOutDeclarationsNeverCount()

	/**
	 * A design system with its own vocabulary is audited against it: a name
	 * its stylesheet reads and the set leaves out is missing, a name the set
	 * declares and nothing reads is foreign, a name the stylesheet declares
	 * itself is not required, and the primary is compared on its own token.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-a-design-system-with-its-own-vocabulary-is-audited-against-it
	 *
	 * @return void
	 */
	public function testOwnVocabularySystemIsAuditedAgainstItsOwnNames(): void {
		mkdir($this->appDir . '/css/systems/summer-breeze', 0777, true);
		file_put_contents(
			$this->appDir . '/design-systems.json',
			json_encode([
				['id' => 'nldesign', 'stylesheets' => ['systems/nldesign/theme']],
				['id' => 'summer-breeze', 'stylesheets' => ['systems/summer-breeze/theme']],
			])
		);
		file_put_contents(
			$this->appDir . '/css/systems/summer-breeze/theme.css',
			"body {\n\t--summer-local: 1px;\n\tcolor: var(--summer-color-text);\n\tbackground: var(--summer-color-surface, #fff);\n\tpadding: var(--summer-local);\n\t/* var(--summer-commented-out) */\n}\n"
		);
		file_put_contents(
			$this->appDir . '/css/tokens/example.css',
			":root {\n\t--summer-color-text: #02162e;\n\t--summer-color-primary: #21468b;\n\t--summer-unread: 4px;\n}\n"
		);

		$service = new TokenSetVocabularyAuditService(parser: new CssParserService());
		$result = $service->auditSet(
			appPath: $this->appDir,
			id: 'example',
			meta: ['design_system' => 'summer-breeze', 'theming' => ['primary_color' => '#2874D1']]
		);

		$this->assertTrue(condition: $result['auditable']);
		$this->assertSame(expected: 'summer-breeze', actual: $result['designSystem']);
		$this->assertSame(expected: ['--summer-color-surface'], actual: $result['missingRequired']);
		$this->assertSame(expected: ['--summer-color-primary', '--summer-unread'], actual: $result['foreignNldesignNames']);
		$this->assertTrue(condition: $result['primaryMismatch']);
		$this->assertSame(expected: '#21468b', actual: $result['cssPrimary']);
		$this->assertSame(expected: '#2874d1', actual: $result['declaredPrimary']);
		$this->assertFalse(condition: $result['complete']);
		$this->assertSame(
			expected: [
				[
					'kind' => 'incomplete',
					'missing' => ['--summer-color-surface'],
					'foreign' => ['--summer-color-primary', '--summer-unread'],
					'primaryMismatch' => true,
					'declaredPrimary' => '#2874d1',
					'cssPrimary' => '#21468b',
				],
			],
			actual: $service->warningsFor(
				appPath: $this->appDir,
				id: 'example',
				meta: ['design_system' => 'summer-breeze', 'theming' => ['primary_color' => '#2874D1']]
			)
		);

		// The control: declare what is read, drop what is not, agree on the primary.
		file_put_contents(
			$this->appDir . '/css/tokens/example.css',
			":root {\n\t--summer-color-text: #02162e;\n\t--summer-color-surface: #ffffff;\n}\n"
		);
		$control = (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditSet(
			appPath: $this->appDir,
			id: 'example',
			meta: ['design_system' => 'summer-breeze', 'theming' => ['primary_color' => '#2874D1']]
		);
		$this->assertTrue(condition: $control['complete']);
		$this->assertSame(expected: [], actual: $service->warningsFor(appPath: $this->appDir, id: 'missing', meta: ['design_system' => 'none']));
	}//end testOwnVocabularySystemIsAuditedAgainstItsOwnNames()
	/**
	 * Malformed design-system entries are skipped: no string id, stylesheets that are not a list, and
	 * stylesheet names that are not strings.
	 *
	 * @return void
	 */
	public function testMalformedDesignSystemsAreSkipped(): void {
		file_put_contents(
			$this->appDir . '/design-systems.json',
			json_encode(
				[
					'not a map',
					['stylesheets' => ['systems/nldesign/theme']],
					['id' => 'flat', 'stylesheets' => 'systems/nldesign/theme'],
					['id' => 'nldesign', 'stylesheets' => [7, 'systems/nldesign/theme']],
					['id' => 'numbers-only', 'stylesheets' => [7, null]],
				]
			)
		);

		$service = new TokenSetVocabularyAuditService(parser: new CssParserService());
		$this->assertSame(expected: ['nldesign'], actual: $service->nldesignConsumingSystems(appPath: $this->appDir));
	}//end testMalformedDesignSystemsAreSkipped()

	/**
	 * A set on the stock Nextcloud design system reads no vocabulary: it is not
	 * audited, reports nothing missing and never counts as failing.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-a-set-whose-design-system-reads-no---nldesign--name-is-not-auditable
	 */
	public function testASetOnTheStockDesignSystemIsNotAuditableAndNeverFails(): void {
		file_put_contents($this->appDir . '/css/tokens/example.css', ":root {\n\t--nldesign-color-primary: red;\n}\n");

		$result = (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditSet(
			appPath: $this->appDir,
			id: 'example',
			meta: ['design_system' => 'none']
		);

		$this->assertFalse(condition: $result['auditable']);
		$this->assertSame(expected: [], actual: $result['missingRequired']);
		$this->assertSame(expected: [], actual: $result['foreignNldesignNames']);
		$this->assertTrue(condition: $result['complete']);
	}//end testASetOnTheStockDesignSystemIsNotAuditableAndNeverFails()

	/**
	 * The shipped amsterdam set declares the whole required vocabulary, names
	 * nothing no layer reads, and matches the manifest primary.
	 *
	 * @spec openspec/specs/token-sets/spec.md#requirement-shipped-token-set-vocabulary-completeness
	 *
	 * @return void
	 */
	public function testTheShippedAmsterdamSetIsComplete(): void {
		$appPath = dirname(__DIR__, 3);
		$manifest = json_decode((string)file_get_contents($appPath . '/token-sets.json'), true);
		$entry = null;
		foreach ($manifest as $candidate) {
			if (is_array($candidate) === true && ($candidate['id'] ?? null) === 'amsterdam') {
				$entry = $candidate;
			}
		}

		$this->assertIsArray(actual: $entry);
		$result = (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditSet(appPath: $appPath, id: 'amsterdam', meta: $entry);

		$this->assertTrue(condition: $result['auditable']);
		$this->assertSame(expected: [], actual: $result['missingRequired']);
		$this->assertSame(expected: [], actual: $result['foreignNldesignNames']);
		$this->assertFalse(condition: $result['primaryMismatch']);
		$this->assertTrue(condition: $result['complete']);
	}//end testTheShippedAmsterdamSetIsComplete()

	/**
	 * The manifest only lends metadata: an unusable manifest or entry is ignored and every set file is still audited.
	 *
	 * @return void
	 */
	public function testAuditAllIgnoresAnUnusableManifest(): void {
		file_put_contents($this->appDir . '/css/tokens/example.css', ":root {\n\t--nldesign-color-primary: #154273;\n}\n");
		$service = new TokenSetVocabularyAuditService(parser: new CssParserService());
		$bare = $service->auditSet(appPath: $this->appDir, id: 'example', meta: []);
		$withMeta = $service->auditSet(appPath: $this->appDir, id: 'example', meta: ['design_system' => 'none']);
		$this->assertNotEquals(expected: $bare, actual: $withMeta, message: 'The manifest entry must change the verdict for this test to mean anything.');

		try {
			file_put_contents($this->appDir . '/token-sets.json', '"just a string"');
			$this->assertEquals(expected: [$bare], actual: (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditAll(appPath: $this->appDir));

			file_put_contents(
				$this->appDir . '/token-sets.json',
				json_encode(['broken', ['id' => 7], ['id' => 'example', 'design_system' => 'none']])
			);
			$this->assertEquals(expected: [$withMeta], actual: (new TokenSetVocabularyAuditService(parser: new CssParserService()))->auditAll(appPath: $this->appDir));
		} finally {
			@unlink($this->appDir . '/token-sets.json');
		}
	}//end testAuditAllIgnoresAnUnusableManifest()

	/**
	 * A stylesheet the process cannot read declares no vocabulary.
	 *
	 * @return void
	 */
	public function testAnUnreadableStylesheetDeclaresNothing(): void {
		$theme = $this->appDir . '/css/systems/nldesign/theme.css';
		$this->assertNotSame(
			expected: [],
			actual: (new TokenSetVocabularyAuditService(parser: new CssParserService()))->declaredVocabulary(appPath: $this->appDir),
			message: 'control: the readable stylesheet declares the vocabulary'
		);

		chmod($theme, 0000);
		if (is_readable($theme) === true) {
			chmod($theme, 0644);
			$this->markTestSkipped(message: 'Running as a user that can read a 0000 file (root); unreadability cannot be produced.');
		}

		try {
			// file_get_contents() warns before it returns false; the false return is what is under test.
			$vocabulary = @(new TokenSetVocabularyAuditService(parser: new CssParserService()))->declaredVocabulary(appPath: $this->appDir);
		} finally {
			chmod($theme, 0644);
		}

		$this->assertSame(expected: [], actual: $vocabulary);
	}//end testAnUnreadableStylesheetDeclaresNothing()
}//end class
