#!/bin/zsh
# Запускатель NEON DASH: двойной клик собирает игру и открывает её в Google Chrome.
# Файл можно переименовывать как угодно, но он должен лежать в папке проекта.
cd "$(dirname "$0")" || exit 1
[ -s "$HOME/.nvm/nvm.sh" ] && source "$HOME/.nvm/nvm.sh"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

fail() { echo "$1"; read -r "?Нажмите Enter, чтобы закрыть окно."; exit 1; }
command -v node >/dev/null || fail "Не найден Node.js. Установите его с сайта nodejs.org."
[ -d node_modules ] || npm install || fail "Не удалось установить зависимости."
npm run build || fail "Сборка не удалась. Текст ошибки выше."

PORT=${PORT:-8137}
while lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do PORT=$((PORT + 1)); done
echo ""
echo "Игра: http://localhost:$PORT/   (чтобы остановить, закройте это окно)"
[ -n "$NO_OPEN" ] || (sleep 1; open -a "Google Chrome" "http://localhost:$PORT/" || open "http://localhost:$PORT/") &
PORT=$PORT node scripts/serve.mjs
