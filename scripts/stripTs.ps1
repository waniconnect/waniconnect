
param()
$srcPath = "c:\Users\Atharva\Downloads\Review attached file\src"
$files = @(Get-ChildItem -Path $srcPath -Recurse -Include "*.jsx","*.js")
$fixed = 0
foreach ($file in $files) {
    $content = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $original = $content

    # 1. Remove full interface blocks (single or multiline)
    # Handle: interface Foo extends Bar<Baz> { ... }
    $content = [System.Text.RegularExpressions.Regex]::Replace(
        $content,
        '(?s)(export\s+)?interface\s+\w+(\s+extends\s+[^{]+)?\s*\{[^{}]*\}[ \t]*\r?\n?',
        ''
    )

    # 2. Remove leftover partial interface remnants like: extends <HTMLSelectElement> {
    $content = [System.Text.RegularExpressions.Regex]::Replace(
        $content,
        'extends\s+<[^>]+>\s*\{',
        '{'
    )

    # 3. Remove type aliases: type X = ...;
    $content = [System.Text.RegularExpressions.Regex]::Replace(
        $content,
        '(?m)^[ \t]*(export[ \t]+)?type[ \t]+\w+(\s*<[^>]*>)?\s*=[^;]+;\s*\r?\n?',
        ''
    )

    # 4. Remove import type
    $content = [System.Text.RegularExpressions.Regex]::Replace(
        $content,
        'import[ \t]+type[ \t]+\{[^\}]+\}[ \t]+from[ \t]+[''"][^''"]+[''"]\s*;?\s*\r?\n?',
        ''
    )

    # 5. Remove generics from JSX-safe positions (not JSX tags)
    # useState<string>( -> useState(
    foreach ($hook in @('useState','useRef','useCallback','useMemo','useContext','useReducer','createContext')) {
        $content = [System.Text.RegularExpressions.Regex]::Replace($content, "${hook}<[^>()]+>\s*\(", "${hook}(")
    }

    # 6. forwardRef<X,Y>(
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, 'forwardRef<[^>]+>\s*\(', 'forwardRef(')

    # 7. Remove React.ComponentProps<"x"> in destructure: ({ ...props }: React.ComponentProps<"div">)
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\}\s*:\s*React\.ComponentProps<[^>]+>', '}')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, 'React\.ComponentProps<[^>]+>', '')

    # 8. Remove VariantProps & intersections
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\s*&\s*VariantProps<[^>]+>', '')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\s*&\s*\{[^{}]*\}', '')

    # 9. Remove prop destructure type annotations: ({ foo }: SomeType) -> ({ foo })
    # Matches }: AnyUpperCaseStartingIdentifier (that's not followed by another { meaning it's a type not an object)
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\}\s*:\s*[A-Z]\w*Props\b', '}')

    # 10. Remove simple param type annotations  
    $p = 'string|number|boolean|any|void|never|unknown'
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "(\w+)\s*:\s*($p)(\[\])?(?=\s*[,\)=])", '$1')

    # 11. Remove `: string[]` style array type annotations in params
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "(\w+)\s*:\s*[A-Z]\w*\[\](?=\s*[,\)])", '$1')

    # 12. Remove React.FC type
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, ':\s*React\.FC(<[^>]*>)?', '')

    # 13. Remove event type annotations: (e: React.KeyboardEvent<...>) -> (e)
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\be\s*:\s*React\.\w+(<[^>]*>)?', 'e')

    # 14. Remove keyof  
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(\w+)\s*:\s*keyof\s+\w+', '$1')

    # 15. Remove "as Type" assertions
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\s+as\s+[A-Z]\w*(\[\])?(?=[\s,;)\]\}])', '')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "\s+as\s+($p)(\[\])?(?=[\s,;)\]\}])", '')

    # 16. Remove return type annotations: ): void { or ): string =>
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\)\s*:\s*[A-Z]\w*(<[^>]*>)?(\[\])?\s*(?=[\{=])', ') ')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "\)\s*:\s*($p)(\[\])?\s*(?=[\{=])", ') ')

    # 17. Remove non-null assertions !.  or !)
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(\w|\)|\])\s*!(?=[\.\[\s;,\)\}])', '$1')

    # 18. Fix import paths .tsx/.ts -> .jsx/.js
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "(from\s+'[^']*?)\.tsx(')", '$1.jsx$2')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(from\s+"[^"]*?)\.tsx(")', '$1.jsx$2')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "(from\s+'[^']*?)\.ts(')", '$1.js$2')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(from\s+"[^"]*?)\.ts(")', '$1.js$2')

    # 19. Fix broken "import * from" -> "import * as React from"
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, 'import \* from "react"', 'import * as React from "react"')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, "import \* from 'react'", "import * as React from 'react'")

    # 20. Remove TypeScript-specific named imports from react that aren't needed
    foreach ($t in @('ButtonHTMLAttributes','InputHTMLAttributes','TextareaHTMLAttributes','SelectHTMLAttributes','ReactNode','ForwardedRef','MutableRefObject','RefObject','HTMLAttributes','ComponentProps','MouseEvent','ChangeEvent','KeyboardEvent','FormEvent','SVGProps','CSSProperties','ClassValue')) {
        $content = $content -replace ",\s*${t}\b", ''
        $content = $content -replace "\b${t}\b,\s*", ''
    }

    # 21. Fix malformed import braces after above removals
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\{\s*,\s*', '{ ')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, ',\s*\}', ' }')
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, 'import\s+\{\s*\}\s+from\s+[''"][^''"]+[''"]\s*;?\s*\r?\n?', '')

    # 22. Remove setter type annotations in toggleSelection pattern: setter: (value: string[]) => void
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '\w+\s*:\s*\([^)]*\)\s*=>\s*\w+', 'setter')
    # Actually be more careful - only remove the type annotation not the param name
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(\w+)\s*:\s*\([^)]*\)\s*=>\s*(void|any|string|number|boolean)', '$1')

    # 23. Remove remaining `: SomeType` in function params that are capitalized
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(\w+)\s*:\s*[A-Z]\w*(?=\s*[,\)=])', '$1')

    # 24. Clean up excess blank lines
    $content = [System.Text.RegularExpressions.Regex]::Replace($content, '(\r?\n\s*){3,}', "`n`n")

    if ($content -ne $original) {
        [System.IO.File]::WriteAllText($file.FullName, $content, [System.Text.Encoding]::UTF8)
        $fixed++
        Write-Host "Fixed: $($file.Name)"
    }
}
Write-Host "Done. Fixed $fixed files."
