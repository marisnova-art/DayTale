# 전체 점검 모아보기 (254차): allcheck 결과를 템플릿마다 한 줄(상세 · 쓰기 · 셔플 · 9:16)로 붙여요.
# 기준(이전 결과) 폴더를 주면 많이 달라진 칸에 빨간 테두리 (움직이는 템플릿은 조금씩 다르니 큰 차이만 봐요).
# 사용: python3 tools/qa/sheet.py <출력 폴더> [기준 폴더]
import sys, os, json
from PIL import Image, ImageDraw, ImageChops, ImageStat
out = sys.argv[1]; base = sys.argv[2] if len(sys.argv) > 2 else None
rep = json.load(open(os.path.join(out, 'report.json')))
W, H, S = 195, 240, ['d', 'w', 's', 'r']; per = 3
rows = (len(rep) + per - 1) // per
sheet = Image.new('RGB', (per * (W * 4 + 20), rows * (H + 26)), (18, 18, 20)); dr = ImageDraw.Draw(sheet)
changed = []
for i, r in enumerate(rep):
    x0, y0 = (i % per) * (W * 4 + 20), (i // per) * (H + 26)
    dr.text((x0 + 4, y0 + 6), f"{r['id']}" + (' · ERR' if r['errs'] else ''), fill=(255, 90, 90) if r['errs'] else (220, 220, 220))
    for j, s in enumerate(S):
        f = os.path.join(out, 'shots', f"{r['id']}-{s}.jpg")
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGB').resize((W, H)); sheet.paste(im, (x0 + j * W, y0 + 22))
        if base:
            g = os.path.join(base, 'shots', f"{r['id']}-{s}.jpg")
            if os.path.exists(g):
                d = sum(ImageStat.Stat(ImageChops.difference(im, Image.open(g).convert('RGB').resize((W, H)))).mean) / 3
                if d > 28: dr.rectangle([x0 + j * W, y0 + 22, x0 + j * W + W - 1, y0 + 22 + H - 1], outline=(255, 60, 60), width=3); changed.append(f"{r['id']}-{s} {d:.0f}")
sheet.save(os.path.join(out, 'sheet.jpg'), quality=80)
print('sheet', os.path.join(out, 'sheet.jpg'), sheet.size, 'changed', len(changed)); [print(' ', c) for c in changed]
