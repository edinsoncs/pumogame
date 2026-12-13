"""Scopes a game's stylesheet under one root class so it cannot leak into other routes.

Used by the one-shot -> Next.js port. html/body/:root rules move onto the root itself, `*` becomes
`root, root *`, and every other selector gets the root as its ancestor. @media/@supports blocks
are scoped recursively; @keyframes and @font-face are left as they are.
"""
import re


def _split_rules(css):
    """Yields (prelude, body) for each top-level block in css."""
    i, n = 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0:
            return
        prelude = css[i:j].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == '{':
                depth += 1
            elif css[k] == '}':
                depth -= 1
            k += 1
        yield prelude, css[j + 1:k - 1]
        i = k


def _scope_selector(sel, root):
    s = sel.strip()
    if s in ('html', 'body', ':root'):
        return [root]
    if s == '*':
        return [root, root + ' *']
    s = re.sub(r'^(html|body)\s+', '', s)
    return [root + ' ' + s]


def scope(css, root):
    """Returns css with every rule scoped under the selector `root` (e.g. '.pp-root')."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    out = []
    for prelude, body in _split_rules(css):
        if prelude.startswith(('@media', '@supports', '@container')):
            out.append(prelude + ' {\n' + scope(body, root) + '}\n')
        elif prelude.startswith('@'):
            out.append(prelude + ' {' + body + '}\n')
        else:
            sels = []
            for part in prelude.split(','):
                for x in _scope_selector(part, root):
                    if x not in sels:
                        sels.append(x)
            out.append(', '.join(sels) + ' {' + body + '}\n')
    return ''.join(out)
