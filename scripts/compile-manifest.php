<?php

/**
 * Write token-sets.compiled.php from token-sets.json.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * Usage: php scripts/compile-manifest.php (or `composer compile:manifest`).
 * Run it after every change to token-sets.json; the unit test
 * CompiledManifestTest fails while the compiled copy is stale.
 */

declare(strict_types=1);

require_once __DIR__ . '/../lib/Service/CompiledJsonFile.php';

use OCA\Thematiq\Service\CompiledJsonFile;

$compiler = new CompiledJsonFile();
$json = __DIR__ . '/../token-sets.json';
$source = $compiler->source(json: (string)file_get_contents($json), source: 'token-sets.json');
if ($source === null) {
	fwrite(STDERR, "token-sets.json is not a JSON array or object.\n");
	exit(1);
}

file_put_contents((string)$compiler->pathFor(jsonPath: $json), $source);
echo "Wrote token-sets.compiled.php\n";
