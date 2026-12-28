<?php

/**
 * Every occ command registers under the thematiq app id.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Command
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Command;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use ReflectionClass;
use ReflectionNamedType;
use Symfony\Component\Console\Command\Command;

/**
 * The fleet convention is that an app's occ commands move with its id (#666).
 *
 * The commands kept their nldesign:* names after the id moved to thematiq, so
 * `occ list thematiq` found nothing. They are renamed outright, with no alias
 * under the old name. Reads the command list from appinfo/info.xml, the list
 * Nextcloud itself registers, so a new command is covered without editing
 * this test.
 *
 * @spec openspec/specs/theme-cli/spec.md
 */
class CommandNamesTest extends TestCase {

	/**
	 * The command classes appinfo/info.xml registers.
	 *
	 * @return array<string, array{0: class-string<Command>}> One case per class.
	 */
	public static function commandClasses(): array {
		// Read the file first: Nextcloud's bootstrap disables libxml's external
		// entity loader, and simplexml_load_file() loads through it, so under
		// the server it returns false (CI) while a bare PHP run reads fine.
		$xml = simplexml_load_string((string)file_get_contents(__DIR__ . '/../../../appinfo/info.xml'));
		$cases = [];
		foreach ($xml->commands->command as $command) {
			$class = trim((string)$command);
			$cases[$class] = [$class];
		}

		return $cases;
	}//end commandClasses()

	/**
	 * Info.xml registers commands at all, so the data provider cannot pass empty.
	 *
	 * @return void
	 */
	public function testInfoXmlRegistersCommands(): void {
		$this->assertGreaterThanOrEqual(expected: 9, actual: count(self::commandClasses()));
	}//end testInfoXmlRegistersCommands()

	/**
	 * A command is named thematiq:* and keeps no nldesign:* alias.
	 *
	 * @param class-string<Command> $class The command class.
	 *
	 * @return void
	 */
	#[DataProvider('commandClasses')]
	public function testCommandIsNamedUnderThematiq(string $class): void {
		$command = $this->instantiate(class: $class);

		$this->assertStringStartsWith(prefix: 'thematiq:', string: (string)$command->getName());
		foreach ($command->getAliases() as $alias) {
			$this->assertStringStartsNotWith(prefix: 'nldesign:', string: $alias);
		}
	}//end testCommandIsNamedUnderThematiq()

	/**
	 * Build a command with a double for every constructor dependency.
	 *
	 * @param class-string<Command> $class The command class.
	 *
	 * @return Command The command, configured by its constructor.
	 */
	private function instantiate(string $class): Command {
		$reflection = new ReflectionClass($class);
		$constructor = $reflection->getConstructor();
		$args = [];
		foreach (($constructor?->getParameters() ?? []) as $parameter) {
			$type = $parameter->getType();
			if ($parameter->isDefaultValueAvailable() === true) {
				$args[] = $parameter->getDefaultValue();
				continue;
			}

			$this->assertInstanceOf(expected: ReflectionNamedType::class, actual: $type);
			$this->assertFalse(condition: $type->isBuiltin(), message: $class . ' needs a scalar ' . $parameter->getName());
			$args[] = $this->createMock(originalClassName: $type->getName());
		}

		$command = $reflection->newInstanceArgs($args);
		$this->assertInstanceOf(expected: Command::class, actual: $command);

		return $command;
	}//end instantiate()
}//end class
