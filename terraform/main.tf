
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {}

resource "docker_image" "expensetrack" {
  name         = "expensetrack:latest"
  keep_locally = true
}

resource "docker_container" "expensetrack" {
  name  = "expensetrack-terraform"
  image = docker_image.expensetrack.image_id

  ports {
    internal = 3000
    external = 3001
  }
}
