packer {
  required_plugins {
    amazon = {
      version = ">= 1.2.0"
      source  = "github.com/hashicorp/amazon"
    }
  }
}

# =======================
# Variable Definitions (with safe defaults)
# =======================
variable "db_user" {
  type    = string
  default = "placeholder_user"
}

variable "db_password" {
  type    = string
  default = "placeholder_password"
}

variable "db_name" {
  type    = string
  default = "placeholder_db"
}

variable "ami_users" {
  type        = list(string)
  description = "List of AWS account IDs to share the AMI with"
  default     = []
}

# =======================
# Source Configuration
# =======================
source "amazon-ebs" "ubuntu" {
  region = "us-east-1"

  source_ami_filter {
    filters = {
      name                = "ubuntu/images/*ubuntu-noble-24.04-amd64-server-*"
      root-device-type    = "ebs"
      virtualization-type = "hvm"
    }
    owners      = ["099720109477"] # Canonical (Ubuntu official)
    most_recent = true
  }

  instance_type = "t2.micro"
  ssh_username  = "ubuntu"
  ami_name      = "csye6225-custom-{{timestamp}}"

  ami_users = var.ami_users  
}

# =======================
# Build Configuration
# =======================
build {
  sources = ["source.amazon-ebs.ubuntu"]

  # Copy the built artifact from the GitHub Actions runner into the AMI
  provisioner "file" {
    source      = "app-artifact"
    destination = "/tmp/app"
  }

  provisioner "shell" {
    script = "packer/install_dependencies.sh"
    environment_vars = [
      "DB_USER=${var.db_user}",
      "DB_PASSWORD=${var.db_password}",
      "DB_NAME=${var.db_name}"
    ]
  }

  provisioner "shell" {
    script = "packer/copy_artifacts.sh"
    environment_vars = [
      "DB_USER=${var.db_user}",
      "DB_PASSWORD=${var.db_password}",
      "DB_NAME=${var.db_name}"
    ]
  }

  provisioner "shell" {
    script = "packer/setup_service.sh"
  }
}
