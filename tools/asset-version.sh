#!/usr/bin/env bash
# Stamp a cache-busting version on every local CSS/JS file the app loads.
# The version is a hash of the staged blobs under css/ js/ rooms/ vendor/ i18n/, so it changes exactly when one of
# those files changes. It is written into rybex-ai-workshop.html: as ?v=<hash> on each local <link>/<script> and as
# window.ASSET_V, which the runtime loaders (3D room, three.js, English strings) append to the files they add later.
# Run by .git/hooks/pre-commit (install with: tools/asset-version.sh --install); safe to run by hand any time.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
HTML=rybex-ai-workshop.html

if [[ "${1:-}" == "--install" ]]; then
  printf '#!/usr/bin/env bash\nexec tools/asset-version.sh --hook\n' > .git/hooks/pre-commit
  chmod +x .git/hooks/pre-commit
  echo "pre-commit hook installed"; exit 0
fi

V=$(git ls-files -s -- css js rooms vendor i18n | sha1sum | cut -c1-8)
# local assets only: href/src starting with one of the asset folders, with or without an old ?v=
sed -i -E \
  -e "s#((href|src)=\"(css|js|rooms|vendor|i18n)/[^\"?]+)(\?v=[0-9a-f]+)?\"#\1?v=$V\"#g" \
  -e "s#window\.ASSET_V='[0-9a-f]*'#window.ASSET_V='$V'#" \
  "$HTML"

if [[ "${1:-}" == "--hook" ]]; then
  git add "$HTML"
else
  echo "asset version $V"
fi
