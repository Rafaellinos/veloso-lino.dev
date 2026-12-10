variable "region" {
  description = "Região da AWS. O CloudFront exige o certificado do ACM em us-east-1."
  type        = string
  default     = "us-east-1"
}

variable "domain" {
  description = "Domínio do site. O registro DNS é criado à mão na Cloudflare (veja docs/deploy.md)."
  type        = string
  default     = "veloso-lino.dev"
}

variable "name" {
  description = "Prefixo dos nomes dos recursos."
  type        = string
  default     = "veloso-lino-dev"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,30}$", var.name))
    error_message = "Use de 2 a 31 letras minúsculas, números ou hífens, começando por letra."
  }
}

variable "bucket_suffix" {
  description = "Sufixo aleatório dos buckets, para nomes únicos na AWS."
  type        = string
  default     = "669c3384bb"
}
