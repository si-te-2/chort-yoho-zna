# Політика безпеки сторінки (CSP): виконується лише наш скрипт (звірка за відбитком) і вхід Google,
# а звертатись можна тільки до своїх серверів. Чужий код, навіть якби потрапив у сторінку, не запуститься.
import base64, hashlib, sys
p = sys.argv[1]; s = open(p, encoding='utf-8', newline='').read()
a = s.index('<script>') + 8; b = s.index('</script>', a)
h = base64.b64encode(hashlib.sha256(s[a:b].encode()).digest()).decode()
G = 'https://accounts.google.com/gsi/'
csp = '; '.join([
    "default-src 'none'", f"script-src 'sha256-{h}' {G}client", f"style-src 'unsafe-inline' {G}style", "img-src 'self' data: blob: https://*.googleusercontent.com", "font-src data:",
    "media-src 'self' data: blob:", f"frame-src {G}", "connect-src 'self' data: blob: https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com " + G + " wss://broker.emqx.io:8084 wss://broker.hivemq.com:8884 wss://test.mosquitto.org:8081",
    "base-uri 'none'", "form-action 'none'", "upgrade-insecure-requests"])
m = '<meta charset="utf-8">'; assert s.count(m) == 1
open(p, 'w', encoding='utf-8', newline='').write(s.replace(m, m + f'\n<meta http-equiv="Content-Security-Policy" content="{csp}">\n<meta name="referrer" content="strict-origin-when-cross-origin">'))
