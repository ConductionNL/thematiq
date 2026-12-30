<?php

/**
 * occ thematiq:theme:list prints one line per set with its kind.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/theme-cli/spec.md#requirement-operators-list-and-read-token-sets
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Command;

use OCA\Thematiq\Command\ThemeList;
use OCA\Thematiq\Service\TokenSetService;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;

/**
 * Operators read the kind of every set from the listing.
 */
class ThemeListTest extends TestCase {

	/**
	 * Sets whose id starts with custom- are custom, all others shipped.
	 *
	 * @return void
	 */
	public function testPrintsIdKindAndNamePerSet(): void {
		$sets = $this->createStub(TokenSetService::class);
		$sets->method('getAvailableTokenSets')->willReturn([
			['id' => 'nl-rijk', 'name' => 'Rijkshuisstijl'],
			['id' => 'custom-acme', 'name' => 'Acme'],
		]);

		$tester = new CommandTester(new ThemeList($sets));
		$status = $tester->execute([]);

		$this->assertSame(Command::SUCCESS, $status);
		$this->assertSame('thematiq:theme:list', (new ThemeList($sets))->getName());
		$this->assertSame(
			"nl-rijk  shipped  Rijkshuisstijl\ncustom-acme  custom  Acme\n",
			str_replace("\r\n", "\n", $tester->getDisplay())
		);
	}//end testPrintsIdKindAndNamePerSet()

	/**
	 * No sets prints nothing and still succeeds.
	 *
	 * @return void
	 */
	public function testNoSetsPrintsNothing(): void {
		$sets = $this->createStub(TokenSetService::class);
		$sets->method('getAvailableTokenSets')->willReturn([]);

		$tester = new CommandTester(new ThemeList($sets));

		$this->assertSame(Command::SUCCESS, $tester->execute([]));
		$this->assertSame('', $tester->getDisplay());
	}//end testNoSetsPrintsNothing()
}//end class
