
pipeline {
    agent any

    stages {

        stage('Git Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/AmoghaShivaram/ExpenseTrack.git'
            }
        }

        stage('Install Dependencies') {
            steps {
                bat 'npm install'
            }
        }

        stage('Build Docker Image') {
            steps {
                bat 'docker build -t expensetrack .'
            }
        }

        stage('Verify Docker Image') {
            steps {
                bat 'docker images expensetrack'
            }
        }
    }

    post {
        success {
            echo 'ExpenseTrack CI Pipeline Successful!'
        }

        failure {
            echo 'ExpenseTrack CI Pipeline Failed!'
        }
    }
}
