packer {
  required_plugins {
    amazon = {
      version = ">= 1.2.0"
      source  = "github.com/hashicorp/amazon"
    }
  }
}

# =======================
# Variable Definitions
# =======================
variable "db_user" {
  type    = string
  default = ""
}

variable "db_password" {
  type    = string
  default = ""
}

variable "db_name" {
  type    = string
  default = ""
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
    owners      = ["099720109477"] # Canonical
    most_recent = true
  }

  instance_type = "t2.micro"
  ssh_username  = "ubuntu"
  ami_name      = "csye6225-custom-{{timestamp}}"

  ami_users = ["531572985536"]
}

# =======================
# Build Configuration
# =======================
build {
  sources = ["source.amazon-ebs.ubuntu"]

  provisioner "shell" {
    script = "packer/install_dependencies.sh"
    environment_vars = [
      "DB_USER={{user `db_user`}}",
      "DB_PASSWORD={{user `db_password`}}",
      "DB_NAME={{user `db_name`}}"
    ]
  }

  provisioner "shell" {
    script = "packer/copy_artifacts.sh"
  }

  provisioner "shell" {
    script = "packer/setup_service.sh"
  }
}
