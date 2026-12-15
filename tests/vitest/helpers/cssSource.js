/**
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * Reads a stylesheet for a spec that asserts on its text. The CSS is formatted
 * with prettier, which wraps long selectors, value lists and function
 * arguments over several lines. The specs look rules up by their selector and
 * match declarations on one line, so this reader undoes the wrapping (and only
 * the wrapping: no token, selector or value changes) before the spec sees it.
 *
 * `fs` and `readFileSync` below are drop-in replacements for node:fs: only a
 * `.css` file read as text is touched, everything else passes through.
 */
import nodeFs from 'node:fs'

/** Join `(` ... `)` groups, nested ones too, that prettier spread over several lines. */
const collapseParens = (css) => {
	let out = ''
	let depth = 0
	for (let i = 0; i < css.length; i++) {
		const ch = css[i]
		if (ch === '/' && css[i + 1] === '*') {
			const end = css.indexOf('*/', i + 2)
			const stop = end === -1 ? css.length : end + 2
			out += css.slice(i, stop)
			i = stop - 1
		} else if (ch === '{' || ch === '}') {
			depth = 0
			out += ch
		} else if (ch === '(') {
			depth++
			out += ch
		} else if (ch === ')') {
			depth = Math.max(0, depth - 1)
			out += ch
		} else if (depth > 0 && ch === '\n') {
			while (i + 1 < css.length && /\s/.test(css[i + 1])) i++
			if (!out.endsWith('(') && css[i + 1] !== ')') out += ' '
			else if (css[i + 1] === ')') out = out.replace(/,$/, '')
		} else {
			out += ch
		}
	}
	return out
}

const indentOf = (line) => line.match(/^\t*/)[0].length

/** Join a line that prettier broke with the deeper-indented line(s) after it. */
const joinWrapped = (css) => {
	const lines = css.split('\n')
	const out = []
	for (let i = 0; i < lines.length; i++) {
		let line = lines[i]
		while (
			i + 1 < lines.length
			&& line.trim() !== ''
			&& !/[;{}]\s*$/.test(line)
			&& !/\*\/\s*$/.test(line)
			&& !/^\s*(\/\*|\*)/.test(line)
			&& lines[i + 1].trim() !== ''
			&& indentOf(lines[i + 1]) > indentOf(line)
		) {
			line = `${line.replace(/\s+$/, '')} ${lines[i + 1].trim()}`
			i++
		}
		out.push(line)
	}
	return out.join('\n')
}

export const unwrapCss = (css) => joinWrapped(collapseParens(css))

export const readFileSync = (file, ...rest) => {
	const text = nodeFs.readFileSync(file, ...rest)
	if (typeof text === 'string' && String(file).endsWith('.css')) {
		return unwrapCss(text)
	}
	return text
}

const fs = { ...nodeFs, readFileSync }
export default fs
