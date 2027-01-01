<?php

/**
 * A design system's built CSS is converted into a token set the validator accepts.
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
 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-design-systems-built-css-becomes-a-selectable-token-set
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DesignTokensMapper;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCP\App\IAppManager;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The upload path converts a built `.{prefix}-theme` block before it validates it.
 *
 * The converter output is the file that is stored, so what the validator accepts from it is what an
 * admin can select afterwards.
 */
class BuiltThemeBecomesSelectableTokenSetTest extends TestCase {

	/**
	 * The converted declarations of a built OpenWOO theme, as the stored file declares them.
	 *
	 * @return array<string, string>
	 */
	private function storedDeclarations(): array {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		$converter = new TokenSetConverterService(
			appManager: $appManager,
			cssParser: new CssParserService(),
			contrast: new ContrastService(),
			dtcgMapper: new DesignTokensMapper(),
			fonts: $this->createMock(type: FontService::class),
			logger: $this->createMock(type: LoggerInterface::class)
		);

		$result = $converter->convert(
			content: '.openwoo-theme { --utrecht-button-primary-action-background-color: var(--openwoo-color-primary); --openwoo-color-primary: #23845c; }',
			slug: 'openwoo',
			displayName: 'OpenWOO'
		);

		$css = (string)preg_replace('#/\*.*?\*/#s', '', $result['css']);
		preg_match_all('/(--[\w-]+)\s*:\s*([^;]+);/', $css, $matches, PREG_SET_ORDER);
		$declarations = [];
		foreach ($matches as $match) {
			$declarations[$match[1]] = trim($match[2]);
		}

		return $declarations;
	}//end storedDeclarations()

	/**
	 * The converted file declares the semantic tokens the theme resolves from, not a var() chain.
	 *
	 * @return void
	 * @spec openspec/specs/custom-token-sets/spec.md#scenario-a-design-systems-built-css-becomes-a-selectable-token-set
	 */
	public function testTheConvertedFileDeclaresTheSemanticTokens(): void {
		$declarations = $this->storedDeclarations();

		$this->assertSame(expected: '#23845c', actual: $declarations['--nldesign-color-primary']);
		$this->assertArrayHasKey(key: '--nldesign-color-primary-text', array: $declarations);
	}//end testTheConvertedFileDeclaresTheSemanticTokens()

	/**
	 * The converted file passes the validator, so the set is accepted and can be selected.
	 *
	 * @return void
	 */
	public function testTheConvertedFilePassesTheValidator(): void {
		$validator = new CustomTokenSetValidator();
		$split = $validator->validateDeclarations(declarations: $this->storedDeclarations(), slug: 'openwoo');

		$this->assertNotNull(actual: $split, message: 'The validator refused the converted file.');
		$this->assertArrayHasKey(key: '--nldesign-color-primary', array: $split['accepted']);
		$this->assertNull(actual: $validator->getLastError());
	}//end testTheConvertedFilePassesTheValidator()
}//end class
