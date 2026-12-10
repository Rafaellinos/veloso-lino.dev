# Deploy: S3 + CloudFront com GitHub Actions (OIDC)

> Este documento só descreve a configuração. Nenhum recurso da AWS foi criado
> e nenhum deploy foi feito. O workflow atual (`.github/workflows/ci.yml`) para
> no artefato `site-dist`.

O site é 100% estático: `npm run build` gera `dist/` com HTML, CSS, JS,
fontes e imagens. Basta servir essa pasta.

## 1. Bucket S3 (privado)

- Crie um bucket (ex.: `veloso-lino-dev-site`), com **Block Public Access
  ligado**. Não use "static website hosting": o CloudFront acessa o bucket
  pela API, via Origin Access Control (OAC).
- Criptografia padrão (SSE-S3) e versionamento opcional.

## 2. Distribuição CloudFront

- Origem: o bucket S3, com **OAC**. Aplique no bucket a política que o console
  do CloudFront sugere (`s3:GetObject` apenas para a distribuição).
- Certificado ACM em `us-east-1` para `veloso-lino.dev` e alias do domínio.
- Viewer protocol policy: redirect HTTP → HTTPS. Compressão ligada.
- Default root object: `index.html`.
- **Índice de diretórios**: o Astro gera `/en/index.html`, mas o CloudFront
  não resolve `/en/` sozinho. Associe uma CloudFront Function (viewer request):

  ```js
  function handler(event) {
    var request = event.request;
    if (request.uri.endsWith('/')) request.uri += 'index.html';
    else if (!request.uri.includes('.')) request.uri += '/index.html';
    return request;
  }
  ```

- **Erros**: custom error responses para 403 e 404 → `/404.html`, código 404.
- **Cabeçalhos de segurança**: response headers policy com HSTS,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
  e uma CSP. O site tem scripts inline pequenos (tema antes da pintura, dados
  JSON do terminal e JSON-LD), então use hashes ou, no mínimo:
  `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`.

## 3. Cache

| Caminho      | Cache-Control                         |
| ------------ | ------------------------------------- |
| `/_astro/*`  | `public, max-age=31536000, immutable` |
| todo o resto | `public, max-age=0, must-revalidate`  |

Os arquivos em `_astro/` têm hash no nome, então podem ficar em cache para
sempre. O HTML precisa ser revalidado a cada visita.

## 4. Acesso do GitHub Actions via OIDC (sem chaves permanentes)

1. No IAM, crie o identity provider OIDC `token.actions.githubusercontent.com`
   com audience `sts.amazonaws.com`.
2. Crie uma role (ex.: `github-deploy-veloso-lino-dev`) com esta trust policy,
   trocando `ACCOUNT_ID`, `OWNER` e `REPO`:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Principal": {
           "Federated": "arn:aws:iam::ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"
         },
         "Action": "sts:AssumeRoleWithWebIdentity",
         "Condition": {
           "StringEquals": {
             "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
             "token.actions.githubusercontent.com:sub": "repo:OWNER/REPO:environment:production"
           }
         }
       }
     ]
   }
   ```

   Restringir o `sub` a um environment (`production`) permite exigir aprovação
   manual no GitHub antes de cada deploy.

3. Permissões mínimas da role:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": "s3:ListBucket",
         "Resource": "arn:aws:s3:::veloso-lino-dev-site"
       },
       {
         "Effect": "Allow",
         "Action": ["s3:PutObject", "s3:DeleteObject"],
         "Resource": "arn:aws:s3:::veloso-lino-dev-site/*"
       },
       {
         "Effect": "Allow",
         "Action": "cloudfront:CreateInvalidation",
         "Resource": "arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID"
       }
     ]
   }
   ```

4. No GitHub, crie o environment `production` e as variáveis (não secrets,
   pois não são credenciais): `AWS_ROLE_ARN`, `AWS_REGION`, `S3_BUCKET`,
   `CLOUDFRONT_DISTRIBUTION_ID`.

## 5. Job de deploy (adicionar ao `ci.yml` quando autorizado)

```yaml
deploy:
  needs: build
  if: github.ref == 'refs/heads/main' && github.event_name == 'push'
  runs-on: ubuntu-latest
  environment: production
  permissions:
    contents: read
    id-token: write # necessário para o OIDC
  steps:
    - uses: actions/download-artifact@v4
      with:
        name: site-dist
        path: dist

    - uses: aws-actions/configure-aws-credentials@v4
      with:
        role-to-assume: ${{ vars.AWS_ROLE_ARN }}
        aws-region: ${{ vars.AWS_REGION }}

    - name: Enviar assets com hash (cache longo)
      run: >
        aws s3 sync dist/_astro "s3://${{ vars.S3_BUCKET }}/_astro"
        --cache-control "public, max-age=31536000, immutable"

    - name: Enviar o restante (revalidação)
      run: >
        aws s3 sync dist "s3://${{ vars.S3_BUCKET }}" --delete
        --exclude "_astro/*"
        --cache-control "public, max-age=0, must-revalidate"

    - name: Invalidar o CloudFront
      run: >
        aws cloudfront create-invalidation
        --distribution-id "${{ vars.CLOUDFRONT_DISTRIBUTION_ID }}"
        --paths "/*"
```

Observação: o `--delete` do segundo `sync` ignora `_astro/`, então assets
antigos ficam no bucket (útil para páginas ainda em cache). Limpe-os de vez em
quando ou com uma lifecycle rule.
