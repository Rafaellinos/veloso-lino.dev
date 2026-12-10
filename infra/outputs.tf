output "region" {
  value = var.region
}

output "site_url" {
  value = "https://${var.domain}/"
}

# Destino do CNAME criado à mão na Cloudflare (veja docs/deploy.md).
output "cloudfront_domain" {
  value = aws_cloudfront_distribution.site.domain_name
}

output "site_bucket" {
  value = aws_s3_bucket.site.id
}
