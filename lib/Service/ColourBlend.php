<?php

/**
 * Thematiq Colour Blend.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec exclude Channel arithmetic shared by the converters; their rules are specified with each token.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The `darken` and `mix` rules of the token converters, mirroring `js/lib/tokenTransforms.js`.
 */
final class ColourBlend {

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The colour parser.
	 */
	public function __construct(
		private readonly ContrastService $contrast,
	) {
	}//end __construct()

	/**
	 * Darken a colour.
	 *
	 * @param string $value The colour.
	 * @param float $fraction 0 unchanged, 1 black.
	 *
	 * @return string The colour, or the input when it is not a colour.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 */
	public function darken(string $value, float $fraction): string {
		$rgb = $this->contrast->parseColor(value: $value);
		if ($rgb === null) {
			return $value;
		}

		$factor = (1 - min(1, max(0, $fraction)));

		return self::toHex(rgb: array_map(fn (int $channel): int => max(0, (int)round($channel * $factor)), $rgb));
	}//end darken()

	/**
	 * Mix two colours; `weight` is the share of the first kept.
	 *
	 * @param string $value The first colour.
	 * @param array{colour: string, weight: float} $with The second colour and the share (0-1) of the first.
	 *
	 * @return string The colour, or the input when either side is not a colour.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 */
	public function mix(string $value, array $with): string {
		$base = $this->contrast->parseColor(value: $value);
		$other = $this->contrast->parseColor(value: $with['colour']);
		if ($base === null || $other === null) {
			return $value;
		}

		$share = min(1, max(0, $with['weight']));
		$out = [];
		foreach ([0, 1, 2] as $index) {
			$out[] = (int)round(($base[$index] * $share) + ($other[$index] * (1 - $share)));
		}

		return self::toHex(rgb: $out);
	}//end mix()

	/**
	 * Render an RGB triple as `#rrggbb`.
	 *
	 * @param array<int, int> $rgb The channels.
	 *
	 * @return string The colour.
	 *
	 * @spec openspec/specs/token-set-converter/spec.md
	 */
	public static function toHex(array $rgb): string {
		return sprintf('#%02x%02x%02x', max(0, min(255, $rgb[0])), max(0, min(255, $rgb[1])), max(0, min(255, $rgb[2])));
	}//end toHex()
}//end class
