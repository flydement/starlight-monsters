# 开发用：把 html + 打包后的 js/css 内联为单文件，供无服务器环境预览
import sys, subprocess, re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
html_file, entry, out = sys.argv[1], sys.argv[2], sys.argv[3]
subprocess.run(['node', os.path.join(root, 'tools/bundle.mjs'), entry, 'dist/_preview.js'], check=True, cwd=root)
html = open(os.path.join(root, html_file), encoding='utf8').read()
js = open(os.path.join(root, 'dist/_preview.js'), encoding='utf8').read().replace('</script>', '<\\/script>')
def css(m):
    return '<style>' + open(os.path.join(root, m.group(1)), encoding='utf8').read() + '</style>'
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html = re.sub(r'<script type="module" src="[^"]+"></script>', lambda m: '<script>' + js + '</script>', html)
html = re.sub(r'<script src="dist/[^"]+"></script>', lambda m: '<script>' + js + '</script>', html)
open(out, 'w', encoding='utf8').write(html)
os.remove(os.path.join(root, 'dist/_preview.js'))
print('preview ->', out, len(html)//1024, 'KB')
