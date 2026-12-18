<?php

/**
 * Unit tests for the token descriptions the editor shows administrators (#2556).
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\OverridesController;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\OverridesThemingSync;
use OCA\Thematiq\Service\OverridesWrites;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenDescriptions;
use OCA\Thematiq\Service\TokenRegistry;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;

/**
 * A settable row's `note` is the `description` of its variable-status entry, written for an
 * administrator, never the developer note next to it; the payload translates it.
 */
class OverridesControllerDescriptionsTest extends TestCase {

	private const STATUS_PATH = __DIR__ . '/../../../scripts/mapping/variable-status.json';

	/**
	 * A controller, with or without a translator.
	 *
	 * @param IL10N|null $l10n The translator.
	 *
	 * @return OverridesController The controller.
	 */
	private function controller(?IL10N $l10n): OverridesController {
		return new OverridesController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			writes: new OverridesWrites(
				overridesService: $this->createMock(originalClassName: CustomOverridesService::class),
				cssParser: new CssParserService(),
				auditService: $this->createMock(originalClassName: ThemingAuditService::class)
			),
			themingSync: new OverridesThemingSync(
				config: $this->createMock(originalClassName: IConfig::class),
				themingService: $this->createMock(originalClassName: ThemingService::class)
			),
			descriptions: new TokenDescriptions(l10n: $l10n)
		);
	}//end controller()

	/**
	 * The variable-status entries.
	 *
	 * @return array<string, array<string, mixed>> Name => entry.
	 */
	private function statusEntries(): array {
		return json_decode((string)file_get_contents(self::STATUS_PATH), true)['variables'];
	}//end statusEntries()

	/**
	 * Every settable row shows its administrator description, never the developer note.
	 *
	 * @return void
	 */
	public function testEverySettableRowShowsItsDescription(): void {
		$entries = $this->statusEntries();
		$settable = TokenRegistry::getSettableTokens();
		$this->assertNotEmpty(actual: $settable);

		foreach ($settable as $name => $meta) {
			$description = (string)($entries[$name]['description'] ?? '');
			$this->assertNotSame(expected: '', actual: $description, message: $name . ' needs a description.');
			$this->assertSame(expected: $description, actual: $meta['note'], message: $name);
			$this->assertNotSame(expected: ($entries[$name]['note'] ?? null), actual: $meta['note'], message: $name);
		}
	}//end testEverySettableRowShowsItsDescription()

	/**
	 * The descriptions hold no Markdown and none of the developer shorthand of the notes.
	 *
	 * @return void
	 */
	public function testDescriptionsAreWrittenForAdministrators(): void {
		foreach (TokenRegistry::getSettableTokens() as $name => $meta) {
			$this->assertDoesNotMatchRegularExpression(
				pattern: '/[`*_#]|\bNC\b|intentionally not overridden|NC-specific/',
				string: $meta['note'],
				message: $name
			);
			// Nextcloud's t() formats with vsprintf, so a bare % would break the text.
			$this->assertStringNotContainsString(needle: '%', haystack: $meta['note'], message: $name);
		}
	}//end testDescriptionsAreWrittenForAdministrators()

	/**
	 * The payload translates each description; without a translator it stays English.
	 *
	 * @return void
	 */
	public function testThePayloadTranslatesTheDescriptions(): void {
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('t')->willReturnCallback(static fn (string $text): string => '[nl] ' . $text);

		$english = TokenRegistry::getSettableTokens()['--color-mark']['note'];
		$translated = $this->controller(l10n: $l10n)->overridesPayload(tokenSet: null)['registry'];
		$this->assertSame(expected: '[nl] ' . $english, actual: $translated['--color-mark']['note']);

		$untranslated = $this->controller(l10n: null)->overridesPayload(tokenSet: null)['registry'];
		$this->assertSame(expected: $english, actual: $untranslated['--color-mark']['note']);
	}//end testThePayloadTranslatesTheDescriptions()
}//end class
