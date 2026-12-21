<?php

/**
 * NL Design Configuration Bundle Import Command.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Command
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Command;

use OCA\Thematiq\Kernel\Contracts\ConfigBundleServiceInterface;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Service\BrandingPackageService;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Throwable;

/**
 * `occ thematiq:config:import <file> [--dry-run]` — validates (and, unless
 * `--dry-run`, applies) a configuration bundle produced by
 * `thematiq:config:export` or the settings-panel download, for OTAP
 * (dev/test/acceptatie/productie) promotion pipelines.
 *
 * Reuses {@see \OCA\Thematiq\Service\ConfigBundleService::import()} exclusively — no second
 * validation path — so the result is identical to the `configBundle#import`
 * HTTP endpoint for the same bundle. Import is all-or-nothing: ANY hard
 * validation failure prints the full per-section error listing and exits
 * non-zero with ZERO writes; `--dry-run` performs validation only (phase 1)
 * and never writes, regardless of the validation outcome.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
class ConfigImport extends ConfigBundleCommand {

	/**
	 * Constructor.
	 *
	 * @param ConfigBundleServiceInterface $service The configuration bundle service.
	 * @param BrandingPackageService $packages The branding package service.
	 * @param ThemingAuditServiceInterface $audit Logs an applied import, as the settings page does.
	 */
	public function __construct(
		ConfigBundleServiceInterface $service,
		BrandingPackageService $packages,
		private readonly ThemingAuditServiceInterface $audit,
	) {
		parent::__construct(service: $service, packages: $packages);
	}//end __construct()

	/**
	 * Configure the command name, description, arguments and options.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	protected function configure(): void {
		$this->setName(name: 'thematiq:config:import')
			->setDescription(
				'Import a complete NL Design configuration bundle (validate-everything-first, '
				. 'then write — any hard validation failure applies nothing).'
			);
		$this->defineInputs();
	}//end configure()

	/**
	 * Declare the file argument and the dry-run option.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function defineInputs(): void {
		$file = new InputArgument(
			name: 'file',
			mode: InputArgument::REQUIRED,
			description: 'The bundle JSON file, or a branding package directory or ZIP'
		);
		$dryRun = new InputOption(
			name: 'dry-run',
			shortcut: null,
			mode: InputOption::VALUE_NONE,
			description: 'Validate only — print what would change, write nothing'
		);
		$this->setDefinition(definition: [$file, $dryRun]);
	}//end defineInputs()

	/**
	 * Execute the command.
	 *
	 * @param InputInterface $input The console input.
	 * @param OutputInterface $output The console output.
	 *
	 * @return int 0 on success (or a valid dry-run); non-zero on an
	 *             unreadable/undecodable file or a hard validation failure.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	protected function execute(InputInterface $input, OutputInterface $output): int {
		$request = new ImportRequest(
			path: (string)$input->getArgument('file'),
			dryRun: ($input->getOption('dry-run') === true)
		);

		try {
			$result = $this->runImport(output: $output, request: $request);
		} catch (Throwable $e) {
			$output->writeln('<error>Configuration import failed: ' . $e->getMessage() . '</error>');

			return Command::FAILURE;
		}

		return $this->report(output: $output, result: $result);
	}//end execute()

	/**
	 * Print the outcome of an import and return its exit code.
	 *
	 * @param OutputInterface $output The console output.
	 * @param array<string, mixed>|null $result The import result, or null when the bundle could not be read.
	 *
	 * @return int The exit code.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function report(OutputInterface $output, ?array $result): int {
		if ($result === null) {
			return Command::FAILURE;
		}

		if ($result['valid'] === false) {
			$this->printErrors(output: $output, errors: $result['errors']);

			return Command::FAILURE;
		}

		$this->printSections(output: $output, result: $result);
		if (($result['applied'] ?? false) === true) {
			$this->audit->log(action: 'config_imported', context: $this->auditContext(result: $result));
		}

		return Command::SUCCESS;
	}//end report()

	/**
	 * The audit context of an applied import: the sections, and a package's revision and hash.
	 *
	 * @param array<string, mixed> $result The import result.
	 *
	 * @return array<string, mixed> The context.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	private function auditContext(array $result): array {
		$context = ['source' => 'occ', 'sections' => ($result['sections'] ?? [])];
		foreach (['revision', 'hash'] as $key) {
			if (isset($result[$key]) === true) {
				$context[$key] = $result[$key];
			}
		}

		return $context;
	}//end auditContext()

	/**
	 * Import a package (directory or ZIP) or a bare bundle file.
	 *
	 * @param OutputInterface $output The console output.
	 * @param ImportRequest $request The path and whether to validate only.
	 *
	 * @return array<string, mixed>|null The import result, or null when a bare bundle could not be read.
	 *
	 * @spec openspec/specs/theme-as-code/spec.md
	 */
	private function runImport(OutputInterface $output, ImportRequest $request): ?array {
		if ($this->packages->isPackage(path: $request->path) === true) {
			return $this->packages->import(path: $request->path, dryRun: $request->dryRun);
		}

		$bundle = $this->readBundle(output: $output, path: $request->path);
		if ($bundle === null) {
			return null;
		}

		return $this->service->import(bundle: $bundle, dryRun: $request->dryRun);
	}//end runImport()

	/**
	 * Read and JSON-decode the bundle file.
	 *
	 * @param OutputInterface $output The console output.
	 * @param string $path The bundle file path.
	 *
	 * @return array<string, mixed>|null The decoded bundle, or null on read/decode failure.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function readBundle(OutputInterface $output, string $path): ?array {
		$content = $this->readContent(output: $output, path: $path);
		if ($content === null) {
			return null;
		}

		$decoded = json_decode($content, true);
		if (is_array($decoded) === false) {
			$output->writeln('<error>The bundle file does not contain valid JSON.</error>');

			return null;
		}

		return $decoded;
	}//end readBundle()

	/**
	 * Read the bundle file, reporting a missing or unreadable file.
	 *
	 * @param OutputInterface $output The console output.
	 * @param string $path The bundle file path.
	 *
	 * @return string|null The file content, or null when it cannot be read.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function readContent(OutputInterface $output, string $path): ?string {
		$content = false;
		if (is_readable($path) === true) {
			$content = file_get_contents($path);
		}

		if ($content === false) {
			$output->writeln('<error>Cannot read bundle file: ' . $path . '</error>');

			return null;
		}

		return $content;
	}//end readContent()

	/**
	 * Print the full-error listing for a failed (or unresolvable) import.
	 *
	 * @param OutputInterface $output The console output.
	 * @param array<int, array<string, mixed>> $errors The per-section errors.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function printErrors(OutputInterface $output, array $errors): void {
		$output->writeln('<error>Configuration bundle validation failed — nothing was applied:</error>');
		foreach ($errors as $error) {
			$section = ($error['section'] ?? 'unknown');
			$message = ($error['message'] ?? 'Unknown error.');
			$output->writeln('  - [' . $section . '] ' . $message);
		}
	}//end printErrors()

	/**
	 * Print the per-section result table for a valid import (applied or dry-run).
	 *
	 * @param OutputInterface $output The console output.
	 * @param array<string, mixed> $result The service's import() result.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	private function printSections(OutputInterface $output, array $result): void {
		$headline = '<info>Configuration bundle applied:</info>';
		if ($result['dryRun'] === true) {
			$headline = '<info>Dry run — the following sections would be applied:</info>';
		}

		$output->writeln($headline);

		foreach ($result['sections'] as $section => $summary) {
			$output->writeln('  - ' . $section . ': ' . json_encode($summary, JSON_UNESCAPED_SLASHES));
		}
	}//end printSections()
}//end class
