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

  # 1️⃣ Copy application artifact built by CI
  provisioner "file" {
    source      = "app-artifact"
    destination = "/tmp/app"
  }

  # 2️⃣ Install Node.js and dependencies
  provisioner "shell" {
    script = "packer/install_dependencies.sh"
    environment_vars = [
      "DB_USER=${var.db_user}",
      "DB_PASSWORD=${var.db_password}",
      "DB_NAME=${var.db_name}"
    ]
  }

  # 3️⃣ Install CloudWatch Agent
  provisioner "shell" {
    script = "packer/install_cloudwatch_agent.sh"
  }

  # 🔧 CHANGE HERE (was installing JSON to /bin/config.json — now fixed):
  # Copy config JSON to /tmp so we can move it to correct directory later.
  provisioner "file" {
    source      = "packer/cloudwatch-config.json"
    destination = "/tmp/amazon-cloudwatch-agent.json"
  }

  # 🔧 CHANGE HERE: Move config → correct directory, then load & start agent
  provisioner "shell" {
    inline = [
      "sudo mkdir -p /opt/aws/amazon-cloudwatch-agent/etc/",
      "sudo mv /tmp/amazon-cloudwatch-agent.json /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json",
      # Fetch and start agent with config explicitly
      "sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json -s",
      "sudo systemctl enable amazon-cloudwatch-agent",
      "sudo systemctl status amazon-cloudwatch-agent --no-pager"
    ]
  }

  # 5️⃣ Copy app files into /opt/csye6225/
  provisioner "shell" {
    script = "packer/copy_artifacts.sh"
    environment_vars = [
      "DB_USER=${var.db_user}",
      "DB_PASSWORD=${var.db_password}",
      "DB_NAME=${var.db_name}"
    ]
  }

  # 6️⃣ Setup and enable Node.js app service
  provisioner "shell" {
    script = "packer/setup_service.sh"
  }

  # 🔧 CHANGE HERE (NEW): Verify CloudWatch agent running before AMI complete
  provisioner "shell" {
    inline = [
      "if systemctl is-active --quiet amazon-cloudwatch-agent; then echo '✅ CloudWatch agent running'; else echo '❌ CloudWatch agent failed'; exit 1; fi"
    ]
  }
}
