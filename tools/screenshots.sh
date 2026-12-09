cd /Users/feshi/Desktop/Feshi-is-here-for-Claude-2026-11-12/chenar/docs/screens && rm -f [0-9]*.png
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
n=0
while read n u; do
 q=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$u")
 "$CH" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --window-size=520,844 --force-device-scale-factor=2 --virtual-time-budget=8000 --screenshot="$PWD/_tmp.png" "http://127.0.0.1:4200/docs/screens/_frame.html?u=$q" 2>/dev/null
 sips -c 1688 780 _tmp.png --out "$n.png" >/dev/null 2>&1
done <<'L'
01-welcome ?fresh#/welcome
02-login #/login
03-otp #/otp
04-ob-name #/ob/name
05-ob-field #/ob/field
06-ob-goal #/ob/goal
07-ob-time #/ob/time
08-ob-done #/ob/done
09-home #/home
10-opps #/opps
11-opp-detail #/opp/o1
12-opp-confirm #/opp/o1/confirm
13-opp-done #/opp/o1/done
14-circles #/circles
15-circle #/circle/c2
16-ideas #/ideas
17-idea #/idea/i1
18-idea-new #/idea-new
19-me #/me
20-offer #/offer
21-schedule #/schedule
22-thanks #/thanks
23-settings #/settings
24-companion #/companion
25-safety #/safety
26-help ?sheet=help#/home
27-notifications #/notifications
28-profession #/profession
L
# wide layouts
for spec in "responsive-desktop 1280,800 #/home" "responsive-tablet 768,1024 #/opps"; do
 set -- $spec
 "$CH" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --window-size=$2 --force-device-scale-factor=2 --virtual-time-budget=8000 --screenshot="$PWD/$1.png" "http://127.0.0.1:4200/app/index.html$3" 2>/dev/null
done
rm -f _tmp.png; ls [0-9]*.png | wc -l
