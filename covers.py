"""Share the same offline cover assets with the Android and desktop builds."""
from base64 import b64encode
from pathlib import Path

def cover_css():
    rules = []
    for file in sorted(Path('assets/covers').glob('*')):
        if file.suffix not in ('.jpg', '.svg'):
            continue
        mime = 'image/jpeg' if file.suffix == '.jpg' else 'image/svg+xml'
        encoded = b64encode(file.read_bytes()).decode()
        rules.append(f'#travel-ios .scene-{file.stem}{{--photo:url(data:{mime};base64,{encoded})}}')
    return '\n'.join(rules)

if __name__ == '__main__':
    print(cover_css())
