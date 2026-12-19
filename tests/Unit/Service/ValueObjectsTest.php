<?php

/**
 * Unit tests for the small readonly value objects of the service layer.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\CapabilityTokenSet;
use OCA\Thematiq\Mail\MailButton;
use OCA\Thematiq\Mail\MailButtonPair;
use OCA\Thematiq\Service\BrandDocument;
use OCA\Thematiq\Service\BrandImportRun;
use OCA\Thematiq\Service\BrandSelection;
use OCA\Thematiq\Service\ConfigSourcePackage;
use OCA\Thematiq\Service\CustomTokenSetId;
use OCA\Thematiq\Service\DocumentSet;
use OCA\Thematiq\Service\DtcgPlace;
use OCA\Thematiq\Service\FontLabel;
use OCA\Thematiq\Service\FontUpload;
use OCA\Thematiq\Service\InternalRule;
use OCA\Thematiq\Service\SourceUpdateRun;
use OCA\Thematiq\Service\TokenReferenceLayers;
use PHPUnit\Framework\TestCase;

/**
 * Each value object hands back exactly what it was built with.
 */
class ValueObjectsTest extends TestCase {

	/**
	 * Custom set ids all start with the same prefix.
	 *
	 * @return void
	 */
	public function testCustomTokenSetIdPrefix(): void {
		self::assertSame('custom-', CustomTokenSetId::PREFIX);
	}//end testCustomTokenSetIdPrefix()

	/**
	 * A capability token set keeps its id and meta.
	 *
	 * @return void
	 */
	public function testCapabilityTokenSetKeepsFields(): void {
		$set = new CapabilityTokenSet(id: 'baarn', meta: ['name' => 'Baarn']);
		self::assertSame('baarn', $set->id);
		self::assertSame(['name' => 'Baarn'], $set->meta);
	}//end testCapabilityTokenSetKeepsFields()

	/**
	 * A mail button pair holds its left and right button.
	 *
	 * @return void
	 */
	public function testMailButtonPairKeepsBothButtons(): void {
		$left  = new MailButton(text: 'Open', url: 'https://example.test/a');
		$right = new MailButton(text: 'Close', url: 'https://example.test/b');
		$pair  = new MailButtonPair(left: $left, right: $right);
		self::assertSame($left, $pair->left);
		self::assertSame('Close', $pair->right->text);
		self::assertSame('https://example.test/b', $pair->right->url);
	}//end testMailButtonPairKeepsBothButtons()

	/**
	 * The plain data carriers keep every field.
	 *
	 * @return void
	 */
	public function testPlainCarriersKeepFields(): void {
		$package = new ConfigSourcePackage(path: '/tmp/p.zip', hash: 'abc');
		self::assertSame('/tmp/p.zip', $package->path);
		self::assertSame('abc', $package->hash);

		$document = new DocumentSet(id: 'set-1', tokens: ['--a' => '1']);
		self::assertSame('set-1', $document->id);
		self::assertSame(['--a' => '1'], $document->tokens);

		$place = new DtcgPlace(type: null, path: 'color.primary');
		self::assertNull($place->type);
		self::assertSame('color.primary', $place->path);
		self::assertSame('color', (new DtcgPlace(type: 'color', path: 'x'))->type);

		$label = new FontLabel(name: 'Marianne', role: 'body');
		self::assertSame('Marianne', $label->name);
		self::assertSame('body', $label->role);

		$upload = new FontUpload(bytes: 'abc', reportedSize: 3);
		self::assertSame('abc', $upload->bytes);
		self::assertSame(3, $upload->reportedSize);

		$rule = new InternalRule(selectors: ['.a', '.b'], declaration: 'color:red');
		self::assertSame(['.a', '.b'], $rule->selectors);
		self::assertSame('color:red', $rule->declaration);
	}//end testPlainCarriersKeepFields()

	/**
	 * The import and update runs start empty and are filled by the caller.
	 *
	 * @return void
	 */
	public function testRunsStartEmptyAndAreMutable(): void {
		$document  = new BrandDocument(content: '{}', fileName: 'brand.json');
		$selection = new BrandSelection(document: $document, keys: ['colour']);

		$import = new BrandImportRun(sourceName: 'brand.json', selection: $selection);
		self::assertSame('', $import->sourceId);
		self::assertSame([], $import->detected);
		self::assertSame([], $import->plans);
		self::assertSame($selection, $import->selection);
		$import->sourceId = 's1';
		self::assertSame('s1', $import->sourceId);

		$update = new SourceUpdateRun(sourceId: 's1', document: $document);
		self::assertSame([], $update->records);
		self::assertSame([], $update->detected);
		self::assertSame([], $update->listed);
		self::assertSame($document, $update->document);
	}//end testRunsStartEmptyAndAreMutable()

	/**
	 * The reference layers list every own or default token name once, sorted.
	 *
	 * @return void
	 */
	public function testTokenReferenceLayersNamesAreUniqueAndSorted(): void {
		$layers = new TokenReferenceLayers(
			defaults: ['--b' => '1', '--a' => '2'],
			own: ['--b' => '3', '--c' => '4'],
			dark: ['--z' => '5'],
			consumers: ['--a' => ['x']],
		);
		self::assertSame(['--a', '--b', '--c'], $layers->names());
		self::assertSame(['--z' => '5'], $layers->dark);
		self::assertSame(['--a' => ['x']], $layers->consumers);
	}//end testTokenReferenceLayersNamesAreUniqueAndSorted()
}//end class
