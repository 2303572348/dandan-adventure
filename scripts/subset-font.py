from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
font = TTFont('.production/NotoSansSC.ttf')
chars = ''.join(file.read_text('utf-8') for file in [Path('index.html'),*Path('src').rglob('*.ts')])
options=subset.Options(); options.layout_features=['kern','liga','palt']; options.name_IDs=[0,1,2,3,4,5,6,13,14]
s=subset.Subsetter(options=options); s.populate(text=chars+''.join(chr(i) for i in range(32,127))+'①②③④⑤⑥⑦⑧⑨⑩→←↑↓★×·（）【】？！一二三四五六七八九十零：。，《》…'); s.subset(font)
instantiateVariableFont(font,{'wght': (400,900)},inplace=True)
font.flavor='woff2'; font.save('public/fonts/valley.woff2'); print(len(font.getBestCmap()),'glyphs')
