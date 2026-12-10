# Deploy: S3 + CloudFront com Terraform e GitHub Actions (OIDC)

O site é 100% estático: `npm run build` gera `dist/`, que vai para um bucket S3 privado servido
pelo CloudFront. A infraestrutura fica em `infra/`, em Terraform.

## Estrutura

| Caminho                        | O que é                                                               |
| ------------------------------ | --------------------------------------------------------------------- |
| `infra/bootstrap/`             | bucket do estado do Terraform e papel IAM da esteira (aplicado 1 vez) |
| `infra/*.tf`                   | bucket do site, bucket de logs, CloudFront, OAC, função e cabeçalhos  |
| `infra/functions/`             | CloudFront Function que resolve `/en/` para `/en/index.html`          |
| `infra/backend.hcl`            | bucket e região do estado, usado no computador e no GitHub Actions    |
| `infra/publish.sh`             | envia o `dist/` para o bucket com os cabeçalhos de cache certos       |
| `.github/workflows/deploy.yml` | aplica o Terraform e publica depois que o CI passa na `main`          |

O estado fica no bucket de `infra/backend.hcl`, com versionamento e trava nativa do S3
(`use_lockfile`). O bootstrap guarda o próprio estado no mesmo bucket (chave `bootstrap/`); a
stack do site usa a chave `site/`.

### O que a stack cria

- Bucket do site privado (Block Public Access, `BucketOwnerEnforced`, SSE-S3). Só o CloudFront lê,
  via OAC, e a política nega qualquer acesso sem HTTPS.
- Bucket de logs do CloudFront, com expiração em 90 dias.
- Distribuição com `veloso-lino.dev`, TLS 1.2+ (`TLSv1.2_2021`), HTTP/2 e HTTP/3, IPv6, redirect
  para HTTPS, 403/404 → `/404.html` e cache `Managed-CachingOptimized`, que respeita o
  `Cache-Control` de cada arquivo.
- Política de cabeçalhos: HSTS, CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` e
  `Permissions-Policy`.
- O certificado ACM (`veloso-lino.dev` + `*.veloso-lino.dev`) é compartilhado com outros sites e
  só é **lido** (`data "aws_acm_certificate"`), nunca gerenciado por esta stack.

### Cache

| Caminho      | Cache-Control                         |
| ------------ | ------------------------------------- |
| `/_astro/*`  | `public, max-age=31536000, immutable` |
| todo o resto | `public, max-age=0, must-revalidate`  |

Os arquivos em `_astro/` têm hash no nome; o HTML é revalidado a cada visita, então não é preciso
invalidar o CloudFront após publicar.

## DNS na Cloudflare

Os registros são criados à mão, com o proxy **desligado** (nuvem cinza):

| Tipo  | Nome | Destino                                                      |
| ----- | ---- | ------------------------------------------------------------ |
| CNAME | `@`  | saída `terraform -chdir=infra output -raw cloudfront_domain` |

Mantenha o registro CNAME de validação do certificado (`_3651ae9d...`): o ACM o usa para renovar
o certificado automaticamente.

## Esteira (GitHub Actions)

`deploy.yml` roda quando o workflow `CI` termina com sucesso na `main` (ou manualmente). Ele
compila o site, roda `terraform apply` em `infra/` e executa `publish.sh`.

O GitHub assume o papel `veloso-lino-dev-github-deploy` via OIDC, sem chaves guardadas. A trust
policy aceita só a branch `main` deste repositório, identificado pelo sub imutável do GitHub
(IDs do dono e do repositório). O papel acessa apenas o estado em `site/`, os buckets
`veloso-lino-dev-site-*` e `veloso-lino-dev-cf-logs-*`, o CloudFront e a leitura do ACM.

Como o repositório é público, os logs da esteira também são: o ARN do papel e o ID dele são
_secrets_ (ocultados nos logs) e o workflow imprime só o resumo do Terraform. Antes do primeiro
deploy, configure:

```sh
terraform -chdir=infra/bootstrap output -raw deploy_role_arn | gh secret set AWS_DEPLOY_ROLE_ARN
aws iam get-role --role-name veloso-lino-dev-github-deploy --query Role.RoleId --output text \
  | gh secret set AWS_DEPLOY_ROLE_ID
```

## Pelo computador

Requer Terraform ≥ 1.10, AWS CLI e credenciais da conta.

```sh
terraform -chdir=infra init -backend-config=backend.hcl
terraform -chdir=infra apply
npm run build
bash infra/publish.sh
```

Para alterar o bootstrap (bucket do estado ou papel da esteira):

```sh
terraform -chdir=infra/bootstrap init -backend-config=../backend.hcl
terraform -chdir=infra/bootstrap apply
```

### Do zero, em outra conta

1. Em `infra/bootstrap/`, crie um `backend_override.tf` com `terraform { backend "local" {} }`,
   rode `init` e `apply`, anote a saída `state_bucket` e coloque-a em `infra/backend.hcl`.
2. Apague o override e migre o estado: `terraform init -migrate-state -backend-config=../backend.hcl`.
3. Ajuste `bucket_suffix` em `infra/variables.tf` (nomes de bucket são globais), rode o `apply` de
   `infra/`, crie o CNAME na Cloudflare e configure os secrets acima.

A conta precisa de um certificado ACM emitido em `us-east-1` para o domínio e do provedor OIDC
`token.actions.githubusercontent.com` (ambos lidos como `data`).
