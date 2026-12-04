<?php

/**
 * Thematiq Font Format Exception.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Exception
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service\Exception;

use RuntimeException;

/**
 * Thrown when an uploaded file is not a WOFF2 font. The message names the
 * failed check for the log; the upload endpoint answers the administrator with
 * a translated message of its own.
 *
 * @spec openspec/specs/custom-fonts/spec.md
 */
class FontFormatException extends RuntimeException {
}//end class
