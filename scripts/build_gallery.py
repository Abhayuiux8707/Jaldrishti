import os, sys
D = sys.argv[1]
T = lambda n: n.split("-", 1)[1].replace("-", " ").capitalize().replace("Sos", "SOS").replace("Whats", "What's").replace("jaldrishti", "JALDRISHTI")
out = ["# Screen gallery", "", "Every screen of both apps, captured from the running product with real demo data. Phone shots are 390 × 844 (iPhone 14 size); desktop shots are 1440 × 900.", "",
       "> Re-capture: start the app (`npm run dev`), then run the capture script described in the [docs index](../README.md).", "",
       "- [Community app on a phone](#community-app--phone)", "- [Community app on a desktop](#community-app--desktop)", "- [Authority console on a desktop](#authority-console--desktop)", "- [Authority console on a phone](#authority-console--phone)", ""]
for folder, title, cols, w in [("community-mobile", "Community app · phone", 4, 200), ("community-desktop", "Community app · desktop", 2, 420), ("console-desktop", "Authority console · desktop", 2, 420), ("console-mobile", "Authority console · phone", 4, 200)]:
    files = sorted(f for f in os.listdir(os.path.join(D, folder)) if f.endswith(".png"))
    out += ["", f"## {title}", "", "<table>"]
    for i in range(0, len(files), cols):
        out.append("<tr>")
        for f in files[i:i + cols]:
            n = f[:-4]
            out.append(f'<td align="center" valign="top" width="{100 // cols}%"><a href="{folder}/{f}"><img src="{folder}/{f}" width="{w}" alt="{T(n)}" /></a><br/><sub><b>{n[:2]}</b> · {T(n)}</sub></td>')
        out.append("</tr>")
    out.append("</table>")
open(os.path.join(D, "README.md"), "w", encoding="utf-8").write("\n".join(out) + "\n")
