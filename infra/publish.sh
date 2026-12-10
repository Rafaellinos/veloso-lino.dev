#!/usr/bin/env bash
set -euo pipefail

# Envia o build (dist/) para o bucket do site. Rode `npm run build` antes.
# Os assets com hash (_astro/) vão primeiro, com cache de 1 ano; o HTML e o resto vão depois,
# revalidados a cada visita. Assim nenhuma página aponta para um asset que ainda não existe.
cd "$(dirname "$0")/.."

tf_output() {
  terraform -chdir=infra output -raw "$1"
}

region=$(tf_output region)
bucket=$(tf_output site_bucket)
site_url=$(tf_output site_url)

if [[ ! -f dist/index.html ]]; then
  echo 'dist/index.html não existe: rode `npm run build` antes.' >&2
  exit 1
fi

immutable='public, max-age=31536000, immutable'
revalidate='public, max-age=0, must-revalidate'

# woff2 vai à parte: nem todo ambiente da AWS CLI conhece o MIME type font/woff2.
aws s3 sync dist/_astro/ "s3://${bucket}/_astro/" --region "$region" --only-show-errors \
  --exclude '*.woff2' --cache-control "$immutable"
aws s3 sync dist/_astro/ "s3://${bucket}/_astro/" --region "$region" --only-show-errors \
  --exclude '*' --include '*.woff2' --content-type font/woff2 --cache-control "$immutable"

# --delete remove páginas que sumiram do build. _astro/ fica fora: páginas antigas ainda em
# cache nos navegadores podem pedir os assets anteriores.
aws s3 sync dist/ "s3://${bucket}/" --region "$region" --only-show-errors --delete \
  --exclude '_astro/*' --cache-control "$revalidate"

# Logs de repositório público são públicos: em CI, nada de nomes de recursos.
if [[ -n ${CI:-} ]]; then
  printf 'Site publicado.\n'
else
  printf 'Site publicado: %s\n' "$site_url"
fi
