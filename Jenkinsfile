pipeline {
    agent any

    options {
        timestamps()
        timeout(time: 20, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '30', artifactNumToKeepStr: '10'))
    }

    environment {
        REPORT_TYPE = 'all'
        REPORT_TITLE = 'Automation Exercise — Test Report'
        RETRIES = '0'
        CI = 'true'
    }

    stages {
        stage('Setup') {
            steps {
                script {
                    echo "=========================================="
                    echo "🚀 Playwright API Tests"
                    echo "=========================================="
                }

                deleteDir()
                checkout scm

                sh '''
                    echo "📦 Installing dependencies..."
                    npm ci --silent
                    echo "✓ Dependencies installed"
                '''
            }
        }

        stage('Run API Tests') {
            steps {
                sh '''
                    npm run test:api
                '''
            }
        }

        stage('Generate Rich Report & Metrics') {
            steps {
                sh '''
                    node scripts/generate-rich-report.js || true
                    node scripts/collect-metrics.js || true
                    node scripts/print-test-summary.js || true
                '''
            }
        }
    }

    post {
        always {
            publishHTML([
                allowMissing: false,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'rich-report',
                reportFiles: 'index.html',
                reportName: 'Automation Exercise — Test Report'
            ])

            script {
                if (fileExists('report/index.html')) {
                    publishHTML([
                        allowMissing: true,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'report',
                        reportFiles: 'index.html',
                        reportName: 'Playwright HTML Report'
                    ])
                }

                if (fileExists('allure-report/index.html')) {
                    publishHTML([
                        allowMissing: true,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'allure-report',
                        reportFiles: 'index.html',
                        reportName: 'Allure Report'
                    ])
                }
            }

            junit allowEmptyResults: true, testResults: 'test-results/junit.xml'
            archiveArtifacts allowEmptyArchive: true,
                artifacts: 'rich-report/**/*,test-results/**/*,performance-metrics.json'
        }

        success {
            sh 'node scripts/slack-notification.js "success" || true'
        }

        failure {
            sh 'node scripts/slack-notification.js "failure" || true'
        }
    }
}
