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
        TEAMS_WEBHOOK_URL = credentials('teams-webhook-url')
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

                bat '''
                    echo Installing dependencies...
                    call npm ci --silent
                    if errorlevel 1 exit /b 1
                    echo Dependencies installed
                '''
            }
        }

        stage('Run API Tests') {
            steps {
                bat '''
                    call npm run test:api
                '''
            }
        }

        stage('Generate Rich Report & Metrics') {
            steps {
                bat '''
                    node scripts/generate-rich-report.js
                    if errorlevel 1 echo Rich report generation warning
                    node scripts/collect-metrics.js
                    if errorlevel 1 echo Metrics generation warning
                    node scripts/print-test-summary.js
                    if errorlevel 1 echo Test summary generation warning
                '''
            }
        }
    }

    post {
        always {
            publishHTML([
                allowMissing: true,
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
            bat 'node scripts/slack-notification.js "success"'
        }

        failure {
            bat 'node scripts/slack-notification.js "failure"'
        }
    }
}
